import type { ResumeContent } from "@/lib/resume/content";
import type { JdCheckIssue, JdCheckResult } from "@/types/jd-check";

export const SAMPLE_AI_PRODUCT_MANAGER_JD = {
  jobTitle: "AI 产品经理",
  jobDescription:
    "负责大模型、Agent 与 RAG 相关产品的需求分析、方案设计和持续迭代；通过用户研究与数据分析识别业务问题，建立模型及产品评测体系；协同算法、工程、设计和业务团队推动产品落地，并对实际业务效果负责。",
} as const;

const KEYWORDS = [
  "用户研究", "需求分析", "数据分析", "项目管理", "产品设计", "原型", "SQL",
  "Python", "React", "TypeScript", "AI", "大模型", "增长", "商业化", "跨团队",
];

function issue(index: number, values: Omit<JdCheckIssue, "id">): JdCheckIssue {
  return { id: `offline-jd-${index}`, ...values };
}

function isSampleAiProductManagerFlow(
  content: ResumeContent,
  jobTitle: string,
  jobDescription: string
): boolean {
  const firstWork = content.work.entries[0];
  return (
    jobTitle.trim() === SAMPLE_AI_PRODUCT_MANAGER_JD.jobTitle &&
    jobDescription.trim() === SAMPLE_AI_PRODUCT_MANAGER_JD.jobDescription &&
    firstWork?.company === "小红书" &&
    firstWork.bullets.some((bullet) => bullet.includes("RAG 与评测体系优化")) &&
    firstWork.bullets.some((bullet) =>
      bullet.includes("低代码页面搭建 Agent 优化")
    )
  );
}

function sampleAiProductManagerIssues(): JdCheckIssue[] {
  return [
    issue(1, {
      severity: "high",
      title: "个人简介需要更直接回应 AI 产品岗位",
      evidence:
        "已有 Agent、RAG 和评测经验，但岗位定位、0→1 能力与量化成果还可以更集中地前置。",
      target: { scope: "field", sectionId: "summary", field: "text" },
      instruction:
        "围绕 AI 产品经理岗位重写个人简介，前置 Agent、RAG、评测与 0→1 产品能力，只使用原文已有事实和数字。",
    }),
    issue(2, {
      severity: "high",
      title: "RAG 与评测经历应前置方法和量化结果",
      evidence:
        "该经历直接覆盖 JD 的 RAG、数据分析和评测体系要求，但当前表达的关键成果出现较晚。",
      target: {
        scope: "bullet",
        sectionId: "work",
        entryIndex: 0,
        bulletIndex: 2,
      },
      instruction: "围绕 RAG、评测体系与量化结果精炼这条经历。",
    }),
    issue(3, {
      severity: "medium",
      title: "Agent 项目需要突出问题诊断到方案落地",
      evidence:
        "经历包含完整的 MVP 评测、澄清机制和效果验证，可更清晰对应 JD 的产品方案设计与迭代能力。",
      target: {
        scope: "bullet",
        sectionId: "work",
        entryIndex: 0,
        bulletIndex: 3,
      },
      instruction:
        "按问题诊断、方案设计、落地结果的顺序精炼 Agent 项目经历，只保留原文已有事实和数字。",
    }),
  ];
}

export async function requestLocalJdCheck(params: {
  content: ResumeContent;
  jobTitle: string;
  jobDescription: string;
}): Promise<JdCheckResult> {
  if (!params.jobDescription.trim()) throw new Error("请先粘贴岗位 JD");
  await new Promise((resolve) => window.setTimeout(resolve, 720));

  if (
    isSampleAiProductManagerFlow(
      params.content,
      params.jobTitle,
      params.jobDescription
    )
  ) {
    return { issues: sampleAiProductManagerIssues() };
  }

  const resumeText = JSON.stringify(params.content).toLowerCase();
  const mentioned = KEYWORDS.filter((keyword) => params.jobDescription.toLowerCase().includes(keyword.toLowerCase()));
  const missing = mentioned.filter((keyword) => !resumeText.includes(keyword.toLowerCase()));
  const issues: JdCheckIssue[] = [];

  if (missing.length > 0) {
    issues.push(issue(1, {
      severity: "high",
      title: `关键能力覆盖不足：${missing.slice(0, 3).join("、")}`,
      evidence: "JD 明确提及这些能力，但当前简历未形成直接关键词对应。",
      target: { scope: "section", sectionId: "skills" },
      instruction: `在不虚构经历的前提下，重新组织已有技能，优先呈现与 ${missing.slice(0, 3).join("、")} 相关的真实能力。`,
    }));
  }
  if (params.content.summary.text.trim().length < 45) {
    issues.push(issue(issues.length + 1, {
      severity: "high",
      title: "个人总结与目标岗位的关联不够具体",
      evidence: `目标岗位为“${params.jobTitle.trim() || "当前岗位"}”，总结尚未清晰串联核心能力与代表成果。`,
      target: { scope: "field", sectionId: "summary", field: "text" },
      instruction: `围绕目标岗位“${params.jobTitle.trim() || "该岗位"}”重写个人总结，突出已有的岗位相关能力与代表成果。`,
    }));
  }
  const workBullets = params.content.work.entries.flatMap((entry) => entry.bullets);
  if (workBullets.length < 2 || workBullets.some((bullet) => bullet.trim().length < 18)) {
    issues.push(issue(issues.length + 1, {
      severity: "medium",
      title: "工作经历缺少完整的行动与结果表达",
      evidence: "部分经历描述较短，难以判断你承担的动作、协作范围和最终结果。",
      target: { scope: "section", sectionId: "work" },
      instruction: "使用“行动、方法、结果”结构精炼工作经历，只强化已有事实，不新增数字。",
    }));
  }
  if (params.content.project.entries.length === 0) {
    issues.push(issue(issues.length + 1, {
      severity: "medium",
      title: "缺少可验证的项目案例",
      evidence: "JD 强调实际落地能力，但当前简历没有项目经历支撑。",
      target: { scope: "section", sectionId: "project" },
      instruction: "整理一项已有真实项目，说明目标、个人职责、关键行动与结果。",
    }));
  }
  if (issues.length === 0) {
    issues.push(issue(1, {
      severity: "low",
      title: "岗位匹配基础较完整，可进一步前置亮点",
      evidence: "JD 中的主要能力已在简历出现，但重点信息还可以更靠前。",
      target: { scope: "field", sectionId: "summary", field: "text" },
      instruction: "将最匹配目标岗位的两项能力和一项代表成果前置，压缩泛化描述。",
    }));
  }
  return { issues: issues.slice(0, 5) };
}

export const requestJdCheck = requestLocalJdCheck;
