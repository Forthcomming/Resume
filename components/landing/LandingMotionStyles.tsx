const LANDING_MOTION_CSS = `
@media (prefers-reduced-motion: no-preference) {
  [data-reveal="left"] { transform: translateX(-24px); }
  [data-reveal="right"] { transform: translateX(24px); }
  [data-reveal="zoom"] { transform: scale(0.94); }

  .rk-insight-packet-x,
  .rk-insight-packet-y {
    opacity: 0;
  }

  [data-reveal].revealed .rk-insight-chip-active {
    animation: rk-insight-chip-once 0.72s cubic-bezier(0.22, 1, 0.36, 1) 0.55s 1 both;
  }

  [data-reveal].revealed .rk-insight-packet-x {
    animation: rk-insight-packet-x-once 1.2s cubic-bezier(0.45, 0, 0.2, 1) 0.85s 1 both;
  }

  [data-reveal].revealed .rk-insight-packet-y {
    animation: rk-insight-packet-y-once 1.2s cubic-bezier(0.45, 0, 0.2, 1) 0.85s 1 both;
  }

  [data-reveal].revealed .rk-insight-row-target {
    animation: rk-insight-row-once 1.05s ease-out 1.35s 1 both;
  }

  [data-reveal].revealed .rk-feature-product-pill {
    animation: rk-feature-product-pill-once 4.8s cubic-bezier(0.22, 1, 0.36, 1) 0.55s 1 both;
  }

  [data-reveal].revealed .rk-feature-operation-pill {
    animation: rk-feature-operation-pill-once 4.8s cubic-bezier(0.22, 1, 0.36, 1) 0.55s 1 both;
  }

  [data-reveal].revealed .rk-feature-label-before,
  [data-reveal].revealed .rk-feature-copy-before {
    animation: rk-feature-copy-out-once 4.8s cubic-bezier(0.22, 1, 0.36, 1) 0.55s 1 both;
  }

  [data-reveal].revealed .rk-feature-label-after,
  [data-reveal].revealed .rk-feature-copy-after {
    animation: rk-feature-copy-in-once 4.8s cubic-bezier(0.22, 1, 0.36, 1) 0.55s 1 both;
  }

  [data-reveal].revealed .rk-feature-a4-line {
    animation: rk-feature-a4-grow-once 4.8s cubic-bezier(0.22, 1, 0.36, 1) 0.55s 1 both;
  }

  .rk-workflow-line {
    transform: scaleX(0);
    transform-origin: left center;
    transition: transform 1.15s cubic-bezier(0.22, 1, 0.36, 1) 0.35s;
  }

  [data-reveal].revealed .rk-workflow-line {
    transform: scaleX(1);
  }

  @keyframes rk-insight-chip-once {
    0% { transform: scale(1); box-shadow: 0 0 0 0 rgba(203, 191, 255, 0); }
    38% { transform: scale(1.09); box-shadow: 0 0 0 1px rgba(203, 191, 255, 0.45), 0 0 24px rgba(157, 139, 255, 0.42); }
    100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(203, 191, 255, 0); }
  }

  @keyframes rk-insight-packet-x-once {
    0% { opacity: 0; transform: translateX(0); }
    14% { opacity: 1; }
    82% { opacity: 1; }
    100% { opacity: 0; transform: translateX(90px); }
  }

  @keyframes rk-insight-packet-y-once {
    0% { opacity: 0; transform: translateY(0); }
    14% { opacity: 1; }
    82% { opacity: 1; }
    100% { opacity: 0; transform: translateY(50px); }
  }

  @keyframes rk-insight-row-once {
    0%, 100% { box-shadow: 0 0 0 0 rgba(203, 191, 255, 0); }
    42% { box-shadow: 0 0 0 1px rgba(203, 191, 255, 0.45), 0 12px 34px rgba(124, 92, 252, 0.18); }
  }

  @keyframes rk-feature-product-pill-once {
    0%, 43% {
      background-color: #7C5CFC;
      border-color: transparent;
      color: #FFFFFF;
      box-shadow: 0 4px 12px rgba(124, 92, 252, 0.28);
    }
    58%, 100% {
      background-color: transparent;
      border-color: #E7E4F2;
      color: #6E6A82;
      box-shadow: none;
    }
  }

  @keyframes rk-feature-operation-pill-once {
    0%, 43% {
      background-color: transparent;
      border-color: #E7E4F2;
      color: #6E6A82;
      box-shadow: none;
    }
    58%, 100% {
      background-color: #7C5CFC;
      border-color: transparent;
      color: #FFFFFF;
      box-shadow: 0 4px 12px rgba(124, 92, 252, 0.28);
    }
  }

  @keyframes rk-feature-copy-out-once {
    0%, 44% { opacity: 1; transform: translateY(0); }
    58%, 100% { opacity: 0; transform: translateY(-4px); }
  }

  @keyframes rk-feature-copy-in-once {
    0%, 44% { opacity: 0; transform: translateY(4px); }
    58%, 100% { opacity: 1; transform: translateY(0); }
  }

  @keyframes rk-feature-a4-grow-once {
    0%, 48% { opacity: 0.45; transform: scaleX(0.35); }
    68%, 100% { opacity: 1; transform: scaleX(1); }
  }
}
`;

export function LandingMotionStyles() {
  return <style dangerouslySetInnerHTML={{ __html: LANDING_MOTION_CSS }} />;
}
