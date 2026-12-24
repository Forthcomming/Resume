# ResumeKit — Agent Notes

## 定位

模块化简历优化工具：结构化板块编辑、多版本、JD 定向检查、AI 改写、PDF 导出。

## 怎么跑

```bash
npm install
npm run dev    # 清 .next 后启动 Next dev
npm test
npm run build
npm run lint
```

需要 `.env.local` 里的 Supabase 配置；DeepSeek 统一走服务端 `DEEPSEEK_API_KEY`。AI 路由要求 Supabase 会话并经过持久化小时限流；还需要 `SUPABASE_SERVICE_ROLE_KEY` 与 `AI_RATE_LIMIT_IP_SALT`。

## 技术栈

- Next.js 14 App Router + TypeScript + Tailwind
- Supabase Auth（匿名/SSR）+ Postgres + RLS
- AI：DeepSeek（解析 / 改写 / JD-check），非 Claude
- PDF：HTML 即时预览；导出 `@react-pdf/renderer` 文字层（浏览器端），非 Puppeteer
- 状态：React 本地 state + Supabase；无 Zustand / SWR

## 目录约定

- `app/` 页面与 Route Handlers；`components/resume/editor/` 编辑器与三个职责 hook
- `lib/ai/` DeepSeek 统一 JSON 调用层与客户端薄封装；`lib/resume/` 数据与导出
- `types/` 共享类型；`docs/` 产品/架构说明（以 `docs/ARCHITECTURE.md` 与代码为准）
- Agent skills 在 `.agents/skills/`；勿往仓库根乱丢 `plan.md` / `todo.md`

## 当前状态

- 主闭环可用：dashboard、编辑器、板块版本、PDF、JD-check；平台统一 Key + 基础限流已收口
- 分支 `cursor/section-sub-versions`；固定校招预览、最小单测、DeepSeek 调用层与编辑器 hook 已收口
- `@supabase/supabase-js` 最低 `2.110.5`，用于规避 middleware 的 Edge Runtime `process.version` 构建警告
- 2026-12-16 核心收敛已落地（spec `docs/superpowers/specs/2026-12-15-core-simplification-design.md`，文件本身是双重编码乱码，需 GBK→UTF-8 解码阅读）：编辑器左侧折叠列表 + 平铺写法标签、关联提示/取消关联、切换可撤销；AI 行内入口仍保持收敛，JD 定制入口已在编辑器底部与 dashboard 卡片菜单恢复
- `redcowork-demo/` 是独立 Vite 项目，已在 `tsconfig.json` 与 `vitest.config.ts` 中排除
- 2026-12-19 经历写法全量副本化已落地（plan `docs/superpowers/plans/2026-12-19-entry-full-copy-phrasings.md`）：facts/variant 拆分已消灭，每种写法存完整 entry；旧数据读取时无损幂等迁移；编辑器表单全平铺无后缀
- 落地页首屏粒子开场为会话级播放：同一浏览器会话刷新或回到首页不重复播放粒子开场
- 下一步优先：邀请真实求职者验证模块复用与 JD 定向价值，再决定扩功能

## 红线

- 不提交 `.env.local`；不擅自清场删分支/目录（先列候选等确认）
- 用户未要文件时，计划/总结留在对话里
