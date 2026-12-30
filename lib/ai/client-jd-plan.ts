import type { ResumeContent } from "@/lib/resume/content";
import type { SectionSubVersionsStore } from "@/lib/resume/versions";
import type { JdAdaptationPlan } from "@/types/jd-tailoring";

export async function requestJdAdaptationPlan(params: {
  title: string;
  content: ResumeContent;
  versionStore: SectionSubVersionsStore;
  companyName: string;
  jobTitle: string;
  jobDescription: string;
}): Promise<JdAdaptationPlan> {
  const response = await fetch("/api/resume/jd-plan", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(params),
  });
  const body = await response.text();
  let data: JdAdaptationPlan & { error?: string } = {} as JdAdaptationPlan & { error?: string };
  try { data = JSON.parse(body) as typeof data; } catch { /* platform error pages are not JSON */ }
  if (!body) throw new Error("岗位适配服务暂时不可用，请稍后重试");
  if (!response.ok) {
    throw new Error(data.error ?? "岗位适配失败");
  }
  return data;
}
