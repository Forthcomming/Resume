import { ArrowDown } from "lucide-react";
import { HeroMockup, HeroBurst } from "./HeroMockup";
import { EnterSystemButton } from "@/components/settings/EnterSystemButton";

export function HeroSection() {
  return (
    <section className="relative flex min-h-screen flex-col px-6 pb-20 pt-8 md:pt-10">
      {/* cinema-black opening veil: fragments converge on black, then it lifts */}
      <div className="hero-veil" aria-hidden="true">
        <HeroBurst centerY="56%" />
      </div>

      <div className="mx-auto flex w-full max-w-content flex-1 flex-col items-center">
        {/* headline block, centered like Superpower — copy enters after the device */}
        <div className="flex flex-col items-center text-center">
          <p className="hero-fade-up inline-flex items-center gap-2 rounded-full bg-signal-soft px-3.5 py-1.5 text-[12px] font-medium text-signal-ink" style={{ animationDelay: "1.5s" }}>
            <span className="h-1.5 w-1.5 rounded-full bg-signal" />
            模块化简历工具 · 经历 × 写法 × 组合
          </p>
          <h1 className="mt-4 text-[32px] font-bold leading-[1.16] tracking-tight text-landing-ink md:text-[42px] lg:text-[48px]">
            <span className="hero-word" style={{ animationDelay: "2.0s" }}>经历</span>
            <span className="hero-word" style={{ animationDelay: "2.12s" }}>只写</span>
            <span className="hero-word" style={{ animationDelay: "2.24s" }}>一次,</span>
            <br className="hidden sm:block" />
            <span className="hero-word" style={{ animationDelay: "2.38s" }}>简历</span>
            <span className="hero-word text-signal" style={{ animationDelay: "2.52s" }}>各取所需</span>
            <span className="hero-word" style={{ animationDelay: "2.64s" }}>。</span>
          </h1>
          <p className="hero-fade-up mt-4 max-w-xl text-[15px] leading-relaxed text-landing-muted md:text-[16px]" style={{ animationDelay: "2.55s" }}>
            结构化经历库打底,每段经历可存多种写法。为每个岗位挑选组合、实时预览、导出
            PDF——AI 改写用你自己的 DeepSeek Key。
          </p>

          <div className="hero-fade-up mt-6 flex flex-wrap items-center justify-center gap-4" style={{ animationDelay: "2.7s" }}>
            <EnterSystemButton className="inline-flex h-11 items-center rounded-xl bg-signal px-7 text-[15px] font-medium text-white shadow-[0_6px_20px_rgba(124,92,252,0.4)] transition-all hover:bg-signal-deep">
              开始使用
            </EnterSystemButton>
            <a
              href="#features"
              className="inline-flex items-center gap-2 text-[14px] font-medium text-signal transition-opacity hover:opacity-80"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-signal-soft">
                <ArrowDown size={13} strokeWidth={2.5} />
              </span>
              看看怎么用
            </a>
          </div>
        </div>

        {/* device stage fills the rest of the first screen */}
        <div className="mt-8 w-full flex-1 md:mt-10">
          <HeroMockup />
        </div>
      </div>
    </section>
  );
}
