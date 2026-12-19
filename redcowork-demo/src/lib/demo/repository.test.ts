import { beforeEach, describe, expect, it } from "vitest";
import { createResumeRepository, DEMO_STORAGE_KEY } from "@/lib/demo/repository";
import { emptyResumeContent } from "@/lib/resume/content";

describe("resumeRepository", () => {
  beforeEach(() => localStorage.clear());

  it("seeds a complete demo resume on first read", () => {
    const repository = createResumeRepository(localStorage);
    const records = repository.list();
    expect(records).toHaveLength(1);
    expect(records[0].content.basic_info.name).toBe("杨俐燕");
    expect(records[0].content.work.entries).toHaveLength(5);
    expect(records[0].content.education.entries).toHaveLength(2);
  });

  it("supports create, rename, save and remove", () => {
    const repository = createResumeRepository(localStorage);
    const created = repository.create({ title: "测试简历", content: emptyResumeContent() });
    expect(repository.get(created.id)?.title).toBe("测试简历");
    repository.rename(created.id, "改名后的简历");
    expect(repository.get(created.id)?.title).toBe("改名后的简历");
    repository.remove(created.id);
    expect(repository.get(created.id)).toBeNull();
  });

  it("recovers corrupted storage with the demo record", () => {
    localStorage.setItem(DEMO_STORAGE_KEY, "not-json");
    const repository = createResumeRepository(localStorage);
    expect(repository.list()[0].title).toContain("AI 产品经理");
  });

  it("migrates the previous seeded demo without removing user-created resumes", () => {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify({
      schemaVersion: 1,
      records: [
        {
          id: "resumekit-demo-product-manager",
          title: "林知夏 · AI 产品经理",
          tags: [],
          createdAt: "2026-09-01T00:00:00.000Z",
          updatedAt: "2026-09-01T00:00:00.000Z",
          content: emptyResumeContent(),
        },
        {
          id: "user-resume",
          title: "我的简历",
          tags: [],
          createdAt: "2026-09-02T00:00:00.000Z",
          updatedAt: "2026-09-02T00:00:00.000Z",
          content: emptyResumeContent(),
        },
      ],
    }));

    const records = createResumeRepository(localStorage).list();
    expect(records.find((record) => record.id === "resumekit-demo-product-manager")?.content.basic_info.name).toBe("杨俐燕");
    expect(records.some((record) => record.id === "user-resume")).toBe(true);
  });

  it("resets edited data back to one demo record", () => {
    const repository = createResumeRepository(localStorage);
    repository.create({ title: "临时简历" });
    const reset = repository.resetDemo();
    expect(repository.list()).toEqual([reset]);
  });
});
