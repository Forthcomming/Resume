import { FileX2, Copy, FolderOpen } from "lucide-react";

const PAINS = [
  {
    icon: FileX2,
    title: "上次写过，找不到",
    body: "只记得自己好像写过一版更好的，却想不起是在腾讯版、字节版，还是那天的 final 里。",
  },
  {
    icon: Copy,
    title: "这次改好，下次又重写",
    body: "为产品岗磨好的说法，下个月投类似岗位还是用不上。它跟着那份文件一起被关掉了。",
  },
  {
    icon: FolderOpen,
    title: "经历更新，文件分批过时",
    body: "实习进展补在字节版里，腾讯版还停在上周。改得越多，越不敢确定哪份才是新的。",
  },
] as const;

export function ProblemSection() {
  return (
    <section className="px-6 py-16 md:py-24">
      <div className="mx-auto max-w-content">
        <p className="text-center text-[12px] font-semibold uppercase tracking-[0.2em] text-signal">
          问题
        </p>
        <h2 data-reveal className="mt-3 text-center text-[28px] font-bold tracking-tight text-landing-ink md:text-[36px]">
          简历文件越改越多，好句子却越埋越深。
        </h2>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {PAINS.map((pain, i) => (
            <div
              key={pain.title}
              data-reveal
              style={{ transitionDelay: `${i * 110}ms` }}
              className="rounded-[18px] border border-line bg-white/60 p-6"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-red-50 text-red-400">
                <pain.icon size={17} strokeWidth={2} />
              </span>
              <h3 className="mt-3.5 text-[15px] font-semibold text-landing-ink">
                {pain.title}
              </h3>
              <p className="mt-2 text-[13px] leading-relaxed text-landing-muted">
                {pain.body}
              </p>
            </div>
          ))}
        </div>

        <p data-reveal className="mx-auto mt-12 max-w-2xl text-center text-[15px] leading-relaxed text-landing-muted md:text-[17px]">
          文件装得下一页简历，却装不好一段经历的几种说法。
        </p>
      </div>
    </section>
  );
}
