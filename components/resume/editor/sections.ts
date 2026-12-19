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
import type { ResumeContent } from "@/lib/resume/content";

export interface EditorSection {
  id: string;
  type: SectionType;
  title: string;
  icon: LucideIcon;
}
export const EDITOR_SECTIONS: EditorSection[] = [
  { id: "basic_info", type: "basic_info", title: "基本信息", icon: User },
  { id: "education", type: "education", title: "教育经历", icon: GraduationCap },
  { id: "work", type: "work_experience", title: "实习经历", icon: Briefcase },
  { id: "project", type: "project", title: "项目经历", icon: FolderKanban },
  { id: "skills", type: "skills", title: "技能特长", icon: Wrench },
  { id: "summary", type: "summary", title: "个人优势", icon: AlignLeft },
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

/** Short UI labels; longer `instruction` is what the model receives. */
export const AI_QUICK_PROMPTS = [
  {
    label: "突出动作与结果",
    instruction:
      "改成：我做了什么 → 对什么 → 结果是什么；缺结果或规模时先 needs_input 追问，不要编数字",
  },
  {
    label: "去掉套话",
    instruction:
      "删掉负责/参与/协助等无对象套话，点名具体对象和本人动作；信息不够就先追问",
  },
  {
    label: "结果前置",
    instruction:
      "只重组已有事实，把结果/影响放到句首，提高信息密度；不要编造数据或经历",
  },
] as const;

/** Sections whose content can have several phrasings (basic info / education keep one). */
export const PHRASING_SECTION_IDS = new Set(["summary", "skills", "work", "project"]);

/** One-line summary shown on a collapsed section row. */
export function collapsedSectionSummary(sectionId: string, content: ResumeContent): string {
  const join = (values: (string | undefined)[]) => values.map((value) => value?.trim()).filter(Boolean).join(" · ");
  switch (sectionId) {
    case "basic_info": {
      const info = content.basic_info;
      return join([info.name, info.phone, info.email]) || "未填写";
    }
    case "summary":
      return content.summary.text.replace(/\*\*/g, "").trim() || "未填写";
    case "education":
      return join(content.education.entries.map((entry) => entry.school)) || "未填写";
    case "skills":
      return join(content.skills.categories.map((category) => category.label || category.items[0])) || "未填写";
    default:
      return "";
  }
}
