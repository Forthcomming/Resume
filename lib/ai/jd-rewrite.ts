import { AIError, requestDeepseekJson } from "@/lib/ai/deepseek-client";

const REWRITE_MODEL = () => process.env.DEEPSEEK_JD_REWRITE_MODEL || process.env.DEEPSEEK_JD_MODEL || "deepseek-v4-pro";

const ENTRY_PROMPT = `你是资深中文简历编辑，为求职者把一段经历改写得更贴合目标岗位。
你会收到：岗位要求、这段经历的当前写法、以及本轮改写目标。
改写原则：
- 事实底线：只使用原文已有的事实、数字、时间、对象。绝不编造任何原文没有的信息，也不新增数字。
- 岗位语言：把 JD 的能力词汇自然融入表达，但只有当原文事实确实支撑时才能使用；原文没有数据支撑就不要写「数据驱动」。
- 成果前置：把最有说服力的结果、数字、影响放在每条的要害位置，避免「负责…」开头的流水账句式。
- 每条 25～60 字，动词或结果引导；一条里尽量承载两个以上具体信息点（做法、对象、结果、数字），用顿号或分号自然衔接，不写空泛的单句口号。
- 保持 bullets 数组长度和顺序完全不变：每一条对应原文同位置的一条；不需要改写的条目原样返回。
示例（仅演示句式与重组方式）：
原文：「策划并执行了3场校园活动，参与人数超过500人」
改写：「独立完成3场校园活动的全流程策划与落地，累计覆盖500+参与者」
只输出 JSON：{"bullets":["...","..."]}`;

const SUMMARY_PROMPT = `你是资深中文简历编辑，为求职者按目标岗位重写「个人优势」。
你会收到：岗位要求、当前的个人优势原文、以及本轮改写目标。
改写原则：
- 事实底线：只使用原文已提到的能力、经历和事实，绝不编造。
- 岗位对齐：围绕目标岗位最看重的能力组织表达，让招聘方一眼看到匹配度；JD 的能力词汇只有在原文事实支撑时才能使用。
- 2～4 句，总字数 80～140 字，具体、克制、不喊口号，避免「学习能力强、吃苦耐劳」式空话。
- 不要写成求职意向或自我评价，重点是「我能带来什么」。
只输出 JSON：{"text":"..."}`;

interface BaseParams {
  jobTitle: string;
  companyName: string;
  jobDescription: string;
  goal: string;
  requirementTitles: string[];
}

function basePrompt(params: BaseParams): string {
  return `目标岗位：${params.jobTitle.trim()}（${params.companyName.trim() || "公司未填写"}）
岗位核心要求：${params.requirementTitles.filter(Boolean).join("；") || "见 JD"}
JD 节选：${params.jobDescription.trim().slice(0, 1500)}

本轮改写目标：${params.goal}`;
}

export interface JdEntryRewriteInput extends BaseParams {
  entryLabel: string;
  entryRole: string;
  bullets: string[];
}

export async function rewriteEntryForJd(params: JdEntryRewriteInput): Promise<string[]> {
  const raw = await requestDeepseekJson<{ bullets?: unknown }>({
    systemPrompt: ENTRY_PROMPT,
    userPrompt: `${basePrompt(params)}

经历：${params.entryLabel}${params.entryRole ? ` · ${params.entryRole}` : ""}
当前写法（bullets 数组，共 ${params.bullets.length} 条）：
${JSON.stringify(params.bullets)}`,
    temperature: 0.5,
    model: REWRITE_MODEL(),
    // Rewriting is creative writing, not deliberation: thinking adds minutes of
    // latency (and ignores temperature) for no visible quality gain. Opt back in
    // with DEEPSEEK_JD_REWRITE_THINKING=low|high|max.
    ...(process.env.DEEPSEEK_JD_REWRITE_THINKING
      ? { reasoningEffort: process.env.DEEPSEEK_JD_REWRITE_THINKING as "low" | "high" | "max" }
      : { thinking: "disabled" as const }),
    errors: { timeout: "改写超时", connection: "无法连接 DeepSeek 服务", empty: "未返回改写结果", invalidJson: "改写结果不是合法 JSON" },
  });
  const bullets = Array.isArray(raw.bullets) ? raw.bullets.map((line) => typeof line === "string" ? line.trim() : "") : [];
  if (bullets.length !== params.bullets.length || bullets.some((line) => !line)) {
    throw new AIError("改写结果条目数不匹配", 502);
  }
  return bullets;
}

export interface JdSummaryRewriteInput extends BaseParams {
  current: string;
  evidence?: string;
}

export async function rewriteSummaryForJd(params: JdSummaryRewriteInput): Promise<string> {
  const raw = await requestDeepseekJson<{ text?: unknown }>({
    systemPrompt: SUMMARY_PROMPT,
    userPrompt: `${basePrompt(params)}

当前个人优势：
${params.current}${params.evidence ? `\n\n可参考的经历事实（仅可选用，不得编造其余信息）：\n${params.evidence.slice(0, 1200)}` : ""}`,
    temperature: 0.5,
    model: REWRITE_MODEL(),
    // Rewriting is creative writing, not deliberation: thinking adds minutes of
    // latency (and ignores temperature) for no visible quality gain. Opt back in
    // with DEEPSEEK_JD_REWRITE_THINKING=low|high|max.
    ...(process.env.DEEPSEEK_JD_REWRITE_THINKING
      ? { reasoningEffort: process.env.DEEPSEEK_JD_REWRITE_THINKING as "low" | "high" | "max" }
      : { thinking: "disabled" as const }),
    errors: { timeout: "改写超时", connection: "无法连接 DeepSeek 服务", empty: "未返回改写结果", invalidJson: "改写结果不是合法 JSON" },
  });
  const text = typeof raw.text === "string" ? raw.text.trim() : "";
  if (!text || text === params.current.trim()) throw new AIError("未生成新的个人优势", 502);
  return text;
}
