"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, Info, Loader2, X } from "lucide-react";
import clsx from "clsx";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string | null;
  busy?: boolean;
  busyLabel?: string;
  tone?: "primary" | "danger";
  onConfirm?: () => void;
  onClose: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "确定",
  cancelLabel = "取消",
  busy = false,
  busyLabel = "确认中…",
  tone = "primary",
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const [mounted, setMounted] = useState(false);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      onClose();
    };
    document.addEventListener("keydown", onKeyDown, true);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open || !mounted) return null;

  const danger = tone === "danger";
  const Icon = danger ? AlertTriangle : Info;

  return createPortal(
    <div className="no-print fixed inset-0 z-[120] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="关闭"
        className="absolute inset-0 bg-ink/25 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        className="relative z-10 w-full max-w-[420px] overflow-hidden rounded-[20px] border border-white/80 bg-white shadow-[0_24px_64px_rgba(15,25,36,0.18),0_8px_24px_rgba(15,25,36,0.08)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start gap-3 px-5 pb-4 pt-5">
          <span
            className={clsx(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px]",
              danger ? "bg-red-50 text-red-500" : "bg-signal-soft text-signal"
            )}
          >
            <Icon size={17} strokeWidth={2} />
          </span>
          <div className="min-w-0 flex-1 pt-0.5">
            <h2 id={titleId} className="text-[15px] font-semibold tracking-tight text-ink">
              {title}
            </h2>
            {description ? (
              <div id={descriptionId} className="mt-2 text-[12px] leading-relaxed text-ink-muted">
                {description}
              </div>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="-mr-1 -mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-fog-soft hover:text-ink"
            aria-label="关闭"
          >
            <X size={15} />
          </button>
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-fog-soft/80 bg-fog-soft/35 px-5 py-3.5">
          {cancelLabel ? (
            <button
              type="button"
              onClick={onClose}
              className="rounded-full px-4 py-2 text-[12px] font-medium text-ink-soft transition-colors hover:bg-white hover:text-ink"
            >
              {cancelLabel}
            </button>
          ) : null}
          {onConfirm ? (
            <button
              type="button"
              onClick={onConfirm}
              disabled={busy}
              className={clsx(
                "flex items-center gap-1.5 rounded-full px-4 py-2 text-[12px] font-medium text-white transition-colors disabled:cursor-not-allowed disabled:opacity-70",
                danger ? "bg-red-500 hover:bg-red-600" : "bg-signal hover:bg-[#1A2D40]"
              )}
            >
              {busy ? <Loader2 size={13} className="animate-spin" /> : null}
              {busy ? busyLabel : confirmLabel}
            </button>
          ) : null}
        </div>
      </div>
    </div>,
    document.body
  );
}
