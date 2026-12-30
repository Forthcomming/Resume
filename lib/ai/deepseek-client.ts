export class AIError extends Error {
  status: number;

  constructor(message: string, status = 502) {
    super(message);
    this.name = "AIError";
    this.status = status;
  }
}

export interface DeepseekJsonErrors {
  timeout: string;
  connection: string;
  empty: string;
  invalidJson: string;
}

export interface DeepseekJsonRequestOptions {
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
  timeoutMs?: number;
  model?: string;
  /** DeepSeek V4 thinking control: "disabled" turns the chain-of-thought off
   *  (fast, temperature-effective); otherwise thinking stays on at the given
   *  effort. Omitting both keeps the API default (enabled, high). */
  thinking?: "disabled";
  reasoningEffort?: "low" | "high" | "max";
  errors: DeepseekJsonErrors;
}

interface DeepseekChatResponse {
  choices?: { message?: { content?: string } }[];
}

/** Platform AI uses only the trusted server-side key. */
export function resolveDeepseekApiKey(): string {
  const apiKey = process.env.DEEPSEEK_API_KEY?.trim();
  if (!apiKey) {
    throw new AIError("AI 服务未配置，请稍后重试", 503);
  }
  return apiKey;
}

function stripCodeFence(value: string): string {
  const trimmed = value.trim();
  if (!trimmed.startsWith("```")) return trimmed;
  return trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```$/, "")
    .trim();
}

export async function requestDeepseekJson<T>({
  systemPrompt,
  userPrompt,
  temperature = 0.2,
  timeoutMs = 60_000,
  model: modelOverride,
  thinking,
  reasoningEffort,
  errors,
}: DeepseekJsonRequestOptions): Promise<T> {
  const apiKey = resolveDeepseekApiKey();
  const baseUrl = process.env.DEEPSEEK_API_URL || "https://api.deepseek.com";
  const model = modelOverride || process.env.DEEPSEEK_MODEL || "deepseek-chat";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature,
        response_format: { type: "json_object" },
        ...(thinking === "disabled"
          ? { thinking: { type: "disabled" } }
          : reasoningEffort
            ? { reasoning_effort: reasoningEffort }
            : {}),
      }),
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new AIError(errors.timeout, 504);
    }
    throw new AIError(errors.connection, 502);
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new AIError(
      `DeepSeek 返回错误（${response.status}）${
        detail ? `: ${detail.slice(0, 200)}` : ""
      }`,
      502
    );
  }

  const envelope = (await response.json()) as DeepseekChatResponse;
  const raw = envelope.choices?.[0]?.message?.content;
  if (!raw) throw new AIError(errors.empty, 502);

  try {
    return JSON.parse(stripCodeFence(raw)) as T;
  } catch {
    throw new AIError(errors.invalidJson, 502);
  }
}
