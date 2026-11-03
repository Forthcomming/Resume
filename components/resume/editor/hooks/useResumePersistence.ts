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

function persistLocalDraft(resumeId: string, content: ResumeContent): void {
  try {
    saveLocalResumeContent(resumeId, content);
    touchLocalResumeUpdated(resumeId);
  } catch {
    /* ignore quota errors */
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
  if (content.basic_info.name.trim()) return true;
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
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const skipNextSave = useRef(true);
  const initialized = useRef(false);

  useEffect(() => setResumeTitle(title), [title]);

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
      void saveResumeWorkspaceAction(
        id,
        composeFromSectionSubVersions(localStore),
        localStore
      );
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
        persistLocalStoreToLibraryAndAssembly(id, next);
        void saveResumeWorkspaceAction(
          id,
          composeFromSectionSubVersions(next),
          next
        );
        return;
      }
      setStore(initialVersionStore);
      persistLocalStoreToLibraryAndAssembly(id, initialVersionStore);
      return;
    }
    if (localStore) {
      setStore(localStore);
      if (serverUpdatedAt !== null || initialContent) {
        void saveResumeWorkspaceAction(
          id,
          composeFromSectionSubVersions(localStore),
          localStore
        );
      }
      return;
    }

    // No assembly and no legacy: blank projection (new resume).
    // Do not pull existing library entries into assembly.order.
    // Import without assembly still seeds from content.
    if (initialContent && contentHasSubstance(initialContent)) {
      const next = initSectionSubVersionsStore(baseContent);
      setStore(next);
      persistLocalStoreToLibraryAndAssembly(id, next);
      void saveResumeWorkspaceAction(
        id,
        composeFromSectionSubVersions(next),
        next
      );
      return;
    }

    const emptyAssembly = emptyResumeAssemblyConfig();
    saveResumeAssemblyConfig(id, emptyAssembly);
    setStore(projectStoreFromLibraryAndAssembly(library, emptyAssembly));
  }, [id, initialContent, initialVersionStore, serverUpdatedAt]);

  const composedContent = useMemo(
    () => (store ? composeFromSectionSubVersions(store) : emptyResumeContent()),
    [store]
  );

  const saveNow = useCallback(
    async (nextStore: SectionSubVersionsStore, content: ResumeContent) => {
      setSaveState("saving");
      persistLocalStoreToLibraryAndAssembly(id, nextStore);
      try {
        const result = await saveResumeWorkspaceAction(id, content, nextStore);
        if (!result.configured) {
          persistLocalDraft(id, content);
          setSaveState("saved");
          return;
        }
        if (!result.ok) {
          persistLocalDraft(id, content);
          setSaveState("error");
          return;
        }
        try {
          touchLocalResumeUpdated(id);
        } catch {
          /* ignore quota errors */
        }
        setSaveState("saved");
      } catch {
        persistLocalDraft(id, content);
        setSaveState("error");
      }
    },
    [id]
  );

  const retrySave = useCallback(() => {
    if (store) void saveNow(store, composedContent);
  }, [store, composedContent, saveNow]);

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
      try {
        upsertLocalResume({ id, title: nextTitle });
      } catch {
        /* ignore quota errors */
      }
      const result = await updateResumeTitleAction(id, nextTitle);
      if (!result.configured) {
        try {
          touchLocalResumeUpdated(id);
        } catch {
          /* ignore quota errors */
        }
      }
    },
    [id]
  );

  return {
    store,
    setStore,
    resumeTitle,
    saveState,
    retrySave,
    updateResumeTitle,
  };
}
