"use client";

import { useEffect, useRef, useState } from "react";
import { HeroEditorMockup } from "./HeroEditorMockup";
import { HERO_SCENES } from "./heroDemoData";

/** Superpower-style device hero: a tablet on stage, auto-touring the core
 * job-application workflow — pick an experience, switch its phrasing, export —
 * with a synced pill navigator below. Runs on one master clock. */

const TICK = 500;
const SCENE_TICKS = 9; // 4.5s per scene

export function HeroMockup() {
  const [t, setT] = useState(0);
  const reduced = useRef(false);
  const inView = useRef(true);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = rootRef.current;
    if (!node) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        inView.current = entry.isIntersecting;
      },
      { threshold: 0.05 }
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced.current) return;
    let iv: ReturnType<typeof setInterval> | undefined;
    const start = window.setTimeout(() => {
      iv = setInterval(() => {
        if (!document.hidden && inView.current) setT((x) => x + 1);
      }, TICK);
    }, 2050);
    return () => {
      window.clearTimeout(start);
      if (iv) clearInterval(iv);
    };
  }, []);

  const sceneIdx = Math.floor(t / SCENE_TICKS) % HERO_SCENES.length;
  const sceneT = t % SCENE_TICKS;

  const jump = (i: number) => {
    const cycleLen = SCENE_TICKS * HERO_SCENES.length;
    const cycleStart = Math.floor(t / cycleLen) * cycleLen;
    let target = cycleStart + i * SCENE_TICKS;
    if (target <= t) target += cycleLen;
    setT(target);
  };

  return (
    <div ref={rootRef} className="relative mx-auto w-full max-w-[720px] [perspective:1800px]">
      {/* entrance sweep: device rotates in from a tilted 3D pose, once */}
      <div className="hero-device-enter" style={{ transformStyle: "preserve-3d", animationDelay: "0.45s", animationDuration: "1.25s" }}>
        {/* constant gentle sway so the device never feels frozen */}
        <div className="hero-sway">
          {/* tablet: width is capped on desktop but stays inside small screens */}
          <div className="relative mx-auto w-fit max-w-full rounded-[30px] bg-[#171322] p-[8px] shadow-[0_40px_100px_rgba(42,29,94,0.28),inset_0_1px_1px_rgba(255,255,255,0.15)] sm:rounded-[44px] sm:p-[12px]">
            {/* camera dot */}
            <span className="absolute left-1/2 top-[3px] z-10 h-[5px] w-[5px] -translate-x-1/2 rounded-full bg-[#2E2845] ring-1 ring-[#0a0812]" />
            <div className="relative aspect-[4/3] w-[min(calc(100vw_-_68px),668px,max(430px,calc(115vh_-_364px)))] overflow-hidden rounded-[22px] bg-[#F4F2FB] sm:aspect-[16/10] sm:rounded-[32px]">
              <HeroEditorMockup scene={HERO_SCENES[sceneIdx].id} sceneT={sceneT} />
            </div>
          </div>
        </div>
      </div>

      {/* pill navigator overlapping the tablet's bottom edge — enters after the device settles */}
      <div className="absolute -bottom-6 left-1/2 -translate-x-1/2">
        <div className="hero-fade-up flex items-center rounded-full bg-white p-1.5 shadow-[0_16px_48px_rgba(42,29,94,0.22)] ring-1 ring-line" style={{ animationDelay: "1.72s" }}>
          {HERO_SCENES.map((scene, i) => (
            <button
              key={scene.id}
              type="button"
              onClick={() => jump(i)}
              className={`relative w-[76px] rounded-full py-1.5 text-center text-[11px] transition-all duration-500 sm:w-[92px] sm:py-2 sm:text-[12.5px] ${
                i === sceneIdx ? "bg-signal font-semibold text-white shadow-[0_4px_14px_rgba(124,92,252,0.45)]" : "text-ink-muted hover:text-ink"
              }`}
            >
              {scene.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
