export async function requestJdRewrite(params: Record<string, unknown>): Promise<{ bullets?: string[]; text?: string }> {
  const response = await fetch("/api/resume/jd-rewrite", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  // Platform-level failures (function timeout, edge errors) return HTML/text,
  // not JSON — surface a readable error instead of a raw parse exception.
  const body = await response.text();
  let data: { bullets?: string[]; text?: string; error?: string } = {};
  try { data = JSON.parse(body) as typeof data; } catch { /* fall through */ }
  if (!response.ok) throw new Error(data.error ?? "定制服务暂时不可用，请稍后重试");
  return data;
}
