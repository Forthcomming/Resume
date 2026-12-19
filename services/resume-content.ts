import { getSupabaseServerClient } from "@/lib/supabase/server";
import {
  normalizeResumeContent,
  type ResumeContent,
} from "@/lib/resume/content";
import {
  emptyResumeAssemblyConfig,
  emptySharedSectionLibrary,
  mergeSharedLibraryPreferIncoming,
  parseResumeAssemblyConfig,
  parseSharedSectionLibrary,
  splitStoreToLibraryAndAssembly,
  type ResumeAssemblyConfig,
  type SharedSectionLibrary,
} from "@/lib/resume/shared-library";
import {
  parseSectionSubVersionsStore,
} from "@/lib/resume/versions";
import { getCurrentUserId } from "@/lib/auth/user";
import { canPersistToCloud, isCloudSyncEnabled } from "@/lib/storage/mode";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import {
  getSectionLibrary,
  upsertSectionLibrary,
} from "@/services/section-library";

export interface ResumeWorkspace {
  content: ResumeContent | null;
  assembly: ResumeAssemblyConfig | null;
  library: SharedSectionLibrary;
  updatedAt: string | null;
}

/**
 * Read structured content for a resume from cloud (RLS).
 * Returns null in local-first mode (client uses localStorage).
 */
export async function getResumeContent(
  id: string
): Promise<ResumeContent | null> {
  const workspace = await getResumeWorkspace(id);
  return workspace?.content ?? null;
}

/**
 * Resolve version_store JSON: assembly preferred; legacy full store → split.
 */
function resolveAssemblyFromVersionStore(
  raw: unknown,
  library: SharedSectionLibrary
): {
  assembly: ResumeAssemblyConfig | null;
  library: SharedSectionLibrary;
} {
  const assembly = parseResumeAssemblyConfig(raw);
  if (assembly) return { assembly, library };

  const legacy = parseSectionSubVersionsStore(raw);
  if (!legacy) return { assembly: null, library };

  const split = splitStoreToLibraryAndAssembly(legacy);
  return {
    assembly: split.assembly,
    library: mergeSharedLibraryPreferIncoming(library, split.library),
  };
}

/**
 * Read content + assembly + account library + updated_at for editor hydration.
 */
export async function getResumeWorkspace(
  id: string
): Promise<ResumeWorkspace | null> {
  if (!isCloudSyncEnabled() || !isSupabaseConfigured) return null;

  const userId = await getCurrentUserId();
  if (!userId) return null;

  const supabase = await getSupabaseServerClient();
  if (!supabase) return null;

  const [{ data, error }, cloudLibrary] = await Promise.all([
    supabase
      .from("resumes")
      .select("content, version_store, updated_at")
      .eq("id", id)
      .maybeSingle(),
    getSectionLibrary(),
  ]);

  if (error || !data) return null;

  const library = cloudLibrary ?? emptySharedSectionLibrary();
  const resolved = resolveAssemblyFromVersionStore(data.version_store, library);

  return {
    content: normalizeResumeContent(data.content as Partial<ResumeContent>),
    assembly: resolved.assembly,
    library: resolved.library,
    updatedAt:
      typeof data.updated_at === "string" ? data.updated_at : null,
  };
}

/**
 * Persist structured content via the user session (RLS).
 * Prefer saveResumeWorkspace when assembly + library are available.
 */
export async function saveResumeContent(
  id: string,
  content: ResumeContent
): Promise<boolean> {
  const userId = await getCurrentUserId();
  if (!canPersistToCloud(userId)) return false;

  const supabase = await getSupabaseServerClient();
  if (!supabase) return false;

  const { data, error } = await supabase
    .from("resumes")
    .update({ content })
    .eq("id", id)
    .select("id")
    .maybeSingle();

  return !error && data?.id === id;
}

/**
 * Persist composed content + assembly to resumes.version_store,
 * and upsert the account section library (merged with existing).
 */
export async function saveResumeWorkspace(
  id: string,
  content: ResumeContent,
  assembly: ResumeAssemblyConfig,
  library: SharedSectionLibrary
): Promise<boolean> {
  const userId = await getCurrentUserId();
  if (!canPersistToCloud(userId)) return false;

  const supabase = await getSupabaseServerClient();
  if (!supabase) return false;

  const sanitizedAssembly =
    parseResumeAssemblyConfig(assembly) ?? emptyResumeAssemblyConfig();
  const incomingLibrary = parseSharedSectionLibrary(library);
  const existing = await getSectionLibrary();
  if (!existing) return false;
  const merged = mergeSharedLibraryPreferIncoming(existing, incomingLibrary);

  if (!(await upsertSectionLibrary(merged))) {
    console.error("[resume-content] section library upsert failed");
    return false;
  }

  const { data, error } = await supabase
    .from("resumes")
    .update({
      content,
      version_store: sanitizedAssembly,
      section_order: sanitizedAssembly.sectionOrder,
    })
    .eq("id", id)
    .select("id")
    .maybeSingle();

  return !error && data?.id === id;
}
