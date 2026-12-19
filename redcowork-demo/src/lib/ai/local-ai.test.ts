import { describe, expect, it, vi } from "vitest";
import { applyAIEdit, requestLocalAIEdit } from "@/lib/ai/client-edit";
import {
  SAMPLE_AI_PRODUCT_MANAGER_JD,
  requestLocalJdCheck,
} from "@/lib/ai/client-jd-check";
import { sampleResumeContent } from "@/lib/demo/sample";

describe("offline AI", () => {
  it("returns the same section shape without inventing numbers", async () => {
    vi.useFakeTimers();
    const promise = requestLocalAIEdit(
      { scope: "bullet", sectionId: "work", entryIndex: 0, bulletIndex: 0 },
      { entries: [{ company: "甲公司", title: "实习生", location: "", startDate: "2025-01", endDate: "2025-06", bullets: ["参与了用户调研 12 次"] }] },
      "优化表达"
    );
    await vi.runAllTimersAsync();
    const result = await promise;
    expect(result.suggested).toMatchObject({ entries: [{ company: "甲公司" }] });
    expect(JSON.stringify(result.suggested)).toContain("12");
    vi.useRealTimers();
  });

  it("returns no more than five actionable JD issues", async () => {
    vi.useFakeTimers();
    const promise = requestLocalJdCheck({
      content: sampleResumeContent,
      jobTitle: "高级产品经理",
      jobDescription: "负责用户研究、商业化增长、项目管理与 Python 数据分析。",
    });
    await vi.runAllTimersAsync();
    const result = await promise;
    expect(result.issues.length).toBeGreaterThan(0);
    expect(result.issues.length).toBeLessThanOrEqual(5);
    expect(result.issues.every((item) => Boolean(item.instruction))).toBe(true);
    vi.useRealTimers();
  });

  it("returns three precise targets for the sample AI product manager JD", async () => {
    vi.useFakeTimers();
    const promise = requestLocalJdCheck({
      content: sampleResumeContent,
      ...SAMPLE_AI_PRODUCT_MANAGER_JD,
    });
    await vi.runAllTimersAsync();
    const result = await promise;

    expect(result.issues).toHaveLength(3);
    expect(result.issues.map((item) => item.target)).toEqual([
      { scope: "field", sectionId: "summary", field: "text" },
      { scope: "bullet", sectionId: "work", entryIndex: 0, bulletIndex: 2 },
      { scope: "bullet", sectionId: "work", entryIndex: 0, bulletIndex: 3 },
    ]);
    vi.useRealTimers();
  });

  it("rewrites only the targeted sample bullet without inventing metrics", async () => {
    vi.useFakeTimers();
    const target = {
      scope: "bullet" as const,
      sectionId: "work" as const,
      entryIndex: 0,
      bulletIndex: 2,
    };
    const originalSection = structuredClone(sampleResumeContent.work);
    const promise = requestLocalAIEdit(
      target,
      originalSection,
      "围绕 RAG、评测体系与量化结果精炼这条经历。"
    );
    await vi.runAllTimersAsync();
    const result = await promise;
    const suggested = result.suggested as typeof originalSection;

    expect(suggested.entries[0].bullets[2]).toContain("49.5%");
    expect(suggested.entries[0].bullets[2]).toContain("38%");
    expect(suggested.entries[0].bullets[2]).not.toContain("32%");
    expect(suggested.entries[0].bullets[0]).toBe(
      originalSection.entries[0].bullets[0]
    );

    const updated = applyAIEdit(sampleResumeContent, target, suggested);
    expect(updated.work.entries[0].bullets[2]).toBe(
      suggested.entries[0].bullets[2]
    );
    expect(updated.summary).toEqual(sampleResumeContent.summary);
    vi.useRealTimers();
  });
});
