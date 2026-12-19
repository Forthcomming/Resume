# Shared Section Versions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把模块子版本文案提升为账号级素材柜，每份简历只持久化组装配置（启用版本、经历开关、板块顺序）；新建简历保持空白。

**Architecture:** 新增纯函数层 `SharedSectionLibrary` + `ResumeAssemblyConfig`，与现有编辑器投影视图 `SectionSubVersionsStore` 双向转换；本地用独立 localStorage 键存 library，简历侧键/字段改存 assembly；云端 library 进 `section_libraries` 表，assembly 仍写在 `resumes.version_store`。编辑器 hook 继续操作投影 store，保存时拆分写入。

**Tech Stack:** TypeScript、Vitest、Next.js 14 Server Actions、Supabase Postgres jsonb、localStorage

**Spec:** `docs/superpowers/specs/2026-11-03-shared-section-versions-design.md`

## Global Constraints

- 有子版本的板块全部进素材柜（含 basic_info / summary / education / skills / work / project）
- 文案共享；每份简历各自记住 activeVersionId、经历 enabled、sectionOrder（及 sectionTitles / dateDisplayFormat）
- 新建简历保持空白，不自动挂入素材柜已有内容
- JD 定制产生的文案改写必须落成**新子版本**，且只在该副本 assembly 启用，禁止静默改写共享版本正文
- 删除素材柜版本时：若仍被任一简历启用，默认**阻止删除**（或实现计划内统一为回退到同条目另一版本；本计划采用阻止删除）
- 不新建素材库管理页；不改预览版式；最小改动打通持久化与合成
- 提交信息不写 Co-Authored-By；用户未要求时不 `git push`

## File map

| File | Responsibility |
|---|---|
| `lib/resume/shared-library.ts` | Library / assembly 类型、empty、sanitize、split、project、compose、migrate |
| `lib/resume/shared-library.test.ts` | 上述纯函数单测 |
| `lib/resume/shared-library-storage.ts` | 本地 library 读写键 |
| `lib/resume/versions.ts` | 保留投影 store API；导出所需类型；不在此塞 library 逻辑 |
| `services/section-library.ts` | 云端 library get/upsert |
| `services/resume-content.ts` | workspace 读写改为 library + assembly |
| `services/resumes.ts` | createResume 空白 assembly；createResumeWorkspace 适配 |
| `app/resume/[id]/actions.ts` | save 动作带 library |
| `components/resume/editor/hooks/useResumePersistence.ts` | 加载/保存拆分与合并 |
| `lib/auth/anonymous.ts` | 登录合并时合并 library |
| `supabase/migrations/YYYYMMDDHHMMSS_section_libraries.sql` | 用户级 library 表 |
| `docs/ARCHITECTURE.md` | 同步双层模型一句说明 |

---

### Task 1: Library / assembly 类型与空对象

**Files:**
- Create: `lib/resume/shared-library.ts`
- Create: `lib/resume/shared-library.test.ts`
- Modify: none yet beyond imports from `versions.ts` / `content.ts`

**Interfaces:**
- Produces: `SharedSectionLibrary`, `ResumeAssemblyConfig`, `emptySharedSectionLibrary()`, `emptyResumeAssemblyConfig()`, `SHARED_LIBRARY_SCHEMA = 1`, `ASSEMBLY_SCHEMA = 1`

- [ ] **Step 1: Write failing tests for empty shapes**

```ts
import { describe, expect, it } from "vitest";
import {
  emptyResumeAssemblyConfig,
  emptySharedSectionLibrary,
} from "@/lib/resume/shared-library";
import { SECTION_IDS } from "@/lib/resume/versions";

describe("emptySharedSectionLibrary", () => {
  it("has schemaVersion 1 and empty version lists for every section", () => {
    const lib = emptySharedSectionLibrary();
    expect(lib.schemaVersion).toBe(1);
    for (const id of SECTION_IDS) {
      expect(lib.sections[id].versions).toEqual([]);
    }
    expect(lib.entrySections.work.entries).toEqual({});
    expect(lib.entrySections.project.entries).toEqual({});
  });
});

describe("emptyResumeAssemblyConfig", () => {
  it("starts blank: no entry order, empty active ids allowed as empty string", () => {
    const a = emptyResumeAssemblyConfig();
    expect(a.schemaVersion).toBe(1);
    expect(a.sectionOrder).toEqual([...SECTION_IDS]);
    expect(a.entrySections.work.order).toEqual([]);
    expect(a.entrySections.project.order).toEqual([]);
    for (const id of SECTION_IDS) {
      expect(a.sections[id].activeVersionId).toBe("");
    }
  });
});
```

- [ ] **Step 2: Run tests — expect FAIL (module missing)**

Run: `npm test -- lib/resume/shared-library.test.ts`
Expected: fail to resolve `@/lib/resume/shared-library`

- [ ] **Step 3: Implement types + empty helpers**

In `lib/resume/shared-library.ts`, define:

```ts
export const SHARED_LIBRARY_SCHEMA = 1 as const;
export const ASSEMBLY_SCHEMA = 1 as const;

export type SharedSectionLibrary = {
  schemaVersion: typeof SHARED_LIBRARY_SCHEMA;
  sections: { [K in SectionId]: { versions: SectionSubVersion<ResumeContent[K]>[] } };
  entrySections: {
    work: {
      entries: Record<
        string,
        { facts: WorkEntryFacts; versions: EntryVersion<WorkEntryVariant>[] }
      >;
    };
    project: {
      entries: Record<
        string,
        { facts: ProjectEntryFacts; versions: EntryVersion<ProjectEntryVariant>[] }
      >;
    };
  };
};

export type ResumeAssemblyConfig = {
  schemaVersion: typeof ASSEMBLY_SCHEMA;
  sectionOrder: SectionId[];
  sectionTitles: Partial<Record<SectionId, string>>;
  dateDisplayFormat?: DateDisplayFormat;
  sections: { [K in SectionId]: { activeVersionId: string } };
  entrySections: {
    work: {
      order: string[];
      entries: Record<string, { enabled: boolean; activeVersionId: string }>;
    };
    project: {
      order: string[];
      entries: Record<string, { enabled: boolean; activeVersionId: string }>;
    };
  };
};
```

Import `SectionId`, `SectionSubVersion`, `EntryVersion`, `WorkEntryFacts`, `WorkEntryVariant`, `ProjectEntryFacts`, `ProjectEntryVariant`, `SECTION_IDS` from `versions.ts`; `ResumeContent` from `content.ts`; `DateDisplayFormat` / default from `date-display.ts`. Implement `emptySharedSectionLibrary` / `emptyResumeAssemblyConfig` to satisfy tests.

- [ ] **Step 4: Run tests — expect PASS**

Run: `npm test -- lib/resume/shared-library.test.ts`

- [ ] **Step 5: Commit**

```bash
git add lib/resume/shared-library.ts lib/resume/shared-library.test.ts
git commit -m "feat: add shared section library and assembly empty types"
```

---

### Task 2: splitStore / projectStore 往返

**Files:**
- Modify: `lib/resume/shared-library.ts`
- Modify: `lib/resume/shared-library.test.ts`

**Interfaces:**
- Consumes: `SectionSubVersionsStore` from `versions.ts`
- Produces: `splitStoreToLibraryAndAssembly(store) => { library, assembly }`, `projectStoreFromLibraryAndAssembly(library, assembly) => SectionSubVersionsStore`

- [ ] **Step 1: Write failing round-trip test**

```ts
import { initSectionSubVersionsStore } from "@/lib/resume/versions";
import { emptyResumeContent } from "@/lib/resume/content";
import {
  projectStoreFromLibraryAndAssembly,
  splitStoreToLibraryAndAssembly,
} from "@/lib/resume/shared-library";

it("round-trips a store through split + project", () => {
  const content = emptyResumeContent();
  content.basic_info.name = "测试";
  content.summary.text = "简介";
  const store = initSectionSubVersionsStore(content);
  const { library, assembly } = splitStoreToLibraryAndAssembly(store);
  const projected = projectStoreFromLibraryAndAssembly(library, assembly);
  expect(projected.sections.summary.versions[0].content).toEqual(
    store.sections.summary.versions[0].content
  );
  expect(projected.sections.summary.activeVersionId).toBe(
    store.sections.summary.activeVersionId
  );
  expect(projected.sectionOrder).toEqual(store.sectionOrder);
});
```

Also add a case with one work entry (two variants) asserting library has both versions and assembly only has activeVersionId + enabled.

- [ ] **Step 2: Run — expect FAIL (functions missing)**

- [ ] **Step 3: Implement split + project**

Rules:
- split: copy all `versions` / entry `facts`+`versions` into library; copy order/titles/dateFormat/active/enabled into assembly
- project: rebuild `SectionSubVersionsStore` schemaVersion 2; for missing activeVersionId, pick `versions[0]?.id ?? ""`; for entry ids in assembly.order missing from library, skip; library entry ids not in assembly.order are omitted from projected order (简历未选入)

- [ ] **Step 4: Run — expect PASS**

- [ ] **Step 5: Commit**

```bash
git add lib/resume/shared-library.ts lib/resume/shared-library.test.ts
git commit -m "feat: split and project shared library vs resume assembly"
```

---

### Task 3: compose + migrateFromLegacyStores

**Files:**
- Modify: `lib/resume/shared-library.ts`
- Modify: `lib/resume/shared-library.test.ts`

**Interfaces:**
- Produces: `composeContentFromLibraryAndAssembly(library, assembly) => ResumeContent`, `migrateLegacyStoresToLibraryAndAssemblies(stores: { resumeId: string; store: SectionSubVersionsStore }[]) => { library: SharedSectionLibrary; assemblies: Record<string, ResumeAssemblyConfig> }`

- [ ] **Step 1: Failing tests**

```ts
it("compose matches composeFromSectionSubVersions on projected store", () => {
  const store = initSectionSubVersionsStore(/* content with work entry */);
  const { library, assembly } = splitStoreToLibraryAndAssembly(store);
  const fromCompose = composeContentFromLibraryAndAssembly(library, assembly);
  const fromLegacy = composeFromSectionSubVersions(
    projectStoreFromLibraryAndAssembly(library, assembly)
  );
  expect(fromCompose).toEqual(fromLegacy);
});

it("migrate merges versions by id and keeps per-resume active pointers", () => {
  // storeA and storeB share same version id for summary with same content
  // storeB has different activeVersionId for summary
  const { library, assemblies } = migrateLegacyStoresToLibraryAndAssemblies([
    { resumeId: "a", store: storeA },
    { resumeId: "b", store: storeB },
  ]);
  expect(library.sections.summary.versions).toHaveLength(/* unique ids */);
  expect(assemblies.a.sections.summary.activeVersionId).toBe(
    storeA.sections.summary.activeVersionId
  );
  expect(assemblies.b.sections.summary.activeVersionId).toBe(
    storeB.sections.summary.activeVersionId
  );
});
```

Conflict rule for migrate: same `version.id` → keep the one with later `createdAt`; if equal, keep first seen.

- [ ] **Step 2: Run — expect FAIL**

- [ ] **Step 3: Implement compose (delegate to project + existing `composeFromSectionSubVersions`) and migrate**

- [ ] **Step 4: Run — expect PASS**

- [ ] **Step 5: Commit**

```bash
git add lib/resume/shared-library.ts lib/resume/shared-library.test.ts
git commit -m "feat: compose and migrate legacy version stores into shared library"
```

---

### Task 4: 本地 library 存储 + assembly 键

**Files:**
- Create: `lib/resume/shared-library-storage.ts`
- Modify: `lib/resume/shared-library.test.ts` (node 可测的 sanitize/parse；storage 用 vitest stub 或只测 parse)
- Modify: `lib/resume/versions.ts` — 增加 `parseResumeAssemblyConfig` / `isAssemblyConfig` 识别，避免把旧整包 store 当 assembly

**Interfaces:**
- Produces: `SHARED_LIBRARY_LOCAL_KEY = "resume-shared-library:v1"`, `readLocalSharedLibrary()`, `writeLocalSharedLibrary(lib)`, `parseSharedSectionLibrary(raw)`, `parseResumeAssemblyConfig(raw)`, `isResumeAssemblyConfig(value)`

- [ ] **Step 1: Tests for parse/sanitize**

```ts
it("parseSharedSectionLibrary returns empty on null/garbage", () => {
  expect(parseSharedSectionLibrary(null).sections.summary.versions).toEqual([]);
});

it("isResumeAssemblyConfig accepts assembly schema and rejects schemaVersion 2 store", () => {
  expect(isResumeAssemblyConfig(emptyResumeAssemblyConfig())).toBe(true);
  expect(isResumeAssemblyConfig(initSectionSubVersionsStore(emptyResumeContent()))).toBe(false);
});
```

- [ ] **Step 2: Implement parse helpers + localStorage read/write (guard `typeof window`)**

Assembly local persistence: keep using `sectionSubVersionsKey(resumeId)` but save **assembly JSON** (schemaVersion 1 assembly). On read: if legacy store (schemaVersion 2), caller migrates (Task 5).

- [ ] **Step 3: Run tests PASS**

- [ ] **Step 4: Commit**

```bash
git add lib/resume/shared-library-storage.ts lib/resume/shared-library.ts lib/resume/shared-library.test.ts lib/resume/versions.ts
git commit -m "feat: parse and persist shared library locally"
```

---

### Task 5: 接线 useResumePersistence（本地路径）

**Files:**
- Modify: `components/resume/editor/hooks/useResumePersistence.ts`
- Modify: `lib/resume/local-storage.ts` if save helpers need assembly+library

**Interfaces:**
- Consumes: `readLocalSharedLibrary`, `writeLocalSharedLibrary`, `splitStoreToLibraryAndAssembly`, `projectStoreFromLibraryAndAssembly`, `migrateLegacyStoresToLibraryAndAssemblies`
- Editor still exposes `store: SectionSubVersionsStore | null`

- [ ] **Step 1: On init (client)**

1. `readLocalSharedLibrary()`
2. `readSectionSubVersionsStore(id)` raw
3. If raw is legacy `SectionSubVersionsStore` (schemaVersion 2): run migrate for **all** local resume ids that still have legacy stores once（用 index 列出 id；合并进 library；为每个 id 写 assembly；写 library）；标记 `localStorage.setItem("resume-shared-library-migrated:v1", "1")`
4. `projectStoreFromLibraryAndAssembly(library, assembly)` → `setStore`
5. 若无 assembly 且无 legacy：空白 `emptyResumeAssemblyConfig` + 现有 library → 空投影（新建空白）

- [ ] **Step 2: On save (debounced path already in hook)**

```ts
const { library: nextLib, assembly } = splitStoreToLibraryAndAssembly(nextStore);
// merge nextLib into readLocalSharedLibrary by version id (nextLib wins for touched ids)
writeLocalSharedLibrary(merged);
saveSectionSubVersionsStore(id, assembly as unknown as SectionSubVersionsStore);
// 实际应改 save 函数签名为 assembly；若暂用原函数，确保写入的是 assembly JSON
persistLocalDraft(id, composeFromSectionSubVersions(nextStore));
```

Prefer renaming local save to `saveResumeAssemblyConfig(resumeId, assembly)` in `shared-library-storage.ts` and call that.

- [ ] **Step 3: Manual check**

Run: `npm run dev`，打开两份本地简历：在 A 改某子版本文案，打开 B（若启用同一 versionId）应看到更新；在 A 切换启用版本，B 的启用不变。新建简历应为空。

- [ ] **Step 4: Commit**

```bash
git add components/resume/editor/hooks/useResumePersistence.ts lib/resume/shared-library-storage.ts lib/resume/local-storage.ts
git commit -m "feat: wire local persistence to shared library and per-resume assembly"
```

---

### Task 6: createResume 空白 + 云端 library 表

**Files:**
- Create: `supabase/migrations/20261103220000_section_libraries.sql`
- Create: `services/section-library.ts`
- Modify: `services/resumes.ts`
- Modify: `services/resume-content.ts`
- Modify: `app/resume/[id]/actions.ts`（若 save 需同时 upsert library）

**SQL:**

```sql
create table if not exists public.section_libraries (
  user_id uuid primary key references auth.users (id) on delete cascade,
  library jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.section_libraries enable row level security;

create policy "section_libraries_select_own"
  on public.section_libraries for select
  using (auth.uid() = user_id);

create policy "section_libraries_upsert_own"
  on public.section_libraries for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
```

- [ ] **Step 1: `createResume` / 本地新建 使用 empty content + empty assembly，不 `initSectionSubVersionsStore` 灌满默认版本正文以外的共享内容**

空白定义：`content = emptyResumeContent()`；assembly = `emptyResumeAssemblyConfig()`；不把现有 library 经历写入 assembly.order。

若 `initSectionSubVersionsStore(empty)` 仍会创建空 versions，split 后 library 可能多出空壳版本——创建时改为直接写 empty assembly，不往 library 合并空 versions。

- [ ] **Step 2: Implement `getSectionLibrary` / `upsertSectionLibrary` in `services/section-library.ts`（对齐 `canPersistToCloud`）**

- [ ] **Step 3: `saveResumeWorkspace` 改为保存 assembly 到 `version_store`，并 upsert library**

Signature suggestion:

```ts
saveResumeWorkspace(
  id: string,
  content: ResumeContent,
  assembly: ResumeAssemblyConfig,
  library: SharedSectionLibrary
): Promise<boolean>
```

- [ ] **Step 4: `getResumeWorkspace` 返回 `{ content, assembly, library, updatedAt }`；页面 hydration 投影成 store**

- [ ] **Step 5: Commit**

```bash
git add supabase/migrations/20261103220000_section_libraries.sql services/section-library.ts services/resumes.ts services/resume-content.ts app/resume/[id]/actions.ts components/resume/editor/hooks/useResumePersistence.ts
git commit -m "feat: blank resume create and cloud section library persistence"
```

---

### Task 7: 登录合并、JD 定制写新版本、文档

**Files:**
- Modify: `lib/auth/anonymous.ts`
- Modify: `lib/resume/tailored-copy.ts`（及 JD 应用动作路径）
- Modify: `docs/ARCHITECTURE.md`
- Test: extend unit tests if tailor helpers are pure

- [ ] **Step 1: anonymous upload 合并本地 library 与云端 library（按 version id / createdAt 规则与 migrate 相同）**

- [ ] **Step 2: JD / tailor 改写 bullet 或 summary 时**

- 在 library 对应 entry/section **新增** version（名称如「JD 适配 · {岗位}」）
- 仅在**新简历** assembly 将 activeVersionId 指到新版本
- 禁止 `update` 已有共享 version.content

- [ ] **Step 3: 删除版本 API（若 UI 有删除）**

若 `assemblies` 任一启用该 id → throw / 返回错误，UI 提示先改启用

- [ ] **Step 4: Update `docs/ARCHITECTURE.md` §5.3 为双层模型摘要（指向本 spec）**

- [ ] **Step 5: Run full relevant tests**

Run: `npm test -- lib/resume/shared-library.test.ts lib/resume/versions.test.ts`
Run: `npm run lint`

- [ ] **Step 6: Commit**

```bash
git add lib/auth/anonymous.ts lib/resume/tailored-copy.ts docs/ARCHITECTURE.md
git commit -m "feat: merge shared library on login and isolate JD rewrites as new versions"
```

---

## Spec coverage checklist

| Spec 要求 | Task |
|---|---|
| 账号素材柜 + 简历组装 | 1–2 |
| 全板块版本进柜 | 1–2 |
| 每简历 active / enabled / order | 2, 5 |
| 打开合成 | 3, 5–6 |
| 保存拆分写 | 5–6 |
| 新建空白 | 6 |
| 老数据迁移 | 3, 5 |
| 删版本保护 | 7 |
| JD 新版本不污染 | 7 |
| 本地/云端一致 | 4–7 |

## Placeholder scan

无 TBD；迁移冲突与删版本策略已写死为「较新 createdAt」与「阻止删除」。
