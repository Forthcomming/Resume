import { beforeEach, describe, expect, it, vi } from "vitest";
import { emptyResumeContent } from "@/lib/resume/content";
import {
  emptyResumeAssemblyConfig,
  emptySharedSectionLibrary,
} from "@/lib/resume/shared-library";
import { saveResumeWorkspace } from "./resume-content";

const { update, select, maybeSingle, upsertSectionLibrary } = vi.hoisted(() => ({
  update: vi.fn(),
  select: vi.fn(),
  maybeSingle: vi.fn(),
  upsertSectionLibrary: vi.fn(),
}));

vi.mock("@/lib/auth/user", () => ({ getCurrentUserId: async () => "test-user" }));
vi.mock("@/lib/storage/mode", () => ({ canPersistToCloud: () => true }));
vi.mock("@/lib/supabase/server", () => ({
  getSupabaseServerClient: async () => ({ from: () => ({ update }) }),
}));
vi.mock("@/services/section-library", () => ({
  getSectionLibrary: async () => emptySharedSectionLibrary(),
  upsertSectionLibrary,
}));

describe("saveResumeWorkspace cloud confirmation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    update.mockReturnValue({ eq: () => ({ select }) });
    select.mockReturnValue({ maybeSingle });
    upsertSectionLibrary.mockResolvedValue(true);
  });

  const save = () => saveResumeWorkspace(
    "test-resume",
    emptyResumeContent(),
    emptyResumeAssemblyConfig(),
    emptySharedSectionLibrary()
  );

  it("only confirms a successful update that returns the affected resume", async () => {
    maybeSingle.mockResolvedValueOnce({ data: null, error: null });
    maybeSingle.mockResolvedValueOnce({ data: { id: "test-resume" }, error: null });
    await expect(save()).resolves.toBe(false);
    await expect(save()).resolves.toBe(true);
  });

  it("does not write an assembly that points to a library that failed to save", async () => {
    upsertSectionLibrary.mockResolvedValue(false);
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      await expect(save()).resolves.toBe(false);
      expect(update).not.toHaveBeenCalled();
    } finally {
      errorLog.mockRestore();
    }
  });
});
