"use client";

import { useState } from "react";
import { CheckCircle2, ChevronDown } from "lucide-react";
import clsx from "clsx";
import { FAQS } from "./constants";

const QUICK_FACTS = ["匿名即可开始", "AI 无需配置 Key", "可导出 PDF"] as const;

export function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="scroll-mt-20 px-6 py-12 md:py-20">
      <div className="mx-auto max-w-content">
        <div className="grid gap-8 md:grid-cols-[0.72fr_1.28fr] md:items-start md:gap-12">
          <div data-reveal className="text-center md:sticky md:top-24 md:text-left">
            <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-signal">
              FAQ
            </p>
            <h2 className="mt-3 text-[28px] font-bold tracking-tight text-landing-ink md:text-[36px]">
              常见问题解答
            </h2>
            <p className="mx-auto mt-4 max-w-md text-[14px] leading-relaxed text-landing-muted md:mx-0 md:text-[15px]">
              关于多版简历、AI 改写和数据安全，先把关键问题说清楚。
            </p>
            <p className="mt-5 text-[12px] font-medium text-landing-muted md:hidden">
              匿名即可开始 · AI 无需配置 Key · 可导出 PDF
            </p>
            <div className="mt-6 hidden flex-wrap gap-2 md:flex">
              {QUICK_FACTS.map((fact) => (
                <span
                  key={fact}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/70 px-3 py-1.5 text-[12px] font-medium text-landing-muted"
                >
                  <CheckCircle2 size={13} className="text-signal" strokeWidth={2.4} />
                  {fact}
                </span>
              ))}
            </div>
          </div>

          <div data-reveal className="solid-panel overflow-hidden rounded-landing shadow-landing">
            {FAQS.map((faq, i) => {
              const open = openIndex === i;
              return (
                <div
                  key={faq.question}
                  className={clsx(
                    i > 0 && "border-t border-slate-100"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setOpenIndex(open ? null : i)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left transition-colors hover:bg-[#FCFBFF] md:px-6"
                    aria-expanded={open}
                  >
                    <span className="text-[15px] font-medium leading-snug text-landing-ink">
                      {faq.question}
                    </span>
                    <span className={clsx(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-all duration-200",
                      open ? "bg-signal text-white" : "bg-fog-soft text-landing-muted"
                    )}>
                      <ChevronDown
                        size={15}
                        className={clsx(
                          "transition-transform duration-200",
                          open && "rotate-180"
                        )}
                      />
                    </span>
                  </button>
                  <div
                    className={clsx(
                      "grid transition-[grid-template-rows] duration-200",
                      open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                    )}
                  >
                    <div className="overflow-hidden">
                      <p className="px-5 pb-5 text-[14px] leading-relaxed text-landing-muted md:px-6">
                        {faq.answer}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
