"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, X } from "lucide-react";

export type Job = { companyName: string; jobTitle: string; jobDescription: string };

export function JobDialog({ initial, onClose, onBack, onSubmit, loading, error, retry, reset }: {
  initial?: Job;
  onClose: () => void;
  onBack?: () => void;
  onSubmit: (job: Job) => void;
  loading?: boolean;
  error?: string;
  retry?: () => void;
  reset?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [company, setCompany] = useState(initial?.companyName ?? "");
  const [title, setTitle] = useState(initial?.jobTitle ?? "");
  const [jd, setJd] = useState(initial?.jobDescription ?? "");
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  const field = "glass-control mt-1.5 w-full rounded-[10px] px-3.5 text-sm font-normal text-ink outline-none placeholder:text-ink-muted focus:ring-2 focus:ring-signal/20";
  return (
    <dialog ref={ref} aria-labelledby="job-title" onCancel={onClose}
      onClick={e => { e.stopPropagation(); if (e.target === ref.current) onClose(); }}
      className="m-auto max-h-[92dvh] w-[calc(100%-2rem)] max-w-[540px] rounded-panel bg-white text-ink backdrop:bg-ink/40 backdrop:backdrop-blur-sm">
      <form className="space-y-5 p-5 text-[13px] font-medium sm:p-7" onSubmit={e => {
        e.preventDefault();
        if (!loading && !retry && title.trim() && jd.trim().length >= 80) {
          onSubmit({ companyName: company.trim(), jobTitle: title.trim(), jobDescription: jd.trim() });
        }
      }}>
        <div className="flex items-center gap-2">
          {onBack && <button type="button" aria-label="返回" onClick={onBack}><ChevronLeft size={18} /></button>}
          <h2 id="job-title" className="text-xl font-semibold tracking-tight">{initial ? "修改岗位" : "按 JD 定制"}</h2>
          <button type="button" aria-label="关闭" className="ml-auto rounded-lg p-1.5 text-ink-muted hover:bg-fog-soft" onClick={onClose}><X size={17} /></button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label>公司（选填）<input className={`${field} h-11`} value={company} onChange={e => setCompany(e.target.value)} placeholder="例如：字节跳动" /></label>
          <label>岗位<input required className={`${field} h-11`} value={title} onChange={e => setTitle(e.target.value)} placeholder="例如：产品经理" /></label>
        </div>
        <label className="block">岗位描述（JD）
          <textarea className={`${field} resize-none py-3 leading-relaxed`} value={jd} rows={7} onChange={e => setJd(e.target.value)} placeholder="粘贴完整的岗位描述（至少 80 字）" />
        </label>
        {reset && <p className="text-ink-muted">重新定制会替换当前草稿，包括手动修改。</p>}
        {error && <p role="alert" className="text-red-700">{error}</p>}
        {retry ? <button type="button" className="text-signal" onClick={retry}>经历库加载失败，点击重试</button> :
          <button type="submit" disabled={loading || !title.trim() || jd.trim().length < 80}
            className="h-11 w-full rounded-lg bg-signal text-sm text-white shadow-sm hover:bg-signal-deep disabled:opacity-40">
            {loading ? "正在读取经历…" : initial ? "重新定制" : "开始定制"}
          </button>}
      </form>
    </dialog>
  );
}
