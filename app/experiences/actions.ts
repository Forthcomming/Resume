"use server";

import { mergeSharedLibraryPreferIncoming, type SharedSectionLibrary } from "@/lib/resume/shared-library";
import { isCloudSyncEnabled } from "@/lib/storage/mode";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getSectionLibrary, upsertSectionLibrary } from "@/services/section-library";

export async function saveExperiencePatch(patch: SharedSectionLibrary) {
  if (!isCloudSyncEnabled() || !isSupabaseConfigured) return "local" as const;
  const library = await getSectionLibrary();
  if (!library) return "error" as const;
  const saved = await upsertSectionLibrary(mergeSharedLibraryPreferIncoming(library, patch));
  return saved ? "synced" as const : "error" as const;
}

/** Cloud copy of 「我的经历」, or null when cloud sync is off / unavailable. */
export async function readExperienceLibrary() {
  if (!isCloudSyncEnabled() || !isSupabaseConfigured) return null;
  return getSectionLibrary();
}
