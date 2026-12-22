import { ArrowRight } from "lucide-react";

const PHRASINGS = ["产品向", "运营向", "数据向"] as const;
const RESUMES = [
  { name: "腾讯 · 产品策划", picks: [true, false, true] },
  { name: "字节 · 产品运营", picks: [false, true, true] },
] as const;

/** The core idea, as a diagram: experiences are assets, resumes are assemblies. */
export function InsightSection() {
  return (
    <section className="px-6 py-12 md:py-20">
      <div data-reveal className="mx-auto max-w-content rounded-[28px] bg-landing-dark px-8 py-10 shadow-[0_32px_80px_rgba(42,29,94,0.3)] md:px-14 md:py-16">
        <p className="text-center text-[12px] font-semibold uppercase tracking-[0.2em] text-[#B8AEF0]">
          洞察
        </p>
        <h2 className="mx-auto mt-3 max-w-2xl text-center text-[26px] font-bold leading-snug tracking-tight text-white md:text-[34px]">
          简历可以有很多份，经历只该有一份。
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-center text-[14px] leading-relaxed text-[#B8AEF0]">
          每段经历单独保存，写法也放在经历下面。做简历时，只决定用哪几段、每段用哪种说法。
        </p>

        {/* diagram */}
        <div className="mx-auto mt-8 flex max-w-3xl flex-col items-center gap-6 md:mt-12 md:flex-row md:items-stretch md:gap-5">
          {/* asset side */}
          <div className="flex-1 rounded-2xl bg-white/[0.06] p-5 ring-1 ring-white/10">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#8f86b8]">经历 · 只保存一份</p>
            <div className="mt-3.5 rounded-xl bg-white/[0.07] p-3.5 ring-1 ring-white/10">
              <p className="text-[13px] font-semibold text-white">字节跳动 · 产品运营实习</p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {PHRASINGS.map((p, i) => (
                  <span
                    key={p}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                      i === 0 ? "rk-insight-chip-active bg-signal text-white" : "bg-white/10 text-[#B8AEF0]"
                    }`}
                  >
                    {p}
                  </span>
                ))}
              </div>
              <p className="mt-2.5 text-[11px] leading-relaxed text-[#8f86b8]">
                改一处，所有用到它的简历同步更新
              </p>
            </div>
            <div className="mt-2.5 hidden rounded-xl bg-white/[0.04] p-3.5 ring-1 ring-white/[0.07] md:block">
              <p className="text-[13px] font-medium text-white/70">腾讯 · 产品策划实习</p>
            </div>
          </div>

          {/* arrow */}
          <div className="relative flex h-14 w-10 items-center justify-center md:h-auto md:w-24 md:flex-col">
            <span aria-hidden className="absolute bottom-0 left-1/2 top-0 w-px -translate-x-1/2 bg-white/10 md:hidden" />
            <span aria-hidden className="rk-insight-packet-y absolute left-1/2 top-0 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-[#CBBFFF] shadow-[0_0_12px_rgba(157,139,255,0.85)] md:hidden" />
            <span aria-hidden className="absolute left-0 right-0 top-1/2 hidden h-px -translate-y-1/2 bg-white/10 md:block" />
            <span aria-hidden className="rk-insight-packet-x absolute left-0 top-[calc(50%-3px)] hidden h-1.5 w-1.5 rounded-full bg-[#CBBFFF] shadow-[0_0_12px_rgba(157,139,255,0.85)] md:block" />
            <span className="relative z-10 flex h-10 w-10 rotate-90 items-center justify-center rounded-full bg-signal text-white shadow-[0_8px_24px_rgba(124,92,252,0.5)] md:rotate-0">
              <ArrowRight size={17} strokeWidth={2.5} />
            </span>
          </div>

          {/* assembly side */}
          <div className="flex-1 space-y-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#8f86b8]">每份简历 · 只负责挑选</p>
            {RESUMES.map((r, index) => (
              <div
                key={r.name}
                className={`flex items-center justify-between rounded-xl bg-white/[0.06] px-4 py-3.5 ring-1 ring-white/10 ${
                  index === 0 ? "rk-insight-row-target" : ""
                }`}
              >
                <div>
                  <p className="text-[13px] font-semibold text-white">{r.name}</p>
                  <p className="mt-0.5 text-[10.5px] text-[#8f86b8]">
                    字节实习选了{r.picks[0] ? "「产品向」" : r.picks[1] ? "「运营向」" : "「数据向」"}写法
                  </p>
                </div>
                <span className="rounded-full bg-signal/20 px-2.5 py-1 text-[10.5px] font-medium text-[#CBBFFF]">可导出</span>
              </div>
            ))}
            <p className="pt-1 text-[11px] leading-relaxed text-[#8f86b8]">
              两份简历互不干扰，却共用同一段经历。
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
