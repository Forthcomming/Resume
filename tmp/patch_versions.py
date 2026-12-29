"""Batch-apply the education-entry generalization to versions.ts."""
import io

p = "lib/resume/versions.ts"
s = io.open(p, encoding="utf-8").read()
orig = s

def rep(old, new, count=1):
    global s
    assert old in s, f"NOT FOUND: {old[:80]!r}"
    s = s.replace(old, new, count)

# 1. createEntrySectionFromFlat overloads
rep(
"""function createEntrySectionFromFlat(
  sectionId: "work",
  entries: WorkEntry[]
): EntrySectionStore<WorkEntry>;
function createEntrySectionFromFlat(
  sectionId: "project",
  entries: ProjectEntry[]
): EntrySectionStore<ProjectEntry>;
function createEntrySectionFromFlat(
  sectionId: EntrySectionId,
  entries: Array<WorkEntry | ProjectEntry>
): EntrySectionStore<WorkEntry> | EntrySectionStore<ProjectEntry> {
  const result: EntrySectionStore<WorkEntry | ProjectEntry> = { order: [], entries: {} };""",
"""function createEntrySectionFromFlat(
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
  const result: EntrySectionStore<AnyEntryContent> = { order: [], entries: {} };""")

rep(
"  return result as EntrySectionStore<WorkEntry> | EntrySectionStore<ProjectEntry>;\n}\n\nfunction emptyBucket",
"  return result;\n}\n\nfunction emptyBucket")

# 2. init store: education entries
rep(
"""    entrySections: {
      work: createEntrySectionFromFlat("work", normalized.work.entries),
      project: createEntrySectionFromFlat("project", normalized.project.entries),
    },
  };
}""",
"""    entrySections: {
      work: createEntrySectionFromFlat("work", normalized.work.entries),
      project: createEntrySectionFromFlat("project", normalized.project.entries),
      education: createEntrySectionFromFlat("education", normalized.education.entries),
    },
  };
}""")

# 3. isSectionSubVersionsStore: require education entries
rep(
"""    !!v.entrySections?.work?.entries &&
    !!v.entrySections?.project?.entries
  );""",
"""    !!v.entrySections?.work?.entries &&
    !!v.entrySections?.project?.entries &&
    !!v.entrySections?.education?.entries
  );""")

# 4. ParsedResumeAssemblyConfig: education pointers
rep(
"""  entrySections: {
    work: {
      order: string[];
      entries: Record<string, { enabled: boolean; activeVersionId: string }>;
    };
    project: {
      order: string[];
      entries: Record<string, { enabled: boolean; activeVersionId: string }>;
    };
  };
};""",
"""  entrySections: {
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
};""")

# 5. isResumeAssemblyConfig: tolerate missing education (pre-migration assemblies)
rep(
"""  const entrySections = v.entrySections as
    | {
        work?: { order?: unknown; entries?: Record<string, unknown> };
        project?: { order?: unknown; entries?: Record<string, unknown> };
      }
    | undefined;
  if (!entrySections?.work || !entrySections?.project) return false;
  if (!Array.isArray(entrySections.work.order)) return false;
  if (!Array.isArray(entrySections.project.order)) return false;""",
"""  const entrySections = v.entrySections as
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
  if (entrySections.education && !Array.isArray(entrySections.education.order)) return false;""")

rep(
"""  for (const entry of Object.values(entrySections.project.entries)) {
    if (!isAssemblyEntryPointer(entry)) return false;
  }
  return true;
}""",
"""  for (const entry of Object.values(entrySections.project.entries)) {
    if (!isAssemblyEntryPointer(entry)) return false;
  }
  if (entrySections.education?.entries) {
    if (typeof entrySections.education.entries !== "object") return false;
    for (const entry of Object.values(entrySections.education.entries)) {
      if (!isAssemblyEntryPointer(entry)) return false;
    }
  }
  return true;
}""")

# 6. parseResumeAssemblyConfig: sanitize education pointers when present
rep(
"""    entrySections: {
      work: sanitizeAssemblyEntryPointers(
        raw.entrySections.work.order,
        raw.entrySections.work.entries as Record<string, unknown>
      ),
      project: sanitizeAssemblyEntryPointers(
        raw.entrySections.project.order,
        raw.entrySections.project.entries as Record<string, unknown>
      ),
    },
  };
}""",
"""    entrySections: {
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
}""")

# 7. migrateEntrySectionV1 overloads
rep(
"""function migrateEntrySectionV1(
  sectionId: "work",
  bucket: SectionBucket<ResumeContent["work"]>
): EntrySectionStore<WorkEntry>;
function migrateEntrySectionV1(
  sectionId: "project",
  bucket: SectionBucket<ResumeContent["project"]>
): EntrySectionStore<ProjectEntry>;
function migrateEntrySectionV1(
  sectionId: EntrySectionId,
  bucket: SectionBucket<ResumeContent[EntrySectionId]>
): EntrySectionStore<WorkEntry> | EntrySectionStore<ProjectEntry> {
  const result: EntrySectionStore<WorkEntry | ProjectEntry> = { order: [], entries: {} };""",
"""function migrateEntrySectionV1(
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
  const result: EntrySectionStore<AnyEntryContent> = { order: [], entries: {} };""")

rep(
"""  for (const sectionVersion of orderedVersions) {
    const counts = new Map<string, number>();
    for (const rawEntry of sectionVersion.content.entries) {
      const entry = rawEntry as WorkEntry | ProjectEntry;""",
"""  for (const sectionVersion of orderedVersions) {
    const counts = new Map<string, number>();
    for (const rawEntry of sectionVersion.content.entries) {
      const entry = rawEntry as AnyEntryContent;""")

rep(
"  return result as EntrySectionStore<WorkEntry> | EntrySectionStore<ProjectEntry>;\n}\n\nexport function migrateSectionStoreV1",
"  return result;\n}\n\nexport function migrateSectionStoreV1")

# 8. migrateSectionStoreV1: education modules
rep(
"""    entrySections: {
      work: migrateEntrySectionV1("work", store.sections.work),
      project: migrateEntrySectionV1("project", store.sections.project),
    },
  });
}""",
"""    entrySections: {
      work: migrateEntrySectionV1("work", store.sections.work),
      project: migrateEntrySectionV1("project", store.sections.project),
      education: migrateEntrySectionV1("education", store.sections.education),
    },
  });
}""")

# 9. sanitizeEntrySection overloads + empty entry selection
rep(
"""function sanitizeEntrySection(
  sectionId: "work",
  value: unknown
): EntrySectionStore<WorkEntry>;
function sanitizeEntrySection(
  sectionId: "project",
  value: unknown
): EntrySectionStore<ProjectEntry>;
function sanitizeEntrySection(
  sectionId: EntrySectionId,
  value: unknown
): EntrySectionStore<WorkEntry> | EntrySectionStore<ProjectEntry> {
  const legacy = (value ?? {}) as { order?: string[]; entries?: Record<string, LegacyEntryModuleShape> };
  const emptyEntry = sectionId === "work" ? emptyWorkEntry : emptyProjectEntry;
  const entries: Record<string, EntryModule<WorkEntry | ProjectEntry>> = {};""",
"""function sanitizeEntrySection(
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
  const entries: Record<string, EntryModule<AnyEntryContent>> = {};""")

rep(
"  return { order, entries } as EntrySectionStore<WorkEntry> | EntrySectionStore<ProjectEntry>;\n}",
"  return { order, entries };\n}")

# 10. sanitizeSectionSubVersionsStore: education modules
rep(
"""    entrySections: {
      work: sanitizeEntrySection("work", store.entrySections?.work),
      project: sanitizeEntrySection("project", store.entrySections?.project),
    },
  };
}""",
"""    entrySections: {
      work: sanitizeEntrySection("work", store.entrySections?.work),
      project: sanitizeEntrySection("project", store.entrySections?.project),
      education: sanitizeEntrySection("education", store.entrySections?.education),
    },
  };
}""")

# 11. compose: education entries flatten
rep(
"""  const projectEntries = store.entrySections.project.order.flatMap((id) => {
    const entryModule = store.entrySections.project.entries[id];
    if (!entryModule?.enabled) return [];
    const version = entryModule.versions.find((item) => item.id === entryModule.activeVersionId) ?? entryModule.versions[0];
    return version ? [jsonClone(version.content)] : [];
  });

  return normalizeResumeContent({
    basic_info: pick("basic_info"),
    summary: pick("summary"),
    work: { entries: workEntries },
    education: pick("education"),
    project: { entries: projectEntries },
    skills: pick("skills"),
  });
}""",
"""  const projectEntries = store.entrySections.project.order.flatMap((id) => {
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
}""")

# 12. addEntryModule empty entry
rep(
'  const version = createSubVersion("默认", sectionId === "work" ? emptyWorkEntry() : emptyProjectEntry());',
'  const version = createSubVersion("默认", emptyEntryForSection(sectionId));')

# 13. content types widened
rep(
"""export function updateActiveEntryVersionContent(
  store: SectionSubVersionsStore,
  sectionId: EntrySectionId,
  entryId: string,
  content: WorkEntry | ProjectEntry
): SectionSubVersionsStore {""",
"""export function updateActiveEntryVersionContent(
  store: SectionSubVersionsStore,
  sectionId: EntrySectionId,
  entryId: string,
  content: AnyEntryContent
): SectionSubVersionsStore {""")

rep(
"export function addEntryVersion(store: SectionSubVersionsStore, sectionId: EntrySectionId, entryId: string, name: string, options?: { content?: WorkEntry | ProjectEntry; createdBy?: SectionCreatedBy }): SectionSubVersionsStore {",
"export function addEntryVersion(store: SectionSubVersionsStore, sectionId: EntrySectionId, entryId: string, name: string, options?: { content?: AnyEntryContent; createdBy?: SectionCreatedBy }): SectionSubVersionsStore {")

io.open(p, "w", encoding="utf-8", newline="").write(s)
print("versions.ts patched, delta:", len(s) - len(orig))
