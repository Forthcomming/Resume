import { createHmac } from "node:crypto";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

export const DEFAULT_USER_LIMIT_PER_HOUR = 20;
export const DEFAULT_IP_LIMIT_PER_HOUR = 60;

export type AiRateLimitResult =
  | { status: "allowed" }
  | { status: "limited" }
  | { status: "unavailable" };

export function currentHourWindowStart(date = new Date()): string {
  const window = new Date(date);
  window.setUTCMinutes(0, 0, 0);
  return window.toISOString();
}

export function parsePositiveIntEnv(
  value: string | undefined,
  fallback: number
): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export function extractClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (forwarded) return forwarded;
  return headers.get("x-real-ip")?.trim() || "unknown";
}

export function hashClientIp(ip: string, salt: string): string {
  return createHmac("sha256", salt).update(ip).digest("hex");
}

async function consumeSubject(params: {
  subjectType: "user" | "ip";
  subjectKey: string;
  windowStart: string;
}): Promise<number | null> {
  const admin = getSupabaseAdminClient();
  if (!admin) return null;

  const { data, error } = await admin.rpc("consume_ai_rate_limit", {
    p_subject_type: params.subjectType,
    p_subject_key: params.subjectKey,
    p_window_start: params.windowStart,
  });

  if (error) {
    console.error("[ai-rate-limit] consume rpc failed", error.message);
    return null;
  }
  return typeof data === "number" ? data : null;
}

export async function consumeAiRateLimit(params: {
  userId: string;
  headers: Headers;
  now?: Date;
}): Promise<AiRateLimitResult> {
  const admin = getSupabaseAdminClient();
  const salt = process.env.AI_RATE_LIMIT_IP_SALT?.trim();
  if (!admin || !salt) return { status: "unavailable" };

  const now = params.now ?? new Date();
  const windowStart = currentHourWindowStart(now);
  const userLimit = parsePositiveIntEnv(
    process.env.AI_RATE_LIMIT_USER_PER_HOUR,
    DEFAULT_USER_LIMIT_PER_HOUR
  );
  const ipLimit = parsePositiveIntEnv(
    process.env.AI_RATE_LIMIT_IP_PER_HOUR,
    DEFAULT_IP_LIMIT_PER_HOUR
  );
  const ipHash = hashClientIp(extractClientIp(params.headers), salt);

  try {
    const [userCount, ipCount] = await Promise.all([
      consumeSubject({
        subjectType: "user",
        subjectKey: params.userId,
        windowStart,
      }),
      consumeSubject({
        subjectType: "ip",
        subjectKey: ipHash,
        windowStart,
      }),
    ]);

    if (userCount === null || ipCount === null) {
      return { status: "unavailable" };
    }
    if (userCount > userLimit || ipCount > ipLimit) {
      return { status: "limited" };
    }
    return { status: "allowed" };
  } catch (error) {
    console.error("[ai-rate-limit] unexpected failure", error);
    return { status: "unavailable" };
  }
}
