"use client";

import { Font } from "@react-pdf/renderer";

const FAMILY = "NotoSansSC";

let registered = false;
let readyPromise: Promise<void> | null = null;

function fontUrl(path: string): string {
  if (typeof window === "undefined") return path;
  return new URL(path, window.location.origin).href;
}

/** Register CJK faces once. Call before pdf(). */
export function ensureResumePdfFonts(): Promise<void> {
  if (registered) return Promise.resolve();
  if (readyPromise) return readyPromise;

  readyPromise = (async () => {
    Font.register({
      family: FAMILY,
      fonts: [
        {
          src: fontUrl("/fonts/NotoSansSC-Regular.woff"),
          fontWeight: 400,
        },
        {
          src: fontUrl("/fonts/NotoSansSC-Bold.woff"),
          fontWeight: 700,
        },
      ],
    });
    Font.registerHyphenationCallback((word) => [word]);
    registered = true;
  })();

  return readyPromise;
}

export const RESUME_PDF_FONT_FAMILY = FAMILY;
