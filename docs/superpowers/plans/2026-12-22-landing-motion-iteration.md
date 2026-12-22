# 落地页动效迭代 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 让落地页动效从“统一 fade-up”升级为克制但有产品语义的连续叙事。

**Architecture:** 保留现有 CSS keyframes 与 IntersectionObserver，不新增依赖；新增一个落地页专用 motion style 组件承载 reveal 变体和一次性机制动画。首屏 replay 改为同一个编辑器连续更新，并用演示光标解释因果关系。

**Tech Stack:** Next.js 14、React 18、Tailwind、CSS keyframes、IntersectionObserver。

## Global Constraints

- 不修改 `app/globals.css`。
- 不改变首屏黑场粒子聚合、设备 3D 入场和标题入场节奏。
- 不引入 GSAP、Motion 或其他动画依赖。
- 不做 scroll-jacking、pin section、视差滚动、磁性按钮、鼠标跟随。
- 新增自动演示动效必须是一次性产品机制反馈，不做无限装饰循环。
- `prefers-reduced-motion` 下新增动效退化为静态。
- 桌面与 390px 移动端不得出现横向溢出。
- 临时 `.tmp-*` 脚本和截图验证后必须删除。

---

### Task 1: 落地页 motion style 基础设施

**Files:**
- Create: `components/landing/LandingMotionStyles.tsx`
- Modify: `components/landing/LandingPage.tsx`

**Interfaces:**
- Produces: `<LandingMotionStyles />`，在 `LandingPage` 中紧随 `<ScrollReveal />` 渲染。
- Produces CSS hooks:
  - reveal variants: `[data-reveal="left"]`、`[data-reveal="right"]`、`[data-reveal="zoom"]`
  - insight: `.rk-insight-chip-active`、`.rk-insight-row-target`、`.rk-insight-packet-x`、`.rk-insight-packet-y`
  - features: `.rk-feature-product-pill`、`.rk-feature-operation-pill`、`.rk-feature-label-before`、`.rk-feature-label-after`、`.rk-feature-copy-before`、`.rk-feature-copy-after`、`.rk-feature-a4-line`
  - workflow: `.rk-workflow-line`

- [ ] **Step 1: 创建 `LandingMotionStyles.tsx`**

实现一个无状态组件，返回 `<style>{`...`}</style>`。CSS 必须：

1. 只在 `@media (prefers-reduced-motion: no-preference)` 内定义动画行为；
2. 让 left/right/zoom 只覆盖初始 transform，最终仍由 `[data-reveal].revealed` 归位；
3. insight 光点只在 `[data-reveal].revealed` 后播放一次；
4. feature pill/copy/A4 动画只在 `[data-reveal].revealed` 后播放一次；
5. workflow line 使用 `transform: scaleX()` transition，不使用 layout 动画；
6. reduced-motion 下禁用这些 animation/transition。

- [ ] **Step 2: 接入 `LandingPage.tsx`**

```tsx
import { LandingMotionStyles } from "./LandingMotionStyles";
```

并在 `<ScrollReveal />` 后渲染：

```tsx
<LandingMotionStyles />
```

- [ ] **Step 3: 快速检查**

Run: `npm run lint`
Expected: 无新增 lint error。

- [ ] **Step 4: Commit**

```bash
git add components/landing/LandingMotionStyles.tsx components/landing/LandingPage.tsx
git commit -m "feat: add landing motion primitives"
```

---

### Task 2: 首屏 replay 连续化与演示光标

**Files:**
- Modify: `components/landing/HeroMockup.tsx`
- Modify: `components/landing/HeroEditorMockup.tsx`

**Interfaces:**
- Consumes: `HERO_SCENES` 与 `HeroSceneId`（来自 `heroDemoData.ts`）
- Produces: 单实例 `<HeroEditorMockup scene={activeScene.id} sceneT={sceneT} />`
- Produces: `DemoCursor({ scene, sceneT })` 内部组件，不对外导出。

- [ ] **Step 1: `HeroMockup` 改成连续 replay**

删除三份叠放 scene 的 map，保留一个编辑器实例。保留底部三步导航、master clock、设备入场和 sway 外层结构。

`setInterval` 内改为：

```ts
if (!document.hidden) setT((x) => x + 1);
```

- [ ] **Step 2: 添加 `DemoCursor`**

在 `HeroEditorMockup.tsx` 中实现内部组件：

```tsx
type CursorPose = { x: number; y: number; click: boolean; visible: boolean };
```

按场景返回离散 pose：

- pick：t1 移到「从我的经历添加」约 `(14,78)`，t2 click；t3 移到选择卡约 `(17,88)`，t4 click；t5 后淡出；
- phrasing：t0 移到写法胶囊约 `(31,65)`，t1 click；t2 移到下拉「运营向」约 `(54,43)`，t3 click；t4 后淡出；
- export：t0 移到显示开关约 `(39,72)`，t1 click；t2 移到下载按钮约 `(91,6)`，t4 click；t5 后淡出。

光标视觉：小圆点 + 白色描边 + signal 色填充；click 时用一次 `animate-ping` 内层 ring。容器 `pointer-events-none absolute z-50`，left/top 使用百分比，`transition-[left,top,opacity] duration-[450ms]`。

- [ ] **Step 3: 检查首屏 replay**

用浏览器或 puppeteer 观察 0-14 秒：
Expected: 三步之间不再是整个编辑器 crossfade；能看到光标点击导致面板、下拉、开关、导出按钮变化。

- [ ] **Step 4: Commit**

```bash
git add components/landing/HeroMockup.tsx components/landing/HeroEditorMockup.tsx
git commit -m "feat: make hero replay continuous"
```

---

### Task 3: 叙事区块的 reveal 语义与 Insight 流动

**Files:**
- Modify: `components/landing/ProblemSection.tsx`
- Modify: `components/landing/StoryCardsSection.tsx`
- Modify: `components/landing/InsightSection.tsx`

**Interfaces:**
- Consumes: Task 1 的 reveal variants 与 `.rk-insight-*` hooks。
- Produces: 桌面端 Problem 的痛点/箭头/解法分别使用 left/zoom/right reveal。

- [ ] **Step 1: ProblemSection 对向汇聚**

桌面端三列中：

- 痛点卡：`data-reveal="left"`，`transitionDelay: i * 90ms`
- 中间箭头：`data-reveal="zoom"`，`transitionDelay: i * 90 + 120ms`
- 解法卡：`data-reveal="right"`，`transitionDelay: i * 90 + 180ms`

移动端合并卡保留默认 `data-reveal`。移除原来 article 整体 reveal，避免双重 transform。

- [ ] **Step 2: StoryCardsSection 先事实后表达**

移除桌面对照板外层整体 `data-reveal`。左侧事实 aside 用 `data-reveal="left"`；三张写法卡外层 wrapper 用 `data-reveal="zoom"`，delay 依次为 `160ms`、`270ms`、`380ms`。给 StoryCard 增加 `transition-all duration-300 hover:-translate-y-1 hover:shadow-landing-lg`。

- [ ] **Step 3: InsightSection 加连接线**

保留外层深色 panel 的 `data-reveal`。中间箭头容器改成 `relative h-14 w-10 md:h-auto md:w-24`，内部添加：

- 桌面：横向 1px track + `.rk-insight-packet-x` 光点；
- 移动：竖向 1px track + `.rk-insight-packet-y` 光点；
- active「产品向」胶囊加 `.rk-insight-chip-active`；
- 右侧第一份简历行加 `.rk-insight-row-target`。

箭头圆形按钮保持居中并 `relative z-10`。

- [ ] **Step 4: 检查滚动叙事**

桌面滚到 Problem、StoryCards、Insight：
Expected: 痛点/解法对向出现；事实卡先出现，三张写法后续出现；Insight 光点滚动到位后只播放一次。

- [ ] **Step 5: Commit**

```bash
git add components/landing/ProblemSection.tsx components/landing/StoryCardsSection.tsx components/landing/InsightSection.tsx
git commit -m "feat: add narrative motion to landing sections"
```

---

### Task 4: Features / Workflow / CTA / 移动导航反馈

**Files:**
- Modify: `components/landing/FeaturesSection.tsx`
- Modify: `components/landing/WorkflowSection.tsx`
- Modify: `components/landing/HeroSection.tsx`
- Modify: `components/landing/FinalCTASection.tsx`
- Modify: `components/landing/LandingNav.tsx`

**Interfaces:**
- Consumes: Task 1 的 `.rk-feature-*` 与 `.rk-workflow-line` hooks。

- [ ] **Step 1: Features 核心卡演示一次切换**

初始状态必须是「产品向 active + 产品向文案」，动画结束为「运营向 active + 运营向文案」。 pill 使用 `.rk-feature-product-pill` / `.rk-feature-operation-pill`。 label 和正文分别用 grid 同格叠放，before/after 文本 crossfade。A4 紫色高亮行加 `.rk-feature-a4-line` 与 `origin-left`。

箭头加 `transition-transform group-hover:translate-x-1`；同步卡加 `group`，RefreshCw 加 `transition-transform duration-300 group-hover:rotate-180`。

- [ ] **Step 2: Workflow 进度线**

桌面流程板容器加 `relative`，在 `<ol>` 前加入：

```tsx
<span aria-hidden className="rk-workflow-line absolute bottom-2 left-8 right-8 h-[2px] rounded-full bg-gradient-to-r from-signal/10 via-signal/50 to-signal/10" />
```

- [ ] **Step 3: CTA 微交互**

Hero 和 FinalCTA 主按钮增加 `hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]`。FinalCTA 按钮加 `group`，内部 ArrowRight 加 `transition-transform group-hover:translate-x-1`。

- [ ] **Step 4: 移动导航菜单过渡**

移动端菜单改为始终渲染的 grid 高度动画：`grid-rows-[0fr]`/`grid-rows-[1fr]` + opacity + `overflow-hidden`，200ms。桌面仍 `md:hidden`。

- [ ] **Step 5: 截图检查**

桌面与 390px 检查 Features、Workflow、FAQ、FinalCTA、移动导航。Expected: 无横向溢出，卡片文字不重叠，菜单纯高度过渡。

- [ ] **Step 6: Commit**

```bash
git add components/landing/FeaturesSection.tsx components/landing/WorkflowSection.tsx components/landing/HeroSection.tsx components/landing/FinalCTASection.tsx components/landing/LandingNav.tsx
git commit -m "feat: add product feedback motion to landing"
```

---

### Task 5: 全页验证与收尾

**Files:**
- Verify only; temporary scripts must be deleted.

- [ ] **Step 1: 运行 lint**

Run: `npm run lint`
Expected: PASS。

- [ ] **Step 2: 停止 dev server 后运行 build**

按项目约束：找到 3000 端口进程并停止；Run: `npm run build`；Expected: PASS。 build 后重新启动 dev server。

- [ ] **Step 3: 桌面与移动视觉复查**

用 puppeteer/浏览器检查：
- 首屏 0-14 秒 replay；
- `#stories`、Problem、Insight、`#features`、`#workflow`、FAQ、FinalCTA；
- 390px 无横向滚动；
- 移动菜单展开/收起动画；
- 无新增元素在 reduced-motion 中循环。

- [ ] **Step 4: 清理临时文件**

删除本次创建的 `.tmp-*` 脚本和截图。不碰既有 `tmp/`、`tmp-review/`（若为其他 agent 正在使用）或用户文件。

- [ ] **Step 5: 最终 commit**

```bash
git add -A components/landing docs/superpowers/plans/2026-12-22-landing-motion-iteration.md
git commit -m "design: polish landing motion system"
```

## Self-Review

- Spec coverage: 连续 replay、演示光标、reveal 变体、Insight 流动、Feature 一次切换、Workflow 方向线、CTA/移动导航反馈均有任务覆盖。
- Placeholder scan: 无 TBD/TODO；实现类名与文件路径已给出。
- Type consistency: `HeroSceneId`、`HeroEditorMockup` 接口保持现状；`LandingMotionStyles` 无 props。
