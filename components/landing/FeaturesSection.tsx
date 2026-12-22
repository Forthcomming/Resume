import {
  ArrowRight,
  CheckCircle2,
  Crosshair,
  Layers,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { FEATURES } from "./constants";

const FEATURE_ICONS = {
  layers: Layers,
  target: Crosshair,
  sparkles: Sparkles,
} as const;

const ACCENT_STYLES = {
  blue: "bg-[#EEEBFD] text-signal",
  teal: "bg-[#E6F7F1] text-[#178A63]",
  purple: "bg-signal text-white",
} as const;

export function FeaturesSection() {
  const [primary, sync, ai] = FEATURES;
  const PrimaryIcon = FEATURE_ICONS[primary.icon as keyof typeof FEATURE_ICONS];
  const SyncIcon = FEATURE_ICONS[sync.icon as keyof typeof FEATURE_ICONS];
  const AiIcon = FEATURE_ICONS[ai.icon as keyof typeof FEATURE_ICONS];

  return (
    <section id="features" className="scroll-mt-20 px-6 py-12 md:py-20">
      <div className="mx-auto max-w-content">
        <div className="mx-auto max-w-2xl text-center">
          <h2 data-reveal className="text-[28px] font-bold tracking-tight text-landing-ink md:text-[36px]">
            省下来的，不只是时间。
          </h2>
          <p data-reveal className="mt-4 text-[15px] leading-relaxed text-landing-muted">
            真正耗人的不是复制粘贴，而是每次投递前都要重新组织一遍表达。
          </p>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-5 md:grid-rows-2">
          <article
            data-reveal
            className="group relative overflow-hidden rounded-[28px] border border-white/80 bg-gradient-to-br from-white via-white to-signal-soft/80 p-6 shadow-landing transition-all duration-300 hover:-translate-y-1 hover:shadow-landing-lg md:col-span-3 md:row-span-2 md:p-8"
          >
            <div
              aria-hidden
              className="absolute -right-20 -top-24 h-56 w-56 rounded-full bg-signal/10 blur-3xl transition-transform duration-500 group-hover:scale-110"
            />
            <div className="relative flex h-full flex-col">
              <div className="flex items-center justify-between gap-4">
                <span className={`flex h-11 w-11 items-center justify-center rounded-2xl ${ACCENT_STYLES[primary.accent]}`}>
                  <PrimaryIcon size={20} strokeWidth={2.2} />
                </span>
                <span className="rounded-full border border-signal/15 bg-white/80 px-3 py-1 text-[11px] font-semibold tracking-[0.12em] text-signal">
                  核心机制
                </span>
              </div>
              <h3 className="mt-6 text-[22px] font-bold tracking-tight text-landing-ink md:text-[26px]">
                {primary.title}
              </h3>
              <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-landing-muted md:text-[15px]">
                {primary.description}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {['不重写事实', '按岗位换表达', '切换可撤销'].map((item) => (
                  <span key={item} className="rounded-full border border-signal/15 bg-white/75 px-2.5 py-1 text-[11px] font-medium text-signal-ink">
                    {item}
                  </span>
                ))}
              </div>

              <div className="mt-auto pt-8">
                <div className="grid items-center gap-3 md:grid-cols-[1fr_auto_0.86fr]">
                  <div className="rounded-2xl border border-line bg-white p-4 shadow-card">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-landing-muted">
                        经历库
                      </p>
                      <span className="rounded-full bg-signal-soft px-2 py-0.5 text-[10px] font-medium text-signal-ink">
                        共用 · 同步 2 份
                      </span>
                    </div>
                    <h4 className="mt-3 text-[14px] font-semibold text-landing-ink">
                      腾讯 · 内容生态实习
                    </h4>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <span className="rk-feature-product-pill rounded-full border border-transparent bg-signal px-2.5 py-1 text-[11px] font-medium text-white shadow-[0_4px_12px_rgba(124,92,252,0.28)]">
                        产品向
                      </span>
                      <span className="rk-feature-operation-pill rounded-full border border-line px-2.5 py-1 text-[11px] text-landing-muted">
                        运营向
                      </span>
                      <span className="rounded-full border border-line px-2.5 py-1 text-[11px] text-landing-muted">
                        数据向
                      </span>
                    </div>
                    <div className="mt-4 rounded-xl bg-fog-soft p-3">
                      <div className="grid text-[11px] font-medium text-signal">
                        <span className="rk-feature-label-before col-start-1 row-start-1">当前使用：产品向</span>
                        <span className="rk-feature-label-after col-start-1 row-start-1 opacity-0">当前使用：运营向</span>
                      </div>
                      <div className="mt-1.5 grid text-[12px] leading-relaxed text-ink-soft">
                        <p className="rk-feature-copy-before col-start-1 row-start-1">
                          跟进内容生态创作者分层需求，整理反馈并推动方案上线
                        </p>
                        <p className="rk-feature-copy-after col-start-1 row-start-1 opacity-0">
                          落地创作者分层运营策略，内容供给提升 34%
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="hidden items-center justify-center text-signal md:flex">
                    <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1" strokeWidth={2.2} />
                  </div>

                  <div className="hidden rounded-2xl border border-line bg-[#FCFBFF] p-4 shadow-sm md:block">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-landing-muted">
                        当前简历
                      </p>
                      <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-landing-muted ring-1 ring-line">
                        A4 预览
                      </span>
                    </div>
                    <h4 className="mt-3 text-[13px] font-semibold text-landing-ink">
                      字节跳动 · 产品经理
                    </h4>
                    <div className="mt-4 hidden space-y-2 md:block">
                      <div className="h-1.5 w-11/12 rounded-full bg-[#DDD7F5]" />
                      <div className="rk-feature-a4-line h-1.5 w-full origin-left rounded-full bg-signal/35" />
                      <div className="h-1.5 w-9/12 rounded-full bg-[#DDD7F5]" />
                      <div className="h-1.5 w-10/12 rounded-full bg-[#DDD7F5]" />
                    </div>
                    <div className="mt-4 grid">
                      <span className="rk-feature-label-before col-start-1 row-start-1 inline-flex w-fit items-center gap-1.5 rounded-full bg-signal-soft px-2.5 py-1 text-[10px] font-medium text-signal-ink">
                        <CheckCircle2 size={11} strokeWidth={2.4} />
                        当前使用「产品向」
                      </span>
                      <span className="rk-feature-label-after col-start-1 row-start-1 inline-flex w-fit items-center gap-1.5 rounded-full bg-signal-soft px-2.5 py-1 text-[10px] font-medium text-signal-ink opacity-0">
                        <CheckCircle2 size={11} strokeWidth={2.4} />
                        已切到「运营向」
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </article>

          <article
            data-reveal
            style={{ transitionDelay: "90ms" }}
            className="group rounded-[24px] border border-white/80 bg-white p-6 shadow-landing transition-all duration-300 hover:-translate-y-1 hover:shadow-landing-lg md:col-span-2"
          >
            <div className="flex items-center gap-3">
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${ACCENT_STYLES[sync.accent]}`}>
                <SyncIcon size={18} strokeWidth={2.2} />
              </span>
              <h3 className="text-[17px] font-semibold text-landing-ink">
                {sync.title}
              </h3>
            </div>
            <p className="mt-2 text-[13px] leading-relaxed text-landing-muted">
              {sync.description}
            </p>
            <p className="mt-4 inline-flex rounded-full bg-[#E6F7F1] px-2.5 py-1 text-[11px] font-medium text-[#178A63] md:hidden">
              改一次 · 用到的简历同步更新
            </p>
            <div className="mt-4 hidden items-center justify-between rounded-2xl bg-fog-soft px-4 py-3 md:flex">
              <div className="rounded-lg bg-white px-2.5 py-2 text-[11px] font-medium text-landing-ink shadow-sm">
                经历更新
              </div>
              <RefreshCw size={15} className="text-[#178A63] transition-transform duration-300 group-hover:rotate-180" strokeWidth={2.2} />
              <div className="flex flex-col gap-1.5">
                <span className="rounded-md bg-white px-2 py-1 text-[10px] text-landing-muted shadow-sm">
                  字节版
                </span>
                <span className="rounded-md bg-white px-2 py-1 text-[10px] text-landing-muted shadow-sm">
                  腾讯版
                </span>
              </div>
            </div>
          </article>

          <article
            data-reveal
            style={{ transitionDelay: "180ms" }}
            className="rounded-[24px] border border-white/80 bg-white p-6 shadow-landing transition-all duration-300 hover:-translate-y-1 hover:shadow-landing-lg md:col-span-2"
          >
            <div className="flex items-center gap-3">
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${ACCENT_STYLES[ai.accent]}`}>
                <AiIcon size={18} strokeWidth={2.2} />
              </span>
              <h3 className="text-[17px] font-semibold text-landing-ink">
                {ai.title}
              </h3>
            </div>
            <p className="mt-2 text-[13px] leading-relaxed text-landing-muted">
              {ai.description}
            </p>
            <p className="mt-4 inline-flex rounded-full bg-signal-soft px-2.5 py-1 text-[11px] font-medium text-signal-ink md:hidden">
              不凭空编数字 · 你最终决定
            </p>
            <div className="mt-4 hidden rounded-2xl border border-line bg-[#FCFBFF] p-3 md:block">
              <div className="flex items-start gap-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-signal text-[10px] font-bold text-white">
                  AI
                </span>
                <p className="flex-1 rounded-xl rounded-tl-sm bg-white px-3 py-2 text-[12px] leading-relaxed text-ink-soft shadow-sm">
                  “这个结果有数据支撑吗？大概提升了多少？”
                </p>
              </div>
              <p className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-signal">
                <CheckCircle2 size={12} strokeWidth={2.4} />
                确认事实后，再把表达改顺
              </p>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
