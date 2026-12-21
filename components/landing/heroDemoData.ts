export const HERO_SCENES = [
  { id: "pick", label: "挑经历", toast: "已添加「腾讯 · 内容生态实习」" },
  { id: "phrasing", label: "换写法", toast: "已换成「运营向」" },
  { id: "export", label: "导出 PDF", toast: "字节跳动 · 产品经理.pdf" },
] as const;

export type HeroSceneId = (typeof HERO_SCENES)[number]["id"];

export const HERO_PHRASINGS = ["产品向", "运营向", "数据向"] as const;

export const HERO_DEMO_ENTRIES = {
  byteDance: {
    label: "字节跳动 · 产品运营",
    meta: "2024.06 – 2024.09",
  },
  tencent: {
    label: "腾讯 · 内容生态实习",
    meta: "2024.03 – 2024.06",
  },
  campus: {
    label: "校园创客大赛 · 队长",
    meta: "2023.10 – 2023.12",
  },
} as const;

export const HERO_PHRASING_BULLETS = {
  product: [
    "跟进内容生态创作者分层需求，整理反馈并推动方案上线",
    "协调产品、研发和运营完成排期，核心指标环比提升",
  ],
  operation: [
    "落地创作者分层运营策略，内容供给提升 34%",
    "统筹平台级活动运营，DAU 峰值提升 12%",
  ],
} as const;
