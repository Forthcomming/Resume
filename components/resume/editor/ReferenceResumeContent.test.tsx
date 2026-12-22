import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ReferenceResumeContent } from "./ReferenceResumeContent";
import { emptyResumeContent, emptyWorkEntry } from "@/lib/resume/content";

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
});
