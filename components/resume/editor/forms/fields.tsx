"use client";

import { Plus, Trash2, X, Sparkles, GripVertical } from "lucide-react";
import { useState } from "react";
import clsx from "clsx";
import { bulletText, isPlainBullet, setBulletPlain, toggleBulletPlain } from "@/lib/resume/bullet-lines";
import { RichTextInput } from "./RichTextInput";

/** Shared chrome: always editable white; filled = stronger border + ink text. */
export function fieldClass(filled: boolean, multiline = false) {
  return clsx(
    "w-full rounded-lg border bg-white px-3 text-[13px] outline-none transition-[border-color,box-shadow] focus:border-signal/60 focus:text-ink focus:ring-[3px] focus:ring-signal/10",
    multiline ? "resize-y py-2.5 leading-relaxed" : "h-10",
    filled
      ? "border-[#D5D9DF] text-ink"
      : "border-line text-ink placeholder:text-ink-muted"
  );
}

export function TextField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}) {
  const filled = value.trim().length > 0;
  // Non-text types stay native inputs (no WYSIWYG).
  if (type !== "text") {
    return (
      <label className="block">
        <span
          className={clsx(
            "mb-1.5 block text-[12px] font-medium",
            filled ? "text-ink" : "text-ink-muted"
          )}
        >
          {label}
        </span>
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={fieldClass(filled)}
        />
      </label>
    );
  }
  return (
    <label className="block">
      <span
        className={clsx(
          "mb-1.5 block text-[12px] font-medium",
          filled ? "text-ink" : "text-ink-muted"
        )}
      >
        {label}
      </span>
      <RichTextInput
        value={value}
        onChange={onChange}
        placeholder={placeholder}
      />
    </label>
  );
}

export function TextAreaField({
  label,
  value,
  onChange,
  placeholder,
  rows = 4,
}: {
  label?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
}) {
  const filled = value.trim().length > 0;
  return (
    <label className="block">
      {label && (
        <span
          className={clsx(
            "mb-1.5 block text-[12px] font-medium",
            filled ? "text-ink" : "text-ink-muted"
          )}
        >
          {label}
        </span>
      )}
      <RichTextInput
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        multiline
        rows={rows}
      />
    </label>
  );
}

/** Wrapper for a repeatable entry with a remove button and index label. */
export function EntryCard({
  label,
  onRemove,
  children,
  reorderable = false,
  isDragging = false,
  isDragOver = false,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}: {
  label: string;
  onRemove: () => void;
  children: React.ReactNode;
  reorderable?: boolean;
  isDragging?: boolean;
  isDragOver?: boolean;
  onDragStart?: (event: React.DragEvent<HTMLDivElement>) => void;
  onDragOver?: (event: React.DragEvent<HTMLDivElement>) => void;
  onDrop?: (event: React.DragEvent<HTMLDivElement>) => void;
  onDragEnd?: () => void;
}) {
  const [dragEnabled, setDragEnabled] = useState(false);

  return (
    <div
      draggable={reorderable && dragEnabled}
      onDragStart={reorderable ? onDragStart : undefined}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragEnd={() => {
        setDragEnabled(false);
        onDragEnd?.();
      }}
      className={clsx(
        "rounded-2xl border border-ink-soft/10 bg-fog-soft/40 p-4 transition-all",
        isDragging && "opacity-40 scale-[0.99]",
        isDragOver && "border-ink/25 ring-2 ring-ink/10"
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          {reorderable ? (
            <button
              type="button"
              aria-label="拖动排序"
              className="flex h-7 w-7 shrink-0 cursor-grab items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-white hover:text-ink active:cursor-grabbing"
              onMouseDown={() => setDragEnabled(true)}
              onMouseUp={() => setDragEnabled(false)}
              onMouseLeave={() => {
                if (!isDragging) setDragEnabled(false);
              }}
            >
              <GripVertical size={14} strokeWidth={2} />
            </button>
          ) : null}
          <span className="text-[12px] font-medium text-ink-soft">{label}</span>
        </div>
        <button
          type="button"
          onClick={onRemove}
          aria-label="删除"
          className="flex h-7 w-7 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-white hover:text-red-500"
        >
          <Trash2 size={14} strokeWidth={2} />
        </button>
      </div>
      {children}
    </div>
  );
}

export function AddButton({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-dashed border-ink-soft/20 py-2.5 text-[12px] text-ink-soft transition-colors hover:border-ink-soft/40 hover:bg-white/60 hover:text-ink"
    >
      <Plus size={14} strokeWidth={2} />
      {label}
    </button>
  );
}

/** Optional auto-wrapping entry summary with optional AI trigger (Task 6 wires AI). */
export function SummaryField({
  label = "总结句",
  value,
  onChange,
  aiOpen,
  onToggleAI,
}: {
  label?: string;
  value: string;
  onChange: (next: string) => void;
  aiOpen?: boolean;
  onToggleAI?: () => void;
}) {
  const filled = value.trim().length > 0;
  return (
    <div>
      <span
        className={clsx(
          "mb-1 block text-[12px] font-medium",
          filled ? "text-ink" : "text-ink-muted"
        )}
      >
        {label}
      </span>
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <RichTextInput
            value={value}
            onChange={onChange}
            placeholder="一句概括（可选）"
            multiline
            rows={2}
            allowLineBreaks={false}
          />
        </div>
        {onToggleAI && (
          <button
            type="button"
            onClick={onToggleAI}
            aria-label="AI 优化总结句"
            className={clsx(
              "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-accent-ai transition-colors hover:bg-accent-ai/10",
              aiOpen && "bg-accent-ai/15 ring-2 ring-accent-ai/20"
            )}
          >
            <Sparkles size={14} strokeWidth={2} />
          </button>
        )}
      </div>
    </div>
  );
}

export function reorderBullets(bullets: string[], from: number, to: number): string[] {
  if (from === to || from < 0 || to < 0 || from >= bullets.length || to >= bullets.length) return bullets;
  const next = [...bullets];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/** Editable list of bullet lines, each with add/remove and optional AI trigger. */
export function BulletList({
  label,
  bullets,
  onChange,
  entryIndex,
  sectionId,
  bulletAIOpen,
  onToggleBulletAI,
}: {
  label?: string;
  bullets: string[];
  onChange: (next: string[]) => void;
  entryIndex?: number;
  sectionId?: "work" | "project" | "education";
  bulletAIOpen?: { entryIndex: number; bulletIndex: number } | null;
  onToggleBulletAI?: (entryIndex: number, bulletIndex: number) => void;
}) {
  const update = (i: number, v: string) => {
    const next = [...bullets];
    next[i] = setBulletPlain(v, isPlainBullet(bullets[i] ?? ""));
    onChange(next);
  };
  const toggleMarker = (i: number) => {
    const next = [...bullets];
    next[i] = toggleBulletPlain(next[i] ?? "");
    onChange(next);
  };
  const add = () => onChange([...bullets, ""]);
  const remove = (i: number) => onChange(bullets.filter((_, idx) => idx !== i));
  const [dragging, setDragging] = useState<number | null>(null);
  const [dragReady, setDragReady] = useState<number | null>(null);
  const move = (from: number, to: number) => onChange(reorderBullets(bullets, from, to));

  return (
    <div>
      {label && (
        <span className="mb-1 block text-[12px] font-medium text-ink-soft">
          {label}
        </span>
      )}
      <div className="space-y-1.5">
        {bullets.map((b, i) => (
            <div
              key={i}
              className={clsx("space-y-1.5 rounded-lg", dragging === i && "opacity-40")}
              draggable={dragReady === i}
              onDragStart={() => setDragging(i)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => {
                if (dragging !== null) move(dragging, i);
                setDragging(null);
                setDragReady(null);
              }}
              onDragEnd={() => {
                setDragging(null);
                setDragReady(null);
              }}
            >
              <div className="flex items-start gap-2">
                <button
                  type="button"
                  aria-label="拖动调整顺序"
                  onMouseDown={() => setDragReady(i)}
                  onMouseUp={() => setDragReady(null)}
                  onBlur={() => setDragReady(null)}
                  className="mt-1 flex h-8 w-4 shrink-0 cursor-grab items-center justify-center rounded text-ink-muted/60 transition-colors hover:bg-fog-soft hover:text-ink-muted active:cursor-grabbing"
                >
                  <GripVertical size={13} strokeWidth={2} />
                </button>
                <button
                  type="button"
                  onClick={() => toggleMarker(i)}
                  aria-label="切换要点圆点"
                  aria-pressed={!isPlainBullet(b)}
                  title={isPlainBullet(b) ? "当前无圆点，点击恢复圆点" : "当前有圆点，点击去掉圆点"}
                  className={clsx(
                    "mt-1 flex h-8 w-4 shrink-0 items-center justify-center rounded transition-colors hover:bg-fog-soft",
                    isPlainBullet(b) ? "text-ink-muted/40" : "text-ink-muted"
                  )}
                >
                  •
                </button>
                <div className="min-w-0 flex-1">
                  <RichTextInput
                    value={bulletText(b)}
                    onChange={(next) => update(i, next)}
                    placeholder="一条成就或职责描述"
                    multiline
                    rows={2}
                  />
                </div>
                {onToggleBulletAI && entryIndex !== undefined && sectionId && (
                  <button
                    type="button"
                    onClick={() => onToggleBulletAI(entryIndex, i)}
                    aria-label="AI 优化此条"
                    className={clsx(
                      "mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-accent-ai transition-colors hover:bg-accent-ai/10",
                      bulletAIOpen?.entryIndex === entryIndex &&
                        bulletAIOpen?.bulletIndex === i &&
                        "bg-accent-ai/15 ring-2 ring-accent-ai/20"
                    )}
                  >
                    <Sparkles size={14} strokeWidth={2} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => remove(i)}
                  aria-label="删除"
                  className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-fog-soft hover:text-red-500"
                >
                  <X size={14} strokeWidth={2} />
                </button>
              </div>
            </div>
          ))}
      </div>
      <button
        type="button"
        onClick={add}
        className="mt-2 flex items-center gap-1 text-[12px] text-ink-soft transition-colors hover:text-ink"
      >
        <Plus size={13} strokeWidth={2} />
        添加一条
      </button>
    </div>
  );
}

export function splitTagInput(value: string): string[] {
  return value
    .split(/[，,、;；\n]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

/** Tag/chip input: type + Enter to add, click X to remove. */
export function TagInput({
  label,
  tags,
  onChange,
  placeholder = "输入后回车，或用逗号分隔多个",
}: {
  label?: string;
  tags: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState("");

  const commit = () => {
    const additions = splitTagInput(draft);
    if (!additions.length) return;
    const known = new Set(tags);
    const merged = [...tags];
    for (const item of additions) {
      if (known.has(item)) continue;
      known.add(item);
      merged.push(item);
    }
    if (merged.length !== tags.length) onChange(merged);
    setDraft("");
  };

  return (
    <div>
      {label && (
        <span className="mb-1 block text-[12px] font-medium text-ink-soft">
          {label}
        </span>
      )}
      <div
        className={clsx(
          "flex flex-wrap items-center gap-1.5 rounded-xl border bg-white p-2.5 transition-colors focus-within:border-ink-soft/30 focus-within:ring-2 focus-within:ring-ink/5",
          tags.length > 0 ? "border-ink-soft/25" : "border-ink-soft/10"
        )}
      >
        {tags.map((tag) => (
          <span
            key={tag}
            className="flex items-center gap-1 rounded-full bg-fog-soft px-2.5 py-0.5 text-[12px] font-medium text-ink"
          >
            {tag}
            <button
              type="button"
              onClick={() => onChange(tags.filter((t) => t !== tag))}
              aria-label={`删除 ${tag}`}
              className="text-ink-muted hover:text-ink"
            >
              <X size={12} strokeWidth={2.5} />
            </button>
          </span>
        ))}
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commit();
            } else if (e.key === "Backspace" && !draft && tags.length) {
              onChange(tags.slice(0, -1));
            }
          }}
          onBlur={commit}
          placeholder={tags.length ? "" : placeholder}
          className="min-w-[120px] flex-1 bg-transparent px-1 text-[13px] text-ink outline-none placeholder:text-ink-muted/75"
        />
      </div>
    </div>
  );
}
