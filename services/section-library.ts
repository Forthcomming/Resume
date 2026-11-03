import { getCurrentUserId } from "@/lib/auth/user";
import {
  emptySharedSectionLibrary,
  parseSharedSectionLibrary,
  type SharedSectionLibrary,
} from "@/lib/resume/shared-library";
import { canPersistToCloud, isCloudSyncEnabled } from "@/lib/storage/mode";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Read the current user's shared section library (RLS).
 * Returns null when cloud is unavailable; empty library when no row yet.
 */
export async function getSectionLibrary(): Promise<SharedSectionLibrary | null> {
  if (!isCloudSyncEnabled() || !isSupabaseConfigured) return null;

  const userId = await getCurrentUserId();
  if (!canPersistToCloud(userId)) return null;

  const supabase = await getSupabaseServerClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("section_libraries")
    .select("library")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    console.error("[section-library] get failed", error.message);
    return null;
  }

  if (!data) return emptySharedSectionLibrary();
  return parseSharedSectionLibrary(data.library);
}

/** Upsert the current user's shared section library (RLS). */
export async function upsertSectionLibrary(
  library: SharedSectionLibrary
): Promise<boolean> {
  const userId = await getCurrentUserId();
  if (!canPersistToCloud(userId)) return false;

  const supabase = await getSupabaseServerClient();
  if (!supabase) return false;

  const sanitized = parseSharedSectionLibrary(library);
  const { error } = await supabase.from("section_libraries").upsert(
    {
      user_id: userId,
      library: sanitized,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );

  if (error) {
    console.error("[section-library] upsert failed", error.message);
    return false;
  }
  return true;
}
