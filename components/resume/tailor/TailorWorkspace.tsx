"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  CircleDashed,
  FilePlus2,
  Loader2,
  RefreshCw,
  Sparkles,
  Target,
} from "lucide-react";
import clsx from "clsx";
import { createTailoredResumeAction } from "@/app/resume/[id]/actions";
import { requestAIEdit } from "@/lib/ai/client-edit";
import { requestJdAdaptationPlan } from "@/lib/ai/client-jd-plan";
import type { ResumeContent } from "@/lib/resume/content";
import {
  readLocalResumeContent,
  readLocalResumeIndex,
  saveLocalResumeWorkspace,
} from "@/lib/resume/local-storage";
import { readProjectedLocalStore, readResumeAssemblyConfig, readLocalSharedLibrary } from "@/lib/resume/shared-library-storage";
import { isLocalNewer, jdSnapshot, resolveJdSource } from "@/lib/resume/jd-source";
import { buildTailoredWorkspace } from "@/lib/resume/tailored-copy";
import { defaultTailoredResumeTitle, selectCompatibleActions } from "@/lib/resume/tailoring";
import {
  DEFAULT_SECTION_LABELS,
  parseSectionSubVersionsStore,
  type SectionSubVersionsStore,
} from "@/lib/resume/versions";
import type {
  JdAdaptationPlan,
  JdRecommendationAction,
  SelectedTailoringActions,
} from "@/types/jd-tailoring";

interface TailorWorkspaceProps {
  resumeId: string;
  sourceTitle: string;
  initialContent: ResumeContent | null;
  initialVersionStore: SectionSubVersionsStore | null;
  serverUpdatedAt: string | null;
  draft: boolean;
}

const MIN_JOB_DESCRIPTION_LENGTH = 80;

const COVERAGE_STYLE = {
  covered: { label: "已覆盖", className: "bg-emerald-50 text-emerald-700" },
  weak: { label: "可加强", className: "bg-amber-50 text-amber-700" },
  missing: { label: "暂无证据", className: "bg-slate-100 text-slate-600" },
} as const;

function getSuggestedBullet(
  suggested: unknown,
  action: Extract<JdRecommendationAction, { type: "rewrite_entry_bullet" }>
): string | null {
  if (!suggested || typeof suggested !== "object") return null;
  const entries = (suggested as { entries?: unknown }).entries;
  if (!Array.isArray(entries)) return null;
  const entry = entries[0] as
    | { bullets?: unknown; notes?: unknown }
    | undefined;
  const items = Array.isArray(entry?.bullets)
    ? entry.bullets
    : Array.isArray(entry?.notes)
      ? entry.notes
      : null;
  const value = items?.[action.bulletIndex];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export function TailorWorkspace({
  resumeId,
  sourceTitle: initialTitle,
  initialContent,
  initialVersionStore,
  serverUpdatedAt,
  draft,
}: TailorWorkspaceProps) {
  const router = useRouter();
  const [content, setContent] = useState(initialContent);
  const [store, setStore] = useState(initialVersionStore);
  const [sourceTitle, setSourceTitle] = useState(initialTitle);
  const [cloudBacked, setCloudBacked] = useState(Boolean(initialVersionStore));
  const [hydrated, setHydrated] = useState(false);
  const [companyName, setCompanyName] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [plan, setPlan] = useState<JdAdaptationPlan | null>(null);
  const [selected, setSelected] = useState<SelectedTailoringActions>({
    actionIds: [],
  });
  const [outputTitle, setOutputTitle] = useState("");
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (draft) return;
    try {
      const local = readLocalResumeIndex().find(entry => entry.id === resumeId);
      if (initialVersionStore && !isLocalNewer(local?.updatedAt, serverUpdatedAt)) return;
      const localContent = readLocalResumeContent(resumeId);
      const assembly = readResumeAssemblyConfig(resumeId);
      const legacy = !assembly && readProjectedLocalStore(resumeId);
      if (!localContent && !assembly && !legacy) return;
      const snapshot = legacy ? jdSnapshot(legacy) : resolveJdSource(resumeId, {
        content: localContent, assembly, library: readLocalSharedLibrary(),
      });
      setContent(snapshot.content);
      setStore(snapshot.store);
      setSourceTitle(local?.title ?? initialTitle);
      setCloudBacked(false);
    } catch {
      setContent(null);
      setStore(null);
    } finally {
      setHydrated(true);
    }
  }, [draft, initialTitle, initialVersionStore, resumeId, serverUpdatedAt]);

  const selectableActions = useMemo(() => plan?.actions ?? [], [plan]);
  const selectedCount = selected.actionIds.length;

  const generatePlan = async (overrides?: { companyName?: string; jobTitle?: string; jobDescription?: string }) => {
    if (!content || !store || loading) return;
    const company = overrides?.companyName ?? companyName;
    const job = overrides?.jobTitle ?? jobTitle;
    const jd = overrides?.jobDescription ?? jobDescription;
    if (!job.trim()) {
      setError("请填写目标岗位");
      return;
    }
    if (jd.trim().length < MIN_JOB_DESCRIPTION_LENGTH) {
      setError(`请粘贴至少 ${MIN_JOB_DESCRIPTION_LENGTH} 字的岗位描述`);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const result = await requestJdAdaptationPlan({
        title: sourceTitle,
        content,
        versionStore: store,
        companyName: company,
        jobTitle: job,
        jobDescription: jd,
      });
      setPlan(result);
      setSelected({
        actionIds: selectCompatibleActions([
          ...result.actions.filter(action => action.type === "switch_entry_version"),
          ...result.actions.filter(action => action.type !== "switch_entry_version" &&
            (action.type !== "set_entry_enabled" || action.enabled)),
        ]),
      });
      setOutputTitle(defaultTailoredResumeTitle(company, job));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "生成方案失败，请重试");
    } finally {
      setLoading(false);
    }
  };

  // Creation flow ("按 JD 定制" from the dashboard) stashes the pasted JD in
  // sessionStorage; retain the draft until the user creates the final resume.
  const autoStartRef = useRef<{ companyName: string; jobTitle: string; jobDescription: string } | null>(null);
  const [prefilled, setPrefilled] = useState(false);
  const [showInput, setShowInput] = useState(false);
  useEffect(() => {
    if (!draft) return;
    try {
      const raw = sessionStorage.getItem(`jd-prefill:${resumeId}`);
      if (!raw) return;
      const prefill = JSON.parse(raw) as { store: unknown; companyName?: string; jobTitle?: string; jobDescription?: string };
      const parsed = parseSectionSubVersionsStore(prefill.store);
      if (!parsed) return;
      const snapshot = jdSnapshot(parsed);
      setStore(snapshot.store);
      setContent(snapshot.content);
      const company = prefill.companyName ?? "";
      const job = prefill.jobTitle ?? "";
      const jd = prefill.jobDescription ?? "";
      if (company) setCompanyName(company);
      if (job) setJobTitle(job);
      if (jd) setJobDescription(jd);
      if (job.trim() && jd.trim()) {
        autoStartRef.current = { companyName: company, jobTitle: job, jobDescription: jd };
        setPrefilled(true);
      }
    } catch {
      setStore(null);
    } finally {
      setHydrated(true);
    }
  }, [draft, resumeId]);

  useEffect(() => {
    if (!hydrated || !content || !store || loading || plan) return;
    const pending = autoStartRef.current;
    if (!pending) return;
    autoStartRef.current = null;
    void generatePlan(pending);
    // generatePlan is re-created every render; the ref guard makes re-runs no-ops.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, content, store, loading, plan]);

  const toggleAction = (action: JdRecommendationAction) => {
    setSelected((current) => {
      if (current.actionIds.includes(action.id)) {
        return { actionIds: current.actionIds.filter((id) => id !== action.id) };
      }
      const retained = selectableActions.filter(item => current.actionIds.includes(item.id));
      return { actionIds: selectCompatibleActions([action, ...retained]) };
    });
  };

  const retryRewrite = async (
    action: Extract<JdRecommendationAction, { type: "rewrite_entry_bullet" }>
  ) => {
    if (!store || retryingId) return;
    const entry = store.entrySections[action.sectionId].entries[action.entryId];
    const version = entry?.versions.find(
      (item) => item.id === action.versionId
    );
    if (!entry || !version) return;
    setRetryingId(action.id);
    setError("");
    try {
      const result = await requestAIEdit(
        {
          scope: "bullet",
          sectionId: action.sectionId,
          entryId: action.entryId,
          entryVersionId: action.versionId,
          bulletIndex: action.bulletIndex,
        },
        { entries: [{ ...version.content }] },
        `针对${jobTitle}岗位重新改写这条经历。目标：${action.reason}。只使用原文已有事实与数据，不得虚构。`
      );
      const suggestion = getSuggestedBullet(result.suggested, action);
      if (!suggestion) throw new Error("AI 未返回有效要点");
      setPlan((current) =>
        current
          ? {
              ...current,
              actions: current.actions.map((item) =>
                item.id === action.id && item.type === "rewrite_entry_bullet"
                  ? { ...item, suggested: suggestion }
                  : item
              ),
            }
          : current
      );
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "重新生成失败");
    } finally {
      setRetryingId(null);
    }
  };

  const createCopy = async () => {
    if (!content || !store || !plan || creating) return;
    if (!outputTitle.trim()) {
      setError("请填写新简历名称");
      return;
    }
    setCreating(true);
    setError("");
    try {
      let newId: string;
      if (cloudBacked) {
        const result = await createTailoredResumeAction({
          sourceResumeId: resumeId,
          plan,
          selected,
          outputTitle,
        });
        if (!result.ok || !result.id) {
          throw new Error(result.error ?? "创建定制简历失败");
        }
        newId = result.id;
      } else {
        const tailored = buildTailoredWorkspace({
          sourceTitle,
          sourceContent: content,
          sourceStore: store,
          expectedFingerprint: plan.sourceFingerprint,
          plan,
          selected,
          outputTitle,
        });
        newId = draft ? resumeId : crypto.randomUUID();
        saveLocalResumeWorkspace(
          newId,
          tailored.title,
          tailored.content,
          tailored.versionStore
        );
      }
      const href = `/resume/${newId}?title=${encodeURIComponent(outputTitle.trim())}`;
      if (draft) {
        sessionStorage.removeItem(`jd-prefill:${resumeId}`);
        router.replace(href);
      } else router.push(href);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "创建定制简历失败");
      setCreating(false);
    }
  };

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-ink-muted">
        <Loader2 className="mr-2 animate-spin" size={16} /> 正在读取简历…
      </div>
    );
  }

  if (!content || !store) {
    return (
      <div className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-6 text-center">
        <CircleDashed size={30} className="text-ink-muted" />
        <h1 className="mt-4 text-xl font-semibold text-ink">未找到简历内容</h1>
        <Link href={draft ? "/dashboard" : `/resume/${resumeId}`} className="mt-5 rounded-full bg-ink px-5 py-2.5 text-sm text-white">
          {draft ? "返回我的简历" : "返回编辑器"}
        </Link>
      </div>
    );
  }

  return (
    <main className="min-h-screen pb-28">
      <header className="sticky top-0 z-20 border-b border-white/60 bg-[#edf3f9]/85 backdrop-blur-xl">
        <div className="relative mx-auto flex h-16 max-w-6xl items-center px-5">
          <Link
            href={draft ? "/dashboard" : `/resume/${resumeId}?title=${encodeURIComponent(sourceTitle)}`}
            aria-label={draft ? "返回我的简历" : "返回简历编辑器"}
            className="flex h-9 w-9 items-center justify-center rounded-full text-ink-muted transition hover:bg-white/60 hover:text-ink"
          >
            <ArrowLeft size={16} />
          </Link>
          <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 text-center">
            <p className="text-sm font-semibold text-ink">按岗位定制简历</p>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-8">
        {!plan ? (
          prefilled && !showInput ? (
          <section className="mx-auto flex max-w-xl flex-col items-center justify-center px-6 py-24 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-[14px] bg-accent-ai/15 text-accent-ai">
              {loading ? <Loader2 size={26} className="animate-spin" /> : <Sparkles size={26} />}
            </span>
            <h1 className="mt-5 text-xl font-semibold text-ink">{companyName ? `${companyName} · ` : ""}{jobTitle}</h1>
            {error ? (
              <>
                <p role="alert" className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
                <div className="mt-4 flex items-center gap-3">
                  <button type="button" onClick={() => void generatePlan()} className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#26384a]">重新分析</button>
                  <button type="button" onClick={() => setShowInput(true)} className="rounded-full px-4 py-2.5 text-sm font-medium text-ink-soft transition-colors hover:bg-white/60">修改岗位信息</button>
                </div>
              </>
            ) : (
              <>
                <p className="mt-3 text-sm text-ink-muted">正在分析岗位要求与经历证据…</p>
                <button type="button" onClick={() => setShowInput(true)} className="mt-4 text-xs text-ink-muted underline-offset-2 hover:underline">修改岗位信息</button>
              </>
            )}
          </section>
          ) : (
          <section className="mx-auto max-w-3xl">
            <div className="mb-7 text-center">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-ink text-white shadow-lg shadow-slate-400/30">
                <Target size={20} />
              </span>
              <h1 className="mt-4 text-2xl font-semibold tracking-tight text-ink">这次投递，需要突出什么？</h1>
            </div>
            <div className="glass-panel space-y-5 rounded-3xl p-6 sm:p-8">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-2 text-sm font-medium text-ink">
                  公司名称 <span className="font-normal text-ink-muted">（选填）</span>
                  <input value={companyName} onChange={(event) => setCompanyName(event.target.value)} placeholder="如：字节跳动" className="glass-control mt-2 h-11 w-full rounded-xl px-4 font-normal outline-none focus:ring-2 focus:ring-ink/10" />
                </label>
                <label className="space-y-2 text-sm font-medium text-ink">
                  目标岗位
                  <input value={jobTitle} onChange={(event) => setJobTitle(event.target.value)} placeholder="如：AI 产品经理" className="glass-control mt-2 h-11 w-full rounded-xl px-4 font-normal outline-none focus:ring-2 focus:ring-ink/10" />
                </label>
              </div>
              <div className="space-y-2">
                <label htmlFor="job-description" className="block text-sm font-medium text-ink">岗位描述</label>
                <textarea id="job-description" aria-describedby="job-description-hint" value={jobDescription} onChange={(event) => setJobDescription(event.target.value)} rows={8} placeholder="粘贴招聘信息中的岗位职责和任职要求" className="glass-control w-full resize-y rounded-2xl px-4 py-3 text-sm leading-relaxed outline-none focus:ring-2 focus:ring-ink/10" />
                <div className="flex flex-wrap justify-between gap-x-3 text-xs text-ink-muted">
                  <p id="job-description-hint">至少 {MIN_JOB_DESCRIPTION_LENGTH} 字</p>
                  <span className="tabular-nums">已输入 {jobDescription.trim().length} 字</span>
                </div>
              </div>
              {error ? <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}
              <button type="button" onClick={() => void generatePlan()} disabled={loading} className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-ink text-sm font-semibold text-white transition hover:bg-[#26384a] disabled:opacity-60">
                {loading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                {loading ? "正在梳理岗位要求与经历证据…" : "生成适配方案"}
              </button>
            </div>
          </section>
          )
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-[1fr_320px]">
            <div className="space-y-6">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">适配方案</p>
                  <h1 className="mt-1 text-2xl font-semibold text-ink">{plan.companyName ? `${plan.companyName} · ` : ""}{plan.jobTitle}</h1>
                </div>
                <button type="button" onClick={() => { setPlan(null); setError(""); setShowInput(true); }} className="text-sm text-ink-muted hover:text-ink">修改岗位信息</button>
              </div>

              <section className="glass-panel rounded-3xl p-5 sm:p-6">
                <div className="mb-4 flex items-center gap-2"><Target size={17} /><h2 className="font-semibold text-ink">1. 岗位重点与经历证据</h2></div>
                <div className="space-y-3">
                  {plan.requirements.map((requirement) => {
                    const coverage = COVERAGE_STYLE[requirement.coverage];
                    const evidence = plan.evidence.filter((item) => item.requirementId === requirement.id);
                    return (
                      <article key={requirement.id} className="rounded-2xl border border-ink-soft/10 bg-white/65 p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div><h3 className="text-sm font-semibold text-ink">{requirement.title}</h3><p className="mt-1 text-xs leading-relaxed text-ink-muted">岗位描述原文：“{requirement.jdQuote}”</p></div>
                          <span className={clsx("shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium", coverage.className)}>{coverage.label}</span>
                        </div>
                        {evidence.length ? (
                          <div className="mt-3 space-y-2 border-t border-ink-soft/10 pt-3">
                            {evidence.map((item) => <div key={item.id} className="flex gap-2 text-xs leading-relaxed"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-600" /><p><span className="font-medium text-ink">{DEFAULT_SECTION_LABELS[item.sectionId]}{item.source === "entry" ? ` · ${item.entryLabel}` : ""} · {item.versionName}</span><span className="text-ink-muted">：{item.text}</span></p></div>)}
                          </div>
                        ) : <p className="mt-3 border-t border-ink-soft/10 pt-3 text-xs text-ink-muted">当前简历中没有足够证据；不会建议凭空补写。</p>}
                      </article>
                    );
                  })}
                </div>
              </section>

              <section className="glass-panel rounded-3xl p-5 sm:p-6">
                <div className="mb-4 flex items-center gap-2"><Sparkles size={17} /><h2 className="font-semibold text-ink">2. 推荐动作</h2></div>
                {selectableActions.length ? <div className="space-y-3">{selectableActions.map((action) => {
                  const checked = selected.actionIds.includes(action.id);
                  const entry = "entryId" in action ? store.entrySections[action.sectionId].entries[action.entryId] : null;
                  const activeContent = (entry?.versions.find((v) => v.id === entry.activeVersionId) ?? entry?.versions[0])?.content;
                  const label = activeContent ? ("company" in activeContent ? activeContent.company : "school" in activeContent ? activeContent.school : activeContent.name) : "";
                  const isRewrite = action.type === "rewrite_entry_bullet";
                  const title = action.type === "set_entry_enabled"
                    ? `${action.enabled ? "启用" : "隐藏"}经历「${label || "未命名经历"}」`
                    : action.type === "switch_entry_version"
                      ? `切换「${label || "未命名经历"}」的写法`
                      : action.type === "switch_section_version"
                        ? `切换${DEFAULT_SECTION_LABELS[action.sectionId]}写法`
                        : `改写${DEFAULT_SECTION_LABELS[action.sectionId]}要点`;
                  return (
                    <article key={action.id} className={clsx("rounded-2xl border p-4 transition", checked ? "border-ink/20 bg-white/80" : "border-ink-soft/10 bg-white/35")}>
                      <div className="flex items-start gap-3">
                        <button type="button" onClick={() => toggleAction(action)} className={clsx("mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border", checked ? "border-ink bg-ink text-white" : "border-ink-soft/30 bg-white")} aria-label={checked ? "取消此调整" : "选择此调整"}>{checked ? <Check size={13} /> : null}</button>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-3"><p className="text-sm font-semibold text-ink">{title}</p>{action.type === "rewrite_entry_bullet" ? <button type="button" onClick={() => void retryRewrite(action)} disabled={Boolean(retryingId)} className="flex items-center gap-1 text-xs text-ink-muted hover:text-ink disabled:opacity-50"><RefreshCw size={12} className={retryingId === action.id ? "animate-spin" : ""} />换一个</button> : null}</div>
                          {action.type === "switch_entry_version" ? <div className="mt-2 flex items-center gap-2 text-xs text-ink-muted"><span className="rounded-lg bg-slate-100 px-2 py-1">当前写法</span><ArrowRight size={13} /><span className="rounded-lg bg-blue-50 px-2 py-1 font-medium text-blue-700">{entry?.versions.find((item) => item.id === action.toVersionId)?.name ?? "推荐写法"}</span></div> : null}
                          {action.type === "switch_section_version" ? <div className="mt-2 flex items-center gap-2 text-xs text-ink-muted"><span className="rounded-lg bg-slate-100 px-2 py-1">当前写法</span><ArrowRight size={13} /><span className="rounded-lg bg-blue-50 px-2 py-1 font-medium text-blue-700">{store.sections[action.sectionId].versions.find((item) => item.id === action.toVersionId)?.name ?? "推荐写法"}</span></div> : null}
                          {isRewrite && "original" in action ? <div className="mt-3 grid gap-2"><div className="rounded-xl bg-red-50/70 px-3 py-2 text-xs leading-relaxed text-slate-600"><span className="mr-2 font-medium text-red-600">原</span>{action.original}</div><div className="rounded-xl bg-emerald-50/80 px-3 py-2 text-xs leading-relaxed text-slate-700"><span className="mr-2 font-medium text-emerald-700">新</span>{action.suggested}</div></div> : null}
                          <p className="mt-2 text-xs leading-relaxed text-ink-muted">{action.reason}</p>
                        </div>
                      </div>
                    </article>
                  );
                })}</div> : <p className="rounded-2xl bg-white/60 p-4 text-sm text-ink-muted">当前简历已能支撑主要要求，暂无必须调整的内容。</p>}
              </section>
              {error ? <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}
            </div>

            <aside className="glass-panel sticky top-24 rounded-3xl p-5">
              <FilePlus2 size={20} className="text-ink" />
              <h2 className="mt-3 font-semibold text-ink">生成新的简历副本</h2>
              <label className="mt-5 block text-xs font-medium text-ink">新简历名称<input value={outputTitle} onChange={(event) => setOutputTitle(event.target.value)} className="glass-control mt-2 h-10 w-full rounded-xl px-3 text-sm outline-none focus:ring-2 focus:ring-ink/10" /></label>
              <div className="mt-4 rounded-2xl bg-white/55 p-3 text-xs text-ink-muted"><div className="flex justify-between"><span>推荐调整</span><span>{selectableActions.length} 项</span></div><div className="mt-2 flex justify-between font-medium text-ink"><span>将应用</span><span>{selectedCount} 项</span></div></div>
              <button type="button" onClick={() => void createCopy()} disabled={creating} className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-ink text-sm font-semibold text-white hover:bg-[#26384a] disabled:opacity-60">{creating ? <Loader2 size={15} className="animate-spin" /> : <FilePlus2 size={15} />}{creating ? "正在创建…" : "创建定制版"}</button>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
