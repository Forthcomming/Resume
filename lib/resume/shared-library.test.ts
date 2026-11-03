import { describe, expect, it } from "vitest";
import {
  emptyResumeAssemblyConfig,
  emptySharedSectionLibrary,
} from "@/lib/resume/shared-library";
import { SECTION_IDS } from "@/lib/resume/versions";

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
