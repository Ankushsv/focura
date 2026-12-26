/**
 * Versioned offline-first sync outbox for Focura.
 * Ensures failed/offline writes (tasks, sessions, subtasks) are queued,
 * deduplicated, and retried instead of silently dropped.
 */

export const OUTBOX_STORAGE_KEY = "focura.sync_outbox.v1";
export const OUTBOX_MAX_ENTRIES = 200;

export type OutboxOpType =
  | "upsert_task"
  | "upsert_subtasks"
  | "upsert_session";

export interface OutboxEntry {
  id: string;
  /** Entity-level key so repeated updates coalesce into a single retry item. */
  dedupeKey: string;
  op: OutboxOpType;
  userId: string;
  payload: Record<string, any>;
  createdAt: number;
  attempts: number;
  lastError?: string;
}

export interface FlushResult {
  flushed: number;
  failed: number;
  remaining: number;
}

/**
 * Single source of truth for matching local and cloud focus sessions across
 * timezone formatting differences (+00:00 vs Z) within a 10s bucket.
 */
export function sessionSyncKey(
  taskId: string | null | undefined,
  endedMs: number,
  actualMinutes: number
): string {
  return `${taskId || "null"}-${Math.floor(endedMs / 10_000)}-${actualMinutes}`;
}

export function getOutbox(): OutboxEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(OUTBOX_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveOutbox(entries: OutboxEntry[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(OUTBOX_STORAGE_KEY, JSON.stringify(entries.slice(0, OUTBOX_MAX_ENTRIES)));
  } catch {
    // Storage quota or unavailable; avoid crashing timer/task flows
  }
}

export function enqueueOutbox(
  entry: Omit<OutboxEntry, "id" | "createdAt" | "attempts"> & {
    lastError?: string;
  }
): OutboxEntry {
  const existing = getOutbox();
  const idx = existing.findIndex((item) => item.dedupeKey === entry.dedupeKey);

  const nextEntry: OutboxEntry = {
    id:
      idx !== -1
        ? existing[idx].id
        : typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `outbox_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    dedupeKey: entry.dedupeKey,
    op: entry.op,
    userId: entry.userId,
    payload: entry.payload,
    createdAt: idx !== -1 ? existing[idx].createdAt : Date.now(),
    attempts: idx !== -1 ? existing[idx].attempts : 0,
    lastError: entry.lastError,
  };

  if (idx !== -1) {
    existing[idx] = nextEntry;
    saveOutbox(existing);
  } else {
    saveOutbox([nextEntry, ...existing]);
  }

  return nextEntry;
}

export function removeOutboxEntry(id: string): void {
  const next = getOutbox().filter((item) => item.id !== id);
  saveOutbox(next);
}

export function clearOutbox(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(OUTBOX_STORAGE_KEY);
}

/**
 * Attempts to replay all queued entries using the provided executor.
 * Entries that throw remain queued with incremented attempt count and lastError.
 */
export async function flushOutbox(
  executor: (entry: OutboxEntry) => Promise<void>,
  userId?: string
): Promise<FlushResult> {
  const entries = getOutbox();
  if (entries.length === 0) {
    return { flushed: 0, failed: 0, remaining: 0 };
  }

  let flushed = 0;
  let failed = 0;
  const remaining: OutboxEntry[] = [];

  for (const entry of entries) {
    if (userId && entry.userId !== userId) {
      remaining.push(entry);
      continue;
    }
    try {
      await executor(entry);
      flushed++;
    } catch (err: any) {
      failed++;
      remaining.push({
        ...entry,
        attempts: entry.attempts + 1,
        lastError: err instanceof Error ? err.message : String(err || "Sync failed"),
      });
    }
  }

  saveOutbox(remaining);
  return { flushed, failed, remaining: remaining.length };
}
