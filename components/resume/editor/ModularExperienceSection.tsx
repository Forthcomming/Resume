"use client";

import { useEffect, useRef, useState } from "react";
import { Briefcase, ChevronDown, ChevronRight, ChevronUp, FolderKanban, GripVertical, Plus, Settings2, Trash2 } from "lucide-react";
import clsx from "clsx";
import { BulletList, SummaryField, TagInput, TextField } from "./forms/fields";
import { DateRangeField } from "./forms/DateRangeField";
import { SectionVersionModal } from "./SectionVersionModal";
import { ConfirmDialog } from "./ConfirmDialog";
import { EditableSectionTitle } from "./EditableSectionTitle";
import { ExperienceLibraryPicker } from "./ExperienceLibraryPicker";
import { PhrasingSharedNotice, PhrasingSwitcher, SharedBadge } from "./Phrasing";
import type { PhrasingUsage, UsedElsewhere } from "./hooks/usePhrasingUsage";
import { useUnlinkPhrasingConfirmation } from "./hooks/useUnlinkPhrasingConfirmation";
import type { SharedSectionLibrary } from "@/lib/resume/shared-library";
import type { DateDisplayFormat } from "@/lib/resume/date-display";
import { deleteLocalSharedEntryVersion } from "@/lib/resume/shared-library-storage";
import type { ProjectEntry, WorkEntry } from "@/lib/resume/content";
import {
  addEntryModule,
  addEntryVersion,
  deleteEntryModule,
  deleteEntryVersion,
  duplicateEntryVersion,
  renameEntryVersion,
  reorderEntryModules,
  setActiveEntryVersion,
  setEntryEnabled,
  updateActiveEntryVersionContent,
  type EntrySectionId,
  type SectionSubVersion,
  type SectionSubVersionsStore,
} from "@/lib/resume/versions";

/** Removes the phrasing from the shared library first; returns an explanation when it is still in use. */
function removeSharedEntryVersion(
  store: SectionSubVersionsStore,
  sectionId: EntrySectionId,
  entryId: string,
  versionId: string
): string | null {
  const entry = store.entrySections[sectionId].entries[entryId];
  if (!entry || entry.activeVersionId === versionId) return "当前简历正在使用这个写法，请先切换到其他写法再删除。";
  try {
    deleteLocalSharedEntryVersion(sectionId, entryId, versionId, store);
    return null;
  } catch (err) {
    return err instanceof Error ? err.message : "无法删除该写法";
  }
}

export function entryExpandKey(sectionId: EntrySectionId, entryId: string) {
  return `${sectionId}:${entryId}`;
}

export function ModularExperienceSection({
  sectionId,
  title,
  defaultTitle,
  store,
  initialLibrary,
  updateStore,
  dateDisplayFormat,
  onDateDisplayFormatChange,
  expandedKey,
  onToggleExpanded,
  usedElsewhere,
  refreshUsage,
  freshUsageOf,
  resumeTitle,
  onSwitched,
}: {
  sectionId: EntrySectionId;
  title: string;
  defaultTitle: string;
  store: SectionSubVersionsStore;
  initialLibrary: SharedSectionLibrary | null;
  updateStore: (updater: (value: SectionSubVersionsStore) => SectionSubVersionsStore) => void;
  dateDisplayFormat: DateDisplayFormat;
  onDateDisplayFormatChange: (format: DateDisplayFormat) => void;
  expandedKey: string | null;
  onToggleExpanded: (key: string, open?: boolean) => void;
  usedElsewhere: UsedElsewhere;
  refreshUsage: PhrasingUsage["refreshUsage"];
  freshUsageOf: PhrasingUsage["freshUsageOf"];
  resumeTitle: string;
  onSwitched: (message: string, undo: () => void) => void;
}) {
  const section = store.entrySections[sectionId];
  const [dragging, setDragging] = useState<number | null>(null);
  const [dragReadyId, setDragReadyId] = useState<string | null>(null);
  const [manageId, setManageId] = useState<string | null>(null);
  const [removeEntryConfirm, setRemoveEntryConfirm] = useState<{ entryId: string; label: string } | null>(null);
  const { requestUnlink, unlinkDialog } = useUnlinkPhrasingConfirmation(freshUsageOf, resumeTitle);
  const kind = sectionId === "work" ? "实习" : "项目";
  const expandNewEntry = useRef(false);
  const lastEntryId = section.order.at(-1);

  useEffect(() => {
    if (!expandNewEntry.current || !lastEntryId) return;
    expandNewEntry.current = false;
    onToggleExpanded(entryExpandKey(sectionId, lastEntryId), true);
  }, [lastEntryId, sectionId, onToggleExpanded]);

  return (
    <div className="glass-panel overflow-hidden rounded-2xl">
      <div className="flex items-center gap-2 border-b border-line px-3 py-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-signal-soft text-signal">
          {sectionId === "work" ? <Briefcase size={15} strokeWidth={2} /> : <FolderKanban size={15} strokeWidth={2} />}
        </span>
        <span className="text-[13px] font-semibold text-ink">{defaultTitle}</span>
        <span className="ml-auto text-[11px] text-ink-muted">显示 {section.order.filter((id) => section.entries[id]?.enabled).length} 条</span>
      </div>
      <div className="space-y-1.5 p-3">
        {section.order.map((entryId, index) => {
          const entry = section.entries[entryId];
          if (!entry) return null;
          const active = entry.versions.find((item) => item.id === entry.activeVersionId) ?? entry.versions[0];
          if (!active) return null;
          const key = entryExpandKey(sectionId, entryId);
          const expanded = expandedKey === key;
          const label = sectionId === "work"
            ? ((active.content as WorkEntry).company || `实习经历 ${index + 1}`)
            : ((active.content as ProjectEntry).name || `项目经历 ${index + 1}`);
          const names = entry.versions.map(({ name }) => name);
          const usageOf = (versionId: string) => usedElsewhere({ sectionId, entryId, versionId });
          const usedBy = usageOf(active.id);
          const switchTo = (versionId: string, message: string) => {
            const previous = active.id;
            updateStore((value) => setActiveEntryVersion(value, sectionId, entryId, versionId));
            onSwitched(message, () => updateStore((value) => setActiveEntryVersion(value, sectionId, entryId, previous)));
          };
          const addPhrasing = (name: string, message: string) => {
            const previous = active.id;
            updateStore((value) => addEntryVersion(value, sectionId, entryId, name, { content: active.content }));
            onToggleExpanded(key, true);
            onSwitched(message, () => updateStore((value) => setActiveEntryVersion(value, sectionId, entryId, previous)));
          };
          const blockedReason = (version: SectionSubVersion) => {
            const users = usageOf(version.id);
            return users.length ? `「${version.name}」正被${users.map(({ title: name }) => `「${name}」`).join("、")}使用，不能删除。请先在那些简历切换到其他写法。` : null;
          };
          return (
            <div
              key={entryId}
              draggable={dragReadyId === entryId}
              onDragStart={() => setDragging(index)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => {
                if (dragging !== null) updateStore((value) => reorderEntryModules(value, sectionId, dragging, index));
                setDragging(null);
                setDragReadyId(null);
              }}
              onDragEnd={() => {
                setDragging(null);
                setDragReadyId(null);
              }}
              className={clsx("rounded-xl border px-2.5 py-1.5 transition-[background-color,border-color,box-shadow]", expanded ? "border-signal/50 bg-white shadow-glass ring-1 ring-signal/40" : "border-transparent bg-fog-soft hover:border-line hover:bg-white", dragging === index && "opacity-40")}
            >
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  aria-label={`拖动排序${label}`}
                  onMouseDown={() => setDragReadyId(entryId)}
                  onMouseUp={() => setDragReadyId(null)}
                  onBlur={() => setDragReadyId(null)}
                  className="flex h-8 w-5 cursor-grab items-center justify-center text-ink-muted active:cursor-grabbing"
                >
                  <GripVertical size={14} />
                </button>
                <button
                  type="button"
                  aria-expanded={expanded}
                  aria-controls={`entry-body-${entryId}`}
                  onClick={() => onToggleExpanded(key)}
                  className={clsx("flex min-w-[6rem] flex-1 items-center gap-1 rounded-lg px-1 py-1.5 text-left text-[13px] font-medium hover:bg-white/70", entry.enabled ? "text-ink" : "text-ink-muted")}
                >
                  <ChevronRight size={14} className={clsx("shrink-0 text-ink-muted transition-transform", expanded && "rotate-90")} />
                  <span className="truncate">{label}</span>
                </button>
                {entry.versions.length > 1 || usedBy.length > 0 ? (
                  <PhrasingSwitcher
                    label={label}
                    versions={entry.versions}
                    activeVersionId={entry.activeVersionId}
                    onSelect={(versionId) => switchTo(versionId, `「${label}」已换成「${entry.versions.find(({ id }) => id === versionId)?.name ?? ""}」`)}
                    onManage={() => {
                      void refreshUsage();
                      setManageId(entryId);
                    }}
                  />
                ) : null}
                <SharedBadge usedBy={usedBy} />
                <button
                  type="button"
                  role="switch"
                  aria-checked={entry.enabled}
                  aria-label={`在当前简历中显示${label}`}
                  onClick={() => updateStore((value) => setEntryEnabled(value, sectionId, entryId, !entry.enabled))}
                  className="flex h-7 items-center gap-1.5 rounded-full px-1.5 text-[11px] text-ink-muted transition-colors hover:bg-white"
                >
                  <span className={clsx("relative h-5 w-[34px] shrink-0 rounded-full transition-colors", entry.enabled ? "bg-signal" : "bg-fog-deep")}>
                    <span className={clsx("absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.25)] transition-all", entry.enabled ? "left-[16px]" : "left-0.5")} />
                  </span>
                  {entry.enabled ? "显示" : "隐藏"}
                </button>
              </div>

              {expanded && usedBy.length > 0 ? (
                <div className="mt-1 rounded-xl bg-amber-50/60 px-3 py-2 pl-6">
                  <PhrasingSharedNotice
                    usedBy={usedBy}
                    onUnlink={() => {
                      requestUnlink({
                        target: { sectionId, entryId, versionId: active.id },
                        activeName: active.name,
                        existingNames: names,
                        initialUsedBy: usedBy,
                        onConfirm: (name) => addPhrasing(name, `已取消共用，当前简历改用「${name}」`),
                      });
                    }}
                  />
                </div>
              ) : null}

              {expanded ? (
                <div id={`entry-body-${entryId}`} className="mt-3 border-t border-ink-soft/10 pt-3">
                  <div className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="flex-1" />
                    {usedBy.length === 0 && entry.versions.length === 1 ? (
                      <button
                        type="button"
                        onClick={() => {
                          void refreshUsage();
                          setManageId(entryId);
                        }}
                        className="flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[11px] text-ink-muted transition-colors hover:bg-fog-soft hover:text-ink"
                      >
                        <Settings2 size={12} />
                        写法管理…
                      </button>
                    ) : null}
                  </div>
                  {sectionId === "work" ? (
                    <WorkFields entry={active.content as WorkEntry} onChange={(next) => updateStore((value) => updateActiveEntryVersionContent(value, "work", entryId, next))} dateDisplayFormat={dateDisplayFormat} onDateDisplayFormatChange={onDateDisplayFormatChange} />
                  ) : (
                    <ProjectFields entry={active.content as ProjectEntry} onChange={(next) => updateStore((value) => updateActiveEntryVersionContent(value, "project", entryId, next))} dateDisplayFormat={dateDisplayFormat} onDateDisplayFormatChange={onDateDisplayFormatChange} />
                  )}
                  <div className="mt-4 flex justify-end">
                    <button type="button" onClick={() => setRemoveEntryConfirm({ entryId, label })} className="flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] text-ink-muted hover:bg-red-50 hover:text-red-600"><Trash2 size={12} />从当前简历移除</button>
                  </div>
                </div>
              ) : null}

              <SectionVersionModal open={manageId === entryId} sectionTitle={label} versions={entry.versions} activeVersionId={entry.activeVersionId} onActiveVersionChange={(versionId) => versionId !== active.id && switchTo(versionId, `「${label}」已换成「${entry.versions.find(({ id }) => id === versionId)?.name ?? ""}」`)} onCreateSubVersion={(name) => updateStore((value) => addEntryVersion(value, sectionId, entryId, name))} onRenameSubVersion={(versionId, name) => updateStore((value) => renameEntryVersion(value, sectionId, entryId, versionId, name))} onDuplicateSubVersion={(versionId) => updateStore((value) => duplicateEntryVersion(value, sectionId, entryId, versionId))} onDeleteSubVersion={(versionId) => { const error = removeSharedEntryVersion(store, sectionId, entryId, versionId); if (!error) updateStore((value) => deleteEntryVersion(value, sectionId, entryId, versionId)); return error; }} deleteBlockedReason={blockedReason} usageOf={usageOf} onClose={() => setManageId(null)} />
            </div>
          );
        })}
        <div className="flex flex-wrap gap-2 pt-1">
          <ExperienceLibraryPicker section={sectionId} store={store} initialLibrary={initialLibrary} updateStore={updateStore} onSwitched={onSwitched} />
          <button type="button" onClick={() => { expandNewEntry.current = true; updateStore((value) => addEntryModule(value, sectionId)); }} className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-[10px] border-[1.5px] border-dashed border-[#C9C2E8] text-[12px] font-medium text-ink-soft transition-colors hover:border-signal hover:bg-white hover:text-signal"><Plus size={14} />新写一段{kind}经历</button>
        </div>
      </div>
      {unlinkDialog}
      <ConfirmDialog
        open={removeEntryConfirm !== null}
        title="从当前简历移除？"
        description={removeEntryConfirm ? `确定将「${removeEntryConfirm.label}」从当前简历移除？这段经历仍保留在「我的经历」里，可随时再添加。` : undefined}
        confirmLabel="移除"
        tone="danger"
        onConfirm={() => {
          if (!removeEntryConfirm) return;
          updateStore((value) => deleteEntryModule(value, sectionId, removeEntryConfirm.entryId));
          setRemoveEntryConfirm(null);
        }}
        onClose={() => setRemoveEntryConfirm(null)}
      />
    </div>
  );
}

function WorkFields({ entry, onChange, dateDisplayFormat, onDateDisplayFormatChange }: { entry: WorkEntry; onChange: (value: WorkEntry) => void; dateDisplayFormat: DateDisplayFormat; onDateDisplayFormatChange: (value: DateDisplayFormat) => void }) {
  return <><div className="grid grid-cols-2 gap-3"><TextField label="公司" value={entry.company} onChange={(company) => onChange({ ...entry, company })} /><TextField label="职位" value={entry.title} onChange={(title) => onChange({ ...entry, title })} /><TextField label="工作地点" value={entry.location} onChange={(location) => onChange({ ...entry, location })} /><div className="col-span-2"><DateRangeField startDate={entry.startDate} endDate={entry.endDate} onChange={(startDate, endDate) => onChange({ ...entry, startDate, endDate })} dateDisplayFormat={dateDisplayFormat} onDateDisplayFormatChange={onDateDisplayFormatChange} /></div></div><div className="mt-3"><SummaryField label="总结句" value={entry.summary ?? ""} onChange={(summary) => onChange({ ...entry, summary })} /></div><div className="mt-3"><BulletList label="工作内容" bullets={entry.bullets} onChange={(bullets) => onChange({ ...entry, bullets })} /></div></>;
}

function ProjectFields({ entry, onChange, dateDisplayFormat, onDateDisplayFormatChange }: { entry: ProjectEntry; onChange: (value: ProjectEntry) => void; dateDisplayFormat: DateDisplayFormat; onDateDisplayFormatChange: (value: DateDisplayFormat) => void }) {
  return <><div className="grid grid-cols-2 gap-3"><TextField label="项目名称" value={entry.name} onChange={(name) => onChange({ ...entry, name })} /><TextField label="角色" value={entry.role} onChange={(role) => onChange({ ...entry, role })} /><div className="col-span-2"><DateRangeField startDate={entry.startDate} endDate={entry.endDate} onChange={(startDate, endDate) => onChange({ ...entry, startDate, endDate })} dateDisplayFormat={dateDisplayFormat} onDateDisplayFormatChange={onDateDisplayFormatChange} /></div><div className="col-span-2"><TextField label="链接" value={entry.link} onChange={(link) => onChange({ ...entry, link })} /></div></div><div className="mt-3"><TagInput label="技术栈" tags={entry.techStack} onChange={(techStack) => onChange({ ...entry, techStack })} /></div><div className="mt-3"><SummaryField label="总结句" value={entry.summary ?? ""} onChange={(summary) => onChange({ ...entry, summary })} /></div><div className="mt-3"><BulletList label="项目描述" bullets={entry.bullets} onChange={(bullets) => onChange({ ...entry, bullets })} /></div></>;
}
