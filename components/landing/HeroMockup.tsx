"use client";

import { useEffect, useRef, useState } from "react";
import { Link2, Check, FileDown, Plus } from "lucide-react";

/** Superpower-style device hero: a tablet on stage, auto-touring the four
 * core product motions — library, phrasing switch, per-job compose, PDF
 * export — with a synced pill navigator below. Runs on one master clock. */

const TICK = 500;
const SCENE_TICKS = 9; // 4.5s per scene
const SCENES = [
  { id: "library", label: "经历库" },
  { id: "phrasing", label: "写法切换" },
  { id: "compose", label: "岗位组合" },
  { id: "export", label: "导出 PDF" },
] as const;

const PHRASINGS = [
  { label: "默认", bullets: ["搭建创作者分层体系,内容供给提升 34%", "平台级活动 DAU 峰值提升 12%"] },
  { label: "产品向", bullets: ["设计创作者分层权益机制,内容供给提升 34%", "主导平台级活动产品方案,DAU 峰值提升 12%"] },
  { label: "运营向", bullets: ["落地创作者分层运营策略,内容供给提升 34%", "统筹平台级活动运营,DAU 峰值提升 12%"] },
] as const;

const CHIP_W = [34, 44, 44];
const CHIP_PAD = 2;
const thumbX = (i: number) => CHIP_PAD + CHIP_W.slice(0, i).reduce((a, b) => a + b, 0);

/* ---------------------------------- scenes ---------------------------------- */

function LibraryScene() {
  const rows = [
    { name: "字节跳动 · 产品运营", meta: "3 种写法", used: "用于 2 份简历", on: true },
    { name: "腾讯 · 内容生态实习", meta: "2 种写法", used: "用于 1 份简历", on: true },
    { name: "校园创客大赛 · 队长", meta: "1 种写法", used: "用于 2 份简历", on: false },
    { name: "小红书 · 社区运营", meta: "2 种写法", used: "", on: true },
  ];
  return (
    <div className="flex h-full flex-col gap-2.5 p-[4.5%]">
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-bold text-ink">经历库</p>
        <span className="flex items-center gap-1 rounded-lg bg-signal px-2.5 py-1 text-[10px] font-medium text-white">
          <Plus size={10} strokeWidth={3} /> 记录经历
        </span>
      </div>
      {rows.map((r, i) => (
        <div
          key={r.name}
          className="hero-line-swap flex items-center gap-3 rounded-xl bg-white px-3.5 py-3 shadow-[0_1px_3px_rgba(42,29,94,0.06)] ring-1 ring-line"
          style={{ animationDelay: `${i * 90}ms` }}
        >
          <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${r.on ? "bg-signal" : "bg-[#DDD6F3]"}`}>
            {r.on && <Check size={10} strokeWidth={3.5} className="text-white" />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11.5px] font-semibold text-ink">{r.name}</p>
            <p className="text-[9px] text-ink-muted">2024.06 – 2024.09</p>
          </div>
          <span className="rounded-full bg-signal-soft px-2 py-0.5 text-[9px] font-medium text-signal-ink">{r.meta}</span>
          {r.used && <span className="rounded-full bg-fog px-2 py-0.5 text-[9px] text-ink-muted">{r.used}</span>}
        </div>
      ))}
      <p className="mt-auto text-center text-[9.5px] text-ink-muted">经历只写一次,存在这里,与任何简历解耦</p>
    </div>
  );
}

function PhrasingScene({ sceneT }: { sceneT: number }) {
  const chipIdx = Math.min(2, Math.floor(sceneT / 3));
  const toastOn = sceneT % 3 !== 0;
  const phrasing = PHRASINGS[chipIdx];
  return (
    <div className="flex h-full gap-[3%] p-[4%]">
      {/* editor column */}
      <div className="flex w-[46%] flex-col">
        <div className="rounded-xl bg-white p-3 shadow-[0_12px_32px_rgba(42,29,94,0.10)] ring-1 ring-signal/60">
          <div className="flex items-center gap-1.5">
            <span className="flex h-5 w-5 items-center justify-center rounded-md bg-signal-soft text-[9px] text-signal">✦</span>
            <p className="text-[11px] font-semibold text-ink">实习经历</p>
          </div>
          <div className="mt-2 rounded-lg bg-[#FBFAFE] p-2.5 ring-1 ring-line">
            <div className="flex items-center justify-between">
              <p className="text-[10.5px] font-semibold text-ink">字节跳动 · 产品运营</p>
              <span className="relative h-3.5 w-[26px] rounded-full bg-signal">
                <span className="absolute right-0.5 top-0.5 h-2.5 w-2.5 rounded-full bg-white" />
              </span>
            </div>
            <div className="mt-2 flex items-center gap-1.5">
              <span className="text-[9px] font-medium text-ink-muted">写法</span>
              <span className="relative flex rounded-full bg-fog p-0.5">
                <span
                  className="absolute top-0.5 h-[calc(100%-4px)] rounded-full bg-white shadow-sm transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{ left: thumbX(chipIdx), width: CHIP_W[chipIdx] }}
                />
                {PHRASINGS.map((p, i) => (
                  <span
                    key={p.label}
                    className={`relative z-10 py-0.5 text-center text-[9px] transition-colors duration-500 ${
                      i === chipIdx ? "font-semibold text-signal" : "text-ink-muted"
                    }`}
                    style={{ width: CHIP_W[i] }}
                  >
                    {p.label}
                  </span>
                ))}
              </span>
            </div>
            <p className="mt-2 flex items-center gap-1 rounded-full bg-signal-soft px-1.5 py-0.5 text-[8.5px] text-signal-ink">
              <Link2 size={8} strokeWidth={2.5} />
              共用中 · 也用于「腾讯」
            </p>
            <div className="mt-2 space-y-1.5" key={chipIdx}>
              {phrasing.bullets.map((b, i) => (
                <div
                  key={i}
                  className="hero-line-swap rounded-md bg-white px-2 py-1.5 text-[9px] leading-snug text-ink ring-1 ring-line"
                  style={{ animationDelay: `${i * 90}ms` }}
                >
                  {b}
                </div>
              ))}
            </div>
          </div>
        </div>
        {/* toast inside editor column bottom */}
        <div
          className={`mx-auto mt-auto flex items-center gap-2 whitespace-nowrap rounded-full bg-landing-dark px-3.5 py-1.5 text-[10px] text-white shadow-[0_12px_32px_rgba(42,29,94,0.35)] transition-all duration-300 ${
            toastOn ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0"
          }`}
        >
          已切换到「{phrasing.label}」写法
          <span className="font-semibold text-[#B8AEF0]">撤销</span>
        </div>
      </div>
      {/* paper */}
      <div className="flex-1 rounded-[3px] bg-white p-[5%] shadow-[0_16px_48px_rgba(42,29,94,0.16)]">
        <p className="text-center text-[15px] font-bold tracking-wide text-gray-900">李明文</p>
        <p className="mt-1 text-center text-[7.5px] text-gray-500">138-0000-8888 · limingwen@xx.com</p>
        <div className="mt-3.5">
          <p className="border-b border-gray-800 pb-0.5 text-[9px] font-bold text-gray-900">实习经历</p>
          <div key={chipIdx}>
            {phrasing.bullets.map((b, i) => (
              <div key={i} className="hero-line-swap mt-2 flex items-start gap-1.5" style={{ animationDelay: `${120 + i * 90}ms` }}>
                <span className="mt-[3px] h-[3.5px] w-[3.5px] shrink-0 rounded-full bg-gray-400" />
                <p className="text-[7.5px] leading-relaxed text-gray-600">{b}</p>
              </div>
            ))}
            {[70, 55].map((w, i) => (
              <div key={i} className="mt-2 flex items-center gap-1.5">
                <span className="h-[3.5px] w-[3.5px] rounded-full bg-gray-400" />
                <div className="h-[3.5px] rounded-full bg-gray-200" style={{ width: `${w * 0.86}%` }} />
              </div>
            ))}
          </div>
        </div>
        {[
          { h: "项目经历", w: [100, 94, 60] },
          { h: "技能特长", w: [80] },
        ].map((sec) => (
          <div key={sec.h} className="mt-3.5">
            <p className="border-b border-gray-800 pb-0.5 text-[9px] font-bold text-gray-900">{sec.h}</p>
            {sec.w.map((w, i) => (
              <div key={i} className="mt-2 flex items-center gap-1.5">
                <span className="h-[3.5px] w-[3.5px] rounded-full bg-gray-400" />
                <div className="h-[3.5px] rounded-full bg-gray-200" style={{ width: `${w * 0.86}%` }} />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function ComposeScene({ sceneT }: { sceneT: number }) {
  const entries = [
    { name: "字节跳动 · 产品运营", bytedance: true, tencent: true },
    { name: "腾讯 · 内容生态实习", bytedance: false, tencent: true },
    { name: "校园创客大赛 · 队长", bytedance: true, tencent: false },
    { name: "小红书 · 社区运营", bytedance: true, tencent: false },
  ];
  const pulse = sceneT >= 4;
  return (
    <div className="flex h-full gap-[3.5%] p-[4%]">
      {/* picker */}
      <div className="flex w-[37%] flex-col gap-2">
        <p className="text-[11px] font-semibold text-ink">为「字节跳动」挑选经历</p>
        {entries.map((e, i) => (
          <div
            key={e.name}
            className="hero-line-swap flex items-center gap-2 rounded-lg bg-white px-2.5 py-2 ring-1 ring-line"
            style={{ animationDelay: `${i * 80}ms` }}
          >
            <span className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded ${e.bytedance ? "bg-signal" : "border border-[#C9C2E8] bg-white"}`}>
              {e.bytedance && <Check size={9} strokeWidth={4} className="text-white" />}
            </span>
            <p className={`truncate text-[9.5px] ${e.bytedance ? "font-medium text-ink" : "text-ink-muted"}`}>{e.name}</p>
          </div>
        ))}
        <p className="mt-auto text-[8.5px] leading-relaxed text-ink-muted">同一份经历库,不同岗位各取所需,互不污染</p>
      </div>
      {/* two papers */}
      <div className="flex flex-1 items-stretch gap-[5%] py-[2%]">
        {[
          { tag: "字节跳动 · 产品", rows: [100, 92, 96, 70, 88, 76, 60], hot: pulse },
          { tag: "腾讯 · 运营", rows: [96, 88, 100, 64, 82, 70], hot: false },
        ].map((paper, pi) => (
          <div key={paper.tag} className={`flex-1 rounded-[3px] bg-white p-[4%] shadow-[0_16px_48px_rgba(42,29,94,0.16)] ${pi === 1 ? "opacity-80" : ""}`}>
            <p className="rounded-full bg-fog px-2 py-0.5 text-center text-[8px] font-medium text-ink-muted">{paper.tag}</p>
            <p className="mt-2 text-center text-[11px] font-bold text-gray-900">李明文</p>
            <div className="mt-2.5 space-y-2">
              {paper.rows.map((w, i) => (
                <div key={i} className="flex items-center gap-1">
                  <span className="h-[3px] w-[3px] rounded-full bg-gray-400" />
                  <div
                    className={`h-[3.5px] rounded-full transition-colors duration-500 ${paper.hot && i === 3 ? "bg-signal/70" : "bg-gray-200"}`}
                    style={{ width: `${w * 0.86}%` }}
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ExportScene({ sceneT }: { sceneT: number }) {
  const done = sceneT >= 4;
  return (
    <div className="relative flex h-full items-center justify-center p-[4%]">
      <div
        className={`h-full rounded-[3px] bg-white p-[4.5%] shadow-[0_16px_48px_rgba(42,29,94,0.18)] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${done ? "scale-[0.97]" : "scale-100"}`}
        style={{ aspectRatio: "210/260" }}
      >
        <p className="text-center text-[14px] font-bold tracking-wide text-gray-900">李明文</p>
        <p className="mt-1 text-center text-[7px] text-gray-500">138-0000-8888 · limingwen@xx.com</p>
        {[
          { h: "个人优势", w: [92, 80] },
          { h: "实习经历", w: [100, 96, 88, 70] },
          { h: "项目经历", w: [100, 94, 60] },
          { h: "技能特长", w: [80] },
        ].map((sec) => (
          <div key={sec.h} className="mt-3">
            <p className="border-b border-gray-800 pb-0.5 text-[8.5px] font-bold text-gray-900">{sec.h}</p>
            {sec.w.map((w, i) => (
              <div key={i} className="mt-1.5 flex items-center gap-1">
                <span className="h-[3px] w-[3px] rounded-full bg-gray-400" />
                <div className="h-[3.5px] rounded-full bg-gray-200" style={{ width: `${w * 0.86}%` }} />
              </div>
            ))}
          </div>
        ))}
      </div>
      {/* download confirmation pill */}
      <div
        className={`absolute bottom-[7%] left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-landing-dark px-4 py-2 text-[11px] text-white shadow-[0_12px_32px_rgba(42,29,94,0.35)] transition-all duration-500 ${
          done ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"
        }`}
      >
        <FileDown size={12} strokeWidth={2.5} className="text-[#B8AEF0]" />
        李明文 · 字节跳动 · 产品经理.pdf
        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-signal">
          <Check size={9} strokeWidth={4} className="text-white" />
        </span>
      </div>
    </div>
  );
}

/* --------------------------- opening converge burst --------------------------- */

/** deterministic pseudo-random so server/client markup matches */
function seeded(i: number, salt: number) {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

const BURST_COLORS = ["#7C5CFC", "#7C5CFC", "#5638C9", "#5638C9", "#ffffff", "#9B85FA", "#B4A4FB"];

export function HeroBurst({ centerY = "50%" }: { centerY?: string }) {
  const streaks = Array.from({ length: 64 }, (_, i) => {
    const angle = (i / 64) * 360 + (seeded(i, 1) - 0.5) * 20;
    const dist = 330 + seeded(i, 2) * 400;
    const len = 70 + seeded(i, 3) * 130;
    const thick = 3 + seeded(i, 4) * 2.5;
    const dur = 0.55 + seeded(i, 5) * 0.3;
    const dl = seeded(i, 6) * 0.2;
    const op = 0.5 + seeded(i, 7) * 0.5;
    const color = BURST_COLORS[Math.floor(seeded(i, 8) * BURST_COLORS.length)];
    return (
      <span
        key={`s${i}`}
        className="hero-streak"
        style={{
          opacity: 0,
          top: centerY,
          width: len,
          height: thick,
          marginTop: -thick / 2,
          background: `linear-gradient(to right, ${color}, ${color}00)`,
          ["--a" as string]: `${angle}deg`,
          ["--r" as string]: `${dist}px`,
          ["--dur" as string]: `${dur}s`,
          ["--dl" as string]: `${dl}s`,
          ["--o" as string]: op,
        }}
      />
    );
  });

  const frags = Array.from({ length: 7 }, (_, i) => {
    const angle = (i / 7) * 360 + 20 + (seeded(i, 11) - 0.5) * 30;
    const dist = 380 + seeded(i, 12) * 260;
    const spin = (seeded(i, 13) - 0.5) * 200;
    const dur = 0.65 + seeded(i, 14) * 0.3;
    const dl = seeded(i, 15) * 0.15;
    return (
      <span
        key={`f${i}`}
        className="hero-frag"
        style={{
          opacity: 0,
          top: centerY,
          width: 34,
          height: 44,
          marginLeft: -17,
          marginTop: -22,
          ["--a" as string]: `${angle}deg`,
          ["--r" as string]: `${dist}px`,
          ["--sp" as string]: `${spin}deg`,
          ["--dur" as string]: `${dur}s`,
          ["--dl" as string]: `${dl}s`,
        }}
      >
        <span className="block h-full w-full rounded-[3px] bg-white p-[5px] shadow-[0_6px_18px_rgba(42,29,94,0.25)] ring-1 ring-[#DDD6F3]">
          <span className="mx-auto block h-[3px] w-3/5 rounded-full bg-[#7C5CFC]" />
          <span className="mt-[4px] block h-[2px] w-full rounded-full bg-[#E5E0F5]" />
          <span className="mt-[3px] block h-[2px] w-4/5 rounded-full bg-[#E5E0F5]" />
          <span className="mt-[3px] block h-[2px] w-full rounded-full bg-[#E5E0F5]" />
          <span className="mt-[3px] block h-[2px] w-3/5 rounded-full bg-[#E5E0F5]" />
        </span>
      </span>
    );
  });

  return (
    <div className="pointer-events-none absolute inset-0 z-20" aria-hidden="true">
      <span className="hero-flash" style={{ opacity: 0, top: centerY }} />
      {streaks}
      {frags}
    </div>
  );
}

/* ---------------------------------- shell ---------------------------------- */

export function HeroMockup() {
  const [t, setT] = useState(0);
  const reduced = useRef(false);

  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced.current) return;
    const iv = setInterval(() => setT((x) => x + 1), TICK);
    return () => clearInterval(iv);
  }, []);

  const sceneIdx = Math.floor(t / SCENE_TICKS) % SCENES.length;
  const sceneT = t % SCENE_TICKS;

  /* tilt-and-settle on every scene change — via WAAPI so the tablet DOM is
     never remounted (keyed remount caused the rotation jank) */
  const tiltRef = useRef<HTMLDivElement>(null);
  const prevScene = useRef(0);
  useEffect(() => {
    if (prevScene.current === sceneIdx) return;
    const prev = prevScene.current;
    prevScene.current = sceneIdx;
    const el = tiltRef.current;
    if (!el || reduced.current) return;
    /* direction follows navigation semantics: advancing turns one way,
       jumping back turns the other — never arbitrary alternation */
    const step = (sceneIdx - prev + SCENES.length) % SCENES.length;
    const dir = step <= SCENES.length / 2 ? 1 : -1;
    el.getAnimations().forEach((a) => a.cancel());
    /* sine-sampled sweep: a real pendulum apex — velocity never flatlines
       anywhere, unlike easing-function curves whose slow ends read as
       hesitation. linear easing since the sine shape is in the keyframes */
    const AMP = 13;
    const frames = [];
    for (let k = 0; k <= 10; k++) {
      const p = k / 10;
      const s = Math.sin(Math.PI * p);
      frames.push({ transform: `rotateY(${(dir * AMP * s).toFixed(2)}deg) rotateX(${(2 * s).toFixed(2)}deg)`, offset: p });
    }
    el.animate(frames, { duration: 900, easing: "linear", fill: "both" });
  }, [sceneIdx]);

  const jump = (i: number) => {
    const cycleLen = SCENE_TICKS * SCENES.length;
    const cycleStart = Math.floor(t / cycleLen) * cycleLen;
    let target = cycleStart + i * SCENE_TICKS;
    if (target <= t) target += cycleLen;
    setT(target);
  };

  return (
    <div className="relative mx-auto w-fit [perspective:1800px]">
      {/* entrance sweep: device rotates in from a tilted 3D pose, once */}
      <div className="hero-device-enter" style={{ transformStyle: "preserve-3d" }}>
      {/* constant gentle sway so the device never feels frozen */}
      <div className="hero-sway">
      {/* per-scene tilt-and-settle: animated via WAAPI, no remount */}
      <div ref={tiltRef} className="hero-tilt">
      {/* tablet: height driven by viewport so the first screen always fits */}
      <div className="relative mx-auto w-fit rounded-[36px] bg-[#171322] p-[10px] shadow-[0_40px_100px_rgba(42,29,94,0.28),inset_0_1px_1px_rgba(255,255,255,0.15)] sm:rounded-[44px] sm:p-[12px]">
        {/* camera dot */}
        <span className="absolute left-1/2 top-[3px] z-10 h-[5px] w-[5px] -translate-x-1/2 rounded-full bg-[#2E2845] ring-1 ring-[#0a0812]" />
        <div className="relative h-[min(48vh,520px)] overflow-hidden rounded-[26px] bg-[#F4F2FB] sm:rounded-[32px]" style={{ aspectRatio: "16/10" }}>
          {SCENES.map((s, i) => (
            <div
              key={s.id}
              className={`absolute inset-0 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                i === sceneIdx ? "scale-100 opacity-100" : "pointer-events-none scale-[0.985] opacity-0"
              }`}
              style={{ transitionDelay: "180ms" }}
            >
              {s.id === "library" && <LibraryScene />}
              {s.id === "phrasing" && <PhrasingScene sceneT={sceneT} />}
              {s.id === "compose" && <ComposeScene sceneT={sceneT} />}
              {s.id === "export" && <ExportScene sceneT={sceneT} />}
            </div>
          ))}
        </div>
      </div>
      </div>
      </div>
      </div>

      {/* pill navigator overlapping the tablet's bottom edge — enters after the device settles */}
      <div className="absolute -bottom-6 left-1/2 -translate-x-1/2">
      <div className="hero-fade-up flex items-center rounded-full bg-white p-1.5 shadow-[0_16px_48px_rgba(42,29,94,0.22)] ring-1 ring-line" style={{ animationDelay: "2.55s" }}>
        {SCENES.map((s, i) => (
          <button
            key={s.id}
            onClick={() => jump(i)}
            className={`relative w-[92px] rounded-full py-2 text-center text-[12.5px] transition-all duration-500 ${
              i === sceneIdx ? "bg-signal font-semibold text-white shadow-[0_4px_14px_rgba(124,92,252,0.45)]" : "text-ink-muted hover:text-ink"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>
      </div>
    </div>
  );
}
