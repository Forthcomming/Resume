import { describe, expect, it } from "vitest";
import { resumeStyleCssVars } from "./density";

describe("resumeStyleCssVars", () => {
  it("uses a restrained 3:4 avatar size for preview and PDF", () => {
    const vars = resumeStyleCssVars();

    expect(vars["--resume-avatar-w"]).toBe("4.35rem");
    expect(vars["--resume-avatar-h"]).toBe("5.8rem");
  });

  it("puts Noto first so CJK metrics match PDF rasterization", () => {
    const vars = resumeStyleCssVars();

    expect(vars["--resume-font-family"]).toBe(
      "var(--font-noto), var(--font-outfit), system-ui, sans-serif"
    );
  });
});
