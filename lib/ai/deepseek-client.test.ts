import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AIError,
  requestDeepseekJson,
  type DeepseekJsonRequestOptions,
} from "@/lib/ai/deepseek-client";

const errors = {
  timeout: "请求超时",
  connection: "连接失败",
  empty: "响应为空",
  invalidJson: "JSON 非法",
};

function response(content: string, status = 200): Response {
  return new Response(
    JSON.stringify({ choices: [{ message: { content } }] }),
    { status, headers: { "Content-Type": "application/json" } }
  );
}

function request(timeoutMs?: number) {
  return requestDeepseekJson<{ ok: boolean }>({
    systemPrompt: "system",
    userPrompt: "user",
    temperature: 0.2,
    timeoutMs,
    errors,
  });
}

const originalDeepseekApiKey = process.env.DEEPSEEK_API_KEY;

beforeEach(() => {
  process.env.DEEPSEEK_API_KEY = "server-key";
});

afterEach(() => {
  if (originalDeepseekApiKey === undefined) {
    delete process.env.DEEPSEEK_API_KEY;
  } else {
    process.env.DEEPSEEK_API_KEY = originalDeepseekApiKey;
  }
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("requestDeepseekJson", () => {
  it("uses the server key even when a legacy user key is present", async () => {
    const fetchMock = vi.fn().mockResolvedValue(response('{"ok":true}'));
    vi.stubGlobal("fetch", fetchMock);
    const legacyOptions: DeepseekJsonRequestOptions & { apiKey?: string } = {
      apiKey: "user-key",
      systemPrompt: "system",
      userPrompt: "user",
      temperature: 0.2,
      errors,
    };

    await expect(requestDeepseekJson<{ ok: boolean }>(legacyOptions)).resolves.toEqual({ ok: true });
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer server-key");
  });

  it("fails closed when the server key is missing", async () => {
    process.env.DEEPSEEK_API_KEY = "";
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(request()).rejects.toMatchObject(
      new AIError("AI 服务未配置，请稍后重试", 503)
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each(['{"ok":true}', '```json\n{"ok":true}\n```'])(
    "parses JSON response %s",
    async (content) => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response(content)));

      await expect(request()).resolves.toEqual({ ok: true });
    }
  );

  it("maps a non-2xx response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("denied", { status: 401 }))
    );

    await expect(request()).rejects.toMatchObject({
      name: "AIError",
      status: 502,
      message: "DeepSeek 返回错误（401）: denied",
    });
  });

  it("maps empty and invalid content", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(response(""))
      .mockResolvedValueOnce(response("not-json"));
    vi.stubGlobal("fetch", fetchMock);

    await expect(request()).rejects.toMatchObject(
      new AIError("响应为空", 502)
    );
    await expect(request()).rejects.toMatchObject(
      new AIError("JSON 非法", 502)
    );
  });

  it("maps an aborted request to the feature timeout", async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "fetch",
      vi.fn((_url, init?: RequestInit) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () =>
            reject(new DOMException("Aborted", "AbortError"))
          );
        })
      )
    );

    const pending = request(10);
    const rejection = expect(pending).rejects.toMatchObject(
      new AIError("请求超时", 504)
    );
    await vi.advanceTimersByTimeAsync(10);

    await rejection;
  });
});
