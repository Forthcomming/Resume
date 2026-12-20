# 平台统一 DeepSeek Key Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 移除用户 BYOK，将所有 DeepSeek 调用统一为服务端平台 Key，并用 Supabase 持久化限流控制成本。

**Architecture:** 浏览器只发普通 JSON/FormData 请求；AI Route Handler 先校验 Supabase 会话，再通过 service role 调用数据库 RPC 原子扣减小时窗口额度，最后才用 `DEEPSEEK_API_KEY` 调 DeepSeek。BYOK UI、localStorage 工具和营销文案一并移除。

**Tech Stack:** Next.js 14 Route Handlers · TypeScript · Supabase Postgres/Auth · Vitest · DeepSeek Chat Completions

**Spec:** `docs/superpowers/specs/2026-12-20-platform-deepseek-key-design.md`

## Global Constraints

- 默认额度：每用户 **20 次 AI 请求 / 小时**，每 IP **60 次 AI 请求 / 小时**。
- 额度环境变量：`AI_RATE_LIMIT_USER_PER_HOUR`、`AI_RATE_LIMIT_IP_PER_HOUR`；非法或缺失时使用默认值。
- IP 只存 HMAC-SHA256 哈希，key 为 `AI_RATE_LIMIT_IP_SALT`；不得写入原始 IP，不得暴露 salt。
- 无会话返回 `401`；超限返回 `429`；AI/限流基础设施缺失或异常返回 `503`。
- 服务端必须忽略请求中的 `x-deepseek-api-key`，只使用 `process.env.DEEPSEEK_API_KEY`。
- 不改变现有 AI prompt、业务返回结构、简历数据结构或 PDF 行为。
- 不新增第三方依赖，不提交 `.env.local`。
- 工作区已有未提交改动：`app/globals.css`、`docs/superpowers/plans/2026-12-19-entry-full-copy-phrasings.md`、`tmp/`。除计划明确要求外不得修改或 stage 这些文件。

## File Structure

- `lib/ai/deepseek-client.ts`：服务端 Key 解析、DeepSeek HTTP 调用、超时和 JSON 清洗。
- `lib/ai/deepseek.ts`、`edit-section.ts`、`jd-check.ts`、`jd-plan.ts`：业务 prompt 与结果清洗；不再接收 `apiKey`。
- `lib/ai/rate-limit.ts`：服务端专用小时窗口、额度解析、IP 提取/哈希和 RPC 扣减。
- `lib/ai/server-access.ts`：会话校验 + 限流结果统一入口。
- `app/api/resume/{parse,edit,jd-check,jd-plan}/route.ts`：校验请求后接入 `requireAiAccess`。
- `supabase/migrations/20261220120000_ai_rate_limits.sql`：限流表、原子 RPC、权限。
- `supabase/schema.sql`：同步全新环境 schema。
- `components/landing/EnterSystemButton.tsx`：从 settings 目录迁入 landing，直接进入产品。
- `components/auth/EnsureAnonymousSession.tsx`：进入应用时清理 legacy BYOK localStorage。
- `app/settings/page.tsx`：兼容旧链接，重定向 `/dashboard`。
- `docs/ARCHITECTURE.md`、`AGENTS.md`：更新现役说明。

---

### Task 1: DeepSeek 调用层只使用服务端 Key

**Files:**
- Modify: `lib/ai/deepseek-client.ts`
- Modify: `lib/ai/deepseek-client.test.ts`
- Modify: `lib/ai/deepseek.ts`
- Modify: `lib/ai/edit-section.ts`
- Modify: `lib/ai/jd-check.ts`
- Modify: `lib/ai/jd-plan.ts`
- Modify: `app/api/resume/parse/route.ts`
- Modify: `app/api/resume/edit/route.ts`
- Modify: `app/api/resume/jd-check/route.ts`
- Modify: `app/api/resume/jd-plan/route.ts`

**Interfaces:**
- Consumes: 现有四个 AI Route Handler 的请求格式。
- Produces:
  - `resolveDeepseekApiKey(): string`
  - `requestDeepseekJson<T>(options: DeepseekJsonRequestOptions): Promise<T>`，其中 `DeepseekJsonRequestOptions` **没有** `apiKey` 字段。
  - `parseResumeText(text: string): Promise<ParseResult>`
  - `editSectionContent(params: EditSectionParams): Promise<EditSectionResult>`，其中 `EditSectionParams` 没有 `apiKey`。
  - `editSectionContentAdaptive(params: AdaptiveEditParams): Promise<AIEditResult>`，其中 `AdaptiveEditParams` 没有 `apiKey`。
  - `checkResumeAgainstJd(params)` 和 `generateJdAdaptationPlan(params)` 均没有 `apiKey`。

- [ ] **Step 1: Write the failing tests**

把 `lib/ai/deepseek-client.test.ts` 顶部 import 改为：

```ts
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AIError,
  requestDeepseekJson,
  type DeepseekJsonRequestOptions,
} from "@/lib/ai/deepseek-client";
```

在 `afterEach` 前加入：

```ts
const originalDeepseekApiKey = process.env.DEEPSEEK_API_KEY;

beforeEach(() => {
  process.env.DEEPSEEK_API_KEY = "server-key";
});
```

把 `afterEach` 改为：

```ts
afterEach(() => {
  if (originalDeepseekApiKey === undefined) {
    delete process.env.DEEPSEEK_API_KEY;
  } else {
    process.env.DEEPSEEK_API_KEY = originalDeepseekApiKey;
  }
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
```

把 `request()` 改为不再传 `apiKey`：

```ts
function request(timeoutMs?: number) {
  return requestDeepseekJson<{ ok: boolean }>({
    systemPrompt: "system",
    userPrompt: "user",
    temperature: 0.2,
    timeoutMs,
    errors,
  });
}
```

在 `describe("requestDeepseekJson")` 内最前面新增两个测试：

```ts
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run:

```bash
npm test -- lib/ai/deepseek-client.test.ts
```

Expected: FAIL。第一个测试当前会看到 `Bearer user-key`；第二个测试当前错误文案是 `请先在设置中配置 DeepSeek API Key`。

- [ ] **Step 3: Implement server-key-only resolution**

在 `lib/ai/deepseek-client.ts` 中：

1. 从 `DeepseekJsonRequestOptions` 删除：

```ts
  apiKey?: string | null;
```

2. 把 `resolveDeepseekApiKey` 替换为：

```ts
/** Platform AI uses only the trusted server-side key. */
export function resolveDeepseekApiKey(): string {
  const apiKey = process.env.DEEPSEEK_API_KEY?.trim();
  if (!apiKey) {
    throw new AIError("AI 服务未配置，请稍后重试", 503);
  }
  return apiKey;
}
```

3. 把 `requestDeepseekJson` 的 destructuring 改为：

```ts
export async function requestDeepseekJson<T>({
  systemPrompt,
  userPrompt,
  temperature = 0.2,
  timeoutMs = 60_000,
  errors,
}: DeepseekJsonRequestOptions): Promise<T> {
  const apiKey = resolveDeepseekApiKey();
```

- [ ] **Step 4: Remove apiKey from AI business modules**

`lib/ai/deepseek.ts`：

```ts
export async function parseResumeText(text: string): Promise<ParseResult> {
```

删除 `options` 参数，并把调用中的：

```ts
    apiKey: options?.apiKey,
```

删除。

`lib/ai/edit-section.ts`：

1. 从 `EditSectionParams` 删除 `apiKey?: string | null;`。
2. `editSectionContent` destructure 改为：

```ts
  const { target, content, instruction } = params;
```

3. 删除两处 `requestDeepseekJson` 调用里的 `apiKey: userApiKey,`。
4. `editSectionContentAdaptive` destructure 改为：

```ts
  const {
    target,
    content,
    instruction,
    answers,
    conservative = false,
  } = params;
```

`lib/ai/jd-check.ts`：从 params 类型删除 `apiKey?: string | null;`，并删除 `requestDeepseekJson` 里的 `apiKey: params.apiKey,`。

`lib/ai/jd-plan.ts`：从 `generateJdAdaptationPlan` params 类型删除 `apiKey?: string | null`，并删除调用里的 `apiKey: params.apiKey,`。

- [ ] **Step 5: Remove apiKey plumbing from routes**

`app/api/resume/parse/route.ts`：

- 删除 `import { DEEPSEEK_API_KEY_HEADER } from "@/lib/ai/user-api-key";`
- 删除 `const userApiKey = ...`
- 调用改为：

```ts
    const { title, content } = await parseResumeText(text);
```

`app/api/resume/edit/route.ts`：

- 删除 `DEEPSEEK_API_KEY_HEADER` import 和 `const userApiKey = ...`
- 删除两个调用对象里的 `apiKey: userApiKey,`

`app/api/resume/jd-check/route.ts`：同样删除 header import、`userApiKey` 和调用参数。

`app/api/resume/jd-plan/route.ts`：删除 header import，并删除调用对象里的：

```ts
      apiKey: request.headers.get(DEEPSEEK_API_KEY_HEADER),
```

- [ ] **Step 6: Run tests and typecheck**

Run:

```bash
npm test -- lib/ai/deepseek-client.test.ts
npm run lint
```

Expected: PASS。`lint` 中不得出现 `userApiKey` 未定义或 `apiKey` 类型错误。

- [ ] **Step 7: Commit**

```bash
git add lib/ai/deepseek-client.ts lib/ai/deepseek-client.test.ts lib/ai/deepseek.ts lib/ai/edit-section.ts lib/ai/jd-check.ts lib/ai/jd-plan.ts app/api/resume/parse/route.ts app/api/resume/edit/route.ts app/api/resume/jd-check/route.ts app/api/resume/jd-plan/route.ts
git commit -m "refactor: use platform DeepSeek key only"
```

---

### Task 2: Supabase 持久化限流基础

**Files:**
- Create: `supabase/migrations/20261220120000_ai_rate_limits.sql`
- Modify: `supabase/schema.sql`
- Create: `lib/ai/rate-limit.ts`
- Create: `lib/ai/rate-limit.test.ts`

**Interfaces:**
- Consumes: `getSupabaseAdminClient(): SupabaseClient | null` from `lib/supabase/admin.ts`。
- Produces:
  - `currentHourWindowStart(date?: Date): string`
  - `parsePositiveIntEnv(value: string | undefined, fallback: number): number`
  - `extractClientIp(headers: Headers): string`
  - `hashClientIp(ip: string, salt: string): string`
  - `consumeAiRateLimit(params: { userId: string; headers: Headers; now?: Date }): Promise<AiRateLimitResult>`
  - `AiRateLimitResult = { status: "allowed" } | { status: "limited" } | { status: "unavailable" }`

- [ ] **Step 1: Write the failing tests**

Create `lib/ai/rate-limit.test.ts` with:

```ts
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run:

```bash
npm test -- lib/ai/rate-limit.test.ts
```

Expected: FAIL，原因是 `lib/ai/rate-limit.ts` 不存在。

- [ ] **Step 3: Create the migration**

Create `supabase/migrations/20261220120000_ai_rate_limits.sql` with exactly:

```sql
-- Platform AI hourly rate-limit windows.
-- Private to service_role; anon/authenticated clients cannot read or mutate counters.

create table if not exists public.ai_rate_limit_windows (
  subject_type text not null check (subject_type in ('user', 'ip')),
  subject_key text not null,
  window_start timestamptz not null,
  request_count integer not null default 0 check (request_count >= 0),
  updated_at timestamptz not null default now(),
  primary key (subject_type, subject_key, window_start)
);

alter table public.ai_rate_limit_windows enable row level security;

revoke all on table public.ai_rate_limit_windows from anon, authenticated;
grant select, insert, update on table public.ai_rate_limit_windows to service_role;

create or replace function public.consume_ai_rate_limit(
  p_subject_type text,
  p_subject_key text,
  p_window_start timestamptz
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  if p_subject_type not in ('user', 'ip') then
    raise exception 'invalid subject_type: %', p_subject_type;
  end if;
  if coalesce(p_subject_key, '') = '' then
    raise exception 'subject_key is required';
  end if;
  if p_window_start is null then
    raise exception 'window_start is required';
  end if;

  insert into public.ai_rate_limit_windows (
    subject_type,
    subject_key,
    window_start,
    request_count,
    updated_at
  )
  values (
    p_subject_type,
    p_subject_key,
    p_window_start,
    1,
    now()
  )
  on conflict (subject_type, subject_key, window_start)
  do update set
    request_count = public.ai_rate_limit_windows.request_count + 1,
    updated_at = now()
  returning request_count into v_count;

  return v_count;
end;
$$;

revoke all on function public.consume_ai_rate_limit(text, text, timestamptz) from public;
revoke all on function public.consume_ai_rate_limit(text, text, timestamptz) from anon;
revoke all on function public.consume_ai_rate_limit(text, text, timestamptz) from authenticated;
grant execute on function public.consume_ai_rate_limit(text, text, timestamptz) to service_role;
```

- [ ] **Step 4: Update schema.sql**

Append the same SQL block from Step 3 to `supabase/schema.sql`, after the existing table/policy setup and before or after the demo fixtures. Keep the comment lines so future operators understand why the table is private.

- [ ] **Step 5: Implement the rate-limit module**

Create `lib/ai/rate-limit.ts` with:

```ts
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
```

注意：`consumeSubject` 每次调用重新取 admin client，是为了让测试 mock 和生产单例都不泄漏到模块顶层；不要在模块顶层缓存返回值。

- [ ] **Step 6: Run tests to verify they pass**

Run:

```bash
npm test -- lib/ai/rate-limit.test.ts
```

Expected: PASS。

- [ ] **Step 7: Commit**

```bash
git add supabase/migrations/20261220120000_ai_rate_limits.sql supabase/schema.sql lib/ai/rate-limit.ts lib/ai/rate-limit.test.ts
git commit -m "feat: add persistent AI rate limiting"
```

---

### Task 3: AI Route Handler 会话与限流门禁

**Files:**
- Create: `lib/ai/server-access.ts`
- Create: `lib/ai/server-access.test.ts`
- Modify: `app/api/resume/parse/route.ts`
- Modify: `app/api/resume/edit/route.ts`
- Modify: `app/api/resume/jd-check/route.ts`
- Modify: `app/api/resume/jd-plan/route.ts`

**Interfaces:**
- Consumes:
  - `getCurrentUserId(): Promise<string | null>` from `lib/auth/user.ts`
  - `consumeAiRateLimit(...)` from Task 2
- Produces:
  - `type AiAccessResult = { ok: true; userId: string } | { ok: false; status: 401 | 429 | 503; error: string }`
  - `requireAiAccess(request: Request): Promise<AiAccessResult>`

- [ ] **Step 1: Write the failing tests**

Create `lib/ai/server-access.test.ts` with:

```ts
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run:

```bash
npm test -- lib/ai/server-access.test.ts
```

Expected: FAIL，因为 `lib/ai/server-access.ts` 不存在。

- [ ] **Step 3: Implement the access gate**

Create `lib/ai/server-access.ts` with:

```ts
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
```

- [ ] **Step 4: Add the gate to parse route**

In `app/api/resume/parse/route.ts` add:

```ts
import { requireAiAccess } from "@/lib/ai/server-access";
```

Immediately after the `if (!file)` validation block and before `try {`, insert:

```ts
  const access = await requireAiAccess(request);
  if (!access.ok) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }
```

- [ ] **Step 5: Add the gate to edit route**

In `app/api/resume/edit/route.ts` add the same import. Immediately after the target/content/instruction validation block and before `try {`, insert the same access block:

```ts
  const access = await requireAiAccess(request);
  if (!access.ok) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }
```

- [ ] **Step 6: Add the gate to jd-check route**

In `app/api/resume/jd-check/route.ts` add the same import. Immediately after the content/jobDescription validation block and before `try {`, insert the same access block.

- [ ] **Step 7: Add the gate to jd-plan route**

In `app/api/resume/jd-plan/route.ts` add the same import. Immediately after the content/versionStore validation block and before `try {`, insert the same access block.

- [ ] **Step 8: Run tests and lint**

Run:

```bash
npm test -- lib/ai/server-access.test.ts lib/ai/rate-limit.test.ts
npm run lint
```

Expected: PASS，无 TypeScript/ESLint 错误。

- [ ] **Step 9: Commit**

```bash
git add lib/ai/server-access.ts lib/ai/server-access.test.ts app/api/resume/parse/route.ts app/api/resume/edit/route.ts app/api/resume/jd-check/route.ts app/api/resume/jd-plan/route.ts
git commit -m "feat: gate AI routes with session and rate limits"
```

---

### Task 4: 浏览器请求不再携带 DeepSeek Header

**Files:**
- Modify: `components/dashboard/NewResumeDialog.tsx`
- Modify: `lib/ai/client-edit.ts`
- Modify: `lib/ai/client-jd-check.ts`
- Modify: `lib/ai/client-jd-plan.ts`

**Interfaces:**
- Consumes: Task 1 后的服务端路由；不再需要 `deepseekAuthHeaders()`。
- Produces: 浏览器 fetch 只带 JSON `Content-Type`（FormData 请求不带手写 header）。

- [ ] **Step 1: Remove parse upload auth header**

In `components/dashboard/NewResumeDialog.tsx`:

删除：

```ts
import { deepseekAuthHeaders } from "@/lib/ai/user-api-key";
```

把 fetch 改为：

```ts
      const res = await fetch("/api/resume/parse", {
        method: "POST",
        body: formData,
      });
```

不要手动设置 `Content-Type`；浏览器会为 `FormData` 生成 multipart boundary。

- [ ] **Step 2: Remove edit client auth headers**

In `lib/ai/client-edit.ts` 删除 `deepseekAuthHeaders` import。两个 headers 对象都改为：

```ts
    headers: {
      "Content-Type": "application/json",
    },
```

- [ ] **Step 3: Remove JD client auth headers**

In `lib/ai/client-jd-check.ts` 和 `lib/ai/client-jd-plan.ts`：

删除第一行 `deepseekAuthHeaders` import。headers 对象都改为：

```ts
    headers: {
      "Content-Type": "application/json",
    },
```

- [ ] **Step 4: Verify no client header callers remain**

Run:

```bash
rg "deepseekAuthHeaders|DEEPSEEK_API_KEY_HEADER" components lib app
```

Expected: 只剩下 `lib/ai/user-api-key.ts` 自己（该文件会在 Task 5 删除）；不得再有调用方。

Run:

```bash
npm run lint
```

Expected: PASS。

- [ ] **Step 5: Commit**

```bash
git add components/dashboard/NewResumeDialog.tsx lib/ai/client-edit.ts lib/ai/client-jd-check.ts lib/ai/client-jd-plan.ts
git commit -m "refactor: stop sending DeepSeek keys from browser"
```

---

### Task 5: 移除 BYOK UI、入口门禁与遗留本机 Key

**Files:**
- Create: `components/landing/EnterSystemButton.tsx`
- Delete: `components/settings/EnterSystemButton.tsx`
- Delete: `components/settings/ApiKeySettingsForm.tsx`
- Delete: `components/settings/ApiKeySetupModal.tsx`
- Delete: `lib/ai/user-api-key.ts`
- Delete: `components/landing/ReturningUserRedirect.tsx`
- Modify: `components/landing/LandingPage.tsx`
- Modify: `components/landing/FinalCTASection.tsx`
- Modify: `components/landing/HeroSection.tsx`
- Modify: `components/landing/LandingNav.tsx`
- Modify: `components/layout/TopNav.tsx`
- Modify: `components/auth/EnsureAnonymousSession.tsx`
- Modify: `app/settings/page.tsx`

**Interfaces:**
- Consumes:
  - `bootstrapCloudSession(): Promise<boolean>` from `lib/auth/anonymous.ts`
  - `ensureAnonymousSession(): Promise<{ userId: string; created: boolean } | null>` from the same file
  - `setEnteredCookie(): void`
- Produces: `EnterSystemButton({ className, children })`，点击后直接初始化会话并进入 `/dashboard`，无 modal。

- [ ] **Step 1: Move and simplify EnterSystemButton**

Create `components/landing/EnterSystemButton.tsx` with:

```tsx
"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import {
  bootstrapCloudSession,
  ensureAnonymousSession,
} from "@/lib/auth/anonymous";
import { setEnteredCookie } from "@/lib/auth/entered-cookie";

interface EnterSystemButtonProps {
  className?: string;
  children: ReactNode;
}

/** Landing CTA: establish an anonymous session when available, then dashboard. */
export function EnterSystemButton({
  className,
  children,
}: EnterSystemButtonProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const enterDashboard = async () => {
    setBusy(true);
    // Establish the auth cookie before navigation when cloud auth is available;
    // local-only mode returns null immediately and should not block entry.
    await ensureAnonymousSession().catch(() => null);
    // Migration remains in the background; dashboard's EnsureAnonymousSession is
    // also idempotent if this is interrupted by navigation.
    void bootstrapCloudSession().catch(() => undefined);
    setEnteredCookie();
    router.push("/dashboard");
    router.refresh();
  };

  const handleClick = () => {
    if (busy) return;
    void enterDashboard();
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        disabled={busy}
        className={className}
      >
        {children}
      </button>
      {busy && mounted
        ? createPortal(
            <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
              <div className="absolute inset-0 bg-ink/40 backdrop-blur-sm" />
              <div
                role="status"
                aria-live="polite"
                className="glass-panel relative flex w-full max-w-sm flex-col items-center gap-3 rounded-[20px] px-6 py-8"
              >
                <Loader2
                  size={28}
                  strokeWidth={2}
                  className="animate-spin text-landing-ink"
                />
                <p className="text-[16px] font-semibold text-landing-ink">
                  正在进入…
                </p>
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}
```

Delete `components/settings/EnterSystemButton.tsx`。

- [ ] **Step 2: Update landing imports**

In these files replace `@/components/settings/EnterSystemButton` with `@/components/landing/EnterSystemButton`：

- `components/landing/FinalCTASection.tsx`
- `components/landing/HeroSection.tsx`
- `components/landing/LandingNav.tsx`

- [ ] **Step 3: Remove returning-user legacy bridge**

In `components/landing/LandingPage.tsx`：

删除：

```tsx
import { Suspense } from "react";
import { ReturningUserRedirect } from "./ReturningUserRedirect";
```

删除 JSX：

```tsx
      <Suspense fallback={null}>
        <ReturningUserRedirect />
      </Suspense>
```

Delete `components/landing/ReturningUserRedirect.tsx`。

- [ ] **Step 4: Delete BYOK UI and storage helper**

Delete these files:

```text
components/settings/ApiKeySettingsForm.tsx
components/settings/ApiKeySetupModal.tsx
lib/ai/user-api-key.ts
```

如果 `components/settings/` 删除文件后为空，也删除该空目录。

- [ ] **Step 5: Redirect legacy settings route**

Replace the full contents of `app/settings/page.tsx` with:

```tsx
import { redirect } from "next/navigation";

export default function SettingsPage() {
  redirect("/dashboard");
}
```

- [ ] **Step 6: Remove settings nav item**

In `components/layout/TopNav.tsx`：

1. 从 lucide import 中删除 `Settings`。
2. 从 `navItems` 删除：

```ts
  { label: "设置", href: "/settings", icon: Settings },
```

- [ ] **Step 7: Update marketing copy**

In `components/landing/HeroSection.tsx` replace:

```tsx
PDF——AI 改写用你自己的 DeepSeek Key。
```

with:

```tsx
PDF——AI 改写由平台直接提供。
```

In `components/landing/FinalCTASection.tsx` replace:

```tsx
可匿名开始;AI 功能需自备 DeepSeek API Key
```

with:

```tsx
可匿名开始；AI 功能由平台直接提供
```

- [ ] **Step 8: Clear legacy localStorage artifacts**

In `components/auth/EnsureAnonymousSession.tsx`，在 imports 后添加：

```ts
const LEGACY_DEEPSEEK_STORAGE_KEYS = [
  "resumekit:deepseek_api_key",
  "resumekit:deepseek_api_key_skipped",
] as const;

function clearLegacyDeepseekApiKeyArtifacts(): void {
  if (typeof window === "undefined" || typeof localStorage === "undefined") return;
  for (const key of LEGACY_DEEPSEEK_STORAGE_KEYS) {
    localStorage.removeItem(key);
  }
}
```

在 `useEffect` 中 `ran.current = true;` 后立即调用：

```ts
    clearLegacyDeepseekApiKeyArtifacts();
```

同时把组件注释中的 `/settings` 删除，改为：

```ts
 * Mount on app pages that need cloud persistence (/dashboard, editor).
```

- [ ] **Step 9: Verify references and build**

Run:

```bash
rg "user-api-key|deepseekAuthHeaders|DEEPSEEK_API_KEY_HEADER|hasCompletedApiKeyGate|ApiKeySetupModal|ApiKeySettingsForm" app components lib types
```

Expected: no matches.

Run:

```bash
rg "自备 DeepSeek|你自己的 DeepSeek Key" components
```

Expected: no matches.

Run:

```bash
npm run lint
npm run build
```

Expected: PASS。若 build 因本机缺少 DeepSeek/Supabase env 失败，先确认是否为预置环境缺失，不要为了通过 build 把 secret 写入仓库。

- [ ] **Step 10: Commit**

```bash
git add components/landing components/layout/TopNav.tsx components/auth/EnsureAnonymousSession.tsx app/settings/page.tsx lib/ai
git commit -m "feat: remove BYOK onboarding and settings UI"
```

注意：这里 `git add lib/ai` 是为了记录 `lib/ai/user-api-key.ts` 删除；执行前必须用 `git status --short` 确认没有 unrelated 文件被 stage。

---

### Task 6: 现役文档与最终验收

**Files:**
- Modify: `AGENTS.md`
- Modify: `docs/ARCHITECTURE.md`

**Interfaces:**
- Consumes: Tasks 1-5 的完成状态。
- Produces: 现役文档与代码一致，并列出新增环境变量和 migration 要求。

- [ ] **Step 1: Update AGENTS.md**

把：

```md
需要 `.env.local` 里的 Supabase 配置；DeepSeek 走用户 BYOK（设置页 / localStorage），服务端也可读 `DEEPSEEK_API_KEY`。
```

替换为：

```md
需要 `.env.local` 里的 Supabase 配置；DeepSeek 统一走服务端 `DEEPSEEK_API_KEY`。AI 路由要求 Supabase 会话并经过持久化小时限流；还需要 `SUPABASE_SERVICE_ROLE_KEY` 与 `AI_RATE_LIMIT_IP_SALT`。
```

把“当前状态”中涉及 BYOK 的语义更新为：平台统一 Key + 基础限流已收口。

- [ ] **Step 2: Update ARCHITECTURE.md**

把技术栈 AI 行替换为：

```md
| AI | DeepSeek Chat Completions；平台统一服务端 `DEEPSEEK_API_KEY`；AI 路由要求会话并做小时级持久化限流 |
```

目录说明中：

- `settings/page.tsx        # DeepSeek Key` 改为 `settings/page.tsx        # legacy redirect → /dashboard`
- `lib/ai/ ... BYOK` 改为 `lib/ai/                  # DeepSeek 统一 JSON 调用层、client 薄封装、服务端访问门禁与限流`

路由表中 `/settings | API Key` 改为 `/settings | 重定向到 /dashboard`。

在数据或部署相关段落补充：

```md
### AI 成本保护

AI Route Handler 要求 Supabase 会话（匿名会话即可）。`ai_rate_limit_windows` 表通过 service role 记录 user/IP 双维度小时窗口计数，默认每用户 20 次/小时、每 IP 60 次/小时。IP 只存 HMAC-SHA256 哈希。部署必须应用 `20261220120000_ai_rate_limits.sql`，并配置 `SUPABASE_SERVICE_ROLE_KEY`、`AI_RATE_LIMIT_IP_SALT` 和 `DEEPSEEK_API_KEY`；缺失时 AI fail closed 返回 503。
```

- [ ] **Step 3: Run full verification**

Run:

```bash
npm test
npm run lint
npm run build
```

Expected: all PASS。

再运行引用检查：

```bash
rg "user-api-key|deepseekAuthHeaders|DEEPSEEK_API_KEY_HEADER|hasCompletedApiKeyGate|ApiKeySetupModal|ApiKeySettingsForm" app components lib types
rg "apiKey\s*[:?]|apiKey:" lib/ai app/api/resume
```

Expected:

- 第一条 no matches。
- 第二条只允许出现测试里用于验证 legacy runtime 行为、且明确命名为 `legacyOptions` 的 `apiKey`；生产代码不得传递或读取用户 Key。

- [ ] **Step 4: Confirm working tree scope**

Run:

```bash
git status --short
git diff --stat
```

Expected: 只看到本任务相关文档变更，以及 Global Constraints 中列出的用户已有未提交文件。不得 stage 或修改 `app/globals.css`、`docs/superpowers/plans/2026-12-19-entry-full-copy-phrasings.md`、`tmp/`。

- [ ] **Step 5: Commit docs**

```bash
git add AGENTS.md docs/ARCHITECTURE.md
git commit -m "docs: document platform AI key and rate limits"
```

- [ ] **Step 6: Operational handoff**

在最终回复中明确告诉用户：

1. 必须先在 Supabase 执行 `supabase/migrations/20261220120000_ai_rate_limits.sql`。
2. 必须配置 `DEEPSEEK_API_KEY`、`SUPABASE_SERVICE_ROLE_KEY`、`AI_RATE_LIMIT_IP_SALT`。
3. 可用 `AI_RATE_LIMIT_USER_PER_HOUR` / `AI_RATE_LIMIT_IP_PER_HOUR` 调整额度。
4. 未完成 1-2 时，按设计 AI 会 fail closed 返回 `503`，不是代码 bug。

## Self-Review Notes

- Spec coverage：统一 Key、忽略旧 header、会话门禁、Supabase 限流、fail closed、BYOK UI 删除、legacy localStorage 清理、设置页重定向、文档更新和验收命令均有对应任务。
- 类型一致性：`DeepseekJsonRequestOptions` 无 `apiKey`；`AiRateLimitResult` 三个 status 与 `server-access.ts` 消费一致；`requireAiAccess` 的 union type 与 Route Handler 使用一致。
- 占位符检查：无 TBD/TODO；SQL、测试和关键实现均已给出完整内容。
