import { describe, expect, it } from "vitest";
import {
  planPdfLinkAnnotations,
  planPdfPageSlices,
} from "@/lib/resume/export-pdf";
import { A4_WIDTH_MM } from "@/lib/resume/a4";

describe("planPdfPageSlices", () => {
  it("returns a single page when content fits", () => {
    expect(planPdfPageSlices(800, 1000, [200, 500, 800])).toEqual([
      { startPx: 0, endPx: 800 },
    ]);
  });

  it("prefers the last safe break within a page window", () => {
    expect(
      planPdfPageSlices(2000, 1000, [0, 400, 900, 1300, 1800, 2000])
    ).toEqual([
      { startPx: 0, endPx: 900 },
      { startPx: 900, endPx: 1800 },
      { startPx: 1800, endPx: 2000 },
    ]);
  });

  it("falls back to a hard cut when no useful safe break exists", () => {
    expect(planPdfPageSlices(2500, 1000, [0, 100, 2500])).toEqual([
      { startPx: 0, endPx: 1000 },
      { startPx: 1000, endPx: 2000 },
      { startPx: 2000, endPx: 2500 },
    ]);
  });
});

describe("planPdfLinkAnnotations", () => {
  it("maps an anchor onto the correct page in mm", () => {
    const cssWidth = 794;
    const slices = [
      { startPx: 0, endPx: 1000 },
      { startPx: 1000, endPx: 1800 },
    ];
    const links = planPdfLinkAnnotations(
      [
        {
          href: "https://example.com",
          leftPx: 79.4,
          topPx: 1100,
          widthPx: 200,
          heightPx: 20,
        },
      ],
      slices,
      cssWidth
    );
    expect(links).toHaveLength(1);
    expect(links[0]).toMatchObject({
      pageIndex: 1,
      href: "https://example.com",
      xMm: A4_WIDTH_MM * 0.1,
      yMm: (100 * A4_WIDTH_MM) / cssWidth,
      wMm: (200 * A4_WIDTH_MM) / cssWidth,
      hMm: (20 * A4_WIDTH_MM) / cssWidth,
    });
  });
});
