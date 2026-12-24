import { describe, expect, it } from "vitest";
import { addExperienceNotes, attachLibraryExperience, createExperiencePatch, defaultExperienceVersion, listExperiences } from "./experience-library";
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

  it("adds new notes to existing versions without creating a version", () => {
    const multiVersionLibrary = parseSharedSectionLibrary(JSON.parse(JSON.stringify(library)));
    const sourceVersion = multiVersionLibrary.entrySections.work.entries[entry.id].versions[0];
    multiVersionLibrary.entrySections.work.entries[entry.id].versions.push({
      ...sourceVersion,
      id: "tailored-version",
      name: "产品向",
      content: { ...sourceVersion.content, bullets: ["用户访谈"] },
    });

    const patch = addExperienceNotes(multiVersionLibrary, "work", entry.id, ["验证上线结果"]);
    const versions = patch?.entrySections.work.entries[entry.id].versions;

    expect(versions?.map(({ id }) => id)).toEqual([sourceVersion.id, "tailored-version"]);
    expect(versions?.[0].content.bullets).toEqual(["用户访谈", "需求排序", "验证上线结果"]);
    expect(versions?.[1].content.bullets).toEqual(["用户访谈", "验证上线结果"]);
    expect(sourceVersion.content.bullets).toEqual(["用户访谈", "需求排序"]);
  });

  it("ignores blank notes and exact duplicate bullets when supplementing an experience", () => {
    const patch = addExperienceNotes(library, "work", entry.id, ["用户访谈", " ", "验证上线结果", "验证上线结果"]);
    const bullets = patch?.entrySections.work.entries[entry.id].versions[0].content.bullets;

    expect(bullets).toEqual(["用户访谈", "需求排序", "验证上线结果"]);
  });

  it("keeps manually created same-company materials separate when start month is unknown", () => {
    const first = createExperiencePatch("work", "字节跳动", "运营", ["负责社群"]);
    const second = createExperiencePatch("work", "字节跳动", "产品", ["负责需求"]);
    const merged = mergeSharedLibraryPreferIncoming(first, second);

    expect(Object.keys(merged.entrySections.work.entries)).toHaveLength(2);
    expect(listExperiences(merged)).toHaveLength(2);
  });

  it("updates resumes that already reference the experience", () => {
    const assembly = emptyResumeAssemblyConfig();
    assembly.entrySections.work.order = [entry.id];
    assembly.entrySections.work.entries[entry.id] = { enabled: true, activeVersionId: version.id };
    const before = projectStoreFromLibraryAndAssembly(library, assembly);
    expect(composeFromSectionSubVersions(before).work.entries[0].bullets).toEqual(["用户访谈", "需求排序"]);

    const patch = addExperienceNotes(library, "work", entry.id, ["补充后的结果"]);
    const updatedLibrary = mergeSharedLibraryPreferIncoming(library, patch!);
    const after = projectStoreFromLibraryAndAssembly(updatedLibrary, assembly);

    expect(composeFromSectionSubVersions(after).work.entries[0].bullets).toEqual(["用户访谈", "需求排序", "补充后的结果"]);
  });

  it("keeps project versions across edits and library round trips", () => {
    const projectPatch = createExperiencePatch("project", "壁纸", "产品", ["设计入口"]);
    const [project] = listExperiences(projectPatch);
    const withProject = mergeSharedLibraryPreferIncoming(library, projectPatch);
    const reloaded = parseSharedSectionLibrary(JSON.parse(JSON.stringify(withProject)));
    const patch = addExperienceNotes(reloaded, "project", project.id, ["验证结果"]);
    const saved = mergeSharedLibraryPreferIncoming(reloaded, patch!);
    const savedProject = listExperiences(saved).find(({ id }) => id === project.id);

    expect(savedProject?.versions).toHaveLength(1);
    expect(savedProject?.versions[0].content.bullets).toEqual(["设计入口", "验证结果"]);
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
