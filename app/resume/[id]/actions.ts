"use server";

import {
  saveResumeContent,
  saveResumeWorkspace,
} from "@/services/resume-content";
import {
  createResumeWorkspace,
  deleteResume,
  getResume,
  listResumeAssembliesForCurrentUser,
  updateResumeTitle,
} from "@/services/resumes";
import type { ResumeUsageSource } from "@/lib/resume/phrasing-usage";
import { getResumeWorkspace } from "@/services/resume-content";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { isCloudSyncEnabled } from "@/lib/storage/mode";
import { createWorkspaceFingerprint } from "@/lib/resume/tailoring";
import { splitStoreToLibraryAndAssembly } from "@/lib/resume/shared-library";
import { resolveJdSource } from "@/lib/resume/jd-source";
import type { ResumeContent } from "@/lib/resume/content";
import type { SectionSubVersionsStore } from "@/lib/resume/versions";

function isCloudSavingConfigured() {
  return isCloudSyncEnabled() && isSupabaseConfigured;
}

export async function saveResumeContentAction(
  id: string,
  content: ResumeContent
): Promise<{ ok: boolean; configured: boolean }> {
  if (!isCloudSavingConfigured()) {
    return { ok: false, configured: false };
  }
  const ok = await saveResumeContent(id, content);
  return { ok, configured: true };
}

/** Save from projected editor store: split → assembly + library upsert. */
export async function saveResumeWorkspaceAction(
  id: string,
  content: ResumeContent,
  versionStore: SectionSubVersionsStore
): Promise<{ ok: boolean; configured: boolean }> {
  if (!isCloudSavingConfigured()) {
    return { ok: false, configured: false };
  }
  const { library, assembly } = splitStoreToLibraryAndAssembly(versionStore);
  const ok = await saveResumeWorkspace(id, content, assembly, library);
  return { ok, configured: true };
}

export async function listResumeUsageSourcesAction(): Promise<ResumeUsageSource[]> {
  if (!isCloudSavingConfigured()) return [];
  return listResumeAssembliesForCurrentUser();
}

export async function updateResumeTitleAction(
  id: string,
  title: string
): Promise<{ ok: boolean; configured: boolean }> {
  if (!isCloudSavingConfigured()) {
    return { ok: false, configured: false };
  }
  const ok = await updateResumeTitle(id, title.trim());
  return { ok, configured: true };
}

export async function deleteResumeAction(
  id: string
): Promise<{ ok: boolean; configured: boolean }> {
  if (!isCloudSavingConfigured()) {
    return { ok: false, configured: false };
  }
  const ok = await deleteResume(id);
  return { ok, configured: true };
}

export async function createTailoredResumeAction(input: {
  sourceResumeId: string;
  fingerprint: string;
  draft: SectionSubVersionsStore;
  outputTitle: string;
}): Promise<{
  ok: boolean;
  configured: boolean;
  id?: string;
  error?: string;
}> {
  if (!isCloudSavingConfigured()) {
    return { ok: false, configured: false };
  }

  const [resume, workspace] = await Promise.all([
    getResume(input.sourceResumeId),
    getResumeWorkspace(input.sourceResumeId),
  ]);
  if (!resume || !workspace?.content) {
    return {
      ok: false,
      configured: true,
      error: "无法读取简历内容，请返回编辑器重试",
    };
  }

  try {
    const source = resolveJdSource(input.sourceResumeId, workspace);
    if (createWorkspaceFingerprint(resume.title, source.content, source.store) !== input.fingerprint) {
      throw new Error("原简历内容已更新，请刷新后重新定制");
    }
    if (!input.outputTitle.trim()) throw new Error("请填写新简历名称");
    const id = await createResumeWorkspace(input.outputTitle, input.draft);
    if (!id) {
      return {
        ok: false,
        configured: true,
        error: "创建定制简历失败，请稍后重试",
      };
    }
    return { ok: true, configured: true, id };
  } catch (error) {
    return {
      ok: false,
      configured: true,
      error: error instanceof Error ? error.message : "创建定制简历失败",
    };
  }
}
