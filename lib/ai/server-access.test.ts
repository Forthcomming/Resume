import { beforeEach, describe, expect, it, vi } from "vitest";
import { requireAiAccess } from "@/lib/ai/server-access";

const mocks = vi.hoisted(() => ({
  getCurrentUserId: vi.fn(),
  consumeAiRateLimit: vi.fn(),
}));

vi.mock("@/lib/auth/user", () => ({
  getCurrentUserId: mocks.getCurrentUserId,
}));

vi.mock("@/lib/ai/rate-limit", () => ({
  consumeAiRateLimit: mocks.consumeAiRateLimit,
}));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getCurrentUserId.mockResolvedValue("user-1");
  mocks.consumeAiRateLimit.mockResolvedValue({ status: "allowed" });
});

describe("requireAiAccess", () => {
  it("returns the user id when session and rate limit pass", async () => {
    await expect(requireAiAccess(new Request("http://localhost/api"))).resolves.toEqual({
      ok: true,
      userId: "user-1",
    });
    expect(mocks.consumeAiRateLimit).toHaveBeenCalledWith({
      userId: "user-1",
      headers: expect.any(Headers),
    });
  });

  it("returns 401 without a session", async () => {
    mocks.getCurrentUserId.mockResolvedValue(null);

    await expect(requireAiAccess(new Request("http://localhost/api"))).resolves.toEqual({
      ok: false,
      status: 401,
      error: "请先进入系统后再使用 AI 功能",
    });
    expect(mocks.consumeAiRateLimit).not.toHaveBeenCalled();
  });

  it("returns 429 when rate limited", async () => {
    mocks.consumeAiRateLimit.mockResolvedValue({ status: "limited" });

    await expect(requireAiAccess(new Request("http://localhost/api"))).resolves.toEqual({
      ok: false,
      status: 429,
      error: "AI 使用太频繁，请稍后再试",
    });
  });

  it("returns 503 when rate-limit infrastructure is unavailable", async () => {
    mocks.consumeAiRateLimit.mockResolvedValue({ status: "unavailable" });

    await expect(requireAiAccess(new Request("http://localhost/api"))).resolves.toEqual({
      ok: false,
      status: 503,
      error: "AI 服务暂不可用，请稍后重试",
    });
  });

  it("returns 503 when session lookup fails", async () => {
    mocks.getCurrentUserId.mockRejectedValue(new Error("auth down"));

    await expect(requireAiAccess(new Request("http://localhost/api"))).resolves.toEqual({
      ok: false,
      status: 503,
      error: "AI 服务暂不可用，请稍后重试",
    });
  });
});
