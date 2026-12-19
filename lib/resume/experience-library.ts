import { emptyProjectEntry, emptyResumeContent, emptyWorkEntry } from "./content";
import {
  emptyResumeAssemblyConfig,
  emptySharedSectionLibrary,
  projectStoreFromLibraryAndAssembly,
  splitStoreToLibraryAndAssembly,
  type SharedSectionLibrary,
} from "./shared-library";
import { addEntryVersion, createSubVersion, initSectionSubVersionsStore, type EntrySectionId, type SectionSubVersionsStore } from "./versions";

interface ExperienceVersion {
  id: string;
  name: string;
  role: string;
  content: { summary?: string; bullets: string[] };
}

interface LibraryExperience {
  id: string;
  section: EntrySectionId;
  experienceId?: string;
  label: string;
  startDate: string;
  endDate: string;
  versions: ExperienceVersion[];
}

export function listExperiences(library: SharedSectionLibrary): LibraryExperience[] {
  const fullestOf = <T extends { content: { bullets: string[] } }>(versions: T[]) =>
    versions.reduce<T | undefined>((fullest, candidate) =>
      !fullest || candidate.content.bullets.length >= fullest.content.bullets.length ? candidate : fullest,
    undefined);
  return [
    ...Object.entries(library.entrySections.work.entries).map(([id, entry]) => {
      const fullest = fullestOf(entry.versions);
      return {
        id, section: "work" as const, label: fullest?.content.company ?? "",
        startDate: fullest?.content.startDate ?? "", endDate: fullest?.content.endDate ?? "",
        versions: entry.versions.map((version) => ({ ...version, role: version.content.title })),
      };
    }),
    ...Object.entries(library.entrySections.project.entries).map(([id, entry]) => {
      const fullest = fullestOf(entry.versions);
      return {
        id, section: "project" as const, label: fullest?.content.name ?? "",
        experienceId: library.projectExperienceIds?.[id],
        startDate: fullest?.content.startDate ?? "", endDate: fullest?.content.endDate ?? "",
        versions: entry.versions.map((version) => ({ ...version, role: version.content.role })),
      };
    }),
  ].filter((entry) => entry.label.trim() || entry.versions.some(({ role, content }) => role.trim() || content.summary?.trim() || content.bullets.some((bullet: string) => bullet.trim())));
}

export function defaultExperienceVersion(versions: ExperienceVersion[]) {
  // A version made for one application may contain only a subset. Keep the
  // fuller source visible when opening the library or adding to another resume.
  return versions.reduce<ExperienceVersion | undefined>((fullest, candidate) =>
    !fullest || candidate.content.bullets.length >= fullest.content.bullets.length ? candidate : fullest,
  undefined);
}

export function attachLibraryExperience(
  store: SectionSubVersionsStore,
  library: SharedSectionLibrary,
  section: EntrySectionId,
  id: string,
  versionId: string,
  selectedBullets: readonly number[]
): SectionSubVersionsStore {
  const current = store.entrySections[section];
  if (current.entries[id]?.enabled) return store;
  const version = library.entrySections[section].entries[id]?.versions.find((item) => item.id === versionId);
  if (!version) return store;

  const assembly = emptyResumeAssemblyConfig();
  assembly.entrySections[section].order = [id];
  assembly.entrySections[section].entries[id] = { enabled: true, activeVersionId: versionId };
  const entry = projectStoreFromLibraryAndAssembly(library, assembly).entrySections[section].entries[id];
  const attached = {
    ...store,
    entrySections: {
      ...store.entrySections,
      [section]: {
        order: current.entries[id] ? current.order : [...current.order, id],
        entries: { ...current.entries, [id]: entry },
      },
    },
  } as SectionSubVersionsStore;

  const bullets = version.content.bullets.filter((_: string, index: number) => selectedBullets.includes(index));
  if (bullets.length === version.content.bullets.length) return attached;
  return addEntryVersion(attached, section, id, "精选要点", { content: { ...version.content, bullets } });
}

export function createExperiencePatch(section: EntrySectionId, label: string, role: string, bullets: string[]) {
  const content = emptyResumeContent();
  if (section === "work") content.work.entries.push({ ...emptyWorkEntry(), company: label, title: role, bullets });
  else content.project.entries.push({ ...emptyProjectEntry(), name: label, role, bullets });
  const { library } = splitStoreToLibraryAndAssembly(initSectionSubVersionsStore(content));
  const patch = emptySharedSectionLibrary();
  patch.entrySections = library.entrySections;
  return patch;
}

export function linkProjectToExperience(projectId: string, experienceId: string): SharedSectionLibrary {
  return { ...emptySharedSectionLibrary(), projectExperienceIds: { [projectId]: experienceId } };
}

export function addExperienceNotes(library: SharedSectionLibrary, section: EntrySectionId, id: string, versionId: string, bullets: string[]) {
  const patch = emptySharedSectionLibrary();
  if (section === "work") {
    const entry = library.entrySections.work.entries[id];
    const version = entry?.versions.find((item) => item.id === versionId);
    if (!entry || !version) return null;
    patch.entrySections.work.entries[id] = {
      versions: [createSubVersion("补充要点", { ...version.content, bullets: [...version.content.bullets, ...bullets] })],
    };
  } else {
    const entry = library.entrySections.project.entries[id];
    const version = entry?.versions.find((item) => item.id === versionId);
    if (!entry || !version) return null;
    patch.entrySections.project.entries[id] = {
      versions: [createSubVersion("补充要点", { ...version.content, bullets: [...version.content.bullets, ...bullets] })],
    };
  }
  return patch;
}

/** Blank assembly that already shows the chosen library experiences. */
export function assemblyWithLibraryExperiences(
  library: SharedSectionLibrary,
  picks: readonly { section: EntrySectionId; id: string }[]
) {
  const assembly = emptyResumeAssemblyConfig();
  for (const experience of listExperiences(library)) {
    if (!picks.some((pick) => pick.section === experience.section && pick.id === experience.id)) continue;
    const version = defaultExperienceVersion(experience.versions);
    if (!version) continue;
    const target = assembly.entrySections[experience.section];
    target.order.push(experience.id);
    target.entries[experience.id] = { enabled: true, activeVersionId: version.id };
  }
  return assembly;
}
