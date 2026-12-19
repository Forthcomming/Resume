import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

export function FinalCTASection() {
  return (
    <section className="px-6 py-24">
      <div className="glass-panel mx-auto max-w-content rounded-landing bg-gradient-to-br from-sky-50/70 via-white/55 to-blue-50/70 px-16 py-16 text-center">
        <h2 className="mx-auto max-w-xl text-[32px] font-bold leading-snug tracking-tight text-landing-ink">不再重复修改同一份简历，开始精准定制每个岗位。</h2>
        <Link to="/dashboard" className="mt-8 inline-flex h-12 items-center gap-2 rounded-lg bg-landing-cta px-7 text-[15px] font-medium text-white transition-opacity hover:opacity-90">开始使用<ArrowRight size={16} strokeWidth={2.2} /></Link>
        <p className="mt-4 text-[13px] text-landing-muted">纯前端离线演示，无需注册或 API Key</p>
      </div>
    </section>
  );
}
