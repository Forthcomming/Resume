import { describe, expect, it } from "vitest";
import { emptyResumeContent, emptyWorkEntry } from "@/lib/resume/content";
import { assemblyWithLibraryExperiences } from "@/lib/resume/experience-library";
import {
  findResumesUsingPhrasing,
  unlinkedPhrasingName,
} from "@/lib/resume/phrasing-usage";
import {
  emptyResumeAssemblyConfig,
  emptySharedSectionLibrary,
  projectStoreFromLibraryAndAssembly,
  splitStoreToLibraryAndAssembly,
} from "@/lib/resume/shared-library";
import {
  composeFromSectionSubVersions,
  initSectionSubVersionsStore,
  updateActiveSectionContent,
} from "@/lib/resume/versions";

function assemblyUsing(entryId: string, versionId: string, enabled = true) {
  const assembly = emptyResumeAssemblyConfig();
  assembly.entrySections.work.order = [entryId];
  assembly.entrySections.work.entries[entryId] = { enabled, activeVersionId: versionId };
  assembly.sections.summary.activeVersionId = "summary-v1";
  return assembly;
}

describe("findResumesUsingPhrasing", () => {
  const sources = [
    { id: "a", title: "字节产品", assembly: assemblyUsing("e1", "v1") },
    { id: "b", title: "", assembly: assemblyUsing("e1", "v1") },
    { id: "c", title: "腾讯运营", assembly: assemblyUsing("e1", "v2") },
    { id: "d", title: "隐藏了", assembly: assemblyUsing("e1", "v1", false) },
  ];

  it("lists other resumes showing the same entry phrasing", () => {
    expect(
      findResumesUsingPhrasing(sources, { sectionId: "work", entryId: "e1", versionId: "v1" }, "a")
    ).toEqual([{ id: "b", title: "未命名简历" }]);
  });

  it("matches flat section phrasings", () => {
    expect(
      findResumesUsingPhrasing(sources, { sectionId: "summary", versionId: "summary-v1" }, "c").map(({ id }) => id)
    ).toEqual(["a", "b", "d"]);
  });

  it("returns nothing for an empty version id", () => {
    expect(findResumesUsingPhrasing(sources, { sectionId: "summary", versionId: "" })).toEqual([]);
  });
});

describe("phrasing names", () => {
  it("names the unlinked copy after the current resume and avoids clashes", () => {
    expect(unlinkedPhrasingName("产品向", "字节版", [])).toBe("产品向（字节版版）");
    expect(unlinkedPhrasingName("产品向", "字节", ["产品向（字节版）"])).toBe("产品向（字节版） 2");
  });
});

describe("assemblyWithLibraryExperiences", () => {
  it("enables only the picked experiences with their fullest phrasing", () => {
    const content = emptyResumeContent();
    content.work.entries.push(
      { ...emptyWorkEntry(), company: "字节", bullets: ["a", "b"] },
      { ...emptyWorkEntry(), company: "腾讯", bullets: ["c"] }
    );
    const { library } = splitStoreToLibraryAndAssembly(initSectionSubVersionsStore(content));
    const [first] = Object.keys(library.entrySections.work.entries);
    const assembly = assemblyWithLibraryExperiences(library, [{ section: "work", id: first }]);
    expect(assembly.entrySections.work.order).toEqual([first]);
    expect(assembly.entrySections.work.entries[first]).toEqual({
      enabled: true,
      activeVersionId: library.entrySections.work.entries[first].versions[0].id,
    });
    expect(assembly.entrySections.project.order).toEqual([]);
  });
});

describe("blank resume editing", () => {
  it("creates the first phrasing when a blank section is edited", () => {
    const blank = projectStoreFromLibraryAndAssembly(emptySharedSectionLibrary(), emptyResumeAssemblyConfig());
    const next = updateActiveSectionContent(blank, "basic_info", { ...emptyResumeContent().basic_info, name: "张三" });
    expect(composeFromSectionSubVersions(next).basic_info.name).toBe("张三");
    expect(next.sections.basic_info.versions).toHaveLength(1);
  });
});
