"use client";

import { useCallback, useEffect, useState } from "react";
import { listResumeUsageSourcesAction } from "@/app/resume/[id]/actions";
import { readLocalResumeIndex } from "@/lib/resume/local-storage";
import {
  findResumesUsingPhrasing,
  type PhrasingTarget,
  type ResumeUsageSource,
} from "@/lib/resume/phrasing-usage";
import { readResumeAssemblyConfig } from "@/lib/resume/shared-library-storage";

function readLocalSources(): ResumeUsageSource[] {
  return readLocalResumeIndex().flatMap(({ id, title }) => {
    const assembly = readResumeAssemblyConfig(id);
    return assembly ? [{ id, title, assembly }] : [];
  });
}

/** Which other resumes show a phrasing. Local assemblies fill gaps the cloud list misses. */
export function usePhrasingUsage(resumeId: string, draft = false) {
  const [sources, setSources] = useState<ResumeUsageSource[]>([]);

  /** Re-pulls local + cloud usage data, updates state, and returns the fresh sources. */
  const refreshUsage = useCallback(async (): Promise<ResumeUsageSource[]> => {
    if (draft) return [];
    const local = readLocalSources();
    setSources(local);
    const cloud = await listResumeUsageSourcesAction().catch(() => []);
    if (cloud.length === 0) return local;
    const cloudIds = new Set(cloud.map(({ id }) => id));
    const merged = [...cloud, ...local.filter(({ id }) => !cloudIds.has(id))];
    setSources(merged);
    return merged;
  }, [draft]);

  useEffect(() => {
    if (draft) return;
    let cancelled = false;
    const refresh = async () => {
      const local = readLocalSources();
      if (!cancelled) setSources(local);
      const cloud = await listResumeUsageSourcesAction().catch(() => []);
      if (cancelled || cloud.length === 0) return;
      const cloudIds = new Set(cloud.map(({ id }) => id));
      setSources([...cloud, ...local.filter(({ id }) => !cloudIds.has(id))]);
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    void refresh();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [resumeId, draft]);

  const usedElsewhere = useCallback(
    (target: PhrasingTarget) => findResumesUsingPhrasing(sources, target, resumeId),
    [sources, resumeId]
  );

  /** Refreshes usage data, then answers the same question as usedElsewhere with fresh data. */
  const freshUsageOf = useCallback(
    async (target: PhrasingTarget) => {
      const fresh = await refreshUsage();
      return findResumesUsingPhrasing(fresh, target, resumeId);
    },
    [refreshUsage, resumeId]
  );

  return { usedElsewhere, refreshUsage, freshUsageOf };
}

export type PhrasingUsage = ReturnType<typeof usePhrasingUsage>;
export type UsedElsewhere = PhrasingUsage["usedElsewhere"];
