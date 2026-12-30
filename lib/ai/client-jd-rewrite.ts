export async function requestJdRewrite(params: Record<string, unknown>): Promise<{ bullets?: string[]; text?: string }> {
  const response = await fetch("/api/resume/jd-rewrite", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  const data = (await response.json()) as { bullets?: string[]; text?: string; error?: string };
  if (!response.ok) throw new Error(data.error ?? "改写失败");
  return data;
}
