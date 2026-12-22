import { describe, expect, it } from "vitest";
import { emptyResumeContent, emptyWorkEntry, type WorkEntry } from "@/lib/resume/content";
import {
  SECTION_IDS,
  addSectionSubVersion,
  composeFromSectionSubVersions,
  deleteSectionSubVersion,
  duplicateSectionSubVersion,
  getActiveSectionVersionId,
  getSectionVersions,
  initSectionSubVersionsStore,
  migrateLegacyVersionStore,
  parseSectionSubVersionsStore,
  renameSectionSubVersion,
  sanitizeSectionSubVersionsStore,
  setActiveSectionVersion,
} from "@/lib/resume/versions";

const content = {
  ...emptyResumeContent(),
  basic_info: { ...emptyResumeContent().basic_info, name: "小林" },
  summary: { text: "产品与数据复合背景" },
};

describe("section version store migration", () => {
  it("initializes one active default version per section and composes content", () => {
    const store = initSectionSubVersionsStore(content);

    expect(
      SECTION_IDS.every((id) => store.sections[id].versions.length === 1)
    ).toBe(true);
    expect(composeFromSectionSubVersions(store)).toEqual(content);
  });

  it("migrates a legacy whole-resume snapshot", () => {
    const legacy = {
      versions: [
        {
          id: "legacy-1",
          name: "数据产品版",
          content,
          createdAt: "2026-10-01T00:00:00.000Z",
        },
      ],
      compose: Object.fromEntries(
        SECTION_IDS.map((id) => [id, "legacy-1"])
      ),
    } as Parameters<typeof migrateLegacyVersionStore>[0];

    const store = migrateLegacyVersionStore(legacy);

    expect(composeFromSectionSubVersions(store)).toEqual(content);
    expect(store.sections.summary.versions[0].name).toBe("数据产品版");
  });

  it("migrates section-level work versions into stable entry versions", () => {
    const work = {
      company: "示例科技",
      title: "产品实习生",
      location: "北京",
      startDate: "2025-01",
      endDate: "2025-06",
      bullets: ["负责需求分析"],
    };
    const base = initSectionSubVersionsStore({
      ...content,
      work: { entries: [work] },
    });
    const v1 = {
      schemaVersion: 1,
      sectionOrder: base.sectionOrder,
      sectionTitles: {},
      sections: {
        ...base.sections,
        work: {
          activeVersionId: "product",
          versions: [
            { id: "product", name: "产品侧", createdAt: "2026-01-01", createdBy: "user", content: { entries: [work] } },
            { id: "data", name: "数据侧", createdAt: "2026-01-02", createdBy: "user", content: { entries: [{ ...work, bullets: ["搭建用户漏斗"] }] } },
          ],
        },
      },
    };
    const first = parseSectionSubVersionsStore(v1);
    const second = parseSectionSubVersionsStore(v1);
    expect(first?.schemaVersion).toBe(2);
    expect(first?.entrySections.work.order).toEqual(second?.entrySections.work.order);
    const entryId = first?.entrySections.work.order[0] ?? "";
    expect(first?.entrySections.work.entries[entryId].versions.map((item) => item.name)).toEqual(["产品侧", "数据侧"]);
    expect(composeFromSectionSubVersions(first!).work.entries[0].bullets).toEqual(["负责需求分析"]);
  });

  it("repairs incomplete duplicate order and drops deprecated density", () => {
    const base = initSectionSubVersionsStore(content);
    const store = sanitizeSectionSubVersionsStore({
      ...base,
      sectionOrder: ["work", "work", "summary", "invalid"],
      density: "compact",
    } as unknown as typeof base);

    expect(store.sectionOrder).toEqual([
      "basic_info",
      "summary",
      "education",
      "work",
      "project",
      "skills",
    ]);
    expect(store).not.toHaveProperty("density");
    expect(
      parseSectionSubVersionsStore({ ...base, density: "loose" })
    ).not.toHaveProperty("density");
  });

  it("drops legacy custom date display format metadata", () => {
    const base = initSectionSubVersionsStore(content);
    const store = sanitizeSectionSubVersionsStore({
      ...base,
      dateDisplayFormat: "YYYY年MM月",
    } as typeof base);

    expect(store).not.toHaveProperty("dateDisplayFormat");
  });
});

describe("section version operations", () => {
  it("creates, duplicates, switches, renames, and deletes within one section", () => {
    const initial = initSectionSubVersionsStore(content);
    const added = addSectionSubVersion(initial, "summary", "AI 产品版");
    const addedId = getActiveSectionVersionId(added, "summary");
    const duplicated = duplicateSectionSubVersion(added, "summary", addedId);
    const duplicateId = getActiveSectionVersionId(duplicated, "summary");
    const renamed = renameSectionSubVersion(
      duplicated,
      "summary",
      duplicateId,
      "数据产品版"
    );
    const switched = setActiveSectionVersion(renamed, "summary", addedId);
    const deleted = deleteSectionSubVersion(
      switched,
      "summary",
      duplicateId
    );

    expect(
      getSectionVersions(deleted, "summary").map((version) => version.name)
    ).toContain("AI 产品版");
    expect(
      getSectionVersions(deleted, "summary").map((version) => version.name)
    ).not.toContain("数据产品版");
    expect(getActiveSectionVersionId(deleted, "summary")).toBe(addedId);
    expect(deleted.sections.work).toEqual(initial.sections.work);
  });

  it("keeps the last version in a section", () => {
    const initial = initSectionSubVersionsStore(content);
    const onlyId = getActiveSectionVersionId(initial, "work");

    expect(deleteSectionSubVersion(initial, "work", onlyId)).toBe(initial);
  });

  it("refuses to delete the active section version until switched", () => {
    const initial = initSectionSubVersionsStore(content);
    const added = addSectionSubVersion(initial, "summary", "副本");
    const activeId = getActiveSectionVersionId(added, "summary");
    expect(deleteSectionSubVersion(added, "summary", activeId)).toBe(added);
  });

  it("round-trips work entry summary through compose", () => {
    const content = emptyResumeContent();
    content.work.entries = [
      {
        company: "示例",
        title: "产品",
        location: "",
        startDate: "2025-01",
        endDate: "2025-06",
        summary: "负责增长方向体验",
        bullets: ["完成改版"],
      },
    ];
    const store = initSectionSubVersionsStore(content);
    const composed = composeFromSectionSubVersions(store);
    expect(composed.work.entries[0].summary).toBe("负责增长方向体验");
    expect(composed.work.entries[0].bullets).toEqual(["完成改版"]);
  });
});

describe("entry facts merge migration", () => {
  it("merges legacy entry facts into every version content losslessly", () => {
    const legacyEntry = {
      id: "e1",
      enabled: true,
      facts: { company: "字节跳动", location: "北京", startDate: "2025-06", endDate: "2025-09" },
      activeVersionId: "v1",
      versions: [
        { id: "v1", name: "默认", createdAt: "2025-01-01T00:00:00.000Z", createdBy: "user", content: { title: "产品实习", summary: "", bullets: ["做了增长"] } },
        { id: "v2", name: "运营向", createdAt: "2025-01-02T00:00:00.000Z", createdBy: "user", content: { title: "运营实习", summary: "", bullets: ["做了活动"] } },
      ],
    };
    const store = initSectionSubVersionsStore(emptyResumeContent());
    (store.entrySections.work.entries as Record<string, unknown>).e1 = legacyEntry;
    store.entrySections.work.order = ["e1"];

    const sanitized = sanitizeSectionSubVersionsStore(store);
    const entry = sanitized.entrySections.work.entries.e1 as unknown as { versions: { id: string; content: WorkEntry }[]; facts?: unknown };
    expect(entry.facts).toBeUndefined();
    const v1 = entry.versions.find((v) => v.id === "v1")!.content;
    expect(v1.company).toBe("字节跳动");
    expect(v1.location).toBe("北京");
    expect(v1.startDate).toBe("2025-06");
    expect(v1.title).toBe("产品实习");
    expect(v1.bullets).toEqual(["做了增长"]);
    const v2 = entry.versions.find((v) => v.id === "v2")!.content;
    expect(v2.company).toBe("字节跳动");
    expect(v2.title).toBe("运营实习");
  });

  it("does not promote first bullet to summary during migration", () => {
    const legacyEntry = {
      id: "e1",
      enabled: true,
      facts: { company: "字节", location: "", startDate: "", endDate: "" },
      activeVersionId: "v1",
      versions: [
        { id: "v1", name: "默认", createdAt: "t", createdBy: "user", content: { title: "实习", summary: "", bullets: ["负责增长方向体验", "完成改版"] } },
      ],
    };
    const store = initSectionSubVersionsStore(emptyResumeContent());
    (store.entrySections.work.entries as Record<string, unknown>).e1 = legacyEntry;
    store.entrySections.work.order = ["e1"];
    const sanitized = sanitizeSectionSubVersionsStore(store);
    const content = (sanitized.entrySections.work.entries.e1.versions[0] as unknown as { content: WorkEntry }).content;
    expect(content.summary ?? "").toBe("");
    expect(content.bullets).toEqual(["负责增长方向体验", "完成改版"]);
  });

  it("is idempotent for already-migrated entries", () => {
    const content = emptyResumeContent();
    content.work.entries.push({ ...emptyWorkEntry(), company: "腾讯", bullets: ["a"] });
    const once = sanitizeSectionSubVersionsStore(initSectionSubVersionsStore(content));
    const twice = sanitizeSectionSubVersionsStore(once);
    expect(composeFromSectionSubVersions(twice)).toEqual(composeFromSectionSubVersions(once));
  });

  it("compose uses version content directly including facts fields", () => {
    const content = emptyResumeContent();
    content.work.entries.push({ ...emptyWorkEntry(), company: "腾讯", title: "运营", location: "深圳", bullets: ["a"] });
    const store = initSectionSubVersionsStore(content);
    const composed = composeFromSectionSubVersions(store);
    expect(composed.work.entries[0].company).toBe("腾讯");
    expect(composed.work.entries[0].title).toBe("运营");
    expect(composed.work.entries[0].location).toBe("深圳");
  });
});
