import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { NextResponse } from "next/server";
import chromium from "@sparticuz/chromium";
import { defaultArgs, launch } from "puppeteer-core";

export const runtime = "nodejs";
export const maxDuration = 30;

const MAX_BYTES = 4 * 1024 * 1024;
const RENDER_ORIGIN = "http://resume-render.invalid";
let activeExports = 0;

function localChromiumPath() {
  if (process.env.RESUME_CHROMIUM_PATH) return process.env.RESUME_CHROMIUM_PATH;
  const candidates = process.platform === "win32"
    ? ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"]
    : process.platform === "darwin"
      ? ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"]
      : ["/usr/bin/chromium", "/usr/bin/google-chrome", "/usr/bin/chromium-browser"];
  return candidates.find(existsSync);
}

async function browserLaunchOptions() {
  const localPath = localChromiumPath();
  if (localPath) {
    return { executablePath: localPath, headless: true as const };
  }
  return {
    args: defaultArgs({ args: chromium.args, headless: "shell" }),
    executablePath: await chromium.executablePath(),
    headless: "shell" as const,
  };
}

async function readHtml(request: Request): Promise<string | null> {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) return Buffer.concat(chunks, size).toString("utf8");
    size += value.byteLength;
    if (size > MAX_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const isSameOrigin = origin && (
    origin === new URL(request.url).origin ||
    (request.headers.get("sec-fetch-site") === "same-origin" && URL.canParse(origin) && new URL(origin).host === request.headers.get("host"))
  );
  if (!isSameOrigin) {
    return NextResponse.json({ error: "请从简历编辑器发起下载" }, { status: 403 });
  }
  if (activeExports >= 2) {
    return NextResponse.json({ error: "PDF 服务繁忙，请稍后重试" }, { status: 503 });
  }

  activeExports += 1;
  let browser: Awaited<ReturnType<typeof launch>> | undefined;
  try {
    const html = await readHtml(request);
    if (!html) {
      return NextResponse.json({ error: "没有可导出的页面，或简历文件过大" }, { status: 400 });
    }
    console.log(`[export-pdf] html bytes: ${Buffer.byteLength(html)}`);

    browser = await launch({ ...(await browserLaunchOptions()), timeout: 10_000 });
    const page = await browser.newPage();
    await page.setJavaScriptEnabled(false);
    await page.setRequestInterception(true);
    page.on("request", async (resource) => {
      const url = new URL(resource.url());
      const font = /^\/_next\/static\/media\/([\w.-]+\.woff2?)$/.exec(url.pathname);
      try {
        if (resource.resourceType() === "image" && url.protocol === "data:") {
          await resource.continue();
        } else if (resource.resourceType() === "font" && url.origin === RENDER_ORIGIN && font) {
          const body = await readFile(join(process.cwd(), ".next", "static", "media", font[1]));
          await resource.respond({ contentType: font[1].endsWith("woff2") ? "font/woff2" : "font/woff", headers: { "access-control-allow-origin": "*" }, body });
        } else {
          await resource.abort();
        }
      } catch {
        if (!resource.isInterceptResolutionHandled()) await resource.abort().catch(() => undefined);
      }
    });
    const policy = `default-src 'none'; base-uri ${RENDER_ORIGIN}; style-src 'unsafe-inline'; font-src ${RENDER_ORIGIN}; img-src data:`;
    await page.setContent(
      `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}"><base href="${RENDER_ORIGIN}/"></head>${html}`,
      { waitUntil: "load", timeout: 8_000 }
    );
    const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true, timeout: 8_000 });
    return new Response(new Uint8Array(pdf), {
      headers: { "Content-Type": "application/pdf", "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("[export-pdf] render failed:", error);
    return NextResponse.json({ error: "生成 PDF 失败，请稍后重试" }, { status: 500 });
  } finally {
    await browser?.close().catch(() => undefined);
    activeExports -= 1;
  }
}
