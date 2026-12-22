# 落地页文案减负 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 删除落地页中的元解释、总结腔和不必要机制说明，让文案更短、更直接、更像成熟工具产品。

**Architecture:** 保持现有页面结构、组件结构和视觉布局不变，只修改展示文案。集中数据仍优先放在 `constants.ts`，区块内联文案在对应组件中精简。

**Tech Stack:** Next.js 14 App Router, React, TypeScript, Tailwind CSS.

## Global Constraints

- 只处理落地页公开文案，不处理系统内 UI、后端文案或错误提示。
- 不改变落地页区块顺序、组件结构、视觉系统和动效。
- 不新增产品承诺，不加入当前产品没有的能力。
- 不修改 `app/globals.css`、`AGENTS.md` 或 `tmp/` 的未提交内容。
- 不新增依赖。
- 提交时使用：`git -c user.name=Forthcomming -c user.email=864587620@qq.com commit ...`，不要 push。

---

### Task 1: 精简集中文案数据

**Files:**
- Modify: `components/landing/constants.ts`

**Interfaces:**
- Consumes: 现有 `FEATURES`、`WORKFLOW_STEPS`、`PAIN_SOLUTIONS`、`STORY_CARDS`、`FAQS` 数据结构。
- Produces: 同名字段和类型保持不变，仅修改字符串内容。

- [ ] **Step 1: 修改 `FEATURES` 的三条描述**

将：

```ts
"每种写法都跟着经历走。上次为产品岗磨好的表达，下次投类似岗位可以直接用。"
```

改为：

```ts
"产品岗磨好的表达，下次投类似岗位直接选。"
```

将：

```ts
"公司、时间、最新进展改一次，用到这段经历的简历一起更新；某份要单独改，也能拆出来。"
```

改为：

```ts
"共用经历改一次，用到的简历一起更新；要单独改，也能拆出来。"
```

将：

```ts
"缺动作、缺结果的地方先追问，不凭空编数字。你确认事实后，它再把表达改顺。"
```

改为：

```ts
"先追问缺失的动作和结果，不凭空编数字；确认事实后再改顺表达。"
```

- [ ] **Step 2: 修改 `WORKFLOW_STEPS` 的五条描述**

分别改为：

```ts
"导入旧简历，或手动补齐。"
"留下产品向、运营向等表达。"
"挑相关经历，隐藏不相关内容。"
"在 A4 预览里检查篇幅和措辞。"
"导出与预览一致的 PDF。"
```

- [ ] **Step 3: 修改 `PAIN_SOLUTIONS` 的三条解法正文**

分别改为：

```ts
"投新岗位时，挑相关经历，隐藏不相关内容，微调后导出。"
"产品向、运营向、数据向跟着经历走。下次直接切换。"
"共用经历改一次，用到的简历一起更新；要单独改，也能拆出来。"
```

- [ ] **Step 4: 删除示例卡片里的写法编号**

在 `STORY_CARDS` 中，将：

```ts
"校园活动报名优化 · 写法 A"
"校园活动报名优化 · 写法 B"
"校园活动报名优化 · 写法 C"
```

统一改为：

```ts
"校园活动报名优化"
```

- [ ] **Step 5: 精简 FAQ 答案**

将：

```ts
"匿名即可开始。AI 改写由平台统一提供，无需自己配置 API Key；为控制滥用有基础频率限制。"
```

改为：

```ts
"匿名即可开始。AI 改写由平台统一提供，无需自己配置 API Key。"
```

- [ ] **Step 6: 检查类型与 lint**

Run:

```powershell
npm run lint
```

Expected: PASS，无 TypeScript/ESLint 错误。

- [ ] **Step 7: Commit**

```powershell
git add components/landing/constants.ts
git -c user.name=Forthcomming -c user.email=864587620@qq.com commit -m "copy: tighten landing feature and workflow text"
```

---

### Task 2: 删除区块内联解释文案

**Files:**
- Modify: `components/landing/HeroSection.tsx`
- Modify: `components/landing/StoryCardsSection.tsx`
- Modify: `components/landing/ProblemSection.tsx`
- Modify: `components/landing/InsightSection.tsx`
- Modify: `components/landing/FeaturesSection.tsx`
- Modify: `components/landing/WorkflowSection.tsx`
- Modify: `components/landing/FAQSection.tsx`
- Modify: `components/landing/FinalCTASection.tsx`

**Interfaces:**
- Consumes: Task 1 后保持不变的数据字段名。
- Produces: 页面区块结构、DOM 层级和视觉组件保持不变，只减少或替换文本节点。

- [ ] **Step 1: 精简 Hero 副标题**

在 `HeroSection.tsx` 中删除这一行及其前后的桌面换行：

```tsx
ResumeKit 把每段经历和它的不同写法收在一处。
```

保留：

```tsx
里面最可惜的，是那些磨了半天、却只用了一次的句子。
写一次，留几种，投递时挑着用。
```

- [ ] **Step 2: 删除写法示例区解释句**

在 `StoryCardsSection.tsx` 中删除侧栏段落：

```tsx
三种写法共用同一组事实，不因为岗位不同而改动经历本身。
```

删除侧栏底部盒子：

```tsx
变化的，是切入角度和表达顺序。
```

保留「事实基础不变」、经历标题、三个事实点和移动端滑动提示。

- [ ] **Step 3: 删除痛点区元解释和总结腔**

在 `ProblemSection.tsx` 中删除副标题段落：

```tsx
从公开求职社区的常见讨论里，挑出三个最典型的问题。
```

删除底部总结段落：

```tsx
问题不在你不够细心，而在文件装不下“一段经历的多种用法”。
```

- [ ] **Step 4: 精简 Insight 区**

在 `InsightSection.tsx` 中删除标题下解释段：

```tsx
每段经历单独保存，写法也放在经历下面。做简历时，只决定用哪几段、每段用哪种说法。
```

将：

```tsx
改一处，所有用到它的简历同步更新
```

改为：

```tsx
改一处，多份同步
```

将简历行内的：

```tsx
字节实习选了{r.picks[0] ? "「产品向」" : r.picks[1] ? "「运营向」" : "「数据向」"}写法
```

改为：

```tsx
使用{r.picks[0] ? "「产品向」" : r.picks[1] ? "「运营向」" : "「数据向」"}
```

删除：

```tsx
两份简历互不干扰，却共用同一段经历。
```

- [ ] **Step 5: 精简核心功能区**

在 `FeaturesSection.tsx` 中删除副标题段落：

```tsx
真正耗人的不是复制粘贴，而是每次投递前都要重新组织一遍表达。
```

删除主卡右上角 badge 的完整 span：

```tsx
<span className="rounded-full border border-signal/15 bg-white/80 px-3 py-1 text-[11px] font-semibold tracking-[0.12em] text-signal">
  核心机制
</span>
```

保留功能标题、描述、标签和演示视觉。

- [ ] **Step 6: 删除工作流程区副标题**

在 `WorkflowSection.tsx` 中删除：

```tsx
把重复劳动前置成一次整理：先建库，之后每次只做选择和微调。
```

- [ ] **Step 7: 删除 FAQ 左侧说明句**

在 `FAQSection.tsx` 中删除：

```tsx
关于多版简历、AI 改写和数据安全，先把关键问题说清楚。
```

保留 FAQ 标题、quick facts 和问答列表。

- [ ] **Step 8: 删除 Final CTA 的重复说明句**

在 `FinalCTASection.tsx` 中删除：

```tsx
把经历和写法收在一处。下次投递，挑出来，微调，导出。
```

保留标题、CTA 和底部：

```tsx
匿名可用 · AI 无需配置 · 可导出 PDF
```

- [ ] **Step 9: 检查 lint**

Run:

```powershell
npm run lint
```

Expected: PASS，无 TypeScript/ESLint 错误。

- [ ] **Step 10: Commit**

```powershell
git add components/landing/HeroSection.tsx components/landing/StoryCardsSection.tsx components/landing/ProblemSection.tsx components/landing/InsightSection.tsx components/landing/FeaturesSection.tsx components/landing/WorkflowSection.tsx components/landing/FAQSection.tsx components/landing/FinalCTASection.tsx
git -c user.name=Forthcomming -c user.email=864587620@qq.com commit -m "copy: remove explanatory landing page text"
```

---

### Task 3: 视觉与构建验证

**Files:**
- No production files modified.
- Temporary verification scripts may be created outside the repo or deleted after use.

**Interfaces:**
- Consumes: Task 1 和 Task 2 完成后的落地页。
- Produces: 可提交的验证结果；无临时文件残留。

- [ ] **Step 1: 确认 dev server 可访问**

Run:

```powershell
try { (Invoke-WebRequest -UseBasicParsing -Uri http://localhost:3000/ -TimeoutSec 5).StatusCode } catch { $_.Exception.Message }
```

Expected: `200`

如果 dev server 不在运行，启动：

```powershell
npm run dev
```

- [ ] **Step 2: 桌面端视觉检查**

用 Puppeteer 在 `1440x900` 打开 `http://localhost:3000/`，等待首屏动画结束，检查：

- Hero 副标题只剩两行核心文案；
- 首屏设备和底部三步导航完整可见；
- 写法示例区没有侧栏解释句和底部总结盒；
- 痛点区没有副标题和底部总结句；
- Insight 标题下没有解释段；
- 功能区没有副标题和「核心机制」badge；
- 工作流程区没有副标题；
- FAQ 左侧没有说明句；
- Final CTA 标题下没有重复说明句。

- [ ] **Step 3: 移动端视觉检查**

用 Puppeteer 在 `390x844` 打开 `http://localhost:3000/`，检查：

```js
document.documentElement.scrollWidth <= document.documentElement.clientWidth
```

Expected: `true`

同时确认删除文字后各区块没有明显空洞、重叠或溢出。

- [ ] **Step 4: 运行 lint**

Run:

```powershell
npm run lint
```

Expected: PASS。

- [ ] **Step 5: 停止占用 3000 的 dev server 后运行 build**

先确认进程属于本项目的 Next dev server：

```powershell
$conn = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
if ($conn) { Get-CimInstance Win32_Process -Filter "ProcessId=$($conn.OwningProcess)" | Select-Object ProcessId,Name,CommandLine }
```

确认 `CommandLine` 指向 `E:\graduateschool\resume\node_modules\next\...` 后停止该进程，再运行：

```powershell
npm run build
```

Expected: PASS。

- [ ] **Step 6: 清理临时验证文件并重启 dev server**

删除本次验证临时创建的 `.tmp-*.js` 或截图脚本；不要删除 `tmp/` 目录。重新启动：

```powershell
npm run dev
```

Expected: `http://localhost:3000` 可访问。

- [ ] **Step 7: 最终检查 git 状态**

Run:

```powershell
git status --short
```

Expected:

- 没有 `.tmp-*.js` 未跟踪文件；
- `app/globals.css`、`AGENTS.md`、`tmp/` 仍保持未提交且未被本轮修改；
- 本轮生产代码修改已经提交。
