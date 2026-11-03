import {
  mergeSharedLibraries,
  mergeSharedLibraryPreferIncoming,
  migrateLegacyStoresToLibraryAndAssemblies,
  parseResumeAssemblyConfig,
  parseSharedSectionLibrary,
  projectStoreFromLibraryAndAssembly,
  splitStoreToLibraryAndAssembly,
  type ResumeAssemblyConfig,
  type SharedSectionLibrary,
} from "@/lib/resume/shared-library";
import {
  readSectionSubVersionsStore,
  sectionSubVersionsKey,
  type SectionSubVersionsStore,
} from "@/lib/resume/versions";

export const SHARED_LIBRARY_LOCAL_KEY = "resume-shared-library:v1";
export const SHARED_LIBRARY_MIGRATED_KEY = "resume-shared-library-migrated:v1";

export function readLocalSharedLibrary(): SharedSectionLibrary {
  if (typeof window === "undefined") {
    return parseSharedSectionLibrary(null);
  }
  try {
    const raw = localStorage.getItem(SHARED_LIBRARY_LOCAL_KEY);
    if (!raw) return parseSharedSectionLibrary(null);
    return parseSharedSectionLibrary(JSON.parse(raw));
  } catch {
    return parseSharedSectionLibrary(null);
  }
}

export function writeLocalSharedLibrary(lib: SharedSectionLibrary): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(SHARED_LIBRARY_LOCAL_KEY, JSON.stringify(lib));
}

/** Read per-resume assembly. Null if missing, garbage, or legacy schemaVersion 2 store. */
export function readResumeAssemblyConfig(
  resumeId: string
): ResumeAssemblyConfig | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(sectionSubVersionsKey(resumeId));
    if (!raw) return null;
    return parseResumeAssemblyConfig(JSON.parse(raw));
  } catch {
    return null;
  }
}

/** Persist assembly JSON under the existing per-resume subversions key. */
export function saveResumeAssemblyConfig(
  resumeId: string,
  assembly: ResumeAssemblyConfig
): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(
    sectionSubVersionsKey(resumeId),
    JSON.stringify(assembly)
  );
}

/**
 * Migrate any remaining legacy per-resume stores for the given ids into the
 * shared library + assemblies, then mark migration complete.
 */
export function migrateLegacyStoresForResumeIds(
  resumeIds: string[]
): SharedSectionLibrary {
  let library = readLocalSharedLibrary();
  if (typeof window === "undefined") return library;

  const legacy: { resumeId: string; store: SectionSubVersionsStore }[] = [];
  const seen = new Set<string>();

  for (const resumeId of resumeIds) {
    if (!resumeId || seen.has(resumeId)) continue;
    seen.add(resumeId);
    // Already assembly → skip. Otherwise readSectionSubVersionsStore picks up
    // schemaVersion 2 / v1 section stores / old global version keys.
    if (readResumeAssemblyConfig(resumeId)) continue;
    const store = readSectionSubVersionsStore(resumeId);
    if (store) legacy.push({ resumeId, store });
  }

  if (legacy.length > 0) {
    const { library: fromLegacy, assemblies } =
      migrateLegacyStoresToLibraryAndAssemblies(legacy);
    library = mergeSharedLibraries(library, fromLegacy);
    for (const [resumeId, assembly] of Object.entries(assemblies)) {
      saveResumeAssemblyConfig(resumeId, assembly);
    }
    writeLocalSharedLibrary(library);
  }

  localStorage.setItem(SHARED_LIBRARY_MIGRATED_KEY, "1");
  return library;
}

/** Split projected store → merge into local library (incoming wins) + write assembly. */
export function persistLocalStoreToLibraryAndAssembly(
  resumeId: string,
  store: SectionSubVersionsStore
): void {
  const { library: nextLib, assembly } = splitStoreToLibraryAndAssembly(store);
  const merged = mergeSharedLibraryPreferIncoming(
    readLocalSharedLibrary(),
    nextLib
  );
  writeLocalSharedLibrary(merged);
  saveResumeAssemblyConfig(resumeId, assembly);
}

/**
 * Read a projected SectionSubVersionsStore for local callers still on the old API.
 * Prefers assembly + shared library; falls back to legacy full-store keys.
 */
export function readProjectedLocalStore(
  resumeId: string
): SectionSubVersionsStore | null {
  const assembly = readResumeAssemblyConfig(resumeId);
  if (assembly) {
    return projectStoreFromLibraryAndAssembly(
      readLocalSharedLibrary(),
      assembly
    );
  }
  return readSectionSubVersionsStore(resumeId);
}
