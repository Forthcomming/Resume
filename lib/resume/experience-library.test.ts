import { describe, expect, it } from "vitest";
import { attachLibraryExperience, countExperienceUsage, createExperiencePatch, createPhrasingPatch, defaultExperienceVersion, deleteExperienceFromLibrary, listExperiences, renameExperiencePatch, renamePhrasingPatch, updateExperienceVersion } from "./experience-library";
import { emptyWorkEntry } from "./content";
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

    const source = library.entrySections.work.entries[entry.id].versions[0];
    const patch = updateExperienceVersion(library, "work", entry.id, version.id, {
      ...source.content,
      bullets: [...source.content.bullets, "补充后的结果"],
    });
    const updatedLibrary = mergeSharedLibraryPreferIncoming(library, patch!);
    const after = projectStoreFromLibraryAndAssembly(updatedLibrary, assembly);

    expect(composeFromSectionSubVersions(after).work.entries[0].bullets).toEqual(["用户访谈", "需求排序", "补充后的结果"]);
  });

  it("keeps project versions across edits and library round trips", () => {
    const projectPatch = createExperiencePatch("project", "壁纸", "产品", ["设计入口"]);
    const [project] = listExperiences(projectPatch);
    const withProject = mergeSharedLibraryPreferIncoming(library, projectPatch);
    const reloaded = parseSharedSectionLibrary(JSON.parse(JSON.stringify(withProject)));
    const projectVersion = reloaded.entrySections.project.entries[project.id].versions[0];
    const patch = updateExperienceVersion(reloaded, "project", project.id, projectVersion.id, {
      ...projectVersion.content,
      bullets: [...projectVersion.content.bullets, "验证结果"],
    });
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

  it("creates experiences with normalized start and end months", () => {
    const patch = createExperiencePatch("work", "字节跳动", "产品实习生", ["负责增长策略"], {
      startDate: "2024.6",
      endDate: "present",
    });
    const [experience] = listExperiences(patch);

    expect(experience.startDate).toBe("2024-06");
    expect(experience.endDate).toBe("present");
  });

  it("copies the company name to every phrasing but keeps everything else version-specific", () => {
    const library = parseSharedSectionLibrary(JSON.parse(JSON.stringify(createExperiencePatch(
      "work",
      "字节跳动",
      "产品实习生",
      ["完整要点"],
      { startDate: "2024-06", endDate: "2024-09" }
    ))));
    const [experience] = listExperiences(library);
    const source = library.entrySections.work.entries[experience.id].versions[0];
    library.entrySections.work.entries[experience.id].versions.push({
      ...source,
      id: "tailored-version",
      name: "产品向",
      content: { ...source.content, company: "旧公司", location: "北京", startDate: "2024-06", bullets: ["精简要点"] },
    });

    const patch = updateExperienceVersion(library, "work", experience.id, source.id, {
      ...source.content,
      company: "新公司",
      title: "新职位",
      location: "上海",
      startDate: "2024-07",
      bullets: ["改写后的完整要点"],
    });

    const versions = patch?.entrySections.work.entries[experience.id].versions;
    expect(versions?.map((version) => version.content.company)).toEqual(["新公司", "新公司"]);
    expect(versions?.[0].content.location).toBe("上海");
    expect(versions?.[1].content.location).toBe("北京");
    expect(versions?.[0].content.startDate).toBe("2024-07");
    expect(versions?.[1].content.startDate).toBe("2024-06");
    expect(versions?.[1].content.title).toBe("产品实习生");
    expect(versions?.[0].content.bullets).toEqual(["改写后的完整要点"]);
    expect(versions?.[1].content.bullets).toEqual(["精简要点"]);
  });

  it("copies the project name across phrasings while roles, links and tech stacks stay version-specific", () => {
    const patch = createExperiencePatch("project", "ResumeKit", "负责人", ["初版"], {
      startDate: "2024-01",
      endDate: "2024-03",
    });
    const [project] = listExperiences(patch);
    const versions = patch.entrySections.project.entries[project.id].versions;
    const source = versions[0];
    versions.push({
      ...source,
      id: "tailored-version",
      name: "技术向",
      content: { ...source.content, role: "旧角色", link: "", techStack: ["Vue"] },
    });

    const update = updateExperienceVersion(patch, "project", project.id, source.id, {
      ...source.content,
      name: "ResumeKit 2.0",
      role: "核心开发",
      link: "https://example.com",
      techStack: ["React"],
    });

    const updatedVersions = update?.entrySections.project.entries[project.id].versions;
    expect(updatedVersions?.map((version) => version.content.name)).toEqual(["ResumeKit 2.0", "ResumeKit 2.0"]);
    expect(updatedVersions?.[0].content.role).toBe("核心开发");
    expect(updatedVersions?.[1].content.role).toBe("旧角色");
    expect(updatedVersions?.[0].content.techStack).toEqual(["React"]);
    expect(updatedVersions?.[1].content.techStack).toEqual(["Vue"]);
  });

  it("returns null when updating a missing experience or phrasing", () => {
    const library = createExperiencePatch("work", "字节跳动", "产品", ["要点"]);
    expect(updateExperienceVersion(library, "work", "missing", "missing", emptyWorkEntry())).toBeNull();
  });

  it("creates a phrasing copied from the base version without mutating the library", () => {
    const library = createExperiencePatch("work", "字节跳动", "产品实习生", ["完整要点"], { startDate: "2024-06", endDate: "2024-09" });
    const [experience] = listExperiences(library);
    const base = library.entrySections.work.entries[experience.id].versions[0];
    const before = JSON.parse(JSON.stringify(library));

    const patch = createPhrasingPatch(library, "work", experience.id, base.id, "数据视角");

    expect(library).toEqual(before);
    const versions = patch?.entrySections.work.entries[experience.id].versions;
    expect(versions).toHaveLength(2);
    expect(versions?.[0].id).toBe(base.id);
    const created = versions?.[1];
    expect(created?.id).not.toBe(base.id);
    expect(created?.name).toBe("数据视角");
    expect(created?.content).toEqual(base.content);
    expect(createPhrasingPatch(library, "work", experience.id, "missing", "x")).toBeNull();
  });

  it("renames a phrasing without touching other phrasings", () => {
    const library = createExperiencePatch("work", "字节跳动", "产品实习生", ["完整要点"]);
    const [experience] = listExperiences(library);
    const base = library.entrySections.work.entries[experience.id].versions[0];
    const withSecond = createPhrasingPatch(library, "work", experience.id, base.id, "数据视角")!;

    const patch = renamePhrasingPatch(withSecond, "work", experience.id, base.id, "产品视角");

    const versions = patch?.entrySections.work.entries[experience.id].versions;
    expect(versions?.map((version) => version.name)).toEqual(["产品视角", "数据视角"]);
    expect(versions?.[0].content).toEqual(base.content);
    expect(renamePhrasingPatch(withSecond, "work", experience.id, base.id, "  ")).toBeNull();
  });

  it("deletes an experience from the library immutably", () => {
    const workPatch = createExperiencePatch("work", "字节跳动", "产品", ["要点"]);
    const projectPatch = createExperiencePatch("project", "壁纸", "负责人", ["设计"]);
    const merged = mergeSharedLibraryPreferIncoming(workPatch, projectPatch);
    const [workExperience] = listExperiences(workPatch);
    const before = JSON.parse(JSON.stringify(merged));

    const next = deleteExperienceFromLibrary(merged, "work", workExperience.id);

    expect(merged).toEqual(before);
    expect(next.entrySections.work.entries[workExperience.id]).toBeUndefined();
    expect(Object.keys(next.entrySections.project.entries)).toHaveLength(1);
  });

  it("renames the experience identity across every phrasing", () => {
    const library = createExperiencePatch("work", "字节跳动", "产品实习生", ["完整要点"]);
    const [experience] = listExperiences(library);
    const base = library.entrySections.work.entries[experience.id].versions[0];
    const withSecond = createPhrasingPatch(library, "work", experience.id, base.id, "数据视角")!;

    const patch = renameExperiencePatch(withSecond, "work", experience.id, "  字节跳动（国际） ");

    const versions = patch?.entrySections.work.entries[experience.id].versions;
    expect(versions?.map((version) => version.content.company)).toEqual(["字节跳动（国际）", "字节跳动（国际）"]);
    expect(versions?.[0].content.bullets).toEqual(["完整要点"]);
    expect(renameExperiencePatch(withSecond, "work", experience.id, " ")).toBeNull();
  });

  it("counts only assemblies where the experience is enabled", () => {
    const enabled = emptyResumeAssemblyConfig();
    enabled.entrySections.work.order = ["entry-1"];
    enabled.entrySections.work.entries["entry-1"] = { enabled: true, activeVersionId: "v1" };
    const disabled = emptyResumeAssemblyConfig();
    disabled.entrySections.work.order = ["entry-1"];
    disabled.entrySections.work.entries["entry-1"] = { enabled: false, activeVersionId: "v1" };

    expect(countExperienceUsage([enabled, disabled, emptyResumeAssemblyConfig()], "work", "entry-1")).toBe(1);
    expect(countExperienceUsage([enabled], "project", "entry-1")).toBe(0);
  });
});
