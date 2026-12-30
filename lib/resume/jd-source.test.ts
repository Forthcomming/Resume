import { describe, expect, it } from "vitest";
import { emptyEducationEntry, emptyResumeContent, emptyWorkEntry } from "./content";
import { emptyResumeAssemblyConfig, splitStoreToLibraryAndAssembly } from "./shared-library";
import { initSectionSubVersionsStore, parseSectionSubVersionsStore } from "./versions";
import { buildJdSource, resolveJdSource } from "./jd-source";
import { createWorkspaceFingerprint } from "./tailoring";
import { buildTailoredWorkspace } from "./tailored-copy";

describe("JD source selection", () => {
  it("round trips a library draft through API parsing without creating a resume or changing its library", () => {
    const content = emptyResumeContent();
    content.work.entries.push({ ...emptyWorkEntry(), company: "A" });
    content.summary.text = "Designer";
    content.skills.categories.push({ label: "Tools", items: ["Figma"] });
    const { library } = splitStoreToLibraryAndAssembly(initSectionSubVersionsStore(content));
    const before = JSON.stringify(library);
    const { store, content: flat } = buildJdSource(library);
    const parsed = parseSectionSubVersionsStore(JSON.parse(JSON.stringify(store)))!;
    const fp = createWorkspaceFingerprint("test", flat, parsed);
    const result = buildTailoredWorkspace({
      sourceTitle: "test", sourceContent: flat, sourceStore: store, expectedFingerprint: fp,
      plan: { sourceFingerprint: fp, actions: [], requirements: [], evidence: [], rewriteTargets: [], summaryTarget: null, companyName: "", jobTitle: "design" },
      selected: { actionIds: [] }, outputTitle: "copy",
    });
    expect(result.content).toEqual(content);
    expect(JSON.stringify(library)).toBe(before);
  });

  it("recovers an unedited import even when the library has unrelated education", () => {
    const content = emptyResumeContent();
    content.basic_info.name = "import";
    const other = emptyResumeContent();
    other.education.entries.push({ ...emptyEducationEntry(), school: "other" });
    const { library } = splitStoreToLibraryAndAssembly(initSectionSubVersionsStore(other));
    const input = { content, library, assembly: emptyResumeAssemblyConfig() };
    const first = resolveJdSource("id", input);
    expect(first.content).toEqual(content);
    expect(resolveJdSource("id", input)).toEqual(first);
  });

  it("keeps explicit hidden education instead of recovering stale flat content", () => {
    const content = emptyResumeContent();
    content.education.entries.push({ ...emptyEducationEntry(), school: "A" });
    const { library, assembly } = splitStoreToLibraryAndAssembly(initSectionSubVersionsStore(content));
    const blank = emptyResumeAssemblyConfig();
    blank.entrySections.education = assembly.entrySections.education;
    const id = blank.entrySections.education.order[0];
    blank.entrySections.education.entries[id].enabled = false;
    const result = resolveJdSource("id", { content, library, assembly: blank });
    expect(result.content.education.entries).toEqual([]);
    expect(result.store.entrySections.education.entries[id].enabled).toBe(false);
  });
});
