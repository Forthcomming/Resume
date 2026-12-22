"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Info, Undo2, X } from "lucide-react";
import { EditorTopBar } from "./EditorTopBar";
import { ModularExperienceSection } from "./ModularExperienceSection";
import { ResumePreview } from "./ResumePreview";
import { SectionEditorCard } from "./SectionEditorCard";
import { usePhrasingUsage } from "./hooks/usePhrasingUsage";
import { useUnlinkPhrasingConfirmation } from "./hooks/useUnlinkPhrasingConfirmation";
import { useResumePersistence } from "./hooks/useResumePersistence";
import { useResumeVersions } from "./hooks/useResumeVersions";
import { PHRASING_SECTION_IDS, collapsedSectionSummary, getEditorSectionsInOrder } from "./sections";
import type { ResumeContent } from "@/lib/resume/content";
import type { SharedSectionLibrary } from "@/lib/resume/shared-library";
import {
  DEFAULT_SECTION_LABELS,
  duplicateSectionSubVersion,
  type EntrySectionId,
  type SectionId,
  type SectionSubVersionsStore,
} from "@/lib/resume/versions";

interface ResumeEditorProps {
  id: string;
  title: string;
  initialContent: ResumeContent | null;
  initialLibrary?: SharedSectionLibrary | null;
  initialVersionStore?: SectionSubVersionsStore | null;
  serverUpdatedAt?: string | null;
}

type SwitchNotice = { message: string; undo: () => void };
type FlatSectionId = Exclude<SectionId, EntrySectionId>;

export function ResumeEditor({
  id,
  title,
  initialContent,
  initialLibrary = null,
  initialVersionStore = null,
  serverUpdatedAt = null,
}: ResumeEditorProps) {
  const persistence = useResumePersistence({
    id,
    title,
    initialContent,
    initialVersionStore,
    serverUpdatedAt,
  });
  const versions = useResumeVersions(persistence.store, persistence.setStore);
  const { usedElsewhere, refreshUsage, freshUsageOf } = usePhrasingUsage(id);
  const { requestUnlink, unlinkDialog } = useUnlinkPhrasingConfirmation(
    freshUsageOf,
    persistence.resumeTitle
  );
  const orderedSections = useMemo(
    () => getEditorSectionsInOrder(versions.sectionOrder),
    [versions.sectionOrder]
  );
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportError, setExportError] = useState("");
  const [showPreview, setShowPreview] = useState(false);
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<SwitchNotice | null>(null);
  const previewStage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 8000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const toggleExpanded = useCallback((key: string, open?: boolean) => {
    setExpandedKey((current) => ((open ?? current !== key) ? key : null));
  }, []);
  const announceSwitch = useCallback((message: string, undo: () => void) => setNotice({ message, undo }), []);

  const handleExportPdf = useCallback(async () => {
    if (exportingPdf) return;
    setExportingPdf(true);
    setExportError("");
    try {
      // A hidden preview on a narrow screen has no usable layout to measure.
      flushSync(() => setShowPreview(true));
      const stage = previewStage.current;
      if (!stage) throw new Error("预览还没准备好，请稍后再下载 PDF");
      await document.fonts.ready;
      await Promise.allSettled(
        Array.from(stage.querySelectorAll<HTMLImageElement>("[data-resume-print-page] img"), (image) => image.decode())
      );
      // Let the preview's ResizeObserver apply the final font and image sizes.
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      });
      const { downloadPreviewPdf } = await import("@/lib/resume/download-preview-pdf");
      await downloadPreviewPdf(stage, persistence.resumeTitle || "简历");
    } catch (error) {
      setExportError(error instanceof Error ? error.message : "下载 PDF 失败，请稍后重试");
    } finally {
      setExportingPdf(false);
    }
  }, [exportingPdf, persistence.resumeTitle]);

  const store = persistence.store;
  if (!store) {
    return (
      <div className="flex h-dvh items-center justify-center bg-fog-soft text-ink-muted">
        加载中...
      </div>
    );
  }

  return (
    <div className="resume-editor-shell flex h-dvh flex-col bg-fog-soft">
      <EditorTopBar
        title={persistence.resumeTitle}
        saveState={persistence.saveState}
        onTitleChange={persistence.updateResumeTitle}
        onExportPdf={handleExportPdf}
        exportingPdf={exportingPdf}
        onRetrySave={persistence.retrySave}
      />
      {exportError ? (
        <p role="alert" className="no-print shrink-0 bg-red-50 px-4 py-2 text-center text-sm text-red-700">
          {exportError}
        </p>
      ) : null}

      <div role="group" aria-label="简历视图" className="no-print flex shrink-0 gap-1 border-b border-ink-soft/10 bg-white/70 px-3 py-2 lg:hidden">
        {[{ label: "编辑", preview: false, id: "resume-edit-pane" }, { label: "预览", preview: true, id: "resume-preview-pane" }].map(({ label, preview, id }) => (
          <button
            key={id}
            type="button"
            aria-pressed={showPreview === preview}
            aria-controls={id}
            onClick={() => setShowPreview(preview)}
            className="flex-1 rounded-lg px-3 py-2 text-sm font-medium text-ink-muted aria-pressed:bg-white aria-pressed:text-ink aria-pressed:shadow-sm"
          >
            {label}
          </button>
        ))}
      </div>

      <div className="resume-editor-main flex min-h-0 flex-1">
        <div id="resume-edit-pane" className={`${showPreview ? "hidden lg:flex" : "flex"} no-print relative w-full min-w-0 flex-col border-r border-line bg-[#FBFAFE] lg:w-[46%]`}>
          <div className="min-h-0 flex-1 space-y-3 overflow-auto p-3 sm:p-5">
            <p className="flex items-start gap-2 rounded-xl bg-signal-soft px-3 py-2.5 text-[12px] leading-relaxed text-ink-soft">
              <Info size={14} className="mt-px shrink-0 text-signal" />
              <span>编辑内容自动保存，右侧预览就是最终导出的 PDF 效果。</span>
            </p>
            {orderedSections.map((section, index) => {
              const sectionId = section.id as SectionId;
              if (sectionId === "work" || sectionId === "project") {
                return (
                  <ModularExperienceSection
                    key={sectionId}
                    sectionId={sectionId}
                    title={versions.getDisplayTitle(sectionId)}
                    defaultTitle={DEFAULT_SECTION_LABELS[sectionId]}
                    store={store}
                    initialLibrary={initialLibrary}
                    updateStore={versions.updateStore}
                    dateDisplayFormat={versions.dateDisplayFormat}
                    onDateDisplayFormatChange={versions.updateDateDisplayFormat}
                    expandedKey={expandedKey}
                    onToggleExpanded={toggleExpanded}
                    usedElsewhere={usedElsewhere}
                    refreshUsage={refreshUsage}
                    freshUsageOf={freshUsageOf}
                    resumeTitle={persistence.resumeTitle}
                    onSwitched={announceSwitch}
                  />
                );
              }

              const flatId = sectionId as FlatSectionId;
              const sectionVersions = versions.getVersions(flatId);
              const activeId = versions.getActiveVersionId(flatId);
              const activeName = sectionVersions.find((version) => version.id === activeId)?.name ?? "";
              const displayTitle = versions.getDisplayTitle(flatId);
              const content = versions.getSectionCardContent(flatId);
              const usageOf = (versionId: string) => usedElsewhere({ sectionId: flatId, versionId });
              const usedBy = usageOf(activeId);
              const switchBack = (previous: string) => () => versions.setActiveVersion(flatId, previous);

              return (
                <SectionEditorCard
                  key={section.id}
                  section={section}
                  displayTitle={displayTitle}
                  defaultTitle={DEFAULT_SECTION_LABELS[flatId]}
                  content={content}
                  onChange={(next) => versions.updateSection(flatId, next)}
                  summary={collapsedSectionSummary(flatId, content)}
                  expanded={expandedKey === flatId}
                  onToggleExpanded={() => toggleExpanded(flatId)}
                  hasPhrasing={PHRASING_SECTION_IDS.has(flatId)}
                  versions={sectionVersions}
                  activeVersionId={activeId}
                  usedBy={usedBy}
                  onActiveVersionChange={(versionId) => {
                    versions.setActiveVersion(flatId, versionId);
                    announceSwitch(
                      `「${displayTitle}」已换成「${sectionVersions.find((version) => version.id === versionId)?.name ?? ""}」`,
                      switchBack(activeId)
                    );
                  }}
                  usageOf={usageOf}
                  refreshUsage={refreshUsage}
                  onUnlink={() => {
                    requestUnlink({
                      target: { sectionId: flatId, versionId: activeId },
                      activeName,
                      existingNames: sectionVersions.map((version) => version.name),
                      initialUsedBy: usedBy,
                      onConfirm: (name) => {
                        versions.updateStore((value) => duplicateSectionSubVersion(value, flatId, activeId, name));
                        announceSwitch(`已取消共用，当前简历改用「${name}」`, switchBack(activeId));
                      },
                    });
                  }}
                  onCreateSubVersion={(name) => versions.createVersion(flatId, name)}
                  onRenameSubVersion={(versionId, name) => versions.renameVersion(flatId, versionId, name)}
                  onDuplicateSubVersion={(versionId) => versions.duplicateVersion(flatId, versionId)}
                  onDeleteSubVersion={(versionId) => {
                    const result = versions.deleteVersion(flatId, versionId);
                    return result.ok ? null : result.reason;
                  }}
                  deleteBlockedReason={(version) => {
                    const users = usageOf(version.id);
                    return users.length ? `「${version.name}」正被${users.map(({ title: name }) => `「${name}」`).join("、")}使用，不能删除。请先在那些简历切换到其他写法。` : null;
                  }}
                  dateDisplayFormat={versions.dateDisplayFormat}
                  onDateDisplayFormatChange={versions.updateDateDisplayFormat}
                />
              );
            })}
          </div>

          {notice ? (
            <div role="status" className="pointer-events-auto absolute inset-x-3 bottom-3 flex items-center gap-2 rounded-2xl bg-ink px-4 py-2.5 text-[12px] text-white shadow-lg sm:inset-x-5">
              <span className="min-w-0 flex-1 truncate">{notice.message}</span>
              <button
                type="button"
                onClick={() => {
                  notice.undo();
                  setNotice(null);
                }}
                className="flex shrink-0 items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 font-medium hover:bg-white/25"
              >
                <Undo2 size={12} />撤销
              </button>
              <button type="button" aria-label="关闭提示" onClick={() => setNotice(null)} className="shrink-0 rounded-full p-1 text-white/70 hover:text-white">
                <X size={12} />
              </button>
            </div>
          ) : null}
        </div>

        <div ref={previewStage} id="resume-preview-pane" className={`${showPreview ? "block" : "hidden lg:block"} resume-print-stage desk-grid w-full min-w-0 overflow-y-auto overflow-x-hidden px-3 py-4 [scrollbar-gutter:stable] lg:flex-1 lg:px-10 print:block`}>
          <ResumePreview
            referenceLayout
            title={persistence.resumeTitle}
            content={versions.composedContent}
            sectionOrder={versions.sectionOrder}
            sectionTitles={store.sectionTitles}
            dateDisplayFormat={versions.dateDisplayFormat}
          />
        </div>
      </div>
      {unlinkDialog}
    </div>
  );
}
