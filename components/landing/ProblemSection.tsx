import { FileX2, Copy, FolderOpen } from "lucide-react";

const PAINS = [
  {
    icon: Copy,
    title: "同一段实习,改写无数遍",
    body: "投产品岗写「需求」,投运营岗写「增长」。你复制出一份新文件,从头再改一遍——然后下个岗位再来一遍。",
  },
  {
    icon: FileX2,
    title: "改完这版,那版又旧了",
    body: "腾讯版刚改好,字节版还停在上周。经历的最新进展,永远追不上你手里的文件数量。",
  },
  {
    icon: FolderOpen,
    title: "文件夹里的简历灾难",
    body: "简历_v3_final_真的final.docx。三个月后回看,没人知道哪份投过哪里、哪份才是最新的。",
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
          投 10 个岗位,
          <br className="sm:hidden" />
          要改几遍简历?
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
          问题不在你改得不够勤——在于所有工具都把
          <span className="font-semibold text-landing-ink">「经历」</span>和
          <span className="font-semibold text-landing-ink">「简历」</span>
          混成了同一份文档。
        </p>
      </div>
    </section>
  );
}
