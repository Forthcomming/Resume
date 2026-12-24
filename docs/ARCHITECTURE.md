# ARCHITECTURE — ResumeKit

> 现行实现说明（以代码为准）。早期 PRD / 选型若与本文冲突，以本文与仓库现状为准。

## 1. 产品定位

模块化简历优化工具：结构化板块编辑、板块子版本、JD 定向组装、AI 改写、浏览器端 PDF 导出。

主闭环：

1. 落地页新建 / 上传简历（解析为结构化 JSON）。
2. Dashboard 管理简历列表（重命名、删除）。
3. 编辑器按板块编辑，支持自然语言改写与 diff 接受。
4. 板块多子版本本地/云端同步。
5. 从当前简历进入 JD 适配页，查看「岗位要求、经历证据、推荐动作」。
6. 勾选版本切换与 Bullet 改写，创建不影响母版的定制副本。
7. 预览并导出 PDF。

## 2. 技术栈

| 层 | 选型 |
|---|---|
| 框架 | Next.js 14 App Router · React 18 · TypeScript · Tailwind |
| Auth | Supabase **匿名登录** + SSR cookie（`middleware`） |
| 数据 | Postgres 表 `resumes` + RLS；可关云端回落 localStorage |
| AI | DeepSeek Chat Completions；平台统一服务端 `DEEPSEEK_API_KEY`；AI 路由要求会话并做小时级持久化限流 |
| 文件解析 | `mammoth`（DOCX）· `unpdf`（PDF）→ 文本再结构化 |
| PDF | 右侧 HTML 即时预览；后台 Chromium 将同一组 A4 页面生成可下载的文字版 PDF |
| 状态 | React 本地 state + Supabase / localStorage（无 Zustand / SWR） |

## 3. 目录

```text
app/
  page.tsx                 # Landing
  dashboard/page.tsx
  settings/page.tsx        # legacy redirect → /dashboard
  resume/[id]/page.tsx     # 编辑器
  resume/[id]/tailor/      # JD 适配方案与定制副本
  api/resume/
    parse/route.ts
    edit/route.ts
    jd-check/route.ts
    jd-plan/route.ts
components/
  landing/ dashboard/ layout/ auth/
  resume/editor/           # 编辑器 UI；hooks/ 分离保存、版本与 AI 状态机
lib/
  ai/                      # DeepSeek 统一 JSON 调用层、client 薄封装、服务端访问门禁与限流
  resume/                  # content、versions、export-pdf
  supabase/ auth/ storage/
services/
  resumes.ts
  resume-content.ts
types/
  resume.ts · ai-edit.ts · jd-check.ts
supabase/schema.sql
docs/                      # PRD、设计系统、本架构
```

约定：

- `app/` 路由与 API 入口；业务逻辑落在 `lib/` / `services/`。
- `components/` 不直接用服务端 Admin Key。
- Agent 约定见根目录 `AGENTS.md`。

## 4. 页面与布局

| 路由 | 职责 |
|---|---|
| `/` | Landing + 新建/上传入口 |
| `/dashboard` | 简历卡片列表 |
| `/experiences` | 经历素材母库，扁平查看导入/记录的工作与项目素材，维护多种写法与补充要点 |
| `/resume/[id]` | 编辑器 |
| `/resume/[id]/tailor` | 生成 JD 适配方案并创建定制副本 |
| `/settings` | 重定向到 /dashboard |

编辑器结构：

- 顶栏：标题、保存状态、导出
- 主区：板块表单 + 预览
- 写法：行上只显示当前写法的下拉切换气泡（多写法或被共用时才出现）；新建/改名/复制/删除统一收进「管理写法」弹窗；共用写法在折叠态常驻「共用 · 同步 N 份」徽章，展开态给出同步警告
- AI：行内指令 / Modal + Diff（`AIInlinePrompt`、`AIModal`、`AIDiffView`）
- 底栏：`JDTailorEntry`，使用当前已保存简历作为母版进入独立适配页

无独立 `/resume/new`、`/resume/[id]/export`、邮箱登录页。

## 5. 数据模型

### 5.1 表 `resumes`

字段要点：`id`、`user_id`、`title`、`section_order`、`tags`、`content`（jsonb）、`version_store`（jsonb）、时间戳。RLS 按 `user_id` 隔离。

### 5.2 内容板块（现役）

`basic_info` · `summary` · `work` · `education` · `project` · `skills`

（`types/resume.ts` 里若仍有 `awards` / `custom`，属 PRD 残留，编辑器未实现。）

### 5.3 板块与经历版本（双层模型）

账号级**素材柜**（`SharedSectionLibrary`）存各板块/经历的文案子版本；每份简历只持久化**组装配置**（`ResumeAssemblyConfig`：`activeVersionId`、经历 `enabled`/`order`、`sectionOrder` 等）。编辑器仍操作投影视图 `SectionSubVersionsStore`（`lib/resume/versions.ts`），保存时拆分写入 library + assembly。详见 `docs/superpowers/specs/2026-11-03-shared-section-versions-design.md`。

- 工作、项目：稳定经历 ID；**每种写法（版本）存整条经历的完整内容**（公司/时间/职位/要点全在 content 里，无 facts 拆分）——写法即一整套讲法，切换就是整套替换；每份简历各自记住启用版本与经历开关。旧格式（facts 在经历层）读取时无损合并进各版本，幂等，无需 schema 升级
- 编辑器可以从经历库引用工作和项目；只选部分要点时生成新的文案版本。移除当前简历中的引用后，经历仍保留在库中。
- 经历页把工作和项目都视为扁平素材，不暴露项目归属、待归类或父子层级；历史数据里的 `projectExperienceIds` 仅作为兼容元数据保留，当前 UI 与编辑器均不消费。
- 其他板块：素材柜 `versions[]`，简历侧只存 `activeVersionId`
- 新建简历不自动挂入工作/项目素材（仍由用户勾选）；基本信息和教育经历会复制最近一次非空内容为独立新版本；JD 定制改写落成新子版本且只在该副本启用
- 删除素材柜版本：若任一简历仍启用该 id 则阻止，须先切换启用
- `content` 为合成平面快照；云端 library 在 `section_libraries`，assembly 在 `resumes.version_store`；旧整包 store 仅迁移用

### AI 成本保护

AI Route Handler 要求 Supabase 会话（匿名会话即可）。`ai_rate_limit_windows` 表通过 service role 记录 user/IP 双维度小时窗口计数，默认每用户 20 次/小时、每 IP 60 次/小时。IP 只存 HMAC-SHA256 哈希。部署必须应用 `20261220120000_ai_rate_limits.sql`，并配置 `SUPABASE_SERVICE_ROLE_KEY`、`AI_RATE_LIMIT_IP_SALT` 和 `DEEPSEEK_API_KEY`；缺失时 AI fail closed 返回 503。

## 6. API

| 方法 | 路径 | 作用 |
|---|---|---|
| POST | `/api/resume/parse` | 上传文件 → 抽文本 → DeepSeek 结构化 → 创建简历 |
| POST | `/api/resume/edit` | 按 `EditTarget`（section / field / bullet）改写 |
| POST | `/api/resume/jd-check` | 对照 JD 返回最多 5 条问题（含可执行 `instruction`） |
| POST | `/api/resume/jd-plan` | 提取岗位要求、匹配现有版本证据并生成可选调整动作 |

请求不携带用户 DeepSeek Key；无独立 `/api/export`、`/api/advantage`。

## 7. AI 调用

- **Parse / Edit / JD-check / JD-plan**：均通过 `deepseek-client.ts` 处理鉴权、超时、HTTP 与 JSON；各功能提示词和业务校验保留在独立模块。
- **客户端**：`client-edit.ts`、`client-jd-check.ts`、`client-jd-plan.ts` 只发普通 JSON/FormData 请求；浏览器不保存或发送 DeepSeek Key。
- **JD-plan**：输出要求、具体经历/版本证据与启用、隐藏、切换版本、Bullet 改写动作；创建时再次校验母版指纹，云端和本地模式都生成独立副本，不保存 JD 分析历史。

## 8. 导出

编辑区右侧即时排版为 A4 页面。点击「下载 PDF」后，编辑器把预览页和样式发送给本应用的导出接口，接口用 Chromium 生成文字版 PDF 并直接返回文件。导出接口不保存简历，渲染时只读取项目的字体和页面内嵌图片。

固定校招模板的字体采用"系统优先、嵌入兜底"：拉丁字母/数字优先 Times New Roman，缺失时用度量兼容的 Tinos webfont；中文优先系统楷体（KaiTi/STKaiti/Kaiti SC），缺失时用按 unicode-range 分片的开元楷体（Kaiyuan Kai SC，Arphic Public License）webfont。有楷体的设备零字体下载且小字清晰；无楷体设备获得风格一致的印刷楷体，日期等固定宽度列因 Tinos/Times 度量一致而不会错位换行。字体加载完成后预览会重新测量分页，避免先用 fallback 字体测量后排版停留于错误状态。

导出优先使用 `RESUME_CHROMIUM_PATH` 或常见安装路径里的本机 Chrome/Chromium；找不到时使用随函数部署的 `@sparticuz/chromium` Serverless 二进制。Next.js 构建通过 `outputFileTracingIncludes` 把该二进制和导出所需字体资源纳入 `/api/resume/export-pdf` 的部署产物；该 Chromium 包要求 Node.js `>=22.17.0`。

## 9. 测试与构建

- `npm test`：Vitest，覆盖排序、板块版本迁移/组合/操作和 DeepSeek JSON 调用层。
- `npm run lint`：Next.js ESLint。
- `npm run build`：生产构建；`@supabase/supabase-js` 最低版本为 `2.110.5`，避免 middleware Edge Runtime 的静态 `process.version` 警告。

## 10. 明确不做 / 已废弃选型

以下出现在旧文档或 PRD 中，**当前仓库未使用**：

- Zustand、SWR / React Query
- Anthropic Claude
- 邮箱密码登录、独立 `store/`、`lib/export/`
- `POST /api/advantage`、`POST /api/export`
- 多表 sections / section_versions / export_schemes（现为单表 jsonb）

## 11. 相关文档

- 产品原稿：`docs/resume-optimizer-prd.md`（历史需求，实现以本文为准）
- 设计系统：`docs/resumekit-design-system-vyra.md`
- Agent：`AGENTS.md` · 根 `README.md`
