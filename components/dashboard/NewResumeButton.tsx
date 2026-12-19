"use client";

import { Plus } from "lucide-react";
import { useNewResumeDialog } from "./NewResumeDialogProvider";

export function NewResumeButton() {
  const { open } = useNewResumeDialog();

  return (
    <button
      type="button"
      onClick={open}
      className="flex shrink-0 items-center gap-1.5 rounded-lg bg-signal px-4 py-2.5 text-[13px] font-medium text-white shadow-[0_4px_14px_rgba(124,92,252,0.35)] transition-all hover:bg-signal-deep"
    >
      <Plus size={15} strokeWidth={2.5} />
      新建简历
    </button>
  );
}
