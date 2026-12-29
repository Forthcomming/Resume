import { afterEach, expect, it, vi } from "vitest";
import { emptyResumeContent, emptyWorkEntry } from "./content";
import { RESUME_INDEX_KEY, saveLocalResumeWorkspace } from "./local-storage";
import { SHARED_LIBRARY_LOCAL_KEY } from "./shared-library-storage";
import { emptySharedSectionLibrary } from "./shared-library";
import { initSectionSubVersionsStore } from "./versions";

afterEach(() => { vi.unstubAllGlobals(); });

it("rolls back the library, assembly and content if publishing the dashboard card fails", () => {
  const library = JSON.stringify(emptySharedSectionLibrary());
  const values = new Map([[SHARED_LIBRARY_LOCAL_KEY, library]]);
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => values.get(key) ?? null,
    removeItem: (key: string) => values.delete(key),
    setItem: (key: string, value: string) => {
      if (key === RESUME_INDEX_KEY) throw new Error("quota");
      values.set(key, value);
    },
  });
  const content = emptyResumeContent();
  content.work.entries.push({ ...emptyWorkEntry(), company: "test" });
  expect(() => saveLocalResumeWorkspace("new", "copy", content, initSectionSubVersionsStore(content))).toThrow("quota");
  expect(Array.from(values)).toEqual([[SHARED_LIBRARY_LOCAL_KEY, library]]);
});
