"use client";

import { useState } from "react";
import Link from "next/link";
import { FileText, Menu, X } from "lucide-react";
import { NAV_LINKS } from "./constants";
import { EnterSystemButton } from "@/components/landing/EnterSystemButton";

export function LandingNav() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="glass-surface sticky top-0 z-50">
      <div className="relative mx-auto flex h-14 max-w-content items-center px-6">
        <Link href="/" className="flex items-center gap-2" onClick={() => setMenuOpen(false)}>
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

        <div className="ml-auto flex items-center gap-2">
          <EnterSystemButton className="inline-flex h-9 items-center rounded-xl bg-signal px-3.5 text-[13px] font-medium text-white shadow-[0_4px_14px_rgba(124,92,252,0.35)] transition-all hover:bg-signal-deep md:px-4">
            <span className="hidden sm:inline">开始整理我的经历</span>
            <span className="sm:hidden">开始整理</span>
          </EnterSystemButton>
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "关闭导航菜单" : "打开导航菜单"}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-white/75 text-landing-ink shadow-sm transition-colors hover:bg-white md:hidden"
          >
            {menuOpen ? <X size={17} strokeWidth={2.2} /> : <Menu size={17} strokeWidth={2.2} />}
          </button>
        </div>
      </div>

      <div
        aria-hidden={!menuOpen}
        className={`bg-white/95 shadow-[0_18px_42px_rgba(42,29,94,0.12)] backdrop-blur-xl transition-opacity duration-200 md:hidden ${
          menuOpen ? "border-t border-white/70 opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <div className={`grid transition-[grid-template-rows] duration-200 ${menuOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
          <div className="overflow-hidden">
            <nav className="mx-auto flex max-w-content flex-col px-6 py-3">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  tabIndex={menuOpen ? 0 : -1}
                  className="rounded-xl px-3 py-3 text-[14px] font-medium text-landing-ink transition-colors hover:bg-fog-soft"
                >
                  {link.label}
                </a>
              ))}
            </nav>
          </div>
        </div>
      </div>
    </header>
  );
}
