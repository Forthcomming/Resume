"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  UploadCloud,
  PencilLine,
  X,
  ChevronLeft,
  Upload,
  Loader2,
  Sparkles,
  AlertTriangle,
} from "lucide-react";
import clsx from "clsx";
import {
  saveLocalResumeContent,
  saveLocalResumeWorkspace,
  upsertLocalResume,
} from "@/lib/resume/local-storage";
import { emptyResumeContent } from "@/lib/resume/content";
import { emptyResumeAssemblyConfig, mergeSharedLibraryPreferIncoming, type SharedSectionLibrary } from "@/lib/resume/shared-library";
import { readLocalSharedLibrary, saveResumeAssemblyConfig, writeLocalSharedLibrary } from "@/lib/resume/shared-library-storage";
import { readExperienceLibrary } from "@/app/experiences/actions";
import { listExperiences } from "@/lib/resume/experience-library";
import { buildScratchResumeWorkspace } from "@/lib/resume/scratch-resume";
import { buildJdSource } from "@/lib/resume/jd-source";
import { defaultTailoredResumeTitle } from "@/lib/resume/tailoring";
import { isCloudSyncEnabled } from "@/lib/storage/mode";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { formatDateRange } from "@/lib/resume/date-display";
import { initSectionSubVersionsStore } from "@/lib/resume/versions";

interface NewResumeDialogProps {
  open: boolean;
  onClose: () => void;
}

type Step =
  | "choose"
  | "upload"
  | "scratch"
  | "tailor"
  | "uploading"
  | "parsing"
  | "error";

interface OptionCardProps {
  icon: typeof UploadCloud;
  title: string;
  description: string;
  onClick: () => void;
}

function OptionCard({ icon: Icon, title, description, onClick }: OptionCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="solid-panel flex flex-col rounded-card p-5 text-left transition-shadow hover:shadow-card-hover"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-signal/10 text-signal">
        <Icon size={18} strokeWidth={2} />
      </span>
      <h3 className="mt-3.5 text-[14px] font-medium text-ink">{title}</h3>
      <p className="mt-1 text-[12px] leading-relaxed text-ink-muted">
        {description}
      </p>
    </button>
  );
}

const MAX_SIZE = 10 * 1024 * 1024; // 10MB
const ACCEPT = ".pdf,.docx";

export function NewResumeDialog({ open, onClose }: NewResumeDialogProps) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("choose");
  const [dragActive, setDragActive] = useState(false);
  const [title, setTitle] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [library, setLibrary] = useState<SharedSectionLibrary | null>(null);
  const experiences = library ? listExperiences(library) : [];
  const [picked, setPicked] = useState<string[]>([]);
  const [jdCompany, setJdCompany] = useState("");
  const [jdJob, setJdJob] = useState("");
  const [jdText, setJdText] = useState("");
  const [libraryState, setLibraryState] = useState<"loading" | "ready" | "error">("loading");
  const [reload, setReload] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  const isProcessing = step === "uploading" || step === "parsing";

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  // Reset to the first step whenever the dialog is reopened.
  useEffect(() => {
    if (open) {
      setStep("choose");
      setDragActive(false);
      setTitle("");
      setErrorMsg("");
      setPicked([]);
      setJdCompany("");
      setJdJob("");
      setJdText("");
    }
  }, [open]);

  useEffect(() => {
    if (open) {
      let cancelled = false;
      setLibraryState("loading");
      const local = readLocalSharedLibrary();
      setLibrary(local);
      void readExperienceLibrary()
        .then((cloud) => {
          if (cancelled) return;
          if (!cloud && isCloudSyncEnabled() && isSupabaseConfigured) {
            setLibraryState("error");
            return;
          }
          if (cloud) setLibrary(mergeSharedLibraryPreferIncoming(cloud, readLocalSharedLibrary()));
          setLibraryState("ready");
        })
        .catch(() => { if (!cancelled) setLibraryState("error"); });
      return () => { cancelled = true; };
    }
  }, [open, reload]);

  if (!open) return null;

  const handleFiles = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    if (file.size > MAX_SIZE) {
      setErrorMsg("文件过大，最大支持 10MB");
      setStep("error");
      return;
    }

    setStep("uploading");

    const formData = new FormData();
    formData.append("file", file);

    // Most of the wait is server-side extraction + LLM parsing, so flip the
    // copy to "parsing" shortly after the request starts.
    const toParsing = setTimeout(() => setStep("parsing"), 700);

    try {
      const res = await fetch("/api/resume/parse", {
        method: "POST",
        body: formData,
      });
      clearTimeout(toParsing);
      setStep("parsing");

      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data?.error || "识别失败，请稍后重试");
        setStep("error");
        return;
      }

      const { id, title: parsedTitle, content, persisted } = data;
      const finalTitle = parsedTitle || "导入的简历";

      if (!persisted) {
        try {
          saveLocalResumeWorkspace(id, finalTitle, content, initSectionSubVersionsStore(content));
        } catch {
          setErrorMsg("简历已识别，但无法保存在此浏览器。请检查浏览器存储空间后重试。");
          setStep("error");
          return;
        }
      }

      onClose();
      router.push(
        `/resume/${id}?title=${encodeURIComponent(finalTitle)}`
      );
    } catch {
      clearTimeout(toParsing);
      setErrorMsg("网络异常，请检查连接后重试");
      setStep("error");
    }
  };

  const startTailorCreate = () => {
    const job = jdJob.trim();
    const jd = jdText.trim();
    if (!job || jd.length < 80 || !library || libraryState !== "ready") return;
    const company = jdCompany.trim();
    const name = defaultTailoredResumeTitle(company, job);

    const id = crypto.randomUUID();
    try {
      const { store } = buildJdSource(library);
      sessionStorage.setItem(`jd-prefill:${id}`, JSON.stringify({
        companyName: company, jobTitle: job, jobDescription: jd, store,
      }));
    } catch {
      setErrorMsg("无法暂存定制素材，请检查浏览器存储空间后重试");
      return;
    }

    onClose();
    router.push(`/resume/${id}/tailor?draft=1&title=${encodeURIComponent(name)}`);
  };

  const startScratch = () => {
    const name = title.trim();
    if (!name) {
      titleRef.current?.focus();
      return;
    }

    const id = crypto.randomUUID();
    try {
      const picks = experiences.filter((entry) => picked.includes(entry.id)).map(({ section, id: entryId }) => ({ section, id: entryId }));
      const workspace = library ? buildScratchResumeWorkspace(library, picks) : null;
      if (workspace && (picks.length || workspace.copiedSections.length)) writeLocalSharedLibrary(workspace.library);
      saveResumeAssemblyConfig(id, workspace?.assembly ?? emptyResumeAssemblyConfig());
      saveLocalResumeContent(id, workspace?.content ?? emptyResumeContent());
      upsertLocalResume({ id, title: name });
    } catch {
      /* ignore quota errors */
    }

    onClose();
    router.push(`/resume/${id}?title=${encodeURIComponent(name)}`);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/40 px-6 backdrop-blur-sm"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="开始新的简历"
        onClick={(e) => e.stopPropagation()}
        className="glass-panel relative w-full max-w-[540px] rounded-panel p-7"
      >
        {!isProcessing && (
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="absolute right-5 top-5 flex h-7 w-7 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-white/60 hover:text-ink"
          >
            <X size={16} strokeWidth={2} />
          </button>
        )}

        {step === "choose" && (
          <>
            <h2 className="text-[20px] font-semibold tracking-tight text-ink">
              开始新的简历
            </h2>

            <div className="mt-6 grid grid-cols-2 gap-4">
              <OptionCard
                icon={UploadCloud}
                title="上传已有简历"
                description="PDF / DOCX"
                onClick={() => setStep("upload")}
              />
              <OptionCard
                icon={PencilLine}
                title="从零创建"
                description="空白模板"
                onClick={() => setStep("scratch")}
              />
              <OptionCard
                icon={Sparkles}
                title="按 JD 定制"
                description="粘贴岗位描述，AI 按岗组装"
                onClick={() => setStep("tailor")}
              />
            </div>
          </>
        )}

        {step === "upload" && (
          <>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStep("choose")}
                aria-label="返回"
                className="flex h-7 w-7 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-white/60 hover:text-ink"
              >
                <ChevronLeft size={18} strokeWidth={2} />
              </button>
              <h2 className="text-[20px] font-semibold tracking-tight text-ink">
                上传已有简历
              </h2>
            </div>

            <div
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setDragActive(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                handleFiles(e.dataTransfer.files);
              }}
              className={clsx(
                "glass-control mt-5 flex cursor-pointer flex-col items-center justify-center gap-3 rounded-panel border-2 border-dashed px-6 py-10 text-center transition-colors",
                dragActive
                  ? "border-signal bg-signal/5"
                  : "hover:border-signal/40 hover:bg-white/40"
              )}
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-[12px] bg-ink/5 text-ink-soft">
                <Upload size={20} strokeWidth={2} />
              </span>
              <p className="text-[14px] font-semibold text-ink">
                拖拽文件到此处，或点击上传
              </p>
              <p className="text-[12px] text-ink-muted">
                支持 PDF、DOCX，最大 10MB
              </p>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  inputRef.current?.click();
                }}
                className="mt-1 rounded-full bg-signal px-5 py-2 text-[13px] font-medium text-white shadow-sm transition-opacity hover:opacity-90"
              >
                选择文件
              </button>

              <input
                ref={inputRef}
                type="file"
                accept={ACCEPT}
                className="hidden"
                onChange={(e) => handleFiles(e.target.files)}
              />
            </div>
          </>
        )}

        {step === "scratch" && (
          <>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStep("choose")}
                aria-label="返回"
                className="flex h-7 w-7 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-white/60 hover:text-ink"
              >
                <ChevronLeft size={18} strokeWidth={2} />
              </button>
              <h2 className="text-[20px] font-semibold tracking-tight text-ink">
                从零创建
              </h2>
            </div>

            <div className="mt-5">
              <label
                htmlFor="resume-title"
                className="block text-[14px] font-semibold text-ink"
              >
                简历名称
              </label>
              <input
                id="resume-title"
                ref={titleRef}
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") startScratch();
                }}
                placeholder="例如：字节跳动·产品经理"
                className="glass-control mt-3 h-11 w-full rounded-[10px] px-3.5 text-[13px] text-ink outline-none placeholder:text-ink-muted focus:ring-2 focus:ring-signal/20"
              />
              <p className="mt-2 text-[12px] text-ink-muted">
                会自动带入最近一次填写的基本信息和教育经历（如有）；在新简历里修改不会影响其他简历。
              </p>

              {experiences.length > 0 ? (
                <fieldset className="mt-5">
                  <legend className="text-[14px] font-semibold text-ink">带入已有经历（可选）</legend>
                  <p className="mt-1 text-[12px] text-ink-muted">勾选的经历会和其他简历共用，改一处，处处同步。</p>
                  <div className="mt-2 max-h-48 space-y-1 overflow-auto rounded-[10px] border border-ink-soft/10 bg-white/50 p-2">
                    {experiences.map((entry) => (
                      <label key={entry.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-[13px] text-ink hover:bg-white">
                        <input
                          type="checkbox"
                          checked={picked.includes(entry.id)}
                          onChange={(e) => setPicked((current) => (e.target.checked ? [...current, entry.id] : current.filter((item) => item !== entry.id)))}
                        />
                        <span className="min-w-0 flex-1 truncate">{entry.label || entry.versions.at(-1)?.role || "未命名经历"}</span>
                        <span className="shrink-0 text-[11px] text-ink-muted">{[entry.section === "work" ? "工作" : "项目", formatDateRange(entry.startDate, entry.endDate)].filter(Boolean).join(" · ")}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ) : null}

              <button
                type="button"
                onClick={startScratch}
                disabled={title.trim().length === 0}
                className="mt-4 h-11 w-full rounded-lg bg-signal text-[14px] font-medium text-white shadow-sm transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:bg-signal/40 disabled:shadow-none disabled:hover:opacity-100"
              >
                开始编辑
              </button>
            </div>
          </>
        )}

        {step === "tailor" && (
          <>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStep("choose")}
                aria-label="返回"
                className="flex h-7 w-7 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-white/60 hover:text-ink"
              >
                <ChevronLeft size={18} strokeWidth={2} />
              </button>
              <h2 className="text-[20px] font-semibold tracking-tight text-ink">
                按 JD 定制
              </h2>
            </div>

            <div className="mt-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-[13px] font-medium text-ink-soft">
                  公司（选填）
                  <input
                    type="text"
                    value={jdCompany}
                    onChange={(e) => setJdCompany(e.target.value)}
                    placeholder="例如：字节跳动"
                    className="glass-control mt-1.5 h-11 w-full rounded-[10px] px-3.5 text-[13px] text-ink outline-none placeholder:text-ink-muted focus:ring-2 focus:ring-signal/20"
                  />
                </label>
                <label className="block text-[13px] font-medium text-ink-soft">
                  岗位
                  <input
                    type="text"
                    value={jdJob}
                    onChange={(e) => setJdJob(e.target.value)}
                    placeholder="例如：产品经理"
                    className="glass-control mt-1.5 h-11 w-full rounded-[10px] px-3.5 text-[13px] text-ink outline-none placeholder:text-ink-muted focus:ring-2 focus:ring-signal/20"
                  />
                </label>
              </div>
              <label className="block text-[13px] font-medium text-ink-soft">
                岗位描述（JD）
                <textarea
                  value={jdText}
                  onChange={(e) => setJdText(e.target.value)}
                  rows={7}
                  placeholder="粘贴完整的岗位描述（至少 80 字）"
                  className="glass-control mt-1.5 w-full resize-none rounded-[10px] px-3.5 py-3 text-[13px] leading-relaxed text-ink outline-none placeholder:text-ink-muted focus:ring-2 focus:ring-signal/20"
                />
              </label>

              {libraryState === "error" ? (
                <button type="button" onClick={() => setReload(n => n + 1)} className="text-sm text-red-700">经历库加载失败，点击重试</button>
              ) : errorMsg ? <p role="alert" className="text-sm text-red-700">{errorMsg}</p> : null}
              <button
                type="button"
                onClick={startTailorCreate}
                disabled={libraryState !== "ready" || !jdJob.trim() || jdText.trim().length < 80}
                className="h-11 w-full rounded-lg bg-signal text-[14px] font-medium text-white shadow-sm transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:bg-signal/40 disabled:shadow-none disabled:hover:opacity-100"
              >
                {libraryState === "loading" ? "正在读取经历…" : "开始定制"}
              </button>
            </div>
          </>
        )}

        {step === "uploading" && (
          <div className="flex flex-col items-center justify-center gap-4 px-6 py-10 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-[14px] bg-signal/10 text-signal">
              <Loader2 size={26} strokeWidth={2} className="animate-spin" />
            </span>
            <p className="text-[15px] font-semibold text-ink">上传中...</p>
          </div>
        )}

        {step === "parsing" && (
          <div className="flex flex-col items-center justify-center gap-4 px-6 py-10 text-center">
            <span className="flex h-14 w-14 animate-pulse items-center justify-center rounded-[14px] bg-accent-ai/15 text-accent-ai">
              <Sparkles size={26} strokeWidth={2} />
            </span>
            <p className="text-[15px] font-semibold text-ink">
              正在识别简历内容…
            </p>
          </div>
        )}

        {step === "error" && (
          <div className="flex flex-col items-center justify-center gap-4 px-6 py-9 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-[14px] bg-red-50 text-red-500">
              <AlertTriangle size={26} strokeWidth={2} />
            </span>
            <p className="text-[15px] font-semibold text-ink">识别未成功</p>
            <p className="max-w-[360px] text-[13px] leading-relaxed text-ink-muted">
              {errorMsg || "识别失败，请稍后重试"}
            </p>
            <div className="mt-1 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setErrorMsg("");
                  setStep("upload");
                }}
                className="rounded-full bg-signal px-5 py-2 text-[13px] font-medium text-white shadow-sm transition-opacity hover:opacity-90"
              >
                重新上传
              </button>
              <button
                type="button"
                onClick={() => {
                  setErrorMsg("");
                  setStep("choose");
                }}
                className="rounded-full px-4 py-2 text-[13px] font-medium text-ink-soft transition-colors hover:bg-white/60"
              >
                返回
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
