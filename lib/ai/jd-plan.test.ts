import { describe, expect, it } from "vitest";
import { emptyEducationEntry, emptyResumeContent } from "@/lib/resume/content";
import { addEntryVersion, initSectionSubVersionsStore } from "@/lib/resume/versions";
import { sanitizeJdAdaptationPlan } from "@/lib/ai/jd-plan";

function fixture() {
  const content = emptyResumeContent();
  content.summary.text = "对产品工作有热情。";
  content.work.entries = [{ company: "示例科技", title: "产品实习生", location: "", startDate: "2025-01", endDate: "2025-06", bullets: ["负责需求分析"] }];
  let versionStore = initSectionSubVersionsStore(content); const entryId = versionStore.entrySections.work.order[0];
  versionStore = addEntryVersion(versionStore, "work", entryId, "数据侧", { content: { ...content.work.entries[0], bullets: ["搭建用户漏斗"] } });
  return { title: "主简历", content, versionStore, companyName: "示例", jobTitle: "数据产品经理", entryId, versionId: versionStore.entrySections.work.entries[entryId].activeVersionId };
}

describe("JD adaptation plan v2", () => {
  it("keeps education evidence and visibility but never creates education phrasings", () => {
    const context = fixture();
    context.content.education.entries.push({ ...emptyEducationEntry(), school: "A", notes: ["course"] });
    context.versionStore = initSectionSubVersionsStore(context.content);
    const section = context.versionStore.entrySections.education;
    const entryId = section.order[0];
    const versionId = section.entries[entryId].activeVersionId;
    const base = { sectionId: "education", entryId, versionId, bulletIndex: 0 };
    const plan = sanitizeJdAdaptationPlan({
      requirements: [{ id: "a", jdQuote: "course" }],
      evidence: [{ ...base, requirementId: "a", entryVersionId: versionId }],
      decisions: [{ ...base, type: "set_entry_enabled", enabled: false }],
      rewriteTargets: [{ sectionId: "education", entryId, versionId, goal: "改写教育" }],
    }, context);
    expect(plan.evidence[0].text).toBe("course");
    expect(plan.actions.map(a => a.type)).toEqual(["set_entry_enabled"]);
    expect(plan.rewriteTargets).toEqual([]);
  });

  it("pass-1 produces decisions and rewrite targets, never rewrite text", () => {
    const context = fixture();
    const result = sanitizeJdAdaptationPlan({
      requirements: [{ id: "r1", title: "指标分析", jdQuote: "建立指标体系", coverage: "weak" }],
      decisions: [
        { type: "switch_entry_version", sectionId: "work", entryId: context.entryId, fromVersionId: context.versionId, toVersionId: context.versionStore.entrySections.work.entries[context.entryId].versions[1].id, reason: "数据写法更匹配" },
        // Legacy rewrite actions must be ignored: pass-1 never writes copy.
        { type: "rewrite_entry_bullet", sectionId: "work", entryId: context.entryId, versionId: context.versionId, bulletIndex: 0, suggested: "搭建用户漏斗并定位转化瓶颈", requirementIds: ["r1"] },
      ],
      rewriteTargets: [{ sectionId: "work", entryId: context.entryId, versionId: context.versionId, goal: "突出漏斗分析", requirementIds: ["r1"] }],
    }, context);
    expect(result.actions.map(a => a.type)).toEqual(["switch_entry_version"]);
    // The rewrite target is retargeted onto the switch destination so pass-2 writes
    // on top of the phrasing the user will actually see.
    expect(result.rewriteTargets[0].versionId).toBe(context.versionStore.entrySections.work.entries[context.entryId].versions[1].id);
    expect(result.rewriteTargets[0].goal).toBe("突出漏斗分析");
  });

  it("drops rewrite targets for hidden, missing-coverage, or unknown entries", () => {
    const context = fixture();
    const result = sanitizeJdAdaptationPlan({
      requirements: [{ id: "r1", title: "商业化", jdQuote: "商业化经验", coverage: "missing" }],
      decisions: [{ type: "set_entry_enabled", sectionId: "work", entryId: context.entryId, enabled: false }],
      rewriteTargets: [
        { sectionId: "work", entryId: context.entryId, versionId: context.versionId, goal: "隐藏经历不应改写", requirementIds: [] },
        { sectionId: "work", entryId: "missing", versionId: context.versionId, goal: "不存在", requirementIds: [] },
      ],
    }, context);
    expect(result.rewriteTargets).toEqual([]);
  });

  it("accepts a summary target unless the summary is being switched", () => {
    const context = fixture();
    const result = sanitizeJdAdaptationPlan({
      requirements: [{ id: "r1", title: "平台能力", jdQuote: "平台产品经验" }],
      decisions: [],
      summaryTarget: { goal: "围绕平台产品重写", reason: "岗位强调平台能力" },
    }, context);
    expect(result.summaryTarget?.goal).toBe("围绕平台产品重写");
  });
});
