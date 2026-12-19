import type { ResumeAssemblyConfig } from "./shared-library";
import type { EntrySectionId, SectionId } from "./versions";

export interface ResumeUsageSource {
  id: string;
  title: string;
  assembly: ResumeAssemblyConfig;
}

export type PhrasingTarget =
  | { sectionId: EntrySectionId; entryId: string; versionId: string }
  | { sectionId: Exclude<SectionId, EntrySectionId>; versionId: string };

/** Other resumes whose assembly currently shows this phrasing. */
export function findResumesUsingPhrasing(
  sources: readonly ResumeUsageSource[],
  target: PhrasingTarget,
  excludeResumeId?: string
): { id: string; title: string }[] {
  if (!target.versionId) return [];
  return sources
    .filter((source) => {
      if (source.id === excludeResumeId) return false;
      if ("entryId" in target) {
        const entry = source.assembly.entrySections[target.sectionId]?.entries[target.entryId];
        return Boolean(entry?.enabled && entry.activeVersionId === target.versionId);
      }
      return source.assembly.sections[target.sectionId]?.activeVersionId === target.versionId;
    })
    .map(({ id, title }) => ({ id, title: title.trim() || "未命名简历" }));
}

/** Name for the phrasing copied out when unlinking, e.g. 「产品向（字节版）」. */
export function unlinkedPhrasingName(
  sourceName: string,
  resumeTitle: string,
  existingNames: readonly string[]
): string {
  const base = `${sourceName.trim() || "写法"}（${resumeTitle.trim() || "本简历"}版）`;
  const taken = new Set(existingNames);
  if (!taken.has(base)) return base;
  let index = 2;
  while (taken.has(`${base} ${index}`)) index += 1;
  return `${base} ${index}`;
}

