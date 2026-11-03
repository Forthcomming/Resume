import { notFound } from "next/navigation";
import { getResume } from "@/services/resumes";
import { getResumeWorkspace } from "@/services/resume-content";
import { ResumeEditor } from "@/components/resume/editor/ResumeEditor";
import { EnsureAnonymousSession } from "@/components/auth/EnsureAnonymousSession";
import { projectStoreFromLibraryAndAssembly } from "@/lib/resume/shared-library";

export default async function ResumeEditorPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { title?: string };
}) {
  const resume = await getResume(params.id);

  // Fresh local-only resumes may not exist server-side yet.
  const fallbackTitle = searchParams.title?.trim();
  if (!resume && !fallbackTitle) {
    notFound();
  }

  const workspace = await getResumeWorkspace(params.id);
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
      <ResumeEditor
        id={params.id}
        title={resume?.title ?? fallbackTitle ?? "未命名简历"}
        initialContent={workspace?.content ?? null}
        initialVersionStore={initialVersionStore}
        serverUpdatedAt={workspace?.updatedAt ?? null}
      />
    </>
  );
}
