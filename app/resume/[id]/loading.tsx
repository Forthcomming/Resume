export default function ResumeEditorLoading() {
  return (
    <div className="flex h-dvh flex-col bg-fog-soft" aria-busy="true" aria-label="正在打开简历">
      <div className="flex h-14 shrink-0 items-center gap-3 border-b border-line bg-white px-5">
        <div className="h-7 w-7 rounded-lg bg-signal/80" />
        <div className="h-4 w-32 animate-pulse rounded bg-fog" />
      </div>
      <div className="flex min-h-0 flex-1">
        <div className="w-full space-y-3 border-r border-line bg-[#FAFAFB] p-5 lg:w-[46%]">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="h-14 animate-pulse rounded-xl border border-line bg-white" />
          ))}
        </div>
        <div className="desk-grid hidden flex-1 p-10 lg:block">
          <div className="mx-auto aspect-[210/297] max-w-[640px] rounded-[3px] bg-white shadow-paper" />
        </div>
      </div>
    </div>
  );
}
