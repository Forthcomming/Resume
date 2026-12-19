import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import { A4_HEIGHT_MM, A4_WIDTH_MM } from "@/lib/resume/a4";
import { calculateResumePageCount } from "@/lib/resume/pagination";

export type PdfPageSlice = {
  startPx: number;
  endPx: number;
};

export type PdfAnchorBox = {
  href: string;
  leftPx: number;
  topPx: number;
  widthPx: number;
  heightPx: number;
};

export type PdfLinkAnnotation = {
  pageIndex: number;
  href: string;
  xMm: number;
  yMm: number;
  wMm: number;
  hMm: number;
};

/** Resolve to an absolute http(s) URL suitable for PDF URI annotations. */
export function normalizePdfHref(raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;
  // Already absolute http(s)
  if (/^https?:\/\//i.test(value)) {
    try {
      const url = new URL(value);
      return url.protocol === "http:" || url.protocol === "https:"
        ? url.href
        : null;
    } catch {
      return null;
    }
  }
  // Explicit non-http scheme (mailto:, javascript:, ...)
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(value)) return null;
  try {
    const url = new URL(`https://${value}`);
    return url.protocol === "http:" || url.protocol === "https:"
      ? url.href
      : null;
  } catch {
    return null;
  }
}

/** Collect absolute http(s) anchors clipped to the root viewport. */
export function collectPdfAnchorBoxes(root: HTMLElement): PdfAnchorBox[] {
  const rootRect = root.getBoundingClientRect();
  const boxes: PdfAnchorBox[] = [];
  root.querySelectorAll("a[href]").forEach((node) => {
    const anchor = node as HTMLAnchorElement;
    const href = normalizePdfHref(
      anchor.getAttribute("href") || anchor.href || ""
    );
    if (!href) return;
    const rect = anchor.getBoundingClientRect();
    const left = rect.left - rootRect.left;
    const top = rect.top - rootRect.top;
    const clipLeft = Math.max(0, left);
    const clipTop = Math.max(0, top);
    const clipRight = Math.min(rootRect.width, left + rect.width);
    const clipBottom = Math.min(rootRect.height, top + rect.height);
    if (clipRight - clipLeft < 1 || clipBottom - clipTop < 1) return;
    boxes.push({
      href,
      leftPx: clipLeft,
      topPx: clipTop,
      widthPx: clipRight - clipLeft,
      heightPx: clipBottom - clipTop,
    });
  });
  return boxes;
}

/**
 * Map CSS-pixel anchor boxes onto PDF pages (mm), using the same width scale
 * as addImage(A4_WIDTH_MM).
 */
export function planPdfLinkAnnotations(
  anchors: PdfAnchorBox[],
  slices: PdfPageSlice[],
  cssWidthPx: number
): PdfLinkAnnotation[] {
  if (!Number.isFinite(cssWidthPx) || cssWidthPx <= 0 || slices.length === 0) {
    return [];
  }
  const pxToMm = A4_WIDTH_MM / cssWidthPx;
  const links: PdfLinkAnnotation[] = [];

  for (const anchor of anchors) {
    const top = anchor.topPx;
    const bottom = anchor.topPx + anchor.heightPx;
    slices.forEach((slice, pageIndex) => {
      const overlapTop = Math.max(top, slice.startPx);
      const overlapBottom = Math.min(bottom, slice.endPx);
      if (overlapBottom - overlapTop < 1) return;
      links.push({
        pageIndex,
        href: anchor.href,
        xMm: Math.max(0, anchor.leftPx * pxToMm),
        yMm: Math.max(0, (overlapTop - slice.startPx) * pxToMm),
        wMm: Math.max(1, anchor.widthPx * pxToMm),
        hMm: Math.max(1, (overlapBottom - overlapTop) * pxToMm),
      });
    });
  }
  return links;
}

/**
 * Same content-bottom metric as ResumePreview: first child bottom relative
 * to the sheet root (excludes the root's bottom padding).
 */
export function measurePreviewContentBottomPx(root: HTMLElement): number {
  const rootRect = root.getBoundingClientRect();
  const body = root.firstElementChild as HTMLElement | null;
  if (!body) return Math.max(1, root.scrollHeight);
  return Math.max(1, body.getBoundingClientRect().bottom - rootRect.top);
}

/**
 * Plan fixed A4 page windows — same model as ResumePreview's
 * `translateY(-pageIndex * pageHeightPx)` clips.
 */
export function planPdfPageSlices(
  contentHeightPx: number,
  pageHeightPx: number,
  _safeBreaksPx: number[] = []
): PdfPageSlice[] {
  if (
    !Number.isFinite(contentHeightPx) ||
    contentHeightPx <= 0 ||
    !Number.isFinite(pageHeightPx) ||
    pageHeightPx <= 0
  ) {
    return [{ startPx: 0, endPx: Math.max(1, contentHeightPx || 1) }];
  }

  const pageCount = calculateResumePageCount(contentHeightPx, pageHeightPx);
  return Array.from({ length: pageCount }, (_, index) => {
    const startPx = index * pageHeightPx;
    const endPx = Math.min(contentHeightPx, (index + 1) * pageHeightPx);
    return { startPx, endPx: Math.max(startPx + 1, endPx) };
  });
}

/** Capture each on-screen A4 preview page — WYSIWYG with the editor. */
export async function downloadResumePdf(options: {
  pages: HTMLElement[];
  filename: string;
}): Promise<void> {
  const { pages, filename } = options;
  if (pages.length === 0) return;

  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  for (let index = 0; index < pages.length; index += 1) {
    const pageEl = pages[index];
    const pageRect = pageEl.getBoundingClientRect();
    const cssWidth = Math.max(1, pageRect.width);
    const cssHeight = Math.max(1, pageRect.height);
    let pageAnchors: PdfAnchorBox[] = [];

    const canvas = await html2canvas(pageEl, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: "#ffffff",
      logging: false,
      width: Math.round(cssWidth),
      height: Math.round(cssHeight),
      windowWidth: Math.round(cssWidth),
      windowHeight: Math.round(cssHeight),
      onclone: (_doc, cloned) => {
        // Strip preview chrome only — typography already matches via density tokens.
        cloned.style.borderRadius = "0";
        cloned.style.boxShadow = "none";
        cloned.style.overflow = "hidden";
        cloned.style.width = `${cssWidth}px`;
        cloned.style.height = `${cssHeight}px`;
        void cloned.offsetHeight;
        pageAnchors = collectPdfAnchorBoxes(cloned);
      },
    });

    if (index > 0) pdf.addPage();
    pdf.addImage(
      canvas.toDataURL("image/png"),
      "PNG",
      0,
      0,
      A4_WIDTH_MM,
      A4_HEIGHT_MM
    );

    planPdfLinkAnnotations(
      pageAnchors,
      [{ startPx: 0, endPx: cssHeight }],
      cssWidth
    ).forEach((link) => {
      pdf.link(link.xMm, link.yMm, link.wMm, link.hMm, { url: link.href });
    });
  }

  const safeName = filename.replace(/[\\/:*?"<>|]+/g, "_").trim() || "resume";
  pdf.save(safeName.endsWith(".pdf") ? safeName : `${safeName}.pdf`);
}
