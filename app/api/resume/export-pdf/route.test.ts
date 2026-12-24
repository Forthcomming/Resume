import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  existsSync: vi.fn(),
  chromiumExecutablePath: vi.fn(),
  launch: vi.fn(),
}));

vi.mock("node:fs", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:fs")>();
  return { ...actual, existsSync: mocks.existsSync };
});

vi.mock("@sparticuz/chromium", () => ({
  default: {
    args: ["--no-sandbox"],
    executablePath: mocks.chromiumExecutablePath,
  },
}));

vi.mock("puppeteer-core", async (importOriginal) => {
  const actual = await importOriginal<typeof import("puppeteer-core")>();
  return { ...actual, launch: mocks.launch };
});

import { POST } from "./route";

function exportRequest() {
  return new Request("http://localhost/api/resume/export-pdf", {
    method: "POST",
    headers: { origin: "http://localhost" },
    body: "<body><p>PDF</p></body>",
  });
}

describe("export-pdf chromium resolution", () => {
  const originalChromiumPath = process.env.RESUME_CHROMIUM_PATH;

  beforeEach(() => {
    delete process.env.RESUME_CHROMIUM_PATH;
    mocks.existsSync.mockReturnValue(false);
    mocks.chromiumExecutablePath.mockResolvedValue("/tmp/chromium");
    mocks.launch.mockRejectedValue(new Error("stop after launch options"));
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalChromiumPath === undefined) {
      delete process.env.RESUME_CHROMIUM_PATH;
    } else {
      process.env.RESUME_CHROMIUM_PATH = originalChromiumPath;
    }
  });

  it("falls back to the bundled serverless chromium when no local browser exists", async () => {
    const response = await POST(exportRequest());

    expect(response.status).toBe(500);
    expect(mocks.chromiumExecutablePath).toHaveBeenCalledTimes(1);
    expect(mocks.launch).toHaveBeenCalledWith(expect.objectContaining({
      executablePath: "/tmp/chromium",
      headless: "shell",
      timeout: 10_000,
      args: expect.arrayContaining(["--no-sandbox"]),
    }));
  });

  it("keeps RESUME_CHROMIUM_PATH ahead of the bundled fallback", async () => {
    process.env.RESUME_CHROMIUM_PATH = "/custom/chrome";

    const response = await POST(exportRequest());

    expect(response.status).toBe(500);
    expect(mocks.chromiumExecutablePath).not.toHaveBeenCalled();
    expect(mocks.launch).toHaveBeenCalledWith(expect.objectContaining({
      executablePath: "/custom/chrome",
      headless: true,
      timeout: 10_000,
    }));
  });
});
