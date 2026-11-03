import {
  parseResumeAssemblyConfig,
  parseSharedSectionLibrary,
  type ResumeAssemblyConfig,
  type SharedSectionLibrary,
} from "@/lib/resume/shared-library";
import { sectionSubVersionsKey } from "@/lib/resume/versions";

export const SHARED_LIBRARY_LOCAL_KEY = "resume-shared-library:v1";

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
