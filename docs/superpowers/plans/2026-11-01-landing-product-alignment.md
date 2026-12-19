# Landing Product Alignment Implementation Plan

> **For agentic workers:** Implement task-by-task. Steps use checkbox (`- [ ]`) syntax.

**Goal:** 落地页文案与区块与真实产品对齐，去掉假数据与未实现卖点。

**Architecture:** 只改 `components/landing/`：更新 `constants.ts` 与相关组件文案；从 `LandingPage` 移除 StatsBar / MatchScoreSection；重写 HeroMockup 示意。

**Tech Stack:** Next.js 14、React、现有 landing Tailwind tokens。

## Global Constraints

- 不改路由、编辑器、认证、BYOK、JD 逻辑
- 不同步 `redcowork-demo`
- 不引入新依赖；最少代码

---

### Task 1: 更新文案常量与精简 Footer

**Files:**
- Modify: `components/landing/constants.ts`
- Modify: `components/landing/LandingFooter.tsx`
- Modify: `components/landing/LandingNav.tsx`
- Modify: `components/landing/HeroSection.tsx`
- Modify: `components/landing/FinalCTASection.tsx`
- Modify: `components/landing/WorkflowSection.tsx`（若标题写死）
- Modify: `components/landing/FeaturesSection.tsx`（若 icon 映射需扩展）

- [ ] 按 spec 替换 FEATURES / WORKFLOW_STEPS / FAQS / FOOTER；删除 STATS、MATCH_BULLETS、SOCIAL_PROOF_AVATARS
- [ ] Nav / Hero / FinalCTA 去掉「免费加入」「5 次免费」与虚假社交证明
- [ ] Footer 仅页内真实锚点

### Task 2: 移除假数据区块 + 重写 Mockup

**Files:**
- Modify: `components/landing/LandingPage.tsx`
- Modify: `components/landing/HeroMockup.tsx`
- Delete: `components/landing/StatsBar.tsx`
- Delete: `components/landing/MatchScoreSection.tsx`

- [ ] LandingPage 不再渲染 StatsBar / MatchScoreSection
- [ ] HeroMockup 改为母版 + 副本示意，无匹配分 %
- [ ] 手动扫一眼落地页文案无残留：模板 / ATS / 匹配度 / 免费次数
