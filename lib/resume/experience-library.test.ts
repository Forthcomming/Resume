import { describe, expect, it } from "vitest";
import { addExperienceNotes, attachLibraryExperience, createExperiencePatch, defaultExperienceVersion, linkProjectToExperience, listExperiences } from "./experience-library";
import { emptyResumeAssemblyConfig, mergeSharedLibraryPreferIncoming, parseSharedSectionLibrary, projectStoreFromLibraryAndAssembly, splitStoreToLibraryAndAssembly } from "./shared-library";
import { composeFromSectionSubVersions, deleteEntryModule } from "./versions";

describe("experience library", () => {
  const library = createExperiencePatch("work", "研究团队", "实习生", ["用户访谈", "需求排序"]);
  const [entry] = listExperiences(library);
  const [version] = entry.versions;

  it("reuses the experience without changing the source bullets or adding duplicate entries", () => {
    const blank = projectStoreFromLibraryAndAssembly(library, emptyResumeAssemblyConfig());
    const attached = attachLibraryExperience(blank, library, "work", entry.id, version.id, [0]);
    const saved = mergeSharedLibraryPreferIncoming(library, splitStoreToLibraryAndAssembly(attached).library);
    expect(composeFromSectionSubVersions(attached).work.entries[0].bullets).toEqual(["用户访谈"]);
    expect(saved.entrySections.work.entries[entry.id].versions.find(({ id }) => id === version.id)?.content.bullets).toEqual(["用户访谈", "需求排序"]);
    expect(defaultExperienceVersion(listExperiences(saved)[0].versions)?.id).toBe(version.id);
    expect(attachLibraryExperience(attached, saved, "work", entry.id, version.id, [0])).toBe(attached);
    const removed = deleteEntryModule(attached, "work", entry.id);
    expect(composeFromSectionSubVersions(removed).work.entries).toEqual([]);
    expect(listExperiences(saved)).toHaveLength(1);
  });

  it("stores new notes as a separate version", () => {
    const patch = addExperienceNotes(library, "work", entry.id, version.id, ["验证上线结果"]);
    expect(patch?.entrySections.work.entries[entry.id].versions[0].content.bullets).toEqual(["用户访谈", "需求排序", "验证上线结果"]);
    expect(version.content.bullets).toEqual(["用户访谈", "需求排序"]);
  });

  it("keeps a project's experience link across version edits and library round trips", () => {
    const projectPatch = createExperiencePatch("project", "壁纸", "产品", ["设计入口"]);
    const [project] = listExperiences(projectPatch);
    const withProject = mergeSharedLibraryPreferIncoming(library, projectPatch);
    const linked = mergeSharedLibraryPreferIncoming(withProject, linkProjectToExperience(project.id, entry.id));
    const reloaded = parseSharedSectionLibrary(JSON.parse(JSON.stringify(linked)));
    const patch = addExperienceNotes(reloaded, "project", project.id, project.versions[0].id, ["验证结果"]);
    const saved = mergeSharedLibraryPreferIncoming(reloaded, patch!);

    expect(listExperiences(saved).find(({ id }) => id === project.id)).toMatchObject({
      experienceId: entry.id,
      versions: [
        { content: { bullets: ["设计入口"] } },
        { content: { bullets: ["设计入口", "验证结果"] } },
      ],
    });
  });

  it("keeps older experiences readable when fields are absent or incomplete", () => {
    const older = parseSharedSectionLibrary({
      schemaVersion: 1,
      sections: {},
      entrySections: {
        work: { entries: { work: { facts: { company: "实习公司" }, versions: [{ id: "work-version" }] } } },
        project: { entries: { project: { facts: {}, versions: [{ id: "project-version", content: { role: "负责人", bullets: [null, "保留的要点"] } }] } } },
      },
    });
    const [work, project] = listExperiences(older);
    expect(work.label).toBe("实习公司");
    expect(work.versions[0].content.bullets).toEqual([]);
    expect(project.versions[0].content.bullets).toEqual(["保留的要点"]);
    const blank = projectStoreFromLibraryAndAssembly(older, emptyResumeAssemblyConfig());
    const attached = attachLibraryExperience(blank, older, "project", project.id, "project-version", [0]);
    expect(composeFromSectionSubVersions(attached).project.entries[0].bullets).toEqual(["保留的要点"]);
  });
});
