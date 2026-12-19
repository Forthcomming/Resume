"use client";

import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { ResumeContent } from "@/lib/resume/content";
import { A4_HEIGHT_CSS, A4_WIDTH_CSS } from "@/lib/resume/a4";
import { paginateResumeLines, type ResumePageSlice } from "@/lib/resume/pagination";
import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  formatDateRange,
  type DateDisplayFormat,
} from "@/lib/resume/date-display";
import { resumeStyleCssVars } from "@/lib/resume/density";
import { parseInlineBoldSegments } from "@/lib/resume/inline-bold";
import { ReferenceResumeContent } from "./ReferenceResumeContent";
import type { SectionId } from "@/lib/resume/versions";
import {
  DEFAULT_SECTION_LABELS,
  SECTION_IDS,
} from "@/lib/resume/versions";

function InlineBoldText({ text }: { text: string }) {
  return (
    <>
      {parseInlineBoldSegments(text).map((segment, index) =>
        segment.type === "bold" ? (
          <strong key={index}>{segment.value}</strong>
        ) : (
          <span key={index}>{segment.value}</span>
        )
      )}
    </>
  );
}

interface ResumePreviewProps {
  referenceLayout?: boolean;
  title: string;
  content: ResumeContent;
  /** Full section order including basic_info. */
  sectionOrder?: SectionId[];
  sectionTitles?: Partial<Record<SectionId, string>>;
  dateDisplayFormat?: DateDisplayFormat;
}

function resolveSectionTitle(
  sectionId: SectionId,
  sectionTitles?: Partial<Record<SectionId, string>>
): string {
  return (
    sectionTitles?.[sectionId]?.trim() || DEFAULT_SECTION_LABELS[sectionId]
  );
}

function dateRange(
  start: string,
  end: string,
  format: DateDisplayFormat = DEFAULT_DATE_DISPLAY_FORMAT
): string {
  return formatDateRange(start, end, format);
}

function labeledLine(
  items: { label: string; value: string }[],
  separator = "　|　"
): string {
  return items
    .filter((item) => item.value.trim())
    .map((item) => `${item.label}：${item.value.trim()}`)
    .join(separator);
}

function toHttpHref(raw: string): string {
  const value = raw.trim();
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) return value;
  return `https://${value}`;
}

function MetaLink({ href, children }: { href: string; children: string }) {
  return (
    <a
      href={toHttpHref(href)}
      target="_blank"
      rel="noreferrer"
      className="text-[#555] underline underline-offset-2 hover:text-[#111]"
    >
      <InlineBoldText text={children} />
    </a>
  );
}

function BasicInfoPreviewLines({
  basic_info,
  title,
}: {
  basic_info: ResumeContent["basic_info"];
  title: string;
}) {
  const contactLine = [basic_info.phone, basic_info.email]
    .filter((c) => c.trim())
    .join(" | ");

  const jobLine = labeledLine([
    { label: "意向城市", value: basic_info.target_cities },
    { label: "期望职位", value: basic_info.desired_position },
  ]);

  const socialItems = [
    basic_info.website.trim()
      ? {
          key: "website",
          node: (
            <>
              个人网站：
              <MetaLink href={basic_info.website}>{basic_info.website.trim()}</MetaLink>
            </>
          ),
        }
      : null,
    basic_info.wechat.trim()
      ? {
          key: "wechat",
          node: <>微信：<InlineBoldText text={basic_info.wechat.trim()} /></>,
        }
      : null,
    basic_info.linkedin.trim()
      ? {
          key: "linkedin",
          node: (
            <>
              LinkedIn：
              <MetaLink href={basic_info.linkedin}>
                {basic_info.linkedin.trim()}
              </MetaLink>
            </>
          ),
        }
      : null,
    basic_info.github.trim()
      ? {
          key: "github",
          node: (
            <>
              GitHub：
              <MetaLink href={basic_info.github}>{basic_info.github.trim()}</MetaLink>
            </>
          ),
        }
      : null,
  ].filter(Boolean) as { key: string; node: ReactNode }[];

  const otherLine = labeledLine([
    { label: "年龄", value: basic_info.birthday },
    { label: "所在地", value: basic_info.location },
    { label: "性别", value: basic_info.gender },
    { label: "民族", value: basic_info.ethnicity },
    { label: "籍贯", value: basic_info.native_place },
    { label: "政治面貌", value: basic_info.political_status },
    { label: "婚姻状况", value: basic_info.marital_status },
    { label: "身高", value: basic_info.height },
    { label: "体重", value: basic_info.weight },
  ]);

  const textLines = [jobLine, otherLine].filter(Boolean);
  const hasHeaderInfo =
    contactLine || socialItems.length > 0 || textLines.length > 0;
  const metaClassName =
    "mt-[calc(var(--resume-header-gap)*0.75)] text-center text-[length:var(--resume-meta-size)] leading-[var(--resume-leading)] text-[#555]";

  return (
    <>
      {contactLine ? (
        <p className="mt-[var(--resume-header-gap)] text-center text-[length:var(--resume-body-size)] leading-[var(--resume-leading)] text-[#333]">
          <InlineBoldText text={contactLine} />
        </p>
      ) : !hasHeaderInfo ? (
        <p className="mt-[var(--resume-header-gap)] text-center text-[length:var(--resume-body-size)] leading-[var(--resume-leading)] text-[#999]">
          {title}
        </p>
      ) : null}
      {jobLine ? (
        <p className={metaClassName}>
          <InlineBoldText text={jobLine} />
        </p>
      ) : null}
      {socialItems.length > 0 ? (
        <p className={metaClassName}>
          {socialItems.map((item, index) => (
            <span key={item.key}>
              {index > 0 ? "　|　" : null}
              {item.node}
            </span>
          ))}
        </p>
      ) : null}
      {otherLine ? (
        <p className={metaClassName}>
          <InlineBoldText text={otherLine} />
        </p>
      ) : null}
    </>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  // Keep the rule on a sibling bar — html2canvas often draws border-b through CJK glyphs.
  return (
    <div className="mb-[var(--resume-section-title-mb)]">
      <h2 className="text-[length:var(--resume-section-title-size)] font-bold leading-[1.55] text-[#111]">
        {children}
      </h2>
      <div className="mt-1 h-px w-full bg-[#111]" aria-hidden />
    </div>
  );
}

function Bullets({ items }: { items: string[] }) {
  const visible = items.filter((b) => b.trim());
  if (visible.length === 0) return null;
  return (
    <ul className="mt-0.5 list-disc space-y-[0.12rem] pl-[1.1em] text-[length:var(--resume-body-size)] leading-[var(--resume-leading)] text-[#222]">
      {visible.map((b, i) => (
        <li key={i} data-resume-break>
          <InlineBoldText text={b} />
        </li>
      ))}
    </ul>
  );
}

function EntrySummary({ text }: { text?: string }) {
  const value = text?.trim();
  if (!value) return null;
  return (
    <p className="mt-0.5 text-[length:var(--resume-body-size)] font-bold leading-[var(--resume-leading)] text-[#222]">
      <InlineBoldText text={value} />
    </p>
  );
}

/** Campus three-column meta: left org · center role · right dates. */
function EntryMetaRow({
  left,
  center,
  right,
}: {
  left: ReactNode;
  center?: ReactNode;
  right?: ReactNode;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,0.95fr)] items-baseline gap-x-2">
      <div className="min-w-0 text-[length:var(--resume-entry-title-size)] font-semibold leading-snug text-[#111]">
        {left}
      </div>
      <div className="min-w-0 text-center text-[length:var(--resume-body-size)] leading-snug text-[#333]">
        {center}
      </div>
      <div className="min-w-0 text-right text-[length:var(--resume-meta-size)] leading-snug text-[#555]">
        {right}
      </div>
    </div>
  );
}

function SummaryBlock({
  content,
  title,
}: {
  content: ResumeContent["summary"];
  title: string;
}) {
  if (!content.text.trim()) return null;
  return (
    <section data-resume-break>
      <SectionTitle>{title}</SectionTitle>
      <p className="whitespace-pre-wrap text-[length:var(--resume-body-size)] leading-[var(--resume-leading)] text-[#222]">
        <InlineBoldText text={content.text} />
      </p>
    </section>
  );
}

function WorkBlock({
  content,
  title,
  dateDisplayFormat,
}: {
  content: ResumeContent["work"];
  title: string;
  dateDisplayFormat: DateDisplayFormat;
}) {
  const hasWork = content.entries.some((e) => e.company || e.title);
  if (!hasWork) return null;
  return (
    <section>
      <SectionTitle>{title}</SectionTitle>
      <div className="flex flex-col gap-[var(--resume-entry-gap)]">
        {content.entries.map((e, i) => (
          <div key={i} data-resume-break>
            <EntryMetaRow
              left={<InlineBoldText text={e.company || "—"} />}
              center={e.title ? <InlineBoldText text={e.title} /> : undefined}
              right={[
                dateRange(e.startDate, e.endDate, dateDisplayFormat),
                e.location,
              ]
                .filter(Boolean)
                .join(" · ")}
            />
            <EntrySummary text={e.summary} />
            <Bullets items={e.bullets} />
          </div>
        ))}
      </div>
    </section>
  );
}

function ProjectBlock({
  content,
  title,
  dateDisplayFormat,
}: {
  content: ResumeContent["project"];
  title: string;
  dateDisplayFormat: DateDisplayFormat;
}) {
  const hasProject = content.entries.some((e) => e.name);
  if (!hasProject) return null;
  return (
    <section>
      <SectionTitle>{title}</SectionTitle>
      <div className="flex flex-col gap-[var(--resume-entry-gap)]">
        {content.entries.map((e, i) => (
          <div key={i} data-resume-break>
            <EntryMetaRow
              left={<InlineBoldText text={e.name || "—"} />}
              center={e.role ? <InlineBoldText text={e.role} /> : undefined}
              right={dateRange(e.startDate, e.endDate, dateDisplayFormat)}
            />
            {e.techStack.length > 0 && (
              <p className="mt-0.5 text-[length:var(--resume-meta-size)] text-[#666]">
                <InlineBoldText text={e.techStack.join(" / ")} />
              </p>
            )}
            <EntrySummary text={e.summary} />
            <Bullets items={e.bullets} />
          </div>
        ))}
      </div>
    </section>
  );
}

function EducationBlock({
  content,
  title,
  dateDisplayFormat,
}: {
  content: ResumeContent["education"];
  title: string;
  dateDisplayFormat: DateDisplayFormat;
}) {
  const hasEdu = content.entries.some((e) => e.school || e.major);
  if (!hasEdu) return null;
  return (
    <section>
      <SectionTitle>{title}</SectionTitle>
      <div className="flex flex-col gap-[var(--resume-entry-gap)]">
        {content.entries.map((e, i) => {
          const schoolLabel = [e.school, e.city].filter(Boolean).join(" · ");
          const centerLabel = [e.degree, e.studyType, e.major, e.college]
            .filter(Boolean)
            .join(" · ");
          return (
            <div key={i} data-resume-break>
              <EntryMetaRow
                left={
                  <span className="inline-flex flex-wrap items-center gap-1.5">
                    <span>
                      <InlineBoldText text={schoolLabel || "—"} />
                    </span>
                    {e.schoolTag ? (
                      <span className="rounded bg-[#eceff3] px-1.5 py-0.5 text-[9px] font-medium text-[#555]">
                        {e.schoolTag}
                      </span>
                    ) : null}
                  </span>
                }
                center={
                  centerLabel ? (
                    <InlineBoldText text={centerLabel} />
                  ) : undefined
                }
                right={dateRange(e.startDate, e.endDate, dateDisplayFormat)}
              />
              {e.gpa ? (
                <p className="mt-0.5 text-[length:var(--resume-body-size)] text-[#444]">
                  GPA <InlineBoldText text={e.gpa} />
                </p>
              ) : null}
              <Bullets items={e.notes} />
            </div>
          );
        })}
      </div>
    </section>
  );
}

function SkillsBlock({
  content,
  title,
}: {
  content: ResumeContent["skills"];
  title: string;
}) {
  const hasSkills = content.categories.some(
    (c) => c.label || c.items.length > 0
  );
  if (!hasSkills) return null;
  return (
    <section>
      <SectionTitle>{title}</SectionTitle>
      <div className="flex flex-col gap-1">
        {content.categories.map((c, i) => (
          <p
            key={i}
            data-resume-break
            className="text-[length:var(--resume-body-size)] leading-[var(--resume-leading)] text-[#222]"
          >
            {c.label ? (
              <span className="font-semibold">
                <InlineBoldText text={c.label} />：
              </span>
            ) : null}
            <InlineBoldText text={c.items.join("、")} />
          </p>
        ))}
      </div>
    </section>
  );
}

function BasicInfoHeader({
  basic_info,
  title,
}: {
  basic_info: ResumeContent["basic_info"];
  title: string;
}) {
  const hasAvatar = Boolean(basic_info.avatar?.trim());

  return (
    <header className={hasAvatar ? "grid grid-cols-[var(--resume-avatar-w)_minmax(0,1fr)_var(--resume-avatar-w)] items-start gap-x-3" : undefined}>
      <div className={hasAvatar ? "col-start-2 row-start-1 min-w-0" : undefined}>
        <h1 className="text-center text-[length:var(--resume-name-size)] font-bold leading-tight tracking-tight text-[#111]">
          <InlineBoldText text={basic_info.name || "你的姓名"} />
        </h1>
        <BasicInfoPreviewLines basic_info={basic_info} title={title} />
      </div>
      {hasAvatar ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={basic_info.avatar}
          alt=""
          className="col-start-3 row-start-1 h-[var(--resume-avatar-h)] w-[var(--resume-avatar-w)] object-cover"
        />
      ) : null}
    </header>
  );
}

function BodySection({
  sectionId,
  content,
  sectionTitles,
  dateDisplayFormat,
}: {
  sectionId: Exclude<SectionId, "basic_info">;
  content: ResumeContent;
  sectionTitles?: Partial<Record<SectionId, string>>;
  dateDisplayFormat: DateDisplayFormat;
}) {
  const title = resolveSectionTitle(sectionId, sectionTitles);
  switch (sectionId) {
    case "summary":
      return <SummaryBlock content={content.summary} title={title} />;
    case "work":
      return (
        <WorkBlock
          content={content.work}
          title={title}
          dateDisplayFormat={dateDisplayFormat}
        />
      );
    case "project":
      return (
        <ProjectBlock
          content={content.project}
          title={title}
          dateDisplayFormat={dateDisplayFormat}
        />
      );
    case "education":
      return (
        <EducationBlock
          content={content.education}
          title={title}
          dateDisplayFormat={dateDisplayFormat}
        />
      );
    case "skills":
      return <SkillsBlock content={content.skills} title={title} />;
    default:
      return null;
  }
}

export function ResumePreview({
  referenceLayout = false,
  title,
  content,
  sectionOrder,
  sectionTitles,
  dateDisplayFormat = DEFAULT_DATE_DISPLAY_FORMAT,
}: ResumePreviewProps) {
  const { basic_info } = content;
  const measureRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState<ResumePageSlice[]>([]);
  const [previewZoom, setPreviewZoom] = useState(1);

  const ordered = useMemo(() => {
    const seen = new Set<SectionId>();
    const next: SectionId[] = [];
    for (const id of sectionOrder ?? SECTION_IDS) {
      if ((SECTION_IDS as readonly string[]).includes(id) && !seen.has(id)) {
        seen.add(id);
        next.push(id);
      }
    }
    for (const id of SECTION_IDS) {
      if (!seen.has(id)) next.push(id);
    }
    return next;
  }, [sectionOrder]);

  const styleVars = referenceLayout ? {
    ...resumeStyleCssVars(),
    "--resume-pad-x": "10mm",
    "--resume-pad-y": "22.82pt",
    "--resume-font-family": '"Times New Roman", "KaiTi", "楷体", "STKaiti", var(--font-noto), serif',
  } : resumeStyleCssVars();

  const sheetStyle = {
    fontFamily: "var(--resume-font-family)" as const,
    fontKerning: "normal" as const,
    overflowWrap: "anywhere" as const,
    textRendering: "optimizeLegibility" as const,
    width: A4_WIDTH_CSS,
    ...styleVars,
  };

  const body = referenceLayout ? <ReferenceResumeContent content={content} dateDisplayFormat={dateDisplayFormat} /> : (
    <div className="flex flex-col gap-[var(--resume-section-gap)]">
      {ordered.map((sectionId) =>
        sectionId === "basic_info" ? (
          <BasicInfoHeader
            key={sectionId}
            basic_info={basic_info}
            title={title}
          />
        ) : (
          <BodySection
            key={sectionId}
            sectionId={sectionId}
            content={content}
            sectionTitles={sectionTitles}
            dateDisplayFormat={dateDisplayFormat}
          />
        )
      )}

    </div>
  );

  useLayoutEffect(() => {
    const el = measureRef.current;
    if (!el) return;

    const measure = () => {
      const probe = el.parentElement?.querySelector(
        "[data-a4-page-probe]"
      ) as HTMLElement | null;
      const pageH = probe?.getBoundingClientRect().height ?? 0;
      if (!pageH || !el.offsetWidth) return;
      const rootRect = el.getBoundingClientRect();
      const visibleContent = el.firstElementChild as HTMLElement | null;
      const visibleContentBottom = visibleContent
        ? visibleContent.getBoundingClientRect().bottom - rootRect.top
        : el.scrollHeight;
      const occupied: { top: number; bottom: number }[] = [];
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.textContent?.trim() || !node.parentElement) continue;
        const lineHeight = parseFloat(getComputedStyle(node.parentElement).lineHeight);
        range.selectNodeContents(node);
        for (const rect of Array.from(range.getClientRects())) {
          const center = rect.top + rect.height / 2 - rootRect.top;
          const halfLine = Math.min(rect.height, lineHeight || rect.height) * 0.45;
          occupied.push({ top: center - halfLine, bottom: center + halfLine });
        }
      }
      for (const image of Array.from(el.querySelectorAll("img"))) {
        const rect = image.getBoundingClientRect();
        occupied.push({ top: rect.top - rootRect.top, bottom: rect.bottom - rootRect.top });
      }
      const inset = parseFloat(getComputedStyle(el).paddingTop) || 0;
      setPages(paginateResumeLines(visibleContentBottom, pageH, inset, occupied));
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ordered, content, title, sectionTitles, dateDisplayFormat, referenceLayout]);

  useLayoutEffect(() => {
    const preview = previewRef.current;
    const sheet = measureRef.current;
    if (!preview || !sheet) return;

    const fitPreview = () => {
      if (preview.clientWidth && sheet.offsetWidth) {
        setPreviewZoom(Math.min(1, preview.clientWidth / sheet.offsetWidth));
      }
    };
    fitPreview();
    const observer = new ResizeObserver(fitPreview);
    observer.observe(preview);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={previewRef} className="resume-print-wrapper relative flex flex-col items-center gap-6 py-3 lg:py-8">
      {/* Off-screen full document for measuring before slicing into pages. */}
      <div className="no-print pointer-events-none fixed -left-[200vw] top-0" aria-hidden>
        <div
          data-a4-page-probe
          style={{ width: A4_WIDTH_CSS, height: A4_HEIGHT_CSS }}
        />
        <div
          ref={measureRef}
          data-resume-pdf-root
          className="resume-print-root bg-white px-[var(--resume-pad-x)] py-[var(--resume-pad-y)] text-[#111]"
          style={sheetStyle}
        >
          {body}
        </div>
      </div>

      {pages.map(({ start, end, topInset }, pageIndex) => (
        <div
          key={pageIndex}
          data-resume-print-page
          className="relative shrink-0 overflow-hidden rounded-[3px] bg-white shadow-paper ring-1 ring-black/[0.04] [zoom:var(--resume-preview-zoom)] print:[zoom:1]"
          style={{
            width: A4_WIDTH_CSS,
            height: A4_HEIGHT_CSS,
            "--resume-preview-zoom": previewZoom,
          } as CSSProperties}
        >
          <div className="absolute inset-x-0 overflow-hidden" style={{ top: topInset, height: end - start }}>
            <div
              className="px-[var(--resume-pad-x)] py-[var(--resume-pad-y)] text-[#111]"
              style={{ ...sheetStyle, transform: `translateY(-${start}px)` }}
            >
              {body}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
