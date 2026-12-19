import { ArrowRight } from "lucide-react";
import { EnterSystemButton } from "@/components/settings/EnterSystemButton";

export function FinalCTASection() {
  return (
    <section className="px-6 py-16 md:py-24">
      <div data-reveal className="relative mx-auto max-w-content overflow-hidden rounded-[28px] bg-landing-dark px-8 py-16 text-center shadow-[0_32px_80px_rgba(42,29,94,0.35)] md:px-16 md:py-20">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 [background-image:radial-gradient(rgba(157,139,255,0.16)_1px,transparent_1px)] [background-size:20px_20px]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-signal/25 blur-[90px]"
        />
        <div className="relative">
          <h2 className="mx-auto max-w-xl text-[24px] font-bold leading-snug tracking-tight text-white md:text-[32px]">
            下一份简历,不用从头再写一遍。
          </h2>
          <p className="mx-auto mt-4 max-w-md text-[14px] leading-relaxed text-[#B8AEF0]">
            把经历存进库里,写好几种写法,剩下的只是挑选和组合。
          </p>
          <EnterSystemButton className="mt-8 inline-flex h-12 items-center gap-2 rounded-xl bg-signal px-7 text-[15px] font-medium text-white shadow-[0_8px_28px_rgba(124,92,252,0.5)] transition-all hover:bg-signal-deep">
            开始使用
            <ArrowRight size={16} strokeWidth={2.2} />
          </EnterSystemButton>
          <p className="mt-4 text-[13px] text-[#8f86b8]">
            可匿名开始;AI 功能需自备 DeepSeek API Key
          </p>
        </div>
      </div>
    </section>
  );
}
