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
    companyName: "", jobTitle: "PM", requirements: [], evidence: [],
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
