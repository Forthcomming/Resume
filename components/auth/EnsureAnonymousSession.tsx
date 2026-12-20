"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { bootstrapCloudSession } from "@/lib/auth/anonymous";

const LEGACY_DEEPSEEK_STORAGE_KEYS = [
  "resumekit:deepseek_api_key",
  "resumekit:deepseek_api_key_skipped",
] as const;

function clearLegacyDeepseekApiKeyArtifacts(): void {
  if (typeof window === "undefined" || typeof localStorage === "undefined") return;
  for (const key of LEGACY_DEEPSEEK_STORAGE_KEYS) {
    localStorage.removeItem(key);
  }
}

/**
 * Silently creates an anonymous Supabase session and migrates local resumes.
 * Mount on app pages that need cloud persistence (/dashboard, editor).
 */
export function EnsureAnonymousSession() {
  const router = useRouter();
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    clearLegacyDeepseekApiKeyArtifacts();

    void (async () => {
      if (await bootstrapCloudSession()) router.refresh();
    })();
  }, [router]);

  return null;
}
