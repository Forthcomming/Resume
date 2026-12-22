import { ArrowDown } from "lucide-react";
import { HeroMockup } from "./HeroMockup";
import { HeroBurst } from "./HeroBurst";
import { EnterSystemButton } from "@/components/landing/EnterSystemButton";

const HERO_INTRO_STORAGE_KEY = "resumekit:hero-intro-played";

const HERO_INTRO_SCRIPT = `(() => {
  try {
    const key = ${JSON.stringify(HERO_INTRO_STORAGE_KEY)};
    if (window.sessionStorage.getItem(key)) {
      document.documentElement.classList.add("hero-intro-played");
    } else {
      window.sessionStorage.setItem(key, "1");
    }
  } catch {}
})();`;

const HERO_INTRO_SKIP_CSS = `
html.hero-intro-played .hero-veil { display: none !important; }
html.hero-intro-played .hero-word,
html.hero-intro-played .hero-fade-up,
html.hero-intro-played .hero-device-enter { animation-delay: 0s !important; }
html.hero-intro-played .hero-sway { animation-delay: 0.8s !important; }
`;

export function HeroSection() {
  return (
    <section className="relative flex min-h-screen flex-col px-6 pb-20 pt-8 md:pt-6">
      <style dangerouslySetInnerHTML={{ __html: HERO_INTRO_SKIP_CSS }} />
      <script dangerouslySetInnerHTML={{ __html: HERO_INTRO_SCRIPT }} />
      {/* cinema-black opening veil: fragments converge on black, then it lifts */}
      <div
        className="hero-veil"
        style={{ position: "absolute", inset: "-3.5rem 0 0 0", animationDelay: "0.62s" }}
        aria-hidden="true"
      >
        <HeroBurst centerY="56vh" />
      </div>

      <div className="mx-auto flex w-full max-w-content flex-1 flex-col items-center">
        {/* headline block, centered like Superpower — copy enters after the device */}
        <div className="flex flex-col items-center text-center">
          <p className="hero-fade-up inline-flex items-center gap-2 rounded-full bg-signal-soft px-3.5 py-1.5 text-[12px] font-medium text-signal-ink" style={{ animationDelay: "1.0s" }}>
            <span className="h-1.5 w-1.5 rounded-full bg-signal" />
            校招简历 · 好写法不该只用一次
          </p>
          <h1 className="mt-4 text-[32px] font-bold leading-[1.16] tracking-tight text-landing-ink md:text-[42px] lg:text-[48px]">
            <span className="hero-word" style={{ animationDelay: "1.12s" }}>你的</span>
            <span className="hero-word" style={{ animationDelay: "1.22s" }}>文件夹里，</span>
            <br />
            <span className="hero-word" style={{ animationDelay: "1.34s" }}>躺着</span>
            <span className="hero-word text-signal" style={{ animationDelay: "1.44s" }}>几份</span>
            <span className="hero-word" style={{ animationDelay: "1.56s" }}>「简历_final.docx」？</span>
          </h1>
          <p className="hero-fade-up mt-3 max-w-xl text-[15px] leading-relaxed text-landing-muted md:text-[16px]" style={{ animationDelay: "1.66s" }}>
            里面最可惜的，是那些磨了半天、却只用了一次的句子。
            <br className="hidden md:block" />
            ResumeKit 把每段经历和它的不同写法收在一处。
            <br className="hidden md:block" />
            写一次，留几种，投递时挑着用。
          </p>

          <div className="hero-fade-up mt-5 flex flex-wrap items-center justify-center gap-4" style={{ animationDelay: "1.78s" }}>
            <EnterSystemButton className="inline-flex h-11 items-center rounded-xl bg-signal px-7 text-[15px] font-medium text-white shadow-[0_6px_20px_rgba(124,92,252,0.4)] transition-all hover:-translate-y-0.5 hover:bg-signal-deep active:translate-y-0 active:scale-[0.98]">
              开始整理我的经历
            </EnterSystemButton>
            <a
              href="#stories"
              className="inline-flex items-center gap-2 text-[14px] font-medium text-signal transition-opacity hover:opacity-80"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-signal-soft">
                <ArrowDown size={13} strokeWidth={2.5} />
              </span>
              看看三种写法
            </a>
          </div>
        </div>

        {/* device stage fills the rest of the first screen */}
        <div className="mt-6 w-full flex-1 md:mt-6">
          <HeroMockup />
        </div>
      </div>
    </section>
  );
}
