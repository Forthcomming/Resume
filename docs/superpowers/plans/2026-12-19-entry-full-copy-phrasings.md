# 经历写法全量副本化（消灭 facts/variant 拆分）Implementation Plan

> **For agentic workers:** Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把经历写法的 `facts`（经历层共享字段）合并进每种写法的 content，使"写法 = 这段经历的一整套完整内容"，消灭用户侧的字段归属规则和代码侧的双层结构。

**Architecture:** 经历版本 content 直接存完整的 `WorkEntry` / `ProjectEntry`（这两个类型在 `content.ts` 中已存在，无需新建）。迁移在**解析层**完成：旧数据（facts 在入口层、写法缺 company 等字段）在 parse/sanitize 时无损合并 `{...facts, ...content}`；由于旧格式两键集不相交、新格式 facts 缺失，转换天然幂等，不需要 schema 版本号升级。

**Tech Stack:** Next.js 14 + TypeScript + vitest

## Global Constraints

- `@supabase/supabase-js` 最低 `2.110.5`（既有约束）
- 不提交 `.env.local`
- 验证命令：`npm test`、`npm run lint`、`npx tsc --noEmit`；`npm run build` 需要 dev server 不在跑
- 提交作者沿用仓库历史：`Forthcomming <864587620@qq.com>`，用 `git -c user.name=... -c user.email=...` 单次指定，不改 git config

## 背景：为什么这样迁移是无损且幂等的

旧格式：`WorkEntryFacts = {company, location, startDate, endDate}` 与 `WorkEntryVariant = {title, summary, bullets}` **键集不相交**，两者并集恰好是完整的 `WorkEntry`。project 同理（`{name, startDate, endDate, link}` + `{role, techStack, summary, bullets}` = `ProjectEntry`）。

统一转换：`normalizeWorkEntry({ ...facts, ...versionContent })`：

- 旧数据：content 里没有 facts 键 → facts 值存活，合并后完整
- 新数据（已迁移并写回的）：facts 字段不存在（`undefined`），content 已完整 → 合并是 no-op
- 两种输入走同一条路径，产出相同结构 → 幂等，无需版本号、无需"是否已迁移"标记

`normalizeWorkEntry` / `normalizeProjectEntry`（`content.ts:221-258`）已存在，会补默认值并做 summary 提升，直接复用。

---

### Task 1: versions.ts — 类型与核心操作改造

**Files:**
- Modify: `lib/resume/versions.ts`（类型定义 38-84、split 函数 227-264、createEntrySectionFromFlat 296-330、sanitizeEntrySection 736-785、compose 877-888、addEntryModule 940-959、updateEntryFacts 979-995、migrateEntrySectionV1 625-692）
- Test: `lib/resume/versions.test.ts`（已有，补充迁移用例）

**Interfaces:**
- Produces（后续任务依赖）:
  - `EntryModule<TEntry> = { id, enabled, activeVersionId, versions: EntryVersion<TEntry>[] }` — 无 `facts` 字段
  - `EntrySectionStore<TEntry> = { order: string[], entries: Record<string, EntryModule<TEntry>> }`
  - `store.entrySections.work: EntrySectionStore<WorkEntry>`；`project: EntrySectionStore<ProjectEntry>`
  - `updateActiveEntryVersionContent(store, sectionId, entryId, content: WorkEntry | ProjectEntry)` — content 现为完整 entry
  - 删除：`updateEntryFacts`、`splitWorkEntry`、`splitProjectEntry`、`WorkEntryFacts`、`WorkEntryVariant`、`ProjectEntryFacts`、`ProjectEntryVariant`

- [ ] **Step 1: 写失败测试 — 旧格式数据迁移**

在 `lib/resume/versions.test.ts` 末尾追加：

```ts
describe("entry facts merge migration", () => {
  it("merges legacy entry facts into every version content losslessly", () => {
    // 手工构造旧格式 store（facts 在入口层，写法缺 company 等键）
    const legacyEntry = {
      id: "e1",
      enabled: true,
      facts: { company: "字节跳动", location: "北京", startDate: "2025-06", endDate: "2025-09" },
      activeVersionId: "v1",
      versions: [
        { id: "v1", name: "默认", createdAt: "2025-01-01T00:00:00Z", createdBy: "user", content: { title: "产品实习", summary: "", bullets: ["做了增长"] } },
        { id: "v2", name: "运营向", createdAt: "2025-01-02T00:00:00Z", createdBy: "user", content: { title: "运营实习", summary: "", bullets: ["做了活动"] } },
      ],
    };
    const store = initSectionSubVersionsStore(emptyResumeContent());
    (store.entrySections.work.entries as Record<string, unknown>).e1 = legacyEntry;
    store.entrySections.work.order = ["e1"];

    const sanitized = sanitizeSectionSubVersionsStore(store);
    const entry = sanitized.entrySections.work.entries.e1 as unknown as { versions: { content: WorkEntry }[]; facts?: unknown };
    expect(entry.facts).toBeUndefined();
    const v1 = entry.versions.find((v) => (v as { id: string }).id === "v1")!.content;
    expect(v1.company).toBe("字节跳动");
    expect(v1.location).toBe("北京");
    expect(v1.startDate).toBe("2025-06");
    expect(v1.title).toBe("产品实习");
    expect(v1.bullets).toEqual(["做了增长"]);
    const v2 = entry.versions.find((v) => (v as { id: string }).id === "v2")!.content;
    expect(v2.company).toBe("字节跳动"); // 每种写法都拿到 facts 副本
    expect(v2.title).toBe("运营实习");
  });

  it("is idempotent for already-migrated entries", () => {
    const store = initSectionSubVersionsStore(emptyResumeContent());
    const once = sanitizeSectionSubVersionsStore(store);
    const twice = sanitizeSectionSubVersionsStore(once);
    expect(composeFromSectionSubVersions(twice)).toEqual(composeFromSectionSubVersions(once));
  });

  it("compose uses version content directly", () => {
    const content = emptyResumeContent();
    content.work.entries.push({ ...emptyWorkEntry(), company: "腾讯", title: "运营", bullets: ["a"] });
    const store = initSectionSubVersionsStore(content);
    const composed = composeFromSectionSubVersions(store);
    expect(composed.work.entries[0].company).toBe("腾讯");
    expect(composed.work.entries[0].title).toBe("运营");
  });
});
```

文件头部 import 需要 `WorkEntry`（从 `./content`）——若已在类型 import 中存在则跳过。

- [ ] **Step 2: 跑测试确认失败**

Run: `npx vitest run lib/resume/versions.test.ts`
Expected: FAIL（`facts` 仍存在 / 类型报错）

- [ ] **Step 3: 改造类型定义（versions.ts:38-84）**

```ts
// 删除 WorkEntryFacts / WorkEntryVariant / ProjectEntryFacts / ProjectEntryVariant 四个类型
// 但注意：migrateEntrySectionV1 内部仍需要拆分逻辑处理 v1 legacy —— 见 Step 6，拆分函数改为模块内私有且不导出

export type EntryVersion<T> = SectionSubVersion<T>;

export interface EntryModule<TEntry> {
  id: string;
  enabled: boolean;
  activeVersionId: string;
  versions: EntryVersion<TEntry>[];
}

export interface EntrySectionStore<TEntry> {
  order: string[];
  entries: Record<string, EntryModule<TEntry>>;
}

// SectionSubVersionsStore 中：
entrySections: {
  work: EntrySectionStore<WorkEntry>;
  project: EntrySectionStore<ProjectEntry>;
};
```

- [ ] **Step 4: 改造 sanitizeEntrySection — 迁移的核心**

```ts
function sanitizeEntrySection(
  sectionId: "work",
  value: unknown
): EntrySectionStore<WorkEntry>;
function sanitizeEntrySection(
  sectionId: "project",
  value: unknown
): EntrySectionStore<ProjectEntry>;
function sanitizeEntrySection(
  sectionId: EntrySectionId,
  value: unknown
): EntrySectionStore<WorkEntry> | EntrySectionStore<ProjectEntry> {
  const normalizeEntry = sectionId === "work" ? normalizeWorkEntry : normalizeProjectEntry;
  const emptyEntry = sectionId === "work" ? emptyWorkEntry : emptyProjectEntry;
  const entries: Record<string, EntryModule<WorkEntry | ProjectEntry>> = {};
  const rawEntries = (value as { entries?: Record<string, unknown> } | undefined)?.entries ?? {};
  for (const [key, raw] of Object.entries(rawEntries)) {
    if (!raw || typeof raw !== "object") continue;
    const legacy = raw as {
      id?: string;
      enabled?: boolean;
      facts?: Record<string, unknown>;       // 旧格式存在，新格式缺失
      activeVersionId?: string;
      versions?: { id?: string; name?: string; createdAt?: string; createdBy?: string; content?: object }[];
    };
    const id = legacy.id || key;
    const versions = (legacy.versions ?? []).map((version) => ({
      id: version.id || newId(),
      name: version.name?.trim() || "默认",
      createdAt: version.createdAt || nowIso(),
      createdBy: (version.createdBy === "ai" ? "ai" : "user") as SectionCreatedBy,
      // 迁移核心：facts 并入 content；新数据 facts 缺失时退化为 no-op
      content: jsonClone(normalizeEntry({ ...(legacy.facts ?? {}), ...(version.content ?? emptyEntry()) })),
    }));
    if (versions.length === 0) {
      versions.push(createSubVersion("默认", normalizeEntry({ ...(legacy.facts ?? {}), ...emptyEntry() })));
    }
    entries[id] = {
      id,
      enabled: legacy.enabled !== false,
      activeVersionId: versions.some((version) => version.id === legacy.activeVersionId)
        ? (legacy.activeVersionId as string)
        : versions[0].id,
      versions,
    };
  }
  const order = ((value as { order?: string[] } | undefined)?.order ?? []).filter(
    (oid, index, list) => entries[oid] && list.indexOf(oid) === index
  );
  for (const eid of Object.keys(entries)) if (!order.includes(eid)) order.push(eid);
  return { order, entries } as EntrySectionStore<WorkEntry> & EntrySectionStore<ProjectEntry>;
}
```

注意：原实现里 versions 为空的 fallback 用 `splitWorkEntry(emptyWorkEntry())`，现改为完整空 entry。TypeScript 泛型体操较多，必要处用 `as` 收口（与现有代码风格一致）。

- [ ] **Step 5: 改造 compose / addEntryModule / createEntrySectionFromFlat / 删除 updateEntryFacts**

`composeFromSectionSubVersions`（877-888）两处改为：

```ts
return version ? [jsonClone(version.content)] : [];
```

`addEntryModule`（940-959）：

```ts
const emptyEntry = sectionId === "work" ? emptyWorkEntry() : emptyProjectEntry();
const version = createSubVersion("默认", emptyEntry);
const entry = { id, enabled: true, activeVersionId: version.id, versions: [version] };
```

`createEntrySectionFromFlat`：version content 用完整 entry（不再 split）：

```ts
const version = createSubVersion("默认", jsonClone(entry), "user", `${id}-default`);
result.entries[id] = { id, enabled: true, activeVersionId: version.id, versions: [version] };
```

`updateEntryFacts` 整个删除。`updateActiveEntryVersionContent` 签名中 content 类型改为 `WorkEntry | ProjectEntry`（实现不变）。

`splitWorkEntry` / `splitProjectEntry` 保留为**模块私有**（不导出），仅 `migrateEntrySectionV1` 使用——或更干净：迁移 v1 时直接用完整 entry：

`migrateEntrySectionV1` 中 654-656 与 669-685 改为：`split` 不再拆分，version content = 完整 entry（`normalizeXxxEntry(rawEntry)`），`entryModule.facts` 赋值行删除，`variantSignature` 仍用于去重（签名对象改为完整 entry 即可，行为等价——同一 sectionVersion 内相同 entry 去重）。注意：`enabled`/`activeVersionId` 逻辑不变。

- [ ] **Step 6: 跑测试 + tsc**

Run: `npx vitest run lib/resume/versions.test.ts` 与 `npx tsc --noEmit 2>&1 | head -30`
Expected: versions.test 全过；tsc 会报一大批消费方错误（shared-library、ModularExperienceSection 等）——**这是预期的**，后续任务逐个消灭。记录错误清单不动手改。

- [ ] **Step 7: Commit**

```bash
git add lib/resume/versions.ts lib/resume/versions.test.ts
git -c user.name="Forthcomming" -c user.email="864587620@qq.com" commit -m "refactor: merge entry facts into phrasing content in versions model"
```

---

### Task 2: shared-library.ts — 库存储层同步改造

**Files:**
- Modify: `lib/resume/shared-library.ts`（类型 27-50、sanitizeLibraryEntryMap 136-162、parseSharedSectionLibrary 190-209、splitEntrySection 224-278、projectEntrySection 324-367、mergeEntryMaps/preferIncomingEntryMaps 443-547）
- Test: `lib/resume/shared-library.test.ts`（已有，补充用例）

**Interfaces:**
- Consumes: Task 1 的新 `EntryModule<TEntry>` / `EntrySectionStore<TEntry>`
- Produces:
  - `SharedSectionLibrary.entrySections.work.entries: Record<string, { versions: EntryVersion<WorkEntry>[] }>` — 无 `facts`
  - `parseSharedSectionLibrary` 对旧格式（带 facts）无损迁移，幂等

- [ ] **Step 1: 写失败测试**

`lib/resume/shared-library.test.ts` 追加：

```ts
it("parseSharedSectionLibrary merges legacy facts into versions and is idempotent", () => {
  const legacy = {
    schemaVersion: 1,
    sections: Object.fromEntries(["basic_info","summary","work","education","project","skills"].map((id) => [id, { versions: [] }])),
    entrySections: {
      work: {
        entries: {
          e1: {
            facts: { company: "字节", location: "北京", startDate: "2025-06", endDate: "" },
            versions: [{ id: "v1", name: "默认", createdAt: "t", createdBy: "user", content: { title: "实习", summary: "", bullets: ["x"] } }],
          },
        },
      },
      project: { entries: {} },
    },
  };
  const parsed = parseSharedSectionLibrary(legacy);
  const entry = parsed.entrySections.work.entries.e1 as { versions: { content: WorkEntry }[]; facts?: unknown };
  expect(entry.facts).toBeUndefined();
  expect(entry.versions[0].content.company).toBe("字节");
  expect(entry.versions[0].content.title).toBe("实习");
  // 幂等：再 parse 一次结果相同
  expect(parseSharedSectionLibrary(parsed).entrySections.work.entries.e1).toEqual(entry);
});

it("split/project roundtrip preserves full entry content", () => {
  const content = emptyResumeContent();
  content.work.entries.push({ ...emptyWorkEntry(), company: "腾讯", location: "深圳", title: "运营", bullets: ["a", "b"] });
  const store = initSectionSubVersionsStore(content);
  const { library, assembly } = splitStoreToLibraryAndAssembly(store);
  const entry = Object.values(library.entrySections.work.entries)[0] as { versions: { content: WorkEntry }[]; facts?: unknown };
  expect(entry.facts).toBeUndefined();
  expect(entry.versions[0].content.location).toBe("深圳");
  const projected = projectStoreFromLibraryAndAssembly(library, assembly);
  expect(composeFromSectionSubVersions(projected).work.entries[0].company).toBe("腾讯");
});
```

- [ ] **Step 2: 跑测试确认失败**

- [ ] **Step 3: 实施改造**

要点（逐函数）：

1. 类型（27-50）：`entrySections` 的 entry 类型去掉 `facts`，泛型从 `<TFacts, TVariant>` 简化为单参数。library entries 改为：
   ```ts
   work: { entries: Record<string, { versions: EntryVersion<WorkEntry>[] }> };
   ```
2. `sanitizeLibraryEntryMap`：签名改为 `(entries: unknown, entryDefaults: WorkEntry | ProjectEntry)`；对每个 version：`content: normalizeEntryFields({ ...(legacyFacts ?? {}), ...version.content }, entryDefaults)`。注意 `normalizeEntryFields` 只吃 defaults 的键——`WorkEntry` 全字段做 defaults 即可，bullets/techStack 数组走数组分支。facts 不再写入结果。
3. `parseSharedSectionLibrary` 调用处 defaults 改为 `emptyWorkEntry()`/`emptyProjectEntry()` 的字段全集（注意 summary 是 string 不是可选——normalizeEntryFields 会补 ""）；但 techStack/bullets 数组项过滤 string 已有逻辑。
4. `splitEntrySection` / `projectEntrySection`：删 facts 拷贝行，泛型简化。
5. `mergeEntryMaps` / `preferIncomingEntryMaps`：删 facts 相关行（含 `preferIncomingEntryMaps` 里 "touched entry: incoming facts win" 注释行），entry 合并只剩 versions 合并。
6. `parseSharedSectionLibrary` 中旧数据 entry 可能带 `facts` 键——读取它参与合并（见 2），但不写入输出。

- [ ] **Step 4: 跑测试 + tsc 错误清单应缩小**

Run: `npx vitest run lib/resume/shared-library.test.ts lib/resume/experience-library.test.ts lib/resume/phrasing-usage.test.ts`
Expected: shared-library 新增用例过；experience-library / phrasing-usage 里引用 facts 的用例此时会挂——**属于 Task 3 范围，此处只需确认失败原因是 facts 引用而非逻辑错误**

- [ ] **Step 5: Commit**

```bash
git -c user.name="Forthcomming" -c user.email="864587620@qq.com" commit -am "refactor: drop entry facts from shared library storage model"
```

---

### Task 3: experience-library.ts + picker — 经历库消费侧

**Files:**
- Modify: `lib/resume/experience-library.ts`（listExperiences 28-42、addExperienceNotes 99-119）
- Modify: `lib/resume/experience-library.test.ts`、`lib/resume/phrasing-usage.test.ts` 中引用 facts 的用例
- Check only: `components/experiences/ExperienceLibrary.tsx`（消费 listExperiences 输出，接口不变则无需改）、`components/resume/editor/ExperienceLibraryPicker.tsx`（只用 versions/label，预期无需改）

**Interfaces:**
- Consumes: Task 2 的 library entry 形状
- Produces: `listExperiences` 输出形状不变（`{id, section, label, startDate, endDate, versions[]}`）——UI 层零改动

- [ ] **Step 1: 改造 listExperiences 取数来源**

label/dates 从"最完整写法"（`defaultExperienceVersion` 已存在的逻辑）的 content 取，而不是 facts：

```ts
...Object.entries(library.entrySections.work.entries).map(([id, entry]) => {
  const fullest = defaultExperienceVersion(entry.versions.map((v) => ({ ...v, role: v.content.title })));
  const content = (fullest ?? entry.versions[0])?.content;
  return {
    id, section: "work" as const,
    label: content?.company ?? "",
    startDate: content?.startDate ?? "", endDate: content?.endDate ?? "",
    versions: entry.versions.map((version) => ({ ...version, role: version.content.title })),
  };
}),
```

project 同理（`content?.name`、`role`）。filter 逻辑（41 行）不变。

- [ ] **Step 2: 改造 addExperienceNotes**

patch entry 不再带 facts：

```ts
patch.entrySections.work.entries[id] = {
  versions: [createSubVersion("补充要点", { ...version.content, bullets: [...version.content.bullets, ...bullets] })],
};
```

- [ ] **Step 3: 修测试用例**

`experience-library.test.ts`、`phrasing-usage.test.ts` 中构造 entry 的 `facts:` 字段删掉，把 company/dates 移进 version content。跑全部测试确认通过。

- [ ] **Step 4: 验证 picker 与经历库页面无需改**

`npx tsc --noEmit` 检查这两个文件无类型错误；若有，按"facts 引用 → active/fullest version content"的最小改法修。

- [ ] **Step 5: Commit**

---

### Task 4: 编辑器表单合一（用户侧核心收益）

**Files:**
- Modify: `components/resume/editor/ModularExperienceSection.tsx`（WorkFields/ProjectFields 245-251、facts/variant 分发 222-224、行 label 120-122、说明行）
- Test: 无现成 UI 测试——手动走查 + tsc

**Interfaces:**
- Consumes: `updateActiveEntryVersionContent` 现在接收完整 entry

- [ ] **Step 1: 表单改为单一对象**

`WorkFields` 签名从 `{facts, variant, onFacts, onVariant}` 改为 `{entry, onChange}`，所有字段平铺、去掉"（仅当前写法）"后缀：

```tsx
function WorkFields({ entry, onChange, dateDisplayFormat, onDateDisplayFormatChange }: {
  entry: WorkEntry;
  onChange: (value: WorkEntry) => void;
  dateDisplayFormat: DateDisplayFormat;
  onDateDisplayFormatChange: (value: DateDisplayFormat) => void;
}) {
  return <>
    <div className="grid grid-cols-2 gap-3">
      <TextField label="公司" value={entry.company} onChange={(company) => onChange({ ...entry, company })} />
      <TextField label="职位" value={entry.title} onChange={(title) => onChange({ ...entry, title })} />
      <TextField label="工作地点" value={entry.location} onChange={(location) => onChange({ ...entry, location })} />
      <div className="col-span-2"><DateRangeField startDate={entry.startDate} endDate={entry.endDate} onChange={(startDate, endDate) => onChange({ ...entry, startDate, endDate })} dateDisplayFormat={dateDisplayFormat} onDateDisplayFormatChange={onDateDisplayFormatChange} /></div>
    </div>
    <div className="mt-3"><SummaryField label="总结句" value={entry.summary ?? ""} onChange={(summary) => onChange({ ...entry, summary })} /></div>
    <div className="mt-3"><BulletList label="工作内容" bullets={entry.bullets} onChange={(bullets) => onChange({ ...entry, bullets })} /></div>
  </>;
}
```

ProjectFields 同理（项目名称/角色/时间/链接/技术栈/总结句/项目描述，全部无后缀）。

- [ ] **Step 2: 调用处改为单通道**

```tsx
<WorkFields entry={active.content as WorkEntry} onChange={(next) => updateStore((value) => updateActiveEntryVersionContent(value, "work", entryId, next))} ... />
```

- [ ] **Step 3: 删除 facts/variant 说明行**

展开区顶部那段「公司、地点、时间…在所有写法间共用…」整段删除（多写法条件渲染的容器保留——里面还剩写法管理入口逻辑）。行 label 从 `(entry.facts as WorkEntryFacts).company` 改为 `(active.content as WorkEntry).company`（120-122 行附近，`active` 已是当前写法）。

- [ ] **Step 4: 删除死 import**

`updateEntryFacts`、`WorkEntryFacts`、`WorkEntryVariant`、`ProjectEntryFacts`、`ProjectEntryVariant` 的 import 清理。`npx tsc --noEmit` 必须通过。

- [ ] **Step 5: 手动走查**

dev server 上打开简历：编辑公司/职位/bullets → 预览即时更新；切换写法 → 整个表单内容整套替换（含公司名）；新建写法 → 全套复制。

- [ ] **Step 6: Commit**

---

### Task 5: AI / JD 消费方简化

**Files:**
- Modify: `components/resume/editor/hooks/useResumeAIEdit.ts:104,389`
- Modify: `components/resume/tailor/TailorWorkspace.tsx:210,394`
- Modify: `lib/ai/jd-plan.ts:27-28` 及 49 行附近、86 行附近

- [ ] **Step 1: 三处 `{ ...entry.facts, ...version.content }` → `version.content`**

- [ ] **Step 2: jd-plan 改造**

27-28 行 `entryLabel(sectionId, facts)` 的入参改为 version content（调用处传入 content 而非 facts）；49/70/86 行附近读 entry.facts 的地方改为读 active/指定 version 的 content。具体：`store.entrySections[id].entries[entryId]` 取到 entry 后，label 用当前 activeVersion 指向的 content。逐处按编译错误修。

- [ ] **Step 3: tsc + lint + 全部测试**

`npx tsc --noEmit` 零错误、`npm run lint` 零警告、`npm test` 全过。

- [ ] **Step 4: Commit**

---

### Task 6: 端到端迁移走查（真实数据）

- [ ] **Step 1: dev server 打开现有三份简历**（字节/腾讯/杨俐燕）

逐份确认：公司名、职位、时间、bullets 完整无丢失；切换写法内容整套替换；预览渲染正确。

- [ ] **Step 2: 经历库页面走查**

列表 label/日期显示正确；补充要点流程可用；从经历添加到简历可用。

- [ ] **Step 3: 检查 localStorage 写回格式**

浏览器 console 里 `JSON.parse(localStorage.getItem(...))` 抽查：版本 content 含 company 字段、entry 无 facts 键。

- [ ] **Step 4: 云端数据确认**

Supabase 里 `section_libraries` 行读出来 parse 后版本 content 完整（云端 JSON 本身仍是旧格式没关系——读取时迁移；下次保存自然写回新格式）。

- [ ] **Step 5: 更新 ARCHITECTURE.md 数据模型小节 + 最终 commit**

5.3 节中 facts 相关描述改为"写法即完整内容"。

---

## 风险与缓解

1. **迁移丢字段**（最大风险）：缓解 = Task 1/2 的无损性单测 + Task 6 真实数据走查。转换数学上无损（键集不相交），测试锁死。
2. **云端旧格式数据**：parse 层兼容，无需服务端 migration 脚本；但注意**多设备**——另一台设备的旧代码写回旧格式会覆盖新格式，下次读取又会迁移回来，不丢数据但 format 反复横跳。缓解：本应用实际单用户使用，接受。
3. **`normalizeWorkEntry` 的 summary 提升副作用**：migrate 时可能把首条 bullet 提升为 summary（`maybePromoteEntrySummary`），改变既有数据外观。需要确认：现状 sanitize 路径不跑 normalize（jsonClone 直入）。**决策：迁移合并用 `normalizeEntry` 还是纯合并？**——用纯合并 + 手动补默认值（`normalizeEntryFields` 同款逻辑），**不触发 summary 提升**，保证数据外观零变化。Task 1 Step 4 的 `normalizeEntry(...)` 需替换为：手动构造 `{...emptyEntry(), ...facts, ...content}` 再 `normalizeEntryFields` 式清洗（数组项 string 过滤）。实施时以此为准，并在测试中加一条"bullets 首条像总结句也不会被提升"的用例。
4. **entryIdentity/stableId**：迁移 v1 时 id 由 identity 计算，与 facts 无关，不受影响。

## Self-Review 记录

- Spec 覆盖：类型改造(T1)、存储层(T2)、经历库(T3)、编辑器 UI(T4)、AI/JD(T5)、迁移验证(T6)、文档(T6) — 全覆盖
- 类型一致性：`EntryModule<TEntry>` / `EntrySectionStore<TEntry>` 在 T1 定义、T2-T5 使用一致
- 风险 3 是关键实现细节：实施时迁移函数**不得**走 `normalizeWorkEntry` 全量（避免 summary 提升副作用），用字段级合并清洗
