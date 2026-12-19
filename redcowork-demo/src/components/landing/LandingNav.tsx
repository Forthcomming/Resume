import { FileText } from "lucide-react";
import { Link } from "react-router-dom";
import { NAV_LINKS } from "./constants";

export function LandingNav() {
  return (
    <header className="glass-surface sticky top-0 z-50">
      <div className="relative flex h-14 w-full items-center px-10">
        <Link to="/" className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-landing-cta text-white shadow-sm">
            <FileText size={14} strokeWidth={2.5} />
          </span>
          <span className="text-[15px] font-semibold tracking-tight text-landing-ink">ResumeKit</span>
        </Link>
        <nav className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-1">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.sectionId}
              to={`/?section=${link.sectionId}`}
              className="rounded-md px-3 py-1.5 text-[13px] text-landing-muted transition-colors hover:text-landing-ink"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto">
          <Link to="/dashboard" className="inline-flex h-9 items-center rounded-lg bg-landing-cta px-4 text-[13px] font-medium text-white transition-opacity hover:opacity-90">
            进入 Demo
          </Link>
        </div>
      </div>
    </header>
  );
}
