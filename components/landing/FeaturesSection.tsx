import { Layers, Crosshair, Sparkles, Eye } from "lucide-react";
import { FEATURES } from "./constants";

const ACCENT_BG = {
  blue: "bg-[#9F88FA]/15 text-[#9F88FA]",
  teal: "bg-signal/10 text-signal",
  purple: "bg-[#6749E8]/10 text-[#6749E8]",
  amber: "bg-signal/10 text-signal",
} as const;

const ICONS = {
  layers: Layers,
  target: Crosshair,
  sparkles: Sparkles,
  eye: Eye,
} as const;

export function FeaturesSection() {
  return (
    <section id="features" className="scroll-mt-20 px-6 py-16 md:py-24">
      <div className="mx-auto max-w-content">
        <h2 data-reveal className="text-center text-[28px] font-bold tracking-tight text-landing-ink md:text-[36px]">
          这套模型,具体怎么用?
        </h2>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {FEATURES.map((feature, i) => {
            const Icon = ICONS[feature.icon];
            return (
              <article
                key={feature.title}
                data-reveal
                style={{ transitionDelay: `${i * 110}ms` }}
                className="rounded-landing border border-white/80 bg-white p-7 shadow-landing"
              >
                <span
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${ACCENT_BG[feature.accent]}`}
                >
                  <Icon size={20} strokeWidth={2} />
                </span>
                <h3 className="mt-4 text-[18px] font-semibold text-landing-ink">
                  {feature.title}
                </h3>
                <p className="mt-2 text-[14px] leading-relaxed text-landing-muted">
                  {feature.description}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
