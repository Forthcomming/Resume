export function calculateResumePageCount(
  visibleContentBottomPx: number,
  pageHeightPx: number
): number {
  if (!Number.isFinite(pageHeightPx) || pageHeightPx <= 0) return 1;
  if (!Number.isFinite(visibleContentBottomPx)) return 1;

  return Math.max(
    1,
    Math.ceil(Math.max(0, visibleContentBottomPx) / pageHeightPx - 1e-6)
  );
}

export type ResumePageSlice = { start: number; end: number; topInset: number };

/** Keep visible text and images out of the cut between two fixed-size sheets. */
export function paginateResumeLines(
  contentBottom: number,
  pageHeight: number,
  inset: number,
  occupied: { top: number; bottom: number }[]
): ResumePageSlice[] {
  if (pageHeight <= inset * 2 || !Number.isFinite(contentBottom)) {
    return [{ start: 0, end: Math.max(0, contentBottom || 0), topInset: 0 }];
  }
  const ordered = [...occupied].sort((a, b) => a.top - b.top);
  const blocks: typeof occupied = [];
  for (const area of ordered) {
    const last = blocks[blocks.length - 1];
    if (last && area.top <= last.bottom) {
      last.bottom = Math.max(last.bottom, area.bottom);
    } else {
      blocks.push({ ...area });
    }
  }

  const pages: ResumePageSlice[] = [];
  let start = 0;
  do {
    const topInset = pages.length === 0 ? 0 : inset;
    const limit = Math.min(contentBottom, start + pageHeight - topInset - inset);
    const crossing = blocks.find((area) => area.top < limit && limit < area.bottom);
    const end = limit < contentBottom && crossing && crossing.top > start + 1
      ? crossing.top
      : limit;
    pages.push({ start, end, topInset });
    start = end;
  } while (start < contentBottom);
  return pages;
}
