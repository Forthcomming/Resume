"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { createTailoredResumeAction } from "@/app/resume/[id]/actions";
import { requestAIEdit } from "@/lib/ai/client-edit";
import { requestJdAdaptationPlan } from "@/lib/ai/client-jd-plan";
import { changeDecision, finalDraft, isolateDraft, startDraft, targetKey, type Draft, type Rewrite } from "@/lib/resume/jd-draft";
import { isLocalNewer, jdSnapshot, resolveJdSource } from "@/lib/resume/jd-source";
import { readLocalResumeContent, readLocalResumeIndex, saveLocalResumeWorkspace } from "@/lib/resume/local-storage";
import { splitStoreToLibraryAndAssembly, type SharedSectionLibrary } from "@/lib/resume/shared-library";
import { readLocalSharedLibrary, readProjectedLocalStore, readResumeAssemblyConfig } from "@/lib/resume/shared-library-storage";
import { createWorkspaceFingerprint, defaultTailoredResumeTitle } from "@/lib/resume/tailoring";
import { composeFromSectionSubVersions as compose, parseSectionSubVersionsStore, type SectionSubVersionsStore as Store } from "@/lib/resume/versions";
import type { JdAdaptationPlan } from "@/types/jd-tailoring";
import { EditorSurface } from "../editor/ResumeEditor";
import { JobDialog, type Job } from "./JobDialog";
import { TailorRecords, previewTarget } from "./TailorRecords";

type Props = {
  resumeId: string;
  sourceTitle: string;
  initialLibrary: SharedSectionLibrary | null;
  initialVersionStore: Store | null;
  serverUpdatedAt: string | null;
  draft: boolean;
};

function localSource(id: string, title: string) {
  const assembly = readResumeAssemblyConfig(id);
  const legacy = !assembly && readProjectedLocalStore(id);
  const { store } = legacy ? jdSnapshot(legacy) : resolveJdSource(id, {
    content: readLocalResumeContent(id), library: readLocalSharedLibrary(), assembly,
  });
  return { store, title, cloud: false };
}

function readSource(props: Props, prefill?: Job & { store?: unknown }) {
  const { resumeId, sourceTitle, initialVersionStore, serverUpdatedAt } = props;
  if (props.draft) {
    const store = parseSectionSubVersionsStore(prefill?.store);
    if (!store) throw new Error("定制草稿已过期");
    return { store, title: sourceTitle, cloud: false };
  }
  const local = readLocalResumeIndex().find(r => r.id === resumeId);
  if (initialVersionStore && !isLocalNewer(local?.updatedAt, serverUpdatedAt)) {
    return { store: initialVersionStore, title: sourceTitle, cloud: true };
  }
  return localSource(resumeId, local?.title ?? sourceTitle);
}

export function TailorWorkspace(props: Props) {
  const [session, setSession] = useState<{ source: ReturnType<typeof readSource>; job?: Job }>();
  const [error, setError] = useState("");
  const key = `jd-prefill:${props.resumeId}`;
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(key);
      const prefill = raw ? JSON.parse(raw) : undefined;
      const job = prefill && { companyName: prefill.companyName, jobTitle: prefill.jobTitle, jobDescription: prefill.jobDescription };
      setSession({ source: readSource(props, prefill), job });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "无法读取定制素材");
    }
  }, [key, props]);
  if (!session) return (
    <div className="desk-grid flex h-dvh flex-col items-center justify-center gap-4 text-sm text-ink-muted">
      {error ? <>{error}<Link href="/dashboard" className="text-signal">返回我的简历</Link></> : <Loader2 className="animate-spin" />}
    </div>
  );
  return <DraftEditor key={key} {...session} id={props.resumeId} library={props.initialLibrary}
    fromLibrary={props.draft} storageKey={key} />;
}

function DraftEditor({ source, job: initialJob, id, library, fromLibrary, storageKey }: {
  source: ReturnType<typeof readSource>;
  job?: Job;
  id: string;
  library: SharedSectionLibrary | null;
  fromLibrary: boolean;
  storageKey: string;
}) {
  const router = useRouter();
  const [job, setJob] = useState(initialJob);
  const [dialog, setDialog] = useState(!initialJob);
  const [title, setTitle] = useState(source.title);
  const [draft, setDraft] = useState<Draft>();
  const [plan, setPlan] = useState<JdAdaptationPlan>();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [retrying, setRetrying] = useState("");
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [before, setBefore] = useState(false);
  const [expanded, setExpanded] = useState("");
  const started = useRef(false);
  const store = draft?.store ?? source.store;
  const busy = loading || saving || !!retrying;

  async function analyze(next: Job) {
    if (busy) return;
    setDialog(false);
    setLoading(true);
    setError("");
    setEditing(false);
    setBefore(false);
    setExpanded("");
    setJob(next);
    setTitle(defaultTailoredResumeTitle(next.companyName, next.jobTitle));
    setDraft(undefined);
    setPlan(undefined);
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({
        ...next, store: fromLibrary ? source.store : undefined,
      }));
      const result = await requestJdAdaptationPlan({
        ...next, title: source.title, content: compose(source.store), versionStore: source.store,
      });
      const nextDraft = startDraft(source.store, source.title, result);
      setPlan(result);
      setDraft(nextDraft);
      if (nextDraft.actions.length) setExpanded(targetKey(nextDraft.actions[0]));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "定制失败，请重试");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (started.current || !initialJob) return;
    started.current = true;
    void analyze(initialJob);
    // Only the initial session handoff auto-starts; subsequent jobs use the dialog.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialJob]);

  async function retry(action: Rewrite) {
    if (busy || !draft) return;
    const entry = source.store.entrySections[action.sectionId].entries[action.entryId];
    const version = entry.versions.find(v => v.id === action.versionId);
    if (!version) return;
    setRetrying(action.id);
    setError("");
    try {
      const result = await requestAIEdit({
        scope: "bullet", sectionId: action.sectionId, entryId: action.entryId,
        entryVersionId: action.versionId, bulletIndex: action.bulletIndex,
      }, { entries: [version.content] },
      `针对${job?.jobTitle}岗位重新改写这条经历。目标：${action.reason}。不要重复「${action.suggested}」，只使用原文已有事实与数据。`);
      const suggested = result.suggested as { entries?: { bullets?: string[] }[] } | null;
      const text = suggested?.entries?.[0]?.bullets?.[action.bulletIndex]?.trim();
      if (!text || text === action.original || text === action.suggested) throw new Error("没有生成新的表达，请重试");
      setDraft(current => current && changeDecision(current, source.store, action, text));
      setBefore(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "重新生成失败");
    } finally {
      setRetrying("");
    }
  }

  async function create() {
    if (!plan || !draft || busy) return;
    if (before) {
      setBefore(false);
      return;
    }
    setSaving(true);
    setError("");
    try {
      const output = finalDraft(draft, source.store);
      let newId: string;
      if (source.cloud) {
        const result = await createTailoredResumeAction({
          sourceResumeId: id, outputTitle: title, draft: output, fingerprint: plan.sourceFingerprint,
        });
        if (!result.ok || !result.id) throw new Error(result.error || "创建失败，请重试");
        newId = result.id;
      } else {
        if (!fromLibrary) {
          const latest = localSource(id, readLocalResumeIndex().find(r => r.id === id)?.title ?? source.title);
          if (createWorkspaceFingerprint(latest.title, compose(latest.store), latest.store) !== plan.sourceFingerprint) {
            throw new Error("原简历已更新，请刷新后重新定制");
          }
        }
        const isolated = isolateDraft(output, readLocalSharedLibrary());
        newId = fromLibrary ? id : crypto.randomUUID();
        saveLocalResumeWorkspace(newId, title, compose(isolated), isolated);
      }
      sessionStorage.removeItem(storageKey);
      router.replace(`/resume/${newId}?title=${encodeURIComponent(title)}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "创建失败，请重试");
      setSaving(false);
    }
  }

  function locate(key: string) {
    const action = draft?.actions.find(a => previewTarget(a, before ? source.store : store) === key);
    if (!action) return false;
    setEditing(false);
    setExpanded(targetKey(action));
    requestAnimationFrame(() => document.getElementById(`record-${targetKey(action)}`)?.scrollIntoView({ block: "nearest" }));
    return true;
  }

  return (
    <>
      <EditorSurface id={id} initialLibrary={library ?? splitStoreToLibraryAndAssembly(source.store).library}
        persistence={{
          store, resumeTitle: title,
          updateResumeTitle: async value => { setTitle(value); },
          setStore: update => {
            setBefore(false);
            setDraft(current => {
              if (!current || saving) return current;
              const next = typeof update === "function" ? update(current.store) : update;
              return next ? { ...current, store: next } : current;
            });
          },
        }}
        tailoring={{
          busy: saving, onLocate: locate, before: before ? compose(source.store) : null,
          toolbar: <>
            <button disabled={busy} onClick={() => setDialog(true)} className="rounded-lg px-2 py-2 text-[13px] text-ink-soft hover:bg-white disabled:opacity-50">修改岗位</button>
            <button disabled={!draft || busy} onClick={create} className="flex items-center gap-1 rounded-lg bg-signal px-3 py-2 text-[13px] font-medium text-white shadow-sm hover:bg-signal-deep disabled:opacity-50">
              {saving && <Loader2 size={14} className="animate-spin" />}{saving ? "创建中…" : before ? "返回定制版" : "创建简历"}
            </button>
          </>,
          tabs: <div className="shrink-0">
            <div className="flex gap-6 border-b border-line px-5">
              {["AI 定制记录", "编辑简历"].map((label, i) => (
                <button key={label} aria-pressed={editing === !!i} disabled={!!i && (!draft || busy)}
                  onClick={() => { setEditing(!!i); setBefore(false); }}
                  className="flex items-center gap-1.5 border-b-2 border-transparent py-4 text-sm font-medium text-ink-muted aria-pressed:border-signal aria-pressed:text-signal disabled:opacity-50">
                  {!i && <Sparkles size={15} />}{label}
                </button>
              ))}
            </div>
            {error && <div role="alert" className="m-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
              {error} {!draft && job && <button className="ml-2 underline" onClick={() => analyze(job)}>重新分析</button>}
            </div>}
          </div>,
          comparison: draft && <div className="sticky top-0 z-10 mx-auto flex w-fit rounded-full border border-line bg-white p-1 shadow-glass">
            {["定制前", "定制后"].map((label, i) => (
              <button key={label} aria-pressed={before === !i} onClick={() => setBefore(!i)}
                className="rounded-full px-4 py-1.5 text-xs font-medium text-ink-muted aria-pressed:bg-signal-soft aria-pressed:text-signal">{label}</button>
            ))}
          </div>,
          records: !editing && <TailorRecords draft={draft} plan={plan} source={source.store} loading={loading}
            expanded={expanded} setExpanded={setExpanded} setBefore={setBefore} retrying={retrying} retry={retry}
            toggle={action => {
              setBefore(false);
              setDraft(current => current && changeDecision(current, source.store, action));
            }} />,
        }}
      />
      {dialog && <JobDialog initial={job} reset={!!draft} onSubmit={analyze}
        onClose={() => job ? setDialog(false) : router.replace("/dashboard")} />}
    </>
  );
}
