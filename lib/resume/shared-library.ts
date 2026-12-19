import type { ResumeContent } from "@/lib/resume/content";
import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  type DateDisplayFormat,
} from "@/lib/resume/date-display";
import {
  SECTION_IDS,
  composeFromSectionSubVersions,
  isResumeAssemblyConfig,
  parseResumeAssemblyConfig as parseAssemblyConfigRaw,
  type EntrySectionId,
  type EntryVersion,
  type ProjectEntryFacts,
  type ProjectEntryVariant,
  type SectionId,
  type SectionSubVersion,
  type SectionSubVersionsStore,
  type WorkEntryFacts,
  type WorkEntryVariant,
} from "@/lib/resume/versions";

export { isResumeAssemblyConfig };

export const SHARED_LIBRARY_SCHEMA = 1 as const;
export const ASSEMBLY_SCHEMA = 1 as const;

export type SharedSectionLibrary = {
  schemaVersion: typeof SHARED_LIBRARY_SCHEMA;
  projectExperienceIds?: Record<string, string>;
  sections: {
    [K in SectionId]: { versions: SectionSubVersion<ResumeContent[K]>[] };
  };
  entrySections: {
    work: {
      entries: Record<
        string,
        { facts: WorkEntryFacts; versions: EntryVersion<WorkEntryVariant>[] }
      >;
    };
    project: {
      entries: Record<
        string,
        {
          facts: ProjectEntryFacts;
          versions: EntryVersion<ProjectEntryVariant>[];
        }
      >;
    };
  };
};

export type ResumeAssemblyConfig = {
  schemaVersion: typeof ASSEMBLY_SCHEMA;
  sectionOrder: SectionId[];
  sectionTitles: Partial<Record<SectionId, string>>;
  dateDisplayFormat?: DateDisplayFormat;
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
  };
};

/** Index per-section mapped types with a union key; TS cannot correlate key and value types. */
function looseSections(sections: unknown) {
  return sections as Record<SectionId, { versions: SectionSubVersion[] }>;
}

function emptyLibrarySections(): SharedSectionLibrary["sections"] {
  return Object.fromEntries(
    SECTION_IDS.map((id) => [id, { versions: [] }])
  ) as unknown as SharedSectionLibrary["sections"];
}

function emptyAssemblySections(): ResumeAssemblyConfig["sections"] {
  return Object.fromEntries(
    SECTION_IDS.map((id) => [id, { activeVersionId: "" }])
  ) as ResumeAssemblyConfig["sections"];
}

export function emptySharedSectionLibrary(): SharedSectionLibrary {
  return {
    schemaVersion: SHARED_LIBRARY_SCHEMA,
    sections: emptyLibrarySections(),
    entrySections: {
      work: { entries: {} },
      project: { entries: {} },
    },
  };
}

export function emptyResumeAssemblyConfig(): ResumeAssemblyConfig {
  return {
    schemaVersion: ASSEMBLY_SCHEMA,
    sectionOrder: [...SECTION_IDS],
    sectionTitles: {},
    dateDisplayFormat: DEFAULT_DATE_DISPLAY_FORMAT,
    sections: emptyAssemblySections(),
    entrySections: {
      work: { order: [], entries: {} },
      project: { order: [], entries: {} },
    },
  };
}

function sanitizeLibraryVersions<T>(
  versions: unknown
): SectionSubVersion<T>[] {
  if (!Array.isArray(versions)) return [];
  return versions
    .filter((v): v is SectionSubVersion<T> => {
      if (!v || typeof v !== "object") return false;
      const item = v as SectionSubVersion<T>;
      return typeof item.id === "string" && !!item.id;
    })
    .map((v) => jsonClone(v));
}

function normalizeEntryFields<T extends object>(raw: unknown, defaults: T): T {
  const values = raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
  return Object.fromEntries(Object.entries(defaults).map(([key, fallback]) => {
    const value = values[key];
    if (Array.isArray(fallback)) {
      return [key, Array.isArray(value) ? value.filter((item) => typeof item === "string") : fallback];
    }
    return [key, typeof value === "string" ? value : fallback];
  })) as T;
}

function sanitizeLibraryEntryMap<TFacts extends object, TVariant extends object>(
  entries: unknown,
  factsDefaults: TFacts,
  variantDefaults: TVariant
): Record<string, { facts: TFacts; versions: EntryVersion<TVariant>[] }> {
  if (!entries || typeof entries !== "object") return {};
  const result: Record<
    string,
    { facts: TFacts; versions: EntryVersion<TVariant>[] }
  > = {};
  for (const [id, raw] of Object.entries(entries as Record<string, unknown>)) {
    if (!raw || typeof raw !== "object") continue;
    const entry = raw as {
      facts?: TFacts;
      versions?: EntryVersion<TVariant>[];
    };
    result[id] = {
      facts: normalizeEntryFields(entry.facts, factsDefaults),
      versions: sanitizeLibraryVersions<TVariant>(entry.versions).map((version) => ({
        ...version,
        name: typeof version.name === "string" && version.name.trim() ? version.name : "默认",
        content: normalizeEntryFields(version.content, variantDefaults),
      })),
    };
  }
  return result;
}

/** Parse / sanitize library JSON. Returns empty library on null/garbage. */
export function parseSharedSectionLibrary(raw: unknown): SharedSectionLibrary {
  if (!raw || typeof raw !== "object") return emptySharedSectionLibrary();
  const value = raw as Partial<SharedSectionLibrary>;
  if (value.schemaVersion !== SHARED_LIBRARY_SCHEMA) {
    return emptySharedSectionLibrary();
  }
  if (!value.sections || typeof value.sections !== "object") {
    return emptySharedSectionLibrary();
  }

  const sections = emptyLibrarySections();
  for (const id of SECTION_IDS) {
    looseSections(sections)[id] = {
      versions: sanitizeLibraryVersions(value.sections[id]?.versions),
    };
  }

  return {
    schemaVersion: SHARED_LIBRARY_SCHEMA,
    sections,
    projectExperienceIds: Object.fromEntries(
      Object.entries(value.projectExperienceIds ?? {}).filter(
        ([, experienceId]) => typeof experienceId === "string" && experienceId.length > 0
      )
    ),
    entrySections: {
      work: {
        entries: sanitizeLibraryEntryMap<WorkEntryFacts, WorkEntryVariant>(
          value.entrySections?.work?.entries,
          { company: "", location: "", startDate: "", endDate: "" },
          { title: "", summary: "", bullets: [] }
        ),
      },
      project: {
        entries: sanitizeLibraryEntryMap<
          ProjectEntryFacts,
          ProjectEntryVariant
        >(
          value.entrySections?.project?.entries,
          { name: "", startDate: "", endDate: "", link: "" },
          { role: "", summary: "", techStack: [], bullets: [] }
        ),
      },
    },
  };
}

/** Typed wrapper over versions.parseResumeAssemblyConfig (null = legacy/invalid). */
export function parseResumeAssemblyConfig(
  raw: unknown
): ResumeAssemblyConfig | null {
  const parsed = parseAssemblyConfigRaw(raw);
  return parsed ? (parsed as ResumeAssemblyConfig) : null;
}

function jsonClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function splitEntrySection<TFacts, TVariant>(
  section: SectionSubVersionsStore["entrySections"]["work"] | SectionSubVersionsStore["entrySections"]["project"]
): {
  libraryEntries: Record<
    string,
    { facts: TFacts; versions: EntryVersion<TVariant>[] }
  >;
  assembly: {
    order: string[];
    entries: Record<string, { enabled: boolean; activeVersionId: string }>;
  };
} {
  const libraryEntries: Record<
    string,
    { facts: TFacts; versions: EntryVersion<TVariant>[] }
  > = {};
  const assemblyEntries: Record<
    string,
    { enabled: boolean; activeVersionId: string }
  > = {};

  for (const id of section.order) {
    const entry = section.entries[id];
    if (!entry) continue;
    libraryEntries[id] = {
      facts: jsonClone(entry.facts as TFacts),
      versions: jsonClone(entry.versions as EntryVersion<TVariant>[]),
    };
    assemblyEntries[id] = {
      enabled: entry.enabled,
      activeVersionId: entry.activeVersionId,
    };
  }

  // Keep any entries present in the map but not in order (defensive).
  for (const [id, entry] of Object.entries(section.entries)) {
    if (libraryEntries[id]) continue;
    libraryEntries[id] = {
      facts: jsonClone(entry.facts as TFacts),
      versions: jsonClone(entry.versions as EntryVersion<TVariant>[]),
    };
    assemblyEntries[id] = {
      enabled: entry.enabled,
      activeVersionId: entry.activeVersionId,
    };
  }

  return {
    libraryEntries,
    assembly: {
      order: [...section.order],
      entries: assemblyEntries,
    },
  };
}

/** Split a project store into shared library (versions/facts) + resume assembly (selection). */
export function splitStoreToLibraryAndAssembly(store: SectionSubVersionsStore): {
  library: SharedSectionLibrary;
  assembly: ResumeAssemblyConfig;
} {
  const sections = emptyLibrarySections();
  const assemblySections = emptyAssemblySections();

  for (const id of SECTION_IDS) {
    const bucket = store.sections[id];
    looseSections(sections)[id] = { versions: jsonClone(bucket.versions) };
    assemblySections[id] = { activeVersionId: bucket.activeVersionId };
  }

  const work = splitEntrySection<WorkEntryFacts, WorkEntryVariant>(
    store.entrySections.work
  );
  const project = splitEntrySection<ProjectEntryFacts, ProjectEntryVariant>(
    store.entrySections.project
  );

  return {
    library: {
      schemaVersion: SHARED_LIBRARY_SCHEMA,
      sections,
      entrySections: {
        work: { entries: work.libraryEntries },
        project: { entries: project.libraryEntries },
      },
    },
    assembly: {
      schemaVersion: ASSEMBLY_SCHEMA,
      sectionOrder: [...store.sectionOrder],
      sectionTitles: { ...store.sectionTitles },
      dateDisplayFormat: store.dateDisplayFormat ?? DEFAULT_DATE_DISPLAY_FORMAT,
      sections: assemblySections,
      entrySections: {
        work: work.assembly,
        project: project.assembly,
      },
    },
  };
}

function projectEntrySection<TFacts, TVariant>(
  libraryEntries: Record<
    string,
    { facts: TFacts; versions: EntryVersion<TVariant>[] }
  >,
  assembly: {
    order: string[];
    entries: Record<string, { enabled: boolean; activeVersionId: string }>;
  }
): SectionSubVersionsStore["entrySections"]["work"] {
  const order: string[] = [];
  const entries: Record<
    string,
    {
      id: string;
      enabled: boolean;
      facts: TFacts;
      activeVersionId: string;
      versions: EntryVersion<TVariant>[];
    }
  > = {};

  for (const id of assembly.order) {
    const lib = libraryEntries[id];
    if (!lib) continue; // entry ids in assembly.order missing from library → skip
    const asm = assembly.entries[id];
    const versions = jsonClone(lib.versions);
    const activeVersionId =
      asm?.activeVersionId &&
      versions.some((v) => v.id === asm.activeVersionId)
        ? asm.activeVersionId
        : (versions[0]?.id ?? "");
    order.push(id);
    entries[id] = {
      id,
      enabled: asm?.enabled ?? true,
      facts: jsonClone(lib.facts),
      activeVersionId,
      versions,
    };
  }

  return { order, entries } as SectionSubVersionsStore["entrySections"]["work"];
}

/** Rebuild a SectionSubVersionsStore from library content + assembly selection. */
export function projectStoreFromLibraryAndAssembly(
  library: SharedSectionLibrary,
  assembly: ResumeAssemblyConfig
): SectionSubVersionsStore {
  const sections = {} as SectionSubVersionsStore["sections"];

  for (const id of SECTION_IDS) {
    const requested = assembly.sections[id]?.activeVersionId ?? "";
    // Blank assembly pointer → empty section (do not pull shared-library versions).
    if (!requested) {
      sections[id] = { activeVersionId: "", versions: [] };
      continue;
    }
    const versions = jsonClone(library.sections[id]?.versions ?? []);
    const activeVersionId = versions.some((v) => v.id === requested)
      ? requested
      : (versions[0]?.id ?? "");
    (sections as Record<SectionId, { activeVersionId: string; versions: SectionSubVersion[] }>)[id] = { activeVersionId, versions };
  }

  return {
    schemaVersion: 2,
    sectionOrder: [...assembly.sectionOrder],
    sectionTitles: { ...assembly.sectionTitles },
    dateDisplayFormat:
      assembly.dateDisplayFormat ?? DEFAULT_DATE_DISPLAY_FORMAT,
    sections,
    entrySections: {
      work: projectEntrySection(
        library.entrySections.work.entries,
        assembly.entrySections.work
      ),
      project: projectEntrySection(
        library.entrySections.project.entries,
        assembly.entrySections.project
      ) as unknown as SectionSubVersionsStore["entrySections"]["project"],
    },
  };
}

/** Compose ResumeContent via project → existing composeFromSectionSubVersions. */
export function composeContentFromLibraryAndAssembly(
  library: SharedSectionLibrary,
  assembly: ResumeAssemblyConfig
): ResumeContent {
  return composeFromSectionSubVersions(
    projectStoreFromLibraryAndAssembly(library, assembly)
  );
}

function mergeVersionListsById<T>(
  existing: SectionSubVersion<T>[],
  incoming: SectionSubVersion<T>[]
): SectionSubVersion<T>[] {
  const byId = new Map(existing.map((v) => [v.id, v]));
  const order = existing.map((v) => v.id);

  for (const version of incoming) {
    const prev = byId.get(version.id);
    if (!prev) {
      byId.set(version.id, version);
      order.push(version.id);
      continue;
    }
    // Same id → later createdAt wins; equal → keep first seen.
    if (version.createdAt > prev.createdAt) {
      byId.set(version.id, version);
    }
  }

  return order.map((id) => byId.get(id)!);
}

function mergeEntryMaps<TFacts, TVariant>(
  target: Record<
    string,
    { facts: TFacts; versions: EntryVersion<TVariant>[] }
  >,
  incoming: Record<
    string,
    { facts: TFacts; versions: EntryVersion<TVariant>[] }
  >
): void {
  for (const [entryId, entry] of Object.entries(incoming)) {
    const prev = target[entryId];
    if (!prev) {
      target[entryId] = {
        facts: jsonClone(entry.facts),
        versions: jsonClone(entry.versions),
      };
      continue;
    }
    prev.versions = mergeVersionListsById(prev.versions, entry.versions);
  }
}

function mergeLibraries(
  target: SharedSectionLibrary,
  incoming: SharedSectionLibrary
): void {
  target.projectExperienceIds = { ...incoming.projectExperienceIds, ...target.projectExperienceIds };
  for (const id of SECTION_IDS) {
    looseSections(target.sections)[id] = {
      versions: mergeVersionListsById(
        looseSections(target.sections)[id].versions,
        looseSections(incoming.sections)[id].versions
      ),
    };
  }
  mergeEntryMaps(
    target.entrySections.work.entries,
    incoming.entrySections.work.entries
  );
  mergeEntryMaps(
    target.entrySections.project.entries,
    incoming.entrySections.project.entries
  );
}

/** Merge libraries; same version id → later createdAt wins (equal keeps first). */
export function mergeSharedLibraries(
  base: SharedSectionLibrary,
  incoming: SharedSectionLibrary
): SharedSectionLibrary {
  const target = parseSharedSectionLibrary(jsonClone(base));
  mergeLibraries(target, parseSharedSectionLibrary(jsonClone(incoming)));
  return target;
}

function preferIncomingVersions<T>(
  existing: SectionSubVersion<T>[],
  incoming: SectionSubVersion<T>[]
): SectionSubVersion<T>[] {
  const byId = new Map(existing.map((v) => [v.id, v]));
  const order = existing.map((v) => v.id);
  for (const version of incoming) {
    if (!byId.has(version.id)) order.push(version.id);
    byId.set(version.id, jsonClone(version)); // incoming wins
  }
  return order.map((id) => byId.get(id)!);
}

function preferIncomingEntryMaps<TFacts, TVariant>(
  base: Record<
    string,
    { facts: TFacts; versions: EntryVersion<TVariant>[] }
  >,
  incoming: Record<
    string,
    { facts: TFacts; versions: EntryVersion<TVariant>[] }
  >
): Record<string, { facts: TFacts; versions: EntryVersion<TVariant>[] }> {
  const result: Record<
    string,
    { facts: TFacts; versions: EntryVersion<TVariant>[] }
  > = {};
  for (const [id, entry] of Object.entries(base)) {
    result[id] = {
      facts: jsonClone(entry.facts),
      versions: jsonClone(entry.versions),
    };
  }
  for (const [id, entry] of Object.entries(incoming)) {
    const prev = result[id];
    if (!prev) {
      result[id] = {
        facts: jsonClone(entry.facts),
        versions: jsonClone(entry.versions),
      };
      continue;
    }
    result[id] = {
      facts: jsonClone(entry.facts), // touched entry: incoming facts win
      versions: preferIncomingVersions(prev.versions, entry.versions),
    };
  }
  return result;
}

/**
 * Merge on save: versions present in `incoming` overwrite the same ids in `base`.
 * Untouched base versions/entries are kept.
 */
export function mergeSharedLibraryPreferIncoming(
  base: SharedSectionLibrary,
  incoming: SharedSectionLibrary
): SharedSectionLibrary {
  const safeBase = parseSharedSectionLibrary(jsonClone(base));
  const safeIncoming = parseSharedSectionLibrary(jsonClone(incoming));
  const sections = emptyLibrarySections();
  for (const id of SECTION_IDS) {
    looseSections(sections)[id] = {
      versions: preferIncomingVersions(
        looseSections(safeBase.sections)[id].versions,
        looseSections(safeIncoming.sections)[id].versions
      ),
    };
  }
  return {
    schemaVersion: SHARED_LIBRARY_SCHEMA,
    sections,
    projectExperienceIds: { ...safeBase.projectExperienceIds, ...safeIncoming.projectExperienceIds },
    entrySections: {
      work: {
        entries: preferIncomingEntryMaps(
          safeBase.entrySections.work.entries,
          safeIncoming.entrySections.work.entries
        ),
      },
      project: {
        entries: preferIncomingEntryMaps(
          safeBase.entrySections.project.entries,
          safeIncoming.entrySections.project.entries
        ),
      },
    },
  };
}

/**
 * Migrate per-resume legacy stores into one shared library + per-resume assemblies.
 * Version id conflicts: later createdAt wins; equal keeps first seen.
 */
export function migrateLegacyStoresToLibraryAndAssemblies(
  stores: { resumeId: string; store: SectionSubVersionsStore }[]
): {
  library: SharedSectionLibrary;
  assemblies: Record<string, ResumeAssemblyConfig>;
} {
  const library = emptySharedSectionLibrary();
  const assemblies: Record<string, ResumeAssemblyConfig> = {};

  for (const { resumeId, store } of stores) {
    const { library: partLib, assembly } =
      splitStoreToLibraryAndAssembly(store);
    assemblies[resumeId] = assembly;
    mergeLibraries(library, partLib);
  }

  return { library, assemblies };
}

/** True if any assembly still enables this version id (section or entry). */
export function isVersionActiveInAssemblies(
  assemblies: ResumeAssemblyConfig[],
  versionId: string
): boolean {
  if (!versionId) return false;
  for (const assembly of assemblies) {
    for (const id of SECTION_IDS) {
      if (assembly.sections[id]?.activeVersionId === versionId) return true;
    }
    for (const entry of Object.values(assembly.entrySections.work.entries)) {
      if (entry.activeVersionId === versionId) return true;
    }
    for (const entry of Object.values(assembly.entrySections.project.entries)) {
      if (entry.activeVersionId === versionId) return true;
    }
  }
  return false;
}

/**
 * Remove a flat-section version from the shared library.
 * Throws if any assembly still has it as activeVersionId — switch active first.
 */
export function removeSectionVersionFromLibrary(
  library: SharedSectionLibrary,
  sectionId: SectionId,
  versionId: string,
  assemblies: ResumeAssemblyConfig[]
): SharedSectionLibrary {
  if (isVersionActiveInAssemblies(assemblies, versionId)) {
    throw new Error("该写法仍被简历使用，请先在那份简历切换到其他写法再删除");
  }
  const target = parseSharedSectionLibrary(jsonClone(library));
  const versions = target.sections[sectionId].versions;
  if (versions.length <= 1) {
    throw new Error("至少保留一种写法");
  }
  const next = versions.filter((v) => v.id !== versionId);
  if (next.length === versions.length) return target;
  looseSections(target.sections)[sectionId] = { versions: next };
  return target;
}

/**
 * Remove an entry version from the shared library.
 * Throws if any assembly still has it as activeVersionId — switch active first.
 */
export function removeEntryVersionFromLibrary(
  library: SharedSectionLibrary,
  sectionId: EntrySectionId,
  entryId: string,
  versionId: string,
  assemblies: ResumeAssemblyConfig[]
): SharedSectionLibrary {
  if (isVersionActiveInAssemblies(assemblies, versionId)) {
    throw new Error("该写法仍被简历使用，请先在那份简历切换到其他写法再删除");
  }
  const target = parseSharedSectionLibrary(jsonClone(library));
  const entry = target.entrySections[sectionId].entries[entryId];
  if (!entry) return target;
  if (entry.versions.length <= 1) {
    throw new Error("至少保留一种写法");
  }
  const next = entry.versions.filter((v) => v.id !== versionId);
  if (next.length === entry.versions.length) return target;
  entry.versions = next as typeof entry.versions;
  return target;
}

