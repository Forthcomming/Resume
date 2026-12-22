import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { SectionEditorCard } from "./SectionEditorCard";
import { ModularExperienceSection } from "./ModularExperienceSection";
import { EDITOR_SECTIONS } from "./sections";
import { emptyResumeContent } from "@/lib/resume/content";
import { DEFAULT_DATE_DISPLAY_FORMAT } from "@/lib/resume/date-display";
import { addEntryModule, initSectionSubVersionsStore } from "@/lib/resume/versions";

const noop = () => undefined;

describe("collapsed phrasing visibility", () => {
  it("shows the active phrasing for a flat section even with only the default version", () => {
    const content = emptyResumeContent();
    const html = renderToStaticMarkup(
      <SectionEditorCard
        section={EDITOR_SECTIONS.find((section) => section.id === "summary")!}
        displayTitle="个人优势"
        defaultTitle="个人优势"
        content={content}
        onChange={noop}
        summary="未填写"
        expanded={false}
        onToggleExpanded={noop}
        hasPhrasing
        versions={[{ id: "v1", name: "默认", content: content.summary, createdAt: "", createdBy: "user" }]}
        activeVersionId="v1"
        usedBy={[]}
        usageOf={() => []}
        refreshUsage={async () => undefined}
        onActiveVersionChange={noop}
        onUnlink={noop}
        onCreateSubVersion={noop}
        onRenameSubVersion={noop}
        onDuplicateSubVersion={noop}
        onDeleteSubVersion={noop}
        deleteBlockedReason={() => null}
      />
    );

    expect(html).toContain("默认");
    expect(html).toContain("个人优势的写法");
  });

  it("shows the active phrasing for an experience entry even with only the default version", () => {
    let store = initSectionSubVersionsStore(emptyResumeContent());
    store = addEntryModule(store, "work");

    const html = renderToStaticMarkup(
      <ModularExperienceSection
        sectionId="work"
        title="实习经历"
        defaultTitle="实习经历"
        store={store}
        initialLibrary={null}
        updateStore={noop}
        dateDisplayFormat={DEFAULT_DATE_DISPLAY_FORMAT}
        onDateDisplayFormatChange={noop}
        expandedKey={null}
        onToggleExpanded={noop}
        usedElsewhere={() => []}
        refreshUsage={async () => []}
        freshUsageOf={async () => []}
        resumeTitle="测试简历"
        onSwitched={noop}
      />
    );

    expect(html).toContain("默认");
    expect(html).toContain("的写法，当前为「默认」");
  });
});
