import Link from "next/link";
import { FileText } from "lucide-react";
import { FOOTER_LINKS } from "./constants";

export function LandingFooter() {
  return (
    <footer className="bg-landing-ink text-white">
      <div className="mx-auto max-w-content px-6 py-14">
        <div className="flex flex-col gap-10 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-xs">
            <Link href="/" className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-white/10 text-white">
                <FileText size={14} strokeWidth={2.5} />
              </span>
              <span className="text-[15px] font-semibold tracking-tight">
                ResumeKit
              </span>
            </Link>
            <p className="mt-4 text-[13px] leading-relaxed text-slate-400">
              模块化简历工具 — 一份经历库，多种写法，为每个岗位定向组合。
            </p>
          </div>

          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {FOOTER_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="text-[13px] text-slate-400 transition-colors hover:text-slate-200"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-12 border-t border-white/10 pt-6">
          <p className="text-[12px] text-slate-500">
            © {new Date().getFullYear()} ResumeKit. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
