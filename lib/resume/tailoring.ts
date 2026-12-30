import type { ProjectEntry, ResumeContent, WorkEntry } from "@/lib/resume/content";
import {
  addEntryVersion,
  addSectionSubVersion,
  sanitizeSectionSubVersionsStore,
  setActiveEntryVersion,
  setActiveSectionVersion,
  setEntryEnabled,
  type SectionSubVersionsStore,
} from "@/lib/resume/versions";
import type { JdRecommendationAction } from "@/types/jd-tailoring";

export function stableSerialize(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableSerialize).join(",")}]`;
  const record = value as Record<string, unknown>;
  return `{${Object.keys(record).sort().map((key) => `${JSON.stringify(key)}:${stableSerialize(record[key])}`).join(",")}}`;
}

function fnv1a(value: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) { hash ^= value.charCodeAt(index); hash = Math.imul(hash, 0x01000193); }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

export function createWorkspaceFingerprint(title: string, content: ResumeContent, store: SectionSubVersionsStore): string {
  return fnv1a(stableSerialize({ title, content, store }));
}

export function defaultTailoredResumeTitle(companyName: string, jobTitle: string): string {
  const company = companyName.trim(); const job = jobTitle.trim();
  return company ? `${company}·${job}` : `${job}·定制版`;
}

type EntryRewrite = Extract<JdRecommendationAction, { type: "rewrite_entry_bullet" }>;

function conflicts(a: JdRecommendationAction, b: JdRecommendationAction) {
  if (a.sectionId !== b.sectionId) return false;
  if (a.type === "switch_section_version" || b.type === "switch_section_version") return true;
  if (a.type === "rewrite_summary" || b.type === "rewrite_summary") return a.type === b.type;
  if (!("entryId" in a) || !("entryId" in b)) return false;
  if (a.entryId !== b.entryId) return false;
  if (a.type === "set_entry_enabled") return !a.enabled || b.type === "set_entry_enabled";
  if (b.type === "set_entry_enabled") return !b.enabled;
  if (a.type === "switch_entry_version") return b.type === "switch_entry_version" || (b.type === "rewrite_entry_bullet" && a.toVersionId !== b.versionId);
  if (b.type === "switch_entry_version") return a.type === "rewrite_entry_bullet" && b.toVersionId !== a.versionId;
  if (a.type !== "rewrite_entry_bullet" || b.type !== "rewrite_entry_bullet") return false;
  return a.versionId !== b.versionId || a.bulletIndex === b.bulletIndex;
}

/** First choice wins. Put the user's latest click first when updating selection. */
export function selectCompatibleActions(actions: JdRecommendationAction[]) {
  const selected: JdRecommendationAction[] = [];
  for (const action of actions) {
    if (!selected.some(other => conflicts(action, other))) selected.push(action);
  }
  return selected.map(action => action.id);
}

export function applyTailoringActions(sourceStore: SectionSubVersionsStore, actions: JdRecommendationAction[], versionName: string, options?: { nextId?: () => string }): SectionSubVersionsStore {
  let result = sanitizeSectionSubVersionsStore(sourceStore);
  const finalEnabled = new Map<string, boolean>();
  for (const action of actions) if (action.type === "set_entry_enabled") finalEnabled.set(`${action.sectionId}:${action.entryId}`, action.enabled);
  const effective = actions.filter(action => !("entryId" in action) || action.type === "set_entry_enabled" ||
    finalEnabled.get(`${action.sectionId}:${action.entryId}`) !== false);
  if (selectCompatibleActions(effective).length !== effective.length) throw new Error("所选调整有冲突，请重新选择写法");
  for (const action of actions) {
    if (action.sectionId === "education" && action.type !== "set_entry_enabled") {
      throw new Error("教育经历不支持切换或创建写法");
    }
  }

  for (const action of actions) {
    if (action.type !== "rewrite_summary") continue;
    const bucket = result.sections.summary;
    const activeVersion = bucket.versions.find((version) => version.id === bucket.activeVersionId);
    if (!activeVersion || activeVersion.content.text.trim() !== action.original.trim()) {
      throw new Error("原始个人优势已变化");
    }
    result = addSectionSubVersion(result, "summary", versionName, {
      content: { text: action.suggested.trim() },
      createdBy: "ai",
      id: options?.nextId?.(),
    });
  }

  for (const action of actions) {
    if (action.type !== "set_entry_enabled") continue;
    result = setEntryEnabled(result, action.sectionId, action.entryId, action.enabled);
  }
  for (const action of actions) {
    if (action.type === "switch_entry_version") {
      if (finalEnabled.get(`${action.sectionId}:${action.entryId}`) === false) continue;
      const entry = result.entrySections[action.sectionId].entries[action.entryId];
      if (!entry?.versions.some((version) => version.id === action.toVersionId)) throw new Error("推荐经历版本不存在");
      result = setActiveEntryVersion(result, action.sectionId, action.entryId, action.toVersionId);
    }
    if (action.type === "switch_section_version") result = setActiveSectionVersion(result, action.sectionId, action.toVersionId);
  }

  const rewrites = new Map<string, EntryRewrite[]>();
  for (const action of actions) {
    if (action.type === "rewrite_entry_bullet") {
      if (finalEnabled.get(`${action.sectionId}:${action.entryId}`) === false) continue;
      const key = `${action.sectionId}:${action.entryId}:${action.versionId}`;
      rewrites.set(key, [...(rewrites.get(key) ?? []), action]);
    }
  }
  for (const group of Array.from(rewrites.values())) {
    const first = group[0]; const entry = result.entrySections[first.sectionId].entries[first.entryId];
    const source = entry?.versions.find((version) => version.id === first.versionId);
    if (!entry || !source) throw new Error("推荐经历版本不存在");
    const next = JSON.parse(JSON.stringify(source.content)) as WorkEntry | ProjectEntry;
    const lines = next.bullets;
    for (const action of group) {
      if (lines[action.bulletIndex] !== action.original) throw new Error("原始 Bullet 已变化");
      lines[action.bulletIndex] = action.suggested.trim();
    }
    // Add a NEW shared-library version; never mutate source version.content.
    result = addEntryVersion(result, first.sectionId, first.entryId, versionName, {
      content: next,
      createdBy: "ai",
      id: options?.nextId?.(),
    });
  }
  return result;
}
