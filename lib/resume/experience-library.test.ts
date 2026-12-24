import { describe, expect, it } from "vitest";
import { addExperienceNotes, attachLibraryExperience, createExperiencePatch, defaultExperienceVersion, listExperiences, updateExperienceVersion } from "./experience-library";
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
});
