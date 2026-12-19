import { describe, expect, it } from "vitest";
import { calculateResumePageCount, paginateResumeLines } from "./pagination";

describe("calculateResumePageCount", () => {
  it("does not create a blank page for trailing container padding", () => {
    expect(calculateResumePageCount(1084.45, 1122.52)).toBe(1);
  });

  it("creates another page when visible content crosses the page boundary", () => {
    expect(calculateResumePageCount(1124, 1122.52)).toBe(2);
  });

  it("falls back to one page when the page height is unavailable", () => {
    expect(calculateResumePageCount(1200, 0)).toBe(1);
  });
});

describe("paginateResumeLines", () => {
  it("moves a line intersecting the page limit to the next sheet", () => {
    expect(paginateResumeLines(120, 100, 10, [
      { top: 80, bottom: 94 },
      { top: 102, bottom: 116 },
    ])).toEqual([
      { start: 0, end: 80, topInset: 0 },
      { start: 80, end: 120, topInset: 10 },
    ]);
  });
});
