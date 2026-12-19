import { getSupabaseServerClient } from "@/lib/supabase/server";
import { rowToResume, type ResumeRow } from "@/lib/resume/schema";
import { seedResumes } from "@/lib/resume/seed";
import { getCurrentUserId } from "@/lib/auth/user";
import { canPersistToCloud, isCloudSyncEnabled } from "@/lib/storage/mode";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import {
  emptyResumeAssemblyConfig,
  mergeSharedLibraryPreferIncoming,
  parseResumeAssemblyConfig,
  splitStoreToLibraryAndAssembly,
} from "@/lib/resume/shared-library";
import type { ResumeUsageSource } from "@/lib/resume/phrasing-usage";
import {
  emptyResumeContent,
  type ResumeContent,
} from "@/lib/resume/content";
import {
  sanitizeSectionSubVersionsStore,
  type SectionSubVersionsStore,
} from "@/lib/resume/versions";
import type { Resume } from "@/types/resume";
import {
  getSectionLibrary,
  upsertSectionLibrary,
} from "@/services/section-library";

function byUpdatedDesc(a: Resume, b: Resume): number {
  return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
}

function demoList(): Resume[] {
  return [...seedResumes].sort(byUpdatedDesc);
}

/**
 * List resumes for the current viewer.
 * Signed-in (incl. anonymous): cloud rows for auth.uid().
 * Offline / no Auth: demo seed cards (merged with localStorage on client).
 */
export async function listResumesForCurrentUser(): Promise<Resume[]> {
  const userId = await getCurrentUserId();
  if (!canPersistToCloud(userId)) {
    return demoList();
  }
  return listResumes(userId!);
}

/**
 * List a user's resumes, newest first.
 * Empty array when cloud query fails for a signed-in user (no shared DEMO leak).
 */
export async function listResumes(userId: string): Promise<Resume[]> {
  if (!isCloudSyncEnabled() || !isSupabaseConfigured) {
    return demoList();
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("resumes")
    .select("id, user_id, title, created_at, updated_at, section_order, tags")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });

  if (error || !data) {
    console.error("[resumes] list failed", error?.message);
    return [];
  }

  return (data as ResumeRow[]).map(rowToResume);
}

/**
 * Fetch a single resume by id (RLS-scoped for signed-in users).
 */
export async function getResume(id: string): Promise<Resume | null> {
  if (!isCloudSyncEnabled() || !isSupabaseConfigured) {
    return seedResumes.find((r) => r.id === id) ?? null;
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return seedResumes.find((r) => r.id === id) ?? null;
  }

  const { data, error } = await supabase
    .from("resumes")
    .select("id, user_id, title, created_at, updated_at, section_order, tags")
    .eq("id", id)
    .maybeSingle();

  if (error || !data) {
    return seedResumes.find((r) => r.id === id) ?? null;
  }

  return rowToResume(data as ResumeRow);
}

/**
 * Create a blank resume under auth.uid() via the session client (RLS).
 * Empty content + empty assembly; does not seed or merge library.
 * Returns null when not signed in / cloud off (caller uses localStorage).
 *
 * `content` is accepted for call-site compatibility (e.g. parse import) and
 * stored as-is, but version_store is always a blank assembly — never
 * initSectionSubVersionsStore, so empty shells are not merged into library.
 */
export async function createResume(
  title: string,
  content: ResumeContent = emptyResumeContent()
): Promise<string | null> {
  const userId = await getCurrentUserId();
  if (!canPersistToCloud(userId)) return null;

  const supabase = await getSupabaseServerClient();
  if (!supabase) return null;

  const assembly = emptyResumeAssemblyConfig();

  const { data, error } = await supabase
    .from("resumes")
    .insert({
      user_id: userId,
      title,
      section_order: assembly.sectionOrder,
      tags: [],
      content,
      version_store: assembly,
    })
    .select("id")
    .single();

  if (error || !data) {
    console.error("[resumes] create failed", error?.message);
    return null;
  }
  return data.id as string;
}

/**
 * Create a resume from an existing projected store (e.g. tailored copy).
 * Writes assembly to version_store and merges versions into the user library.
 */
export async function createResumeWorkspace(
  title: string,
  content: ResumeContent,
  versionStore: SectionSubVersionsStore
): Promise<string | null> {
  const userId = await getCurrentUserId();
  if (!canPersistToCloud(userId)) return null;

  const supabase = await getSupabaseServerClient();
  if (!supabase) return null;

  const sanitized = sanitizeSectionSubVersionsStore(versionStore);
  const { library, assembly } = splitStoreToLibraryAndAssembly(sanitized);

  const cloudLibrary = await getSectionLibrary();
  const merged = mergeSharedLibraryPreferIncoming(
    cloudLibrary ?? library,
    library
  );
  // Best-effort: resume create still proceeds if section_libraries table
  // is not migrated yet.
  if (!(await upsertSectionLibrary(merged))) {
    console.error("[resumes] library upsert failed during workspace create");
  }

  const { data, error } = await supabase
    .from("resumes")
    .insert({
      user_id: userId,
      title: title.trim(),
      section_order: assembly.sectionOrder,
      tags: [],
      content,
      version_store: assembly,
    })
    .select("id")
    .single();

  if (error || !data) {
    console.error("[resumes] tailored copy create failed", error?.message);
    return null;
  }
  return data.id as string;
}

/** Update resume title (RLS). */
export async function updateResumeTitle(
  id: string,
  title: string
): Promise<boolean> {
  const userId = await getCurrentUserId();
  if (!canPersistToCloud(userId)) return false;

  const supabase = await getSupabaseServerClient();
  if (!supabase) return false;

  const trimmed = title.trim();
  if (!trimmed) return false;

  const { data, error } = await supabase
    .from("resumes")
    .update({ title: trimmed, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("id")
    .maybeSingle();

  return !error && data?.id === id;
}

/** Delete a resume (RLS). Returns false when cloud unavailable or delete failed. */
export async function deleteResume(id: string): Promise<boolean> {
  const userId = await getCurrentUserId();
  if (!canPersistToCloud(userId)) return false;

  const supabase = await getSupabaseServerClient();
  if (!supabase) return false;

  const { error } = await supabase.from("resumes").delete().eq("id", id);
  if (error) {
    console.error("[resumes] delete failed", error.message);
    return false;
  }
  return true;
}

/** Every resume's assembly for the current user, used to show which resumes share a phrasing. */
export async function listResumeAssembliesForCurrentUser(): Promise<ResumeUsageSource[]> {
  const userId = await getCurrentUserId();
  if (!canPersistToCloud(userId)) return [];
  const supabase = await getSupabaseServerClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("resumes")
    .select("id, title, version_store")
    .eq("user_id", userId);
  if (error || !data) {
    console.error("[resumes] list assemblies failed", error?.message);
    return [];
  }
  return data.flatMap((row: { id: string; title: string | null; version_store: unknown }) => {
    const assembly = parseResumeAssemblyConfig(row.version_store);
    return assembly ? [{ id: row.id, title: row.title ?? "", assembly }] : [];
  });
}
