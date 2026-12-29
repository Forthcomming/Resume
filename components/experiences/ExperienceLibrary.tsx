"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Briefcase, ChevronRight, Folder, GraduationCap, Pencil, Plus, Search, X } from "lucide-react";
import { replaceExperienceLibrary, saveExperiencePatch } from "@/app/experiences/actions";
import { ConfirmDialog } from "@/components/experiences/ConfirmDialog";
import { NoticeToast, type Notice } from "@/components/experiences/NoticeToast";
import { DateRangeField } from "@/components/resume/editor/forms/DateRangeField";
import { EducationEntryFields, ProjectEntryFields, WorkEntryFields } from "@/components/resume/editor/forms/EntryFields";
import { formatDateRange } from "@/lib/resume/date-display";
import { countExperienceUsage, createExperiencePatch, createPhrasingPatch, defaultExperienceVersion, deleteExperienceFromLibrary, listExperiences, renameExperiencePatch, renamePhrasingPatch, updateExperienceVersion } from "@/lib/resume/experience-library";
import { bulletText } from "@/lib/resume/bullet-lines";
import { parseInlineBoldSegments } from "@/lib/resume/inline-bold";
import { readLocalResumeIndex } from "@/lib/resume/local-storage";
import type { EducationEntry, ProjectEntry, WorkEntry } from "@/lib/resume/content";
import type { EntrySectionId } from "@/lib/resume/versions";
import { mergeSharedLibraryPreferIncoming, removeEntryVersionFromLibrary, type SharedSectionLibrary } from "@/lib/resume/shared-library";
import { migrateLegacyStoresForResumeIds, readLocalSharedLibrary, readResumeAssemblyConfig, saveResumeAssemblyConfig, writeLocalSharedLibrary } from "@/lib/resume/shared-library-storage";

const control = "glass-control w-full rounded-xl px-3 py-2 text-sm text-ink";
const primary = "inline-flex items-center justify-center gap-2 rounded-xl bg-signal px-4 py-2 text-sm font-medium text-white shadow-[0_4px_14px_rgba(124,92,252,0.35)] disabled:opacity-50";
type Experience = ReturnType<typeof listExperiences>[number];

function experienceHref(experienceId?: string, projectId?: string, educationId?: string) {
  const params = new URLSearchParams();
  if (experienceId) params.set("experience", experienceId);
  if (projectId) params.set("project", projectId);
  if (educationId) params.set("education", educationId);
  return params.size ? `/experiences?${params}` : "/experiences";
}

function entryTitle(entry: Experience) {
  return entry.label || defaultExperienceVersion(entry.versions)?.role || (entry.section === "work" ? "未命名经历" : entry.section === "education" ? "未命名学校" : "未命名项目");
}

function entryTypeLabel(entry: Experience) {
  return entry.section === "work" ? "实习" : entry.section === "education" ? "教育" : "项目";
}

export function ExperienceLibrary({ initialLibrary }: { initialLibrary: SharedSectionLibrary | null }) {
  const router = useRouter();
  const params = useSearchParams();
  const experienceId = params.get("experience");
  const projectId = params.get("project");
  const educationId = params.get("education");
  const [library, setLibrary] = useState(initialLibrary);
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [renamingExp, setRenamingExp] = useState(false);
  const [renameExpValue, setRenameExpValue] = useState("");

  useEffect(() => {
    setCreating(false);
    setNotice(null);
    setRenamingExp(false);
  }, [experienceId, projectId, educationId]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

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
      setNotice({ text: "保存失败，请检查浏览器存储空间后重试。", tone: "error" });
      setBusy(false);
      return false;
    }
    const result = await saveExperiencePatch(patch).catch(() => "error");
    setNotice(result === "error" ? { text: "已保存到本机，云端同步失败。", tone: "error" } : { text: successMessage, tone: "success" });
    setBusy(false);
    return true;
  }

  /** Wholesale save for deletions, which the additive patch merge cannot express. */
  async function saveFull(next: SharedSectionLibrary, successMessage: string) {
    setBusy(true);
    try {
      writeLocalSharedLibrary(next);
      setLibrary(next);
    } catch {
      setNotice({ text: "保存失败，请检查浏览器存储空间后重试。", tone: "error" });
      setBusy(false);
      return false;
    }
    const result = await replaceExperienceLibrary(next).catch(() => "error");
    setNotice(result === "error" ? { text: "已保存到本机，云端同步失败。", tone: "error" } : { text: successMessage, tone: "success" });
    setBusy(false);
    return true;
  }

  function localAssemblies() {
    return readLocalResumeIndex()
      .map(({ id }) => ({ resumeId: id, assembly: readResumeAssemblyConfig(id) }))
      .filter((item): item is { resumeId: string; assembly: NonNullable<typeof item.assembly> } => Boolean(item.assembly));
  }

  async function createPhrasing(section: EntrySectionId, entryId: string, baseVersionId: string, versionCount: number) {
    if (!library) return null;
    const patch = createPhrasingPatch(library, section, entryId, baseVersionId, `写法 ${versionCount + 1}`);
    if (!patch) return null;
    const created = patch.entrySections[section].entries[entryId].versions.at(-1);
    if (!created || !(await save(patch, "新写法已创建，内容复制自当前写法。"))) return null;
    return created.id;
  }

  async function renamePhrasing(section: EntrySectionId, entryId: string, versionId: string, name: string) {
    if (!library) return false;
    const patch = renamePhrasingPatch(library, section, entryId, versionId, name);
    return patch ? save(patch, "写法已重命名。") : false;
  }

  async function deletePhrasing(section: EntrySectionId, entryId: string, versionId: string) {
    if (!library) return false;
    let next: SharedSectionLibrary;
    try {
      next = removeEntryVersionFromLibrary(library, section, entryId, versionId, localAssemblies().map(({ assembly }) => assembly));
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : "删除失败，请稍后重试。", tone: "error" });
      return false;
    }
    return saveFull(next, "写法已删除。");
  }

  async function deleteExperience(section: EntrySectionId, entryId: string) {
    if (!library) return false;
    for (const { resumeId, assembly } of localAssemblies()) {
      const bucket = assembly.entrySections[section];
      if (!bucket.entries[entryId]) continue;
      delete bucket.entries[entryId];
      bucket.order = bucket.order.filter((id) => id !== entryId);
      saveResumeAssemblyConfig(resumeId, assembly);
    }
    const next = deleteExperienceFromLibrary(library, section, entryId);
    const saved = await saveFull(next, "经历已删除。");
    if (saved) router.push("/experiences");
    return saved;
  }

  async function renameExperience(section: EntrySectionId, entryId: string, name: string) {
    if (!library) return false;
    const patch = renameExperiencePatch(library, section, entryId, name);
    return patch ? save(patch, "名称已修改，所有写法同步更新。") : false;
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
  const education = entries.find((entry) => entry.section === "education" && entry.id === educationId);
  const detail = project ?? experience ?? education;
  const term = query.trim().toLowerCase();
  const matches = new Set(entries.filter((entry) => [entry.label, ...entry.versions.flatMap(({ role, content }) => [role, content.summary ?? "", ...(content.bullets ?? content.notes ?? [])])].some((text) => text.toLowerCase().includes(term))));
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
          {detail && renamingExp ? (
            <input
              autoFocus
              aria-label="经历名称"
              value={renameExpValue}
              className="glass-control rounded-xl px-3 py-1.5 text-[18px] font-semibold text-ink"
              onChange={(event) => setRenameExpValue(event.target.value)}
              onBlur={() => {
                setRenamingExp(false);
                if (renameExpValue.trim() && renameExpValue.trim() !== detail.label) void renameExperience(detail.section, detail.id, renameExpValue);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.currentTarget.blur();
                if (event.key === "Escape") setRenamingExp(false);
              }} />
          ) : (
            <h1 className="flex items-center gap-2 text-[22px] font-semibold tracking-tight text-ink">
              {detail ? entryTitle(detail) : "我的经历"}
              {detail && (
                <button
                  type="button"
                  aria-label="重命名经历"
                  title="修改名称，对所有写法生效"
                  onClick={() => { setRenameExpValue(detail.label); setRenamingExp(true); }}
                  className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-fog-soft hover:text-ink">
                  <Pencil size={15} aria-hidden />
                </button>
              )}
            </h1>
          )}
          <p className="mt-1 text-sm text-ink-muted">{headerSubtitle}</p>
        </div>
        {!detail && <button type="button" className={`${primary} shrink-0 whitespace-nowrap`} onClick={() => setCreating(true)}><Plus size={16} />记录经历</button>}
      </div>
      {!detail && <div className="relative mt-5">
        <Search aria-hidden size={15} className="pointer-events-none absolute left-3 top-3 text-ink-muted" />
        <input className={`${control} pl-9`} aria-label="搜索经历" placeholder="搜索公司、项目或经历要点" value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>}
      <NoticeToast notice={notice} />
      {creating && !detail && <CreateExperienceForm busy={busy} onCancel={() => setCreating(false)} onCreate={create} />}
      {detail ? <div className="mt-6">
        <ExperienceCard key={`${detail.section}:${detail.id}`} entry={detail} busy={busy}
          usageCount={countExperienceUsage(localAssemblies().map(({ assembly }) => assembly), detail.section, detail.id)}
          onUpdateVersion={async (versionId, content) => {
            if (!library) return false;
            const patch = updateExperienceVersion(library, detail.section, detail.id, versionId, content);
            return patch ? save(patch, "写法已保存，使用这段经历的简历会同步更新。") : false;
          }}
          onCreatePhrasing={(baseVersionId) => createPhrasing(detail.section, detail.id, baseVersionId, detail.versions.length)}
          onRenamePhrasing={(versionId, name) => renamePhrasing(detail.section, detail.id, versionId, name)}
          onDeletePhrasing={(versionId) => deletePhrasing(detail.section, detail.id, versionId)}
          onDeleteExperience={() => deleteExperience(detail.section, detail.id)} />
      </div> : <div className="mt-5 space-y-3">
        {visibleEntries.map((entry) => <ExperienceLink key={`${entry.section}:${entry.id}`} entry={entry} href={entry.section === "work" ? experienceHref(entry.id) : entry.section === "education" ? experienceHref(undefined, undefined, entry.id) : experienceHref(undefined, entry.id)} />)}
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
  section: EntrySectionId;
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
      <label className="space-y-1 text-sm text-ink-soft">素材类型<select value={draft.section} onChange={(event) => update("section", event.target.value as EntrySectionId)} className={control}><option value="work">实习</option><option value="project">项目</option><option value="education">教育</option></select></label>
      <label className="space-y-1 text-sm text-ink-soft">公司或项目名称<input required value={draft.label} onChange={(event) => update("label", event.target.value)} autoFocus className={control} placeholder={draft.section === "education" ? "学校名称" : ""} /></label>
      <label className="space-y-1 text-sm text-ink-soft sm:col-span-2">职位或角色<input value={draft.role} onChange={(event) => update("role", event.target.value)} className={control} placeholder={draft.section === "education" ? "专业" : ""} /></label>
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
  const Icon = entry.section === "work" ? Briefcase : entry.section === "education" ? GraduationCap : Folder;
  const subtitle = [defaultExperienceVersion(entry.versions)?.role, formatDateRange(entry.startDate, entry.endDate)].filter(Boolean).join(" · ");
  const typeLabel = entryTypeLabel(entry);
  return <Link href={href} className="glass-panel flex items-center gap-3 rounded-2xl p-4 hover:bg-white">
    <Icon size={18} aria-hidden className="shrink-0 text-ink-soft" />
    <span className="min-w-0 flex-1"><span className="block font-semibold text-ink">{entryTitle(entry)}</span>{subtitle && <span className="block text-xs text-ink-muted">{subtitle}</span>}</span>
    <span className="shrink-0 text-right text-xs leading-4 text-ink-muted"><span className="block">{typeLabel}</span><span className="block">{entry.section === "education" ? "" : `${entry.versions.length} 种写法`}</span></span>
    <ChevronRight size={16} aria-hidden className="shrink-0 text-ink-muted" />
  </Link>;
}

function ExperienceCard({ entry, busy, usageCount, onUpdateVersion, onCreatePhrasing, onRenamePhrasing, onDeletePhrasing, onDeleteExperience }: {
  entry: ReturnType<typeof listExperiences>[number];
  busy: boolean;
  usageCount: number;
  onUpdateVersion: (versionId: string, content: WorkEntry | ProjectEntry | EducationEntry) => Promise<boolean>;
  onCreatePhrasing: (baseVersionId: string) => Promise<string | null>;
  onRenamePhrasing: (versionId: string, name: string) => Promise<boolean>;
  onDeletePhrasing: (versionId: string) => Promise<boolean>;
  onDeleteExperience: () => Promise<boolean>;
}) {
  const [versionId, setVersionId] = useState("");
  const [draft, setDraft] = useState<WorkEntry | ProjectEntry | EducationEntry | null>(null);
  const [renaming, setRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState("");
  const [confirming, setConfirming] = useState<
    | { kind: "phrasing" }
    | { kind: "experience" }
    | { kind: "discard"; action: () => void }
    | null
  >(null);
  const current = entry.versions.find((version) => version.id === versionId) ?? defaultExperienceVersion(entry.versions);
  if (!current) return null;

  const startEditing = () => {
    setDraft(JSON.parse(JSON.stringify(current.content)) as WorkEntry | ProjectEntry | EducationEntry);
  };

  const guardDraft = (action: () => void) => {
    if (!draft) return action();
    setConfirming({ kind: "discard", action });
  };

  const switchVersion = (id: string) => {
    if (id === current.id) return;
    guardDraft(() => {
      setVersionId(id);
      setDraft(null);
      setRenaming(false);
    });
  };

  const commitRename = async () => {
    setRenaming(false);
    if (renameValue.trim() && renameValue.trim() !== current.name) await onRenamePhrasing(current.id, renameValue);
  };

  const createPhrasing = async () => {
    guardDraft(() => {
      void (async () => {
        const createdId = await onCreatePhrasing(current.id);
        if (!createdId) return;
        setVersionId(createdId);
        setDraft(null);
      })();
    });
  };

  const confirmDialogProps = (): {
    title: string;
    body: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null => {
    if (!confirming) return null;
    if (confirming.kind === "phrasing") {
      return {
        title: `删除写法「${current.name}」？`,
        body: "删除后不可恢复。如果该写法正被简历使用，删除会被拦截。",
        confirmLabel: "删除写法",
        onConfirm: () => {
          void (async () => {
            if (await onDeletePhrasing(current.id)) {
              setVersionId("");
              setDraft(null);
            }
            setConfirming(null);
          })();
        },
      };
    }
    if (confirming.kind === "experience") {
      const usage = usageCount > 0 ? `这段经历正被 ${usageCount} 份简历使用，删除后这些简历中的对应内容也会消失。` : "";
      return {
        title: `删除「${entry.label}」？`,
        body: `将删除全部 ${entry.versions.length} 种写法。${usage}此操作不可撤销。`,
        confirmLabel: "删除经历",
        onConfirm: () => {
          setConfirming(null);
          void onDeleteExperience();
        },
      };
    }
    return {
      title: "丢弃未保存的修改？",
      body: "当前写法有未保存的编辑，切换后修改将丢失。",
      confirmLabel: "丢弃并继续",
      onConfirm: () => {
        setConfirming(null);
        confirming.action();
      },
    };
  };

  const dialogProps = confirmDialogProps();
  const versionless = entry.section === "education";

  const activeTabClass = "flex items-center gap-1 rounded-lg bg-ink pl-3 pr-1.5 py-1.5 text-sm text-white";
  const iconButton = "rounded p-0.5 text-white/70 transition-colors hover:bg-white/15 hover:text-white";

  return (
    <article className="glass-panel rounded-2xl p-4 sm:p-5">
      {!versionless && <><div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-ink">可用写法</h2>
        <span className="text-xs text-ink-muted">同一段经历的不同表达版本，制作简历时可选其一</span>
      </div>
      <div role="group" aria-label="切换写法" className="mt-3 flex flex-wrap items-center gap-2">
        {entry.versions.map((version) => current.id === version.id ? (
          renaming ? (
            <input key={version.id} autoFocus value={renameValue} aria-label="写法名称"
              className="glass-control rounded-lg px-3 py-1.5 text-sm text-ink"
              onChange={(event) => setRenameValue(event.target.value)}
              onBlur={() => void commitRename()}
              onKeyDown={(event) => {
                if (event.key === "Enter") void commitRename();
                if (event.key === "Escape") setRenaming(false);
              }} />
          ) : (
            <span key={version.id} className={activeTabClass}>
              <button type="button" aria-pressed="true" onClick={() => switchVersion(version.id)}>{version.name}</button>
              <button type="button" aria-label="重命名写法" className={iconButton} onClick={() => { setRenameValue(version.name); setRenaming(true); }}><Pencil size={13} aria-hidden /></button>
              {entry.versions.length > 1 && <button type="button" aria-label="删除写法" className={iconButton} onClick={() => setConfirming({ kind: "phrasing" })}><X size={13} aria-hidden /></button>}
            </span>
          )
        ) : (
          <button key={version.id} type="button" aria-pressed="false" onClick={() => switchVersion(version.id)} className="glass-control rounded-lg px-3 py-1.5 text-sm text-ink-soft">{version.name}</button>
        ))}
        <button type="button" aria-label="新建写法" title="以当前写法为底本新建" onClick={() => void createPhrasing()} className="glass-control flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm text-ink-soft hover:text-ink"><Plus size={14} aria-hidden />新写法</button>
      </div></>}
      {draft ? (
        <div className="mt-4">
          {entry.section === "work" ? (
            <WorkEntryFields entry={draft as WorkEntry} onChange={(next) => setDraft(next)} identityLocked />
          ) : entry.section === "education" ? (
            <EducationEntryFields entry={draft as EducationEntry} onChange={(next) => setDraft(next)} identityLocked />
          ) : (
            <ProjectEntryFields entry={draft as ProjectEntry} onChange={(next) => setDraft(next)} identityLocked />
          )}
          <p className="mt-3 rounded-xl bg-fog-soft px-3 py-2 text-xs leading-relaxed text-ink-muted">修改只保存到当前写法；{entry.section === "work" ? "公司" : "项目"}名称是所有写法的共同身份，在标题旁的按钮修改。</p>
          <div className="mt-3 flex gap-3">
            <button type="button" className={primary} disabled={busy} onClick={async () => { if (await onUpdateVersion(current.id, draft)) setDraft(null); }}>保存写法</button>
            <button type="button" className="text-sm text-ink-muted" onClick={() => setDraft(null)}>取消</button>
          </div>
        </div>
      ) : (
        <>
          {current.role && <p className="mt-3 text-xs text-ink-muted">{current.role}</p>}
          {current.content.summary && <p className="mt-3 text-sm text-ink-soft">{parseInlineBoldSegments(current.content.summary).map(({ value }) => value).join("")}</p>}
          {(current.content.bullets ?? current.content.notes ?? []).length > 0 && <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-ink-soft">{(current.content.bullets ?? current.content.notes ?? []).filter(Boolean).map((bullet, index) => <li key={index}>{parseInlineBoldSegments(bulletText(bullet)).map(({ value }) => value).join("")}</li>)}</ul>}
          <div className="mt-3 flex gap-4">
            <button type="button" className="text-sm font-medium text-landing-cta" onClick={startEditing}>编辑当前写法</button>
          </div>
        </>
      )}
      <div className="mt-5 border-t border-line/60 pt-3">
        <button type="button" disabled={busy} onClick={() => setConfirming({ kind: "experience" })} className="text-xs text-red-500/90 transition-colors hover:text-red-600 disabled:opacity-50">删除这段经历</button>
      </div>
      {dialogProps && (
        <ConfirmDialog
          open
          busy={busy}
          title={dialogProps.title}
          body={dialogProps.body}
          confirmLabel={dialogProps.confirmLabel}
          onConfirm={dialogProps.onConfirm}
          onCancel={() => setConfirming(null)}
        />
      )}
    </article>
  );
}
