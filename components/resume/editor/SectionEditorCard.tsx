"use client";

import { useState } from "react";
import { ChevronRight, Settings2 } from "lucide-react";
import clsx from "clsx";
import type { EditorSection } from "./sections";
import { SectionForm } from "./forms/SectionForms";
import type { ResumeContent } from "@/lib/resume/content";
import type { SectionSubVersion } from "@/lib/resume/versions";
import type { DateDisplayFormat } from "@/lib/resume/date-display";
import { SectionVersionModal } from "./SectionVersionModal";
import { PhrasingSharedNotice, PhrasingSwitcher, SharedBadge } from "./Phrasing";

interface SectionEditorCardProps {
  section: EditorSection;
  displayTitle: string;
  defaultTitle: string;
  content: ResumeContent;
  onChange: (next: ResumeContent) => void;
  summary: string;
  expanded: boolean;
  onToggleExpanded: () => void;
  /** Basic info and education keep a single phrasing, so no phrasing controls. */
  hasPhrasing: boolean;
  versions: SectionSubVersion[];
  activeVersionId: string;
  usedBy: { id: string; title: string }[];
  usageOf: (versionId: string) => { id: string; title: string }[];
  /** Re-pulls cross-resume usage data; fired when the management modal opens. */
  refreshUsage: () => Promise<unknown>;
  onActiveVersionChange: (versionId: string) => void;
  onUnlink: () => void;
  onCreateSubVersion: (name: string) => void;
  onRenameSubVersion: (versionId: string, name: string) => void;
  onDuplicateSubVersion: (versionId: string) => void;
  onDeleteSubVersion: (versionId: string) => string | null | void;
  deleteBlockedReason: (version: SectionSubVersion) => string | null;
  dateDisplayFormat?: DateDisplayFormat;
  onDateDisplayFormatChange?: (format: DateDisplayFormat) => void;
}

export function SectionEditorCard({
  section,
  displayTitle,
  defaultTitle,
  content,
  onChange,
  summary,
  expanded,
  onToggleExpanded,
  hasPhrasing,
  versions,
  activeVersionId,
  usedBy,
  usageOf,
  refreshUsage,
  onActiveVersionChange,
  onUnlink,
  onCreateSubVersion,
  onRenameSubVersion,
  onDuplicateSubVersion,
  onDeleteSubVersion,
  deleteBlockedReason,
  dateDisplayFormat,
  onDateDisplayFormatChange,
}: SectionEditorCardProps) {
  const Icon = section.icon;
  const [versionPanelOpen, setVersionPanelOpen] = useState(false);
  const bodyId = `section-body-${section.id}`;
  const shared = usedBy.length > 0;
  const showSwitcher = hasPhrasing && (versions.length > 1 || shared);

  const openManage = () => {
    void refreshUsage();
    setVersionPanelOpen(true);
  };

  return (
    <div className={clsx("glass-panel overflow-hidden rounded-2xl transition-[box-shadow]", expanded && "shadow-card-hover ring-1 ring-signal/60")}>
      <div className="flex flex-wrap items-center gap-2 px-3 py-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-signal-soft text-signal">
          <Icon size={15} strokeWidth={2} />
        </span>

        <span className="text-[13px] font-semibold text-ink">{defaultTitle}</span>

        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={bodyId}
          onClick={onToggleExpanded}
          className="flex min-w-0 flex-1 items-center gap-1.5 rounded-xl px-2 py-1.5 text-left text-[12px] text-ink-muted hover:bg-fog-soft/60 hover:text-ink"
        >
          <span className="min-w-0 flex-1 truncate">{expanded ? "收起" : summary}</span>
          <ChevronRight size={14} className={clsx("shrink-0 transition-transform", expanded && "rotate-90")} />
        </button>

        {showSwitcher ? (
          <PhrasingSwitcher
            label={displayTitle}
            versions={versions}
            activeVersionId={activeVersionId}
            onSelect={onActiveVersionChange}
            onManage={openManage}
          />
        ) : null}
        {hasPhrasing ? <SharedBadge usedBy={usedBy} /> : null}
      </div>

      {hasPhrasing ? (
        <SectionVersionModal
          open={versionPanelOpen}
          sectionTitle={displayTitle}
          versions={versions}
          activeVersionId={activeVersionId}
          onActiveVersionChange={onActiveVersionChange}
          onCreateSubVersion={onCreateSubVersion}
          onRenameSubVersion={onRenameSubVersion}
          onDuplicateSubVersion={onDuplicateSubVersion}
          onDeleteSubVersion={onDeleteSubVersion}
          deleteBlockedReason={deleteBlockedReason}
          usageOf={usageOf}
          onClose={() => setVersionPanelOpen(false)}
        />
      ) : null}

      {expanded ? (
        <div id={bodyId} className="border-t border-fog-soft/80 px-5 py-5">
          {hasPhrasing && shared ? (
            <div className="mb-3 rounded-xl bg-amber-50/60 px-3 py-2">
              <PhrasingSharedNotice usedBy={usedBy} onUnlink={onUnlink} />
            </div>
          ) : null}
          {hasPhrasing && !shared && versions.length === 1 ? (
            <div className="mb-3 flex justify-end">
              <button
                type="button"
                onClick={openManage}
                className="flex items-center gap-1 rounded-full px-2 py-1 text-[11px] text-ink-muted transition-colors hover:bg-fog-soft hover:text-ink"
              >
                <Settings2 size={12} />
                写法管理…
              </button>
            </div>
          ) : null}
          <SectionForm
            sectionId={section.id as keyof ResumeContent}
            content={content}
            onChange={onChange}
            dateDisplayFormat={dateDisplayFormat}
            onDateDisplayFormatChange={onDateDisplayFormatChange}
          />
        </div>
      ) : null}
    </div>
  );
}
