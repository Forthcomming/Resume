import { getCurrentUserId } from "@/lib/auth/user";
import { consumeAiRateLimit } from "@/lib/ai/rate-limit";

export type AiAccessResult =
  | { ok: true; userId: string }
  | { ok: false; status: 401 | 429 | 503; error: string };

function unavailable(): AiAccessResult {
  return {
    ok: false,
    status: 503,
    error: "AI 服务暂不可用，请稍后重试",
  };
}

export async function requireAiAccess(request: Request): Promise<AiAccessResult> {
  let userId: string | null;
  try {
    userId = await getCurrentUserId();
  } catch (error) {
    console.error("[ai-access] session lookup failed", error);
    return unavailable();
  }

  if (!userId) {
    return {
      ok: false,
      status: 401,
      error: "请先进入系统后再使用 AI 功能",
    };
  }

  const rateLimit = await consumeAiRateLimit({
    userId,
    headers: request.headers,
  });
  if (rateLimit.status === "limited") {
    return {
      ok: false,
      status: 429,
      error: "AI 使用太频繁，请稍后再试",
    };
  }
  if (rateLimit.status === "unavailable") {
    return unavailable();
  }

  return { ok: true, userId };
}
