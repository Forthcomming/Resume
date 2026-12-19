import { Navigate, useParams } from "react-router-dom";
import { ResumeEditor } from "@/components/resume/editor/ResumeEditor";
import { resumeRepository } from "@/lib/demo/repository";

export function EditorPage() {
  const { id = "" } = useParams();
  const record = resumeRepository.get(id);
  if (!record) return <Navigate to="/dashboard" replace />;
  return <ResumeEditor id={record.id} title={record.title} initialContent={record.content} initialVersionStore={record.versionStore} serverUpdatedAt={record.updatedAt} />;
}
