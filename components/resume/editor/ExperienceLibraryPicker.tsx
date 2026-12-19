"use client";

import { useState } from "react";
import Link from "next/link";
import { Briefcase, Plus } from "lucide-react";
import { formatDateRange } from "@/lib/resume/date-display";
import { attachLibraryExperience, defaultExperienceVersion, listExperiences } from "@/lib/resume/experience-library";
import { parseInlineBoldSegments } from "@/lib/resume/inline-bold";
import { mergeSharedLibraryPreferIncoming, type SharedSectionLibrary } from "@/lib/resume/shared-library";
import { readLocalSharedLibrary } from "@/lib/resume/shared-library-storage";
import type { EntrySectionId, SectionSubVersionsStore } from "@/lib/resume/versions";

export function ExperienceLibraryPicker({ section, store, initialLibrary, updateStore }: {
  section: EntrySectionId;
  store: SectionSubVersionsStore;
  initialLibrary: SharedSectionLibrary | null;
  updateStore: (updater: (store: SectionSubVersionsStore) => SectionSubVersionsStore) => void;
}) {
  const [library, setLibrary] = useState<SharedSectionLibrary | null>(null);
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [versionId, setVersionId] = useState("");
  const [selectedBullets, setSelectedBullets] = useState<number[]>([]);
  const term = query.trim().toLowerCase();
  const available = library ? listExperiences(library).filter((entry) => entry.section === section && !store.entrySections[section].entries[entry.id]?.enabled) : [];
  const choices = available.filter((entry) => [entry.label, ...entry.versions.map(({ role }) => role)].some((value) => value.toLowerCase().includes(term)));
  const selected = choices.find((entry) => entry.id === selectedId);
  const version = selected?.versions.find((item) => item.id === versionId);

  const selectVersion = (item: NonNullable<typeof version>) => {
    setVersionId(item.id);
    setSelectedBullets(item.content.bullets.map((_, index) => index));
  };
  const toggle = () => {
    if (library) { setLibrary(null); return; }
    const local = readLocalSharedLibrary();
    setLibrary(initialLibrary ? mergeSharedLibraryPreferIncoming(initialLibrary, local) : local);
    setQuery("");
    setSelectedId("");
  };

  return (
    <>
      <button type="button" aria-expanded={Boolean(library)} onClick={toggle} className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border border-line bg-white text-[12px] font-medium text-ink-soft transition-colors hover:border-[#D5D9DF] hover:text-ink aria-expanded:border-signal/40 aria-expanded:text-signal-ink">
        <Briefcase size={14} />从我的经历添加
      </button>
      {library && (
        <div className="order-last basis-full space-y-3 rounded-lg border border-line bg-white p-3" role="region" aria-label="从我的经历选择">
          {available.length > 0 ? (
            <>
              <input value={query} onChange={(event) => setQuery(event.target.value)} aria-label="搜索可添加经历" placeholder="搜索公司、项目或角色" className="glass-control w-full rounded-xl px-3 py-2 text-xs" />
              <ul className="max-h-44 space-y-1 overflow-auto">
                {choices.map((entry) => (
                  <li key={entry.id}>
                    <button type="button" aria-pressed={selectedId === entry.id} className="w-full rounded-lg px-2 py-2 text-left text-sm text-ink hover:bg-fog-soft aria-pressed:bg-fog-soft" onClick={() => {
                      setSelectedId(entry.id);
                      const current = store.entrySections[section].entries[entry.id]?.activeVersionId;
                      const next = entry.versions.find((item) => item.id === current) ?? defaultExperienceVersion(entry.versions);
                      if (next) selectVersion(next);
                    }}>
                      {entry.label || entry.versions.at(-1)?.role || "未命名经历"}
                      <span className="ml-2 text-xs text-ink-muted">{formatDateRange(entry.startDate, entry.endDate)}</span>
                    </button>
                  </li>
                ))}
              </ul>
              {choices.length === 0 && <p className="text-xs text-ink-muted">没有找到匹配的经历。</p>}
            </>
          ) : <p className="text-xs text-ink-muted">暂无可添加的经历。<Link href="/experiences" className="ml-1 text-landing-cta">打开我的经历</Link></p>}
          {selected && version && (
            <div className="space-y-2 border-t border-ink-soft/10 pt-3">
              {selected.versions.length > 1 && (
                <select aria-label="选择经历写法" value={versionId} className="glass-control w-full rounded-lg p-2 text-xs" onChange={(event) => {
                  const next = selected.versions.find((item) => item.id === event.target.value);
                  if (next) selectVersion(next);
                }}>
                  {selected.versions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              )}
              {version.content.bullets.length > 0 && (
                <fieldset className="space-y-1 text-xs text-ink-soft">
                  <legend className="mb-1 font-medium text-ink">选择要放入简历的要点</legend>
                  {version.content.bullets.map((bullet, index) => (
                    <label key={index} className="flex items-start gap-2 py-1">
                      <input type="checkbox" checked={selectedBullets.includes(index)} onChange={(event) => {
                        const checked = event.target.checked;
                        setSelectedBullets((current) => checked ? [...current, index] : current.filter((item) => item !== index));
                      }} />
                      <span>{parseInlineBoldSegments(bullet).map(({ value }) => value).join("")}</span>
                    </label>
                  ))}
                </fieldset>
              )}
              <button type="button" onClick={() => {
                updateStore((current) => attachLibraryExperience(current, library, section, selected.id, version.id, selectedBullets));
                setLibrary(null);
              }} className="flex items-center gap-1.5 rounded-xl bg-signal-soft px-3 py-2 text-xs font-medium text-signal"><Plus size={14} />添加到当前简历</button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
