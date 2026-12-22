/* deterministic pseudo-random so server/client markup matches */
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
          ["--r" as string]: `min(${dist}px, 54vw)`,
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
          ["--r" as string]: `min(${dist}px, 54vw)`,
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
      <span
        className="hero-flash"
        style={{ opacity: 0, top: centerY, width: "min(560px, 110vw)", height: "min(560px, 110vw)" }}
      />
      {streaks}
      {frags}
    </div>
  );
}
