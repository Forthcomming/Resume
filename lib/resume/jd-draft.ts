import type { JdAdaptationPlan, JdRecommendationAction as Action } from "@/types/jd-tailoring";
import type { SharedSectionLibrary } from "./shared-library";
import { buildTailoredWorkspace } from "./tailored-copy";
import { applyTailoringActions, selectCompatibleActions, stableSerialize } from "./tailoring";
import {
  composeFromSectionSubVersions, createSubVersion, sanitizeSectionSubVersionsStore,
  setActiveEntryVersion, setActiveSectionVersion, setEntryEnabled, updateActiveEntryVersionContent,
  type SectionBucket, type SectionSubVersion, type SectionSubVersionsStore as Store,
} from "./versions";

export type Rewrite = Extract<Action, { type: "rewrite_entry_bullet" }>;
export type Draft = {
  store: Store;
  applied: Store;
  actions: Action[];
  undone: string[];
};

export const targetKey = (action: Action) =>
  "entryId" in action ? `${action.sectionId}:${action.entryId}` : action.sectionId;

export function startDraft(source: Store, title: string, plan: JdAdaptationPlan): Draft {
  const visibility = plan.actions.filter(a => a.type === "set_entry_enabled" && a.sectionId !== "education");
  const switches = plan.actions.filter(a => a.type === "switch_entry_version" || a.type === "switch_section_version");
  const rewrites = plan.actions.filter(a => a.type === "rewrite_entry_bullet" || a.type === "rewrite_summary");
  const actionIds = selectCompatibleActions([...visibility, ...switches, ...rewrites]);
  const actions = plan.actions.filter(a => {
    if (!actionIds.includes(a.id)) return false;
    if (a.type === "switch_section_version") return source.sections[a.sectionId].activeVersionId !== a.toVersionId;
    if (a.type === "rewrite_summary") return true;
    const entry = source.entrySections[a.sectionId].entries[a.entryId];
    if (!entry) return false;
    if (a.type === "set_entry_enabled") return entry.enabled !== a.enabled;
    if (!entry.enabled && !visibility.some(v => targetKey(v) === targetKey(a))) return false;
    return a.type !== "switch_entry_version" || entry.activeVersionId !== a.toVersionId;
  });
  const { versionStore } = buildTailoredWorkspace({
    sourceTitle: title, sourceContent: composeFromSectionSubVersions(source), sourceStore: source,
    expectedFingerprint: plan.sourceFingerprint, plan, selected: { actionIds: actions.map(a => a.id) },
    outputTitle: plan.jobTitle,
  });
  return { store: versionStore, applied: versionStore, actions, undone: [] };
}

function active(bucket?: SectionBucket) {
  return bucket?.versions.find(v => v.id === bucket.activeVersionId);
}

function line(store: Store, action: Rewrite) {
  const entry = store.entrySections[action.sectionId].entries[action.entryId];
  const content = entry?.versions.find(v => v.id === entry.activeVersionId)?.content;
  return content && "bullets" in content ? content.bullets[action.bulletIndex] : undefined;
}

// Manual changes supersede the corresponding AI decision, not the whole resume.
export function manuallyChanged(draft: Draft, action: Action) {
  const { store, applied } = draft;
  if (action.type === "switch_section_version" || action.type === "rewrite_summary") {
    // Compare selection + content, not version metadata: streamed merges create
    // the same logical version in both stores with matching ids but distinct timestamps.
    const current = store.sections[action.sectionId];
    const expected = applied.sections[action.sectionId];
    return current.activeVersionId !== expected.activeVersionId ||
      stableSerialize(active(current)?.content) !== stableSerialize(active(expected)?.content);
  }
  const current = store.entrySections[action.sectionId].entries[action.entryId];
  const expected = applied.entrySections[action.sectionId].entries[action.entryId];
  if (!current || !expected || current.enabled !== expected.enabled) return true;
  if (action.type === "set_entry_enabled") return false;
  if (current.activeVersionId !== expected.activeVersionId) return true;
  if (action.type === "rewrite_entry_bullet") return line(store, action) !== line(applied, action);
  return stableSerialize(active(current)?.content) !== stableSerialize(active(expected)?.content);
}

function replaceLine(store: Store, action: Rewrite, text: string) {
  const entry = store.entrySections[action.sectionId].entries[action.entryId];
  const content = entry.versions.find(v => v.id === entry.activeVersionId)?.content;
  if (!content || !("bullets" in content)) return store;
  const bullets = [...content.bullets];
  bullets[action.bulletIndex] = text;
  return updateActiveEntryVersionContent(store, action.sectionId, action.entryId, { ...content, bullets });
}

export function changeDecision(draft: Draft, source: Store, action: Action, suggestion?: string): Draft {
  if (manuallyChanged(draft, action) || paused(draft, action)) return draft;
  const restore = draft.undone.includes(action.id) || !!suggestion;
  const undone = new Set(draft.undone);
  if (restore) undone.delete(action.id);
  else undone.add(action.id);
  const actions = draft.actions.map(a => a.id === action.id && a.type === "rewrite_entry_bullet" && suggestion
    ? { ...a, suggested: suggestion } : a);
  function update(store: Store) {
    const a = action;
    if (a.type === "set_entry_enabled") return setEntryEnabled(store, a.sectionId, a.entryId, restore ? a.enabled : !a.enabled);
    if (a.type === "switch_section_version") {
      return setActiveSectionVersion(store, a.sectionId, restore ? a.toVersionId : source.sections[a.sectionId].activeVersionId);
    }
    if (a.type === "rewrite_summary") {
      const generated = store.sections.summary.versions.find(v =>
        v.createdBy === "ai" && !source.sections.summary.versions.some(o => o.id === v.id));
      if (!generated) return store;
      return setActiveSectionVersion(store, "summary", restore ? generated.id : source.sections.summary.activeVersionId);
    }
    const original = source.entrySections[a.sectionId].entries[a.entryId];
    const entry = store.entrySections[a.sectionId].entries[a.entryId];
    const key = targetKey(a);
    const changes = actions.filter(item => targetKey(item) === key && item.type === "rewrite_entry_bullet");
    const generated = entry.versions.find(v => !original.versions.some(o => o.id === v.id) && v.createdBy === "ai");
    if (a.type === "switch_entry_version") {
      const target = generated && changes.some(c => !undone.has(c.id)) ? generated.id : a.toVersionId;
      return setActiveEntryVersion(store, a.sectionId, a.entryId, restore ? target : original.activeVersionId);
    }
    if (!generated) return store;
    const selected = setActiveEntryVersion(store, a.sectionId, a.entryId, generated.id);
    const next = replaceLine(selected, a, suggestion || (restore ? a.suggested : a.original));
    const base = original.versions.find(v => v.id === a.versionId);
    const hasManualEdits = JSON.stringify(active(draft.store.entrySections[a.sectionId].entries[a.entryId])) !==
      JSON.stringify(active(draft.applied.entrySections[a.sectionId].entries[a.entryId]));
    if (changes.every(c => undone.has(c.id)) && !hasManualEdits &&
        JSON.stringify(active(next.entrySections[a.sectionId].entries[a.entryId])?.content) === JSON.stringify(base?.content)) {
      const switched = actions.some(c => c.type === "switch_entry_version" && targetKey(c) === key && !undone.has(c.id));
      return setActiveEntryVersion(next, a.sectionId, a.entryId, switched ? a.versionId : original.activeVersionId);
    }
    return next;
  }
  return { store: update(draft.store), applied: update(draft.applied), actions, undone: Array.from(undone) };
}

export function finalDraft(draft: Draft, source: Store) {
  const store = sanitizeSectionSubVersionsStore(draft.store);
  for (const id of ["work", "project"] as const) {
    for (const key of store.entrySections[id].order) {
      const entry: SectionBucket = store.entrySections[id].entries[key];
      const original = source.entrySections[id].entries[key];
      if (!original) continue;
      entry.versions = entry.versions.filter(v => v.createdBy !== "ai" || v.id === entry.activeVersionId ||
        original.versions.some(previous => previous.id === v.id));
    }
  }
  // A blank education assembly is a legacy signal to attach the entire library.
  // Retain explicit disabled pointers when the user removed the last school.
  if (!draft.store.entrySections.education.order.length) {
    store.entrySections.education = { order: [], entries: {} };
    for (const version of store.sections.education.versions) version.content = { entries: [] };
    for (const id of source.entrySections.education.order) {
      store.entrySections.education.order.push(id);
      store.entrySections.education.entries[id] = { ...source.entrySections.education.entries[id], enabled: false };
    }
  }
  return store;
}

export function paused(draft: Draft, action: Action) {
  return draft.actions.some(other => targetKey(other) === targetKey(action) && draft.undone.includes(other.id) &&
    ((other.type === "switch_entry_version" && action.type === "rewrite_entry_bullet") ||
     (other.type === "set_entry_enabled" && other.enabled && action.type !== "set_entry_enabled")));
}

// Fork edited versions at the persistence boundary; never publish a modification
// under an existing library id. Education has one version per independent entry.
export function isolateDraft(store: Store, library: SharedSectionLibrary) {
  const result = sanitizeSectionSubVersionsStore(store);
  function fork(bucket: SectionBucket, versions: SectionSubVersion[]) {
    let changed = false;
    for (const version of bucket.versions) {
      const previous = versions.find(v => v.id === version.id);
      if (!previous || (previous.name === version.name &&
          stableSerialize(previous.content) === stableSerialize(version.content))) continue;
      const copy = createSubVersion(`${version.name} · 副本`, version.content);
      if (bucket.activeVersionId === version.id) bucket.activeVersionId = copy.id;
      Object.assign(version, copy);
      changed = true;
    }
    return changed;
  }
  for (const id of result.sectionOrder) fork(result.sections[id], library.sections[id].versions);
  for (const id of ["education", "work", "project"] as const) {
    const section = result.entrySections[id];
    for (const entryId of section.order) {
      const entry = section.entries[entryId];
      const previous = library.entrySections[id].entries[entryId]?.versions ?? [];
      const changed = fork(entry, previous);
      if (id === "education" && changed) {
        const education = result.entrySections.education;
        const copy = education.entries[entryId];
        const newId = crypto.randomUUID();
        education.entries[newId] = { ...copy, id: newId, versions: copy.versions.filter(v => v.id === copy.activeVersionId) };
        education.order = education.order.map(key => key === entryId ? newId : key);
        delete education.entries[entryId];
      }
    }
  }
  return result;
}

/**
 * Merge pass-2 rewrite actions into a live draft as they stream in.
 * Both stores must receive identical version ids — the manual-edit detector
 * compares them — so the two applications share one pre-generated id sequence
 * consumed in the same deterministic order.
 */
export function mergeRewriteActions(draft: Draft, newActions: Action[], versionName: string): Draft {
  if (!newActions.length) return draft;
  const ids = Array.from({ length: newActions.length + 1 }, () => crypto.randomUUID());
  const sequence = () => {
    let index = 0;
    return () => ids[index++];
  };
  return {
    ...draft,
    store: applyTailoringActions(draft.store, newActions, versionName, { nextId: sequence() }),
    applied: applyTailoringActions(draft.applied, newActions, versionName, { nextId: sequence() }),
    actions: [...draft.actions, ...newActions],
  };
}
