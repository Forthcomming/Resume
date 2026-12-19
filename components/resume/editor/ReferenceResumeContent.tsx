import type { ResumeContent } from "@/lib/resume/content";
import { parseInlineBoldSegments } from "@/lib/resume/inline-bold";
import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  formatDateRange,
  type DateDisplayFormat,
} from "@/lib/resume/date-display";

function plainText(text: string) {
  return parseInlineBoldSegments(text).map(({ value }) => value).join("");
}

function Emphasis({ text }: { text: string }) {
  return <strong>{plainText(text)}</strong>;
}

function Items({ items }: { items: string[] }) {
  const visible = items.filter((item) => item.trim());
  if (!visible.length) return null;
  return <ul>{visible.map((item, index) => {
    const text = plainText(item).trim();
    const label = text.match(/^[^：:；;，,:\s\n]{1,24}[：:]/)?.[0];
    return <li key={index}>{label ? <><Emphasis text={label} />{text.slice(label.length)}</> : text}</li>;
  })}</ul>;
}

/**
 * Fixed-structure campus-recruiting template. What you edit is what prints:
 * entries render in editor order, notes render where written — no implicit
 * rearranging. Structure: 教育经历 / 实习经历 / 项目经历 / 技能特长.
 */
export function ReferenceResumeContent({
  content,
  dateDisplayFormat = DEFAULT_DATE_DISPLAY_FORMAT,
}: {
  content: ResumeContent;
  dateDisplayFormat?: DateDisplayFormat;
}) {
  const { basic_info: info, education, work, project, summary, skills } = content;
  const dates = (start: string, end: string) => formatDateRange(start, end, dateDisplayFormat);
  const contacts = [
    info.phone && `电话：${info.phone}`,
    info.email && `邮箱：${info.email}`,
    info.desired_position && `意向岗位：${info.desired_position}`,
    info.target_cities && `意向城市：${info.target_cities}`,
  ].filter(Boolean);
  const extras = [
    info.location && `所在地：${info.location}`,
    info.birthday && `生日：${info.birthday}`,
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

  const advantages = plainText(summary.text).split(/\n+/).filter((line) => line.trim());
  const skillItems = skills.categories
    .map((item) => [item.label, item.items.join("，")].filter(Boolean).join("："))
    .filter(Boolean);

  return (
    <div className="reference-resume">
      <header className="reference-resume-header">
        <div>
          <h1><Emphasis text={info.name || "你的姓名"} /></h1>
          {contacts.length > 0 && <p className="reference-resume-contact">{contacts.map((item) => <span key={item}>{item}</span>)}</p>}
          {extras.length > 0 && <p className="reference-resume-contact-extra">{extras.join("；")}</p>}
        </div>
        {info.avatar.trim() && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={info.avatar} alt="" />
        )}
      </header>

      {advantages.length > 0 && (
        <section>
          <h2><Emphasis text="个人优势" /></h2>
          <div className="reference-resume-inset">
            <Items items={advantages} />
          </div>
        </section>
      )}

      {education.entries.length > 0 && (
        <section className="reference-resume-education">
          <h2><Emphasis text="教育经历" /></h2>
          {education.entries.map((entry, index) => (
            <div className="reference-resume-inset" key={index}>
              <div className="reference-resume-education-row">
                <span>{dates(entry.startDate, entry.endDate)}</span>
                <span><Emphasis text={entry.school} />{plainText([entry.schoolTag, entry.city].filter(Boolean).map((x) => ` · ${x}`).join(""))}</span>
                <span>{plainText([entry.major, entry.college].filter(Boolean).join(" · "))}</span>
                <span>{plainText([entry.degree, entry.studyType, entry.gpa && `GPA ${entry.gpa}`].filter(Boolean).join(" "))}</span>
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
            <div className="reference-resume-inset reference-resume-experience" key={index}>
              <div className="reference-resume-work-row">
                <span aria-hidden="true">▪</span>
                <Emphasis text={dates(entry.startDate, entry.endDate)} />
                <span><Emphasis text={entry.company} />{entry.location && ` · ${plainText(entry.location)}`}</span>
                <Emphasis text={entry.title} />
              </div>
              {entry.summary?.trim() && <p className="reference-resume-entry-summary">{plainText(entry.summary)}</p>}
              <Items items={entry.bullets} />
            </div>
          ))}
        </section>
      )}

      {project.entries.length > 0 && (
        <section>
          <h2><Emphasis text="项目经历" /></h2>
          {project.entries.map((entry, index) => (
            <div className="reference-resume-inset reference-resume-experience" key={index}>
              <div className="reference-resume-work-row">
                <span aria-hidden="true">▪</span>
                <Emphasis text={dates(entry.startDate, entry.endDate)} />
                <Emphasis text={entry.name} />
                <Emphasis text={entry.role} />
              </div>
              {[entry.summary, ...entry.techStack, entry.link].filter(Boolean).length > 0 && (
                <p className="reference-resume-entry-summary">{plainText([entry.summary, ...entry.techStack, entry.link].filter(Boolean).join(" · "))}</p>
              )}
              <Items items={entry.bullets} />
            </div>
          ))}
        </section>
      )}

      {skillItems.length > 0 && (
        <section>
          <h2><Emphasis text="技能特长" /></h2>
          <div className="reference-resume-inset">
            <Items items={skillItems} />
          </div>
        </section>
      )}

    </div>
  );
}
