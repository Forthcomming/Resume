import { notFound } from "next/navigation";
import { EnsureAnonymousSession } from "@/components/auth/EnsureAnonymousSession";
import { TailorWorkspace } from "@/components/resume/tailor/TailorWorkspace";
import { getResumeWorkspace } from "@/services/resume-content";
import { getResume } from "@/services/resumes";
import { projectStoreFromLibraryAndAssembly } from "@/lib/resume/shared-library";

export default async function ResumeTailorPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { title?: string };
}) {
  const [resume, workspace] = await Promise.all([
    getResume(params.id),
    getResumeWorkspace(params.id),
  ]);
  const fallbackTitle = searchParams.title?.trim();
  if (!resume && !fallbackTitle) notFound();

  const initialVersionStore =
    workspace?.assembly != null
      ? projectStoreFromLibraryAndAssembly(
          workspace.library,
          workspace.assembly
        )
      : null;

  return (
    <>
      <EnsureAnonymousSession />
      <TailorWorkspace
        resumeId={params.id}
        sourceTitle={resume?.title ?? fallbackTitle ?? "未命名简历"}
        initialContent={workspace?.content ?? null}
        initialVersionStore={initialVersionStore}
        cloudBacked={Boolean(workspace?.content && initialVersionStore)}
      />
    </>
  );
}
