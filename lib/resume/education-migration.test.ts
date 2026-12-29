import { describe, expect, it } from "vitest";
import { emptyEducationEntry } from "./content";
import {
  composeContentFromLibraryAndAssembly,
  emptyResumeAssemblyConfig,
  emptySharedSectionLibrary,
  parseSharedSectionLibrary,
} from "./shared-library";
import { createSubVersion } from "./versions";

describe("education legacy migration", () => {
  it("migrates bucket education versions into library education entries", () => {
    const legacy = emptySharedSectionLibrary();
    const version = createSubVersion("默认", {
      entries: [
        { ...emptyEducationEntry(), school: "中央财经大学", major: "经济学", notes: ["GPA 3.8"] },
        { ...emptyEducationEntry(), school: "", major: "" },
      ],
    }, "user");
    legacy.sections.education.versions.push(version);

    const parsed = parseSharedSectionLibrary(JSON.parse(JSON.stringify(legacy)));
    const ids = Object.keys(parsed.entrySections.education.entries);
    expect(ids).toHaveLength(1);
    const entry = parsed.entrySections.education.entries[ids[0]];
    expect(entry.versions).toHaveLength(1);
    expect(entry.versions[0].content.school).toBe("中央财经大学");
    expect(entry.versions[0].content.notes).toEqual(["GPA 3.8"]);
  });

  it("does not overwrite existing education entries on re-parse", () => {
    const library = emptySharedSectionLibrary();
    library.entrySections.education.entries["edu-x"] = {
      versions: [{
        id: "edu-x-v1", name: "默认", createdAt: "2025-01-01T00:00:00.000Z", createdBy: "user",
        content: { ...emptyEducationEntry(), school: "已存在学校" },
      }],
    };
    const legacyVersion = createSubVersion("默认", {
      entries: [{ ...emptyEducationEntry(), school: "旧板块学校" }],
    }, "user");
    library.sections.education.versions.push(legacyVersion);

    const parsed = parseSharedSectionLibrary(JSON.parse(JSON.stringify(library)));
    const ids = Object.keys(parsed.entrySections.education.entries);
    expect(ids).toEqual(["edu-x"]);
    expect(parsed.entrySections.education.entries["edu-x"].versions[0].content.school).toBe("已存在学校");
  });

  it("auto-includes library education entries in blank assemblies", () => {
    const library = emptySharedSectionLibrary();
    library.entrySections.education.entries["edu-1"] = {
      versions: [{
        id: "edu-1-v1", name: "默认", createdAt: "2025-01-01T00:00:00.000Z", createdBy: "user",
        content: { ...emptyEducationEntry(), school: "示例大学" },
      }],
    };
    const assembly = emptyResumeAssemblyConfig();
    const content = composeContentFromLibraryAndAssembly(library, assembly);
    expect(content.education.entries).toHaveLength(1);
    expect(content.education.entries[0].school).toBe("示例大学");
  });

  it("respects explicit assembly pointers over auto-inclusion", () => {
    const library = emptySharedSectionLibrary();
    for (const id of ["edu-1", "edu-2"]) {
      library.entrySections.education.entries[id] = {
        versions: [{
          id: `${id}-v1`, name: "默认", createdAt: "2025-01-01T00:00:00.000Z", createdBy: "user",
          content: { ...emptyEducationEntry(), school: `学校${id}` },
        }],
      };
    }
    const assembly = emptyResumeAssemblyConfig();
    // User deliberately disabled edu-2; edu-1 is not referenced at all.
    assembly.entrySections.education.order = ["edu-2"];
    assembly.entrySections.education.entries["edu-2"] = { enabled: false, activeVersionId: "edu-2-v1" };
    const content = composeContentFromLibraryAndAssembly(library, assembly);
    expect(content.education.entries).toHaveLength(0);
  });
});
