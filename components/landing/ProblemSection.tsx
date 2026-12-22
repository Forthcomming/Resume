import { ArrowDown, ArrowRight, CheckCircle2, Quote } from "lucide-react";
import { PAIN_SOLUTIONS } from "./constants";

export function ProblemSection() {
  return (
    <section className="px-6 py-12 md:py-20">
      <div className="mx-auto max-w-content">
        <p className="text-center text-[12px] font-semibold uppercase tracking-[0.2em] text-signal">
          真实场景
        </p>
        <h2 data-reveal className="mt-3 text-center text-[28px] font-bold tracking-tight text-landing-ink md:text-[36px]">
          这些改简历的瞬间，你可能也遇到过。
        </h2>
        <p data-reveal className="mt-3 text-center text-[14px] leading-relaxed text-landing-muted md:text-[15px]">
          从公开求职社区的常见讨论里，挑出三个最典型的问题。
        </p>

        <div className="mx-auto mt-10 max-w-5xl space-y-4 md:mt-12 md:space-y-5">
          {PAIN_SOLUTIONS.map((item, i) => (
            <article key={item.pain}>
              <div
                data-reveal
                style={{ transitionDelay: `${i * 110}ms` }}
                className="rounded-[22px] border border-white/80 bg-white p-5 shadow-landing md:hidden"
              >
                <div className="flex gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-red-50 text-red-400">
                    <Quote size={15} strokeWidth={2.2} />
                  </span>
                  <p className="pt-0.5 text-[15px] font-medium leading-relaxed text-landing-ink">
                    “{item.pain}”
                  </p>
                </div>

                <div className="my-4 flex items-center gap-2.5">
                  <span className="h-px flex-1 bg-line" aria-hidden />
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-signal text-white shadow-[0_6px_16px_rgba(124,92,252,0.3)]">
                    <ArrowDown size={13} strokeWidth={2.5} />
                  </span>
                  <span className="h-px flex-1 bg-line" aria-hidden />
                </div>

                <span className="inline-flex items-center gap-1 rounded-full bg-signal/10 px-2.5 py-1 text-[11px] font-semibold text-signal">
                  <CheckCircle2 size={12} strokeWidth={2.4} />
                  ResumeKit 解法
                </span>
                <h3 className="mt-3 text-[16px] font-semibold leading-snug text-landing-ink">
                  {item.solutionTitle}
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-landing-muted">
                  {item.solutionBody}
                </p>
              </div>

              <div className="hidden gap-3 md:grid md:grid-cols-[minmax(0,0.92fr)_3.5rem_minmax(0,1.08fr)] md:items-center">
                <div
                  data-reveal="left"
                  style={{ transitionDelay: `${i * 90}ms` }}
                  className="rounded-[18px] border border-line bg-white/60 p-6"
                >
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-red-50 text-red-400">
                    <Quote size={15} strokeWidth={2.2} />
                  </span>
                  <p className="mt-4 text-[16px] font-medium leading-relaxed text-landing-ink">
                    “{item.pain}”
                  </p>
                </div>

                <div
                  data-reveal="zoom"
                  style={{ transitionDelay: `${i * 90 + 120}ms` }}
                  className="flex items-center justify-center"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-signal text-white shadow-[0_8px_22px_rgba(124,92,252,0.38)]">
                    <ArrowRight size={16} strokeWidth={2.5} />
                  </span>
                </div>

                <div
                  data-reveal="right"
                  style={{ transitionDelay: `${i * 90 + 180}ms` }}
                  className="rounded-[18px] border border-white/80 bg-white p-6 shadow-landing"
                >
                  <span className="inline-flex items-center gap-1 rounded-full bg-signal/10 px-2.5 py-1 text-[11px] font-semibold text-signal">
                    <CheckCircle2 size={12} strokeWidth={2.4} />
                    ResumeKit 解法
                  </span>
                  <h3 className="mt-3 text-[17px] font-semibold leading-snug text-landing-ink">
                    {item.solutionTitle}
                  </h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-landing-muted">
                    {item.solutionBody}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>

        <p data-reveal className="mx-auto mt-10 max-w-2xl text-center text-[15px] leading-relaxed text-landing-muted md:mt-12 md:text-[17px]">
          问题不在你不够细心，而在文件装不下“一段经历的多种用法”。
        </p>
      </div>
    </section>
  );
}
