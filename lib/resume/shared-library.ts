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
