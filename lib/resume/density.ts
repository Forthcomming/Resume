/** Fixed campus-style tokens applied on `.resume-print-root`. */

export type ResumeStyleCssVars = Record<`--resume-${string}`, string>;

const CAMPUS_STYLE_TOKENS: ResumeStyleCssVars = {
  /* Noto first: html2canvas under-measures CJK when Outfit leads the stack. */
  "--resume-font-family":
    "var(--font-noto), var(--font-outfit), system-ui, sans-serif",
  /* Fixed mm — % padding tracks container width and diverges when the
     preview panel is narrower than A4 or when print reflows. */
  "--resume-pad-x": "17.85mm",
  "--resume-pad-y": "10.5mm",
  "--resume-name-size": "22px",
  "--resume-section-title-size": "13px",
  "--resume-entry-title-size": "12px",
  "--resume-body-size": "11.5px",
  "--resume-meta-size": "10.5px",
  "--resume-leading": "1.42",
  "--resume-body-mt": "0.7rem",
  "--resume-section-gap": "0.75rem",
  "--resume-entry-gap": "0.5rem",
  "--resume-section-title-mb": "0.3rem",
  "--resume-header-gap": "0.3rem",
  /* ~证件照 3:4；预览高度为分界线跨度的 90%，此处作 reserving 宽度 */
  "--resume-avatar-w": "4.35rem",
  "--resume-avatar-h": "5.8rem",
};

export function resumeStyleCssVars(): ResumeStyleCssVars {
  return CAMPUS_STYLE_TOKENS;
}
