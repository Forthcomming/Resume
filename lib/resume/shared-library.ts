import type { ResumeContent } from "@/lib/resume/content";
import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  type DateDisplayFormat,
} from "@/lib/resume/date-display";
import {
  SECTION_IDS,
  type EntryVersion,
  type ProjectEntryFacts,
  type ProjectEntryVariant,
  type SectionId,
  type SectionSubVersion,
  type SectionSubVersionsStore,
  type WorkEntryFacts,
  type WorkEntryVariant,
} from "@/lib/resume/versions";

export const SHARED_LIBRARY_SCHEMA = 1 as const;
export const ASSEMBLY_SCHEMA = 1 as const;

export type SharedSectionLibrary = {
  schemaVersion: typeof SHARED_LIBRARY_SCHEMA;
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

function emptyLibrarySections(): SharedSectionLibrary["sections"] {
  return Object.fromEntries(
    SECTION_IDS.map((id) => [id, { versions: [] }])
  ) as SharedSectionLibrary["sections"];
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
    sections[id] = { versions: jsonClone(bucket.versions) };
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
    const versions = jsonClone(library.sections[id]?.versions ?? []);
    const requested = assembly.sections[id]?.activeVersionId ?? "";
    const activeVersionId =
      requested && versions.some((v) => v.id === requested)
        ? requested
        : (versions[0]?.id ?? "");
    sections[id] = { activeVersionId, versions };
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
      ) as SectionSubVersionsStore["entrySections"]["project"],
    },
  };
}
