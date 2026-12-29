import type { BasicInfoContent, ResumeContent } from "./content";
import { assemblyWithLibraryExperiences } from "./experience-library";
import {
  composeContentFromLibraryAndAssembly,
  type ResumeAssemblyConfig,
  type SharedSectionLibrary,
} from "./shared-library";
import { createSubVersion, type EntrySectionId, type SectionSubVersion } from "./versions";

type StableSectionId = "basic_info";

function hasBasicInfoContent(content: BasicInfoContent): boolean {
  return Object.values(content).some((value) => typeof value === "string" && value.trim().length > 0);
}

export function newestNonEmpty<T>(versions: SectionSubVersion<T>[], hasContent: (content: T) => boolean) {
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

  return {
    library,
    assembly,
    content: composeContentFromLibraryAndAssembly(library, assembly),
    copiedSections,
  };
}
