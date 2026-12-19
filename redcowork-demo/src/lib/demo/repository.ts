import {
  emptyResumeContent,
  normalizeResumeContent,
  type ResumeContent,
} from "@/lib/resume/content";
import {
  initSectionSubVersionsStore,
  sanitizeSectionSubVersionsStore,
  type SectionSubVersionsStore,
} from "@/lib/resume/versions";
import { SAMPLE_RESUME_ID, sampleResumeContent } from "@/lib/demo/sample";

export interface DemoResumeRecord {
  id: string;
  title: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  content: ResumeContent;
  versionStore: SectionSubVersionsStore;
}

export interface CreateResumeInput {
  title: string;
  tags?: string[];
  content?: ResumeContent;
}

interface StorageEnvelope {
  schemaVersion: 2;
  records: DemoResumeRecord[];
}

export const DEMO_STORAGE_KEY = "resumekit-redcowork:v1";
export const DEMO_STORAGE_EVENT = "resumekit-redcowork:changed";

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function sampleRecord(): DemoResumeRecord {
  const timestamp = "2026-10-01T08:30:00.000Z";
  const content = clone(sampleResumeContent);
  return {
    id: SAMPLE_RESUME_ID,
    title: "杨俐燕 · AI 产品经理",
    tags: ["AI 产品", "2027 秋招"],
    createdAt: timestamp,
    updatedAt: timestamp,
    content,
    versionStore: initSectionSubVersionsStore(content),
  };
}

function normalizeRecord(value: unknown): DemoResumeRecord | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Partial<DemoResumeRecord>;
  if (typeof row.id !== "string" || typeof row.title !== "string") return null;
  const content = normalizeResumeContent(row.content);
  return {
    id: row.id,
    title: row.title.trim() || "未命名简历",
    tags: Array.isArray(row.tags) ? row.tags.filter((tag): tag is string => typeof tag === "string") : [],
    createdAt: typeof row.createdAt === "string" ? row.createdAt : new Date().toISOString(),
    updatedAt: typeof row.updatedAt === "string" ? row.updatedAt : new Date().toISOString(),
    content,
    versionStore: row.versionStore
      ? sanitizeSectionSubVersionsStore(row.versionStore)
      : initSectionSubVersionsStore(content),
  };
}

export function createResumeRepository(storage: Storage) {
  const listeners = new Set<() => void>();

  const write = (records: DemoResumeRecord[]) => {
    const envelope: StorageEnvelope = { schemaVersion: 2, records };
    storage.setItem(DEMO_STORAGE_KEY, JSON.stringify(envelope));
    listeners.forEach((listener) => listener());
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(DEMO_STORAGE_EVENT));
    }
  };

  const read = (): DemoResumeRecord[] => {
    const raw = storage.getItem(DEMO_STORAGE_KEY);
    if (!raw) {
      const seeded = [sampleRecord()];
      write(seeded);
      return seeded;
    }
    try {
      const parsed = JSON.parse(raw) as Partial<StorageEnvelope> | DemoResumeRecord[];
      const schemaVersion = Array.isArray(parsed) ? 0 : parsed.schemaVersion;
      const candidates = Array.isArray(parsed) ? parsed : parsed.records;
      if (!Array.isArray(candidates)) throw new Error("invalid storage shape");
      const records = candidates.map(normalizeRecord).filter((record): record is DemoResumeRecord => record !== null);
      if (schemaVersion !== 2) {
        const migrated = records.some((record) => record.id === SAMPLE_RESUME_ID)
          ? records.map((record) => (record.id === SAMPLE_RESUME_ID ? sampleRecord() : record))
          : [sampleRecord(), ...records];
        write(migrated);
        return migrated;
      }
      return records;
    } catch {
      const seeded = [sampleRecord()];
      write(seeded);
      return seeded;
    }
  };

  return {
    list(): DemoResumeRecord[] {
      return read().sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
    },
    get(id: string): DemoResumeRecord | null {
      return read().find((record) => record.id === id) ?? null;
    },
    create(input: CreateResumeInput): DemoResumeRecord {
      const now = new Date().toISOString();
      const content = normalizeResumeContent(input.content ?? emptyResumeContent());
      const record: DemoResumeRecord = {
        id: crypto.randomUUID(),
        title: input.title.trim() || "未命名简历",
        tags: input.tags ?? [],
        createdAt: now,
        updatedAt: now,
        content,
        versionStore: initSectionSubVersionsStore(content),
      };
      write([record, ...read()]);
      return record;
    },
    save(record: DemoResumeRecord): DemoResumeRecord {
      const next = normalizeRecord({ ...record, updatedAt: new Date().toISOString() });
      if (!next) throw new Error("无法保存无效简历");
      const records = read();
      write(records.some((item) => item.id === next.id)
        ? records.map((item) => (item.id === next.id ? next : item))
        : [next, ...records]);
      return next;
    },
    rename(id: string, title: string): DemoResumeRecord | null {
      const record = this.get(id);
      return record ? this.save({ ...record, title: title.trim() || "未命名简历" }) : null;
    },
    remove(id: string): void {
      write(read().filter((record) => record.id !== id));
    },
    resetDemo(): DemoResumeRecord {
      const record = sampleRecord();
      write([record]);
      return record;
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      const onStorage = (event: StorageEvent) => {
        if (event.key === DEMO_STORAGE_KEY) listener();
      };
      const onLocal = () => listener();
      window.addEventListener("storage", onStorage);
      window.addEventListener(DEMO_STORAGE_EVENT, onLocal);
      return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", onStorage);
        window.removeEventListener(DEMO_STORAGE_EVENT, onLocal);
      };
    },
  };
}

export const resumeRepository = createResumeRepository(window.localStorage);
