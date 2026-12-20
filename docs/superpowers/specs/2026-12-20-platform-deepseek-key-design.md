# 平台统一 DeepSeek Key 设计

## 目标

移除用户侧 BYOK（自带 DeepSeek API Key）产品路径，将所有 DeepSeek 调用统一收口到服务端环境变量 `DEEPSEEK_API_KEY`，为后续商业化建立可控的成本边界。

本轮同时加入基础持久化限流，避免公开 AI Route Handler 被无会话请求或匿名会话批量滥用。

## 非目标

- 不实现真实登录、支付、订阅或套餐。
- 不做 token 级精确计量、账单或管理后台。
- 不按功能设置差异化额度。
- 不改变简历编辑、解析、JD 检查和 JD 适配的 AI prompt、返回结构或用户工作流。
- 不清理历史 spec/plan 中关于 BYOK 的历史记录；只更新现役文档。

## 现状问题

当前浏览器会把用户保存在 localStorage 的 DeepSeek Key 放进 `x-deepseek-api-key` 请求头；服务端优先使用该 Key，缺失时回落到 `DEEPSEEK_API_KEY`。这个模式适合个人工具，但不适合平台化：

- 用户 onboarding 被要求理解并填写第三方 Key，摩擦高。
- 服务端 AI 路由没有会话要求；如果统一使用平台 Key，公开请求会直接消耗平台额度。
- 代码中 `apiKey` 参数逐层透传，后续容易无意重新引入用户 Key 路径。

## 核心请求链路

所有 AI Route Handler 统一按以下顺序执行：

1. 校验请求体和业务必填字段。
2. 通过 Supabase cookie session 获取当前用户 ID；匿名用户也算有效用户。
3. 无有效会话时返回 `401`。
4. 执行 Supabase 持久化限流。
5. 限流通过后，服务端只读取 `process.env.DEEPSEEK_API_KEY` 调用 DeepSeek。
6. 即使请求继续携带旧的 `x-deepseek-api-key`，服务端也必须忽略。

`requestDeepseekJson` 与上游 AI 业务函数删除 `apiKey` 参数。`resolveDeepseekApiKey` 不再接受用户 Key，只读取服务端环境变量。

服务端未配置 `DEEPSEEK_API_KEY` 时返回 `503`，错误语义为平台 AI 服务未配置；不得再引导用户去设置页填写 Key。

## 限流设计

### 额度

默认使用固定小时窗口：

- 每用户 20 次 AI 请求 / 小时。
- 每 IP 60 次 AI 请求 / 小时。

两个维度同时生效，任一维度超限即拒绝。额度通过环境变量覆盖：

- `AI_RATE_LIMIT_USER_PER_HOUR`
- `AI_RATE_LIMIT_IP_PER_HOUR`

环境变量值必须是正整数；缺失或非法时使用默认值。

“一次”按 AI Route Handler 请求计数。当前 parse、edit、jd-check、jd-plan 每次路由调用基本对应一次 DeepSeek 调用。

### 存储

新增私有表 `public.ai_rate_limit_windows`：

- `subject_type`：`user` 或 `ip`。
- `subject_key`：用户 ID 或 IP 哈希。
- `window_start`：当前小时窗口起点。
- `request_count`：该窗口已计请求数。
- `updated_at`：最近更新时间。

主键为 `(subject_type, subject_key, window_start)`。表启用 RLS，但不创建 anon/authenticated 策略；只有 service role 能访问。

新增数据库 RPC `consume_ai_rate_limit`，在同一数据库操作中 insert 或 increment 对应窗口计数并返回最新计数，避免并发请求使用读-改-写绕过限额。函数权限只授予 `service_role`，撤销 `public`、`anon`、`authenticated` 的执行权限。

### IP 隐私与提取

不直接存储原始 IP。服务端使用 `AI_RATE_LIMIT_IP_SALT` 作为 key，对 IP 做 HMAC-SHA256 后写入 `subject_key`。

`AI_RATE_LIMIT_IP_SALT` 是本轮新增的服务端配置；缺失时视为限流基础设施未配置。不得在客户端暴露该值。

IP 从 trusted proxy 注入的转发头中提取，优先取 `x-forwarded-for` 的第一个非空值，其次使用 `x-real-ip`。无法识别时使用共享的 `unknown` 主体。

### 失败策略

以下情况按 fail closed 处理，返回 `503`：

- `SUPABASE_SERVICE_ROLE_KEY` 缺失，无法写限流表。
- `AI_RATE_LIMIT_IP_SALT` 缺失。
- 限流 RPC 或数据库调用异常。

触发额度时返回 `429`，前端沿用现有错误展示，用户可见文案为「AI 使用太频繁，请稍后再试」。

## 界面与遗留清理

落地页 CTA 点击后直接创建或复用匿名会话并进入 `/dashboard`，不再展示 API Key 配置弹窗。

删除以下 BYOK 界面与工具：

- `components/settings/ApiKeySetupModal.tsx`
- `components/settings/ApiKeySettingsForm.tsx`
- `lib/ai/user-api-key.ts`

顶部导航移除「设置」。`/settings` 不直接返回 404，而是重定向到 `/dashboard`，兼容旧链接和书签。

进入应用时静默删除老用户浏览器里的两个遗留 localStorage 项：

- `resumekit:deepseek_api_key`
- `resumekit:deepseek_api_key_skipped`

清理只删除本机残留，不读取、上传或展示其中内容。

所有浏览器端 AI client wrapper 只发送普通 JSON 请求，不再附带任何 DeepSeek 相关 header。

## 代码边界

新增服务端专用限流模块 `lib/ai/rate-limit.ts`：

- 提取和哈希 IP。
- 计算小时窗口。
- 解析限流环境变量。
- 调用 Supabase service role 与数据库 RPC。
- 输出结构化结果，供 Route Handler 映射为放行、`429` 或 `503`；`401` 由会话校验独立产生。

该模块不得被 client component import。DeepSeek 调用层继续放在 `lib/ai/deepseek-client.ts`，但只负责服务端 Key、DeepSeek HTTP 请求、超时和 JSON 清洗；业务 prompt 仍由 parse、edit、jd-check、jd-plan 各自维护。

## 错误语义

- `401`：无有效 Supabase 会话。
- `429`：触发用户或 IP 限流。
- `503`：服务端 AI Key、Service Role、IP hash salt 或限流数据库能力未配置/不可用。
- DeepSeek 超时、连接失败、空响应、非法 JSON 等现有 `AIError` 文案与状态码保持不变。

## 数据与部署

新增一份 Supabase migration，包含限流表、RPC 与权限设置，并同步更新 `supabase/schema.sql`，保证全新环境可以从 schema 建出同等结构。

上线前必须完成：

1. 在 Supabase 应用 migration。
2. 配置 `DEEPSEEK_API_KEY`。
3. 配置 `SUPABASE_SERVICE_ROLE_KEY`。
4. 配置 `AI_RATE_LIMIT_IP_SALT`。
5. 可选配置两个小时级额度环境变量。

若 migration 或配置缺失，AI 功能应按 fail closed 行为返回 `503`，而不是绕过限流。

## 验证

- 更新 DeepSeek 调用层单测：确认只使用服务端环境变量，不再接受用户 Key。
- 新增限流纯逻辑单测：小时窗口、正整数额度解析、IP 哈希不暴露原值。
- 使用 mock Supabase client 验证超限映射和 fail closed 分支；测试不访问真实 Supabase 或 DeepSeek。
- 运行 `npm test`、`npm run lint`、`npm run build`。
- 更新 `AGENTS.md` 与 `docs/ARCHITECTURE.md` 中现役 BYOK 描述。

## 验收标准

- 用户从落地页进入产品时不再看到任何 API Key 填写、跳过或配置入口。
- 设置导航消失，访问 `/settings` 会进入 `/dashboard`。
- 浏览器请求中没有 `x-deepseek-api-key`。
- 即使手工向服务端发送该 header，也只使用服务端 `DEEPSEEK_API_KEY`。
- 无会话请求 AI 路由返回 `401`。
- 超限请求返回 `429`，且并发请求不能突破数据库计数。
- 老用户本机遗留 Key 在进入应用后被清除。
