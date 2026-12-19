import { describe, expect, it } from "vitest";
import { parseResumeText } from "@/lib/import/browser-import";

const RESUME_TEXT = `
张小满
13800138000 zhang@example.com
求职意向：产品经理

个人总结
擅长用户研究与数据分析，能够推动跨团队协作。

教育经历
华东理工大学｜硕士 2024.09-2027.06
信息管理与信息系统

工作经历
星河科技｜产品实习生 2025.06-2025.12
负责用户访谈与需求分析
推动产品方案落地

项目经历
智能简历工具 2026.01-2026.09
完成产品设计与前端开发

专业技能
Figma、SQL、React
`;

describe("parseResumeText", () => {
  it("maps common Chinese resume headings into structured content", () => {
    const result = parseResumeText(RESUME_TEXT, "resume.pdf");
    expect(result.content.basic_info.name).toBe("张小满");
    expect(result.content.basic_info.email).toBe("zhang@example.com");
    expect(result.content.work.entries[0].company).toBe("星河科技");
    expect(result.content.project.entries[0].name).toContain("智能简历工具");
    expect(result.content.skills.categories[0].items).toContain("SQL");
  });

  it("rejects image-like documents without enough text", () => {
    expect(() => parseResumeText("只有几个字")).toThrow("未提取到足够文本");
  });
});
