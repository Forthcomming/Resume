"use client";

import { Plus } from "lucide-react";
import { useNewResumeDialog } from "./NewResumeDialogProvider";

export function NewResumeCard() {
  const { open } = useNewResumeDialog();

  return (
    <button
      type="button"
      onClick={open}
      className="group flex min-h-[200px] flex-col items-center justify-center gap-2.5 rounded-[18px] border-[1.5px] border-dashed border-[#C9C2E8] bg-transparent text-center transition-[border-color,background-color] hover:border-signal hover:bg-signal-soft/40"
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-signal-soft text-signal transition-transform group-hover:scale-110">
        <Plus size={20} strokeWidth={2} />
      </span>
      <span className="text-[13px] font-medium text-ink-soft transition-colors group-hover:text-signal">
        新建简历
      </span>
      <span className="text-[11px] text-ink-muted">可勾选已有经历直接带入</span>
    </button>
  );
}
