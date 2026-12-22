import { ArrowRight } from "lucide-react";
import { EnterSystemButton } from "@/components/landing/EnterSystemButton";

export function FinalCTASection() {
  return (
    <section className="px-6 py-12 md:py-20">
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
            好句子，不该用完就被埋进文件里。
          </h2>
          <p className="mx-auto mt-4 max-w-md text-[14px] leading-relaxed text-[#B8AEF0]">
            把经历和写法收在一处。下次投递，挑出来，微调，导出。
          </p>
          <EnterSystemButton className="group mt-8 inline-flex h-12 items-center gap-2 rounded-xl bg-signal px-7 text-[15px] font-medium text-white shadow-[0_8px_28px_rgba(124,92,252,0.5)] transition-all hover:-translate-y-0.5 hover:bg-signal-deep active:translate-y-0 active:scale-[0.98]">
            开始整理我的经历
            <ArrowRight size={16} strokeWidth={2.2} className="transition-transform duration-300 group-hover:translate-x-1" />
          </EnterSystemButton>
          <p className="mt-4 text-[13px] text-[#8f86b8]">
            匿名可用 · AI 无需配置 · 可导出 PDF
          </p>
        </div>
      </div>
    </section>
  );
}
