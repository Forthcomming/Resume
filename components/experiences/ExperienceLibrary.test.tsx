import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ExperienceLibrary } from "./ExperienceLibrary";
import { createExperiencePatch, listExperiences } from "@/lib/resume/experience-library";

const search = vi.hoisted(() => ({ value: "" }));

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(search.value),
  useRouter: () => ({ push: () => {} }),
}));

vi.mock("@/app/experiences/actions", () => ({
  saveExperiencePatch: async () => "local",
  replaceExperienceLibrary: async () => "local",
}));

describe("ExperienceLibrary page", () => {
  it("renders work materials as internships without changing the version count copy", () => {
    search.value = "";
    const library = createExperiencePatch("work", "字节跳动", "产品实习生", ["负责增长策略"]);

    const html = renderToStaticMarkup(<ExperienceLibrary initialLibrary={library} />);

    expect(html).toContain("字节跳动");
    expect(html).toContain("实习");
    expect(html).toContain("1 种写法");
    expect(html).not.toContain("工作/实习");
    expect(html).not.toContain("工作／实习");
  });

  it("renders the detail subtitle with internship type and normalized dates", () => {
    const library = createExperiencePatch("work", "字节跳动", "产品实习生", ["负责增长策略"]);
    const [experience] = listExperiences(library);
    const versions = library.entrySections.work.entries[experience.id].versions;
    versions.forEach((version) => {
      version.content.startDate = "2024.6";
      version.content.endDate = "present";
    });
    search.value = `experience=${experience.id}`;

    const html = renderToStaticMarkup(<ExperienceLibrary initialLibrary={library} />);

    expect(html).toContain("实习 · 2024.06 – 至今");
    expect(html).toContain("可用写法");
    expect(html).toContain("编辑当前写法");
    expect(html).not.toContain("补充要点");
    expect(html).toContain('aria-label="新建写法"');
    expect(html).toContain('aria-label="重命名写法"');
    expect(html).toContain("删除这段经历");
    expect(html).not.toContain('aria-label="删除写法"');
  });

  it("shows the phrasing delete control when multiple phrasings exist", () => {
    const library = createExperiencePatch("work", "字节跳动", "产品实习生", ["负责增长策略"]);
    const [experience] = listExperiences(library);
    const versions = library.entrySections.work.entries[experience.id].versions;
    versions.push({ ...versions[0], id: "second-version", name: "数据视角" });
    search.value = `experience=${experience.id}`;

    const html = renderToStaticMarkup(<ExperienceLibrary initialLibrary={library} />);

    expect(html).toContain("数据视角");
    expect(html).toContain('aria-label="删除写法"');
  });
});
