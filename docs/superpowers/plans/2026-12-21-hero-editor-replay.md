# 首屏 iPad 真实编辑器回放实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将落地页首屏 iPad 内的虚构功能轮播替换为真实编辑器缩小版的三步任务回放：挑经历、换写法、导出 PDF。

**Architecture:** 保留现有设备外壳、开场动画和 master clock，将编辑器演示拆为纯展示组件。演示状态由场景 ID 与 sceneT 确定性派生，不接真实数据、不调用后端。

**Tech Stack:** Next.js 14 App Router、React、TypeScript、Tailwind CSS、lucide-react。

## Global Constraints

- 不改变首屏已批准文案。
- 不改变进入系统、匿名会话、真实编辑器、经历库、导出 PDF 等产品逻辑。
- 不接入真实数据或把落地页变成可交互编辑器。
- 不展示 AI 改写、JD 检查、投递追踪、简历评分。
- 不修改 `app/globals.css` 中当前未提交的无关变更。
- 不处理 `tmp/` 目录。
- 初始渲染必须是确定性 SSR/CSR 一致内容，避免 hydration mismatch。
- 继续尊重 `prefers-reduced-motion`。
- 提交时使用：`git -c user.name=Forthcomming -c user.email=864587620@qq.com commit ...`

---

### Task 1: 拆分开场动画与演示数据

**Files:**
- Create: `components/landing/HeroBurst.tsx`
- Create: `components/landing/heroDemoData.ts`
- Modify: `components/landing/HeroSection.tsx`
- Modify: `components/landing/HeroMockup.tsx`

**Interfaces:**
- Consumes: 现有 `HeroBurst` 的视觉实现和 `HeroSection` 的调用方式。
- Produces:
  - `export function HeroBurst({ centerY = "50%" }: { centerY?: string })`
  - `export const HERO_SCENES`
  - `export type HeroSceneId`
  - `export const HERO_DEMO_ENTRIES`
  - `export const HERO_PHRASINGS`
  - `export const HERO_PHRASING_BULLETS`

- [ ] **Step 1: 创建 `HeroBurst.tsx`**

把现有 `HeroMockup.tsx` 中 `seeded`、`BURST_COLORS`、`HeroBurst` 完整移动到新文件，并导出：

```tsx
export function HeroBurst({ centerY = "50%" }: { centerY?: string }) {
  // 保持现有 streaks、frags、flash 的实现不变
}
```

不要修改动画参数、颜色和延迟。

- [ ] **Step 2: 创建 `heroDemoData.ts`**

写入以下确切结构：

```ts
export const HERO_SCENES = [
  { id: "pick", label: "挑经历", toast: "已添加「腾讯 · 内容生态实习」" },
  { id: "phrasing", label: "换写法", toast: "已换成「运营向」" },
  { id: "export", label: "导出 PDF", toast: "字节跳动 · 产品经理.pdf" },
] as const;

export type HeroSceneId = (typeof HERO_SCENES)[number]["id"];

export const HERO_PHRASINGS = ["产品向", "运营向", "数据向"] as const;

export const HERO_DEMO_ENTRIES = {
  byteDance: {
    label: "字节跳动 · 产品运营",
    meta: "2024.06 – 2024.09",
  },
  tencent: {
    label: "腾讯 · 内容生态实习",
    meta: "2024.03 – 2024.06",
  },
  campus: {
    label: "校园创客大赛 · 队长",
    meta: "2023.10 – 2023.12",
  },
} as const;

export const HERO_PHRASING_BULLETS = {
  product: [
    "跟进内容生态创作者分层需求，整理反馈并推动方案上线",
    "协调产品、研发和运营完成排期，核心指标环比提升",
  ],
  operation: [
    "落地创作者分层运营策略，内容供给提升 34%",
    "统筹平台级活动运营，DAU 峰值提升 12%",
  ],
} as const;
```

- [ ] **Step 3: 更新 HeroSection import**

将：

```ts
import { HeroMockup, HeroBurst } from "./HeroMockup";
```

改为：

```ts
import { HeroMockup } from "./HeroMockup";
import { HeroBurst } from "./HeroBurst";
```

- [ ] **Step 4: 验证类型检查前的静态搜索**

Run:

```powershell
Select-String -Path components/landing/HeroSection.tsx,components/landing/HeroBurst.tsx -Pattern "HeroBurst"
```

Expected: 两个文件均有匹配。

- [ ] **Step 5: 提交**

```powershell
git add components/landing/HeroBurst.tsx components/landing/heroDemoData.ts components/landing/HeroSection.tsx components/landing/HeroMockup.tsx
git -c user.name=Forthcomming -c user.email=864587620@qq.com commit -m "refactor: split hero burst and demo data"
```

---

### Task 2: 实现真实编辑器缩小版组件

**Files:**
- Create: `components/landing/HeroEditorMockup.tsx`

**Interfaces:**
- Consumes: `HeroSceneId`、`HERO_DEMO_ENTRIES`、`HERO_PHRASINGS`、`HERO_PHRASING_BULLETS`。
- Produces:

```tsx
export function HeroEditorMockup({
  scene,
  sceneT,
}: {
  scene: HeroSceneId;
  sceneT: number;
}): JSX.Element
```

- [ ] **Step 1: 实现场景状态派生**

在组件顶部使用以下确切逻辑：

```ts
const pickerOpen = scene === "pick" && sceneT >= 2 && sceneT < 5;
const inserted = scene !== "pick" || sceneT >= 5;
const dropdownOpen = scene === "phrasing" && sceneT >= 1 && sceneT < 4;
const operationActive = scene === "export" || (scene === "phrasing" && sceneT >= 4);
const campusHidden = scene === "export" && sceneT >= 2;
const toastVisible =
  (scene === "pick" && sceneT >= 5) ||
  (scene === "phrasing" && sceneT >= 5) ||
  (scene === "export" && sceneT >= 5);
```

- [ ] **Step 2: 实现编辑器框架**

视觉结构必须是：

```tsx
<div className="flex h-full flex-col bg-fog-soft text-ink">
  <header>...</header>
  <div className="flex min-h-0 flex-1">
    <aside>...</aside>
    <div>...A4 preview...</div>
  </div>
  ...toast...
</div>
```

顶部栏包含：返回箭头、简历标题「字节跳动 · 产品经理」、保存状态「已保存在本机」、紫色「下载 PDF」按钮。导出场景中 `sceneT >= 4` 时按钮使用 `ring-2 ring-white/70` 或 `animate-pulse` 高亮。

- [ ] **Step 3: 实现左侧编辑区**

包含：

- 顶部提示条：「编辑内容自动保存，右侧预览就是最终导出的 PDF 效果。」
- 折叠行：基本信息、个人优势、教育经历；小屏可隐藏教育经历；
- 「实习经历」卡片，含三条经历：
  - 字节跳动 · 产品运营
  - 腾讯 · 内容生态实习（`inserted` 后显示）
  - 校园创客大赛 · 队长（`campusHidden` 后隐藏/淡出）
- 腾讯条目带写法胶囊；当前写法由 `operationActive` 决定；
- 字节跳动条目带「共用 · 同步 2 份」徽标，小屏隐藏；
- 底部按钮：「从我的经历添加」「新写一段实习经历」。

场景一 `pickerOpen` 时，在左侧区域内绝对定位展开选择面板，包含「腾讯 · 内容生态实习」卡片，卡片文案包含「3 条要点 · 3 种写法」。

- [ ] **Step 4: 实现写法下拉**

`dropdownOpen` 时渲染绝对定位下拉，选项 exactly：

```tsx
["产品向", "运营向", "数据向"]
```

当前项显示 check，运营向在 `sceneT >= 2` 时显示 hover 背景。下拉必须覆盖在编辑器内容上方。

- [ ] **Step 5: 实现右侧 A4 预览**

A4 包含：

- 姓名「李明文」
- 联系方式行
- 「实习经历」标题
- 字节跳动灰色 bullets
- 腾讯 bullets：`operationActive` 为 false 用 `HERO_PHRASING_BULLETS.product`，true 用 `HERO_PHRASING_BULLETS.operation`
- 校园创客大赛灰色 bullets，`campusHidden` 时 opacity/高度过渡为 0

腾讯 bullets 容器使用：

```tsx
key={operationActive ? "operation" : "product"}
className="hero-line-swap ..."
```

让写法切换时文字有进入动画。

- [ ] **Step 6: 实现 toast**

`toastVisible` 时在编辑器底部居中渲染：

- pick：`已添加「腾讯 · 内容生态实习」`，带「撤销」
- phrasing：`已换成「运营向」`，带「撤销」
- export：`字节跳动 · 产品经理.pdf`，带完成勾

toast 使用深色底、白字、阴影，不阻塞画面主体。

- [ ] **Step 7: 运行 lint 快速检查**

Run:

```powershell
npm run lint
```

Expected: 无新增错误。若 dev server 正在运行不影响 lint。

- [ ] **Step 8: 提交**

```powershell
git add components/landing/HeroEditorMockup.tsx components/landing/heroDemoData.ts
git -c user.name=Forthcomming -c user.email=864587620@qq.com commit -m "feat: add realistic hero editor mockup"
```

---

### Task 3: 接入设备外壳、三场景导航和响应式宽度

**Files:**
- Modify: `components/landing/HeroMockup.tsx`

**Interfaces:**
- Consumes: `HeroEditorMockup`、`HERO_SCENES`。
- Produces: `export function HeroMockup()`，供 `HeroSection` 使用。

- [ ] **Step 1: 重写 HeroMockup 的场景配置**

删除旧场景：

```ts
library / phrasing / compose / export
```

改为消费：

```ts
HERO_SCENES // pick / phrasing / export
```

保留 `TICK = 500` 与 `SCENE_TICKS = 9`。

- [ ] **Step 2: 在设备屏幕内渲染**

```tsx
<HeroEditorMockup scene={scene.id} sceneT={sceneT} />
```

不再渲染旧的 `LibraryScene`、`PhrasingScene`、`ComposeScene`、`ExportScene`。

- [ ] **Step 3: 调整设备屏幕宽度**

将屏幕容器改为响应式宽度，核心类名为：

```tsx
"w-[min(calc(100vw_-_68px),768px)] aspect-[4/3] sm:aspect-[16/10]"
```

保留：

```tsx
relative overflow-hidden rounded-[26px] bg-[#F4F2FB] sm:rounded-[32px]
```

删除固定 `h-[min(48vh,520px)]` 和内联 `aspectRatio`，让宽度驱动高度。

- [ ] **Step 4: 调整底部导航**

三个按钮使用：

```tsx
"w-[76px] sm:w-[92px]"
"text-[11px] sm:text-[12.5px]"
```

保证 375px 宽度下不溢出。

- [ ] **Step 5: 保留点击跳转和 reduced-motion**

保留现有：

```ts
const jump = (i: number) => { ... }
```

以及：

```ts
reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if (reduced.current) return;
```

- [ ] **Step 6: 验证旧场景词已清理**

Run:

```powershell
Select-String -Path components/landing/HeroMockup.tsx -Pattern "LibraryScene|ComposeScene|岗位组合|不同岗位各取所需"
```

Expected: 无输出。

- [ ] **Step 7: 提交**

```powershell
git add components/landing/HeroMockup.tsx
git -c user.name=Forthcomming -c user.email=864587620@qq.com commit -m "feat: replay editor workflow in hero device"
```

---

### Task 4: 视觉验证与修复

**Files:**
- May modify: `components/landing/HeroEditorMockup.tsx`
- May modify: `components/landing/HeroMockup.tsx`

**Interfaces:**
- Consumes: Tasks 1-3 的实现。
- Produces: 桌面和移动端均无明显破版的 final hero mockup。

- [ ] **Step 1: 启动/复用 dev server**

```powershell
npm run dev
```

Expected: `http://localhost:3000` 可访问。

- [ ] **Step 2: 用 puppeteer-core 截图检查桌面端 1440x1000**

检查点：

- 首屏 iPad 完整可见；
- 编辑器顶部栏、左侧编辑区、右侧 A4 预览一眼可辨；
- 底部导航为「挑经历 / 换写法 / 导出 PDF」；
- 页面无水平滚动。

- [ ] **Step 3: 用 puppeteer-core 截图检查移动端 375x812**

检查点：

- iPad 不明显向右裁切；
- 底部三步导航完整可见；
- 文档.documentElement 无 `scrollWidth > clientWidth`；
- 首屏标题仍不破版。

可使用临时脚本读取：

```js
({
  bodyOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
  scrollWidth: document.documentElement.scrollWidth,
  clientWidth: document.documentElement.clientWidth,
})
```

- [ ] **Step 4: 抽样等待动画并检查三个场景**

因为 `SCENE_TICKS = 9`、`TICK = 500`，每场景 4.5 秒：

- 约 2.5s 后应处于挑经历场景；
- 约 7s 后应处于换写法场景；
- 约 11.5s 后应处于导出 PDF 场景。

检查下拉、toast、A4 bullets 变化是否可见。

- [ ] **Step 5: 修复发现的视觉问题**

只允许调整 Hero 相关组件内的间距、字号、隐藏规则和条件类名；不改变文案含义，不修改 `app/globals.css`。

- [ ] **Step 6: 若有修复则提交**

```powershell
git add components/landing/HeroEditorMockup.tsx components/landing/HeroMockup.tsx
git -c user.name=Forthcomming -c user.email=864587620@qq.com commit -m "fix: polish hero editor replay visuals"
```

---

### Task 5: 最终验证

**Files:**
- No intentional source changes.

- [ ] **Step 1: lint**

Run:

```powershell
npm run lint
```

Expected: 退出码 0。

- [ ] **Step 2: build**

先停止 dev server，再运行：

```powershell
npm run build
```

Expected: 退出码 0。

- [ ] **Step 3: 过时内容搜索**

Run:

```powershell
Select-String -Path components/landing -Pattern "岗位组合|不同岗位各取所需|LibraryScene|ComposeScene"
```

Expected: 无输出。

## Self-Review

- Spec coverage: 三场景、真实编辑器结构、底部导航、响应式、reduced-motion、验证均有任务覆盖。
- Placeholder scan: 无 TBD/TODO；关键接口、数据、状态逻辑和验证命令已给出。
- Type consistency: `HeroSceneId`、`HERO_SCENES`、`HeroEditorMockup({ scene, sceneT })` 在任务间一致。
- Scope check: 不涉及真实产品逻辑、后端、AI、JD 或 `app/globals.css`。
