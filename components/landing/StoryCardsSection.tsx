import { STORY_CARDS } from "./constants";

const TAG_STYLE = {
  blue: "bg-[#9F88FA]/15 text-[#6b4fd0]",
  teal: "bg-signal/10 text-signal",
  purple: "bg-[#6749E8]/10 text-[#5638c9]",
} as const;

export function StoryCardsSection() {
  return (
    <section id="stories" className="scroll-mt-20 px-6 py-16 md:py-24">
      <div className="mx-auto max-w-content">
        <h2 data-reveal className="text-center text-[28px] font-bold tracking-tight text-landing-ink md:text-[36px]">
          同一段经历，换个岗位，就得换种说法。
        </h2>
        <p data-reveal className="mt-3 text-center text-[14px] leading-relaxed text-landing-muted md:text-[15px]">
          事实不变，侧重点变。
        </p>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {STORY_CARDS.map((card, i) => (
            <article
              key={card.role}
              data-reveal
              style={{ transitionDelay: `${i * 110}ms` }}
              className="glass-panel flex flex-col rounded-landing p-6"
            >
              <span
                className={`inline-flex w-fit rounded-full px-2.5 py-1 text-[12px] font-medium ${TAG_STYLE[card.accent]}`}
              >
                {card.role}
              </span>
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
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
