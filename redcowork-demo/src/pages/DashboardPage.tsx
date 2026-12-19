import { useEffect, useMemo, useRef, useState } from "react";
import { FileText, MoreHorizontal, Pencil, Plus, RotateCcw, Search, Sparkles, Trash2, Upload, X } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Brand } from "@/components/shared/Brand";
import { resumeRepository, type DemoResumeRecord } from "@/lib/demo/repository";
import { sampleResumeContent } from "@/lib/demo/sample";
import { importResumeFile } from "@/lib/import/browser-import";

function NewResumeDialog({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);

  const openRecord = (record: DemoResumeRecord) => { onClose(); navigate(`/resume/${record.id}`); };
  const createBlank = () => {
    if (!title.trim()) return;
    openRecord(resumeRepository.create({ title }));
  };
  const loadSample = () => openRecord(resumeRepository.create({ title: "杨俐燕 · AI 产品经理（副本）", tags: ["演示样例"], content: sampleResumeContent }));
  const upload = async (file?: File) => {
    if (!file) return;
    setBusy(true); setError(""); setWarnings([]);
    try {
      const result = await importResumeFile(file);
      setWarnings(result.warnings);
      const record = resumeRepository.create({ title: result.title, tags: ["本地导入"], content: result.content });
      window.setTimeout(() => openRecord(record), result.warnings.length ? 900 : 200);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "导入失败，请重试");
    } finally { setBusy(false); }
  };

  return <div className="fixed inset-0 z-50 grid place-items-center bg-ink/45 p-4 backdrop-blur-sm" onMouseDown={onClose}>
    <div role="dialog" aria-modal="true" aria-labelledby="new-resume-title" className="glass-panel relative w-full max-w-xl rounded-[24px] p-6" onMouseDown={(event) => event.stopPropagation()}>
      <button onClick={onClose} className="absolute right-5 top-5 rounded-full p-2 text-ink-muted hover:bg-white"><X size={16} /></button>
      <h2 id="new-resume-title" className="text-xl font-semibold text-ink">开始一份简历</h2><p className="mt-1 text-[13px] text-ink-muted">所有内容仅保存在当前浏览器。</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <button onClick={loadSample} className="rounded-2xl bg-accent-ai/10 p-5 text-left ring-1 ring-accent-ai/20 hover:bg-accent-ai/15"><Sparkles className="text-accent-ai" size={20} /><p className="mt-4 text-sm font-semibold text-ink">加载完整示例</p><p className="mt-1 text-xs leading-5 text-ink-muted">最适合快速体验 AI、JD 检查与导出闭环。</p></button>
        <button onClick={() => inputRef.current?.click()} disabled={busy} className="rounded-2xl bg-white/70 p-5 text-left ring-1 ring-ink/10 hover:bg-white"><Upload className="text-ink-soft" size={20} /><p className="mt-4 text-sm font-semibold text-ink">{busy ? "正在本地解析…" : "上传 PDF / DOCX"}</p><p className="mt-1 text-xs leading-5 text-ink-muted">文件不离开浏览器，支持 10MB 以内文本型文档。</p></button>
        <input ref={inputRef} hidden type="file" accept=".pdf,.docx" onChange={(event) => void upload(event.target.files?.[0])} />
      </div>
      <div className="mt-5 border-t border-ink/5 pt-5"><label className="text-xs font-medium text-ink-soft">或从空白开始</label><div className="mt-2 flex gap-2"><input value={title} onChange={(event) => setTitle(event.target.value)} onKeyDown={(event) => event.key === "Enter" && createBlank()} placeholder="例如：增长产品经理 · 秋招版" className="glass-control h-11 min-w-0 flex-1 rounded-xl px-3 text-sm outline-none"/><button onClick={createBlank} disabled={!title.trim()} className="rounded-xl bg-ink px-5 text-sm font-medium text-white disabled:opacity-40">创建</button></div></div>
      {error && <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
      {warnings.length > 0 && <p className="mt-4 rounded-xl bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-800">{warnings.join(" ")}</p>}
    </div>
  </div>;
}

export function DashboardPage() {
  const navigate = useNavigate();
  const [records, setRecords] = useState(() => resumeRepository.list());
  const [query, setQuery] = useState("");
  const [dialog, setDialog] = useState(false);
  const [menuId, setMenuId] = useState<string | null>(null);
  useEffect(() => resumeRepository.subscribe(() => setRecords(resumeRepository.list())), []);
  const filtered = useMemo(() => records.filter((record) => `${record.title} ${record.tags.join(" ")}`.toLowerCase().includes(query.toLowerCase())), [records, query]);
  const rename = (record: DemoResumeRecord) => { const value = window.prompt("修改简历名称", record.title); if (value !== null) resumeRepository.rename(record.id, value); setMenuId(null); };
  const remove = (record: DemoResumeRecord) => { if (window.confirm(`确定删除“${record.title}”？`)) resumeRepository.remove(record.id); setMenuId(null); };
  const reset = () => { if (window.confirm("重置后将清除当前浏览器中的 Demo 数据，确定继续？")) { const record = resumeRepository.resetDemo(); navigate(`/resume/${record.id}`); } };

  return <div className="min-h-[100dvh]">
    <header className="glass-surface sticky top-0 z-20"><div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4"><Brand /><div className="flex items-center gap-2"><button onClick={reset} className="hidden items-center gap-1.5 rounded-full px-3 py-2 text-xs text-ink-muted hover:bg-white sm:flex"><RotateCcw size={14}/>重置演示</button><Link to="/" className="rounded-full px-3 py-2 text-xs text-ink-muted hover:bg-white">产品介绍</Link></div></div></header>
    <main className="mx-auto max-w-5xl px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><span className="rounded-full bg-accent-ai/10 px-3 py-1 text-[11px] font-medium text-accent-ai">离线 Demo</span><h1 className="mt-3 text-2xl font-semibold tracking-tight text-ink">我的简历</h1><p className="mt-1 text-sm text-ink-muted">共 {records.length} 份 · 自动保存在当前浏览器</p></div><button onClick={() => setDialog(true)} className="flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white shadow-card"><Plus size={16}/>新建简历</button></div>
      <div className="relative mt-8 max-w-md"><Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" size={16}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索简历名称或标签" className="glass-control h-11 w-full rounded-xl pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-ink/5"/></div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{filtered.map((record) => <div key={record.id} className="group relative glass-panel rounded-card p-5 transition hover:-translate-y-0.5 hover:shadow-glass-hover"><Link to={`/resume/${record.id}`} className="block"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-white"><FileText size={16}/></span><h2 className="mt-4 pr-8 text-sm font-semibold text-ink">{record.title}</h2><div className="mt-3 flex flex-wrap gap-1.5">{record.tags.map((tag) => <span key={tag} className="rounded-md bg-ink/5 px-2 py-1 text-[10px] text-ink-soft">{tag}</span>)}</div><p className="mt-8 text-[11px] text-ink-muted">更新于 {new Date(record.updatedAt).toLocaleDateString("zh-CN")}</p></Link><button onClick={() => setMenuId(menuId === record.id ? null : record.id)} className="absolute right-3 top-3 rounded-lg p-2 text-ink-muted hover:bg-white"><MoreHorizontal size={16}/></button>{menuId === record.id && <div className="absolute right-3 top-12 z-10 w-28 overflow-hidden rounded-xl bg-white py-1 shadow-card ring-1 ring-ink/5"><button onClick={() => rename(record)} className="flex w-full items-center gap-2 px-3 py-2 text-xs text-ink hover:bg-fog-soft"><Pencil size={13}/>重命名</button><button onClick={() => remove(record)} className="flex w-full items-center gap-2 px-3 py-2 text-xs text-red-600 hover:bg-red-50"><Trash2 size={13}/>删除</button></div>}</div>)}</div>
      {filtered.length === 0 && <div className="mt-10 rounded-2xl border border-dashed border-ink/15 p-10 text-center text-sm text-ink-muted">没有找到匹配的简历</div>}
    </main>
    {dialog && <NewResumeDialog onClose={() => setDialog(false)} />}
  </div>;
}
