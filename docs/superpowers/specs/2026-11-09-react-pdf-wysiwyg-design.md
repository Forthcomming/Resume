# React-PDF 所见即所得预览与导出

日期：2026-11-09  
状态：待用户审阅

## 目标

右侧预览与「导出 PDF」使用同一份 `@react-pdf/renderer` 文档。用户一次点击即可下载，版式与预览一致，PDF 含真实文字层（可选中、可被解析），不弹系统打印框，也不再整页截图。

## 非目标

- 不继续维护 HTML 裁切分页预览与 `html2canvas` 导出主路径
- 不做杂志风多栏、水印、服务端 Puppeteer
- 不保证与旧 HTML 预览像素级字距/断行完全一致；目标是校招版式结构与视觉层级对齐

## 方案

单一 `ResumeDocument`（推荐且已确认）：

1. 用 `@react-pdf/renderer` 复刻现校招版式
2. 预览渲染该文档的 blob
3. 导出对同一文档再生成 blob 并下载

## 架构

| 单元 | 职责 |
|---|---|
| `components/resume/pdf/ResumeDocument.tsx` | 唯一版式源：`Document` / `Page` / 各板块 |
| `components/resume/pdf/fonts.ts` | 注册 Noto Sans SC，导出就绪状态 |
| `lib/resume/render-resume-pdf.ts` | `pdf(doc).toBlob()`、文件名清理、触发 download |
| `components/resume/editor/ResumePreview.tsx` | 吃 content + 元数据，防抖生成 blob，iframe/object 展示 |
| `ResumeEditor` 导出按钮 | 调用同一 render 下载；可复用最近预览 blob |

数据流：左侧编辑 → store compose → `ResumeContent` + sectionOrder / titles / dateFormat → `ResumeDocument` → 预览 blob / 下载 blob。

## 版式对齐范围

- 页：A4；边距约左右 17.85mm、上下 10.5mm（对齐现 density token）
- 页眉：姓名居中加粗；电话/邮箱；意向等 meta；有头像则右侧 3:4
- 板块：按 `sectionOrder`；标题 + 底线；空板块不渲染
- 工作/项目/教育：三栏 meta、加粗总结、`•` bullet、inline `**bold**`
- 技能：`标签：项1、项2`
- 分页：react-pdf 自动流式分页；条目上用 `wrap` / `minPresenceAhead` 减少孤行
- 链接：个人网站等尽量保留可点击 annotation

## 预览与导出行为

- 预览：`pdf(<ResumeDocument />).toBlob()` → object URL → iframe/object；content 变化防抖 200–300ms
- 导出：同一文档 `toBlob()`（或复用未过期的预览 blob）→ `<a download>`；一次点击，无 `window.print`
- 字体未就绪：预览显示「字体加载中」，不导出空壳
- 失败：alert/toast「导出失败」；预览占位，不挡左侧编辑

## 迁移与下线

- 编辑器不再调用 `downloadResumePdf`（html2canvas 截页）
- 移除预览侧 A4 `translateY` 裁切窗口与 offscreen measure 依赖（导出路径）
- `html2canvas` / 旧 `export-pdf` 截图逻辑可保留测试或删除；产品路径以 react-pdf 为准
- 更新 `docs/ARCHITECTURE.md` PDF 一行：浏览器 `@react-pdf/renderer`，非截图、非 Puppeteer

## 风险与缓解

| 风险 | 缓解 |
|---|---|
| 中文字体包体积大 | 使用可商用的 Noto Sans SC；优先 subset 或按需加载，首次预览可稍慢 |
| react-pdf 与旧 HTML 观感差异 | 第一期按现 token 对齐；接受细微字距差；用户以 PDF 预览为准 |
| 头像 data URL / CORS | 沿用现有 base64 avatar；`<Image>` 允许 data URI |
| 频繁重渲卡顿 | 防抖；导出复用预览 blob |

## 验收

1. 编辑后右侧 PDF 预览更新，版式为校招单栏结构（姓名、头像、三栏经历、技能等）
2. 点一次「导出 PDF」直接下载，无系统打印框
3. 打开下载文件：可拖选中文正文；页数与预览一致
4. 个人网站等链接在支持的阅读器中可点（尽力而为）
5. 不再出现「预览 2 页、导出 3 页」这类由双引擎分页导致的不一致
