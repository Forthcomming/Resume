import { CheckCircle2, PenLine, Search, Sparkles, Upload } from "lucide-react";
import { WORKFLOW_STEPS } from "./constants";

const ACCENT_BG = { blue: "bg-landing-accent-blue text-white", teal: "bg-landing-accent-teal text-white", purple: "bg-landing-accent-purple text-white", amber: "bg-landing-accent-amber text-white", ink: "bg-landing-cta text-white" } as const;
const STEP_ICONS = [Upload, Search, Sparkles, PenLine, CheckCircle2] as const;

export function WorkflowSection() {
  return (
    <section id="workflow" className="scroll-mt-20 px-6 py-24">
      <div className="mx-auto max-w-content">
        <h2 className="text-center text-[36px] font-bold tracking-tight text-landing-ink">从上传到 Offer，五步完成。</h2>
        <div className="mt-14">
          <div className="relative flex justify-between">
            <div className="absolute left-[10%] right-[10%] top-5 border-t-2 border-dashed border-slate-200" aria-hidden />
            {WORKFLOW_STEPS.map((step, index) => {
              const Icon = STEP_ICONS[index];
              return <div key={step.label} className="relative z-10 flex w-24 flex-col items-center">
                <span className={`flex h-10 w-10 items-center justify-center rounded-full shadow-sm ${ACCENT_BG[step.accent]}`}><Icon size={18} strokeWidth={2.2} /></span>
                <p className="mt-3 text-center text-[13px] font-medium text-landing-ink">{step.label}</p>
              </div>;
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
