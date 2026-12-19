import { FileText } from "lucide-react";
import { Link } from "react-router-dom";

export function Brand() {
  return (
    <Link to="/" className="flex items-center gap-2.5 text-ink">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-white shadow-card">
        <FileText size={17} strokeWidth={2.4} />
      </span>
      <span className="text-[17px] font-semibold tracking-tight">ResumeKit</span>
    </Link>
  );
}
