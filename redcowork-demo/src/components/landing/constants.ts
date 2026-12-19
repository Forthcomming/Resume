export const NAV_LINKS = [
  { label: "核心功能", sectionId: "features" },
  { label: "工作流程", sectionId: "workflow" },
  { label: "定制案例", sectionId: "stories" },
  { label: "常见问题", sectionId: "faq" },
] as const;

export const FEATURES = [
  {
    title: "结构化编辑与子版本",
    description: "按板块维护简历内容，自由调整顺序，并为不同岗位保存和切换板块子版本。",
    accent: "blue" as const,
    icon: "layers",
  },
  {
    title: "离线 AI 改写",
    description: "在浏览器中生成确定性改写建议，对比原文与建议后再决定是否写回简历。",
    accent: "teal" as const,
    icon: "sparkles",
  },
  {
    title: "JD 定向检查",
    description: "粘贴目标岗位 JD，检查关键词和技能覆盖，并直接跳转到对应板块继续优化。",
    accent: "purple" as const,
    icon: "target",
  },
  {
    title: "浏览器导入与导出",
    description: "本地解析 PDF 或 DOCX，编辑时实时预览，并导出固定 A4 版式的 PDF。",
    accent: "amber" as const,
    icon: "file",
  },
] as const;

export const WORKFLOW_STEPS = [
  { label: "导入简历", accent: "blue" as const },
  { label: "岗位分析", accent: "teal" as const },
  { label: "AI 优化", accent: "purple" as const },
  { label: "人工微调", accent: "amber" as const },
  { label: "成功投递", accent: "ink" as const },
] as const;

export const MATCH_BULLETS = [
  "深度语义理解岗位要求，而非简单关键词堆砌",
  "自动对齐技能、经历与 JD 核心能力模型",
  "匹配度可视化，优化前后效果一目了然",
] as const;

export const STORY_CARDS = [
  {
    role: "产品经理",
    accent: "blue" as const,
    company: "某互联网公司 · 产品实习",
    bullets: [
      "主导新功能从 0 到 1，完成需求调研与方案评审",
      "推动跨部门协作，上线后 DAU 提升 18%",
      "用数据验证假设，迭代 3 轮核心交互流程",
    ],
  },
  {
    role: "数据分析师",
    accent: "teal" as const,
    company: "某互联网公司 · 产品实习",
    bullets: [
      "搭建用户行为漏斗，定位转化瓶颈并输出优化建议",
      "用 SQL / Python 完成 A/B 实验分析，支撑产品决策",
      "沉淀周报指标看板，缩短汇报准备时间 40%",
    ],
  },
  {
    role: "交互设计师",
    accent: "purple" as const,
    company: "某互联网公司 · 产品实习",
    bullets: [
      "负责核心玩法交互设计，输出高保真原型与设计规范",
      "完成横竖屏适配方案，覆盖 12+ 核心页面",
      "与研发紧密协作，保障交互还原度与落地效率",
    ],
  },
] as const;

export const FAQS = [
  {
    question: "ResumeKit 和其他简历工具有什么不同？",
    answer: "我们专注「一份主简历 → 多岗位定制变体」。以结构化板块库为基础，结合 JD 语义匹配与 AI 改写，让你为每个岗位快速生成针对性版本，而不是反复改同一份文档。",
  },
  {
    question: "离线演示包含哪些功能？",
    answer: "结构化编辑、板块子版本、离线 AI 改写、JD 定向检查、PDF/DOCX 导入和 PDF 导出均可直接体验，无需注册或配置 API Key。",
  },
  {
    question: "我的简历数据安全吗？",
    answer: "简历文件只在浏览器中解析，编辑数据只保存在当前浏览器的 localStorage，不会上传到服务器。你可以随时删除简历或重置演示数据。",
  },
  {
    question: "支持导出哪些格式？",
    answer: "目前支持导出为 PDF，版式与编辑预览保持一致，便于直接投递。",
  },
  {
    question: "没有现成简历可以开始吗？",
    answer: "可以。你可以新建空白简历，也可以一键加载完整示例，再按板块填写经历与技能。",
  },
] as const;

export const FOOTER_COLUMNS = [
  { title: "产品", links: ["核心功能", "工作流程", "定价", "更新日志"] },
  { title: "公司", links: ["关于我们", "加入我们", "联系方式", "媒体资料"] },
  { title: "资源", links: ["使用指南", "简历模板", "求职博客", "API 文档"] },
  { title: "支持", links: ["帮助中心", "常见问题", "隐私政策", "服务条款"] },
] as const;
