import type { EditTarget } from "@/types/ai-edit";
import type { ResumeContent } from "@/lib/resume/content";

const WAIT_MS = 620;

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function wait(): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, WAIT_MS));
}

function polishSentence(value: string): string {
  const sentence = value.trim().replace(/^(主要|协助|参与|负责了|我负责)/, "负责");
  if (!sentence) return sentence;
  return sentence
    .replace(/进行了/g, "完成")
    .replace(/帮助/g, "推动")
    .replace(/以及/g, "并")
    .replace(/，从而/g, "，")
    .replace(/[。；;]+$/, "") + "。";
}

function improveSummary(text: string, instruction: string): string {
  if (
    text.includes("AI 数据标注平台规则问答助手") &&
    instruction.includes("AI 产品经理岗位")
  ) {
    return "AI 产品经理，具备 Agent、RAG 与评测体系的 0→1 产品实践。负责小红书规则问答助手和低代码页面搭建 Agent 的设计与迭代，通过用户访谈、流程观察和 Bad Case 分析定位业务问题并推动方案落地；项目周期内 10 个重点标注项目平均成本下降 49.5%，问答准确率提升 38%，页面生成成功率提升 32%。";
  }
  const cleaned = text.trim();
  if (!cleaned) return "围绕目标岗位梳理核心能力、代表经历与可验证成果，形成清晰的个人价值主张。";
  const lead = /产品|需求|用户/.test(instruction + cleaned)
    ? "具备从需求洞察、方案设计到数据复盘的完整产品实践，"
    : "具备结构化分析与跨团队协作能力，";
  const body = cleaned.replace(/^具备[^，。]*[，。]?/, "").replace(/本人|我/g, "").trim();
  return `${lead}${body || cleaned}`.replace(/。。+/g, "。");
}

function polishSampleBullet(value: string): string | null {
  if (value.includes("RAG 与评测体系优化")) {
    return "RAG 与评测体系优化：搭建以任务完成为导向的人工评测体系，基于 Bad Case 定位召回率不足，并从知识库质量与检索策略两侧优化文档结构、双文档策略和 Query 改写；推动 10 个重点标注项目平均成本下降 49.5%，AI 助手问答准确率提升 38%。";
  }
  if (value.includes("低代码页面搭建 Agent 优化")) {
    return "低代码页面搭建 Agent 优化：通过 MVP 评测定位启动方式互斥和需求澄清不足的问题，将文档、自然语言与模板重构为组合式输入，并设计 LUI+GUI 澄清机制及确认兜底；页面生成成功率提升 32%，业务评测评分由 2.88/5 提升至 3.35/5。";
  }
  return null;
}

function improveSection(sectionId: EditTarget["sectionId"], source: unknown, instruction: string, target: EditTarget): unknown {
  const result = clone(source) as Record<string, unknown>;
  if (sectionId === "summary") {
    const summary = result as unknown as ResumeContent["summary"];
    summary.text = improveSummary(summary.text ?? "", instruction);
    return summary;
  }
  if (sectionId === "work" || sectionId === "project" || sectionId === "education") {
    const entries = Array.isArray(result.entries) ? result.entries as Array<Record<string, unknown>> : [];
    entries.forEach((entry, entryIndex) => {
      const key = sectionId === "education" ? "notes" : "bullets";
      const bullets = Array.isArray(entry[key]) ? entry[key] as string[] : [];
      entry[key] = bullets.map((bullet, bulletIndex) => {
        if (target.scope === "bullet" && (target.entryIndex !== entryIndex || target.bulletIndex !== bulletIndex)) return bullet;
        return polishSampleBullet(bullet) ?? polishSentence(bullet);
      });
    });
    return result;
  }
  if (sectionId === "skills") {
    const categories = Array.isArray(result.categories) ? result.categories as Array<Record<string, unknown>> : [];
    categories.forEach((category, index) => {
      if (Array.isArray(category.items)) {
        category.items = Array.from(new Set((category.items as string[]).map((item) => item.trim()).filter(Boolean)));
      }
      if (index === 0 && /岗位|优先|突出|匹配/.test(instruction)) {
        const currentLabel = typeof category.label === "string" ? category.label.trim() : "";
        category.label = currentLabel === "岗位相关能力" ? currentLabel : "岗位相关能力";
      }
    });
  }
  return result;
}

export function getEditSlice(content: ResumeContent, target: EditTarget): unknown {
  return content[target.sectionId];
}

export function applyAIEdit(content: ResumeContent, target: EditTarget, suggested: unknown): ResumeContent {
  return { ...content, [target.sectionId]: suggested } as ResumeContent;
}

export async function requestLocalAIEdit(
  target: EditTarget,
  content: unknown,
  instruction: string
): Promise<{ original: unknown; suggested: unknown }> {
  if (!instruction.trim()) throw new Error("请先输入优化要求");
  await wait();
  const original = clone(content);
  return { original, suggested: improveSection(target.sectionId, original, instruction, target) };
}

export const requestAIEdit = requestLocalAIEdit;
