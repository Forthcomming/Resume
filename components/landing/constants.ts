export const NAV_LINKS = [
  { label: "核心功能", href: "#features" },
  { label: "工作流程", href: "#workflow" },
  { label: "写法示例", href: "#stories" },
  { label: "常见问题", href: "#faq" },
] as const;

export const FEATURES = [
  {
    title: "关联的经历,改一处处处同步",
    description:
      "同一段经历被几份简历共用时,改一次,处处更新。只想改某一份?取消共用,自动复制出独立写法,互不影响。",
    accent: "blue" as const,
    icon: "layers",
  },
  {
    title: "写法切换,实时预览可撤销",
    description:
      "产品向、运营向、数据向……点一下标签就换,右侧 A4 预览立即更新;每次切换、新建、取消共用都有 8 秒撤销。被其他简历在用的写法删不掉,不会误伤。",
    accent: "teal" as const,
    icon: "target",
  },
  {
    title: "每份简历,按岗位组合",
    description:
      "展示哪些经历、各用哪种写法,开关即选。投腾讯用这套,投字节换那套;新建简历时还能直接勾选已有经历带入,不用从头打字。",
    accent: "purple" as const,
    icon: "sparkles",
  },
] as const;

export const WORKFLOW_STEPS = [
  { label: "录入经历", accent: "blue" as const },
  { label: "写多种写法", accent: "teal" as const },
  { label: "按岗位组合", accent: "purple" as const },
  { label: "微调预览", accent: "amber" as const },
  { label: "导出 PDF", accent: "ink" as const },
] as const;

export const STORY_CARDS = [
  {
    role: "产品向写法",
    accent: "blue" as const,
    company: "同一段实习 · 写法 A",
    bullets: [
      "主导新功能从 0 到 1,完成需求调研与方案评审",
      "推动跨部门协作,上线后核心指标提升",
      "用数据验证假设,迭代核心交互流程",
    ],
  },
  {
    role: "数据向写法",
    accent: "teal" as const,
    company: "同一段实习 · 写法 B",
    bullets: [
      "搭建用户行为漏斗,定位转化瓶颈并输出建议",
      "用 SQL / Python 完成实验分析,支撑产品决策",
      "沉淀指标看板,缩短汇报准备时间",
    ],
  },
  {
    role: "设计向写法",
    accent: "purple" as const,
    company: "同一段实习 · 写法 C",
    bullets: [
      "负责核心玩法交互设计,输出高保真原型与规范",
      "完成横竖屏适配方案,覆盖多套核心页面",
      "与研发协作,保障交互还原度与落地效率",
    ],
  },
] as const;

export const FAQS = [
  {
    question: "ResumeKit 和其他简历工具有什么不同?",
    answer:
      "别的工具让你反复改同一份文档;ResumeKit 让你把经历只写一次。每段经历可以存多种写法,投不同岗位时挑选组合即可,改一处、处处同步。",
  },
  {
    question: "需要注册吗?有 AI 功能吗?",
    answer:
      "匿名就能开始用,核心的经历库、写法、组合、导出都不依赖 AI。如果想要 AI 辅助改写,可以在设置页配置自己的 DeepSeek API Key(BYOK),数据不经过第三方。",
  },
  {
    question: "我的简历数据安全吗?",
    answer:
      "简历内容仅用于为你提供编辑与优化服务,不会用于对外展示。你可以随时在「我的简历」里删除自己的简历。",
  },
  {
    question: "支持导出哪些格式?",
    answer:
      "目前支持导出 PDF,版式与编辑预览保持一致(固定校招版式)。暂不支持 Word 等多格式导出。",
  },
  {
    question: "没有现成简历可以开始吗?",
    answer:
      "可以。新建空白简历,按板块填写经历与技能;也可以在新建时直接勾选已有经历带入,再针对目标岗位切换写法。",
  },
] as const;

export const FOOTER_LINKS = [
  { label: "核心功能", href: "#features" },
  { label: "工作流程", href: "#workflow" },
  { label: "常见问题", href: "#faq" },
] as const;
