export const NAV_LINKS = [
  { label: "核心功能", href: "#features" },
  { label: "工作流程", href: "#workflow" },
  { label: "写法示例", href: "#stories" },
  { label: "常见问题", href: "#faq" },
] as const;

export const FEATURES = [
  {
    title: "写过的，下次直接选",
    description:
      "每种写法都跟着经历走。上次为产品岗磨好的表达，下次投类似岗位可以直接用。",
    accent: "blue" as const,
    icon: "layers",
  },
  {
    title: "经历更新，不用逐份补",
    description:
      "公司、时间、最新进展改一次，用到这段经历的简历一起更新；某份要单独改，也能拆出来。",
    accent: "teal" as const,
    icon: "target",
  },
  {
    title: "AI 先问清楚，再动笔",
    description:
      "缺动作、缺结果的地方先追问，不凭空编数字。你确认事实后，它再把表达改顺。",
    accent: "purple" as const,
    icon: "sparkles",
  },
] as const;

export const WORKFLOW_STEPS = [
  {
    label: "放进经历",
    description: "从旧简历导入或手动补齐，先把事实收进一处。",
    accent: "blue" as const,
  },
  {
    label: "准备几种写法",
    description: "为同一段经历留下产品向、运营向等表达。",
    accent: "teal" as const,
  },
  {
    label: "按岗位挑选",
    description: "新建目标岗位简历，挑相关经历、隐藏不相关内容。",
    accent: "purple" as const,
  },
  {
    label: "预览微调",
    description: "在 A4 预览里检查篇幅、措辞和最终显示内容。",
    accent: "amber" as const,
  },
  {
    label: "导出 PDF",
    description: "确认无误后导出，投递版本和预览保持一致。",
    accent: "ink" as const,
  },
] as const;

export const PAIN_SOLUTIONS = [
  {
    pain: "每投一个岗位就改一次简历，效率好低。",
    solutionTitle: "不用一份投天下，也不用每家重写。",
    solutionBody: "把经历收在一处。投新岗位时，挑选相关经历、隐藏不相关的内容，微调后导出。",
  },
  {
    pain: "同一段实习，投产品写一版，投运营又得写一版。",
    solutionTitle: "事实不变，表达可以多备几种。",
    solutionBody: "产品向、运营向、数据向都跟着这段经历走。下次遇到类似岗位，直接切换，不再从零想。",
  },
  {
    pain: "刚在字节版补了最新进展，腾讯版还停在上周。",
    solutionTitle: "简历可以很多份，经历不用复制很多份。",
    solutionBody: "多份简历共用同一段经历。公司、时间和最新进展改一次，用到它的简历一起更新；某份要单独改，也能拆出来。",
  },
] as const;

export const STORY_CARDS = [
  {
    role: "产品向写法",
    accent: "blue" as const,
    focus: "需求梳理 · 协作推进",
    company: "校园活动报名优化 · 写法 A",
    bullets: [
      "围绕校园活动报名流程，访谈 12 名用户并整理核心诉求，提炼流程简化方案",
      "协调设计、研发完成方案评审与排期，推动新版报名流程按期上线",
      "上线后报名完成率提升 18%，复盘关键路径并整理迭代建议",
    ],
  },
  {
    role: "数据向写法",
    accent: "teal" as const,
    focus: "漏斗定位 · 数据验证",
    company: "校园活动报名优化 · 写法 B",
    bullets: [
      "梳理校园活动报名漏斗，定位信息填写页为关键流失环节",
      "基于 12 名用户访谈与行为数据交叉验证，评估流程简化方案优先级",
      "上线后持续跟踪转化数据，报名完成率提升 18%",
    ],
  },
  {
    role: "设计向写法",
    accent: "purple" as const,
    focus: "触点梳理 · 交互方案",
    company: "校园活动报名优化 · 写法 C",
    bullets: [
      "参与校园活动报名流程优化，基于 12 名用户访谈梳理关键触点与阻塞点",
      "配合输出新版流程的信息结构与交互方案，减少重复填写和返回操作",
      "与产品、研发协作推进落地，上线后报名完成率提升 18%",
    ],
  },
] as const;

export const FAQS = [
  {
    question: "ResumeKit 和其他简历工具有什么不同？",
    answer:
      "普通工具里，每份简历都是独立文件；ResumeKit 里，不同简历可以共用同一段经历。改经历不用逐份改，写法也能反复用。",
  },
  {
    question: "需要注册吗？有 AI 功能吗？",
    answer:
      "匿名即可开始。AI 改写由平台统一提供，无需自己配置 API Key；为控制滥用有基础频率限制。",
  },
  {
    question: "AI 会编造经历吗？",
    answer:
      "AI 会围绕缺失的动作、对象和结果追问，不凭空编造数字或成果；最终是否采用仍由你决定。",
  },
  {
    question: "我的简历数据安全吗？",
    answer:
      "简历内容仅用于为你提供编辑与优化服务，不会用于对外展示。你可以随时在「我的简历」里删除自己的简历。",
  },
  {
    question: "支持导出哪些格式？",
    answer:
      "目前支持导出 PDF，版式与编辑预览保持一致。暂不支持 Word 等多格式导出。",
  },
  {
    question: "没有现成简历可以开始吗？",
    answer:
      "可以。新建空白简历，按板块填写经历与技能；也可以在新建时直接勾选已有经历带入，再针对目标岗位切换写法。",
  },
] as const;

export const FOOTER_LINKS = [
  { label: "核心功能", href: "#features" },
  { label: "工作流程", href: "#workflow" },
  { label: "常见问题", href: "#faq" },
] as const;
