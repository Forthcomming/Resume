"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Link2, Settings2, Unlink } from "lucide-react";
import clsx from "clsx";
import type { SectionSubVersion } from "@/lib/resume/versions";

export const PHRASING_HELP = "同一段经历可存多种写法，不同简历各选所需。";

/**
 * Compact 「current phrasing ▾」 button. The popover lists every phrasing for
 * quick switching; creation / rename / delete live behind 「管理写法…」.
 * Rendered through a portal because section cards clip overflow.
 */
export function PhrasingSwitcher({
  label,
  versions,
  activeVersionId,
  onSelect,
  onManage,
}: {
  label: string;
  versions: SectionSubVersion[];
  activeVersionId: string;
  onSelect: (versionId: string) => void;
  onManage: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<{ top: number; right: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const active = versions.find((version) => version.id === activeVersionId) ?? versions[0];

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (buttonRef.current?.contains(target) || popoverRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const onScroll = () => setOpen(false);
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onScroll);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onScroll);
    };
  }, [open]);

  if (!active) return null;

  const openPopover = () => {
    if (!open && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setPosition({ top: rect.bottom + 4, right: Math.max(8, window.innerWidth - rect.right) });
    }
    setOpen((value) => !value);
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}的写法，当前为「${active.name}」`}
        title={`写法：同一段内容可存多种写法，点这里切换`}
        onClick={openPopover}
        className="flex max-w-[10rem] items-center gap-1 rounded-full bg-fog px-2.5 py-1 text-[12px] font-medium text-signal-ink transition-colors hover:bg-fog-deep"
      >
        <span className="truncate">{active.name}</span>
        <ChevronDown size={13} className={clsx("shrink-0 transition-transform", open && "rotate-180")} />
      </button>
      {open && position
        ? createPortal(
            <div
              ref={popoverRef}
              role="listbox"
              aria-label={`${label}的写法`}
              style={{ top: position.top, right: position.right }}
              className="fixed z-[90] w-48 overflow-hidden rounded-xl border border-ink-soft/10 bg-white py-1 shadow-[0_12px_32px_rgba(15,25,36,0.16)]"
            >
              {versions.map((version) => {
                const isActive = version.id === activeVersionId;
                return (
                  <button
                    key={version.id}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onClick={() => {
                      if (!isActive) onSelect(version.id);
                      setOpen(false);
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] transition-colors hover:bg-fog-soft"
                  >
                    <span className="flex w-4 shrink-0 items-center justify-center">
                      {isActive ? <Check size={13} className="text-signal" /> : null}
                    </span>
                    <span className={clsx("min-w-0 flex-1 truncate", isActive ? "font-semibold text-ink" : "text-ink-soft")}>
                      {version.name}
                    </span>
                    {version.createdBy === "ai" ? (
                      <span className="rounded-full bg-accent-ai/10 px-1.5 py-px text-[10px] font-medium text-accent-ai">AI</span>
                    ) : null}
                  </button>
                );
              })}
              <div className="mt-1 border-t border-fog-soft pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onManage();
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] text-ink-soft transition-colors hover:bg-fog-soft"
                >
                  <Settings2 size={13} />
                  管理写法…
                </button>
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}

/** Always-visible pill while a phrasing is shared across resumes; full names live in the tooltip. */
export function SharedBadge({ usedBy }: { usedBy: { id: string; title: string }[] }) {
  if (usedBy.length === 0) return null;
  const names = usedBy.map(({ title }) => `「${title}」`).join("、");
  return (
    <span
      title={`这个写法被多份简历共用，在这里修改会同步到${names}`}
      className="flex shrink-0 items-center gap-1 rounded-full bg-signal-soft px-2 py-1 text-[11px] text-signal-ink"
    >
      <Link2 size={11} className="shrink-0 text-signal" />
      <span className="whitespace-nowrap">
        <span className="font-medium">共用</span> · 同步{usedBy.length}份
      </span>
    </span>
  );
}

/** Amber warning shown inside the expanded editing area while the active phrasing is shared. */
export function PhrasingSharedNotice({
  usedBy,
  onUnlink,
}: {
  usedBy: { id: string; title: string }[];
  onUnlink: () => void;
}) {
  if (usedBy.length === 0) return null;
  const names = usedBy.map(({ title }) => `「${title}」`).join("、");
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
      <p className="min-w-0 flex-1 text-amber-600">这个写法被多份简历共用，在这里修改会同步到{names}；只想改当前简历，请先取消共用。</p>
      <button
        type="button"
        onClick={onUnlink}
        className="flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-ink-soft transition-colors hover:bg-white hover:text-ink"
      >
        <Unlink size={12} />
        取消共用
      </button>
    </div>
  );
}

export function confirmUnlink(newName: string, usedBy: { title: string }[]): boolean {
  return window.confirm(
    `取消共用后，当前简历改用新写法「${newName}」，之后的修改不会影响${usedBy.map(({ title }) => `「${title}」`).join("、")}。\n原写法仍保留，可随时切回。`
  );
}

export function blockDeleteIfUsed(name: string, usedBy: { title: string }[]): boolean {
  if (usedBy.length === 0) return false;
  window.alert(`「${name}」正被${usedBy.map(({ title }) => `「${title}」`).join("、")}使用，不能删除。请先在那些简历切换到其他写法。`);
  return true;
}
