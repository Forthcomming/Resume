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
export async function ensureAnonymousSession(): Promise<{ userId: string; created: boolean } | null> {
  if (!isCloudSyncEnabled() || !isSupabaseConfigured) return null;

  const supabase = createBrowserSupabaseClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) return { userId: user.id, created: false };

  const { data, error } = await supabase.auth.signInAnonymously();
  if (error || !data.user) {
    console.error("[auth] anonymous sign-in failed", error?.message);
    return null;
  }
  return { userId: data.user.id, created: true };
}

const MIGRATED_KEY = "resumekit-local-migrated";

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
function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  const obj = value as Record<string, unknown>;
  return `{${Object.keys(obj).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(obj[key])}`).join(",")}}`;
}

export async function migrateLocalResumesToCloud(userId?: string): Promise<{ changed: boolean }> {
  if (!isCloudSyncEnabled() || !isSupabaseConfigured) return { changed: false };

  const supabase = createBrowserSupabaseClient();
  if (!supabase) return { changed: false };

  let resolvedUserId = userId ?? null;
  if (!resolvedUserId) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    resolvedUserId = user?.id ?? null;
  }
  if (!resolvedUserId) return { changed: false };

  let changed = false;

  const localLibrary = readLocalSharedLibrary();
  const { data: libRow } = await supabase
    .from("section_libraries")
    .select("library")
    .eq("user_id", resolvedUserId)
    .maybeSingle();
  const cloudLibrary = parseSharedSectionLibrary(libRow?.library ?? null);
  const mergedLibrary = mergeSharedLibraries(cloudLibrary, localLibrary);
  writeLocalSharedLibrary(mergedLibrary);
  // Skip the write when the merge produced nothing new — otherwise every tab
  // rewrites the whole library and forces a pointless page refresh.
  if (stableStringify(mergedLibrary) !== stableStringify(cloudLibrary)) {
    await supabase.from("section_libraries").upsert(
      {
        user_id: resolvedUserId,
        library: mergedLibrary,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );
    changed = true;
  }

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
      .select("id, title, content, version_store")
      .eq("id", entry.id)
      .maybeSingle();

    if (existing) {
      const cloudAssembly = existing.version_store ?? null;
      const unchanged =
        existing.title === entry.title &&
        stableStringify(existing.content ?? null) === stableStringify(content) &&
        (!assembly || stableStringify(cloudAssembly) === stableStringify(assembly));
      // Skip the write when cloud already matches local.
      if (unchanged) continue;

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
      changed = true;
      continue;
    }

    if (!assembly) continue;

    await supabase.from("resumes").insert({
      id: entry.id,
      user_id: resolvedUserId,
      title: entry.title,
      tags: entry.tags,
      section_order: assembly.sectionOrder,
      content,
      version_store: assembly,
      created_at: entry.createdAt || new Date().toISOString(),
      updated_at: entry.updatedAt || new Date().toISOString(),
    });
    changed = true;
  }
  return { changed };
}

/**
 * Sign in anonymously (if needed) then push local resumes to cloud once per tab session.
 * Returns true when the server-rendered page is stale and should be refreshed.
 */
export async function bootstrapCloudSession(): Promise<boolean> {
  const session = await ensureAnonymousSession();
  if (!session) return false;
  const marker = `${MIGRATED_KEY}:${session.userId}`;
  if (!session.created && sessionStorage.getItem(marker)) return false;

  // Cheap short-circuit: no local edits since the last successful migration
  // means there is nothing to upload, so skip the cloud round trips entirely.
  const lastAtKey = `${MIGRATED_KEY}-at:${session.userId}`;
  const lastAt = Number(localStorage.getItem(lastAtKey) ?? 0);
  const localMaxUpdatedAt = readLocalResumeIndex().reduce((max, entry) => {
    const time = Date.parse(entry.updatedAt ?? "");
    return Number.isNaN(time) ? max : Math.max(max, time);
  }, 0);
  const needsMigration = session.created || localMaxUpdatedAt > lastAt || !lastAt;

  try {
    let changed = false;
    if (needsMigration) {
      changed = (await migrateLocalResumesToCloud(session.userId)).changed;
      localStorage.setItem(lastAtKey, String(Date.now()));
    }
    sessionStorage.setItem(marker, "1");
    // Only refresh when the upload actually changed cloud data; otherwise the
    // server-rendered page is already correct and a refresh just doubles load time.
    return changed && !session.created;
  } catch (err) {
    console.error("[auth] local → cloud migrate failed", err);
    return false;
  }
}
