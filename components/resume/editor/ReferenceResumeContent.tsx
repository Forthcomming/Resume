import type { ResumeContent } from "@/lib/resume/content";
import { bulletText, isPlainBullet } from "@/lib/resume/bullet-lines";
import { parseInlineBoldSegments } from "@/lib/resume/inline-bold";
import { formatDateRange, recencySortKey } from "@/lib/resume/date-display";

function plainText(text: string) {
  return parseInlineBoldSegments(text).map(({ value }) => value).join("");
}

function Emphasis({ text }: { text: string }) {
  return <strong>{plainText(text)}</strong>;
}

function InlineText({ text, boldPrefixLength = 0 }: { text: string; boldPrefixLength?: number }) {
  let plainOffset = 0;
  return (
    <>
      {parseInlineBoldSegments(text).map((segment, index) => {
        const start = plainOffset;
        plainOffset += segment.value.length;
        const forcedLength = Math.min(
          segment.value.length,
          Math.max(0, boldPrefixLength - start)
        );
        const parts = [
          { value: segment.value.slice(0, forcedLength), bold: true },
          { value: segment.value.slice(forcedLength), bold: segment.type === "bold" },
        ].filter(({ value }) => value);
        return parts.map((part, partIndex) =>
          part.bold ? (
            <strong key={`${index}-${partIndex}`}>{part.value}</strong>
          ) : (
            <span key={`${index}-${partIndex}`}>{part.value}</span>
          )
        );
      })}
    </>
  );
}

function Items({ items }: { items: string[] }) {
  const visible = items.filter((item) => item.trim());
  if (!visible.length) return null;
  return <ul>{visible.map((item, index) => {
    const plain = isPlainBullet(item);
    const source = bulletText(item).trim();
    const text = plainText(source);
    const label = text.match(/^[^：:；;，,:\s\n]{1,24}[：:]/)?.[0];
    return (
      <li key={index} className={plain ? "reference-resume-plain-line" : undefined}>
        <InlineText text={source} boldPrefixLength={label?.length ?? 0} />
      </li>
    );
  })}</ul>;
}

/**
 * Fixed-structure campus-recruiting template. Structure: 教育经历 / 实习经历 / 项目经历 / 技能特长.
 * Education entries always render reverse-chronologically (most recent first);
 * other sections render in editor order.
 */
export function ReferenceResumeContent({
  content,
}: {
  content: ResumeContent;
}) {
  const { basic_info: info, education, work, project, summary, skills } = content;
  const dates = (start: string, end: string) => formatDateRange(start, end);
  const educationEntries = [...education.entries].sort((a, b) => {
    const aEnd = recencySortKey(a.endDate) || recencySortKey(a.startDate);
    const bEnd = recencySortKey(b.endDate) || recencySortKey(b.startDate);
    if (aEnd !== bEnd) return bEnd.localeCompare(aEnd);
    return recencySortKey(b.startDate).localeCompare(recencySortKey(a.startDate));
  });
  const contacts = [
    info.phone && `电话：${info.phone}`,
    info.email && `邮箱：${info.email}`,
    info.desired_position && `意向岗位：${info.desired_position}`,
    info.target_cities && `意向城市：${info.target_cities}`,
  ].filter(Boolean);
  const extras = [
    info.location && `所在地：${info.location}`,
    info.birthday && `年龄：${info.birthday}`,
    info.gender && `性别：${info.gender}`,
    info.height && `身高：${info.height}`,
    info.weight && `体重：${info.weight}`,
    info.ethnicity && `民族：${info.ethnicity}`,
    info.native_place && `籍贯：${info.native_place}`,
    info.political_status && `政治面貌：${info.political_status}`,
    info.marital_status && `婚姻状况：${info.marital_status}`,
    info.wechat && `微信：${info.wechat}`,
    info.website, info.github, info.linkedin,
  ].filter(Boolean);

  const advantages = summary.text.split(/\n+/).filter((line) => line.trim());
  const skillItems = skills.categories
    .map((item) => [item.label, item.items.join("，")].filter(Boolean).join("："))
    .filter(Boolean);

  return (
    <div className="reference-resume">
      <header data-jd-target="basic_info" className="reference-resume-header">
        <div>
          <h1><Emphasis text={info.name || "你的姓名"} /></h1>
          {contacts.length > 0 && <p className="reference-resume-contact">{contacts.map((item) => <span key={item}><InlineText text={item} /></span>)}</p>}
          {extras.length > 0 && <p className="reference-resume-contact-extra"><InlineText text={extras.join("；")} /></p>}
        </div>
        {info.avatar.trim() && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={info.avatar} alt="" />
        )}
      </header>

      {advantages.length > 0 && (
        <section data-jd-target="summary">
          <h2><Emphasis text="个人优势" /></h2>
          <div className="reference-resume-inset">
            <Items items={advantages} />
          </div>
        </section>
      )}

      {education.entries.length > 0 && (
        <section className="reference-resume-education">
          <h2><Emphasis text="教育经历" /></h2>
          {educationEntries.map((entry, index) => (
            <div className="reference-resume-inset" key={index}>
              <div className="reference-resume-education-row">
                <span>{dates(entry.startDate, entry.endDate)}</span>
                <span><Emphasis text={entry.school} /><InlineText text={[entry.schoolTag, entry.city].filter(Boolean).map((x) => ` · ${x}`).join("")} /></span>
                <span><InlineText text={[entry.major, entry.college].filter(Boolean).join(" · ")} /></span>
                <span><InlineText text={[entry.degree, entry.studyType, entry.gpa && `GPA ${entry.gpa}`].filter(Boolean).join(" ")} /></span>
              </div>
              <Items items={entry.notes} />
            </div>
          ))}
        </section>
      )}

      {work.entries.length > 0 && (
        <section>
          <h2><Emphasis text="实习经历" /></h2>
          {work.entries.map((entry, index) => (
            <div data-jd-target={`work:${index}`} className="reference-resume-inset reference-resume-experience" key={index}>
              <div className="reference-resume-work-row">
                <span className="reference-resume-entry-date"><Emphasis text={dates(entry.startDate, entry.endDate)} /></span>
                <span className="reference-resume-entry-main"><Emphasis text={entry.company} />{entry.location && <> · <InlineText text={entry.location} /></>}</span>
                {entry.title.trim() ? <span className="reference-resume-entry-role"><Emphasis text={entry.title} /></span> : null}
              </div>
              {entry.summary?.trim() && <p className="reference-resume-entry-summary"><InlineText text={entry.summary} /></p>}
              <Items items={entry.bullets} />
            </div>
          ))}
        </section>
      )}

      {project.entries.length > 0 && (
        <section>
          <h2><Emphasis text="项目经历" /></h2>
          {project.entries.map((entry, index) => (
            <div data-jd-target={`project:${index}`} className="reference-resume-inset reference-resume-experience" key={index}>
              <div className="reference-resume-work-row">
                <span className="reference-resume-entry-date"><Emphasis text={dates(entry.startDate, entry.endDate)} /></span>
                <span className="reference-resume-entry-main"><Emphasis text={entry.name} /></span>
                {entry.role.trim() ? <span className="reference-resume-entry-role"><Emphasis text={entry.role} /></span> : null}
              </div>
              {[entry.summary, ...entry.techStack, entry.link].filter(Boolean).length > 0 && (
                <p className="reference-resume-entry-summary"><InlineText text={[entry.summary, ...entry.techStack, entry.link].filter(Boolean).join(" · ")} /></p>
              )}
              <Items items={entry.bullets} />
            </div>
          ))}
        </section>
      )}

      {skillItems.length > 0 && (
        <section data-jd-target="skills">
          <h2><Emphasis text="技能特长" /></h2>
          <div className="reference-resume-inset">
            <Items items={skillItems} />
          </div>
        </section>
      )}

    </div>
  );
}
