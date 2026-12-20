import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  consumeAiRateLimit,
  currentHourWindowStart,
  extractClientIp,
  hashClientIp,
  parsePositiveIntEnv,
} from "@/lib/ai/rate-limit";

const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
  getSupabaseAdminClient: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  getSupabaseAdminClient: mocks.getSupabaseAdminClient,
}));

const originalEnv = {
  salt: process.env.AI_RATE_LIMIT_IP_SALT,
  user: process.env.AI_RATE_LIMIT_USER_PER_HOUR,
  ip: process.env.AI_RATE_LIMIT_IP_PER_HOUR,
};

function restoreEnv() {
  for (const [key, value] of [
    ["AI_RATE_LIMIT_IP_SALT", originalEnv.salt],
    ["AI_RATE_LIMIT_USER_PER_HOUR", originalEnv.user],
    ["AI_RATE_LIMIT_IP_PER_HOUR", originalEnv.ip],
  ] as const) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

beforeEach(() => {
  process.env.AI_RATE_LIMIT_IP_SALT = "test-salt";
  delete process.env.AI_RATE_LIMIT_USER_PER_HOUR;
  delete process.env.AI_RATE_LIMIT_IP_PER_HOUR;
  mocks.getSupabaseAdminClient.mockReturnValue({ rpc: mocks.rpc });
  mocks.rpc.mockReset();
});

afterEach(() => {
  restoreEnv();
  vi.clearAllMocks();
});

describe("rate limit pure helpers", () => {
  it("floors dates to the current UTC hour", () => {
    expect(currentHourWindowStart(new Date("2026-12-20T15:42:33.123Z"))).toBe(
      "2026-12-20T15:00:00.000Z"
    );
  });

  it("parses positive integer env values and falls back otherwise", () => {
    expect(parsePositiveIntEnv("7", 20)).toBe(7);
    expect(parsePositiveIntEnv("0", 20)).toBe(20);
    expect(parsePositiveIntEnv("-1", 20)).toBe(20);
    expect(parsePositiveIntEnv("1.5", 20)).toBe(20);
    expect(parsePositiveIntEnv(undefined, 20)).toBe(20);
  });

  it("extracts the first forwarded IP, then real IP, then unknown", () => {
    expect(
      extractClientIp(new Headers({ "x-forwarded-for": "203.0.113.9, 10.0.0.1" }))
    ).toBe("203.0.113.9");
    expect(extractClientIp(new Headers({ "x-real-ip": "198.51.100.2" }))).toBe(
      "198.51.100.2"
    );
    expect(extractClientIp(new Headers())).toBe("unknown");
  });

  it("hashes IPs without exposing the raw value", () => {
    const hash = hashClientIp("203.0.113.9", "test-salt");
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(hash).not.toContain("203.0.113.9");
    expect(hash).toBe(hashClientIp("203.0.113.9", "test-salt"));
    expect(hash).not.toBe(hashClientIp("203.0.113.10", "test-salt"));
  });
});

describe("consumeAiRateLimit", () => {
  it("allows requests below both limits", async () => {
    mocks.rpc.mockResolvedValue({ data: 1, error: null });

    await expect(
      consumeAiRateLimit({
        userId: "user-1",
        headers: new Headers({ "x-forwarded-for": "203.0.113.9" }),
        now: new Date("2026-12-20T15:42:00Z"),
      })
    ).resolves.toEqual({ status: "allowed" });

    expect(mocks.rpc).toHaveBeenCalledTimes(2);
    expect(mocks.rpc.mock.calls[0]?.[0]).toBe("consume_ai_rate_limit");
    expect(mocks.rpc.mock.calls[0]?.[1]).toMatchObject({
      p_subject_type: "user",
      p_subject_key: "user-1",
      p_window_start: "2026-12-20T15:00:00.000Z",
    });
    expect(mocks.rpc.mock.calls[1]?.[1]).toMatchObject({
      p_subject_type: "ip",
      p_window_start: "2026-12-20T15:00:00.000Z",
    });
  });

  it("rejects when the user hourly count is over the default limit", async () => {
    mocks.rpc
      .mockResolvedValueOnce({ data: 21, error: null })
      .mockResolvedValueOnce({ data: 1, error: null });

    await expect(
      consumeAiRateLimit({ userId: "user-1", headers: new Headers() })
    ).resolves.toEqual({ status: "limited" });
  });

  it("rejects when the ip hourly count is over the configured limit", async () => {
    process.env.AI_RATE_LIMIT_IP_PER_HOUR = "2";
    mocks.rpc
      .mockResolvedValueOnce({ data: 1, error: null })
      .mockResolvedValueOnce({ data: 3, error: null });

    await expect(
      consumeAiRateLimit({ userId: "user-1", headers: new Headers() })
    ).resolves.toEqual({ status: "limited" });
  });

  it("fails closed when service role is unavailable", async () => {
    mocks.getSupabaseAdminClient.mockReturnValue(null);

    await expect(
      consumeAiRateLimit({ userId: "user-1", headers: new Headers() })
    ).resolves.toEqual({ status: "unavailable" });
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("fails closed when the ip salt is missing", async () => {
    delete process.env.AI_RATE_LIMIT_IP_SALT;

    await expect(
      consumeAiRateLimit({ userId: "user-1", headers: new Headers() })
    ).resolves.toEqual({ status: "unavailable" });
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("fails closed when the rpc errors", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: new Error("missing rpc") });

    await expect(
      consumeAiRateLimit({ userId: "user-1", headers: new Headers() })
    ).resolves.toEqual({ status: "unavailable" });
  });
});
