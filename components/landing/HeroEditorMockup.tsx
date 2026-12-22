import {
  Briefcase,
  Check,
  ChevronLeft,
  ChevronDown,
  ChevronRight,
  Download,
  FileText,
  GraduationCap,
  Info,
  Link2,
  Plus,
  Sparkles,
  User,
} from "lucide-react";
import clsx from "clsx";
import {
  HERO_DEMO_ENTRIES,
  HERO_PHRASING_BULLETS,
  HERO_PHRASINGS,
  HERO_SCENES,
  type HeroSceneId,
} from "./heroDemoData";

function TopBar({ scene, sceneT }: { scene: HeroSceneId; sceneT: number }) {
  const exportHot = scene === "export" && sceneT >= 4;
  return (
    <header className="flex h-8 shrink-0 items-center gap-1 border-b border-line bg-white/90 px-1.5 sm:h-11 sm:gap-2 sm:px-3">
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-ink-soft sm:h-7 sm:w-7">
        <ChevronLeft size={13} strokeWidth={2.2} />
      </span>
      <span className="hidden h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-signal to-[#9D8BFF] text-white sm:flex">
        <FileText size={11} strokeWidth={2.5} />
      </span>
      <span className="min-w-0 truncate text-[10px] font-medium tracking-tight text-ink sm:text-[13px]">
        字节跳动 · 产品经理
      </span>
      <span className="ml-1 hidden shrink-0 items-center gap-1 rounded-full bg-fog-soft/80 px-2 py-0.5 text-[9px] text-ink-muted md:flex">
        <Check size={9} strokeWidth={2.5} className="text-accent-green" />
        已保存在本机
      </span>
      <span
        className={clsx(
          "ml-auto flex shrink-0 items-center gap-1 rounded-md bg-signal px-1.5 py-1 text-[8.5px] font-medium text-white shadow-[0_4px_14px_rgba(124,92,252,0.35)] transition-all sm:rounded-lg sm:px-3 sm:py-1.5 sm:text-[11px]",
          exportHot && "scale-[1.04] ring-2 ring-white/80"
        )}
      >
        <Download size={10} strokeWidth={2.2} />
        下载 PDF
      </span>
    </header>
  );
}

function CollapsedRow({
  icon: Icon,
  label,
  meta,
  className,
}: {
  icon: typeof User;
  label: string;
  meta: string;
  className?: string;
}) {
  return (
    <div className={clsx("flex h-6 items-center gap-1.5 rounded-lg bg-white px-1.5 shadow-sm ring-1 ring-line/70 sm:h-10 sm:gap-2 sm:rounded-xl sm:px-2.5", className)}>
      <span className="flex h-4 w-4 items-center justify-center rounded-md bg-signal-soft text-signal sm:h-7 sm:w-7">
        <Icon size={9} strokeWidth={2.2} />
      </span>
      <span className="text-[8.5px] font-medium text-ink sm:text-[12px]">{label}</span>
      <span className="text-[7px] text-ink-muted sm:text-[10px]">{meta}</span>
      <ChevronRight size={9} className="ml-auto text-ink-muted" />
    </div>
  );
}

function MiniToggle({ enabled }: { enabled: boolean }) {
  return (
    <span className="flex shrink-0 items-center gap-1 text-[7px] text-ink-muted sm:text-[10px]">
      <span className={clsx("relative h-3 w-5 rounded-full transition-colors sm:h-4 sm:w-7", enabled ? "bg-signal" : "bg-fog-deep")}>
        <span
          className={clsx(
            "absolute top-0.5 h-2 w-2 rounded-full bg-white shadow-sm transition-all sm:h-3 sm:w-3",
            enabled ? "left-[10px] sm:left-[14px]" : "left-0.5"
          )}
        />
      </span>
      <span className="hidden sm:inline">{enabled ? "显示" : "隐藏"}</span>
    </span>
  );
}

function EntryRow({
  label,
  phrasing,
  shared,
  enabled = true,
  highlighted = false,
  dimmed = false,
}: {
  label: string;
  phrasing?: string;
  shared?: boolean;
  enabled?: boolean;
  highlighted?: boolean;
  dimmed?: boolean;
}) {
  return (
    <div
      className={clsx(
        "flex items-center gap-1 rounded-md border px-1 py-1 transition-all sm:rounded-lg sm:px-1.5 sm:py-1.5",
        highlighted ? "border-signal/60 bg-white shadow-sm ring-1 ring-signal/30" : "border-transparent bg-fog-soft",
        dimmed && "opacity-45"
      )}
    >
      <ChevronRight size={9} className="shrink-0 text-ink-muted" />
      <span className={clsx("min-w-0 flex-1 truncate text-[8px] font-medium sm:text-[11px]", enabled ? "text-ink" : "text-ink-muted")}>{label}</span>
      {phrasing ? (
        <span
          className={clsx(
            "flex shrink-0 items-center gap-0.5 rounded-full bg-white px-1 py-0.5 text-[7px] font-medium text-signal-ink ring-1 ring-line transition-all sm:px-1.5 sm:text-[9.5px]",
            highlighted && "animate-pulse ring-2 ring-signal/60"
          )}
        >
          <span className="max-w-[3.4rem] truncate sm:max-w-none">{phrasing}</span>
          <ChevronDown size={7} />
        </span>
      ) : null}
      {shared ? (
        <span className="hidden shrink-0 items-center gap-0.5 rounded-full bg-signal-soft px-1.5 py-0.5 text-[8px] text-signal-ink md:flex">
          <Link2 size={7} className="text-signal" />
          共用 · 同步 2 份
        </span>
      ) : null}
      <MiniToggle enabled={enabled} />
    </div>
  );
}

function PickerPanel({ sceneT }: { sceneT: number }) {
  const hot = sceneT >= 3;
  return (
    <div className="absolute inset-x-1 bottom-1 z-20 rounded-lg border border-line bg-white p-1.5 shadow-[0_14px_36px_rgba(42,29,94,0.18)] sm:inset-x-3 sm:bottom-3 sm:rounded-xl sm:p-2.5">
      <p className="mb-1 text-[7.5px] font-medium text-ink-muted sm:text-[10px]">从我的经历选择</p>
      <div
        className={clsx(
          "flex items-center gap-1.5 rounded-md border px-1.5 py-1 transition-all sm:rounded-lg sm:px-2.5 sm:py-2",
          hot ? "border-signal bg-signal-soft/60" : "border-line bg-white"
        )}
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[8.5px] font-medium text-ink sm:text-[11.5px]">{HERO_DEMO_ENTRIES.tencent.label}</span>
          <span className="block truncate text-[7px] text-ink-muted sm:text-[9.5px]">产品运营 · 3 条要点 · 3 种写法</span>
        </span>
        <Plus size={10} className={hot ? "text-signal" : "text-ink-muted"} />
      </div>
    </div>
  );
}

function PhrasingDropdown({ sceneT }: { sceneT: number }) {
  return (
    <div className="absolute left-[28%] top-[34%] z-30 w-20 overflow-hidden rounded-lg border border-ink-soft/10 bg-white py-0.5 shadow-[0_12px_32px_rgba(15,25,36,0.18)] sm:left-[48%] sm:w-28 sm:rounded-xl">
      {HERO_PHRASINGS.map((item, index) => {
        const active = index === 0;
        const hover = item === "运营向" && sceneT >= 2;
        return (
          <div
            key={item}
            className={clsx(
              "flex items-center gap-1 px-1.5 py-1 text-[7.5px] sm:px-2.5 sm:py-1.5 sm:text-[10px]",
              hover ? "bg-fog-soft" : "bg-white"
            )}
          >
            <span className="w-2.5 shrink-0">{active ? <Check size={8} className="text-signal" /> : null}</span>
            <span className={active ? "font-semibold text-ink" : "text-ink-soft"}>{item}</span>
          </div>
        );
      })}
      <div className="border-t border-fog-soft px-1.5 py-1 text-[7px] text-ink-muted sm:px-2.5 sm:text-[9px]">管理写法…</div>
    </div>
  );
}

function PreviewBullet({ text, muted = false }: { text: string; muted?: boolean }) {
  return (
    <div className="flex items-start gap-1">
      <span className="mt-[3px] h-[2px] w-[2px] shrink-0 rounded-full bg-gray-400 sm:h-[3px] sm:w-[3px]" />
      <p className={clsx("text-[5.5px] leading-snug sm:text-[8px]", muted ? "text-gray-400" : "text-gray-600")}>{text}</p>
    </div>
  );
}

function PreviewEntry({
  company,
  role,
  bullets,
  highlight = false,
}: {
  company: string;
  role: string;
  bullets: readonly string[];
  highlight?: boolean;
}) {
  return (
    <div className="mt-1 sm:mt-2">
      <div className="flex items-baseline justify-between gap-1">
        <p className="text-[6px] font-semibold text-gray-800 sm:text-[8.5px]">{company}</p>
        <p className="text-[4.5px] text-gray-400 sm:text-[6.5px]">{role}</p>
      </div>
      <div className={clsx("mt-0.5 space-y-0.5 sm:mt-1 sm:space-y-1", highlight && "rounded-sm bg-signal-soft/30 p-0.5")}>
        {bullets.map((bullet) => (
          <PreviewBullet key={bullet} text={bullet} />
        ))}
      </div>
    </div>
  );
}

function ResumePreview({ inserted, operationActive, campusHidden }: { inserted: boolean; operationActive: boolean; campusHidden: boolean }) {
  const bullets = operationActive ? HERO_PHRASING_BULLETS.operation : HERO_PHRASING_BULLETS.product;
  return (
    <div className="flex min-w-0 flex-1 items-start justify-center overflow-hidden bg-[#EFEBFA] p-1.5 [background-image:radial-gradient(rgba(124,92,252,0.12)_1px,transparent_1px)] [background-size:12px_12px] sm:p-4">
      <div className="h-full max-h-full rounded-[2px] bg-white px-2 py-2 shadow-[0_10px_32px_rgba(42,29,94,0.14)] sm:rounded-[3px] sm:px-5 sm:py-4" style={{ aspectRatio: "210/285" }}>
        <p className="text-center text-[8px] font-bold tracking-wide text-gray-900 sm:text-[13px]">李明文</p>
        <p className="mt-0.5 text-center text-[4px] text-gray-400 sm:text-[6px]">138-0000-8888 · limingwen@xx.com</p>
        <div className="mt-1.5 border-b border-gray-800 pb-0.5 sm:mt-3">
          <p className="text-[6px] font-bold text-gray-900 sm:text-[9px]">实习经历</p>
        </div>
        <PreviewEntry
          company={HERO_DEMO_ENTRIES.byteDance.label}
          role={HERO_DEMO_ENTRIES.byteDance.meta}
          bullets={["协助搭建创作者分层体系，创作者留存提升 18%", "参与平台级活动策划，活动页 UV 提升 26%"]}
        />
        {inserted ? (
          <div key={operationActive ? "operation" : "product"} className="hero-line-swap">
            <PreviewEntry
              company={HERO_DEMO_ENTRIES.tencent.label}
              role={HERO_DEMO_ENTRIES.tencent.meta}
              bullets={bullets}
              highlight
            />
          </div>
        ) : (
          <div className="mt-2 space-y-1 sm:mt-3 sm:space-y-1.5">
            {[88, 72].map((width) => (
              <div key={width} className="flex items-center gap-1">
                <span className="h-[2px] w-[2px] rounded-full bg-gray-300 sm:h-[3px] sm:w-[3px]" />
                <div className="h-[2.5px] rounded-full bg-gray-200 sm:h-[3.5px]" style={{ width: `${width * 0.72}%` }} />
              </div>
            ))}
          </div>
        )}
        <div className={clsx("overflow-hidden transition-all duration-500", campusHidden ? "max-h-0 opacity-0" : "max-h-14 opacity-100 sm:max-h-20")}>
          <PreviewEntry
            company={HERO_DEMO_ENTRIES.campus.label}
            role={HERO_DEMO_ENTRIES.campus.meta}
            bullets={["组织跨专业团队完成校园服务 prototype 并获奖"]}
          />
        </div>
        <div className="mt-2 border-b border-gray-300 pb-0.5 sm:mt-3">
          <p className="text-[5.5px] font-bold text-gray-700 sm:text-[8px]">项目经历</p>
        </div>
        <div className="mt-1 space-y-1 sm:mt-2 sm:space-y-1.5">
          {[92, 78].map((width) => (
            <div key={width} className="flex items-center gap-1">
              <span className="h-[2px] w-[2px] rounded-full bg-gray-300 sm:h-[3px] sm:w-[3px]" />
              <div className="h-[2.5px] rounded-full bg-gray-200 sm:h-[3.5px]" style={{ width: `${width * 0.72}%` }} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

type CursorPose = {
  x: number;
  y: number;
  click: boolean;
  visible: boolean;
};

function cursorPose(scene: HeroSceneId, sceneT: number): CursorPose {
  if (scene === "pick") {
    if (sceneT < 1) return { x: 62, y: 54, click: false, visible: false };
    if (sceneT === 1) return { x: 14, y: 78, click: false, visible: true };
    if (sceneT === 2) return { x: 14, y: 78, click: true, visible: true };
    if (sceneT === 3) return { x: 17, y: 88, click: false, visible: true };
    if (sceneT === 4) return { x: 17, y: 88, click: true, visible: true };
    return { x: 27, y: 68, click: false, visible: false };
  }

  if (scene === "phrasing") {
    if (sceneT === 0) return { x: 31, y: 65, click: false, visible: true };
    if (sceneT === 1) return { x: 31, y: 65, click: true, visible: true };
    if (sceneT === 2) return { x: 54, y: 43, click: false, visible: true };
    if (sceneT === 3) return { x: 54, y: 43, click: true, visible: true };
    return { x: 58, y: 52, click: false, visible: false };
  }

  if (sceneT === 0) return { x: 39, y: 72, click: false, visible: true };
  if (sceneT === 1) return { x: 39, y: 72, click: true, visible: true };
  if (sceneT < 4) return { x: 90.5, y: 6, click: false, visible: true };
  if (sceneT === 4) return { x: 90.5, y: 6, click: true, visible: true };
  return { x: 90.5, y: 11, click: false, visible: false };
}

function DemoCursor({ scene, sceneT }: { scene: HeroSceneId; sceneT: number }) {
  const pose = cursorPose(scene, sceneT);
  return (
    <div
      aria-hidden="true"
      className={clsx(
        "pointer-events-none absolute z-50 h-0 w-0 transition-[left,top,opacity] duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
        pose.visible ? "opacity-100" : "opacity-0"
      )}
      style={{ left: `${pose.x}%`, top: `${pose.y}%` }}
    >
      <span
        className={clsx(
          "absolute left-0 top-0 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-signal/60 bg-signal/25",
          pose.click ? "animate-ping" : "opacity-0"
        )}
      />
      <span
        className={clsx(
          "absolute left-0 top-0 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-signal shadow-[0_3px_12px_rgba(42,29,94,0.32)] transition-transform duration-150",
          pose.click && "scale-75"
        )}
      />
    </div>
  );
}

function EditorToast({ scene, visible }: { scene: HeroSceneId; visible: boolean }) {
  const sceneInfo = HERO_SCENES.find((item) => item.id === scene)!;
  return (
    <div
      className={clsx(
        "absolute bottom-1 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-landing-dark px-2 py-1 text-[7.5px] text-white shadow-[0_12px_32px_rgba(42,29,94,0.35)] transition-all duration-300 sm:bottom-2 sm:px-3 sm:py-1.5 sm:text-[10px]",
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0"
      )}
    >
      {scene === "export" ? (
        <span className="flex h-3 w-3 items-center justify-center rounded-full bg-signal sm:h-4 sm:w-4">
          <Check size={7} strokeWidth={4} />
        </span>
      ) : null}
      {sceneInfo.toast}
      {scene !== "export" ? <span className="font-semibold text-[#B8AEF0]">撤销</span> : null}
    </div>
  );
}

export function HeroEditorMockup({ scene, sceneT }: { scene: HeroSceneId; sceneT: number }) {
  const pickerOpen = scene === "pick" && sceneT >= 2 && sceneT < 5;
  const inserted = scene !== "pick" || sceneT >= 5;
  const dropdownOpen = scene === "phrasing" && sceneT >= 1 && sceneT < 4;
  const operationActive = scene === "export" || (scene === "phrasing" && sceneT >= 4);
  const campusHidden = scene === "export" && sceneT >= 2;
  const toastVisible =
    (scene === "pick" && sceneT >= 5) ||
    (scene === "phrasing" && sceneT >= 5) ||
    (scene === "export" && sceneT >= 5);
  const activePhrasing = operationActive ? "运营向" : "产品向";

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-fog-soft text-ink">
      <TopBar scene={scene} sceneT={sceneT} />
      <div className="flex min-h-0 flex-1">
        <aside className="relative flex w-[52%] min-w-0 flex-col gap-1 border-r border-line bg-[#FBFAFE] p-1 sm:w-[46%] sm:gap-2 sm:p-2.5">
          <p className="hidden items-start gap-1 rounded-lg bg-signal-soft px-2 py-1.5 text-[8.5px] leading-relaxed text-ink-soft md:flex">
            <Info size={10} className="mt-px shrink-0 text-signal" />
            编辑内容自动保存，右侧预览就是最终导出的 PDF 效果。
          </p>
          <CollapsedRow icon={User} label="基本信息" meta="已填写" />
          <CollapsedRow icon={Sparkles} label="个人优势" meta="2 种写法" className="hidden sm:flex" />
          <CollapsedRow icon={GraduationCap} label="教育经历" meta="已填写" className="hidden md:flex" />

          <div className="min-h-0 flex-1 overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-line/70 sm:rounded-xl">
            <div className="flex h-5 items-center gap-1 border-b border-line px-1.5 sm:h-8 sm:px-2.5">
              <span className="flex h-3.5 w-3.5 items-center justify-center rounded-md bg-signal-soft text-signal sm:h-6 sm:w-6">
                <Briefcase size={8} strokeWidth={2.2} />
              </span>
              <span className="text-[8px] font-semibold text-ink sm:text-[11.5px]">实习经历</span>
              <span className="ml-auto text-[6.5px] text-ink-muted sm:text-[9px]">显示 {campusHidden ? 2 : 3} 条</span>
            </div>
            <div className="space-y-1 p-1 sm:space-y-1.5 sm:p-2">
              <EntryRow label={HERO_DEMO_ENTRIES.byteDance.label} shared enabled />
              {inserted ? (
                <EntryRow
                  label={HERO_DEMO_ENTRIES.tencent.label}
                  phrasing={activePhrasing}
                  enabled
                  highlighted={scene === "phrasing" && sceneT < 4}
                />
              ) : null}
              <EntryRow label={HERO_DEMO_ENTRIES.campus.label} enabled={!campusHidden} dimmed={campusHidden} />
              <div className="flex gap-1 pt-0.5 sm:gap-1.5 sm:pt-1">
                <span
                  className={clsx(
                    "flex h-5 flex-1 items-center justify-center gap-1 rounded-md border border-dashed border-[#C9C2E8] text-[7px] font-medium text-ink-soft transition-all sm:h-7 sm:rounded-lg sm:text-[9.5px]",
                    scene === "pick" && sceneT < 3 && "animate-pulse border-signal bg-white text-signal ring-2 ring-signal/40"
                  )}
                >
                  <Briefcase size={8} />从我的经历添加
                </span>
                <span className="hidden h-5 flex-1 items-center justify-center gap-1 rounded-md border border-dashed border-[#C9C2E8] text-[7px] font-medium text-ink-soft sm:flex sm:h-7 sm:rounded-lg sm:text-[9.5px]">
                  <Plus size={8} />新写一段实习经历
                </span>
              </div>
            </div>
          </div>
          {pickerOpen ? <PickerPanel sceneT={sceneT} /> : null}
          {dropdownOpen ? <PhrasingDropdown sceneT={sceneT} /> : null}
        </aside>
        <ResumePreview inserted={inserted} operationActive={operationActive} campusHidden={campusHidden} />
      </div>
      <EditorToast scene={scene} visible={toastVisible} />
      <DemoCursor scene={scene} sceneT={sceneT} />
    </div>
  );
}
