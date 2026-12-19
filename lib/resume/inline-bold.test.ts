import { describe, expect, it } from "vitest";
import {
  editableHtmlToMarkdown,
  markdownToEditableHtml,
  normalizeRichTextParagraphs,
  parseInlineBoldSegments,
  toggleInlineBoldMarkdown,
  unwrapSoftWrappedNewlines,
} from "./inline-bold";

describe("toggleInlineBoldMarkdown", () => {
  it("wraps a selection and expands the selection over markers", () => {
    expect(toggleInlineBoldMarkdown("hello world", 6, 11)).toEqual({
      value: "hello **world**",
      selectionStart: 6,
      selectionEnd: 15,
    });
  });

  it("unwraps when selection includes surrounding markers", () => {
    expect(toggleInlineBoldMarkdown("hello **world**", 6, 15)).toEqual({
      value: "hello world",
      selectionStart: 6,
      selectionEnd: 11,
    });
  });

  it("unwraps when markers sit just outside the selection", () => {
    expect(toggleInlineBoldMarkdown("hello **world**", 8, 13)).toEqual({
      value: "hello world",
      selectionStart: 6,
      selectionEnd: 11,
    });
  });

  it("inserts markers at the caret when there is no selection", () => {
    expect(toggleInlineBoldMarkdown("ab", 1, 1)).toEqual({
      value: "a****b",
      selectionStart: 3,
      selectionEnd: 3,
    });
  });
});

describe("parseInlineBoldSegments", () => {
  it("splits paired bold markers", () => {
    expect(parseInlineBoldSegments("见 **重点** 即可")).toEqual([
      { type: "text", value: "见 " },
      { type: "bold", value: "重点" },
      { type: "text", value: " 即可" },
    ]);
  });

  it("keeps unclosed markers as plain text", () => {
    expect(parseInlineBoldSegments("半截 **未闭合")).toEqual([
      { type: "text", value: "半截 **未闭合" },
    ]);
  });
});

describe("wysiwyg html round-trip", () => {
  it("converts markdown to editable html", () => {
    expect(markdownToEditableHtml("见 **重点**")).toBe(
      "见 <strong>重点</strong>"
    );
  });

  it("converts editable html back to markdown", () => {
    expect(
      editableHtmlToMarkdown("见 <strong>重点</strong><br>第二行")
    ).toBe("见 **重点**\n第二行");
  });

  it("round-trips multiline bold markdown", () => {
    const md = "**产品热情**：快速学习\n**用户体验**：打磨细节";
    expect(editableHtmlToMarkdown(markdownToEditableHtml(md))).toBe(md);
  });

  it("keeps a single trailing newline from Enter", () => {
    expect(editableHtmlToMarkdown("第一行<br>")).toBe("第一行\n");
    expect(editableHtmlToMarkdown("第一行<div><br></div>")).toBe("第一行\n");
  });

  it("does not double Chrome's pretty-printed newline before <br>", () => {
    expect(
      editableHtmlToMarkdown("能够快速\n<br>进入陌生业务")
    ).toBe("能够快速进入陌生业务");
    expect(
      editableHtmlToMarkdown(
        "Owner。\n<br><strong>用户体验</strong>：细节"
      )
    ).toBe("Owner。\n**用户体验**：细节");
  });
});

describe("normalizeRichTextParagraphs", () => {
  it("joins soft-wrap damage mid-phrase", () => {
    expect(
      normalizeRichTextParagraphs("能够快速\n\n进入陌生业务")
    ).toBe("能够快速进入陌生业务");
    expect(
      normalizeRichTextParagraphs("定位真\n实痛点")
    ).toBe("定位真实痛点");
  });

  it("keeps real paragraphs before bold labels", () => {
    expect(
      normalizeRichTextParagraphs("第一段结束。\n\n**用户体验**：第二段")
    ).toBe("第一段结束。\n\n**用户体验**：第二段");
  });
});

describe("unwrapSoftWrappedNewlines", () => {
  it("joins single newlines from PDF paste and keeps paragraphs", () => {
    expect(
      unwrapSoftWrappedNewlines("定位真\n实痛点\n\n下一段")
    ).toBe("定位真实痛点\n\n下一段");
  });
});
