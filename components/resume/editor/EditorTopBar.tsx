"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft, FileText, Check, Download, Loader2, Pencil } from "lucide-react";
import { isCloudSyncEnabled } from "@/lib/storage/mode";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export type SaveState = "saving" | "saved" | "local" | "error" | "unsaved";

export function EditorTopBar({
  title,
  saveState = "local",
  onTitleChange,
  onExportPdf,
  onRetrySave,
  exportingPdf = false,
  actions,
}: {
  actions?: ReactNode;
  title: string;
  saveState?: SaveState;
  onTitleChange?: (title: string) => void;
  onExportPdf?: () => void;
  onRetrySave?: () => void;
  exportingPdf?: boolean;
}) {
  const cloudConfigured = isCloudSyncEnabled() && isSupabaseConfigured;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(title);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!editing) setDraft(title);
  }, [title, editing]);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  const commitTitle = () => {
    const next = draft.trim() || "未命名简历";
    setDraft(next);
    onTitleChange?.(next);
    setEditing(false);
  };

  return (
    <header className="glass-surface no-print flex h-14 shrink-0 items-center gap-1.5 border-b px-2 sm:gap-3 sm:px-5">
      <Link
        href="/dashboard"
        aria-label="返回"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-fog-soft hover:text-ink"
      >
        <ChevronLeft size={18} strokeWidth={2} />
      </Link>

      <span className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-signal to-[#9D8BFF] text-white shadow-[0_4px_10px_rgba(124,92,252,0.4)] sm:flex">
        <FileText size={13} strokeWidth={2.5} />
      </span>

      {editing ? (
        <input
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commitTitle}
          onKeyDown={(e) => {
            if (e.key === "Enter") commitTitle();
            if (e.key === "Escape") {
              setDraft(title);
              setEditing(false);
            }
          }}
          className="solid-control h-8 min-w-0 max-w-[280px] flex-1 rounded-lg px-3 text-[15px] font-medium tracking-tight text-ink outline-none focus:ring-2 focus:ring-landing-cta/15"
          aria-label="简历标题"
        />
      ) : (
        <button
          type="button"
          onClick={() => onTitleChange && setEditing(true)}
          className="group flex min-w-0 max-w-[280px] items-center gap-1.5 rounded-full px-1 py-0.5 text-left transition-colors hover:bg-fog-soft/60"
          title={onTitleChange ? "点击修改简历标题" : undefined}
        >
          <span className="truncate text-[15px] font-medium tracking-tight text-ink">
            {title}
          </span>
          {onTitleChange ? (
            <Pencil
              size={13}
              strokeWidth={2}
              className="shrink-0 text-ink-muted transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100"
            />
          ) : null}
        </button>
      )}

      {actions ? null : saveState === "saving" ? (
        <span role="status" className="ml-1 flex shrink-0 items-center gap-1.5 rounded-full bg-fog-soft/80 px-2.5 py-1 text-[11px] text-ink-muted">
          <Loader2 size={12} strokeWidth={2} className="animate-spin" />
          保存中…
        </span>
      ) : saveState === "error" || saveState === "unsaved" ? (
        <button
          type="button"
          onClick={onRetrySave}
          title={saveState === "error" ? "改动已存在本机，但没能同步到云端，可能是网络断开或登录过期。" : "改动没能保存：本机存储不可用，云端也未写入。请检查网络或浏览器存储空间。"}
          className="ml-1 flex shrink-0 items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-[11px] text-red-600 transition-colors hover:bg-red-100"
        >
          <span className="h-2 w-2 rounded-full bg-red-500" />
          {saveState === "error" ? "云端同步失败，已存本机" : "保存失败"} · 点击重试
        </button>
      ) : (
        <span role="status" className="ml-1 flex shrink-0 items-center gap-1.5 rounded-full bg-fog-soft/80 px-2.5 py-1 text-[11px] text-ink-muted">
          <Check size={12} strokeWidth={2.5} className="text-accent-green" />
          {saveState === "saved" && cloudConfigured ? "已保存，已同步到云端" : "已保存在本机"}
        </span>
      )}
      <div className="ml-auto flex shrink-0 items-center gap-2">
        {actions ?? <button
          type="button"
          onClick={onExportPdf}
          disabled={exportingPdf}
          className="flex items-center gap-1.5 rounded-lg bg-signal px-2.5 py-2 text-[13px] font-medium text-white shadow-[0_4px_14px_rgba(124,92,252,0.35)] transition-all hover:bg-signal-deep disabled:opacity-60 sm:px-4"
        >
          {exportingPdf ? (
            <Loader2 size={15} strokeWidth={2} className="animate-spin" />
          ) : (
            <Download size={15} strokeWidth={2} />
          )}
          {exportingPdf ? "生成中…" : "下载 PDF"}
        </button>}
      </div>
    </header>
  );
}
