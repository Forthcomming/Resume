import type { BasicInfoContent, EducationContent, ResumeContent } from "./content";
import { assemblyWithLibraryExperiences } from "./experience-library";
import {
  composeContentFromLibraryAndAssembly,
  type ResumeAssemblyConfig,
  type SharedSectionLibrary,
} from "./shared-library";
import { createSubVersion, type EntrySectionId, type SectionSubVersion } from "./versions";

type StableSectionId = "basic_info" | "education";

function hasBasicInfoContent(content: BasicInfoContent): boolean {
  return Object.values(content).some((value) => typeof value === "string" && value.trim().length > 0);
}

function hasEducationContent(content: EducationContent): boolean {
  return content.entries.some((entry) =>
    [entry.school, entry.schoolTag, entry.major, entry.degree, entry.studyType, entry.college, entry.city, entry.startDate, entry.endDate, entry.gpa]
      .some((value) => value.trim().length > 0) || entry.notes.some((note) => note.trim().length > 0)
  );
}

function newestNonEmpty<T>(versions: SectionSubVersion<T>[], hasContent: (content: T) => boolean) {
  return versions
    .map((version, index) => ({ version, index, time: Date.parse(version.createdAt) || 0 }))
    .filter(({ version }) => hasContent(version.content))
    .sort((left, right) => right.time - left.time || right.index - left.index)[0]?.version;
}

export function buildScratchResumeWorkspace(
  sourceLibrary: SharedSectionLibrary,
  picks: readonly { section: EntrySectionId; id: string }[]
): {
  library: SharedSectionLibrary;
  assembly: ResumeAssemblyConfig;
  content: ResumeContent;
  copiedSections: StableSectionId[];
} {
  const library = JSON.parse(JSON.stringify(sourceLibrary)) as SharedSectionLibrary;
  const assembly = assemblyWithLibraryExperiences(sourceLibrary, picks);
  const copiedSections: StableSectionId[] = [];

  const basic = newestNonEmpty(library.sections.basic_info.versions, hasBasicInfoContent);
  if (basic) {
    const copy = createSubVersion("默认", basic.content, "user");
    library.sections.basic_info.versions.push(copy);
    assembly.sections.basic_info.activeVersionId = copy.id;
    copiedSections.push("basic_info");
  }

  const education = newestNonEmpty(library.sections.education.versions, hasEducationContent);
  if (education) {
    const copy = createSubVersion("默认", education.content, "user");
    library.sections.education.versions.push(copy);
    assembly.sections.education.activeVersionId = copy.id;
    copiedSections.push("education");
  }

  return {
    library,
    assembly,
    content: composeContentFromLibraryAndAssembly(library, assembly),
    copiedSections,
  };
}
