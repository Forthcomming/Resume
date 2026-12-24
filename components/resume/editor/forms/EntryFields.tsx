import type { ProjectEntry, WorkEntry } from "@/lib/resume/content";
import { BulletList, SummaryField, TagInput, TextField } from "./fields";
import { DateRangeField } from "./DateRangeField";

function LockedIdentityField({ label, value }: { label: string; value: string }) {
  return (
    <div className="block space-y-1 text-sm text-ink-soft">
      {label}
      <div className="glass-control w-full rounded-xl bg-fog-soft px-3 py-2 text-sm text-ink-muted">{value || "—"}</div>
    </div>
  );
}

export function WorkEntryFields({ entry, onChange, identityLocked = false }: { entry: WorkEntry; onChange: (value: WorkEntry) => void; identityLocked?: boolean }) {
  return <><div className="grid grid-cols-2 gap-3">{identityLocked ? <LockedIdentityField label="公司" value={entry.company} /> : <TextField label="公司" value={entry.company} onChange={(company) => onChange({ ...entry, company })} />}<TextField label="职位" value={entry.title} onChange={(title) => onChange({ ...entry, title })} /><TextField label="工作地点" value={entry.location} onChange={(location) => onChange({ ...entry, location })} /><div className="col-span-2"><DateRangeField startDate={entry.startDate} endDate={entry.endDate} onChange={(startDate, endDate) => onChange({ ...entry, startDate, endDate })} /></div></div><div className="mt-3"><SummaryField label="总结句" value={entry.summary ?? ""} onChange={(summary) => onChange({ ...entry, summary })} /></div><div className="mt-3"><BulletList label="工作内容" bullets={entry.bullets} onChange={(bullets) => onChange({ ...entry, bullets })} /></div></>;
}

export function ProjectEntryFields({ entry, onChange, identityLocked = false }: { entry: ProjectEntry; onChange: (value: ProjectEntry) => void; identityLocked?: boolean }) {
  return <><div className="grid grid-cols-2 gap-3">{identityLocked ? <LockedIdentityField label="项目名称" value={entry.name} /> : <TextField label="项目名称" value={entry.name} onChange={(name) => onChange({ ...entry, name })} />}<TextField label="角色" value={entry.role} onChange={(role) => onChange({ ...entry, role })} /><div className="col-span-2"><DateRangeField startDate={entry.startDate} endDate={entry.endDate} onChange={(startDate, endDate) => onChange({ ...entry, startDate, endDate })} /></div><div className="col-span-2"><TextField label="链接" value={entry.link} onChange={(link) => onChange({ ...entry, link })} /></div></div><div className="mt-3"><TagInput label="技术栈" tags={entry.techStack} onChange={(techStack) => onChange({ ...entry, techStack })} /></div><div className="mt-3"><SummaryField label="总结句" value={entry.summary ?? ""} onChange={(summary) => onChange({ ...entry, summary })} /></div><div className="mt-3"><BulletList label="项目描述" bullets={entry.bullets} onChange={(bullets) => onChange({ ...entry, bullets })} /></div></>;
}
