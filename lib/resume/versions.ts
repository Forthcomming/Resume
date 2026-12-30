import {
  emptyEducationEntry,
  emptyResumeContent,
  emptyProjectEntry,
  emptyWorkEntry,
  normalizeResumeContent,
  normalizeSectionContent,
  type EducationEntry,
  type ProjectEntry,
  type ResumeContent,
  type WorkEntry,
} from "@/lib/resume/content";
import { normalizeMonthValue } from "@/lib/resume/date-display";
import { reorderList } from "@/lib/resume/reorder";

export type SectionId = keyof ResumeContent;

export type SectionCreatedBy = "user" | "ai";

/** One named sub-version within a single section (e.g. ToB / ToC for projects). */
export interface SectionSubVersion<T = unknown> {
  id: string;
  name: string;
  content: T;
  createdAt: string;
  createdBy: SectionCreatedBy;
}

export interface SectionBucket<T = unknown> {
  activeVersionId: string;
  versions: SectionSubVersion<T>[];
}

export type EntrySectionId = "work" | "project" | "education";
export type StandardSectionId = Exclude<SectionId, EntrySectionId>;

/** Any entry-module content shape across work/project/education. */
export type AnyEntryContent = WorkEntry | ProjectEntry | EducationEntry;

export type EntryVersion<T> = SectionSubVersion<T>;

/** A resume/library entry: each phrasing (version) stores the complete entry. */
export interface EntryModule<TEntry> {
  id: string;
  enabled: boolean;
  activeVersionId: string;
  versions: EntryVersion<TEntry>[];
}

export interface EntrySectionStore<TEntry> {
  order: string[];
  entries: Record<string, EntryModule<TEntry>>;
}

export interface SectionSubVersionsStore {
  schemaVersion: 2;
  /** Display order of sections in editor + preview (all sections, including basic_info). */
  sectionOrder: SectionId[];
  /** Custom display labels per section (editor + PDF preview). */
  sectionTitles: Partial<Record<SectionId, string>>;
  /** @deprecated Ignored — single campus preview style. Kept for old payloads. */
  density?: unknown;
  sections: {
    [K in SectionId]: SectionBucket<ResumeContent[K]>;
  };
  entrySections: {
    work: EntrySectionStore<WorkEntry>;
    project: EntrySectionStore<ProjectEntry>;
    education: EntrySectionStore<EducationEntry>;
  };
}

interface LegacySectionSubVersionsStore {
  schemaVersion: 1;
  sectionOrder: SectionId[];
  sectionTitles: Partial<Record<SectionId, string>>;
  density?: unknown;
  sections: { [K in SectionId]: SectionBucket<ResumeContent[K]> };
}

/** @deprecated Old global snapshot model — kept only for migration. */
interface LegacyResumeVersion {
  id: string;
  name: string;
  content: ResumeContent;
  createdAt: string;
}

interface LegacyVersionStore {
  versions: LegacyResumeVersion[];
  compose: Record<SectionId, string>;
}

export const SECTION_IDS: SectionId[] = [
  "basic_info",
  "summary",
  "education",
  "work",
  "project",
  "skills",
];

export const DEFAULT_SECTION_LABELS: Record<SectionId, string> = {
  basic_info: "基本信息",
  summary: "个人优势",
  work: "实习经历",
  education: "教育经历",
  project: "项目经历",
  skills: "技能特长",
};

function sanitizeSectionTitles(
  raw: Partial<Record<SectionId, string>> | undefined
): Partial<Record<SectionId, string>> {
  const result: Partial<Record<SectionId, string>> = {};
  if (!raw || typeof raw !== "object") return result;
  for (const id of SECTION_IDS) {
    const label = raw[id]?.trim();
    if (label && label !== DEFAULT_SECTION_LABELS[id]) {
      result[id] = label;
    }
  }
  return result;
}

export function getSectionDisplayTitle(
  store: SectionSubVersionsStore,
  sectionId: SectionId
): string {
  return (
    store.sectionTitles[sectionId]?.trim() || DEFAULT_SECTION_LABELS[sectionId]
  );
}

export function setSectionDisplayTitle(
  store: SectionSubVersionsStore,
  sectionId: SectionId,
  title: string
): SectionSubVersionsStore {
  const trimmed = title.trim();
  const next = { ...store.sectionTitles };
  if (!trimmed || trimmed === DEFAULT_SECTION_LABELS[sectionId]) {
    delete next[sectionId];
  } else {
    next[sectionId] = trimmed;
  }
  return { ...store, sectionTitles: next };
}

export function sectionSubVersionsKey(resumeId: string): string {
  return `resume-section-subversions:${resumeId}`;
}

/** Legacy key used by the previous global-version composer. */
export function resumeVersionsKey(resumeId: string): string {
  return `resume-versions:${resumeId}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

function newId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `v-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function jsonClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function createSubVersion<T>(
  name: string,
  content: T,
  createdBy: SectionCreatedBy = "user",
  id = newId()
): SectionSubVersion<T> {
  return {
    id,
    name,
    content: jsonClone(content),
    createdAt: nowIso(),
    createdBy,
  };
}

function stableHash(value: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

function stableId(value: string): string {
  return `entry-${stableHash(value)}`;
}

/**
 * Merge legacy entry-level facts into phrasing content, field by field.
 * Deliberately avoids normalizeWorkEntry/normalizeProjectEntry so migration
 * never triggers first-bullet summary promotion — existing data keeps its shape.
 */
function emptyEntryForSection(sectionId: EntrySectionId): AnyEntryContent {
  if (sectionId === "work") return emptyWorkEntry();
  if (sectionId === "project") return emptyProjectEntry();
  return emptyEducationEntry();
}

function mergeLegacyEntryContent(
  emptyEntry: () => AnyEntryContent,
  facts: unknown,
  content: unknown
): AnyEntryContent {
  const base = emptyEntry() as unknown as Record<string, unknown>;
  const source = {
    ...((facts && typeof facts === "object" ? facts : {}) as Record<string, unknown>),
    ...((content && typeof content === "object" ? content : {}) as Record<string, unknown>),
  };
  const merged: Record<string, unknown> = { ...base };
  for (const key of Object.keys(base)) {
    const value = source[key];
    if (Array.isArray(base[key])) {
      merged[key] = Array.isArray(value) ? value.filter((item) => typeof item === "string") : base[key];
    } else if (typeof value === "string") {
      merged[key] = value;
    }
  }
  return merged as unknown as AnyEntryContent;
}

function identityPart(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

function monthIdentityValue(value: string): string {
  const normalized = normalizeMonthValue(value);
  return /^\d{4}-\d{2}$/.test(normalized) ? normalized : "";
}

function entryIdentity(sectionId: EntrySectionId, entry: AnyEntryContent): string {
  if (sectionId === "work") {
    const company = identityPart((entry as WorkEntry).company);
    const startMonth = monthIdentityValue(entry.startDate);
    if (company && startMonth) return [company, startMonth].join("|");
    return [company, startMonth, "content", stableHash(variantSignature(entry))].join("|");
  }
  if (sectionId === "education") {
    const school = identityPart((entry as EducationEntry).school);
    return [
      school,
      identityPart((entry as EducationEntry).major),
      identityPart((entry as EducationEntry).degree),
    ].join("|");
  }
  return [
    identityPart((entry as ProjectEntry).name),
    entry.startDate,
    entry.endDate,
  ].join("|");
}

function variantSignature(value: unknown): string {
  return JSON.stringify(value);
}

function uniqueVersionName<T>(versions: EntryVersion<T>[], requested: string): string {
  const base = requested.trim() || "默认";
  if (!versions.some((version) => version.name === base)) return base;
  let suffix = 2;
  while (versions.some((version) => version.name === `${base} ${suffix}`)) suffix += 1;
  return `${base} ${suffix}`;
}

function createEntrySectionFromFlat(
  sectionId: "work",
  entries: WorkEntry[]
): EntrySectionStore<WorkEntry>;
function createEntrySectionFromFlat(
  sectionId: "project",
  entries: ProjectEntry[]
): EntrySectionStore<ProjectEntry>;
function createEntrySectionFromFlat(
  sectionId: "education",
  entries: EducationEntry[]
): EntrySectionStore<EducationEntry>;
function createEntrySectionFromFlat(
  sectionId: EntrySectionId,
  entries: AnyEntryContent[]
): EntrySectionStore<AnyEntryContent> {
  const result: EntrySectionStore<AnyEntryContent> = { order: [], entries: {} };
  const counts = new Map<string, number>();
  entries.forEach((entry) => {
    const identity = entryIdentity(sectionId, entry);
    const ordinal = (counts.get(identity) ?? 0) + 1;
    counts.set(identity, ordinal);
    const id = stableId(`${sectionId}|${identity}|${ordinal}`);
    const version = createSubVersion(
      "默认",
      jsonClone(entry),
      "user",
      `${id}-default-${stableHash(variantSignature(entry))}`
    );
    result.order.push(id);
    result.entries[id] = {
      id,
      enabled: true,
      activeVersionId: version.id,
      versions: [version],
    };
  });
  return result;
}

function emptyBucket<K extends SectionId>(
  sectionId: K,
  content?: ResumeContent[K]
): SectionBucket<ResumeContent[K]> {
  const version = createSubVersion(
    "默认",
    content ?? emptyResumeContent()[sectionId],
    "user"
  );
  return {
    activeVersionId: version.id,
    versions: [version],
  };
}

export type BodySectionId = Exclude<SectionId, "basic_info">;

/** Non-header body section ids (preview helpers). */
export const REORDERABLE_SECTION_IDS: BodySectionId[] = [
  "summary",
  "work",
  "education",
  "project",
  "skills",
];

export function defaultSectionOrder(): SectionId[] {
  return [...SECTION_IDS];
}

/** Fixed canonical order — the template structure is fixed, reordering is gone. */
export function sanitizeSectionOrder(_order?: SectionId[]): SectionId[] {
  return [...SECTION_IDS];
}

export function getSectionOrder(store: SectionSubVersionsStore): SectionId[] {
  return sanitizeSectionOrder(store.sectionOrder);
}

/** Reorder sections by index within the full sectionOrder array. */
export function reorderSections(
  store: SectionSubVersionsStore,
  fromIndex: number,
  toIndex: number
): SectionSubVersionsStore {
  const order = getSectionOrder(store);
  const next = reorderList(order, fromIndex, toIndex);
  if (next === order) return store;
  return { ...store, sectionOrder: sanitizeSectionOrder(next) };
}

/** Build store from a flat resume content blob (one default sub-version per section). */
export function initSectionSubVersionsStore(
  content: ResumeContent
): SectionSubVersionsStore {
  const normalized = normalizeResumeContent(content);
  return {
    schemaVersion: 2,
    sectionOrder: defaultSectionOrder(),
    sectionTitles: {},
    sections: {
      basic_info: emptyBucket("basic_info", normalized.basic_info),
      summary: emptyBucket("summary", normalized.summary),
      work: emptyBucket("work", normalized.work),
      education: emptyBucket("education", normalized.education),
      project: emptyBucket("project", normalized.project),
      skills: emptyBucket("skills", normalized.skills),
    },
    entrySections: {
      work: createEntrySectionFromFlat("work", normalized.work.entries),
      project: createEntrySectionFromFlat("project", normalized.project.entries),
      education: createEntrySectionFromFlat("education", normalized.education.entries),
    },
  };
}

export function isSectionSubVersionsStore(
  value: unknown
): value is SectionSubVersionsStore {
  if (!value || typeof value !== "object") return false;
  const v = value as SectionSubVersionsStore;
  return (
    v.schemaVersion === 2 &&
    !!v.sections?.basic_info?.versions &&
    !!v.entrySections?.work?.entries &&
    !!v.entrySections?.project?.entries &&
    !!v.entrySections?.education?.entries
  );
}

/**
 * Resume assembly (schemaVersion 1, selection only).
 * Rejects legacy SectionSubVersionsStore (schemaVersion 2) and v1 stores that still carry versions[].
 */
export type ParsedResumeAssemblyConfig = {
  schemaVersion: 1;
  sectionOrder: SectionId[];
  sectionTitles: Partial<Record<SectionId, string>>;
  sections: { [K in SectionId]: { activeVersionId: string } };
  entrySections: {
    work: {
      order: string[];
      entries: Record<string, { enabled: boolean; activeVersionId: string }>;
    };
    project: {
      order: string[];
      entries: Record<string, { enabled: boolean; activeVersionId: string }>;
    };
    education: {
      order: string[];
      entries: Record<string, { enabled: boolean; activeVersionId: string }>;
    };
  };
};

function isAssemblyEntryPointer(
  value: unknown
): value is { enabled: boolean; activeVersionId: string } {
  if (!value || typeof value !== "object") return false;
  const entry = value as Record<string, unknown>;
  if (typeof entry.enabled !== "boolean") return false;
  if (typeof entry.activeVersionId !== "string") return false;
  // Legacy store entry modules carry facts/versions — not assembly.
  if ("versions" in entry || "facts" in entry) return false;
  return true;
}

export function isResumeAssemblyConfig(
  value: unknown
): value is ParsedResumeAssemblyConfig {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  // Legacy projected store uses schemaVersion 2 — never treat as assembly.
  if (v.schemaVersion !== 1) return false;
  if (!Array.isArray(v.sectionOrder)) return false;
  if (!v.sections || typeof v.sections !== "object") return false;

  for (const id of SECTION_IDS) {
    const bucket = (v.sections as Record<string, unknown>)[id];
    if (!bucket || typeof bucket !== "object") return false;
    const b = bucket as Record<string, unknown>;
    if (typeof b.activeVersionId !== "string") return false;
    // Legacy schemaVersion 1 section store still has versions[] — reject.
    if ("versions" in b) return false;
  }

  const entrySections = v.entrySections as
    | {
        work?: { order?: unknown; entries?: Record<string, unknown> };
        project?: { order?: unknown; entries?: Record<string, unknown> };
        education?: { order?: unknown; entries?: Record<string, unknown> };
      }
    | undefined;
  if (!entrySections?.work || !entrySections?.project) return false;
  if (!Array.isArray(entrySections.work.order)) return false;
  if (!Array.isArray(entrySections.project.order)) return false;
  // Pre-migration assemblies have no education pointers; treat missing as valid.
  if (entrySections.education && !Array.isArray(entrySections.education.order)) return false;
  if (!entrySections.work.entries || typeof entrySections.work.entries !== "object") {
    return false;
  }
  if (
    !entrySections.project.entries ||
    typeof entrySections.project.entries !== "object"
  ) {
    return false;
  }
  for (const entry of Object.values(entrySections.work.entries)) {
    if (!isAssemblyEntryPointer(entry)) return false;
  }
  for (const entry of Object.values(entrySections.project.entries)) {
    if (!isAssemblyEntryPointer(entry)) return false;
  }
  if (entrySections.education?.entries) {
    if (typeof entrySections.education.entries !== "object") return false;
    for (const entry of Object.values(entrySections.education.entries)) {
      if (!isAssemblyEntryPointer(entry)) return false;
    }
  }
  return true;
}

function sanitizeAssemblyEntryPointers(
  order: unknown,
  entries: Record<string, unknown> | undefined
): {
  order: string[];
  entries: Record<string, { enabled: boolean; activeVersionId: string }>;
} {
  const safeEntries: Record<
    string,
    { enabled: boolean; activeVersionId: string }
  > = {};
  for (const [id, raw] of Object.entries(entries ?? {})) {
    if (!isAssemblyEntryPointer(raw)) continue;
    safeEntries[id] = {
      enabled: raw.enabled,
      activeVersionId: raw.activeVersionId,
    };
  }
  const safeOrder = (Array.isArray(order) ? order : [])
    .filter((id): id is string => typeof id === "string" && !!safeEntries[id])
    .filter((id, index, list) => list.indexOf(id) === index);
  for (const id of Object.keys(safeEntries)) {
    if (!safeOrder.includes(id)) safeOrder.push(id);
  }
  return { order: safeOrder, entries: safeEntries };
}

/** Parse assembly JSON. Returns null for legacy stores / garbage (caller migrates). */
export function parseResumeAssemblyConfig(
  raw: unknown
): ParsedResumeAssemblyConfig | null {
  if (!isResumeAssemblyConfig(raw)) return null;
  const sections = {} as ParsedResumeAssemblyConfig["sections"];
  for (const id of SECTION_IDS) {
    sections[id] = {
      activeVersionId: raw.sections[id]?.activeVersionId ?? "",
    };
  }
  return {
    schemaVersion: 1,
    sectionOrder: sanitizeSectionOrder(raw.sectionOrder),
    sectionTitles: sanitizeSectionTitles(raw.sectionTitles),
    sections,
    entrySections: {
      work: sanitizeAssemblyEntryPointers(
        raw.entrySections.work.order,
        raw.entrySections.work.entries as Record<string, unknown>
      ),
      project: sanitizeAssemblyEntryPointers(
        raw.entrySections.project.order,
        raw.entrySections.project.entries as Record<string, unknown>
      ),
      education: sanitizeAssemblyEntryPointers(
        raw.entrySections.education?.order,
        raw.entrySections.education?.entries as Record<string, unknown> | undefined
      ),
    },
  };
}

function isLegacySectionSubVersionsStore(
  value: unknown
): value is LegacySectionSubVersionsStore {
  if (!value || typeof value !== "object") return false;
  const v = value as LegacySectionSubVersionsStore;
  return v.schemaVersion === 1 && !!v.sections?.basic_info?.versions;
}

function isLegacyVersionStore(value: unknown): value is LegacyVersionStore {
  if (!value || typeof value !== "object") return false;
  const v = value as LegacyVersionStore;
  return Array.isArray(v.versions) && v.versions.length > 0 && !!v.compose;
}

function migrateSectionBucket<K extends SectionId>(
  sectionId: K,
  legacy: LegacyVersionStore
): SectionBucket<ResumeContent[K]> {
  const versions: SectionSubVersion<ResumeContent[K]>[] = [];
  const seenNames = new Set<string>();

  for (const global of legacy.versions) {
    const name = global.name?.trim() || "默认";
    if (seenNames.has(name)) continue;
    seenNames.add(name);
    const sectionContent = normalizeResumeContent(global.content)[sectionId];
    versions.push(createSubVersion(name, sectionContent, "user", newId()));
  }

  if (versions.length === 0) return emptyBucket(sectionId);

  const activeGlobalId = legacy.compose?.[sectionId];
  const activeGlobal = legacy.versions.find((v) => v.id === activeGlobalId);
  const activeName = activeGlobal?.name?.trim() || versions[0].name;
  const active = versions.find((v) => v.name === activeName) ?? versions[0];

  return {
    activeVersionId: active.id,
    versions,
  };
}

/** Migrate old global snapshot store into per-section sub-versions. */
export function migrateLegacyVersionStore(
  legacy: LegacyVersionStore
): SectionSubVersionsStore {
  const sectionStore: LegacySectionSubVersionsStore = {
    schemaVersion: 1,
    sectionOrder: defaultSectionOrder(),
    sectionTitles: {},
    sections: {
      basic_info: migrateSectionBucket("basic_info", legacy),
      summary: migrateSectionBucket("summary", legacy),
      work: migrateSectionBucket("work", legacy),
      education: migrateSectionBucket("education", legacy),
      project: migrateSectionBucket("project", legacy),
      skills: migrateSectionBucket("skills", legacy),
    },
  };
  return migrateSectionStoreV1(sectionStore);
}

function migrateEntrySectionV1(
  sectionId: "work",
  bucket: SectionBucket<ResumeContent["work"]>
): EntrySectionStore<WorkEntry>;
function migrateEntrySectionV1(
  sectionId: "project",
  bucket: SectionBucket<ResumeContent["project"]>
): EntrySectionStore<ProjectEntry>;
function migrateEntrySectionV1(
  sectionId: "education",
  bucket: SectionBucket<ResumeContent["education"]>
): EntrySectionStore<EducationEntry>;
function migrateEntrySectionV1(
  sectionId: EntrySectionId,
  bucket: SectionBucket<ResumeContent[EntrySectionId]>
): EntrySectionStore<AnyEntryContent> {
  const result: EntrySectionStore<AnyEntryContent> = { order: [], entries: {} };
  const active = bucket.versions.find((version) => version.id === bucket.activeVersionId) ?? bucket.versions[0];
  const orderedVersions = active
    ? [active, ...bucket.versions.filter((version) => version.id !== active.id)]
    : bucket.versions;

  for (const sectionVersion of orderedVersions) {
    const counts = new Map<string, number>();
    for (const rawEntry of sectionVersion.content.entries) {
      const entry = rawEntry as AnyEntryContent;
      const identity = entryIdentity(sectionId, entry);
      const ordinal = (counts.get(identity) ?? 0) + 1;
      counts.set(identity, ordinal);
      const id = stableId(`${sectionId}|${identity}|${ordinal}`);
      const content = jsonClone(entry);
      let entryModule = result.entries[id];
      if (!entryModule) {
        entryModule = {
          id,
          enabled: sectionVersion.id === active?.id,
          activeVersionId: "",
          versions: [],
        };
        result.entries[id] = entryModule;
        result.order.push(id);
      }
      const signature = variantSignature(content);
      let entryVersion = entryModule.versions.find(
        (version) => variantSignature(version.content) === signature
      );
      if (!entryVersion) {
        entryVersion = createSubVersion(
          uniqueVersionName(entryModule.versions, sectionVersion.name),
          content,
          sectionVersion.createdBy,
          `${id}-${sectionVersion.id}`
        );
        entryModule.versions.push(entryVersion);
      }
      if (sectionVersion.id === active?.id) {
        entryModule.enabled = true;
        entryModule.activeVersionId = entryVersion.id;
      } else if (!entryModule.activeVersionId) {
        entryModule.activeVersionId = entryVersion.id;
      }
    }
  }
  return result;
}

export function migrateSectionStoreV1(
  store: LegacySectionSubVersionsStore
): SectionSubVersionsStore {
  return sanitizeSectionSubVersionsStore({
    schemaVersion: 2,
    sectionOrder: store.sectionOrder,
    sectionTitles: store.sectionTitles,
    sections: store.sections,
    entrySections: {
      work: migrateEntrySectionV1("work", store.sections.work),
      project: migrateEntrySectionV1("project", store.sections.project),
      education: migrateEntrySectionV1("education", store.sections.education),
    },
  });
}

function sanitizeSectionBucket<K extends SectionId>(
  sectionId: K,
  bucket: SectionBucket<ResumeContent[K]> | undefined
): SectionBucket<ResumeContent[K]> {
  const versions = (bucket?.versions ?? []).map((v) => ({
    ...v,
    name: v.name?.trim() || "默认",
    createdBy: (v.createdBy === "ai" ? "ai" : "user") as SectionCreatedBy,
    content: normalizeSectionContent(
      sectionId,
      jsonClone(v.content ?? emptyResumeContent()[sectionId])
    ),
  }));

  if (versions.length === 0) return emptyBucket(sectionId);

  const activeId =
    versions.find((v) => v.id === bucket?.activeVersionId)?.id ??
    versions[0].id;

  return {
    activeVersionId: activeId,
    versions,
  };
}

interface LegacyEntryModuleShape {
  id?: string;
  enabled?: boolean;
  /** Legacy entries carry shared facts here; merged into every version on read. */
  facts?: unknown;
  activeVersionId?: string;
  versions?: {
    id?: string;
    name?: string;
    createdAt?: string;
    createdBy?: string;
    content?: unknown;
  }[];
}

function sanitizeEntrySection(
  sectionId: "work",
  value: unknown
): EntrySectionStore<WorkEntry>;
function sanitizeEntrySection(
  sectionId: "project",
  value: unknown
): EntrySectionStore<ProjectEntry>;
function sanitizeEntrySection(
  sectionId: "education",
  value: unknown
): EntrySectionStore<EducationEntry>;
function sanitizeEntrySection(
  sectionId: EntrySectionId,
  value: unknown
): EntrySectionStore<AnyEntryContent> {
  const legacy = (value ?? {}) as { order?: string[]; entries?: Record<string, LegacyEntryModuleShape> };
  const emptyEntry = () => emptyEntryForSection(sectionId);
  const entries: Record<string, EntryModule<AnyEntryContent>> = {};
  for (const [key, raw] of Object.entries(legacy.entries ?? {})) {
    if (!raw || typeof raw !== "object") continue;
    const id = raw.id || key;
    const versions = (raw.versions ?? []).map((version) => ({
      id: version.id || newId(),
      name: version.name?.trim() || "默认",
      createdAt: version.createdAt || nowIso(),
      createdBy: (version.createdBy === "ai" ? "ai" : "user") as SectionCreatedBy,
      // Legacy facts merge; already-migrated entries have no facts, so this is a no-op.
      content: mergeLegacyEntryContent(emptyEntry, raw.facts, version.content),
    }));
    if (versions.length === 0) {
      versions.push(createSubVersion("默认", mergeLegacyEntryContent(emptyEntry, raw.facts, undefined)));
    }
    entries[id] = {
      id,
      enabled: raw.enabled !== false,
      activeVersionId: versions.some((version) => version.id === raw.activeVersionId)
        ? (raw.activeVersionId as string)
        : versions[0].id,
      versions,
    };
  }
  const order = (legacy.order ?? []).filter((id, index, list) => entries[id] && list.indexOf(id) === index);
  for (const id of Object.keys(entries)) if (!order.includes(id)) order.push(id);
  return { order, entries };
}

export function sanitizeSectionSubVersionsStore(
  store: SectionSubVersionsStore
): SectionSubVersionsStore {
  const result: SectionSubVersionsStore = {
    schemaVersion: 2,
    sectionOrder: sanitizeSectionOrder(store.sectionOrder),
    sectionTitles: sanitizeSectionTitles(store.sectionTitles),
    sections: {
      basic_info: sanitizeSectionBucket("basic_info", store.sections?.basic_info),
      summary: sanitizeSectionBucket("summary", store.sections?.summary),
      work: sanitizeSectionBucket("work", store.sections?.work),
      education: sanitizeSectionBucket("education", store.sections?.education),
      project: sanitizeSectionBucket("project", store.sections?.project),
      skills: sanitizeSectionBucket("skills", store.sections?.skills),
    },
    entrySections: {
      work: sanitizeEntrySection("work", store.entrySections?.work),
      project: sanitizeEntrySection("project", store.entrySections?.project),
      education: sanitizeEntrySection("education", store.entrySections?.education),
    },
  };
  // Legacy migration: education used to live in the flat section bucket. When the
  // entry-module section is empty, adopt the newest non-empty bucket version's entries.
  if (result.entrySections.education.order.length === 0) {
    const legacy = [...result.sections.education.versions]
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
      .find((version) => version.content.entries.some((entry) => entry.school.trim() || entry.major.trim()));
    if (legacy) {
      result.entrySections.education = createEntrySectionFromFlat(
        "education",
        legacy.content.entries.filter((entry) => entry.school.trim() || entry.major.trim())
      ) as SectionSubVersionsStore["entrySections"]["education"];
    }
  }
  return result;
}

/** Parse and sanitize a raw version_store blob (DB / network). Returns null if invalid. */
export function parseSectionSubVersionsStore(
  raw: unknown
): SectionSubVersionsStore | null {
  if (isSectionSubVersionsStore(raw)) return sanitizeSectionSubVersionsStore(raw);
  if (isLegacySectionSubVersionsStore(raw)) return migrateSectionStoreV1(raw);
  return null;
}

export function readSectionSubVersionsStore(
  resumeId: string
): SectionSubVersionsStore | null {
  if (typeof window === "undefined") return null;

  try {
    const nextRaw = localStorage.getItem(sectionSubVersionsKey(resumeId));
    if (nextRaw) {
      const parsed = JSON.parse(nextRaw);
      const store = parseSectionSubVersionsStore(parsed);
      if (store) return store;
    }
  } catch {
    /* fall through to legacy */
  }

  try {
    const legacyRaw = localStorage.getItem(resumeVersionsKey(resumeId));
    if (!legacyRaw) return null;
    const legacy = JSON.parse(legacyRaw);
    if (!isLegacyVersionStore(legacy)) return null;
    const migrated = migrateLegacyVersionStore(legacy);
    const sanitized = sanitizeSectionSubVersionsStore(migrated);
    saveSectionSubVersionsStore(resumeId, sanitized);
    return sanitized;
  } catch {
    return null;
  }
}

export function saveSectionSubVersionsStore(
  resumeId: string,
  store: SectionSubVersionsStore
): void {
  localStorage.setItem(
    sectionSubVersionsKey(resumeId),
    JSON.stringify(store)
  );
}

export function removeSectionSubVersionsStore(resumeId: string): void {
  localStorage.removeItem(sectionSubVersionsKey(resumeId));
  localStorage.removeItem(resumeVersionsKey(resumeId));
}

/** Merge active sub-versions into one ResumeContent for preview/export/autosave. */
export function composeFromSectionSubVersions(
  store: SectionSubVersionsStore
): ResumeContent {
  const pick = <K extends SectionId>(id: K): ResumeContent[K] => {
    const bucket = store.sections[id];
    const active =
      bucket.versions.find((v) => v.id === bucket.activeVersionId) ??
      bucket.versions[0];
    if (active) return jsonClone(active.content);
    return emptyResumeContent()[id];
  };

  const workEntries = store.entrySections.work.order.flatMap((id) => {
    const entryModule = store.entrySections.work.entries[id];
    if (!entryModule?.enabled) return [];
    const version = entryModule.versions.find((item) => item.id === entryModule.activeVersionId) ?? entryModule.versions[0];
    return version ? [jsonClone(version.content)] : [];
  });
  const projectEntries = store.entrySections.project.order.flatMap((id) => {
    const entryModule = store.entrySections.project.entries[id];
    if (!entryModule?.enabled) return [];
    const version = entryModule.versions.find((item) => item.id === entryModule.activeVersionId) ?? entryModule.versions[0];
    return version ? [jsonClone(version.content)] : [];
  });
  const educationEntries = store.entrySections.education.order.flatMap((id) => {
    const entryModule = store.entrySections.education.entries[id];
    if (!entryModule?.enabled) return [];
    const version = entryModule.versions.find((item) => item.id === entryModule.activeVersionId) ?? entryModule.versions[0];
    return version ? [jsonClone(version.content)] : [];
  });

  return normalizeResumeContent({
    basic_info: pick("basic_info"),
    summary: pick("summary"),
    work: { entries: workEntries },
    education: { entries: educationEntries },
    project: { entries: projectEntries },
    skills: pick("skills"),
  });
}

export function setEntryEnabled(
  store: SectionSubVersionsStore,
  sectionId: EntrySectionId,
  entryId: string,
  enabled: boolean
): SectionSubVersionsStore {
  const section = store.entrySections[sectionId];
  const entry = section.entries[entryId];
  if (!entry || entry.enabled === enabled) return store;
  return {
    ...store,
    entrySections: {
      ...store.entrySections,
      [sectionId]: {
        ...section,
        entries: { ...section.entries, [entryId]: { ...entry, enabled } },
      },
    },
  };
}

export function reorderEntryModules(
  store: SectionSubVersionsStore,
  sectionId: EntrySectionId,
  fromIndex: number,
  toIndex: number
): SectionSubVersionsStore {
  const section = store.entrySections[sectionId];
  const order = reorderList(section.order, fromIndex, toIndex);
  return order === section.order
    ? store
    : {
        ...store,
        entrySections: {
          ...store.entrySections,
          [sectionId]: { ...section, order },
        },
      };
}

export function addEntryModule(
  store: SectionSubVersionsStore,
  sectionId: EntrySectionId
): SectionSubVersionsStore {
  const section = store.entrySections[sectionId];
  const id = newId();
  const version = createSubVersion("默认", emptyEntryForSection(sectionId));
  const entry = { id, enabled: true, activeVersionId: version.id, versions: [version] };
  return {
    ...store,
    entrySections: {
      ...store.entrySections,
      [sectionId]: {
        order: [...section.order, id],
        entries: { ...section.entries, [id]: entry },
      },
    },
  } as SectionSubVersionsStore;
}

export function deleteEntryModule(
  store: SectionSubVersionsStore,
  sectionId: EntrySectionId,
  entryId: string
): SectionSubVersionsStore {
  const section = store.entrySections[sectionId];
  if (!section.entries[entryId]) return store;
  const entries = { ...section.entries };
  delete entries[entryId];
  return {
    ...store,
    entrySections: {
      ...store.entrySections,
      [sectionId]: { order: section.order.filter((id) => id !== entryId), entries },
    },
  } as SectionSubVersionsStore;
}

export function updateActiveEntryVersionContent(
  store: SectionSubVersionsStore,
  sectionId: EntrySectionId,
  entryId: string,
  content: AnyEntryContent
): SectionSubVersionsStore {
  const section = store.entrySections[sectionId];
  const entry = section.entries[entryId];
  if (!entry) return store;
  const versions = entry.versions.map((version) =>
    version.id === entry.activeVersionId ? { ...version, content: jsonClone(content) } : version
  );
  return {
    ...store,
    entrySections: {
      ...store.entrySections,
      [sectionId]: { ...section, entries: { ...section.entries, [entryId]: { ...entry, versions } } },
    },
  } as SectionSubVersionsStore;
}

export function setActiveEntryVersion(store: SectionSubVersionsStore, sectionId: EntrySectionId, entryId: string, versionId: string): SectionSubVersionsStore {
  const section = store.entrySections[sectionId];
  const entry = section.entries[entryId];
  if (!entry?.versions.some((version) => version.id === versionId)) return store;
  return {
    ...store,
    entrySections: { ...store.entrySections, [sectionId]: { ...section, entries: { ...section.entries, [entryId]: { ...entry, activeVersionId: versionId } } } },
  } as SectionSubVersionsStore;
}

export function addEntryVersion(store: SectionSubVersionsStore, sectionId: EntrySectionId, entryId: string, name: string, options?: { content?: AnyEntryContent; createdBy?: SectionCreatedBy; id?: string }): SectionSubVersionsStore {
  const section = store.entrySections[sectionId];
  const entry = section.entries[entryId];
  if (!entry) return store;
  const active = entry.versions.find((version) => version.id === entry.activeVersionId) ?? entry.versions[0];
  const version = createSubVersion(name.trim() || "新写法", options?.content ?? active.content, options?.createdBy ?? "user", options?.id);
  return {
    ...store,
    entrySections: { ...store.entrySections, [sectionId]: { ...section, entries: { ...section.entries, [entryId]: { ...entry, activeVersionId: version.id, versions: [...entry.versions, version] } } } },
  } as SectionSubVersionsStore;
}

export function renameEntryVersion(store: SectionSubVersionsStore, sectionId: EntrySectionId, entryId: string, versionId: string, name: string): SectionSubVersionsStore {
  const section = store.entrySections[sectionId];
  const entry = section.entries[entryId];
  if (!entry || !name.trim()) return store;
  const versions = entry.versions.map((version) => version.id === versionId ? { ...version, name: name.trim() } : version);
  return { ...store, entrySections: { ...store.entrySections, [sectionId]: { ...section, entries: { ...section.entries, [entryId]: { ...entry, versions } } } } } as SectionSubVersionsStore;
}

export function duplicateEntryVersion(store: SectionSubVersionsStore, sectionId: EntrySectionId, entryId: string, versionId: string): SectionSubVersionsStore {
  const entry = store.entrySections[sectionId].entries[entryId];
  const source = entry?.versions.find((version) => version.id === versionId);
  return source ? addEntryVersion(store, sectionId, entryId, `${source.name}（复制）`, { content: source.content }) : store;
}

export function deleteEntryVersion(store: SectionSubVersionsStore, sectionId: EntrySectionId, entryId: string, versionId: string): SectionSubVersionsStore {
  const section = store.entrySections[sectionId];
  const entry = section.entries[entryId];
  if (!entry || entry.versions.length <= 1) return store;
  // Must switch active away before delete (shared-library assemblies may also use this id).
  if (entry.activeVersionId === versionId) return store;
  const versions = entry.versions.filter((version) => version.id !== versionId);
  if (versions.length === entry.versions.length) return store;
  return { ...store, entrySections: { ...store.entrySections, [sectionId]: { ...section, entries: { ...section.entries, [entryId]: { ...entry, versions } } } } } as SectionSubVersionsStore;
}

export function getActiveSectionContent<K extends SectionId>(
  store: SectionSubVersionsStore,
  sectionId: K
): ResumeContent[K] {
  const bucket = store.sections[sectionId];
  const active =
    bucket.versions.find((v) => v.id === bucket.activeVersionId) ??
    bucket.versions[0];
  return active
    ? normalizeSectionContent(sectionId, jsonClone(active.content))
    : emptyResumeContent()[sectionId];
}

export function getSectionVersions(
  store: SectionSubVersionsStore,
  sectionId: SectionId
): SectionSubVersion[] {
  return store.sections[sectionId].versions;
}

export function getActiveSectionVersionId(
  store: SectionSubVersionsStore,
  sectionId: SectionId
): string {
  return store.sections[sectionId].activeVersionId;
}

export function setActiveSectionVersion(
  store: SectionSubVersionsStore,
  sectionId: SectionId,
  versionId: string
): SectionSubVersionsStore {
  const bucket = store.sections[sectionId];
  if (!bucket.versions.some((v) => v.id === versionId)) return store;
  return {
    ...store,
    sections: {
      ...store.sections,
      [sectionId]: { ...bucket, activeVersionId: versionId },
    },
  };
}

export function updateActiveSectionContent(
  store: SectionSubVersionsStore,
  sectionId: SectionId,
  sectionContent: ResumeContent[SectionId]
): SectionSubVersionsStore {
  const bucket = store.sections[sectionId];
  // Blank resumes start with no phrasing attached; the first edit creates one.
  if (!bucket.versions.some((v) => v.id === bucket.activeVersionId)) {
    return addSectionSubVersion(store, sectionId, "默认", { content: jsonClone(sectionContent) });
  }
  return {
    ...store,
    sections: {
      ...store.sections,
      [sectionId]: {
        ...bucket,
        versions: bucket.versions.map((v) =>
          v.id === bucket.activeVersionId
            ? { ...v, content: jsonClone(sectionContent) }
            : v
        ),
      },
    },
  };
}

/** Create a new sub-version for a section from current active content (or provided content). */
export function addSectionSubVersion(
  store: SectionSubVersionsStore,
  sectionId: SectionId,
  name: string,
  options?: {
    content?: ResumeContent[SectionId];
    createdBy?: SectionCreatedBy;
    activate?: boolean;
    id?: string;
  }
): SectionSubVersionsStore {
  const bucket = store.sections[sectionId];
  const active =
    bucket.versions.find((v) => v.id === bucket.activeVersionId) ??
    bucket.versions[0];
  const content =
    options?.content ?? active?.content ?? emptyResumeContent()[sectionId];
  const version = createSubVersion(
    name.trim() || "新写法",
    content,
    options?.createdBy ?? "user",
    options?.id
  );
  const activate = options?.activate !== false;

  return {
    ...store,
    sections: {
      ...store.sections,
      [sectionId]: {
        activeVersionId: activate ? version.id : bucket.activeVersionId,
        versions: [...bucket.versions, version],
      },
    },
  };
}

export function renameSectionSubVersion(
  store: SectionSubVersionsStore,
  sectionId: SectionId,
  versionId: string,
  name: string
): SectionSubVersionsStore {
  const bucket = store.sections[sectionId];
  const trimmed = name.trim();
  if (!trimmed) return store;
  return {
    ...store,
    sections: {
      ...store.sections,
      [sectionId]: {
        ...bucket,
        versions: bucket.versions.map((v) =>
          v.id === versionId ? { ...v, name: trimmed } : v
        ),
      },
    },
  };
}

export function duplicateSectionSubVersion(
  store: SectionSubVersionsStore,
  sectionId: SectionId,
  versionId: string,
  name?: string
): SectionSubVersionsStore {
  const bucket = store.sections[sectionId];
  const source = bucket.versions.find((v) => v.id === versionId);
  if (!source) return store;
  const copy = createSubVersion(
    name ?? `${source.name}（复制）`,
    source.content,
    "user"
  );
  return {
    ...store,
    sections: {
      ...store.sections,
      [sectionId]: {
        activeVersionId: copy.id,
        versions: [...bucket.versions, copy],
      },
    },
  };
}

/** Remove a sub-version. At least one version must remain; active must be switched first. */
export function deleteSectionSubVersion(
  store: SectionSubVersionsStore,
  sectionId: SectionId,
  versionId: string
): SectionSubVersionsStore {
  const bucket = store.sections[sectionId];
  if (bucket.versions.length <= 1) return store;
  // Must switch active away before delete (shared-library assemblies may also use this id).
  if (bucket.activeVersionId === versionId) return store;

  const nextVersions = bucket.versions.filter((v) => v.id !== versionId);
  if (nextVersions.length === bucket.versions.length) return store;

  return {
    ...store,
    sections: {
      ...store.sections,
      [sectionId]: {
        activeVersionId: bucket.activeVersionId,
        versions: nextVersions,
      },
    },
  };
}

export function formatVersionDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
  } catch {
    return iso;
  }
}

/** Total sub-version count across all sections (for summary UI). */
export function countAllSubVersions(store: SectionSubVersionsStore): number {
  const standard = (["basic_info", "summary", "education", "skills"] as StandardSectionId[])
    .reduce((sum, id) => sum + store.sections[id].versions.length, 0);
  const entries = (["work", "project"] as EntrySectionId[]).reduce(
    (sum, sectionId) =>
      sum + Object.values(store.entrySections[sectionId].entries)
        .reduce((entrySum, entry) => entrySum + entry.versions.length, 0),
    0
  );
  return standard + entries;
}
