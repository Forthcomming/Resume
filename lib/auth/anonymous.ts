"use client";

import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import { isCloudSyncEnabled } from "@/lib/storage/mode";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import {
  readLocalResumeContent,
  readLocalResumeIndex,
} from "@/lib/resume/local-storage";
import { emptyResumeContent } from "@/lib/resume/content";
import {
  mergeSharedLibraries,
  parseSharedSectionLibrary,
  splitStoreToLibraryAndAssembly,
  type ResumeAssemblyConfig,
} from "@/lib/resume/shared-library";
import {
  readLocalSharedLibrary,
  readProjectedLocalStore,
  readResumeAssemblyConfig,
  writeLocalSharedLibrary,
} from "@/lib/resume/shared-library-storage";
import { composeFromSectionSubVersions } from "@/lib/resume/versions";

/**
 * Ensure a Supabase anonymous session exists (one-tap / silent).
 * Returns the user id, or null when Auth is unavailable.
 */
export async function ensureAnonymousSession(): Promise<string | null> {
  if (!isCloudSyncEnabled() || !isSupabaseConfigured) return null;

  const supabase = createBrowserSupabaseClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) return user.id;

  const { data, error } = await supabase.auth.signInAnonymously();
  if (error || !data.user) {
    console.error("[auth] anonymous sign-in failed", error?.message);
    return null;
  }
  return data.user.id;
}

function resolveLocalAssembly(
  resumeId: string
): ResumeAssemblyConfig | null {
  const existing = readResumeAssemblyConfig(resumeId);
  if (existing) return existing;
  const localStore = readProjectedLocalStore(resumeId);
  if (!localStore) return null;
  return splitStoreToLibraryAndAssembly(localStore).assembly;
}

/**
 * Upload localStorage resumes into the signed-in user's cloud library (RLS).
 * Merges local + cloud shared section libraries (same id / createdAt rules as migrate).
 * Idempotent upsert by id — safe to call on every enter.
 */
export async function migrateLocalResumesToCloud(): Promise<void> {
  if (!isCloudSyncEnabled() || !isSupabaseConfigured) return;

  const supabase = createBrowserSupabaseClient();
  if (!supabase) return;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const localLibrary = readLocalSharedLibrary();
  const { data: libRow } = await supabase
    .from("section_libraries")
    .select("library")
    .eq("user_id", user.id)
    .maybeSingle();
  const cloudLibrary = parseSharedSectionLibrary(libRow?.library ?? null);
  const mergedLibrary = mergeSharedLibraries(cloudLibrary, localLibrary);
  writeLocalSharedLibrary(mergedLibrary);
  await supabase.from("section_libraries").upsert(
    {
      user_id: user.id,
      library: mergedLibrary,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );

  const entries = readLocalResumeIndex();
  for (const entry of entries) {
    const localStore = readProjectedLocalStore(entry.id);
    const content =
      (localStore
        ? composeFromSectionSubVersions(localStore)
        : readLocalResumeContent(entry.id)) ?? emptyResumeContent();
    const assembly = resolveLocalAssembly(entry.id);

    const { data: existing } = await supabase
      .from("resumes")
      .select("id, version_store")
      .eq("id", entry.id)
      .maybeSingle();

    if (existing) {
      const patch: Record<string, unknown> = {
        title: entry.title,
        tags: entry.tags,
        content,
        updated_at: entry.updatedAt || new Date().toISOString(),
      };
      // Don't wipe cloud assembly when local has nothing to contribute.
      if (assembly) {
        patch.version_store = assembly;
        patch.section_order = assembly.sectionOrder;
      }
      await supabase.from("resumes").update(patch).eq("id", entry.id);
      continue;
    }

    if (!assembly) continue;

    await supabase.from("resumes").insert({
      id: entry.id,
      user_id: user.id,
      title: entry.title,
      tags: entry.tags,
      section_order: assembly.sectionOrder,
      content,
      version_store: assembly,
      created_at: entry.createdAt || new Date().toISOString(),
      updated_at: entry.updatedAt || new Date().toISOString(),
    });
  }
}

/** Sign in anonymously (if needed) then push any local resumes to cloud. */
export async function bootstrapCloudSession(): Promise<string | null> {
  const userId = await ensureAnonymousSession();
  if (userId) {
    try {
      await migrateLocalResumesToCloud();
    } catch (err) {
      console.error("[auth] local → cloud migrate failed", err);
    }
  }
  return userId;
}
