import type { ResumeContent } from "@/lib/resume/content";

export const SAMPLE_RESUME_ID = "resumekit-demo-product-manager";

export const sampleResumeContent: ResumeContent = {
  basic_info: {
    name: "杨俐燕",
    email: "yangliyan@example.com",
    phone: "191-****-0569",
    location: "",
    avatar: "",
    target_cities: "",
    desired_position: "AI 产品经理",
    website: "",
    wechat: "",
    linkedin: "",
    github: "",
    gender: "",
    height: "",
    weight: "",
    ethnicity: "",
    native_place: "",
    political_status: "",
    marital_status: "",
    birthday: "",
  },
  summary: {
    text: "AI 平台实践：负责小红书 AI 数据标注平台规则问答助手 0→1 及低代码页面搭建 Agent 迭代，具备 RAG、知识库与 Agent 评测经验。B 端用户与业务抽象：擅长通过用户访谈、流程观察及 Bad Case 分析理解复杂业务，将观察到的业务痛点转化为可落地的产品方案。代表成果：项目周期内 10 个重点标注项目平均成本下降 49.5%，问答准确率提升 38%；页面搭建 Agent 生成成功率提升 32%。",
  },
  work: {
    entries: [
      {
        company: "小红书",
        title: "AI 产品经理实习生 - AI 创新数据标注平台",
        location: "",
        startDate: "2025-12",
        endDate: "2026-03",
        bullets: [
          "面向公司内部数据标注项目业务方，参与 AI 数据标注平台建设，负责规则问答助手与低代码页面搭建 Agent 的产品设计和迭代。",
          "规则问答助手 0→1：通过标注员访谈与工作流程梳理，定位其频繁离开工作台查阅规则导致任务中断的问题，明确“不打断工作流”的产品定位；设计全局、组件和划词多入口交互，拓展多模态输入，并参与模型选型升级以支持复杂规则场景。",
          "RAG 与评测体系优化：搭建以任务完成为导向的人工评测体系，通过 Bad Case 分析定位召回率低等问题；从知识库质量和检索策略两侧优化文档结构、双文档策略及 Query 改写机制。项目周期内 10 个重点标注项目平均成本下降 49.5%，AI 助手问答准确率提升 38%。",
          "低代码页面搭建 Agent 优化：基于 MVP 评测发现文档、自然语言与模板三种启动方式互斥，且用户需求不完整时 Agent 缺少主动澄清能力；将启动方式重构为组合式输入，并新增 LUI+GUI 澄清机制，由 Agent 识别模糊或缺失的配置项，通过 GUI 卡片引导用户补充并确认关键信息，同时完善 Prompt、用户引导与确认兜底。页面生成成功率提升 32%，业务评测评分由 2.88/5 提升至 3.35/5。",
        ],
      },
      {
        company: "小红书",
        title: "产品经理实习生 - 协同办公",
        location: "",
        startDate: "2025-06",
        endDate: "2025-11",
        bullets: [
          "负责企业内部 AI 对话式找人与 IM 基础能力建设，覆盖用户研究、企业知识冷启动、功能多端交付；项目周期内产品 NPS 由 -10 提升至 53。",
          "对话式找人 0→1：通过用户访谈定位组织扁平化后“找不到对接人、依赖人工打听”的核心问题，设计自然语言找人及“搜索 - 查看 - 发起沟通”闭环，并参与知识库冷启动和词条补全策略设计；查找耗时由约 10 分钟降至秒级，正确率提升至 75%+。",
          "用户研究与功能交付：通过实地观察用户处理 IM 消息的完整流程并进行访谈追问，识别埋点与问卷难以覆盖的操作断点和隐性需求；结合用户反馈与竞品分析，负责消息置顶、编辑、部分引用等 5 项功能的需求分析、PRD 撰写、评审及多端验收，并设计“图片局部文字一键复制 & 编辑”等体验创新。相关功能上线首周好评率 80%+，“一键复制”渗透率达 56%。",
        ],
      },
      {
        company: "腾讯音乐娱乐集团",
        title: "产品策划 - 酷狗铃声",
        location: "",
        startDate: "2026-07",
        endDate: "present",
        bullets: [
          "作为酷狗铃声装扮功能 owner，负责壁纸、小组件等装扮功能的体验优化、能力建设与业务探索，寻求用户增长和留存提升。",
          "数据诊断与体验优化：拆解“入口 - 浏览/搜索 - 详情 - 设置”漏斗，综合用户影响、业务价值与改造成本确定优先级，推动入口、详情页及搜索分发策略优化；详情页曝光率提升 29.33pp，设置率提升 21.1pp，广告收入提升 10.28%。",
          "内容生态与供给增长：面对内部产能有限、内容储备与竞品差距大的问题，评估各路径成本和可持续性，设计“站外内容迁移 + 社媒拉新 + 分层激励”机制，并推动 DIY 壁纸能力落地；拓展创作者及用户内容供给，目标单季度引入 5 万+优质内容、带来 1k/天新增用户。",
        ],
      },
      {
        company: "BIGO",
        title: "营收产品实习生 - 直播",
        location: "",
        startDate: "2024-05",
        endDate: "2024-08",
        bullets: [
          "负责出海直播产品 BigoLive 客户端端内活动策划，基于数据分析与策略设计驱动活动营收与用户转化提升。",
          "直播互动与商业化玩法：针对常规活动参与门槛高、缺乏新鲜感，用户活跃度和营收增长受限的问题，基于 NLP 分析 20 万+用户弹幕，提炼“低门槛参与 + 社交裂变”设计逻辑，设计全平台 B 级活动「好运便利店」。活动上线 3 天日均营收 48 万美金，渗透率提升 18.82%。",
        ],
      },
      {
        company: "BIGO",
        title: "产品运营实习生 - 语音房",
        location: "",
        startDate: "2023-06",
        endDate: "2023-10",
        bullets: [
          "聚焦语音房点唱厅冷启动，搭建数据监控体系、定位主播供给与新用户认知问题，通过主播成长计划、月度活动提升新用户渗透率 40%+。",
        ],
      },
    ],
  },
  education: {
    entries: [
      {
        school: "华南理工大学",
        schoolTag: "985 / 211 / 双一流",
        major: "工业设计工程",
        degree: "硕士在读",
        studyType: "全日制",
        college: "",
        city: "广州",
        startDate: "2024-09",
        endDate: "2027-06",
        gpa: "专业前 20%",
        notes: ["交叉学科背景，持续进行 AI Coding 实践，能与开发深度协作，对齐实现细节", "拥有软件著作权 2 项"],
      },
      {
        school: "华南理工大学",
        schoolTag: "985 / 211 / 双一流",
        major: "工业设计实验班",
        degree: "学士",
        studyType: "全日制",
        college: "",
        city: "广州",
        startDate: "2020-09",
        endDate: "2024-06",
        gpa: "专业前 30%",
        notes: [],
      },
    ],
  },
  project: { entries: [] },
  skills: {
    categories: [
      { label: "AI 专项", items: ["AI Agent 产品设计（已上线）", "RAG 优化", "评测体系设计", "提示词工程"] },
      { label: "AI 工具", items: ["Codex", "Cursor", "WorkBuddy", "Claude"] },
      { label: "原型设计", items: ["Figma", "Axure", "墨刀", "蓝湖"] },
      { label: "技术与数据", items: ["Python", "C#", "SPSS", "SQL"] },
      { label: "语言", items: ["CET-4（591）", "CET-6（555）"] },
    ],
  },
};
