# 痛点解法故事区 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将落地页现有问题区升级为「真实痛点 → ResumeKit 解法」的三条对照故事卡。

**Architecture:** 只改落地页展示层。文案数据集中到 `constants.ts`，`ProblemSection.tsx` 负责渲染三行痛点/解法对照卡；不改路由、后端、产品逻辑或页面区块顺序。

**Tech Stack:** Next.js 14 App Router、React、TypeScript、Tailwind CSS、lucide-react。

## Global Constraints

- 严格使用 spec `docs/superpowers/specs/2026-12-21-pain-solution-stories-design.md` 中的文案，不擅自改成夸大承诺。
- 不使用虚构姓名、头像、学校、公司、职位、offer 结果、星级或“用户亲测”表述。
- 不承诺投递记录、面试版本快照、ATS 评分或 JD 检查。
- 不修改 `LandingPage.tsx` 的区块顺序。
- 不修改 `app/globals.css` 中当前未提交的无关变更。
- 不处理 `tmp/` 目录。
- 提交时使用：`git -c user.name=Forthcomming -c user.email=864587620@qq.com commit ...`

---

### Task 1: 添加痛点解法文案数据

**Files:**
- Modify: `components/landing/constants.ts`

**Interfaces:**
- Consumes: 无
- Produces: `PAIN_SOLUTIONS`，元素类型为 `{ pain: string; solutionTitle: string; solutionBody: string }`

- [ ] **Step 1: 在 `constants.ts` 中 `WORKFLOW_STEPS` 后插入以下常量**

```ts
export const PAIN_SOLUTIONS = [
  {
    pain: "每投一个岗位就改一次简历，效率好低。",
    solutionTitle: "不用一份投天下，也不用每家重写。",
    solutionBody: "把经历收在一处。投新岗位时，挑选相关经历、隐藏不相关的内容，微调后导出。",
  },
  {
    pain: "同一段实习，投产品写一版，投运营又得写一版。",
    solutionTitle: "事实不变，表达可以多备几种。",
    solutionBody: "产品向、运营向、数据向都跟着这段经历走。下次遇到类似岗位，直接切换，不再从零想。",
  },
  {
    pain: "刚在字节版补了最新进展，腾讯版还停在上周。",
    solutionTitle: "简历可以很多份，经历不用复制很多份。",
    solutionBody: "多份简历共用同一段经历。公司、时间和最新进展改一次，用到它的简历一起更新；某份要单独改，也能拆出来。",
  },
] as const;
```

- [ ] **Step 2: 验证常量位置与类型**

Run:

```powershell
npm run lint
```

Expected: PASS，无 ESLint warnings or errors。

---

### Task 2: 重写 ProblemSection 为对照故事卡

**Files:**
- Modify: `components/landing/ProblemSection.tsx`

**Interfaces:**
- Consumes: `PAIN_SOLUTIONS` from `components/landing/constants.ts`
- Produces: 继续导出 `ProblemSection()`，供 `LandingPage.tsx` 无需修改地使用

- [ ] **Step 1: 用以下实现替换 `ProblemSection.tsx` 全部内容**

```tsx
import { ArrowRight, CheckCircle2, Quote } from "lucide-react";
import { PAIN_SOLUTIONS } from "./constants";

export function ProblemSection() {
  return (
    <section className="px-6 py-16 md:py-24">
      <div className="mx-auto max-w-content">
        <p className="text-center text-[12px] font-semibold uppercase tracking-[0.2em] text-signal">
          真实场景
        </p>
        <h2 data-reveal className="mt-3 text-center text-[28px] font-bold tracking-tight text-landing-ink md:text-[36px]">
          这些改简历的瞬间，你可能也遇到过。
        </h2>
        <p data-reveal className="mt-3 text-center text-[14px] leading-relaxed text-landing-muted md:text-[15px]">
          从公开求职社区的常见讨论里，挑出三个最典型的问题。
        </p>

        <div className="mx-auto mt-12 max-w-5xl space-y-5">
          {PAIN_SOLUTIONS.map((item, i) => (
            <article
              key={item.pain}
              data-reveal
              style={{ transitionDelay: `${i * 110}ms` }}
              className="grid gap-3 md:grid-cols-[minmax(0,0.92fr)_3.5rem_minmax(0,1.08fr)] md:items-stretch"
            >
              <div className="rounded-[18px] border border-line bg-white/60 p-5 md:p-6">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-red-50 text-red-400">
                  <Quote size={15} strokeWidth={2.2} />
                </span>
                <p className="mt-4 text-[15px] font-medium leading-relaxed text-landing-ink md:text-[16px]">
                  “{item.pain}”
                </p>
              </div>

              <div className="flex items-center justify-center">
                <span className="flex h-9 w-9 rotate-90 items-center justify-center rounded-full bg-signal text-white shadow-[0_8px_22px_rgba(124,92,252,0.38)] md:rotate-0">
                  <ArrowRight size={16} strokeWidth={2.5} />
                </span>
              </div>

              <div className="rounded-[18px] border border-white/80 bg-white p-5 shadow-landing md:p-6">
                <span className="inline-flex items-center gap-1 rounded-full bg-signal/10 px-2.5 py-1 text-[11px] font-semibold text-signal">
                  <CheckCircle2 size={12} strokeWidth={2.4} />
                  ResumeKit 解法
                </span>
                <h3 className="mt-3 text-[16px] font-semibold leading-snug text-landing-ink md:text-[17px]">
                  {item.solutionTitle}
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-landing-muted md:text-[14px]">
                  {item.solutionBody}
                </p>
              </div>
            </article>
          ))}
        </div>

        <p data-reveal className="mx-auto mt-12 max-w-2xl text-center text-[15px] leading-relaxed text-landing-muted md:text-[17px]">
          问题不在你不够细心，而在文件装不下“一段经历的多种用法”。
        </p>
      </div>
    </section>
  );
}
```

- [ ] **Step 2: 验证旧问题卡文案已移除**

Run:

```powershell
Select-String -Path components/landing/ProblemSection.tsx -Pattern "上次写过|这次改好|文件分批过时" -ErrorAction SilentlyContinue
```

Expected: 无输出。

- [ ] **Step 3: 运行 lint**

Run:

```powershell
npm run lint
```

Expected: PASS，无 ESLint warnings or errors。

- [ ] **Step 4: 提交实现**

```bash
git add components/landing/constants.ts components/landing/ProblemSection.tsx
git -c user.name=Forthcomming -c user.email=864587620@qq.com commit -m "copy: turn landing problems into pain solution stories"
```

---

### Task 3: 桌面与移动视觉验证

**Files:**
- Modify: `components/landing/ProblemSection.tsx`（仅在发现视觉问题时做最小修复）
- Modify: `components/landing/constants.ts`（仅在发现文案长度问题时做最小修复）

**Interfaces:**
- Consumes: Task 2 的 `ProblemSection()` 和 `PAIN_SOLUTIONS`
- Produces: 视觉验证通过的同一组件接口

- [ ] **Step 1: 确认 dev server 正在运行**

如果 `http://localhost:3000` 未运行，执行：

```powershell
npm run dev
```

- [ ] **Step 2: 创建临时视觉检查脚本 `.tmp-pain-stories-check.js`**

```js
const puppeteer = require("puppeteer-core");

async function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless: true,
  });
  const page = await browser.newPage();

  async function capture(width, height, label) {
    await page.setViewport({ width, height, deviceScaleFactor: 1 });
    await page.goto("http://localhost:3000/", { waitUntil: "networkidle0", timeout: 60000 });
    await page.evaluate(() => {
      const heading = [...document.querySelectorAll("h2")].find((node) => node.textContent?.includes("这些改简历的瞬间"));
      heading?.scrollIntoView({ block: "center" });
    });
    await wait(1200);
    await page.screenshot({ path: `C:/Users/light/AppData/Local/Temp/pain-stories-${label}.png`, fullPage: false });
    const result = await page.evaluate(() => ({
      bodyOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      hasHeading: document.body.textContent.includes("这些改简历的瞬间"),
      hasAttribution: document.body.textContent.includes("公开求职社区"),
      solutionCount: (document.body.textContent.match(/ResumeKit 解法/g) || []).length,
    }));
    console.log(label.toUpperCase(), JSON.stringify(result, null, 2));
  }

  await capture(1440, 1000, "desktop");
  await capture(375, 812, "mobile");
  await browser.close();
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
```

- [ ] **Step 3: 运行视觉检查**

Run:

```powershell
node .\.tmp-pain-stories-check.js
```

Expected:

- `bodyOverflow: false`
- `hasHeading: true`
- `hasAttribution: true`
- `solutionCount` 至少为 `3`

- [ ] **Step 4: 人工检查截图**

打开：

- `C:/Users/light/AppData/Local/Temp/pain-stories-desktop.png`
- `C:/Users/light/AppData/Local/Temp/pain-stories-mobile.png`

检查：

- 三条痛点与解法对照清楚；
- 中间箭头桌面朝右、移动端朝下；
- 不会被误看成真实用户证言；
- 卡片不拥挤、不溢出；
- 与前后区块衔接自然。

- [ ] **Step 5: 若发现问题，做最小修复并重新检查**

允许修复范围：

- 卡片间距、字号、箭头尺寸；
- 移动端 padding；
- 过长文案的换行方式；
- 不改变 spec 含义的标点微调。

- [ ] **Step 6: 删除临时视觉检查脚本**

```powershell
Remove-Item .\.tmp-pain-stories-check.js
```

---

### Task 4: 最终验证与提交

**Files:**
- Modify: 无；只运行验证和提交

- [ ] **Step 1: 检查工作区状态**

```powershell
git status --short
```

Expected: 除既有的 `app/globals.css` 和 `tmp/` 外，只出现本任务相关文件。

- [ ] **Step 2: 运行 lint**

```powershell
npm run lint
```

Expected: PASS。

- [ ] **Step 3: 停止占用 3000 的 dev server 后运行 build**

先找到进程：

```powershell
$connections = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
$connections | Select-Object LocalAddress,LocalPort,OwningProcess
```

确认 `OwningProcess` 是本项目 `node.exe` / Next dev server 后停止：

```powershell
Stop-Process -Id <OwningProcess> -Force
```

再运行：

```powershell
npm run build
```

Expected: PASS，路由 `/` 正常生成。

- [ ] **Step 4: 如果视觉检查后有未提交修复，提交修复**

```bash
git add components/landing/constants.ts components/landing/ProblemSection.tsx
git -c user.name=Forthcomming -c user.email=864587620@qq.com commit -m "fix: polish pain solution story cards"
```

如果没有修复，不创建空提交。

- [ ] **Step 5: 重启 dev server**

```powershell
npm run dev
```

Expected: `http://localhost:3000` 可访问。

## Self-Review

- Spec coverage: 三条指定文案、对照卡结构、真实性边界、移动端布局、验证方式均有任务覆盖。
- Placeholder scan: 无 TBD/TODO；所有实现代码和验证命令已给出。
- Type consistency: `PAIN_SOLUTIONS` 字段 `pain`、`solutionTitle`、`solutionBody` 在常量与组件中一致；`ProblemSection` 导出名不变，`LandingPage.tsx` 无需修改。
