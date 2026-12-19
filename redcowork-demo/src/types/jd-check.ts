import type { EditTarget } from "@/types/ai-edit";

export type JdIssueSeverity = "high" | "medium" | "low";

export type JdCheckIssue = {
  id: string;
  severity: JdIssueSeverity;
  title: string;
  evidence: string;
  target: EditTarget;
  instruction: string;
};

export type JdCheckResult = {
  issues: JdCheckIssue[];
};
