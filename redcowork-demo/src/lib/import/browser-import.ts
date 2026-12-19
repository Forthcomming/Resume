import {
  emptyEducationEntry,
  emptyProjectEntry,
  emptyResumeContent,
  emptyWorkEntry,
  type ResumeContent,
} from "@/lib/resume/content";

export const MAX_IMPORT_SIZE = 10 * 1024 * 1024;

export interface ImportResult {
  title: string;
  content: ResumeContent;
  warnings: string[];
}

type SectionName = "summary" | "education" | "work" | "project" | "skills";

const HEADING_MAP: Array<[RegExp, SectionName]> = [
  [/^(个人总结|自我评价|个人优势|summary|profile)$/i, "summary"],
  [/^(教育经历|教育背景|education)$/i, "education"],
  [/^(工作经历|实习经历|工作经验|experience|work experience)$/i, "work"],
  [/^(项目经历|项目经验|projects?|project experience)$/i, "project"],
  [/^(技能|专业技能|技能证书|skills?)$/i, "skills"],
];

function detectKind(file: File): "pdf" | "docx" {
  const name = file.name.toLowerCase();
  if (file.type === "application/pdf" || name.endsWith(".pdf")) return "pdf";
  if (file.type.includes("wordprocessingml") || name.endsWith(".docx")) return "docx";
  throw new Error("仅支持 PDF 或 DOCX 文件");
}

export async function extractTextInBrowser(file: File): Promise<string> {
  if (!file.size) throw new Error("文件为空，请重新选择");
  if (file.size > MAX_IMPORT_SIZE) throw new Error("文件超过 10MB，请压缩后重试");
  const kind = detectKind(file);
  const arrayBuffer = await file.arrayBuffer();
  try {
    if (kind === "docx") {
      const mammoth = await import("mammoth/mammoth.browser");
      const result = await mammoth.extractRawText({ arrayBuffer });
      return result.value;
    }
    const { extractText, getDocumentProxy } = await import("unpdf");
    const pdf = await getDocumentProxy(new Uint8Array(arrayBuffer));
    const result = await extractText(pdf, { mergePages: true });
    return Array.isArray(result.text) ? result.text.join("\n") : result.text;
  } catch {
    throw new Error("无法读取文件内容，请确认文件未损坏且不是扫描图片");
  }
}

function normalizeLine(line: string): string {
  return line.replace(/^[•·●▪◦\-*]\s*/, "").replace(/\s+/g, " ").trim();
}

function splitSections(text: string): { header: string[]; sections: Record<SectionName, string[]> } {
  const sections: Record<SectionName, string[]> = { summary: [], education: [], work: [], project: [], skills: [] };
  const header: string[] = [];
  let active: SectionName | null = null;
  for (const raw of text.replace(/\u0000/g, "").split(/\r?\n/)) {
    const line = normalizeLine(raw);
    if (!line) continue;
    const heading = HEADING_MAP.find(([pattern]) => pattern.test(line.replace(/[：:]$/, "")));
    if (heading) {
      active = heading[1];
      continue;
    }
    (active ? sections[active] : header).push(line);
  }
  return { header, sections };
}

function dateRange(line: string): [string, string] {
  const matches = [...line.matchAll(/(20\d{2})(?:[./年-](\d{1,2}))?/g)];
  const format = (match: RegExpMatchArray | undefined) => match
    ? `${match[1]}-${String(match[2] ?? "01").padStart(2, "0")}`
    : "";
  const end = /至今|present/i.test(line) ? "present" : format(matches[1]);
  return [format(matches[0]), end];
}

export function parseResumeText(text: string, fileName = "导入的简历"): ImportResult {
  const cleaned = text.replace(/[ \t]+\n/g, "\n").trim();
  if (cleaned.length < 30) throw new Error("未提取到足够文本，文件可能是扫描图片型 PDF");
  const { header, sections } = splitSections(cleaned);
  const content = emptyResumeContent();
  const warnings: string[] = [];

  content.basic_info.name = header.find((line) => /^[\u4e00-\u9fa5·]{2,8}$/.test(line)) ?? header[0] ?? "";
  content.basic_info.email = cleaned.match(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/)?.[0] ?? "";
  content.basic_info.phone = cleaned.match(/(?:\+?86[- ]?)?1[3-9]\d{9}/)?.[0] ?? "";
  content.basic_info.desired_position = header.find((line) => /求职|意向|岗位|职位/.test(line))?.replace(/^.*?[：:]/, "") ?? "";

  content.summary.text = sections.summary.join(" ");
  if (!content.summary.text) {
    const fallback = header.filter((line) => !line.includes("@") && !/1[3-9]\d{9}/.test(line)).slice(1, 4).join(" ");
    content.summary.text = fallback;
    warnings.push("未识别到明确的个人总结标题，已保留页首候选文本。");
  }

  if (sections.education.length) {
    const entry = emptyEducationEntry();
    const first = sections.education[0];
    entry.school = first.split(/[|｜]/)[0]?.trim() ?? first;
    entry.degree = first.match(/博士|硕士|本科|专科|高中/)?.[0] ?? "";
    [entry.startDate, entry.endDate] = dateRange(sections.education.join(" "));
    entry.notes = sections.education.slice(1);
    content.education.entries = [entry];
  }
  if (sections.work.length) {
    const entry = emptyWorkEntry();
    entry.company = sections.work[0].split(/[|｜]/)[0]?.trim() ?? sections.work[0];
    entry.title = sections.work[0].split(/[|｜]/)[1]?.trim() ?? "";
    [entry.startDate, entry.endDate] = dateRange(sections.work.join(" "));
    entry.bullets = sections.work.slice(1).filter((line) => !/20\d{2}/.test(line));
    if (!entry.bullets.length) entry.bullets = sections.work.slice(1);
    content.work.entries = [entry];
  }
  if (sections.project.length) {
    const entry = emptyProjectEntry();
    entry.name = sections.project[0];
    [entry.startDate, entry.endDate] = dateRange(sections.project.join(" "));
    entry.bullets = sections.project.slice(1).filter((line) => !/20\d{2}/.test(line));
    if (!entry.bullets.length) entry.bullets = sections.project.slice(1);
    content.project.entries = [entry];
  }
  if (sections.skills.length) {
    const items = sections.skills.join("、").split(/[、,，;；|｜]/).map((item) => item.trim()).filter(Boolean);
    content.skills.categories = [{ label: "专业技能", items }];
  }

  const recognized = Object.values(sections).filter((lines) => lines.length > 0).length;
  if (recognized < 3) warnings.push("文档板块标题较少，部分内容可能需要手动归类。");
  warnings.push("离线解析不会提取文档中的头像，请在基本信息中手动上传。");
  const baseName = fileName.replace(/\.(pdf|docx)$/i, "").trim();
  const title = content.basic_info.name
    ? `${content.basic_info.name}${content.basic_info.desired_position ? ` · ${content.basic_info.desired_position}` : ""}`
    : baseName || "导入的简历";
  return { title, content, warnings };
}

export async function importResumeFile(file: File): Promise<ImportResult> {
  return parseResumeText(await extractTextInBrowser(file), file.name);
}
