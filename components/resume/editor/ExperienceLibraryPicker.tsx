"use client";

import { useState } from "react";
import Link from "next/link";
import { Briefcase, Plus } from "lucide-react";
import clsx from "clsx";
import { formatDateRange } from "@/lib/resume/date-display";
import { attachLibraryExperience, defaultExperienceVersion, listExperiences } from "@/lib/resume/experience-library";
import { mergeSharedLibraryPreferIncoming, type SharedSectionLibrary } from "@/lib/resume/shared-library";
import { readLocalSharedLibrary } from "@/lib/resume/shared-library-storage";
import type { EntrySectionId, SectionSubVersionsStore } from "@/lib/resume/versions";

export function ExperienceLibraryPicker({ section, store, initialLibrary, updateStore, onSwitched }: {
  section: EntrySectionId;
  store: SectionSubVersionsStore;
  initialLibrary: SharedSectionLibrary | null;
  updateStore: (updater: (store: SectionSubVersionsStore) => SectionSubVersionsStore) => void;
  onSwitched: (message: string, undo: () => void) => void;
}) {
  const [library, setLibrary] = useState<SharedSectionLibrary | null>(null);
  const [query, setQuery] = useState("");
  const open = Boolean(library);
  const term = query.trim().toLowerCase();
  const allForSection = library ? listExperiences(library).filter((entry) => entry.section === section) : [];
  const available = allForSection.filter((entry) => !store.entrySections[section].entries[entry.id]?.enabled);
  const choices = available.filter((entry) => [entry.label, ...entry.versions.map(({ role }) => role)].some((value) => value.toLowerCase().includes(term)));

  const toggle = () => {
    if (library) { setLibrary(null); return; }
    const local = readLocalSharedLibrary();
    setLibrary(initialLibrary ? mergeSharedLibraryPreferIncoming(initialLibrary, local) : local);
    setQuery("");
  };

  const insert = (entry: (typeof available)[number]) => {
    if (!library) return;
    const version = defaultExperienceVersion(entry.versions);
    if (!version) return;
    const before = store.entrySections[section];
    const allBullets = (version.content.bullets ?? []).map((_, index) => index);
    const label = entry.label || version.role || "未命名经历";
    updateStore((current) => attachLibraryExperience(current, library, section, entry.id, version.id, allBullets));
    onSwitched(`已添加「${label}」`, () =>
      updateStore((value) => ({
        ...value,
        entrySections: { ...value.entrySections, [section]: before },
      }))
    );
  };

  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        onClick={toggle}
        className={clsx(
          "flex h-9 flex-1 items-center justify-center gap-1.5 rounded-[10px] border-[1.5px] text-[12px] font-medium transition-colors",
          open
            ? "border-solid border-signal bg-white text-signal"
            : "border-dashed border-[#C9C2E8] text-ink-soft hover:border-signal hover:bg-white hover:text-signal"
        )}
      >
        <Briefcase size={14} />从我的经历添加
      </button>
      {library && (
        <div className="order-last basis-full space-y-2 rounded-lg border border-line bg-white p-3" role="region" aria-label="从我的经历选择">
          {allForSection.length === 0 ? (
            <p className="py-2 text-center text-xs text-ink-muted">
              经历库里还没有这个板块的经历。<Link href="/experiences" className="text-landing-cta underline underline-offset-2">先去「我的经历」整理</Link>
            </p>
          ) : available.length === 0 ? (
            <p className="py-2 text-center text-xs text-ink-muted">这个板块的经历都加进来了。</p>
          ) : (
            <>
              {available.length > 5 && (
                <input value={query} onChange={(event) => setQuery(event.target.value)} aria-label="搜索可添加经历" placeholder="搜索公司、项目或角色" className="glass-control w-full rounded-xl px-3 py-2 text-xs" />
              )}
              <ul className="max-h-56 space-y-1.5 overflow-auto">
                {choices.map((entry) => {
                  const fullest = defaultExperienceVersion(entry.versions);
                  const bulletCount = (fullest?.content.bullets ?? fullest?.content.notes ?? []).length;
                  const role = fullest?.role ?? "";
                  const dates = formatDateRange(entry.startDate, entry.endDate);
                  return (
                    <li key={entry.id}>
                      <button type="button" onClick={() => insert(entry)} className="group flex w-full items-center gap-3 rounded-xl border border-line bg-white px-3 py-2.5 text-left transition-colors hover:border-signal/40 hover:bg-signal-soft/40">
                        <span className="min-w-0 flex-1">
                          <span className="flex items-baseline justify-between gap-2">
                            <span className="truncate text-sm font-medium text-ink">{entry.label || role || "未命名经历"}</span>
                            {dates.trim() ? <span className="shrink-0 text-[11px] text-ink-muted">{dates}</span> : null}
                          </span>
                          <span className="mt-0.5 block truncate text-xs text-ink-muted">
                            {[role, bulletCount ? `${bulletCount} 条要点` : "", entry.versions.length > 1 ? `${entry.versions.length} 种写法` : ""].filter(Boolean).join(" · ")}
                          </span>
                        </span>
                        <Plus size={14} className="shrink-0 text-ink-muted transition-colors group-hover:text-signal" />
                      </button>
                    </li>
                  );
                })}
              </ul>
              {choices.length === 0 && <p className="py-1 text-center text-xs text-ink-muted">没有找到匹配的经历。</p>}
            </>
          )}
        </div>
      )}
    </>
  );
}
