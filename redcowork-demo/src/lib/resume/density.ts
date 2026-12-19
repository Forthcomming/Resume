/** Fixed campus-style tokens applied on `.resume-print-root`. */

export type ResumeStyleCssVars = Record<`--resume-${string}`, string>;

const CAMPUS_STYLE_TOKENS: ResumeStyleCssVars = {
  "--resume-pad-x": "8.5%",
  "--resume-pad-y": "3.5%",
  "--resume-name-size": "22px",
  "--resume-section-title-size": "13px",
  "--resume-entry-title-size": "12px",
  "--resume-body-size": "11.5px",
  "--resume-meta-size": "10.5px",
  "--resume-leading": "1.32",
  "--resume-body-mt": "0.55rem",
  "--resume-section-gap": "0.6rem",
  "--resume-entry-gap": "0.38rem",
  "--resume-section-title-mb": "0.22rem",
  "--resume-header-gap": "0.24rem",
  /* ~证件照 3:4，右上角 */
  "--resume-avatar-w": "4.5rem",
  "--resume-avatar-h": "6rem",
};

export function resumeStyleCssVars(): ResumeStyleCssVars {
  return CAMPUS_STYLE_TOKENS;
}
