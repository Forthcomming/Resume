import {
  Upload,
  Search,
  Sparkles,
  PenLine,
  CheckCircle2,
} from "lucide-react";
import { WORKFLOW_STEPS } from "./constants";

const ACCENT_BG = {
  blue: "bg-[#B4A4FB] text-white",
  teal: "bg-[#9F88FA] text-white",
  purple: "bg-signal text-white",
  amber: "bg-[#6749E8] text-white",
  ink: "bg-landing-cta text-white",
} as const;

const ACCENT_TEXT = {
  blue: "text-[#7B66D9]",
  teal: "text-[#7658D8]",
  purple: "text-signal",
  amber: "text-[#6749E8]",
  ink: "text-landing-cta",
} as const;

const STEP_ICONS = [Upload, Search, Sparkles, PenLine, CheckCircle2] as const;

export function WorkflowSection() {
  return (
    <section id="workflow" className="scroll-mt-20 px-6 py-12 md:py-20">
      <div className="mx-auto max-w-content">
        <div className="mx-auto max-w-2xl text-center">
          <h2 data-reveal className="text-[28px] font-bold tracking-tight text-landing-ink md:text-[36px]">
            第一次慢一点，以后每次都快。
          </h2>
          <p data-reveal className="mt-4 text-[15px] leading-relaxed text-landing-muted">
            把重复劳动前置成一次整理：先建库，之后每次只做选择和微调。
          </p>
        </div>

        <div data-reveal className="relative mt-12 hidden rounded-[30px] border border-white/80 bg-white/65 p-3 shadow-landing backdrop-blur-sm md:block md:p-5">
          <span aria-hidden className="rk-workflow-line absolute bottom-3 left-8 right-8 h-[3px] rounded-full bg-gradient-to-r from-signal/15 via-signal/70 to-signal/15 shadow-[0_0_14px_rgba(124,92,252,0.3)]" />
          <ol className="grid gap-3 md:grid-cols-5">
            {WORKFLOW_STEPS.map((step, i) => {
              const Icon = STEP_ICONS[i];
              return (
                <li
                  key={step.label}
                  data-reveal
                  style={{ transitionDelay: `${i * 80}ms` }}
                  className="group relative overflow-hidden rounded-2xl border border-line/80 bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover"
                >
                  <div
                    aria-hidden
                    className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-signal/0 via-signal/30 to-signal/0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                  />
                  <div className="flex items-start justify-between gap-3">
                    <span className={`flex h-10 w-10 items-center justify-center rounded-xl shadow-sm ${ACCENT_BG[step.accent]}`}>
                      <Icon size={18} strokeWidth={2.2} />
                    </span>
                    <span className={`text-[11px] font-bold tracking-[0.16em] ${ACCENT_TEXT[step.accent]}`}>
                      0{i + 1}
                    </span>
                  </div>
                  <h3 className="mt-5 text-[15px] font-semibold tracking-tight text-landing-ink">
                    {step.label}
                  </h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-landing-muted">
                    {step.description}
                  </p>
                </li>
              );
            })}
          </ol>
        </div>

        <ol className="mt-10 md:hidden">
          {WORKFLOW_STEPS.map((step, i) => {
            const Icon = STEP_ICONS[i];
            const isLast = i === WORKFLOW_STEPS.length - 1;
            return (
              <li key={step.label} data-reveal className="flex gap-3.5">
                <div className="flex flex-col items-center">
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-sm ${ACCENT_BG[step.accent]}`}>
                    <Icon size={16} strokeWidth={2.2} />
                  </span>
                  {!isLast ? (
                    <span className="my-1.5 w-px flex-1 bg-gradient-to-b from-signal/25 to-line" aria-hidden />
                  ) : null}
                </div>
                <div className={isLast ? "pb-1" : "pb-6"}>
                  <div className="flex items-baseline gap-2 pt-1.5">
                    <span className={`text-[10px] font-bold tracking-[0.16em] ${ACCENT_TEXT[step.accent]}`}>
                      0{i + 1}
                    </span>
                    <h3 className="text-[14px] font-semibold tracking-tight text-landing-ink">
                      {step.label}
                    </h3>
                  </div>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-landing-muted">
                    {step.description}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
