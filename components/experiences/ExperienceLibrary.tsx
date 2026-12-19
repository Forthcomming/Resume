"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Briefcase, ChevronRight, Folder, Plus, Search } from "lucide-react";
import { saveExperiencePatch } from "@/app/experiences/actions";
import { formatDateRange } from "@/lib/resume/date-display";
import { addExperienceNotes, createExperiencePatch, defaultExperienceVersion, linkProjectToExperience, listExperiences } from "@/lib/resume/experience-library";
import { parseInlineBoldSegments } from "@/lib/resume/inline-bold";
import { readLocalResumeIndex } from "@/lib/resume/local-storage";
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

  async function save(patch: SharedSectionLibrary) {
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
    setNotice(result === "error" ? "已保存到本机，云端同步失败。" : "已保存到我的经历。");
    setBusy(false);
    return true;
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const section = experience || data.get("section") === "project" ? "project" : "work";
    const label = String(data.get("label") ?? "").trim();
    if (!label) return;
    const role = String(data.get("role") ?? "").trim();
    const bullets = String(data.get("bullets") ?? "").split("\n").map((line) => line.trim()).filter(Boolean);
    const patch = createExperiencePatch(section, label, role, bullets);
    if (experience) {
      const [newProjectId] = Object.keys(patch.entrySections.project.entries);
      patch.projectExperienceIds = { [newProjectId]: experience.id };
    }
    if (await save(patch)) setCreating(false);
  }

  const entries = library ? listExperiences(library) : [];
  const experiences = entries.filter((entry) => entry.section === "work");
  const experienceIds = new Set(experiences.map(({ id }) => id));
  const projects = entries.filter((entry) => entry.section === "project");
  const unassignedProjects = projects.filter((entry) => !entry.experienceId || !experienceIds.has(entry.experienceId));
  const project = projects.find(({ id }) => id === projectId);
  const experience = experiences.find(({ id }) => id === (project ? project.experienceId : experienceId));
  const experienceProjects = projects.filter((entry) => experience && entry.experienceId === experience.id);
  const term = query.trim().toLowerCase();
  const matches = new Set(entries.filter((entry) => [entry.label, ...entry.versions.flatMap(({ role, content }) => [role, content.summary ?? "", ...content.bullets])].some((text) => text.toLowerCase().includes(term))));
  const visibleExperiences = experiences.filter((entry) => matches.has(entry) || projects.some((item) => item.experienceId === entry.id && matches.has(item)));
  const visibleUnassignedProjects = unassignedProjects.filter((entry) => matches.has(entry));
  const detail = project ?? experience;

  return (
    <main className="mx-auto w-full max-w-[760px] px-5 pb-20 pt-8 sm:pt-10">
      {detail && (
        <nav aria-label="当前位置" className="mb-4 flex flex-wrap items-center gap-2 text-sm text-ink-muted">
          <Link href={experienceHref()} className="hover:underline">我的经历</Link>
          <ChevronRight size={14} aria-hidden />
          {experience && project && <><Link href={experienceHref(experience.id)} className="hover:underline">{entryTitle(experience)}</Link><ChevronRight size={14} aria-hidden /></>}
          <span aria-current="page">{entryTitle(detail)}</span>
        </nav>
      )}
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-[22px] font-semibold tracking-tight text-ink">{detail ? entryTitle(detail) : "我的经历"}</h1>
        {!project && <button type="button" className={primary} onClick={() => setCreating(true)}><Plus size={16} />{experience ? "新增项目" : "记录经历"}</button>}
      </div>
      {!detail && <div className="relative mt-5">
        <Search aria-hidden size={15} className="pointer-events-none absolute left-3 top-3 text-ink-muted" />
        <input className={`${control} pl-9`} aria-label="搜索经历" placeholder="搜索公司、项目或经历要点" value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>}
      {notice && <p className="mt-3 text-sm text-ink-soft" role="status">{notice}</p>}
      {creating && !project && (
        <form onSubmit={create} className="glass-panel mt-5 grid gap-3 rounded-2xl p-4 sm:grid-cols-2">
          {!experience && <label className="space-y-1 text-sm text-ink-soft">经历类型<select name="section" className={control}><option value="work">工作／实习</option><option value="project">独立项目</option></select></label>}
          <label className={`space-y-1 text-sm text-ink-soft ${experience ? "sm:col-span-2" : ""}`}>{experience ? "项目名称" : "公司或项目名称"}<input required name="label" autoFocus className={control} /></label>
          <label className="space-y-1 text-sm text-ink-soft sm:col-span-2">职位或角色<input name="role" className={control} /></label>
          <label className="space-y-1 text-sm text-ink-soft sm:col-span-2">经历要点<textarea name="bullets" rows={3} className={control} placeholder="每行写一条做过的事或取得的结果" /></label>
          <div className="flex justify-end gap-3 sm:col-span-2">
            <button type="button" onClick={() => setCreating(false)} className="px-3 text-sm text-ink-soft">取消</button>
            <button type="submit" disabled={busy} className={primary}>{experience ? "保存项目" : "保存经历"}</button>
          </div>
        </form>
      )}
      {experience && !project && <section className="mt-6 space-y-3" aria-labelledby="projects-heading">
        <h2 id="projects-heading" className="text-sm font-semibold text-ink">这段经历的项目</h2>
        {experienceProjects.map((entry) => <ExperienceLink key={entry.id} entry={entry} href={experienceHref(experience.id, entry.id)} count={`${entry.versions.length} 个写法`} />)}
        {experienceProjects.length === 0 && <p className="text-sm text-ink-muted">这段经历还没有项目。</p>}
        {unassignedProjects.length > 0 && <form className="flex flex-wrap items-end gap-2" onSubmit={async (event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const id = String(new FormData(form).get("project") ?? "");
          if (unassignedProjects.some((entry) => entry.id === id) && await save(linkProjectToExperience(id, experience.id))) form.reset();
        }}>
          <label className="space-y-1 text-sm text-ink-soft">归入已有项目<select required name="project" defaultValue="" className={control}><option value="" disabled>选择项目</option>{unassignedProjects.map((entry) => <option key={entry.id} value={entry.id}>{entryTitle(entry)}</option>)}</select></label>
          <button type="submit" className={primary} disabled={busy}>归入</button>
        </form>}
      </section>}
      {detail ? <div className="mt-6">
        <ExperienceCard key={`${detail.section}:${detail.id}`} entry={detail} busy={busy} onAddNotes={async (versionId, bullets) => {
          if (!library) return false;
          const patch = addExperienceNotes(library, detail.section, detail.id, versionId, bullets);
          return patch ? save(patch) : false;
        }} />
      </div> : <div className="mt-5 space-y-3">
        {visibleExperiences.map((entry) => <ExperienceLink key={entry.id} entry={entry} href={experienceHref(entry.id)} count={`${projects.filter((item) => item.experienceId === entry.id).length} 个项目`} />)}
        {visibleUnassignedProjects.length > 0 && <section className="space-y-3 pt-2" aria-labelledby="standalone-projects-heading">
          <h2 id="standalone-projects-heading" className="text-sm font-semibold text-ink">独立项目</h2>
          {visibleUnassignedProjects.map((entry) => <ExperienceLink key={entry.id} entry={entry} href={experienceHref(undefined, entry.id)} count={`${entry.versions.length} 个写法`} />)}
        </section>}
        {library && visibleExperiences.length === 0 && visibleUnassignedProjects.length === 0 && (
          <div className="glass-panel rounded-2xl px-6 py-10 text-center text-sm text-ink-muted">
            {entries.length > 0 ? "没有找到匹配的经历。" : <>可以记录一段经历，也可以从「我的简历」导入。<Link href="/dashboard" className="ml-1 font-medium text-landing-cta">前往我的简历</Link></>}
          </div>
        )}
      </div>}
    </main>
  );
}

function ExperienceLink({ entry, href, count }: { entry: Experience; href: string; count: string }) {
  const Icon = entry.section === "work" ? Briefcase : Folder;
  const subtitle = [defaultExperienceVersion(entry.versions)?.role, formatDateRange(entry.startDate, entry.endDate)].filter(Boolean).join(" · ");
  return <Link href={href} className="glass-panel flex items-center gap-3 rounded-2xl p-4 hover:bg-white">
    <Icon size={18} aria-hidden className="shrink-0 text-ink-soft" />
    <span className="min-w-0 flex-1"><span className="block font-semibold text-ink">{entryTitle(entry)}</span>{subtitle && <span className="block text-xs text-ink-muted">{subtitle}</span>}</span>
    <span className="shrink-0 text-xs text-ink-muted">{count}</span>
    <ChevronRight size={16} aria-hidden className="shrink-0 text-ink-muted" />
  </Link>;
}

function ExperienceCard({ entry, busy, onAddNotes }: {
  entry: ReturnType<typeof listExperiences>[number];
  busy: boolean;
  onAddNotes: (versionId: string, bullets: string[]) => Promise<boolean>;
}) {
  const [versionId, setVersionId] = useState("");
  const [editing, setEditing] = useState(false);
  const current = entry.versions.find((version) => version.id === versionId) ?? defaultExperienceVersion(entry.versions);
  if (!current) return null;

  return (
    <article className="glass-panel rounded-2xl p-4 sm:p-5">
      <h2 className="text-sm font-semibold text-ink">{entry.section === "work" ? "经历写法" : "项目写法"}</h2>
      <div role="group" aria-label="切换写法" className="mt-3 flex flex-wrap gap-2">
        {entry.versions.map((version) => <button key={version.id} type="button" aria-pressed={current.id === version.id} onClick={() => { setVersionId(version.id); setEditing(false); }} className={`rounded-lg px-3 py-1.5 text-sm ${current.id === version.id ? "bg-ink text-white" : "glass-control text-ink-soft"}`}>{version.name}</button>)}
      </div>
      {current.role && <p className="mt-3 text-xs text-ink-muted">{current.role}</p>}
      {current.content.summary && <p className="mt-3 text-sm text-ink-soft">{parseInlineBoldSegments(current.content.summary).map(({ value }) => value).join("")}</p>}
      {current.content.bullets.length > 0 && <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-ink-soft">{current.content.bullets.filter(Boolean).map((bullet, index) => <li key={index}>{parseInlineBoldSegments(bullet).map(({ value }) => value).join("")}</li>)}</ul>}
      {editing ? (
        <form className="mt-3 space-y-2" onSubmit={async (event) => {
          event.preventDefault();
          const bullets = String(new FormData(event.currentTarget).get("notes") ?? "").split("\n").map((line) => line.trim()).filter(Boolean);
          if (bullets.length && await onAddNotes(current.id, bullets)) { setVersionId(""); setEditing(false); }
        }}>
          <label className="block space-y-1 text-sm text-ink-soft">新增要点<textarea autoFocus name="notes" required rows={3} className={control} placeholder="每行一条，保存为这段经历的新写法" /></label>
          <div className="flex gap-3"><button type="submit" className={primary} disabled={busy}>保存要点</button><button type="button" className="text-sm text-ink-muted" onClick={() => setEditing(false)}>取消</button></div>
        </form>
      ) : <button type="button" className="mt-3 text-sm font-medium text-landing-cta" onClick={() => setEditing(true)}>补充要点</button>}
    </article>
  );
}
