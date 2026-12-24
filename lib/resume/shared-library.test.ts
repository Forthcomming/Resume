import { describe, expect, it } from "vitest";
import { emptyProjectEntry, emptyResumeContent, emptyWorkEntry } from "@/lib/resume/content";
import {
  composeContentFromLibraryAndAssembly,
  emptyResumeAssemblyConfig,
  emptySharedSectionLibrary,
  isResumeAssemblyConfig,
  mergeSharedLibraries,
  mergeSharedLibraryPreferIncoming,
  migrateLegacyStoresToLibraryAndAssemblies,
  parseSharedSectionLibrary,
  projectStoreFromLibraryAndAssembly,
  removeEntryVersionFromLibrary,
  removeSectionVersionFromLibrary,
  splitStoreToLibraryAndAssembly,
} from "@/lib/resume/shared-library";
import {
  SECTION_IDS,
  addEntryVersion,
  addSectionSubVersion,
  composeFromSectionSubVersions,
  initSectionSubVersionsStore,
  type SectionSubVersionsStore,
} from "@/lib/resume/versions";

describe("emptySharedSectionLibrary", () => {
  it("has schemaVersion 1 and empty version lists for every section", () => {
    const lib = emptySharedSectionLibrary();
    expect(lib.schemaVersion).toBe(1);
    for (const id of SECTION_IDS) {
      expect(lib.sections[id].versions).toEqual([]);
    }
    expect(lib.entrySections.work.entries).toEqual({});
    expect(lib.entrySections.project.entries).toEqual({});
  });
});

describe("parseSharedSectionLibrary / isResumeAssemblyConfig", () => {
  it("parseSharedSectionLibrary returns empty on null/garbage", () => {
    expect(parseSharedSectionLibrary(null).sections.summary.versions).toEqual(
      []
    );
    expect(parseSharedSectionLibrary("nope").sections.summary.versions).toEqual(
      []
    );
    expect(
      parseSharedSectionLibrary({ schemaVersion: 99 }).sections.summary.versions
    ).toEqual([]);
  });

  it("preserves legacy project grouping metadata when merging libraries", () => {
    const base = emptySharedSectionLibrary();
    base.projectExperienceIds = { project: "work-a" };
    const incoming = emptySharedSectionLibrary();
    incoming.projectExperienceIds = { project: "work-b" };

    expect(mergeSharedLibraries(base, incoming).projectExperienceIds?.project).toBe("work-a");
    expect(mergeSharedLibraryPreferIncoming(base, incoming).projectExperienceIds?.project).toBe("work-b");
  });

  it("isResumeAssemblyConfig accepts assembly schema and rejects schemaVersion 2 store", () => {
    expect(isResumeAssemblyConfig(emptyResumeAssemblyConfig())).toBe(true);
    expect(
      isResumeAssemblyConfig(initSectionSubVersionsStore(emptyResumeContent()))
    ).toBe(false);
  });
});

describe("emptyResumeAssemblyConfig", () => {
  it("starts blank: no entry order, empty active ids allowed as empty string", () => {
    const a = emptyResumeAssemblyConfig();
    expect(a.schemaVersion).toBe(1);
    expect(a.sectionOrder).toEqual([...SECTION_IDS]);
    expect(a.entrySections.work.order).toEqual([]);
    expect(a.entrySections.project.order).toEqual([]);
    for (const id of SECTION_IDS) {
      expect(a.sections[id].activeVersionId).toBe("");
    }
  });
});

describe("splitStoreToLibraryAndAssembly / projectStoreFromLibraryAndAssembly", () => {
  it("round-trips a store through split + project", () => {
    const content = emptyResumeContent();
    content.basic_info.name = "测试";
    content.summary.text = "简介";
    const store = initSectionSubVersionsStore(content);
    const { library, assembly } = splitStoreToLibraryAndAssembly(store);
    const projected = projectStoreFromLibraryAndAssembly(library, assembly);
    expect(projected.sections.summary.versions[0].content).toEqual(
      store.sections.summary.versions[0].content
    );
    expect(projected.sections.summary.activeVersionId).toBe(
      store.sections.summary.activeVersionId
    );
    expect(projected.sectionOrder).toEqual(store.sectionOrder);
  });

  it("splits work entry with two variants: library keeps both, assembly only active+enabled", () => {
    const content = emptyResumeContent();
    content.work.entries = [
      {
        ...emptyWorkEntry(),
        company: "网易",
        title: "交互设计实习",
        location: "广州",
        startDate: "2024-01",
        endDate: "2024-06",
        summary: "默认摘要",
        bullets: ["默认要点"],
      },
    ];
    let store = initSectionSubVersionsStore(content);
    const entryId = store.entrySections.work.order[0];
    expect(entryId).toBeTruthy();
    store = addEntryVersion(store, "work", entryId, "校招版", {
      content: {
        ...emptyWorkEntry(),
        company: "网易",
        location: "广州",
        startDate: "2024-01",
        endDate: "2024-06",
        title: "UX 实习",
        summary: "校招摘要",
        bullets: ["校招要点"],
      },
    });
    const entry = store.entrySections.work.entries[entryId];
    expect(entry.versions).toHaveLength(2);

    const { library, assembly } = splitStoreToLibraryAndAssembly(store);

    const libEntry = library.entrySections.work.entries[entryId];
    expect(libEntry.versions).toHaveLength(2);
    expect(libEntry.versions.map((v) => v.id)).toEqual(
      entry.versions.map((v) => v.id)
    );
    expect((libEntry as { facts?: unknown }).facts).toBeUndefined();
    // Full-copy phrasings: every library version carries the complete entry.
    expect(libEntry.versions[0].content).toMatchObject({
      company: "网易",
      location: "广州",
      title: "交互设计实习",
    });

    const asmEntry = assembly.entrySections.work.entries[entryId];
    expect(Object.keys(asmEntry).sort()).toEqual(
      ["activeVersionId", "enabled"].sort()
    );
    expect(asmEntry.activeVersionId).toBe(entry.activeVersionId);
    expect(asmEntry.enabled).toBe(entry.enabled);
    expect(assembly.entrySections.work.order).toEqual([entryId]);
  });

  it("omits library entries not listed in assembly.order from projected order", () => {
    const content = emptyResumeContent();
    content.work.entries = [
      {
        ...emptyWorkEntry(),
        company: "公司A",
        title: "职位A",
        startDate: "2023-01",
        endDate: "2023-06",
      },
      {
        ...emptyWorkEntry(),
        company: "公司B",
        title: "职位B",
        startDate: "2024-01",
        endDate: "2024-06",
      },
    ];
    const store = initSectionSubVersionsStore(content);
    const [selectedId, unselectedId] = store.entrySections.work.order;
    expect(selectedId).toBeTruthy();
    expect(unselectedId).toBeTruthy();

    const { library, assembly } = splitStoreToLibraryAndAssembly(store);
    expect(library.entrySections.work.entries[unselectedId]).toBeTruthy();

    assembly.entrySections.work.order = [selectedId];
    delete assembly.entrySections.work.entries[unselectedId];

    const projected = projectStoreFromLibraryAndAssembly(library, assembly);
    expect(projected.entrySections.work.order).toEqual([selectedId]);
    expect(projected.entrySections.work.entries[selectedId]).toBeTruthy();
    expect(projected.entrySections.work.entries[unselectedId]).toBeUndefined();
  });

  it("empty assembly keeps flat sections blank even when library has versions", () => {
    const content = emptyResumeContent();
    content.summary.text = "库里已有简介";
    content.work.entries = [
      {
        ...emptyWorkEntry(),
        company: "网易",
        title: "交互设计实习",
        startDate: "2024-01",
        endDate: "2024-06",
      },
    ];
    const seeded = initSectionSubVersionsStore(content);
    const { library } = splitStoreToLibraryAndAssembly(seeded);
    expect(library.sections.summary.versions.length).toBeGreaterThan(0);
    expect(Object.keys(library.entrySections.work.entries).length).toBeGreaterThan(
      0
    );

    const assembly = emptyResumeAssemblyConfig();
    const projected = projectStoreFromLibraryAndAssembly(library, assembly);

    for (const id of SECTION_IDS) {
      expect(projected.sections[id].versions).toEqual([]);
      expect(projected.sections[id].activeVersionId).toBe("");
    }
    expect(projected.entrySections.work.order).toEqual([]);
    expect(projected.entrySections.project.order).toEqual([]);
    expect(composeContentFromLibraryAndAssembly(library, assembly)).toEqual(
      emptyResumeContent()
    );
  });

  it("non-empty active still projects library versions and selected active", () => {
    const content = emptyResumeContent();
    content.summary.text = "选中简介";
    const store = initSectionSubVersionsStore(content);
    const { library, assembly } = splitStoreToLibraryAndAssembly(store);
    const summaryId = assembly.sections.summary.activeVersionId;
    expect(summaryId).toBeTruthy();

    const projected = projectStoreFromLibraryAndAssembly(library, assembly);
    expect(projected.sections.summary.versions).toHaveLength(
      library.sections.summary.versions.length
    );
    expect(projected.sections.summary.activeVersionId).toBe(summaryId);
    expect(
      projected.sections.summary.versions.map((v) => v.id)
    ).toEqual(library.sections.summary.versions.map((v) => v.id));
  });
});

describe("composeContentFromLibraryAndAssembly", () => {
  it("compose matches composeFromSectionSubVersions on projected store", () => {
    const content = emptyResumeContent();
    content.summary.text = "简介";
    content.work.entries = [
      {
        ...emptyWorkEntry(),
        company: "网易",
        title: "交互设计实习",
        location: "广州",
        startDate: "2024-01",
        endDate: "2024-06",
        summary: "默认摘要",
        bullets: ["默认要点"],
      },
    ];
    const store = initSectionSubVersionsStore(content);
    const { library, assembly } = splitStoreToLibraryAndAssembly(store);
    const fromCompose = composeContentFromLibraryAndAssembly(library, assembly);
    const fromLegacy = composeFromSectionSubVersions(
      projectStoreFromLibraryAndAssembly(library, assembly)
    );
    expect(fromCompose).toEqual(fromLegacy);
  });
});

describe("migrateLegacyStoresToLibraryAndAssemblies", () => {
  it("migrate merges versions by id and keeps per-resume active pointers", () => {
    const contentA = emptyResumeContent();
    contentA.summary.text = "A 简介";
    let storeA = initSectionSubVersionsStore(contentA);
    const sharedId = storeA.sections.summary.versions[0].id;

    const contentB = emptyResumeContent();
    contentB.summary.text = "B 独有";
    let storeB = initSectionSubVersionsStore(contentB);
    const bOwnId = storeB.sections.summary.versions[0].id;

    // Shared version id: storeA has later createdAt (wins); storeB also has its own version.
    storeA = {
      ...storeA,
      sections: {
        ...storeA.sections,
        summary: {
          activeVersionId: sharedId,
          versions: [
            {
              ...storeA.sections.summary.versions[0],
              id: sharedId,
              createdAt: "2024-06-01T00:00:00.000Z",
              content: { text: "共享较新" },
            },
          ],
        },
      },
    };

    storeB = {
      ...storeB,
      sections: {
        ...storeB.sections,
        summary: {
          activeVersionId: bOwnId,
          versions: [
            {
              id: sharedId,
              name: "默认",
              createdAt: "2024-01-01T00:00:00.000Z",
              createdBy: "user",
              content: { text: "共享较旧应丢弃" },
            },
            storeB.sections.summary.versions[0],
          ],
        },
      },
    } as SectionSubVersionsStore;

    const { library, assemblies } = migrateLegacyStoresToLibraryAndAssemblies([
      { resumeId: "a", store: storeA },
      { resumeId: "b", store: storeB },
    ]);

    expect(library.sections.summary.versions).toHaveLength(2);
    const shared = library.sections.summary.versions.find((v) => v.id === sharedId);
    expect(shared?.content).toEqual({ text: "共享较新" });
    expect(library.sections.summary.versions.map((v) => v.id).sort()).toEqual(
      [sharedId, bOwnId].sort()
    );

    expect(assemblies.a.sections.summary.activeVersionId).toBe(
      storeA.sections.summary.activeVersionId
    );
    expect(assemblies.b.sections.summary.activeVersionId).toBe(
      storeB.sections.summary.activeVersionId
    );
  });

  it("identifies work experiences by company and start month while preserving differing content", () => {
    const contentA = emptyResumeContent();
    contentA.work.entries = [{
      ...emptyWorkEntry(),
      company: "字节跳动",
      title: "产品经理",
      startDate: "2024-06",
      endDate: "2024-09",
      bullets: ["负责增长策略"],
    }];
    const contentB = emptyResumeContent();
    contentB.work.entries = [{
      ...emptyWorkEntry(),
      company: "字节跳动",
      title: "产品实习生",
      startDate: "2024-06",
      endDate: "present",
      bullets: ["验证留存结果"],
    }];
    const contentC = emptyResumeContent();
    contentC.work.entries = [{
      ...emptyWorkEntry(),
      company: "字节跳动",
      title: "产品运营",
      startDate: "2024-07",
      endDate: "2024-12",
      bullets: ["负责活水后的新项目"],
    }];
    const storeA = initSectionSubVersionsStore(contentA);
    const storeB = initSectionSubVersionsStore(contentB);
    const storeC = initSectionSubVersionsStore(contentC);
    const entryId = storeA.entrySections.work.order[0];
    const secondEntryId = storeC.entrySections.work.order[0];

    expect(storeB.entrySections.work.order[0]).toBe(entryId);
    expect(secondEntryId).not.toBe(entryId);

    const { library, assemblies } = migrateLegacyStoresToLibraryAndAssemblies([
      { resumeId: "a", store: storeA },
      { resumeId: "b", store: storeB },
      { resumeId: "c", store: storeC },
    ]);
    const entry = library.entrySections.work.entries[entryId];
    const activeA = assemblies.a.entrySections.work.entries[entryId].activeVersionId;
    const activeB = assemblies.b.entrySections.work.entries[entryId].activeVersionId;

    expect(Object.keys(library.entrySections.work.entries).sort()).toEqual([entryId, secondEntryId].sort());
    expect(entry.versions).toHaveLength(2);
    expect(activeA).not.toBe(activeB);
    expect(composeFromSectionSubVersions(projectStoreFromLibraryAndAssembly(library, assemblies.a)).work.entries[0].bullets).toEqual(["负责增长策略"]);
    expect(composeFromSectionSubVersions(projectStoreFromLibraryAndAssembly(library, assemblies.b)).work.entries[0].bullets).toEqual(["验证留存结果"]);
  });

  it("normalizes equivalent start month formats when identifying work experiences", () => {
    const contentA = emptyResumeContent();
    contentA.work.entries = [{ ...emptyWorkEntry(), company: "字节跳动", startDate: "2024.6" }];
    const contentB = emptyResumeContent();
    contentB.work.entries = [{ ...emptyWorkEntry(), company: "字节跳动", startDate: "2024年06月" }];

    expect(initSectionSubVersionsStore(contentA).entrySections.work.order[0]).toBe(
      initSectionSubVersionsStore(contentB).entrySections.work.order[0]
    );
  });

  it("does not merge different work experiences when company or start month is missing", () => {
    const contentA = emptyResumeContent();
    contentA.work.entries = [{ ...emptyWorkEntry(), company: "字节跳动", bullets: ["第一段"] }];
    const contentB = emptyResumeContent();
    contentB.work.entries = [{ ...emptyWorkEntry(), company: "字节跳动", bullets: ["第二段"] }];
    const blankCompanyA = emptyResumeContent();
    blankCompanyA.work.entries = [{ ...emptyWorkEntry(), startDate: "2024-06", bullets: ["第一段"] }];
    const blankCompanyB = emptyResumeContent();
    blankCompanyB.work.entries = [{ ...emptyWorkEntry(), startDate: "2024-06", bullets: ["第二段"] }];

    expect(initSectionSubVersionsStore(contentA).entrySections.work.order[0]).not.toBe(
      initSectionSubVersionsStore(contentB).entrySections.work.order[0]
    );
    expect(initSectionSubVersionsStore(blankCompanyA).entrySections.work.order[0]).not.toBe(
      initSectionSubVersionsStore(blankCompanyB).entrySections.work.order[0]
    );
  });

  it("deduplicates exactly identical work experiences even when start month is unknown", () => {
    const makeContent = () => {
      const content = emptyResumeContent();
      content.work.entries = [{ ...emptyWorkEntry(), company: "字节跳动", title: "产品实习生", bullets: ["同一条素材"] }];
      return content;
    };

    const { library } = migrateLegacyStoresToLibraryAndAssemblies([
      { resumeId: "a", store: initSectionSubVersionsStore(makeContent()) },
      { resumeId: "b", store: initSectionSubVersionsStore(makeContent()) },
    ]);
    const [entry] = Object.values(library.entrySections.work.entries);

    expect(Object.keys(library.entrySections.work.entries)).toHaveLength(1);
    expect(entry.versions).toHaveLength(1);
  });

  it("keeps same-company same-start entries separate inside one resume by ordinal", () => {
    const content = emptyResumeContent();
    content.work.entries = [
      { ...emptyWorkEntry(), company: "字节跳动", title: "运营", startDate: "2024-06", bullets: ["第一段"] },
      { ...emptyWorkEntry(), company: "字节跳动", title: "产品", startDate: "2024-06", bullets: ["第二段"] },
    ];

    const store = initSectionSubVersionsStore(content);

    expect(new Set(store.entrySections.work.order).size).toBe(2);
    expect(composeFromSectionSubVersions(store).work.entries).toHaveLength(2);
  });

  it("leaves project identity tied to the existing full date range rule", () => {
    const contentA = emptyResumeContent();
    contentA.project.entries = [{ ...emptyProjectEntry(), name: "简历助手", startDate: "2024-06", endDate: "2024-09" }];
    const contentB = emptyResumeContent();
    contentB.project.entries = [{ ...emptyProjectEntry(), name: "简历助手", startDate: "2024-06", endDate: "present" }];

    expect(initSectionSubVersionsStore(contentA).entrySections.project.order[0]).not.toBe(
      initSectionSubVersionsStore(contentB).entrySections.project.order[0]
    );
  });

  it("preserves conflicting legacy entry versions that reuse the same version id", () => {
    const contentA = emptyResumeContent();
    contentA.work.entries = [{
      ...emptyWorkEntry(),
      company: "字节跳动",
      startDate: "2024-06",
      endDate: "2024-09",
      bullets: ["负责增长策略"],
    }];
    const contentB = emptyResumeContent();
    contentB.work.entries = [{
      ...emptyWorkEntry(),
      company: "字节跳动",
      startDate: "2024-06",
      endDate: "present",
      bullets: ["验证留存结果"],
    }];
    const storeA = initSectionSubVersionsStore(contentA);
    const storeB = JSON.parse(JSON.stringify(initSectionSubVersionsStore(contentB))) as SectionSubVersionsStore;
    const entryId = storeA.entrySections.work.order[0];
    const reusedVersionId = storeA.entrySections.work.entries[entryId].versions[0].id;
    storeB.entrySections.work.entries[entryId].versions[0].id = reusedVersionId;
    storeB.entrySections.work.entries[entryId].activeVersionId = reusedVersionId;

    const { library, assemblies } = migrateLegacyStoresToLibraryAndAssemblies([
      { resumeId: "a", store: storeA },
      { resumeId: "b", store: storeB },
    ]);
    const entry = library.entrySections.work.entries[entryId];
    const activeA = assemblies.a.entrySections.work.entries[entryId].activeVersionId;
    const activeB = assemblies.b.entrySections.work.entries[entryId].activeVersionId;

    expect(entry.versions).toHaveLength(2);
    expect(activeA).toBe(reusedVersionId);
    expect(activeB).not.toBe(reusedVersionId);
    expect(entry.versions.map((version) => version.content.bullets[0])).toEqual(expect.arrayContaining(["验证留存结果", "负责增长策略"]));
  });

  it("renames duplicate default version names when variants merge into one experience", () => {
    const contentA = emptyResumeContent();
    contentA.work.entries = [{
      ...emptyWorkEntry(),
      company: "字节跳动",
      startDate: "2024-06",
      endDate: "2024-09",
      bullets: ["负责增长策略"],
    }];
    const contentB = emptyResumeContent();
    contentB.work.entries = [{
      ...emptyWorkEntry(),
      company: "字节跳动",
      startDate: "2024-06",
      endDate: "present",
      bullets: ["验证留存结果"],
    }];

    const { library } = migrateLegacyStoresToLibraryAndAssemblies([
      { resumeId: "a", store: initSectionSubVersionsStore(contentA) },
      { resumeId: "b", store: initSectionSubVersionsStore(contentB) },
    ]);
    const [entry] = Object.values(library.entrySections.work.entries);

    expect(entry.versions.map(({ name }) => name)).toEqual(["默认", "默认 2"]);
  });

  it("keeps first-seen version when createdAt is equal", () => {
    const contentA = emptyResumeContent();
    contentA.summary.text = "先到";
    let storeA = initSectionSubVersionsStore(contentA);
    const sharedId = storeA.sections.summary.versions[0].id;
    const sameCreatedAt = "2024-03-01T00:00:00.000Z";

    storeA = {
      ...storeA,
      sections: {
        ...storeA.sections,
        summary: {
          activeVersionId: sharedId,
          versions: [
            {
              ...storeA.sections.summary.versions[0],
              createdAt: sameCreatedAt,
              content: { text: "先到保留" },
            },
          ],
        },
      },
    };

    const storeB: SectionSubVersionsStore = {
      ...storeA,
      sections: {
        ...storeA.sections,
        summary: {
          activeVersionId: sharedId,
          versions: [
            {
              ...storeA.sections.summary.versions[0],
              createdAt: sameCreatedAt,
              content: { text: "后到丢弃" },
            },
          ],
        },
      },
    };

    const { library } = migrateLegacyStoresToLibraryAndAssemblies([
      { resumeId: "a", store: storeA },
      { resumeId: "b", store: storeB },
    ]);

    expect(library.sections.summary.versions).toHaveLength(1);
    expect(library.sections.summary.versions[0].content).toEqual({
      text: "先到保留",
    });
  });
});

describe("removeSectionVersionFromLibrary / removeEntryVersionFromLibrary", () => {
  it("throws when any assembly still enables the version", () => {
    const content = emptyResumeContent();
    content.summary.text = "简介";
    const store = initSectionSubVersionsStore(content);
    const { library, assembly } = splitStoreToLibraryAndAssembly(store);
    const versionId = assembly.sections.summary.activeVersionId;
    expect(versionId).toBeTruthy();

    expect(() =>
      removeSectionVersionFromLibrary(library, "summary", versionId, [assembly])
    ).toThrow(/仍被简历使用/);
  });

  it("removes a non-active section version", () => {
    const content = emptyResumeContent();
    content.summary.text = "A";
    let store = initSectionSubVersionsStore(content);
    store = addSectionSubVersion(store, "summary", "副本", {
      content: { text: "B" },
      activate: false,
    });
    const { library, assembly } = splitStoreToLibraryAndAssembly(store);
    const activeId = assembly.sections.summary.activeVersionId;
    const otherId = library.sections.summary.versions.find(
      (v) => v.id !== activeId
    )!.id;

    const next = removeSectionVersionFromLibrary(
      library,
      "summary",
      otherId,
      [assembly]
    );
    expect(next.sections.summary.versions.map((v) => v.id)).toEqual([
      activeId,
    ]);
  });

  it("throws when an entry version is still active in an assembly", () => {
    const content = emptyResumeContent();
    content.work.entries = [
      {
        company: "示例",
        title: "产品",
        location: "",
        startDate: "2025-01",
        endDate: "2025-06",
        bullets: ["完成需求"],
      },
    ];
    const store = initSectionSubVersionsStore(content);
    const { library, assembly } = splitStoreToLibraryAndAssembly(store);
    const entryId = assembly.entrySections.work.order[0];
    const versionId =
      assembly.entrySections.work.entries[entryId].activeVersionId;

    expect(() =>
      removeEntryVersionFromLibrary(library, "work", entryId, versionId, [
        assembly,
      ])
    ).toThrow(/仍被简历使用/);
  });
});

describe("mergeSharedLibraryPreferIncoming", () => {
  it("lets incoming overwrite the same version id regardless of createdAt", () => {
    const base = emptySharedSectionLibrary();
    base.sections.summary.versions = [
      {
        id: "s1",
        name: "默认",
        content: { text: "旧" },
        createdAt: "2026-01-02T00:00:00.000Z",
        createdBy: "user",
      },
    ];
    const incoming = emptySharedSectionLibrary();
    incoming.sections.summary.versions = [
      {
        id: "s1",
        name: "默认",
        content: { text: "新" },
        createdAt: "2026-01-01T00:00:00.000Z",
        createdBy: "user",
      },
      {
        id: "s2",
        name: "副本",
        content: { text: "另" },
        createdAt: "2026-01-03T00:00:00.000Z",
        createdBy: "user",
      },
    ];

    const merged = mergeSharedLibraryPreferIncoming(base, incoming);
    expect(merged.sections.summary.versions).toHaveLength(2);
    expect(merged.sections.summary.versions[0].content).toEqual({ text: "新" });
    expect(merged.sections.summary.versions[1].id).toBe("s2");
  });
});

describe("legacy facts/variant library format", () => {
  it("parse merges entry-level facts into every version content, losslessly", () => {
    const legacyLibrary = {
      schemaVersion: 1,
      sections: Object.fromEntries(SECTION_IDS.map((id) => [id, { versions: [] }])),
      entrySections: {
        work: {
          entries: {
            e1: {
              facts: { company: "字节跳动", location: "北京", startDate: "2024-01", endDate: "2024-06" },
              versions: [
                {
                  id: "v1",
                  name: "默认",
                  createdAt: "2024-01-01T00:00:00.000Z",
                  createdBy: "user",
                  content: { title: "产品实习", summary: "", bullets: ["做需求"] },
                },
              ],
            },
          },
        },
        project: { entries: {} },
      },
    };
    const parsed = parseSharedSectionLibrary(legacyLibrary);
    const entry = parsed.entrySections.work.entries.e1;
    expect((entry as { facts?: unknown }).facts).toBeUndefined();
    expect(entry.versions[0].content).toEqual({
      company: "字节跳动",
      location: "北京",
      startDate: "2024-01",
      endDate: "2024-06",
      title: "产品实习",
      summary: "",
      bullets: ["做需求"],
    });

    // Idempotent: parsing the already-migrated shape changes nothing.
    const reparsed = parseSharedSectionLibrary(JSON.parse(JSON.stringify(parsed)));
    expect(reparsed.entrySections.work.entries.e1.versions[0].content).toEqual(
      entry.versions[0].content
    );
  });
});
