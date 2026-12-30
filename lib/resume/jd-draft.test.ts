import { expect, it } from "vitest";
import { emptyResumeContent, emptyWorkEntry, emptyEducationEntry } from "./content";
import { changeDecision, finalDraft, isolateDraft, manuallyChanged, startDraft } from "./jd-draft";
import { createWorkspaceFingerprint } from "./tailoring";
import { composeFromSectionSubVersions as compose, initSectionSubVersionsStore, updateActiveEntryVersionContent, deleteEntryModule } from "./versions";
import { mergeSharedLibraryPreferIncoming, composeContentFromLibraryAndAssembly, parseSharedSectionLibrary, splitStoreToLibraryAndAssembly as split } from "./shared-library";

function fixture() {
  const content = emptyResumeContent();
  content.work.entries.push({ ...emptyWorkEntry(), company: "A", bullets: ["one", "two"] }, { ...emptyWorkEntry(), company: "B" });
  content.education.entries.push({ ...emptyEducationEntry(), school: "C" });
  const source = initSectionSubVersionsStore(content);
  const section = source.entrySections.work;
  const [entryId, other] = section.order;
  const actions = ["one", "two"].map((original, bulletIndex) => ({
    type: "rewrite_entry_bullet" as const, sectionId: "work" as const, entryId, original,
    suggested: original.toUpperCase(), bulletIndex, id: original, versionId: section.entries[entryId].activeVersionId,
    reason: "", requirementIds: [],
  }));
  const draft = startDraft(source, "original", {
    companyName: "", jobTitle: "PM", requirements: [], evidence: [], rewriteTargets: [], summaryTarget: null,
    sourceFingerprint: createWorkspaceFingerprint("original", compose(source), source),
    actions: [...actions, { type: "set_entry_enabled", sectionId: "work", entryId: other, enabled: false, id: "hide", reason: "", requirementIds: [] }],
  });
  return { source, draft, entryId };
}

it("applies selection by default, restores omitted entries and discards unused AI versions", () => {
  const { source, draft, entryId } = fixture();
  expect(compose(draft.store).work.entries.map(e => e.company)).toEqual(["A"]);
  const restored = draft.actions.reduce((d, a) => changeDecision(d, source, a), draft);
  const output = finalDraft(restored, source);
  expect(compose(output)).toEqual(compose(source));
  expect(output.entrySections.work.entries[entryId].versions).toHaveLength(1);
});

it("protects a manual line while retrying and undoing an adjacent rewrite", () => {
  const { source, draft, entryId } = fixture();
  const edited = { ...draft, store: updateActiveEntryVersionContent(draft.store, "work", entryId,
    { ...compose(draft.store).work.entries[0], bullets: ["manual", "TWO"] }) };
  expect(manuallyChanged(edited, draft.actions[0])).toBe(true);
  expect(changeDecision(edited, source, draft.actions[0])).toBe(edited);
  const retry = changeDecision(edited, source, draft.actions[1], "replacement");
  expect(compose(retry.store).work.entries[0].bullets).toEqual(["manual", "replacement"]);
  const next = changeDecision(retry, source, retry.actions[1]);
  expect(compose(next.store).work.entries[0].bullets).toEqual(["manual", "two"]);
});

it("publishes manual edits without changing the original resume or creating an education phrasing", () => {
  const { source, entryId } = fixture();
  const before = split(source);
  const edited = updateActiveEntryVersionContent(source, "work", entryId, { ...emptyWorkEntry(), company: "A", bullets: ["manual"] });
  const next = updateActiveEntryVersionContent(edited, "education", source.entrySections.education.order[0], { ...emptyEducationEntry(), school: "D" });
  const copy = split(isolateDraft(next, before.library));
  const merged = mergeSharedLibraryPreferIncoming(before.library, copy.library);
  expect(composeContentFromLibraryAndAssembly(merged, before.assembly)).toEqual(compose(source));
  expect(composeContentFromLibraryAndAssembly(merged, copy.assembly)).toEqual(compose(next));
  expect(Object.values(merged.entrySections.education.entries).map(e => e.versions.length)).toEqual([1, 1]);
});

it("does not revive removed education or duplicate untouched phrasings on save", () => {
  const { source, draft, entryId } = fixture();
  const library = parseSharedSectionLibrary(split(source).library);
  const edited = deleteEntryModule(draft.store, "education", source.entrySections.education.order[0]);
  const copy = split(isolateDraft(finalDraft({ ...draft, store: edited }, source), library));
  const merged = mergeSharedLibraryPreferIncoming(library, copy.library);
  expect(composeContentFromLibraryAndAssembly(merged, copy.assembly).education.entries).toEqual([]);
  expect(merged.entrySections.work.entries[entryId].versions).toHaveLength(2);
});

it("streams pass-2 rewrites into a live draft and undoes them individually", async () => {
  const { mergeRewriteActions } = await import("./jd-draft");
  // Production-shaped fixture: pass-1 yields decisions only, never rewrite actions.
  const content = emptyResumeContent();
  content.work.entries.push({ ...emptyWorkEntry(), company: "A", bullets: ["需求分析", "整理用户反馈"] });
  const source = initSectionSubVersionsStore(content);
  const entryId = source.entrySections.work.order[0];
  const draft = startDraft(source, "original", {
    companyName: "", jobTitle: "PM", requirements: [], evidence: [], rewriteTargets: [], summaryTarget: null,
    sourceFingerprint: createWorkspaceFingerprint("original", compose(source), source), actions: [],
  });
  const versionId = source.entrySections.work.entries[entryId].activeVersionId;
  const suggestion = "梳理用户核心需求场景、推动功能迭代上线、跟踪转化效果";
  const streamed = mergeRewriteActions(draft, [{
    id: "stream-1", type: "rewrite_entry_bullet", sectionId: "work", entryId,
    versionId, bulletIndex: 0, original: "需求分析", suggested: suggestion, reason: "goal", requirementIds: [],
  }], "JD 适配 · PM");
  expect(streamed.actions).toHaveLength(1);
  const lines = compose(streamed.store).work.entries[0].bullets;
  expect(lines[0]).toBe(suggestion);
  expect(lines[1]).toBe("整理用户反馈");
  // The streamed version and the AI-applied mirror share version ids, so the
  // manual-edit detector does not misfire and undo reverts to the pre-stream state.
  const activeOf = (store: typeof streamed.store) => store.entrySections.work.entries[entryId].activeVersionId;
  expect(activeOf(streamed.store)).toBe(activeOf(streamed.applied));
  expect(manuallyChanged(streamed, streamed.actions[0])).toBe(false);
  const undone = changeDecision(streamed, source, streamed.actions[0]);
  expect(compose(undone.store).work.entries[0].bullets[0]).toBe("需求分析");
});

it("applies and reverts a summary rewrite as an AI section version", async () => {
  const { mergeRewriteActions } = await import("./jd-draft");
  const content = emptyResumeContent();
  content.summary.text = "原文优势";
  const source = initSectionSubVersionsStore(content);
  const draft = startDraft(source, "original", {
    companyName: "", jobTitle: "PM", requirements: [], evidence: [], rewriteTargets: [], summaryTarget: null,
    sourceFingerprint: createWorkspaceFingerprint("original", compose(source), source), actions: [],
  });
  const merged = mergeRewriteActions(draft, [{
    id: "stream-summary", type: "rewrite_summary", sectionId: "summary",
    original: "原文优势", suggested: "围绕平台产品重写后的优势", reason: "岗位强调平台能力", requirementIds: [],
  }], "JD 适配 · PM");
  expect(compose(merged.store).summary.text).toBe("围绕平台产品重写后的优势");
  const active = merged.store.sections.summary.versions.find(v => v.id === merged.store.sections.summary.activeVersionId);
  expect(active?.createdBy).toBe("ai");
  expect(compose(source).summary.text).toBe("原文优势");
  const undone = changeDecision(merged, source, merged.actions[0]);
  expect(compose(undone.store).summary.text).toBe("原文优势");
  const restored = changeDecision(undone, source, undone.actions[0]);
  expect(compose(restored.store).summary.text).toBe("围绕平台产品重写后的优势");
});
