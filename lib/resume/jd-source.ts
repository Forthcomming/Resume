import type { ResumeContent } from "./content";
import { listExperiences } from "./experience-library";
import { buildScratchResumeWorkspace, newestNonEmpty } from "./scratch-resume";
import { projectStoreFromLibraryAndAssembly, type ResumeAssemblyConfig, type SharedSectionLibrary } from "./shared-library";
import {
  composeFromSectionSubVersions, initSectionSubVersionsStore, sanitizeSectionSubVersionsStore,
  SECTION_IDS, type SectionSubVersionsStore,
} from "./versions";

export function isLocalNewer(local?: string | null, server?: string | null) {
  return !!local && (!server || Date.parse(local) > Date.parse(server));
}

export function isEmptyProjectedStore(store: SectionSubVersionsStore) {
  return SECTION_IDS.every(id => !store.sections[id].versions.length) &&
    Object.values(store.entrySections).every(section => !section.order.length);
}

// The API parses the store before fingerprinting it. Materialize missing buckets
// once, before analysis, so applying the plan sees exactly that same snapshot.
export function jdSnapshot(source: SectionSubVersionsStore) {
  const store = sanitizeSectionSubVersionsStore(source);
  return { store, content: composeFromSectionSubVersions(store) };
}

export function buildJdSource(source: SharedSectionLibrary) {
  const { library, assembly } = buildScratchResumeWorkspace(source, listExperiences(source));
  assembly.sections.summary.activeVersionId =
    newestNonEmpty(library.sections.summary.versions, c => !!c.text.trim())?.id ?? "";
  assembly.sections.skills.activeVersionId =
    newestNonEmpty(library.sections.skills.versions, c =>
      c.categories.some(group => group.label.trim() || group.items.some(item => item.trim()))
    )?.id ?? "";
  return jdSnapshot(projectStoreFromLibraryAndAssembly(library, assembly));
}

export function resolveJdSource(id: string, workspace: {
  content: ResumeContent | null;
  assembly: ResumeAssemblyConfig | null;
  library: SharedSectionLibrary;
}) {
  const { assembly, library, content } = workspace;
  const attached = assembly && (Object.values(assembly.sections).some(s => s.activeVersionId) ||
    Object.values(assembly.entrySections).some(s => s.order.length));
  const projected = attached ? projectStoreFromLibraryAndAssembly(library, assembly) : null;
  if (attached && projected && isEmptyProjectedStore(projected)) {
    throw new Error("无法读取简历素材，请刷新后重试");
  }
  if (!projected && !content) throw new Error("未找到简历内容");
  const store = projected ?? initSectionSubVersionsStore(content!);
  const snapshot = jdSnapshot(store);
  // The server reconstructs imports and empty buckets independently on apply.
  for (const key of SECTION_IDS) {
    if (projected?.sections[key].versions.length) continue;
    const bucket = snapshot.store.sections[key];
    bucket.activeVersionId = bucket.versions[0].id = `jd-${id}-${key}`;
    bucket.versions[0].createdAt = new Date(0).toISOString();
  }
  if (!projected) {
    for (const section of Object.values(snapshot.store.entrySections)) {
      for (const entry of Object.values(section.entries)) {
        entry.versions[0].createdAt = new Date(0).toISOString();
      }
    }
  }
  return snapshot;
}
