import { createElement } from "react";
import type { ResumePdfDocumentProps } from "@/components/resume/pdf/ResumeDocument";

type PdfApi = typeof import("@react-pdf/renderer").pdf;
type ResumeDocumentComponent =
  typeof import("@/components/resume/pdf/ResumeDocument").ResumeDocument;

let pdfApi: PdfApi | null = null;
let ResumeDocument: ResumeDocumentComponent | null = null;
let fontsReady: Promise<void> | null = null;

async function loadPdfRuntime() {
  if (pdfApi && ResumeDocument && fontsReady) {
    await fontsReady;
    return { pdf: pdfApi, ResumeDocument };
  }

  const [renderer, docMod, fontsMod] = await Promise.all([
    import("@react-pdf/renderer"),
    import("@/components/resume/pdf/ResumeDocument"),
    import("@/components/resume/pdf/fonts"),
  ]);

  pdfApi = renderer.pdf;
  ResumeDocument = docMod.ResumeDocument;
  fontsReady = fontsMod.ensureResumePdfFonts();
  await fontsReady;
  return { pdf: pdfApi, ResumeDocument };
}

/** Warm fonts + renderer so the first keystroke preview is faster. */
export function preloadResumePdfRuntime(): void {
  void loadPdfRuntime().catch(() => undefined);
}

export function sanitizeResumePdfFilename(filename: string): string {
  const safe =
    filename.replace(/[\\/:*?"<>|]+/g, "_").trim() || "resume";
  return safe.endsWith(".pdf") ? safe : `${safe}.pdf`;
}

export async function renderResumePdfBlob(
  props: ResumePdfDocumentProps
): Promise<Blob> {
  const { pdf, ResumeDocument: Doc } = await loadPdfRuntime();
  return pdf(createElement(Doc, props)).toBlob();
}

export function downloadResumePdfBlob(blob: Blob, filename: string): void {
  const name = sanitizeResumePdfFilename(filename);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
