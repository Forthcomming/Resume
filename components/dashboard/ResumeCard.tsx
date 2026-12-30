"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileText, MoreHorizontal, Pencil, Sparkles, Trash2 } from "lucide-react";
import type { Resume } from "@/types/resume";
import { JobDialog } from "@/components/resume/tailor/JobDialog";
import { DEMO_USER_ID } from "@/lib/resume/schema";
import { removeLocalResume, upsertLocalResume } from "@/lib/resume/local-storage";
import {
  deleteResumeAction,
  updateResumeTitleAction,
} from "@/app/resume/[id]/actions";

function formatUpdatedAt(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;

  const pad = (n: number) => String(n).padStart(2, "0");
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;

  const isSameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);

  if (isSameDay(d, now)) return `今天 ${time}`;
  if (isSameDay(d, yesterday)) return `昨天 ${time}`;

  const y = d.getFullYear();
  const m = pad(d.getMonth() + 1);
  const day = pad(d.getDate());
  return `${y}-${m}-${day} ${time}`;
}

export function ResumeCard({
  resume,
  localOnly = false,
  onDeleted,
}: {
  resume: Resume;
  localOnly?: boolean;
  onDeleted?: (id: string) => void;
}) {
  const router = useRouter();
  const menuRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [draftTitle, setDraftTitle] = useState(resume.title);
  const [busy, setBusy] = useState(false);

  const href = localOnly
    ? `/resume/${resume.id}?title=${encodeURIComponent(resume.title)}`
    : `/resume/${resume.id}`;
  const [tailoring, setTailoring] = useState(false);
  const [jobError, setJobError] = useState("");

  useEffect(() => {
    setDraftTitle(resume.title);
  }, [resume.title]);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    return () => window.removeEventListener("pointerdown", onPointerDown);
  }, [menuOpen]);

  const handleRename = async () => {
    const next = draftTitle.trim() || "未命名简历";
    if (next === resume.title) {
      setRenaming(false);
      return;
    }
    setBusy(true);
    try {
      upsertLocalResume({ id: resume.id, title: next });
      if (!localOnly) {
        await updateResumeTitleAction(resume.id, next);
      }
      setRenaming(false);
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setBusy(true);
    setConfirmDelete(false);
    setMenuOpen(false);
    try {
      removeLocalResume(resume.id);
      onDeleted?.(resume.id);
      if (!localOnly) {
        await deleteResumeAction(resume.id);
      }
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="group relative">
      <Link
        href={href}
        className="glass-panel flex min-h-[200px] flex-col overflow-hidden rounded-[18px] shadow-card transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-card-hover"
      >
        <div aria-hidden className="desk-grid relative h-28 shrink-0 overflow-hidden border-b border-line">
          <div className="absolute left-1/2 top-5 w-24 -translate-x-1/2 -rotate-1 rounded-[2px] bg-white px-2.5 pb-6 pt-2.5 shadow-paper transition-transform duration-200 group-hover:rotate-0 group-hover:scale-105">
            <p className="truncate text-center text-[7px] font-semibold text-ink">{resume.title}</p>
            <div className="mt-1 h-px bg-ink/60" />
            <div className="mt-1.5 h-1 w-3/4 rounded-full bg-fog-deep" />
            <div className="mt-1 h-1 w-full rounded-full bg-fog" />
            <div className="mt-1 h-1 w-2/3 rounded-full bg-fog" />
          </div>
        </div>

        <h3 className="flex items-center gap-1.5 px-4 pr-10 pt-3 text-[14px] font-medium leading-snug text-ink">
          <FileText size={14} strokeWidth={2} className="shrink-0 text-ink-muted transition-colors group-hover:text-signal" />
          <span className="truncate">{resume.title}</span>
        </h3>

        {resume.userId === DEMO_USER_ID ? (
          <span className="mx-4 mt-2 self-start rounded-pill bg-fog-soft px-2 py-0.5 text-[11px] font-medium text-ink-soft">
            示例简历
          </span>
        ) : null}

        <p className="mt-auto px-4 pb-3.5 pt-1 text-[12px] text-ink-muted">
          更新于 {formatUpdatedAt(resume.updatedAt)}
        </p>
      </Link>

      <div ref={menuRef} className="absolute right-2 top-2 z-10">
        <button
          type="button"
          disabled={busy}
          aria-label="简历操作"
          aria-expanded={menuOpen}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setMenuOpen((v) => !v);
          }}
          className="glass-control flex h-8 w-8 items-center justify-center rounded-lg text-ink-soft shadow-glass opacity-100 transition-opacity hover:text-ink disabled:opacity-50 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
        >
          <MoreHorizontal size={16} strokeWidth={2} />
        </button>

        {menuOpen ? (
          <div
            role="menu"
            className="glass-control absolute right-0 mt-1 w-36 overflow-hidden rounded-xl py-1"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => { setMenuOpen(false); setJobError(""); setTailoring(true); }}
              className="flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] text-ink hover:bg-fog-soft"
            >
              <Sparkles size={14} strokeWidth={2} />
              AI 按 JD 定制
            </button>
            <button
              type="button"
              role="menuitem"
              disabled={busy}
              onClick={() => {
                setMenuOpen(false);
                setDraftTitle(resume.title);
                setRenaming(true);
              }}
              className="flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] text-ink hover:bg-fog-soft"
            >
              <Pencil size={14} strokeWidth={2} />
              重命名
            </button>
            <button
              type="button"
              role="menuitem"
              disabled={busy}
              onClick={() => {
                setMenuOpen(false);
                setConfirmDelete(true);
              }}
              className="flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] text-red-600 hover:bg-red-50"
            >
              <Trash2 size={14} strokeWidth={2} />
              删除
            </button>
          </div>
        ) : null}
      </div>

      {tailoring && <JobDialog error={jobError} onClose={() => setTailoring(false)} onSubmit={job => {
        try {
          sessionStorage.setItem(`jd-prefill:${resume.id}`, JSON.stringify(job));
        } catch {
          setJobError("无法暂存岗位信息，请检查浏览器存储空间");
          return;
        }
        setTailoring(false);
        router.push(`/resume/${resume.id}/tailor?title=${encodeURIComponent(resume.title)}`);
      }} />}
      {renaming ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          onClick={() => !busy && setRenaming(false)}
        >
          <div className="absolute inset-0 bg-ink/40 backdrop-blur-sm" />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={`rename-resume-${resume.id}`}
            className="glass-panel relative w-full max-w-sm rounded-[20px] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h2
              id={`rename-resume-${resume.id}`}
              className="text-[16px] font-semibold text-ink"
            >
              重命名简历
            </h2>
            <input
              autoFocus
              value={draftTitle}
              disabled={busy}
              onChange={(e) => setDraftTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void handleRename();
                if (e.key === "Escape") setRenaming(false);
              }}
              className="glass-control mt-3 h-10 w-full rounded-xl px-3.5 text-[13px] text-ink outline-none focus:ring-2 focus:ring-signal/15"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => setRenaming(false)}
                className="h-9 rounded-lg px-4 text-[13px] font-medium text-ink-muted hover:bg-fog-soft hover:text-ink"
              >
                取消
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleRename()}
                className="h-9 rounded-lg bg-signal px-4 text-[13px] font-medium text-white hover:opacity-90 disabled:opacity-50"
              >
                保存
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {confirmDelete ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          onClick={() => !busy && setConfirmDelete(false)}
        >
          <div className="absolute inset-0 bg-ink/40 backdrop-blur-sm" />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={`delete-resume-${resume.id}`}
            className="glass-panel relative w-full max-w-sm rounded-[20px] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h2
              id={`delete-resume-${resume.id}`}
              className="text-[16px] font-semibold text-ink"
            >
              删除简历
            </h2>
            <p className="mt-2 text-[13px] leading-relaxed text-ink-muted">
              确定删除「{resume.title}」？此操作不可恢复。
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmDelete(false)}
                className="h-9 rounded-lg px-4 text-[13px] font-medium text-ink-muted hover:bg-fog-soft hover:text-ink"
              >
                取消
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleDelete()}
                className="h-9 rounded-lg bg-red-600 px-4 text-[13px] font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                删除
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
