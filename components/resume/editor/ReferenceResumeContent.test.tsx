import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ReferenceResumeContent } from "./ReferenceResumeContent";
import { emptyResumeContent, emptyEducationEntry, emptyProjectEntry, emptyWorkEntry } from "@/lib/resume/content";

describe("ReferenceResumeContent inline bold", () => {
  it("renders explicit inline bold in entry summaries", () => {
    const content = emptyResumeContent();
    content.work.entries = [
      {
        ...emptyWorkEntry(),
        company: "示例公司",
        title: "产品经理",
        summary: "负责 **增长策略** 落地",
        bullets: [],
      },
    ];

    const html = renderToStaticMarkup(<ReferenceResumeContent content={content} />);

    expect(html).toContain("<strong>增长策略</strong>");
    expect(html).not.toContain("**增长策略**");
  });

  it("keeps automatic bullet label emphasis while rendering explicit inline bold", () => {
    const content = emptyResumeContent();
    content.work.entries = [
      {
        ...emptyWorkEntry(),
        company: "示例公司",
        title: "产品经理",
        bullets: ["产品体验：推动 **转化率** 提升"],
      },
    ];

    const html = renderToStaticMarkup(<ReferenceResumeContent content={content} />);

    expect(html).toContain("<strong>产品体验：</strong>");
    expect(html).toContain("<strong>转化率</strong>");
  });

  it("renders plain lines without the list marker class or leaked prefix", () => {
    const content = emptyResumeContent();
    content.work.entries = [
      {
        ...emptyWorkEntry(),
        company: "示例公司",
        title: "产品经理",
        bullets: ["@@OKR1：重构输入机制", "规则问答助手：减少工作流中断"],
      },
    ];

    const html = renderToStaticMarkup(<ReferenceResumeContent content={content} />);

    expect(html).not.toContain("@@");
    expect(html).toContain("<strong>OKR1：</strong>");
    expect(html).toContain("重构输入机制");
    expect(html).toContain('reference-resume-plain-line');
    // The dotted line keeps normal list rendering; exactly one plain line exists.
    expect(html.match(/reference-resume-plain-line/g)).toHaveLength(1);
  });

  it("renders the basic-info age field with the same label as the editor", () => {
    const content = emptyResumeContent();
    content.basic_info.birthday = "20";

    const html = renderToStaticMarkup(<ReferenceResumeContent content={content} />);

    expect(html).toContain("年龄：20");
    expect(html).not.toContain("生日：20");
  });

  it("renders education entries reverse-chronologically regardless of input order", () => {
    const content = emptyResumeContent();
    content.education.entries = [
      {
        ...emptyEducationEntry(),
        school: "本科校",
        startDate: "2020-09",
        endDate: "2024-06",
      },
      {
        ...emptyEducationEntry(),
        school: "硕士校",
        startDate: "2024-09",
        endDate: "2027-06",
      },
    ];

    const html = renderToStaticMarkup(<ReferenceResumeContent content={content} />);

    expect(html.indexOf("硕士校")).toBeGreaterThan(-1);
    expect(html.indexOf("硕士校")).toBeLessThan(html.indexOf("本科校"));
  });

  it("renders ongoing education above completed entries", () => {
    const content = emptyResumeContent();
    content.education.entries = [
      {
        ...emptyEducationEntry(),
        school: "本科校",
        startDate: "2020-09",
        endDate: "2024-06",
      },
      {
        ...emptyEducationEntry(),
        school: "在读校",
        startDate: "2024-09",
        endDate: "present",
      },
    ];

    const html = renderToStaticMarkup(<ReferenceResumeContent content={content} />);

    expect(html.indexOf("在读校")).toBeLessThan(html.indexOf("本科校"));
  });

  it("lets a long project name use the role column when no role is present", () => {
    const content = emptyResumeContent();
    content.project.entries = [
      {
        ...emptyProjectEntry(),
        name: "小红书内容生态AI产品study深度体验报告",
        role: "",
      },
    ];

    const html = renderToStaticMarkup(<ReferenceResumeContent content={content} />);

    expect(html).toContain("reference-resume-entry-main");
    expect(html).not.toContain("reference-resume-entry-role");
  });
});
