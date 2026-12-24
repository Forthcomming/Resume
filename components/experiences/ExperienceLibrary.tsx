"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Briefcase, ChevronRight, Folder, Plus, Search } from "lucide-react";
import { saveExperiencePatch } from "@/app/experiences/actions";
import { DateRangeField } from "@/components/resume/editor/forms/DateRangeField";
import { ProjectEntryFields, WorkEntryFields } from "@/components/resume/editor/forms/EntryFields";
import { formatDateRange } from "@/lib/resume/date-display";
import { addExperienceNotes, createExperiencePatch, defaultExperienceVersion, listExperiences, updateExperienceVersion } from "@/lib/resume/experience-library";
import { bulletText } from "@/lib/resume/bullet-lines";
import { parseInlineBoldSegments } from "@/lib/resume/inline-bold";
import { readLocalResumeIndex } from "@/lib/resume/local-storage";
import type { ProjectEntry, WorkEntry } from "@/lib/resume/content";
import { mergeSharedLibraryPreferIncoming, type SharedSectionLibrary } from "@/lib/resume/shared-library";
import { migrateLegacyStoresForResumeIds, readLocalSharedLibrary, writeLocalSharedLibrary } from "@/lib/resume/shared-library-storage";

const control = "glass-control w-full rounded-xl px-3 py-2 text-sm text-ink";
const primary = "inline-flex items-center justify-center gap-2 rounded-xl bg-signal px-4 py-2 text-sm font-medium text-white shadow-[0_4px_14px_rgba(124,92,252,0.35)] disabled:opacity-50";
type Experience = ReturnType<typeof listExperiences>[number];

function experienceHref(experienceId?: string, projectId?: string) {
  const params = new URLSearchParams();
  if (experienceId) params.set("experience", experienceId);
  if (projectId) params.set("project", projectId);
  return params.size ? `/experiences?${params}` : "/experiences";
}

function entryTitle(entry: Experience) {
  return entry.label || defaultExperienceVersion(entry.versions)?.role || (entry.section === "work" ? "未命名经历" : "未命名项目");
}

function entryTypeLabel(entry: Experience) {
  return entry.section === "work" ? "实习" : "项目";
}

export function ExperienceLibrary({ initialLibrary }: { initialLibrary: SharedSectionLibrary | null }) {
  const params = useSearchParams();
  const experienceId = params.get("experience");
  const projectId = params.get("project");
  const [library, setLibrary] = useState(initialLibrary);
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    setCreating(false);
    setNotice("");
  }, [experienceId, projectId]);

  useEffect(() => {
    let local = readLocalSharedLibrary();
    try {
      local = migrateLegacyStoresForResumeIds(readLocalResumeIndex().map(({ id }) => id));
    } catch {
      // Keep the readable library available when browser storage cannot be updated.
    }
    setLibrary(initialLibrary ? mergeSharedLibraryPreferIncoming(initialLibrary, local) : local);
  }, [initialLibrary]);

  async function save(patch: SharedSectionLibrary, successMessage = "已保存到我的经历。") {
    setBusy(true);
    try {
      const base = readLocalSharedLibrary();
      const updated = mergeSharedLibraryPreferIncoming(base, patch);
      writeLocalSharedLibrary(updated);
      setLibrary(library ? mergeSharedLibraryPreferIncoming(library, updated) : updated);
    } catch {
      setNotice("保存失败，请检查浏览器存储空间后重试。");
      setBusy(false);
      return false;
    }
    const result = await saveExperiencePatch(patch).catch(() => "error");
    setNotice(result === "error" ? "已保存到本机，云端同步失败。" : successMessage);
    setBusy(false);
    return true;
  }

  async function create(draft: CreateExperienceDraft) {
    const label = draft.label.trim();
    if (!label) return;
    const bullets = draft.bulletsText.split("\n").map((line) => line.trim()).filter(Boolean);
    const patch = createExperiencePatch(draft.section, label, draft.role.trim(), bullets, {
      startDate: draft.startDate,
      endDate: draft.endDate,
    });
    if (await save(patch, "经历素材已创建。")) setCreating(false);
  }

  const entries = library ? listExperiences(library) : [];
  const project = entries.find((entry) => entry.section === "project" && entry.id === projectId);
  const experience = entries.find((entry) => entry.section === "work" && entry.id === experienceId);
  const detail = project ?? experience;
  const term = query.trim().toLowerCase();
  const matches = new Set(entries.filter((entry) => [entry.label, ...entry.versions.flatMap(({ role, content }) => [role, content.summary ?? "", ...content.bullets])].some((text) => text.toLowerCase().includes(term))));
  const visibleEntries = entries.filter((entry) => matches.has(entry));
  const headerSubtitle = detail
    ? [entryTypeLabel(detail), formatDateRange(detail.startDate, detail.endDate)].filter(Boolean).join(" · ")
    : "这里保存你的全部经历素材。制作简历时，再挑选适合岗位的内容。";

  return (
    <main className="mx-auto w-full max-w-[760px] px-5 pb-20 pt-8 sm:pt-10">
      {detail && (
        <nav aria-label="当前位置" className="mb-4 flex flex-wrap items-center gap-2 text-sm text-ink-muted">
          <Link href={experienceHref()} className="hover:underline">我的经历</Link>
          <ChevronRight size={14} aria-hidden />
          <span aria-current="page">{entryTitle(detail)}</span>
        </nav>
      )}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-ink">{detail ? entryTitle(detail) : "我的经历"}</h1>
          <p className="mt-1 text-sm text-ink-muted">{headerSubtitle}</p>
        </div>
        {!detail && <button type="button" className={`${primary} shrink-0 whitespace-nowrap`} onClick={() => setCreating(true)}><Plus size={16} />记录经历</button>}
      </div>
      {!detail && <div className="relative mt-5">
        <Search aria-hidden size={15} className="pointer-events-none absolute left-3 top-3 text-ink-muted" />
        <input className={`${control} pl-9`} aria-label="搜索经历" placeholder="搜索公司、项目或经历要点" value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>}
      {notice && <p className={`mt-3 text-sm ${notice.includes("失败") ? "text-red-600" : "text-ink-soft"}`} role="status">{notice}</p>}
      {creating && !detail && <CreateExperienceForm busy={busy} onCancel={() => setCreating(false)} onCreate={create} />}
      {detail ? <div className="mt-6">
        <ExperienceCard key={`${detail.section}:${detail.id}`} entry={detail} busy={busy} onAddNotes={async (bullets) => {
          if (!library) return false;
          const patch = addExperienceNotes(library, detail.section, detail.id, bullets);
          return patch ? save(patch, "要点已补充，使用这段经历的简历会同步更新。") : false;
        }} onUpdateVersion={async (versionId, content) => {
          if (!library) return false;
          const patch = updateExperienceVersion(library, detail.section, detail.id, versionId, content);
          return patch ? save(patch, "写法已保存，使用这段经历的简历会同步更新。") : false;
        }} />
      </div> : <div className="mt-5 space-y-3">
        {visibleEntries.map((entry) => <ExperienceLink key={`${entry.section}:${entry.id}`} entry={entry} href={entry.section === "work" ? experienceHref(entry.id) : experienceHref(undefined, entry.id)} />)}
        {library && visibleEntries.length === 0 && (
          <div className="glass-panel rounded-2xl px-6 py-10 text-center text-sm text-ink-muted">
            {entries.length > 0 ? "没有找到匹配的经历素材。" : <>可以记录一段经历素材，也可以从「我的简历」导入。<Link href="/dashboard" className="ml-1 font-medium text-landing-cta">前往我的简历</Link></>}
          </div>
        )}
      </div>}
    </main>
  );
}

type CreateExperienceDraft = {
  section: "work" | "project";
  label: string;
  role: string;
  bulletsText: string;
  startDate: string;
  endDate: string;
};

function CreateExperienceForm({ busy, onCancel, onCreate }: {
  busy: boolean;
  onCancel: () => void;
  onCreate: (draft: CreateExperienceDraft) => Promise<void>;
}) {
  const [draft, setDraft] = useState<CreateExperienceDraft>({
    section: "work",
    label: "",
    role: "",
    bulletsText: "",
    startDate: "",
    endDate: "",
  });
  const update = <K extends keyof CreateExperienceDraft>(key: K, value: CreateExperienceDraft[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  return (
    <form onSubmit={(event) => { event.preventDefault(); void onCreate(draft); }} className="glass-panel mt-5 grid gap-3 rounded-2xl p-4 sm:grid-cols-2">
      <label className="space-y-1 text-sm text-ink-soft">素材类型<select value={draft.section} onChange={(event) => update("section", event.target.value === "project" ? "project" : "work")} className={control}><option value="work">实习</option><option value="project">项目</option></select></label>
      <label className="space-y-1 text-sm text-ink-soft">公司或项目名称<input required value={draft.label} onChange={(event) => update("label", event.target.value)} autoFocus className={control} /></label>
      <label className="space-y-1 text-sm text-ink-soft sm:col-span-2">职位或角色<input value={draft.role} onChange={(event) => update("role", event.target.value)} className={control} /></label>
      <div className="sm:col-span-2"><DateRangeField label="时间" startDate={draft.startDate} endDate={draft.endDate} onChange={(startDate, endDate) => setDraft((current) => ({ ...current, startDate, endDate }))} /></div>
      <label className="space-y-1 text-sm text-ink-soft sm:col-span-2">经历要点<textarea value={draft.bulletsText} onChange={(event) => update("bulletsText", event.target.value)} rows={3} className={control} placeholder="每行写一条做过的事或取得的结果" /></label>
      <div className="flex justify-end gap-3 sm:col-span-2">
        <button type="button" onClick={onCancel} className="px-3 text-sm text-ink-soft">取消</button>
        <button type="submit" disabled={busy} className={primary}>保存素材</button>
      </div>
    </form>
  );
}

function ExperienceLink({ entry, href }: { entry: Experience; href: string }) {
  const Icon = entry.section === "work" ? Briefcase : Folder;
  const subtitle = [defaultExperienceVersion(entry.versions)?.role, formatDateRange(entry.startDate, entry.endDate)].filter(Boolean).join(" · ");
  const typeLabel = entryTypeLabel(entry);
  return <Link href={href} className="glass-panel flex items-center gap-3 rounded-2xl p-4 hover:bg-white">
    <Icon size={18} aria-hidden className="shrink-0 text-ink-soft" />
    <span className="min-w-0 flex-1"><span className="block font-semibold text-ink">{entryTitle(entry)}</span>{subtitle && <span className="block text-xs text-ink-muted">{subtitle}</span>}</span>
    <span className="shrink-0 text-right text-xs leading-4 text-ink-muted"><span className="block">{typeLabel}</span><span className="block">{entry.versions.length} 种写法</span></span>
    <ChevronRight size={16} aria-hidden className="shrink-0 text-ink-muted" />
  </Link>;
}

function ExperienceCard({ entry, busy, onAddNotes, onUpdateVersion }: {
  entry: ReturnType<typeof listExperiences>[number];
  busy: boolean;
  onAddNotes: (bullets: string[]) => Promise<boolean>;
  onUpdateVersion: (versionId: string, content: WorkEntry | ProjectEntry) => Promise<boolean>;
}) {
  const [versionId, setVersionId] = useState("");
  const [addingNotes, setAddingNotes] = useState(false);
  const [draft, setDraft] = useState<WorkEntry | ProjectEntry | null>(null);
  const current = entry.versions.find((version) => version.id === versionId) ?? defaultExperienceVersion(entry.versions);
  if (!current) return null;

  const startEditing = () => {
    setAddingNotes(false);
    setDraft(JSON.parse(JSON.stringify(current.content)) as WorkEntry | ProjectEntry);
  };

  return (
    <article className="glass-panel rounded-2xl p-4 sm:p-5">
      <h2 className="text-sm font-semibold text-ink">可用写法</h2>
      <div role="group" aria-label="切换写法" className="mt-3 flex flex-wrap gap-2">
        {entry.versions.map((version) => <button key={version.id} type="button" aria-pressed={current.id === version.id} onClick={() => { setVersionId(version.id); setAddingNotes(false); setDraft(null); }} className={`rounded-lg px-3 py-1.5 text-sm ${current.id === version.id ? "bg-ink text-white" : "glass-control text-ink-soft"}`}>{version.name}</button>)}
      </div>
      {draft ? (
        <div className="mt-4">
          {entry.section === "work" ? (
            <WorkEntryFields entry={draft as WorkEntry} onChange={(next) => setDraft(next)} />
          ) : (
            <ProjectEntryFields entry={draft as ProjectEntry} onChange={(next) => setDraft(next)} />
          )}
          <p className="mt-3 rounded-xl bg-fog-soft px-3 py-2 text-xs leading-relaxed text-ink-muted">公司/项目、角色、时间等事实会同步到这段经历的所有写法；总结句和要点只保存到当前写法。</p>
          <div className="mt-3 flex gap-3">
            <button type="button" className={primary} disabled={busy} onClick={async () => { if (await onUpdateVersion(current.id, draft)) setDraft(null); }}>保存写法</button>
            <button type="button" className="text-sm text-ink-muted" onClick={() => setDraft(null)}>取消</button>
          </div>
        </div>
      ) : (
        <>
          {current.role && <p className="mt-3 text-xs text-ink-muted">{current.role}</p>}
          {current.content.summary && <p className="mt-3 text-sm text-ink-soft">{parseInlineBoldSegments(current.content.summary).map(({ value }) => value).join("")}</p>}
          {current.content.bullets.length > 0 && <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-ink-soft">{current.content.bullets.filter(Boolean).map((bullet, index) => <li key={index}>{parseInlineBoldSegments(bulletText(bullet)).map(({ value }) => value).join("")}</li>)}</ul>}
          <div className="mt-3 flex gap-4">
            <button type="button" className="text-sm font-medium text-landing-cta" onClick={startEditing}>编辑当前写法</button>
            {!addingNotes && <button type="button" className="text-sm font-medium text-landing-cta" onClick={() => setAddingNotes(true)}>补充要点</button>}
          </div>
          {addingNotes && (
            <form className="mt-3 space-y-2" onSubmit={async (event) => {
              event.preventDefault();
              const bullets = String(new FormData(event.currentTarget).get("notes") ?? "").split("\n").map((line) => line.trim()).filter(Boolean);
              if (bullets.length && await onAddNotes(bullets)) setAddingNotes(false);
            }}>
              <label className="block space-y-1 text-sm text-ink-soft">新增要点<textarea autoFocus name="notes" required rows={3} className={control} placeholder="每行一条，补充到这段经历；使用这段经历的简历会同步看到" /></label>
              <div className="flex gap-3"><button type="submit" className={primary} disabled={busy}>保存要点</button><button type="button" className="text-sm text-ink-muted" onClick={() => setAddingNotes(false)}>取消</button></div>
            </form>
          )}
        </>
      )}
    </article>
  );
}
