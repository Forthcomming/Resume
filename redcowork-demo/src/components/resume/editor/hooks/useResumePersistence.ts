import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { resumeRepository } from "@/lib/demo/repository";
import { emptyResumeContent, type ResumeContent } from "@/lib/resume/content";
import { composeFromSectionSubVersions, initSectionSubVersionsStore, type SectionSubVersionsStore } from "@/lib/resume/versions";
import type { SaveState } from "../EditorTopBar";

interface UseResumePersistenceOptions {
  id: string;
  title: string;
  initialContent: ResumeContent | null;
  initialVersionStore?: SectionSubVersionsStore | null;
  serverUpdatedAt?: string | null;
}

interface UseResumePersistenceResult {
  store: SectionSubVersionsStore | null;
  setStore: Dispatch<SetStateAction<SectionSubVersionsStore | null>>;
  resumeTitle: string;
  saveState: SaveState;
  retrySave: () => void;
  updateResumeTitle: (nextTitle: string) => Promise<void>;
}

export function useResumePersistence({ id, title, initialContent, initialVersionStore }: UseResumePersistenceOptions): UseResumePersistenceResult {
  const [store, setStore] = useState<SectionSubVersionsStore | null>(null);
  const [resumeTitle, setResumeTitle] = useState(title);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const skipNextSave = useRef(true);

  useEffect(() => {
    setResumeTitle(title);
    setStore(initialVersionStore ?? initSectionSubVersionsStore(initialContent ?? emptyResumeContent()));
    skipNextSave.current = true;
  }, [id, title, initialContent, initialVersionStore]);

  const composedContent = useMemo(() => store ? composeFromSectionSubVersions(store) : emptyResumeContent(), [store]);

  const saveNow = useCallback((nextStore: SectionSubVersionsStore, content: ResumeContent) => {
    const record = resumeRepository.get(id);
    if (!record) return;
    setSaveState("saving");
    try {
      resumeRepository.save({ ...record, title: resumeTitle, content, versionStore: nextStore });
      setSaveState("saved");
    } catch {
      setSaveState("error");
    }
  }, [id, resumeTitle]);

  const retrySave = useCallback(() => { if (store) saveNow(store, composedContent); }, [store, composedContent, saveNow]);

  useEffect(() => {
    if (!store) return;
    if (skipNextSave.current) { skipNextSave.current = false; return; }
    setSaveState("saving");
    const timeout = window.setTimeout(() => saveNow(store, composedContent), 500);
    return () => window.clearTimeout(timeout);
  }, [store, composedContent, saveNow]);

  const updateResumeTitle = useCallback(async (nextTitle: string) => {
    const normalized = nextTitle.trim() || "未命名简历";
    setResumeTitle(normalized);
    try {
      resumeRepository.rename(id, normalized);
      setSaveState("saved");
    } catch {
      setSaveState("error");
    }
  }, [id]);

  return { store, setStore, resumeTitle, saveState, retrySave, updateResumeTitle };
}
