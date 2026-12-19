# React-PDF WYSIWYG Implementation Plan

> **For agentic workers:** Implement task-by-task. Steps use checkbox (`- [ ]`) syntax.

**Goal:** 右侧预览与导出共用 `@react-pdf/renderer` 的 `ResumeDocument`，一键下载带文字层、与预览一致的 PDF。

**Architecture:** 唯一版式源 `ResumeDocument`；`render-resume-pdf` 负责 toBlob/download；`ResumePreview` 防抖渲染 blob iframe；编辑器导出走同一 render。下线 html2canvas 截页主路径。

**Tech Stack:** Next.js 14 · `@react-pdf/renderer` · Noto Sans SC · 现有 `ResumeContent` / density tokens

## Global Constraints

- 校招单栏版式对齐现预览结构（姓名居中、三栏经历、头像、分隔线）
- 一次点击下载，无系统打印框
- PDF 含可选中中文文字层
- 最小改动：不重做编辑器左侧

---

### Task 1: 依赖 + 字体注册

**Files:**
- Modify: `package.json`（npm i `@react-pdf/renderer`）
- Create: `components/resume/pdf/fonts.ts`
- Create: `public/fonts/`（Noto Sans SC Regular/Bold，从 fontsource 或 CDN 落入）

- [x] Install `@react-pdf/renderer`
- [x] `Font.register` family `NotoSansSC` weights 400/700
- [x] Export `ensureResumePdfFonts(): Promise<void>`

---

### Task 2: ResumeDocument

**Files:**
- Create: `components/resume/pdf/ResumeDocument.tsx`
- Create: `lib/resume/render-resume-pdf.ts`
- Test: `lib/resume/render-resume-pdf.test.ts`（纯函数：文件名 sanitize；可选 smoke 跳过若 jsdom 无 pdf）

- [ ] 实现 A4 Document，props: content, title, sectionOrder, sectionTitles, dateDisplayFormat
- [ ] 板块：basic_info / summary / work / project / education / skills
- [ ] inline bold 用 `parseInlineBoldSegments`
- [ ] `renderResumePdfBlob(props): Promise<Blob>` + `downloadResumePdfBlob(blob, filename)`

---

### Task 3: 接线预览与导出

**Files:**
- Modify: `components/resume/editor/ResumePreview.tsx`
- Modify: `components/resume/editor/ResumeEditor.tsx`
- Modify: `docs/ARCHITECTURE.md`

- [ ] Preview：防抖 toBlob → iframe；字体/生成中占位
- [ ] Export：同一 render，download；可复用最新 blob
- [ ] 去掉 html2canvas 导出调用与 A4 裁切预览
- [ ] ARCHITECTURE PDF 行改为 react-pdf

---

### Task 4: 验收

- [ ] `npm run lint` / 相关 test
- [ ] 手动：预览与下载页数一致、中文可选中、一点即下
