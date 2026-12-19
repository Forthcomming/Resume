# 模块子版本跨简历共享 — 设计说明

## 背景与目标

当前 `SectionSubVersionsStore`（v2）挂在**每份简历**上：子版本文案与「启用哪一版 / 经历开关 / 板块顺序」绑在同一份 `version_store` 里。求职者常要多份投递稿共用同一套经历文案，只改拼法；按简历 ID 分隔会迫使重复维护。

**目标：** 文案进账号级素材柜；每份简历只记怎么拼。编辑器与预览仍通过合成结果渲染，对外体验连续。

**非目标（本轮不做）：**

- 独立「素材库」管理页 / 拖拽选入 UI
- 跨账号共享
- 改 JD 定制产品语义（仍基于当前简历的合成结果 + 动作；底层读写改为双层后适配）

## 已确认决策

| 项 | 选择 |
|---|---|
| 共享范围 | 凡有子版本的板块都进素材柜（简介、教育、技能、工作、项目、基本信息等） |
| 启用哪一版 | 内容全局共享；**每份简历各自记住** `activeVersionId` |
| 按简历独立 | 版本指针 + **经历开/关** + **板块顺序**（及现有展示偏好：板块标题、日期格式等） |
| 架构 | **双层存储**：账号素材柜 + 简历组装配置 |
| 新建简历 | **保持空白**，不自动挂入素材柜已有内容 |

## 数据模型

### 1. 账号级素材柜 `SharedSectionLibrary`

只存文案与经历事实，**不存**「这份简历怎么拼」。

概念结构（实现时可落在用户级 jsonb / 单行表 / 本地 `localStorage` 键，与现有云端/本地双模式对齐）：

- `schemaVersion`
- `sections`：各标准板块的 `versions[]`（**无** `activeVersionId`）
- `entrySections.work | project`：
  - 经历稳定 `id`、`facts`（公司/时间等）
  - 该经历下 `versions[]`（职位/Bullet 等变体）
  - **无** `enabled`、**无** `activeVersionId`、**无** 简历侧 `order`（或库内仅保留「素材默认序」供新建选用，不覆盖简历序）

### 2. 简历级组装配置 `ResumeAssemblyConfig`

挂在简历记录上（替代或收缩今日整包 `version_store` 中的「拼法」部分）：

- `sectionOrder`、`sectionTitles`、`dateDisplayFormat` 等展示偏好
- 各标准板块：`activeVersionId`（指向素材柜中某 version）
- 工作/项目：
  - `order: string[]`（本简历经历顺序）
  - 每条：`enabled`、`activeVersionId`
- 可选：继续写入合成后的平面 `content` 快照，供列表、导出、指纹使用

### 3. 合成

`compose(library, assembly) → ResumeContent`（及编辑器所需的「当前 store 视图」）：

- 只纳入 `enabled` 的经历
- 正文取各 `activeVersionId` 对应版本
- 缺指针或版本已删：回退到该条目/板块的第一个可用版本，或视为空（需在实现计划里写清并测）

编辑器内存可仍使用接近现有 `SectionSubVersionsStore` 的**投影视图**，避免一次改爆所有 UI；持久化时拆回 library + assembly。

## 打开 / 保存 / 新建

### 打开已有简历

1. 读账号 `SharedSectionLibrary`
2. 读该简历 `ResumeAssemblyConfig`（及可选 `content` 快照）
3. 合成 → 注入现有编辑器 / 预览

### 保存

- 改句子、增删子版本、改经历 facts → 写 **library**
- 切换启用版本、经历开关、板块顺序/标题/日期格式 → 写 **assembly**
- 合成快照按需写回该简历 `content`（保持与今日列表/导出兼容）

### 新建简历

- **空白**：空的 assembly（无经历选入、板块无正文指针或指向空版本）
- **不**自动把素材柜已有内容拼进新简历
- 用户之后在新简历里新写的内容：写入素材柜，并在本简历 assembly 建立指针；其它简历不会自动出现，除非其 assembly 选入/启用

### 老数据迁移（一次性）

1. 遍历该用户（或本地）所有简历的旧 `version_store`
2. 将各板块/经历的 `versions` 与 entry `facts` 收入素材柜；**同 id 优先合并**，文案冲突时保留较新 `updated_at` / 或首次写入为准（实现计划定一种并测）
3. 为每份简历生成 assembly：保留原 `activeVersionId`、`enabled`、`order`、`sectionOrder` 等
4. 标记迁移完成，避免重复合并

## 边界与风险

- **删素材柜版本**：仍被某简历启用时，合成需回退或阻止删除（实现时二选一，默认：阻止删或回退到另一版本并提示）
- **JD 定制 / 副本**：今日「生成新简历副本」仍可复制 assembly 并共享同一 library；若定制会改文案，写入 library 会影响其它简历——实现计划需明确：定制副本是「写 library」还是「分支版本」；**推荐**：定制产生的改写写成**新子版本**再只在该副本 assembly 启用，避免静默污染其它投递稿
- **本地匿名 vs 登录云端**：library 键/表需与现有 `user_id` / local-first 策略一致；登录合并本地简历时一并合并 library

## 成功标准

- 在简历 A 修改某子版本文案后，简历 B 若启用同一 `versionId`，打开即看到新文案
- 简历 A 切换启用版本 / 关闭某经历，简历 B 的启用状态与经历开关不变
- 新建简历初始为空，不自动带出旧经历
- 迁移后旧简历预览与迁移前一致（拼法保留）

## 实现备注

- 现码中心：`lib/resume/versions.ts`、`services/resume-content.ts`、`services/resumes.ts`、编辑器 persistence hooks
- 建议 schema 升级显式版本号（如 library v1 + assembly v1），与旧整包 `SectionSubVersionsStore` schemaVersion 2 区分
- 本文件只定产品与数据边界；任务拆解见后续 `docs/superpowers/plans/` 实现计划
