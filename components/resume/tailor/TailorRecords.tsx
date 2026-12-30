"use client";

import { Briefcase, ChevronDown, FolderKanban, Layers3, Loader2, RefreshCw, Undo2 } from "lucide-react";
import { manuallyChanged, paused, targetKey, type Draft, type Rewrite } from "@/lib/resume/jd-draft";
import { DEFAULT_SECTION_LABELS, type SectionSubVersionsStore as Store } from "@/lib/resume/versions";
import type { JdAdaptationPlan, JdRecommendationAction as Action } from "@/types/jd-tailoring";

export function previewTarget(action: Action, store: Store) {
  if (!("entryId" in action)) return action.sectionId;
  const section = store.entrySections[action.sectionId];
  const index = section.order.filter(id => section.entries[id]?.enabled).indexOf(action.entryId);
  return index < 0 ? null : `${action.sectionId}:${index}`;
}

function focusPreview(action: Action, store: Store, source: Store, setBefore: (value: boolean) => void) {
  const current = previewTarget(action, store);
  const key = current ?? previewTarget(action, source);
  if (!key || !window.matchMedia("(min-width:1024px)").matches) return;
  setBefore(!current);
  requestAnimationFrame(() => {
    // Each printed page clips a copy of the whole document. Target the visible slice.
    const matches = document.querySelectorAll<HTMLElement>(`[data-resume-print-page] [data-jd-target="${key}"]`);
    const element = Array.from(matches).find(node => {
      const page = node.closest("[data-resume-print-page]")!.getBoundingClientRect();
      const rect = node.getBoundingClientRect();
      return rect.bottom > page.top && rect.top < page.bottom;
    });
    element?.scrollIntoView({ block: "center", behavior: "smooth" });
    element?.animate([{ backgroundColor: "rgba(124,92,252,.18)" }, { backgroundColor: "transparent" }], { duration: 1600 });
  });
}

function labelOf(action: Action, source: Store) {
  if (!("entryId" in action)) return DEFAULT_SECTION_LABELS[action.sectionId];
  const entry = source.entrySections[action.sectionId].entries[action.entryId];
  const content = entry.versions.find(v => v.id === entry.activeVersionId)?.content;
  return (content && ("company" in content ? content.company : "name" in content ? content.name : content.school)) || DEFAULT_SECTION_LABELS[action.sectionId];
}

function description(action: Action, source: Store) {
  if (action.type === "set_entry_enabled") return action.enabled ? "选入简历" : "未选用";
  if (action.type === "rewrite_entry_bullet") return "优化表达";
  const bucket = action.type === "switch_section_version" ? source.sections[action.sectionId]
    : source.entrySections[action.sectionId].entries[action.entryId];
  const name = (id: string) => bucket.versions.find(v => v.id === id)?.name;
  return `${name(bucket.activeVersionId)} → ${name(action.toVersionId)}`;
}

type Props = {
  source: Store;
  draft?: Draft;
  plan?: JdAdaptationPlan;
  loading: boolean;
  expanded: string;
  setExpanded: (key: string) => void;
  setBefore: (value: boolean) => void;
  retrying: string;
  retry: (action: Rewrite) => void;
  toggle: (action: Action) => void;
};

export function TailorRecords({ source, draft, plan, loading, expanded, setExpanded, setBefore, retrying, retry, toggle }: Props) {
  if (loading) return (
    <div role="status" className="space-y-4 p-5">
      <div className="flex items-center gap-2 text-sm text-ink-soft"><Loader2 size={16} className="animate-spin text-signal" />正在筛选经历和写法…</div>
      {[1, 2, 3].map(i => <div key={i} className="glass-panel space-y-4 rounded-2xl p-5 motion-safe:animate-pulse">
        <div className="h-3 w-1/3 rounded-full bg-signal-soft" /><div className="h-2 w-5/6 rounded-full bg-fog-soft" />
        <div className="h-2 w-2/3 rounded-full bg-fog-soft" />
      </div>)}
    </div>
  );
  if (!plan || !draft) return null;
  const groups = new Map<string, Action[]>();
  for (const action of draft.actions) {
    const key = targetKey(action);
    groups.set(key, [...(groups.get(key) ?? []), action]);
  }
  return (
    <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
      <div>
        <p className="text-xs text-ink-muted">目标岗位</p>
        <h2 className="mt-1 break-words text-lg font-semibold tracking-tight">{[plan.companyName, plan.jobTitle].filter(Boolean).join(" · ")}</h2>
      </div>
      {!groups.size && <p className="text-sm leading-6 text-ink-soft">本次没有可应用的调整，已保留原简历内容。</p>}
      {source.sectionOrder.map(section => {
        const entries = Array.from(groups).filter(([, list]) => list[0].sectionId === section);
        if (!entries.length) return null;
        const Icon = section === "work" ? Briefcase : section === "project" ? FolderKanban : Layers3;
        return (
          <section key={section} className="glass-panel overflow-hidden rounded-2xl">
            <h3 className="flex items-center gap-2 border-b border-line px-3 py-2.5 text-[13px] font-semibold">
              <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-signal-soft text-signal"><Icon size={15} /></span>
              {DEFAULT_SECTION_LABELS[section]}
            </h3>
            {entries.map(([key, actions]) => {
              const open = expanded === key;
              const count = actions.filter(a => a.type === "rewrite_entry_bullet").length;
              const summaries = actions.filter(a => a.type !== "rewrite_entry_bullet").map(a => description(a, source));
              if (count) summaries.push(`优化 ${count} 处`);
              const allUndone = actions.every(a => draft.undone.includes(a.id) || paused(draft, a));
              const manual = actions.some(a => manuallyChanged(draft, a));
              return (
                <div id={`record-${key}`} key={key} className="border-b border-line last:border-0">
                  <button aria-expanded={open} className="flex w-full items-center gap-2 px-4 py-3 text-left hover:bg-fog-soft" onClick={() => {
                    setExpanded(open ? "" : key);
                    if (!open) focusPreview(actions[0], draft.store, source, setBefore);
                  }}>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{labelOf(actions[0], source)}</span>
                      <span className="mt-1 block text-xs text-ink-muted">{manual ? "已手动修改" : allUndone ? "已撤销" : summaries.join(" · ")}</span>
                    </span>
                    <ChevronDown size={16} className={`text-ink-muted transition-transform ${open ? "rotate-180" : ""}`} />
                  </button>
                  {open && <div className="divide-y divide-line px-4 pb-1">
                    {actions.map(action => {
                      const undone = draft.undone.includes(action.id);
                      const locked = manuallyChanged(draft, action);
                      const inactive = paused(draft, action);
                      return (
                        <div key={action.id} className="space-y-2 py-3 text-[13px] leading-relaxed">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium">{description(action, source)}</span>
                            {locked || inactive ? <span className="ml-auto text-xs text-ink-muted">{locked ? "已手动修改" : "未应用"}</span> :
                              <button disabled={!!retrying} onClick={() => toggle(action)} className="ml-auto flex items-center gap-1 text-xs text-ink-muted hover:text-signal">
                                <Undo2 size={13} />{undone ? "重新应用" : action.type === "set_entry_enabled" && !action.enabled ? "恢复" : "撤销"}
                              </button>}
                          </div>
                          {action.type === "rewrite_entry_bullet" && (
                            <div className="space-y-2 rounded-xl bg-fog-soft p-3">
                              <p className="text-ink-muted">{action.original}</p>
                              <p className="border-l-2 border-signal pl-2.5 text-ink">{action.suggested}</p>
                              {!locked && !inactive && !undone && <button disabled={!!retrying} onClick={() => retry(action)} className="flex items-center gap-1 text-xs text-signal hover:underline">
                                <RefreshCw className={retrying === action.id ? "animate-spin" : ""} size={12} />换一个写法
                              </button>}
                            </div>
                          )}
                          <p className="text-xs leading-5 text-ink-muted">{action.reason}</p>
                        </div>
                      );
                    })}
                  </div>}
                </div>
              );
            })}
          </section>
        );
      })}
      {plan.requirements.length > 0 && <details className="border-t border-line py-4 text-[13px] text-ink-soft">
        <summary className="cursor-pointer font-medium">查看岗位分析</summary>
        {plan.requirements.map(req => <div className="mt-4 space-y-1" key={req.id}>
          <p className="font-medium">{req.title}</p>
          <p className="text-xs leading-5 text-ink-muted">{req.jdQuote}</p>
          {plan.evidence.filter(item => item.requirementId === req.id).map(item => (
            <p key={item.id} className="border-l-2 border-line pl-2 text-xs leading-5">
              {item.source === "entry" ? item.entryLabel : DEFAULT_SECTION_LABELS[item.sectionId]} · {item.versionName}：{item.text}
            </p>
          ))}
          {req.coverage === "missing" && <p className="text-xs text-ink-muted">现有素材中未找到对应经历</p>}
        </div>)}
      </details>}
    </div>
  );
}
