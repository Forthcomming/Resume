import Link from "next/link";
import { FileText } from "lucide-react";
import { NAV_LINKS } from "./constants";
import { EnterSystemButton } from "@/components/landing/EnterSystemButton";

export function LandingNav() {
  return (
    <header className="glass-surface sticky top-0 z-50">
      <div className="relative mx-auto flex h-14 max-w-content items-center px-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-signal to-[#9D8BFF] text-white shadow-[0_4px_10px_rgba(124,92,252,0.35)]">
            <FileText size={14} strokeWidth={2.5} />
          </span>
          <span className="text-[15px] font-semibold tracking-tight text-landing-ink">
            ResumeKit
          </span>
        </Link>

        <nav className="absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-md px-3 py-1.5 text-[13px] text-landing-muted transition-colors hover:text-landing-ink"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="ml-auto">
          <EnterSystemButton className="inline-flex h-9 items-center rounded-xl bg-signal px-4 text-[13px] font-medium text-white shadow-[0_4px_14px_rgba(124,92,252,0.35)] transition-all hover:bg-signal-deep">
            开始整理我的经历
          </EnterSystemButton>
        </div>
      </div>
    </header>
  );
}
