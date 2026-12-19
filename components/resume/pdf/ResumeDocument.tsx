"use client";

import {
  Document,
  Page,
  View,
  Text,
  Image,
  Link,
  StyleSheet,
} from "@react-pdf/renderer";
import type { ResumeContent } from "@/lib/resume/content";
import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  formatDateRange,
  type DateDisplayFormat,
} from "@/lib/resume/date-display";
import { parseInlineBoldSegments } from "@/lib/resume/inline-bold";
import { normalizePdfHref } from "@/lib/resume/export-pdf";
import {
  DEFAULT_SECTION_LABELS,
  SECTION_IDS,
  type SectionId,
} from "@/lib/resume/versions";
import { RESUME_PDF_FONT_FAMILY } from "./fonts";

export type ResumePdfDocumentProps = {
  content: ResumeContent;
  title: string;
  sectionOrder?: SectionId[];
  sectionTitles?: Partial<Record<SectionId, string>>;
  dateDisplayFormat?: DateDisplayFormat;
};

const font = RESUME_PDF_FONT_FAMILY;

/** CSS px → PDF pt (96dpi). Old HTML used px; react-pdf unitless sizes are pt. */
const px = (n: number) => n * 0.75;

const styles = StyleSheet.create({
  page: {
    fontFamily: font,
    fontSize: px(11.5),
    lineHeight: 1.35,
    color: "#111",
    paddingTop: "10.5mm",
    paddingBottom: "10.5mm",
    paddingHorizontal: "17.85mm",
  },
  sectionGap: { marginBottom: px(10) },
  name: {
    fontSize: px(22),
    fontWeight: 700,
    textAlign: "center",
    lineHeight: 1.15,
  },
  contact: {
    marginTop: px(4),
    fontSize: px(11.5),
    textAlign: "center",
    color: "#333",
    lineHeight: 1.35,
  },
  meta: {
    marginTop: px(3),
    fontSize: px(10.5),
    textAlign: "center",
    color: "#555",
    lineHeight: 1.35,
  },
  link: {
    color: "#555",
    textDecoration: "underline",
  },
  headerWrap: {
    position: "relative",
    marginBottom: px(8),
    minHeight: px(58),
  },
  avatar: {
    position: "absolute",
    right: 0,
    top: 0,
    width: px(52),
    height: px(70),
    objectFit: "cover",
  },
  sectionTitle: {
    fontSize: px(13),
    fontWeight: 700,
    marginBottom: px(3),
  },
  rule: {
    height: 0.75,
    backgroundColor: "#111",
    marginBottom: px(5),
  },
  body: {
    fontSize: px(11.5),
    lineHeight: 1.35,
    color: "#222",
  },
  bodyBold: {
    fontSize: px(11.5),
    lineHeight: 1.35,
    color: "#222",
    fontWeight: 700,
  },
  entry: { marginBottom: px(6) },
  metaRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: px(1),
  },
  metaLeft: {
    width: "36%",
    fontSize: px(12),
    fontWeight: 600,
    color: "#111",
  },
  metaCenter: {
    width: "34%",
    fontSize: px(11.5),
    textAlign: "center",
    color: "#333",
  },
  metaRight: {
    width: "30%",
    fontSize: px(10.5),
    textAlign: "right",
    color: "#555",
  },
  bulletRow: {
    flexDirection: "row",
    marginTop: px(1),
  },
  bulletMark: {
    width: px(11),
    fontSize: px(11.5),
    color: "#222",
  },
  bulletText: {
    flex: 1,
    fontSize: px(11.5),
    lineHeight: 1.35,
    color: "#222",
  },
  skillLine: {
    fontSize: px(11.5),
    lineHeight: 1.35,
    color: "#222",
    marginBottom: px(1),
  },
  tag: {
    fontSize: px(9),
    color: "#555",
    backgroundColor: "#eceff3",
    paddingHorizontal: px(4),
    paddingVertical: px(1),
    marginLeft: px(4),
  },
});

function InlineBold({
  text,
  style,
}: {
  text: string;
  // react-pdf Style is a wide union; reuse StyleSheet's entry type to avoid StyleSheet friction.
  style?: Parameters<typeof StyleSheet.create>[0][string];
}) {
  const segments = parseInlineBoldSegments(text);
  return (
    <Text style={style}>
      {segments.map((segment, index) =>
        segment.type === "bold" ? (
          <Text key={index} style={{ fontFamily: font, fontWeight: 700 }}>
            {segment.value}
          </Text>
        ) : (
          <Text key={index}>{segment.value}</Text>
        )
      )}
    </Text>
  );
}

function MetaLink({ href, children }: { href: string; children: string }) {
  const absolute = normalizePdfHref(href);
  if (!absolute) {
    return <Text style={styles.meta}>{children}</Text>;
  }
  return (
    <Link src={absolute} style={styles.link}>
      <Text style={styles.meta}>{children}</Text>
    </Link>
  );
}

function SectionTitle({ children }: { children: string }) {
  return (
    <View wrap={false}>
      <Text style={styles.sectionTitle}>{children}</Text>
      <View style={styles.rule} />
    </View>
  );
}

function Bullets({ items }: { items: string[] }) {
  const visible = items.filter((b) => b.trim());
  if (visible.length === 0) return null;
  return (
    <View>
      {visible.map((b, i) => (
        <View key={i} style={styles.bulletRow} wrap={false}>
          <Text style={styles.bulletMark}>•</Text>
          <InlineBold text={b} style={styles.bulletText} />
        </View>
      ))}
    </View>
  );
}

function resolveTitle(
  id: SectionId,
  sectionTitles?: Partial<Record<SectionId, string>>
): string {
  const custom = sectionTitles?.[id]?.trim();
  if (custom) return custom;
  return DEFAULT_SECTION_LABELS[id] ?? id;
}

function orderedSections(sectionOrder?: SectionId[]): SectionId[] {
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
}

function BasicInfoHeader({
  basic_info,
  title,
}: {
  basic_info: ResumeContent["basic_info"];
  title: string;
}) {
  const hasAvatar = Boolean(basic_info.avatar?.trim());
  const contact = [basic_info.phone, basic_info.email]
    .filter((c) => c.trim())
    .join(" | ");
  const job = [
    basic_info.target_cities.trim()
      ? `意向城市：${basic_info.target_cities.trim()}`
      : "",
    basic_info.desired_position.trim()
      ? `期望职位：${basic_info.desired_position.trim()}`
      : "",
  ]
    .filter(Boolean)
    .join("  ·  ");
  const other = [
    basic_info.birthday.trim() ? `年龄：${basic_info.birthday.trim()}` : "",
    basic_info.location.trim() ? `所在地：${basic_info.location.trim()}` : "",
    basic_info.gender.trim() ? `性别：${basic_info.gender.trim()}` : "",
  ]
    .filter(Boolean)
    .join("  ·  ");

  return (
    <View style={styles.headerWrap}>
      {hasAvatar ? (
        // eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image
        <Image src={basic_info.avatar} style={styles.avatar} />
      ) : null}
      <Text style={styles.name}>
        {basic_info.name.trim() || "你的姓名"}
      </Text>
      {contact ? <Text style={styles.contact}>{contact}</Text> : null}
      {!contact && !job && !other && !basic_info.website.trim() ? (
        <Text style={styles.contact}>{title}</Text>
      ) : null}
      {job ? <Text style={styles.meta}>{job}</Text> : null}
      {other ? <Text style={styles.meta}>{other}</Text> : null}
      {basic_info.website.trim() ? (
        <View
          style={{
            marginTop: 3,
            flexDirection: "row",
            justifyContent: "center",
            flexWrap: "wrap",
          }}
        >
          <Text style={styles.meta}>个人网站：</Text>
          <MetaLink href={basic_info.website}>
            {basic_info.website.trim()}
          </MetaLink>
        </View>
      ) : null}
      {basic_info.wechat.trim() ? (
        <Text style={styles.meta}>微信：{basic_info.wechat.trim()}</Text>
      ) : null}
      {basic_info.linkedin.trim() ? (
        <View
          style={{
            marginTop: 3,
            flexDirection: "row",
            justifyContent: "center",
            flexWrap: "wrap",
          }}
        >
          <Text style={styles.meta}>LinkedIn：</Text>
          <MetaLink href={basic_info.linkedin}>
            {basic_info.linkedin.trim()}
          </MetaLink>
        </View>
      ) : null}
    </View>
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
    <View style={styles.sectionGap} wrap>
      <SectionTitle>{title}</SectionTitle>
      <InlineBold text={content.text} style={styles.body} />
    </View>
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
  if (!content.entries.some((e) => e.company || e.title)) return null;
  return (
    <View style={styles.sectionGap}>
      <SectionTitle>{title}</SectionTitle>
      {content.entries.map((e, i) => (
        <View key={i} style={styles.entry} minPresenceAhead={18}>
          <View style={styles.metaRow} wrap={false}>
            <InlineBold text={e.company || "—"} style={styles.metaLeft} />
            <InlineBold text={e.title || ""} style={styles.metaCenter} />
            <Text style={styles.metaRight}>
              {[
                formatDateRange(e.startDate, e.endDate, dateDisplayFormat),
                e.location,
              ]
                .filter(Boolean)
                .join(" · ")}
            </Text>
          </View>
          {e.summary?.trim() ? (
            <InlineBold text={e.summary} style={styles.bodyBold} />
          ) : null}
          <Bullets items={e.bullets} />
        </View>
      ))}
    </View>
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
  if (!content.entries.some((e) => e.name)) return null;
  return (
    <View style={styles.sectionGap}>
      <SectionTitle>{title}</SectionTitle>
      {content.entries.map((e, i) => (
        <View key={i} style={styles.entry} minPresenceAhead={18}>
          <View style={styles.metaRow} wrap={false}>
            <InlineBold text={e.name || "—"} style={styles.metaLeft} />
            <InlineBold text={e.role || ""} style={styles.metaCenter} />
            <Text style={styles.metaRight}>
              {formatDateRange(e.startDate, e.endDate, dateDisplayFormat)}
            </Text>
          </View>
          {e.techStack.length > 0 ? (
            <InlineBold
              text={e.techStack.join(" / ")}
              style={{ ...styles.meta, textAlign: "left", marginTop: 2 }}
            />
          ) : null}
          {e.summary?.trim() ? (
            <InlineBold text={e.summary} style={styles.bodyBold} />
          ) : null}
          <Bullets items={e.bullets} />
        </View>
      ))}
    </View>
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
  if (!content.entries.some((e) => e.school || e.major)) return null;
  return (
    <View style={styles.sectionGap}>
      <SectionTitle>{title}</SectionTitle>
      {content.entries.map((e, i) => {
        const schoolLabel = [e.school, e.city].filter(Boolean).join(" · ");
        const centerLabel = [e.degree, e.studyType, e.major, e.college]
          .filter(Boolean)
          .join(" · ");
        return (
          <View key={i} style={styles.entry} minPresenceAhead={16}>
            <View style={styles.metaRow}>
              <View
                style={{
                  width: "36%",
                  flexDirection: "row",
                  flexWrap: "wrap",
                  alignItems: "center",
                }}
              >
                <InlineBold text={schoolLabel || "—"} style={styles.metaLeft} />
                {e.schoolTag ? (
                  <Text style={styles.tag}>{e.schoolTag}</Text>
                ) : null}
              </View>
              <InlineBold text={centerLabel || ""} style={styles.metaCenter} />
              <Text style={styles.metaRight}>
                {formatDateRange(e.startDate, e.endDate, dateDisplayFormat)}
              </Text>
            </View>
            {e.gpa ? (
              <Text style={styles.body}>
                GPA <InlineBold text={e.gpa} />
              </Text>
            ) : null}
            <Bullets items={e.notes} />
          </View>
        );
      })}
    </View>
  );
}

function SkillsBlock({
  content,
  title,
}: {
  content: ResumeContent["skills"];
  title: string;
}) {
  if (!content.categories.some((c) => c.label || c.items.length > 0)) {
    return null;
  }
  return (
    <View style={styles.sectionGap}>
      <SectionTitle>{title}</SectionTitle>
      {content.categories.map((c, i) => (
        <View key={i} style={{ marginBottom: 2 }} wrap={false}>
          <Text style={styles.skillLine}>
            {c.label ? (
              <Text style={{ fontFamily: font, fontWeight: 700 }}>
                {c.label}：
              </Text>
            ) : null}
            {parseInlineBoldSegments(c.items.join("、")).map((segment, index) =>
              segment.type === "bold" ? (
                <Text
                  key={index}
                  style={{ fontFamily: font, fontWeight: 700 }}
                >
                  {segment.value}
                </Text>
              ) : (
                <Text key={index}>{segment.value}</Text>
              )
            )}
          </Text>
        </View>
      ))}
    </View>
  );
}

export function ResumeDocument({
  content,
  title,
  sectionOrder,
  sectionTitles,
  dateDisplayFormat = DEFAULT_DATE_DISPLAY_FORMAT,
}: ResumePdfDocumentProps) {
  const ordered = orderedSections(sectionOrder);

  return (
    <Document
      title={title || "resume"}
      author={content.basic_info.name || undefined}
      language="zh-CN"
    >
      <Page size="A4" style={styles.page} wrap>
        {ordered.map((sectionId) => {
          if (sectionId === "basic_info") {
            return (
              <BasicInfoHeader
                key={sectionId}
                basic_info={content.basic_info}
                title={title}
              />
            );
          }
          const heading = resolveTitle(sectionId, sectionTitles);
          switch (sectionId) {
            case "summary":
              return (
                <SummaryBlock
                  key={sectionId}
                  content={content.summary}
                  title={heading}
                />
              );
            case "work":
              return (
                <WorkBlock
                  key={sectionId}
                  content={content.work}
                  title={heading}
                  dateDisplayFormat={dateDisplayFormat}
                />
              );
            case "project":
              return (
                <ProjectBlock
                  key={sectionId}
                  content={content.project}
                  title={heading}
                  dateDisplayFormat={dateDisplayFormat}
                />
              );
            case "education":
              return (
                <EducationBlock
                  key={sectionId}
                  content={content.education}
                  title={heading}
                  dateDisplayFormat={dateDisplayFormat}
                />
              );
            case "skills":
              return (
                <SkillsBlock
                  key={sectionId}
                  content={content.skills}
                  title={heading}
                />
              );
            default:
              return null;
          }
        })}
      </Page>
    </Document>
  );
}
