"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import {
  saveResumeWorkspaceAction,
  updateResumeTitleAction,
} from "@/app/resume/[id]/actions";
import {
  emptyResumeContent,
  normalizeResumeContent,
  type ResumeContent,
} from "@/lib/resume/content";
import {
  readLocalResumeIndex,
  resumeContentKey,
  saveLocalResumeContent,
  touchLocalResumeUpdated,
  upsertLocalResume,
} from "@/lib/resume/local-storage";
import {
  emptyResumeAssemblyConfig,
  projectStoreFromLibraryAndAssembly,
} from "@/lib/resume/shared-library";
import {
  migrateLegacyStoresForResumeIds,
  persistLocalStoreToLibraryAndAssembly,
  readResumeAssemblyConfig,
  saveResumeAssemblyConfig,
} from "@/lib/resume/shared-library-storage";
import {
  composeFromSectionSubVersions,
  initSectionSubVersionsStore,
  SECTION_IDS,
  type SectionSubVersionsStore,
} from "@/lib/resume/versions";
import type { SaveState } from "../EditorTopBar";
import { isCloudSyncEnabled } from "@/lib/storage/mode";
import { isSupabaseConfigured } from "@/lib/supabase/env";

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

function isLocalNewer(
  localUpdatedAt: string | null | undefined,
  serverUpdatedAt: string | null | undefined
): boolean {
  if (!localUpdatedAt) return false;
  if (!serverUpdatedAt) return true;
  return new Date(localUpdatedAt).getTime() > new Date(serverUpdatedAt).getTime();
}

function persistLocalDraft(resumeId: string, content: ResumeContent): boolean {
  try {
    saveLocalResumeContent(resumeId, content);
    touchLocalResumeUpdated(resumeId);
    return true;
  } catch {
    return false;
  }
}

/** Projected blank store: no versions selected/attached. */
function isEmptyProjectedStore(store: SectionSubVersionsStore): boolean {
  for (const id of SECTION_IDS) {
    if (store.sections[id].versions.length > 0) return false;
  }
  if (store.entrySections.work.order.length > 0) return false;
  if (store.entrySections.project.order.length > 0) return false;
  return true;
}

/** True when content has user-facing data beyond a blank template (e.g. parse import). */
function contentHasSubstance(content: ResumeContent): boolean {
  if (Object.values(content.basic_info).some((value) => typeof value === "string" && value.trim())) return true;
  if (content.summary.text.trim()) return true;
  if (content.education.entries.length > 0) return true;
  if (content.skills.categories.length > 0) return true;
  if (content.work.entries.length > 0) return true;
  if (content.project.entries.length > 0) return true;
  return false;
}

function loadLocalProjectedStore(resumeId: string): {
  library: ReturnType<typeof migrateLegacyStoresForResumeIds>;
  store: SectionSubVersionsStore | null;
} {
  const resumeIds = Array.from(
    new Set([
      ...readLocalResumeIndex().map((entry) => entry.id),
      resumeId,
    ])
  );
  const library = migrateLegacyStoresForResumeIds(resumeIds);
  const assembly = readResumeAssemblyConfig(resumeId);
  if (!assembly) {
    return { library, store: null };
  }
  return {
    library,
    store: projectStoreFromLibraryAndAssembly(library, assembly),
  };
}

export function useResumePersistence({
  id,
  title,
  initialContent,
  initialVersionStore = null,
  serverUpdatedAt = null,
}: UseResumePersistenceOptions): UseResumePersistenceResult {
  const [store, setStore] = useState<SectionSubVersionsStore | null>(null);
  const [resumeTitle, setResumeTitle] = useState(title);
  const [contentState, setContentState] = useState<SaveState>("local");
  const [settledStore, setSettledStore] = useState<SectionSubVersionsStore | null>(null);
  const [titleState, setTitleState] = useState<SaveState | null>(null);
  const cloudConfigured = isCloudSyncEnabled() && isSupabaseConfigured;
  const saveQueue = useRef(Promise.resolve());
  const titleQueue = useRef(Promise.resolve());
  const skipNextSave = useRef(true);
  const initialized = useRef(false);

  useEffect(() => setResumeTitle(title), [title]);

  const saveNow = useCallback((nextStore: SectionSubVersionsStore, content: ResumeContent) => {
    setContentState("saving");
    const queued = saveQueue.current.then(async () => {
      let savedLocally = false;
      try {
        persistLocalStoreToLibraryAndAssembly(id, nextStore);
        savedLocally = persistLocalDraft(id, content);
      } catch {
        // Cloud saving can still succeed if browser storage is unavailable.
      }
      let state: SaveState = savedLocally ? "error" : "unsaved";
      try {
        const result = await saveResumeWorkspaceAction(id, content, nextStore);
        if (result.ok) state = "saved";
        else if (!result.configured && savedLocally) state = "local";
      } catch {
        // Keep the status based on whether the local copy was written.
      }
      setSettledStore(nextStore);
      setContentState(state);
    });
    saveQueue.current = queued;
    return queued;
  }, [id]);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    let baseContent = initialContent ?? emptyResumeContent();
    if (!initialContent) {
      try {
        const raw = localStorage.getItem(resumeContentKey(id));
        if (raw) baseContent = normalizeResumeContent(JSON.parse(raw));
      } catch {
        /* ignore malformed cache */
      }
    }

    const { library, store: localStore } = loadLocalProjectedStore(id);
    const localUpdatedAt =
      readLocalResumeIndex().find((entry) => entry.id === id)?.updatedAt ?? null;

    if (
      initialVersionStore &&
      localStore &&
      isLocalNewer(localUpdatedAt, serverUpdatedAt)
    ) {
      setStore(localStore);
      void saveNow(localStore, composeFromSectionSubVersions(localStore));
      return;
    }
    if (initialVersionStore) {
      // Import path: blank assembly + substantive content → seed once into store.
      if (
        isEmptyProjectedStore(initialVersionStore) &&
        initialContent &&
        contentHasSubstance(initialContent)
      ) {
        const next = initSectionSubVersionsStore(initialContent);
        setStore(next);
        void saveNow(next, composeFromSectionSubVersions(next));
        return;
      }
      setStore(initialVersionStore);
      persistLocalStoreToLibraryAndAssembly(id, initialVersionStore);
      setSettledStore(initialVersionStore);
      setContentState(serverUpdatedAt ? "saved" : "local");
      return;
    }
    // Imports saved as flat content may already have a blank assembly from an
    // earlier visit. Recover only if there are no attached versions to preserve.
    if ((!localStore || isEmptyProjectedStore(localStore)) && contentHasSubstance(baseContent)) {
      const next = initSectionSubVersionsStore(baseContent);
      persistLocalStoreToLibraryAndAssembly(id, next);
      setStore(next);
      if (initialContent) void saveNow(next, baseContent);
      else setSettledStore(next);
      return;
    }

    if (localStore) {
      setStore(localStore);
      if (serverUpdatedAt !== null || initialContent) void saveNow(localStore, composeFromSectionSubVersions(localStore));
      else setSettledStore(localStore);
      return;
    }

    // New blank resumes start without any shared entries attached.
    const emptyAssembly = emptyResumeAssemblyConfig();
    saveResumeAssemblyConfig(id, emptyAssembly);
    const next = projectStoreFromLibraryAndAssembly(library, emptyAssembly);
    setStore(next);
    setSettledStore(next);
  }, [id, initialContent, initialVersionStore, serverUpdatedAt, saveNow]);

  const composedContent = useMemo(
    () => (store ? composeFromSectionSubVersions(store) : emptyResumeContent()),
    [store]
  );

  useEffect(() => {
    if (!store) return;
    if (skipNextSave.current) {
      skipNextSave.current = false;
      return;
    }
    const timeout = setTimeout(() => {
      void saveNow(store, composedContent);
    }, 800);
    return () => clearTimeout(timeout);
  }, [store, composedContent, saveNow]);

  const updateResumeTitle = useCallback(
    async (nextTitle: string) => {
      setResumeTitle(nextTitle);
      setTitleState("saving");
      let savedLocally = false;
      try {
        upsertLocalResume({ id, title: nextTitle });
        savedLocally = true;
      } catch {
        // Cloud saving can still succeed if browser storage is unavailable.
      }
      const queued = titleQueue.current.then(async () => {
        let state: SaveState = savedLocally ? "error" : "unsaved";
        try {
          const result = await updateResumeTitleAction(id, nextTitle);
          if (result.ok) state = "saved";
          else if (!result.configured && savedLocally) state = "local";
        } catch {
          // Keep the status based on whether the local copy was written.
        }
        if (titleQueue.current === queued) setTitleState(state);
      });
      titleQueue.current = queued;
      await queued;
    },
    [id]
  );

  const retrySave = useCallback(() => {
    if (store && contentState !== "saved") void saveNow(store, composedContent);
    if (titleState === "error" || titleState === "unsaved") void updateResumeTitle(resumeTitle);
  }, [store, contentState, saveNow, composedContent, titleState, updateResumeTitle, resumeTitle]);

  const currentContentState = settledStore === store ? contentState : "saving";
  const states = [currentContentState, titleState];
  const saveState: SaveState = states.includes("saving") ? "saving"
    : states.includes("unsaved") ? "unsaved"
    : states.includes("error") ? "error"
    : cloudConfigured && currentContentState === "saved" && titleState !== "local" ? "saved"
    : "local";

  return {
    store,
    setStore,
    resumeTitle,
    saveState,
    retrySave,
    updateResumeTitle,
  };
}
