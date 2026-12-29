import { describe, expect, it } from "vitest";
import { emptyEducationEntry, emptyResumeContent } from "./content";
import { createExperiencePatch, listExperiences } from "./experience-library";
import { buildScratchResumeWorkspace } from "./scratch-resume";
import { emptySharedSectionLibrary } from "./shared-library";
import { createSubVersion } from "./versions";

describe("buildScratchResumeWorkspace", () => {
  it("copies the newest non-empty basic info into an independent version", () => {
    const library = emptySharedSectionLibrary();
    const emptyContent = emptyResumeContent();

    const oldBasic = createSubVersion("旧版", { ...emptyContent.basic_info, name: "旧名字" }, "user");
    oldBasic.createdAt = "2025-01-01T00:00:00.000Z";
    const newBasic = createSubVersion("新版", { ...emptyContent.basic_info, name: "新名字", desired_position: "产品经理" }, "user");
    newBasic.createdAt = "2025-02-01T00:00:00.000Z";
    const emptyBasic = createSubVersion("空版", emptyContent.basic_info, "user");
    emptyBasic.createdAt = "2025-03-01T00:00:00.000Z";
    library.sections.basic_info.versions.push(oldBasic, newBasic, emptyBasic);

    const result = buildScratchResumeWorkspace(library, []);

    expect(result.copiedSections).toEqual(["basic_info"]);
    expect(result.content.basic_info.name).toBe("新名字");
    expect(result.content.basic_info.desired_position).toBe("产品经理");
    expect(result.assembly.sections.basic_info.activeVersionId).not.toBe(newBasic.id);
    expect(newBasic.content.name).toBe("新名字");
  });

  it("carries library education entries into the scratch resume automatically", () => {
    const library = emptySharedSectionLibrary();
    library.entrySections.education.entries["edu-1"] = {
      versions: [{
        id: "edu-1-v1",
        name: "默认",
        createdAt: "2025-01-01T00:00:00.000Z",
        createdBy: "user",
        content: { ...emptyEducationEntry(), school: "示例大学", major: "经济学" },
      }],
    };

    const result = buildScratchResumeWorkspace(library, []);

    expect(result.content.education.entries).toHaveLength(1);
    expect(result.content.education.entries[0].school).toBe("示例大学");
    expect(result.assembly.entrySections.education.entries["edu-1"]).toBeUndefined();
  });

  it("keeps selected work experiences while leaving unselected stable sections blank", () => {
    const library = createExperiencePatch("work", "字节跳动", "产品实习生", ["负责增长策略"]);
    const [experience] = listExperiences(library);

    const result = buildScratchResumeWorkspace(library, [{ section: "work", id: experience.id }]);

    expect(result.content.work.entries).toHaveLength(1);
    expect(result.content.work.entries[0].company).toBe("字节跳动");
    expect(result.copiedSections).toEqual([]);
    expect(result.content.basic_info.name).toBe("");
    expect(result.content.education.entries).toEqual([]);
  });
});
