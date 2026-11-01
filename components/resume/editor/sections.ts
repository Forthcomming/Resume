import {
  User,
  AlignLeft,
  Briefcase,
  GraduationCap,
  FolderKanban,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { SectionType } from "@/types/resume";

export interface EditorSection {
  id: string;
  type: SectionType;
  title: string;
  icon: LucideIcon;
}
export const EDITOR_SECTIONS: EditorSection[] = [
  { id: "basic_info", type: "basic_info", title: "基本信息", icon: User },
  { id: "summary", type: "summary", title: "个人简介", icon: AlignLeft },
  { id: "work", type: "work_experience", title: "工作经历", icon: Briefcase },
  { id: "education", type: "education", title: "教育经历", icon: GraduationCap },
  { id: "project", type: "project", title: "项目经历", icon: FolderKanban },
  { id: "skills", type: "skills", title: "技能", icon: Wrench },
];

const SECTION_BY_ID = Object.fromEntries(
  EDITOR_SECTIONS.map((s) => [s.id, s])
) as Record<string, EditorSection>;

export function getEditorSectionsInOrder(
  order: string[]
): EditorSection[] {
  const seen = new Set<string>();
  const ordered: EditorSection[] = [];
  for (const id of order) {
    const section = SECTION_BY_ID[id];
    if (section && !seen.has(id)) {
      seen.add(id);
      ordered.push(section);
    }
  }
  for (const section of EDITOR_SECTIONS) {
    if (!seen.has(section.id)) ordered.push(section);
  }
  return ordered;
}

export const AI_QUICK_PROMPTS = [
  "改成：我做了什么 → 对什么 → 结果是什么；缺结果就先问我",
  "删掉负责/参与等套话，点名具体对象和动作",
  "只重组已有事实，把结果放到句首，不要编数据",
];
