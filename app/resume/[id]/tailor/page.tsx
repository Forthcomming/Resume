import { notFound } from "next/navigation";
import { EnsureAnonymousSession } from "@/components/auth/EnsureAnonymousSession";
import { TailorWorkspace } from "@/components/resume/tailor/TailorWorkspace";
import { getResumeWorkspace } from "@/services/resume-content";
import { getResume } from "@/services/resumes";
import { resolveJdSource } from "@/lib/resume/jd-source";

export default async function ResumeTailorPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { title?: string; draft?: string };
}) {
  const draft = searchParams.draft === "1";
  const [resume, workspace] = draft ? [null, null] : await Promise.all([
    getResume(params.id),
    getResumeWorkspace(params.id),
  ]);
  const fallbackTitle = searchParams.title?.trim();
  if (!resume && !fallbackTitle) notFound();

  const source = workspace?.content ? resolveJdSource(params.id, workspace) : null;

  return (
    <>
      <EnsureAnonymousSession />
      <TailorWorkspace
        resumeId={params.id}
        sourceTitle={resume?.title ?? fallbackTitle ?? "未命名简历"}
        initialLibrary={workspace?.library ?? null}
        initialVersionStore={source?.store ?? null}
        serverUpdatedAt={workspace?.updatedAt ?? null}
        draft={draft}
      />
    </>
  );
}
