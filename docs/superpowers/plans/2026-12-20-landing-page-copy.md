# 落地页文案重构实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将 ResumeKit 落地页从机制说明式文案改为以「好写法不该只用一次」为核心的真实痛点叙事，并同步修正过时 BYOK FAQ。

**Architecture:** 保持现有视觉组件、样式、动效和交互不变，只替换文案、首屏分词内容、FAQ/示例常量，并在 `LandingPage` 中调整既有区块顺序。写法示例区移动到 Hero 之后，作为核心价值证据。

**Tech Stack:** Next.js 14 App Router、React、TypeScript、Tailwind CSS、lucide-react。

## Global Constraints

- 只修改 `components/landing/` 下的落地页文件，不修改产品功能逻辑。
- 不修改 `app/globals.css` 当前未提交的无关变更。
- 不处理 `tmp/` 目录。
- 不新增依赖。
- 不使用「资产、沉淀、赋能、机制、工作流、闭环」等抽象词作为新文案核心表达。
- 不承诺录用结果、通过率、投递追踪、自动 JD 匹配或简历评分。
- FAQ 不得再出现 BYOK、设置页配置自己的 DeepSeek API Key。
- 保留现有组件结构、视觉风格、动画类和响应式布局；只允许调整 `LandingPage` 中既有 section 的顺序。
- 提交时使用：`git -c user.name=Forthcomming -c user.email=864587620@qq.com commit ...`

---

### Task 1: 更新共享文案常量与 FAQ

**Files:**
- Modify: `components/landing/constants.ts`

**Interfaces:**
- Consumes: 现有 `FEATURES`、`WORKFLOW_STEPS`、`STORY_CARDS`、`FAQS` 的导出结构。
- Produces: 同名字符串常量；字段名 `title`、`description`、`accent`、`icon`、`label`、`role`、`company`、`bullets`、`question`、`answer` 保持不变，供现有组件消费。

- [ ] **Step 1: 用以下文案替换 `FEATURES`**

```ts
export const FEATURES = [
  {
    title: "写过的，下次直接选",
    description:
      "每种写法都跟着经历走。上次为产品岗磨好的表达，下次投类似岗位可以直接用。",
    accent: "blue" as const,
    icon: "layers",
  },
  {
    title: "经历更新，不用逐份补",
    description:
      "公司、时间、最新进展改一次，用到这段经历的简历一起更新；某份要单独改，也能拆出来。",
    accent: "teal" as const,
    icon: "target",
  },
  {
    title: "AI 先问清楚，再动笔",
    description:
      "缺动作、缺结果的地方先追问，不凭空编数字。你确认事实后，它再把表达改顺。",
    accent: "purple" as const,
    icon: "sparkles",
  },
] as const;
```

- [ ] **Step 2: 用以下文案替换 `WORKFLOW_STEPS`**

```ts
export const WORKFLOW_STEPS = [
  { label: "放进经历", accent: "blue" as const },
  { label: "准备几种写法", accent: "teal" as const },
  { label: "按岗位挑选", accent: "purple" as const },
  { label: "预览微调", accent: "amber" as const },
  { label: "导出 PDF", accent: "ink" as const },
] as const;
```

- [ ] **Step 3: 用同一事实基础的三种写法替换 `STORY_CARDS`**

```ts
export const STORY_CARDS = [
  {
    role: "产品向写法",
    accent: "blue" as const,
    company: "校园活动报名优化 · 写法 A",
    bullets: [
      "围绕校园活动报名流程，访谈 12 名用户并整理核心诉求，提炼流程简化方案",
      "协调设计、研发完成方案评审与排期，推动新版报名流程按期上线",
      "上线后报名完成率提升 18%，复盘关键路径并沉淀迭代建议",
    ],
  },
  {
    role: "数据向写法",
    accent: "teal" as const,
    company: "校园活动报名优化 · 写法 B",
    bullets: [
      "梳理校园活动报名漏斗，定位信息填写页为关键流失环节",
      "基于 12 名用户访谈与行为数据交叉验证，评估流程简化方案优先级",
      "上线后持续跟踪转化数据，报名完成率提升 18%",
    ],
  },
  {
    role: "设计向写法",
    accent: "purple" as const,
    company: "校园活动报名优化 · 写法 C",
    bullets: [
      "参与校园活动报名流程优化，基于 12 名用户访谈梳理关键触点与阻塞点",
      "配合输出新版流程的信息结构与交互方案，减少重复填写和返回操作",
      "与产品、研发协作推进落地，上线后报名完成率提升 18%",
    ],
  },
] as const;
```

- [ ] **Step 4: 用以下内容替换 `FAQS`**

```ts
export const FAQS = [
  {
    question: "ResumeKit 和其他简历工具有什么不同？",
    answer:
      "普通工具里，每份简历都是独立文件；ResumeKit 里，不同简历可以共用同一段经历。改经历不用逐份改，写法也能反复用。",
  },
  {
    question: "需要注册吗？有 AI 功能吗？",
    answer:
      "匿名即可开始。AI 改写由平台统一提供，无需自己配置 API Key；为控制滥用有基础频率限制。",
  },
  {
    question: "AI 会编造经历吗？",
    answer:
      "AI 会围绕缺失的动作、对象和结果追问，不凭空编造数字或成果；最终是否采用仍由你决定。",
  },
  {
    question: "我的简历数据安全吗？",
    answer:
      "简历内容仅用于为你提供编辑与优化服务，不会用于对外展示。你可以随时在「我的简历」里删除自己的简历。",
  },
  {
    question: "支持导出哪些格式？",
    answer:
      "目前支持导出 PDF，版式与编辑预览保持一致。暂不支持 Word 等多格式导出。",
  },
  {
    question: "没有现成简历可以开始吗？",
    answer:
      "可以。新建空白简历，按板块填写经历与技能；也可以在新建时直接勾选已有经历带入，再针对目标岗位切换写法。",
  },
] as const;
```

- [ ] **Step 5: 验证共享常量中没有过时 BYOK 表述**

Run:

```powershell
Select-String -Path components/landing/constants.ts -Pattern "BYOK|设置页配置自己的 DeepSeek API Key"
```

Expected: 无输出。

- [ ] **Step 6: 提交**

```powershell
git add components/landing/constants.ts
git -c user.name=Forthcomming -c user.email=864587620@qq.com commit -m "copy: rewrite landing feature and FAQ messaging"
```

---

### Task 2: 更新首屏、导航和结尾 CTA

**Files:**
- Modify: `components/landing/HeroSection.tsx`
- Modify: `components/landing/LandingNav.tsx`
- Modify: `components/landing/FinalCTASection.tsx`

**Interfaces:**
- Consumes: 现有 `EnterSystemButton`、`HeroMockup`、`HeroBurst`、`ArrowDown`、`ArrowRight`。
- Produces: 相同导出的 `HeroSection`、`LandingNav`、`FinalCTASection` 组件；props 和路由行为不变。

- [ ] **Step 1: 更新 Hero 小标签**

将原来的：

```tsx
模块化简历工具 · 经历 × 写法 × 组合
```

替换为：

```tsx
校招简历 · 好写法不该只用一次
```

- [ ] **Step 2: 更新 Hero 主标题分词动画**

将 `h1` 内的七个 `hero-word` span 替换为以下结构，保留动画延迟递增节奏：

```tsx
<span className="hero-word" style={{ animationDelay: "2.0s" }}>你的</span>
<span className="hero-word" style={{ animationDelay: "2.12s" }}>文件夹里，</span>
<br className="hidden sm:block" />
<span className="hero-word" style={{ animationDelay: "2.26s" }}>躺着</span>
<span className="hero-word text-signal" style={{ animationDelay: "2.38s" }}>几份</span>
<span className="hero-word" style={{ animationDelay: "2.5s" }}>「简历_final.docx」？</span>
```

- [ ] **Step 3: 更新 Hero 副标题**

将副标题替换为：

```tsx
里面最可惜的，是那些磨了半天、却只用了一次的句子。
<br className="hidden md:block" />
ResumeKit 把每段经历和它的不同写法收在一处。写一次，留几种，投递时挑着用。
```

- [ ] **Step 4: 更新 Hero CTA 与副链**

主按钮文案：

```tsx
开始整理我的经历
```

副链 `href` 从 `#features` 改为 `#stories`，文案改为：

```tsx
看看三种写法
```

- [ ] **Step 5: 更新导航按钮**

在 `LandingNav.tsx` 中将按钮文案改为：

```tsx
开始整理我的经历
```

- [ ] **Step 6: 更新结尾 CTA**

在 `FinalCTASection.tsx` 中将标题替换为：

```tsx
好句子，不该用完就被埋进文件里。
```

正文替换为：

```tsx
把经历和写法收在一处。下次投递，挑出来，微调，导出。
```

按钮文案替换为：

```tsx
开始整理我的经历
```

底部小字替换为：

```tsx
匿名可用 · AI 无需配置 · 可导出 PDF
```

- [ ] **Step 7: 验证首屏与 CTA 文案存在**

Run:

```powershell
Select-String -Path components/landing/HeroSection.tsx,components/landing/LandingNav.tsx,components/landing/FinalCTASection.tsx -Pattern "开始整理我的经历"
```

Expected: 至少 3 处匹配。

- [ ] **Step 8: 提交**

```powershell
git add components/landing/HeroSection.tsx components/landing/LandingNav.tsx components/landing/FinalCTASection.tsx
git -c user.name=Forthcomming -c user.email=864587620@qq.com commit -m "copy: rewrite landing hero and calls to action"
```

---

### Task 3: 更新问题、洞察、流程、示例区块并调整顺序

**Files:**
- Modify: `components/landing/ProblemSection.tsx`
- Modify: `components/landing/InsightSection.tsx`
- Modify: `components/landing/FeaturesSection.tsx`
- Modify: `components/landing/WorkflowSection.tsx`
- Modify: `components/landing/StoryCardsSection.tsx`
- Modify: `components/landing/LandingPage.tsx`

**Interfaces:**
- Consumes: Task 1 更新后的 `FEATURES`、`WORKFLOW_STEPS`、`STORY_CARDS`。
- Produces: 相同导出的 section 组件；`LandingPage` 的区块顺序变为 Hero → StoryCards → Problem → Insight → Features → Workflow → FAQ → FinalCTA。

- [ ] **Step 1: 更新问题区文案**

在 `ProblemSection.tsx` 中将 `PAINS` 替换为：

```ts
const PAINS = [
  {
    icon: FileX2,
    title: "上次写过，找不到",
    body: "只记得自己好像写过一版更好的，却想不起是在腾讯版、字节版，还是那天的 final 里。",
  },
  {
    icon: Copy,
    title: "这次改好，下次又重写",
    body: "为产品岗磨好的说法，下个月投类似岗位还是用不上。它跟着那份文件一起被关掉了。",
  },
  {
    icon: FolderOpen,
    title: "经历更新，文件分批过时",
    body: "实习进展补在字节版里，腾讯版还停在上周。改得越多，越不敢确定哪份才是新的。",
  },
] as const;
```

标题替换为：

```tsx
简历文件越改越多，好句子却越埋越深。
```

底部总结替换为：

```tsx
文件装得下一页简历，却装不好一段经历的几种说法。
```

- [ ] **Step 2: 更新洞察区文案**

在 `InsightSection.tsx` 中将标题替换为：

```tsx
简历可以有很多份，经历只该有一份。
```

正文替换为：

```tsx
每段经历单独保存，写法也放在经历下面。做简历时，只决定用哪几段、每段用哪种说法。
```

图示左侧标签替换为：

```tsx
经历 · 只保存一份
```

图示右侧标签替换为：

```tsx
每份简历 · 只负责挑选
```

图示底部说明替换为：

```tsx
两份简历互不干扰，却共用同一段经历。
```

- [ ] **Step 3: 更新功能区标题**

在 `FeaturesSection.tsx` 中将标题替换为：

```tsx
省下来的，不只是时间。
```

- [ ] **Step 4: 更新流程区标题**

在 `WorkflowSection.tsx` 中将标题替换为：

```tsx
第一次慢一点，以后每次都快。
```

- [ ] **Step 5: 更新示例区标题和副标题**

在 `StoryCardsSection.tsx` 中将标题替换为：

```tsx
同一段经历，换个岗位，就得换种说法。
```

在标题后、`mt-10` 卡片区前插入副标题：

```tsx
<p data-reveal className="mt-3 text-center text-[14px] leading-relaxed text-landing-muted md:text-[15px]">
  事实不变，侧重点变。
</p>
```

- [ ] **Step 6: 调整 LandingPage 区块顺序**

将 `LandingPage.tsx` 中主体顺序调整为：

```tsx
<LandingNav />
<HeroSection />
<StoryCardsSection />
<ProblemSection />
<InsightSection />
<FeaturesSection />
<WorkflowSection />
<FAQSection />
<FinalCTASection />
<LandingFooter />
```

- [ ] **Step 7: 检查页面中旧的核心机制文案已移除**

Run:

```powershell
Select-String -Path components/landing -Pattern "经历是资产|这套模型,具体怎么用|从经历到投递|各取所需"
```

Expected: 无输出，或只命中不应保留的旧文案并继续清理。

- [ ] **Step 8: 提交**

```powershell
git add components/landing/ProblemSection.tsx components/landing/InsightSection.tsx components/landing/FeaturesSection.tsx components/landing/WorkflowSection.tsx components/landing/StoryCardsSection.tsx components/landing/LandingPage.tsx
git -c user.name=Forthcomming -c user.email=864587620@qq.com commit -m "copy: restructure landing narrative around reusable phrasings"
```

---

### Task 4: 全量验证与页面检查

**Files:**
- No source files should be intentionally modified in this task.

**Interfaces:**
- Consumes: Tasks 1-3 的落地页改动。
- Produces: lint/build 通过结果与人工页面检查结果。

- [ ] **Step 1: 运行 lint**

Run:

```powershell
npm run lint
```

Expected: 退出码 0；如出现与本次改动相关错误，修复后重跑。

- [ ] **Step 2: 运行生产构建**

Run:

```powershell
npm run build
```

Expected: 退出码 0。若仅出现既有 Supabase/Edge Runtime 警告但构建成功，记录即可。

- [ ] **Step 3: 搜索过时文案**

Run:

```powershell
Select-String -Path components/landing -Pattern "BYOK|设置页配置自己的 DeepSeek API Key|经历是资产|这套模型|各取所需"
```

Expected: 无输出。

- [ ] **Step 4: 启动或复用本地 dev server 检查页面**

优先复用正在运行的 dev server；否则运行：

```powershell
npm run dev
```

打开 `/`，检查：

- 首屏标题为「你的文件夹里，躺着几份『简历_final.docx』？」；
- 首屏 CTA 为「开始整理我的经历」；
- Hero 后紧跟着是三种写法示例；
- 示例区副标题为「事实不变，侧重点变。」；
- 问题区三张卡分别为「上次写过，找不到」「这次改好，下次又重写」「经历更新，文件分批过时」；
- FAQ 不包含 BYOK；
- 结尾 CTA 为「好句子，不该用完就被埋进文件里。」。

- [ ] **Step 5: 检查移动端风险**

用浏览器宽度约 375px 检查首屏长标题、三张示例卡和 FAQ 是否横向溢出。若 `「简历_final.docx」？` 在极窄屏溢出，仅允许给该 `hero-word` span 增加 `break-all` 或调整首屏标题换行，不改变文案。

- [ ] **Step 6: 若验证中修复了问题，提交修复**

```powershell
git add components/landing
git -c user.name=Forthcomming -c user.email=864587620@qq.com commit -m "fix: polish landing copy layout after verification"
```

Expected: 只有在验证中确有源码修复时才执行；如果没有变更，不提交。

## Self-Review

- Spec coverage: Hero、问题区、洞察区、功能区、流程区、示例区、结尾 CTA、FAQ、叙事顺序、过时 BYOK 清理均有对应任务。
- Placeholder scan: 无 TBD/TODO；所有文案均给出确切内容。
- Type consistency: 常量字段名和组件导出均未改变；`accent` 只使用现有 `blue`、`teal`、`purple`、`amber`、`ink` 值。
- Scope check: 不触碰 `app/globals.css`、`tmp/`、AI 路由、编辑器或产品逻辑。
