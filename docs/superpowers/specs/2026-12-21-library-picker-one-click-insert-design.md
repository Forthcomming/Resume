# 经历库选择器一键插入重设计

2026-12-21 · 状态：已获用户批准

## 背景

`ExperienceLibraryPicker` 旧交互为五步流程：开面板 → 选经历 → 选写法（无标签下拉框）→ 勾要点（原生小复选框）→ 点「添加到当前简历」。用户反馈可用性低、UI 难看。

核心洞察：编辑器行上已有写法切换气泡（2026-12-16 收敛），因此插入时无需预选写法；要点同理，全量插入后行内删减更自然。插入即插入，调整在原地调整——与「写法即全部」心智一致。

实现前提已验证：`attachLibraryExperience` 通过 `projectStoreFromLibraryAndAssembly` 把整条经历（含全部写法）投影进简历；传入全部要点下标时不会创建裁剪版写法。

## 设计

### 入口按钮

「从我的经历添加」与「新写一段实习/项目经历」统一为同样式、等宽浅色描边按钮，并排。去掉黑色实心重按钮。

### 面板

- 点开「从我的经历添加」→ 下方展开卡片列表
- 每张卡：第一行公司/项目名（加粗）+ 日期（右对齐灰小字）；第二行职位 + 「N 条要点」
- 整卡可点，hover 明显变色；无复选框、下拉框等裸控件
- 经历超过 5 条才出现搜索框
- 空库：一句引导 + 链接到 /experiences

### 点击行为

1. 点击卡片 → 立刻插入：active 写法取 `defaultExperienceVersion`（内容最全者），全部要点，其余写法一并带入
2. toast「已添加 {label}」+ 撤销
3. 面板保持打开；已插入经历因 enabled 自动从列表消失（现有 available 过滤天然满足）
4. 列表空了显示「都加完了」类提示或自动收起

### 砍掉

- 写法下拉框、要点复选框、「添加到当前简历」按钮全部删除
- `attachLibraryExperience` 的裁剪分支（`selectedBullets` 非全选时创建「精选要点」写法）变为死路径——picker 永远传全选；函数签名保留不动（其他调用方无）

## 影响面

- `components/resume/editor/ExperienceLibraryPicker.tsx` 重写
- `components/resume/editor/ModularExperienceSection.tsx` 入口按钮区样式统一
- undo toast 复用/扩展现有编辑器撤销机制
- 无数据模型改动；无迁移

## 验证

- `npx tsc --noEmit`、`npm run lint`、`npm test`
- 浏览器实测：插入一段经历 → toast 撤销 → 再插入 → 行上切换写法
