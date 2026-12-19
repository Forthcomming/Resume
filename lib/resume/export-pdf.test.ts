import { describe, expect, it } from "vitest";
import {
  normalizePdfHref,
  planPdfLinkAnnotations,
  planPdfPageSlices,
} from "@/lib/resume/export-pdf";
import { A4_WIDTH_MM } from "@/lib/resume/a4";

describe("normalizePdfHref", () => {
  it("keeps absolute http(s) URLs", () => {
    expect(normalizePdfHref("https://example.com/a")).toBe(
      "https://example.com/a"
    );
  });

  it("adds https for bare hosts", () => {
    expect(normalizePdfHref("github.com/foo")).toBe("https://github.com/foo");
  });

  it("rejects non-http schemes", () => {
    expect(normalizePdfHref("javascript:alert(1)")).toBeNull();
    expect(normalizePdfHref("mailto:a@b.com")).toBeNull();
  });
});

describe("planPdfPageSlices", () => {
  it("returns a single page when content fits", () => {
    expect(planPdfPageSlices(800, 1000)).toEqual([
      { startPx: 0, endPx: 800 },
    ]);
  });

  it("uses fixed A4 windows matching the preview clips", () => {
    expect(planPdfPageSlices(2000, 1000)).toEqual([
      { startPx: 0, endPx: 1000 },
      { startPx: 1000, endPx: 2000 },
    ]);
  });

  it("keeps a short remainder on the last page", () => {
    expect(planPdfPageSlices(2500, 1000)).toEqual([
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
    expect(links[0].pageIndex).toBe(1);
    expect(links[0].href).toBe("https://example.com");
    expect(links[0].xMm).toBeCloseTo(A4_WIDTH_MM * 0.1, 5);
    expect(links[0].yMm).toBeCloseTo((100 * A4_WIDTH_MM) / cssWidth, 5);
    expect(links[0].wMm).toBeCloseTo((200 * A4_WIDTH_MM) / cssWidth, 5);
    expect(links[0].hMm).toBeCloseTo((20 * A4_WIDTH_MM) / cssWidth, 5);
  });
});
