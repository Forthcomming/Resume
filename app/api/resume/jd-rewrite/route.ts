import { NextResponse } from "next/server";
import { AIError } from "@/lib/ai/deepseek-client";
import { rewriteEntryForJd, rewriteSummaryForJd } from "@/lib/ai/jd-rewrite";
import { requireAiAccess } from "@/lib/ai/server-access";

export const runtime = "nodejs";
export const maxDuration = 60;

function clean(value: unknown, max = 2000): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "请求格式错误" }, { status: 400 });
  }

  const jobTitle = clean(body.jobTitle, 120);
  const goal = clean(body.goal, 500);
  if (!jobTitle || !goal) {
    return NextResponse.json({ error: "改写请求缺少岗位或目标" }, { status: 400 });
  }

  const access = await requireAiAccess(request);
  if (!access.ok) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }

  const base = {
    jobTitle,
    companyName: clean(body.companyName, 120),
    jobDescription: clean(body.jobDescription, 4000),
    goal,
    requirementTitles: Array.isArray(body.requirementTitles)
      ? body.requirementTitles.map((item) => clean(item, 80)).filter(Boolean).slice(0, 6)
      : [],
  };

  try {
    if (body.kind === "summary") {
      const current = clean(body.current, 1200);
      if (!current) return NextResponse.json({ error: "缺少个人优势原文" }, { status: 400 });
      const text = await rewriteSummaryForJd({ ...base, current, evidence: clean(body.evidence, 1500) });
      return NextResponse.json({ text });
    }
    const bullets = Array.isArray(body.bullets)
      ? body.bullets.map((line) => clean(line, 300)).filter(Boolean).slice(0, 12)
      : [];
    if (!bullets.length) return NextResponse.json({ error: "缺少经历内容" }, { status: 400 });
    const rewritten = await rewriteEntryForJd({
      ...base,
      entryLabel: clean(body.entryLabel, 120),
      entryRole: clean(body.entryRole, 120),
      bullets,
    });
    return NextResponse.json({ bullets: rewritten });
  } catch (error) {
    if (error instanceof AIError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("[resume/jd-rewrite] unexpected error", error);
    return NextResponse.json({ error: "改写失败，请稍后重试" }, { status: 500 });
  }
}
