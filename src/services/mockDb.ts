import { todayISO } from "@/lib/dates";
import type { ISODate } from "@/types";
import { createSeed, type Db } from "./mockData";

/**
 * In-memory mock database. Only files in src/services/ touch it; the UI goes
 * through the services, so this module is the single seam to swap for a real backend.
 */
let db: Db | null = null;
let version = 0;
const listeners = new Set<() => void>();

export function getDb(): Db {
  if (!db) db = createSeed(todayISO());
  return db;
}

/** Call after every write so subscribed screens re-read. */
export function commit(): void {
  version += 1;
  listeners.forEach((l) => l());
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const getVersion = (): number => version;

/** Tests / demos: rebuild the seed around a fixed date. */
export function resetDb(today: ISODate = todayISO()): Db {
  db = createSeed(today);
  commit();
  return db;
}

export const nextId = (prefix: string, existing: { id: string }[], width = 4): string => {
  const max = existing.reduce((m, row) => {
    const n = Number(row.id.replace(/\D+/g, ""));
    return Number.isFinite(n) && n > m ? n : m;
  }, 0);
  return `${prefix}-${String(max + 1).padStart(width, "0")}`;
};
