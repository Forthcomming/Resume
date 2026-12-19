import Link from "next/link";
import { Briefcase, FileText, LayoutGrid, Settings, LogOut } from "lucide-react";
import clsx from "clsx";
import { LANDING_INTRO_HREF } from "@/lib/auth/entered-cookie";

interface NavItem {
  label: string;
  href: string;
  icon: typeof LayoutGrid;
}

const navItems: NavItem[] = [
  { label: "我的简历", href: "/dashboard", icon: LayoutGrid },
  { label: "我的经历", href: "/experiences", icon: Briefcase },
  { label: "设置", href: "/settings", icon: Settings },
];

export function TopNav({
  activeHref = "/dashboard",
}: {
  activeHref?: string;
}) {
  return (
    <header className="glass-surface sticky top-0 z-50 h-[52px] border-b">
      <div className="relative mx-auto flex h-full max-w-content items-center gap-2 px-3 sm:px-6">
        <Link href={LANDING_INTRO_HREF} aria-label="ResumeKit 首页" className="flex shrink-0 items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-signal to-[#9D8BFF] text-white shadow-[0_4px_10px_rgba(124,92,252,0.35)]">
            <FileText size={14} strokeWidth={2.5} />
          </span>
          <span className="hidden text-[15px] font-semibold tracking-tight text-ink sm:inline">
            ResumeKit
          </span>
        </Link>

        <nav aria-label="主导航" className="flex items-center gap-1 sm:absolute sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item.href === activeHref;
            return (
              <Link
                key={item.label}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={clsx(
                  "flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-1.5 text-[13px] transition-colors sm:px-3",
                  active
                    ? "bg-signal-soft font-medium text-signal-ink"
                    : "text-ink-soft hover:bg-fog-soft hover:text-ink"
                )}
              >
                <Icon size={14} strokeWidth={2} className="hidden sm:block" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto">
          <button
            type="button"
            className="flex items-center gap-1.5 whitespace-nowrap text-[13px] text-ink-soft transition-colors hover:text-ink"
          >
            <LogOut size={14} strokeWidth={2} />
            退出
          </button>
        </div>
      </div>
    </header>
  );
}
