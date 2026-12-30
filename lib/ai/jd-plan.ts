import { AIError, requestDeepseekJson } from "@/lib/ai/deepseek-client";
import type { ResumeContent } from "@/lib/resume/content";
import { createWorkspaceFingerprint } from "@/lib/resume/tailoring";
import type { EntrySectionId, SectionSubVersionsStore, StandardSectionId } from "@/lib/resume/versions";
import type { JdAdaptationPlan, JdCoverage, JdImportance, JdRecommendationAction, JdRequirement, JdRewriteTarget, ResumeEvidence } from "@/types/jd-tailoring";

const STANDARD_IDS: StandardSectionId[] = ["basic_info", "summary", "skills"];
const ENTRY_IDS: EntrySectionId[] = ["work", "project", "education"];

// Pass 1 is a pure decision-maker: it never writes resume copy. Keeping evidence
// quotes and rewrite text out of this call is deliberate — every token here goes
// to selection judgment, and rewriting gets its own dedicated pass-2 calls.
const SYSTEM_PROMPT = `你是资深中文招聘经理，为求职者做岗位适配决策。你只输出决策，不写简历文案。
输入是一个岗位描述（JD）和求职者的素材库（每段经历可能有多种写法）。
你的任务：
1. 从 JD 提炼 3～5 项核心要求（title 概括能力点，jdQuote 摘 JD 原文关键句）。
2. 对每段经历做取舍决策：
   - 与岗位明显无关或重复的经历 → set_entry_enabled: false
   - 被隐藏但与岗位相关的经历 → set_entry_enabled: true
   - 一段经历有多种写法时，选出最贴合岗位的一种 → switch_entry_version
   - 不要隐藏全部经历；教育经历只决定显示或隐藏，永不切换写法。
3. 判断哪些经历值得针对性改写 → rewriteTargets。只列出真正需要改写的经历，给出具体改写目标 goal（例如「突出数据分析与增长实验，弱化运营执行细节」）。不需要改写的经历不要列出。
4. 判断个人优势（summary）是否需要按岗位重写 → summaryTarget。校招简历的个人优势几乎总是值得按岗位定制，除非原文已经高度贴合。
决策原则：
- 站在招聘经理视角：这份简历投递这个岗位，哪些经历能打动你，哪些是噪音。
- reason 用一句话说明决策依据，面向求职者，具体不空泛。
- 不得编造事实；coverage=missing 的要求不得催生改写目标。
- 只输出 JSON。
结构：{"requirements":[{"id":"r1","title":"","jdQuote":"","importance":"core|bonus","coverage":"covered|weak|missing"}],"decisions":[{"type":"set_entry_enabled|switch_entry_version|switch_section_version","sectionId":"work","entryId":"","enabled":true,"fromVersionId":"","toVersionId":"","reason":"","requirementIds":["r1"]}],"rewriteTargets":[{"sectionId":"work","entryId":"","versionId":"","goal":"","reason":"","requirementIds":["r1"]}],"summaryTarget":{"goal":"","reason":""}或null}`;

type Row = Record<string, unknown>;
const row = (value: unknown): Row => value && typeof value === "object" ? value as Row : {};
const text = (value: unknown): string => typeof value === "string" ? value.trim() : "";
const index = (value: unknown): number | undefined => Number.isInteger(value) && (value as number) >= 0 ? value as number : undefined;
const importance = (value: unknown): JdImportance => value === "bonus" ? "bonus" : "core";
const coverage = (value: unknown): JdCoverage => value === "covered" || value === "missing" ? value : "weak";

function entryLabel(sectionId: EntrySectionId, facts: Row): string {
  const primary = sectionId === "work" ? facts.company : sectionId === "education" ? facts.school : facts.name;
  const fallback = sectionId === "work" ? "未命名工作经历" : sectionId === "education" ? "未命名教育经历" : "未命名项目";
  return text(primary) || fallback;
}

/** Entry phrasings store bullet-like lines in `bullets` (work/project) or `notes` (education). */
function bulletLinesOf(content: unknown): string[] {
  const value = row(content);
  if (Array.isArray(value.bullets)) return value.bullets as string[];
  if (Array.isArray(value.notes)) return value.notes as string[];
  return [];
}

export function sanitizeJdAdaptationPlan(raw: unknown, context: { title: string; content: ResumeContent; versionStore: SectionSubVersionsStore; companyName: string; jobTitle: string }): JdAdaptationPlan {
  const root = row(raw);
  const aliases = new Map<string, string>();
  const requirements: JdRequirement[] = (Array.isArray(root.requirements) ? root.requirements : []).slice(0, 5).map((item, i) => {
    const value = row(item); const id = `req-${i + 1}`; aliases.set(text(value.id) || id, id);
    return { id, title: text(value.title) || `岗位要求 ${i + 1}`, jdQuote: text(value.jdQuote), importance: importance(value.importance), coverage: coverage(value.coverage) };
  }).filter((item) => item.jdQuote);
  if (!requirements.length) throw new AIError("未能提取有效岗位要求，请重试", 502);
  const byRequirement = new Map(requirements.map((item) => [item.id, item]));
  const reqId = (value: unknown) => { const resolved = aliases.get(text(value)) ?? text(value); return byRequirement.has(resolved) ? resolved : null; };
  const reqIds = (value: unknown) => (Array.isArray(value) ? value : []).map(reqId).filter((id): id is string => Boolean(id));
  const missingReq = (ids: string[]) => ids.some((rid) => byRequirement.get(rid)?.coverage === "missing");

  // Evidence is a legacy field from the report-era plan; still accepted when present
  // (tests, older clients) but no longer requested from the model.
  const evidence: ResumeEvidence[] = [];
  for (const item of (Array.isArray(root.evidence) ? root.evidence : []).slice(0, 20)) {
    const value = row(item); const requirementId = reqId(value.requirementId); const sectionId = text(value.sectionId);
    if (!requirementId) continue;
    if (ENTRY_IDS.includes(sectionId as EntrySectionId)) {
      const id = sectionId as EntrySectionId; const entryId = text(value.entryId); const versionId = text(value.entryVersionId);
      const entry = context.versionStore.entrySections[id].entries[entryId]; const version = entry?.versions.find((v) => v.id === versionId); const bulletIndex = index(value.bulletIndex);
      const actual = bulletIndex === undefined ? null : bulletLinesOf(version?.content)[bulletIndex];
      if (!entry || !version || !actual) continue;
      evidence.push({ id: `evidence-${evidence.length + 1}`, source: "entry", requirementId, sectionId: id, entryId, entryVersionId: versionId, entryLabel: entryLabel(id, version.content as unknown as Row), versionName: version.name, bulletIndex: bulletIndex as number, text: actual, reason: text(value.reason) || "该经历与岗位要求相关。", isActive: entry.activeVersionId === versionId, isEnabled: entry.enabled });
      continue;
    }
    if (!STANDARD_IDS.includes(sectionId as StandardSectionId)) continue;
    const id = sectionId as StandardSectionId; const versionId = text(value.versionId); const version = context.versionStore.sections[id].versions.find((v) => v.id === versionId);
    if (!version) continue;
    const entryIndex = index(value.entryIndex); const bulletIndex = index(value.bulletIndex); let actual = text(value.text);
    if (!JSON.stringify(version.content).includes(actual)) actual = "";
    if (!actual) continue;
    evidence.push({ id: `evidence-${evidence.length + 1}`, source: "section", requirementId, sectionId: id, versionId, versionName: version.name, entryIndex, bulletIndex, text: actual, reason: text(value.reason) || "该内容与岗位要求相关。", isActive: context.versionStore.sections[id].activeVersionId === versionId });
  }

  // Pass-1 decisions come from `decisions`; `actions` is accepted as a legacy alias.
  const rawDecisions = Array.isArray(root.decisions) ? root.decisions : Array.isArray(root.actions) ? root.actions : [];
  const actions: JdRecommendationAction[] = [];
  const switchedEntries = new Set<string>(); const switchedSections = new Set<string>();
  const hiddenEntries = new Set<string>();
  for (const item of rawDecisions.slice(0, 20)) {
    const value = row(item); const type = text(value.type); const sectionId = text(value.sectionId); const requirementIds = reqIds(value.requirementIds); const reason = text(value.reason) || "该调整能提升岗位匹配度。";
    if (ENTRY_IDS.includes(sectionId as EntrySectionId)) {
      const id = sectionId as EntrySectionId; const entryId = text(value.entryId); const entry = context.versionStore.entrySections[id].entries[entryId]; if (!entry) continue;
      if (type === "set_entry_enabled" && typeof value.enabled === "boolean" && value.enabled !== entry.enabled) {
        if (!value.enabled) hiddenEntries.add(`${id}:${entryId}`);
        actions.push({ id: `action-${actions.length + 1}`, type, sectionId: id, entryId, enabled: value.enabled, reason, requirementIds });
      }
      if (id === "education") continue;
      if (type === "switch_entry_version") { const fromVersionId = text(value.fromVersionId); const toVersionId = text(value.toVersionId); const key = `${id}:${entryId}`; if (!switchedEntries.has(key) && entry.versions.some((v) => v.id === fromVersionId) && entry.versions.some((v) => v.id === toVersionId)) { switchedEntries.add(key); actions.push({ id: `action-${actions.length + 1}`, type, sectionId: id, entryId, fromVersionId, toVersionId, reason, requirementIds }); } }
      continue;
    }
    if (!STANDARD_IDS.includes(sectionId as StandardSectionId)) continue;
    const id = sectionId as StandardSectionId;
    if (type === "switch_section_version") { const fromVersionId = text(value.fromVersionId); const toVersionId = text(value.toVersionId); const bucket = context.versionStore.sections[id]; if (!switchedSections.has(id) && bucket.versions.some((v) => v.id === fromVersionId) && bucket.versions.some((v) => v.id === toVersionId)) { switchedSections.add(id); actions.push({ id: `action-${actions.length + 1}`, type, sectionId: id, fromVersionId, toVersionId, reason, requirementIds }); } }
  }

  // Rewrite targets reference whichever phrasing should be the creative base. When the
  // same entry is being switched, retarget to the switch destination so pass 2 writes
  // on top of the version the user will actually see.
  const switchTo = new Map<string, string>();
  for (const action of actions) if (action.type === "switch_entry_version") switchTo.set(`${action.sectionId}:${action.entryId}`, action.toVersionId);
  const rewriteTargets: JdRewriteTarget[] = [];
  const seenTargets = new Set<string>();
  for (const item of (Array.isArray(root.rewriteTargets) ? root.rewriteTargets : []).slice(0, 10)) {
    const value = row(item); const sectionId = text(value.sectionId) as EntrySectionId;
    if (sectionId === "education" || !ENTRY_IDS.includes(sectionId)) continue;
    const entryId = text(value.entryId); const key = `${sectionId}:${entryId}`;
    const entry = context.versionStore.entrySections[sectionId].entries[entryId];
    if (!entry || hiddenEntries.has(key) || seenTargets.has(key)) continue;
    const requirementIds = reqIds(value.requirementIds);
    if (missingReq(requirementIds)) continue;
    const preferred = switchTo.get(key) ?? text(value.versionId);
    const versionId = entry.versions.some((v) => v.id === preferred) ? preferred : entry.activeVersionId;
    const goal = text(value.goal);
    if (!goal) continue;
    seenTargets.add(key);
    rewriteTargets.push({ sectionId, entryId, versionId, goal, reason: text(value.reason) || goal, requirementIds });
  }

  // A summary rewrite is pointless when the summary is being switched away from.
  const summarySwitch = actions.find((a) => a.type === "switch_section_version" && a.sectionId === "summary");
  const rawSummary = row(root.summaryTarget);
  const summaryGoal = text(rawSummary.goal);
  const summaryText = context.versionStore.sections.summary.versions.find((v) => v.id === context.versionStore.sections.summary.activeVersionId)?.content.text ?? "";
  const summaryTarget = !summarySwitch && summaryGoal && summaryText.trim()
    ? { goal: summaryGoal, reason: text(rawSummary.reason) || summaryGoal }
    : null;

  return { sourceFingerprint: createWorkspaceFingerprint(context.title, context.content, context.versionStore), companyName: context.companyName.trim(), jobTitle: context.jobTitle.trim(), requirements, evidence, actions, rewriteTargets, summaryTarget };
}

function compactStore(store: SectionSubVersionsStore): unknown {
  return {
    entrySections: ENTRY_IDS.map((sectionId) => ({ sectionId, entries: store.entrySections[sectionId].order.map((entryId) => { const entry = store.entrySections[sectionId].entries[entryId]; return { entryId, enabled: entry.enabled, activeVersionId: entry.activeVersionId, versions: entry.versions.map((version) => ({ entryVersionId: version.id, versionName: version.name, content: version.content })) }; }) })),
    sections: STANDARD_IDS.map((sectionId) => ({ sectionId, activeVersionId: store.sections[sectionId].activeVersionId, versions: store.sections[sectionId].versions.map((version) => ({ versionId: version.id, versionName: version.name, content: version.content })) })),
  };
}

export async function generateJdAdaptationPlan(params: { title: string; content: ResumeContent; versionStore: SectionSubVersionsStore; companyName: string; jobTitle: string; jobDescription: string }): Promise<JdAdaptationPlan> {
  const raw = await requestDeepseekJson<unknown>({
    systemPrompt: SYSTEM_PROMPT,
    userPrompt: `公司：${params.companyName.trim() || "未填写"}\n岗位：${params.jobTitle.trim()}\n\nJD：\n${params.jobDescription.trim().slice(0, 12000)}\n\n简历素材：\n${JSON.stringify(compactStore(params.versionStore))}`,
    temperature: 0.2,
    model: process.env.DEEPSEEK_JD_MODEL || "deepseek-v4-pro",
    // Thinking is the default on V4 but costs minutes of latency; low effort keeps
    // some deliberation for the decision pass while staying inside function timeouts.
    reasoningEffort: (process.env.DEEPSEEK_JD_PLAN_EFFORT as "low" | "high" | "max" | undefined) || "low",
    timeoutMs: 55_000,
    errors: { timeout: "岗位分析超时，请稍后重试", connection: "无法连接 DeepSeek 服务", empty: "DeepSeek 未返回有效方案", invalidJson: "岗位适配结果不是合法 JSON" },
  });
  return sanitizeJdAdaptationPlan(raw, params);
}
