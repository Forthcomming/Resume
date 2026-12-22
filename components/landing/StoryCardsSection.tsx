import { CheckCircle2 } from "lucide-react";
import { STORY_CARDS } from "./constants";

const TAG_STYLE = {
  blue: "bg-[#9F88FA]/15 text-[#6b4fd0]",
  teal: "bg-signal/10 text-signal",
  purple: "bg-[#6749E8]/10 text-[#5638c9]",
} as const;

const SHARED_FACTS = [
  "访谈 12 名用户",
  "协调设计、研发上线",
  "报名完成率提升 18%",
] as const;

type StoryCardData = (typeof STORY_CARDS)[number];

function StoryCard({
  card,
  className = "",
}: {
  card: StoryCardData;
  className?: string;
}) {
  return (
    <article className={`glass-panel flex flex-col rounded-landing p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-landing-lg md:p-5 ${className}`}>
      <div className="flex items-center justify-between gap-3">
        <span
          className={`inline-flex w-fit rounded-full px-2.5 py-1 text-[12px] font-medium ${TAG_STYLE[card.accent]}`}
        >
          {card.role}
        </span>
      </div>
      <p className="mt-3 text-[13px] text-landing-muted">
        {card.company}
      </p>
      <ul className="mt-4 flex-1 space-y-2.5">
        {card.bullets.map((bullet) => (
          <li
            key={bullet}
            className="flex gap-2 text-[13px] leading-relaxed text-landing-ink"
          >
            <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-landing-muted" />
            {bullet}
          </li>
        ))}
      </ul>
      <div className="mt-5 border-t border-line/80 pt-3">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-landing-muted">
          表达侧重
        </p>
        <p className="mt-1 text-[12px] font-medium text-signal-ink">
          {card.focus}
        </p>
      </div>
    </article>
  );
}

export function StoryCardsSection() {
  return (
    <section id="stories" className="scroll-mt-20 px-6 py-12 md:py-20">
      <div className="mx-auto max-w-content">
        <h2 data-reveal className="text-center text-[28px] font-bold tracking-tight text-landing-ink md:text-[36px]">
          同一段经历，换个岗位，就得换种说法。
        </h2>
        <p data-reveal className="mt-3 text-center text-[14px] leading-relaxed text-landing-muted md:text-[15px]">
          事实不变，侧重点变。
        </p>

        <div className="-mx-6 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-3 md:hidden">
          {STORY_CARDS.map((card, i) => (
            <div
              key={card.role}
              data-reveal
              style={{ transitionDelay: `${i * 110}ms` }}
              className="w-[82%] max-w-[320px] shrink-0 snap-center"
            >
              <StoryCard card={card} className="h-full" />
            </div>
          ))}
        </div>
        <p className="mt-2 text-center text-[11px] font-medium text-landing-muted md:hidden">
          左右滑动，对比三种写法
        </p>

        <div className="mt-12 hidden rounded-[30px] border border-white/80 bg-white/65 p-4 shadow-landing backdrop-blur-sm md:grid md:grid-cols-[250px_minmax(0,1fr)] md:gap-4">
          <aside
            data-reveal="left"
            className="flex flex-col rounded-[22px] border border-signal/10 bg-gradient-to-br from-signal-soft via-white to-white p-5"
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-signal">
              事实基础不变
            </p>
            <h3 className="mt-3 text-[18px] font-bold tracking-tight text-landing-ink">
              校园活动报名优化
            </h3>
            <p className="mt-2 text-[12px] leading-relaxed text-landing-muted">
              三种写法共用同一组事实，不因为岗位不同而改动经历本身。
            </p>
            <ul className="mt-5 flex-1 space-y-3">
              {SHARED_FACTS.map((fact) => (
                <li key={fact} className="flex items-center gap-2 text-[13px] font-medium text-ink-soft">
                  <CheckCircle2 size={15} className="shrink-0 text-signal" strokeWidth={2.3} />
                  {fact}
                </li>
              ))}
            </ul>
            <div className="mt-6 rounded-xl border border-white/80 bg-white/75 px-3 py-2.5 text-[12px] leading-relaxed text-landing-muted">
              变化的，是切入角度和表达顺序。
            </div>
          </aside>

          <div className="grid gap-4 md:grid-cols-3">
            {STORY_CARDS.map((card, i) => (
              <div
                key={card.role}
                data-reveal="zoom"
                style={{ transitionDelay: `${160 + i * 110}ms` }}
              >
                <StoryCard card={card} className="h-full bg-white" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
