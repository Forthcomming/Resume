import { describe, expect, it } from "vitest";
import { sanitizeResumePdfFilename } from "@/lib/resume/render-resume-pdf";

describe("sanitizeResumePdfFilename", () => {
  it("appends .pdf and strips illegal characters", () => {
    expect(sanitizeResumePdfFilename('协同/办公:"测"')).toBe(
      "协同_办公_测_.pdf"
    );
  });

  it("keeps existing .pdf suffix", () => {
    expect(sanitizeResumePdfFilename("resume.pdf")).toBe("resume.pdf");
  });
});
