import type { EducationEntry, ProjectEntry, WorkEntry } from "@/lib/resume/content";
import { BulletList, SummaryField, TagInput, TextField } from "./fields";
import { DateRangeField, SelectField } from "./DateRangeField";
import { DEGREE_OPTIONS, SCHOOL_TAG_OPTIONS, STUDY_TYPE_OPTIONS } from "@/lib/resume/education-options";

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

export function EducationEntryFields({ entry, onChange, identityLocked = false }: { entry: EducationEntry; onChange: (value: EducationEntry) => void; identityLocked?: boolean }) {
  return <><div className="grid grid-cols-2 gap-3">{identityLocked ? <LockedIdentityField label="学校名称" value={entry.school} /> : <TextField label="学校名称" value={entry.school} onChange={(school) => onChange({ ...entry, school })} placeholder="示例大学" />}<SelectField label="学校标签" value={entry.schoolTag} onChange={(schoolTag) => onChange({ ...entry, schoolTag })} options={SCHOOL_TAG_OPTIONS} /><TextField label="专业" value={entry.major} onChange={(major) => onChange({ ...entry, major })} placeholder="信息管理与信息系统" /><TextField label="学院" value={entry.college} onChange={(college) => onChange({ ...entry, college })} placeholder="管理学院" /><SelectField label="学历" value={entry.degree} onChange={(degree) => onChange({ ...entry, degree })} options={DEGREE_OPTIONS} /><SelectField label="类型" value={entry.studyType} onChange={(studyType) => onChange({ ...entry, studyType })} options={STUDY_TYPE_OPTIONS} /><TextField label="所在城市" value={entry.city} onChange={(city) => onChange({ ...entry, city })} /><TextField label="GPA" value={entry.gpa} onChange={(gpa) => onChange({ ...entry, gpa })} placeholder="3.8 / 4.0" /><div className="col-span-2"><DateRangeField startDate={entry.startDate} endDate={entry.endDate} onChange={(startDate, endDate) => onChange({ ...entry, startDate, endDate })} /></div></div><div className="mt-3"><BulletList label="补充说明" bullets={entry.notes} onChange={(notes) => onChange({ ...entry, notes })} /></div></>;
}
