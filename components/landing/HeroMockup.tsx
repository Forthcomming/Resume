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

  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced.current) return;
    const iv = setInterval(() => setT((x) => x + 1), TICK);
    return () => clearInterval(iv);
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
    <div className="relative mx-auto w-full max-w-[792px] [perspective:1800px]">
      {/* entrance sweep: device rotates in from a tilted 3D pose, once */}
      <div className="hero-device-enter" style={{ transformStyle: "preserve-3d" }}>
        {/* constant gentle sway so the device never feels frozen */}
        <div className="hero-sway">
          {/* tablet: width is capped on desktop but stays inside small screens */}
          <div className="relative mx-auto w-fit max-w-full rounded-[30px] bg-[#171322] p-[8px] shadow-[0_40px_100px_rgba(42,29,94,0.28),inset_0_1px_1px_rgba(255,255,255,0.15)] sm:rounded-[44px] sm:p-[12px]">
            {/* camera dot */}
            <span className="absolute left-1/2 top-[3px] z-10 h-[5px] w-[5px] -translate-x-1/2 rounded-full bg-[#2E2845] ring-1 ring-[#0a0812]" />
            <div className="relative aspect-[4/3] w-[min(calc(100vw_-_68px),768px)] overflow-hidden rounded-[22px] bg-[#F4F2FB] sm:aspect-[16/10] sm:rounded-[32px]">
              {HERO_SCENES.map((scene, i) => (
                <div
                  key={scene.id}
                  className={`absolute inset-0 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    i === sceneIdx ? "scale-100 opacity-100" : "pointer-events-none scale-[0.985] opacity-0"
                  }`}
                >
                  <HeroEditorMockup scene={scene.id} sceneT={i === sceneIdx ? sceneT : 0} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* pill navigator overlapping the tablet's bottom edge — enters after the device settles */}
      <div className="absolute -bottom-6 left-1/2 -translate-x-1/2">
        <div className="hero-fade-up flex items-center rounded-full bg-white p-1.5 shadow-[0_16px_48px_rgba(42,29,94,0.22)] ring-1 ring-line" style={{ animationDelay: "2.55s" }}>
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
