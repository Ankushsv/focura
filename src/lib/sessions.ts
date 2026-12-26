import { createClient } from "@/lib/supabase/client";

export type FocusSessionStatus = "completed" | "aborted" | "cancelled";

export type FocusSession = {
  id: string;
  taskId: string | null;
  taskTitle: string;
  plannedMinutes: number;
  actualMinutes: number;
  startedAt?: number;
  endedAt: number;
  status?: FocusSessionStatus;
  lostMinutes?: number;
};

/**
 * Returns the timestamp used to attribute a session to a calendar day.
 * Sessions belong to the day they STARTED (e.g. 11:30 PM -> 12:30 AM belongs to 11:30 PM's day).
 */
export function getSessionAnchorTimestamp(
  s: Pick<FocusSession, "startedAt" | "endedAt" | "actualMinutes" | "plannedMinutes" | "lostMinutes">
): number {
  if (s.startedAt && s.startedAt > 0) return s.startedAt;
  const mins =
    s.actualMinutes > 0
      ? s.actualMinutes
      : s.lostMinutes && s.lostMinutes > 0
      ? s.lostMinutes
      : s.plannedMinutes || 0;
  return s.endedAt - mins * 60_000;
}

/**
 * Returns YYYY-MM-DD in local time based on when the session started.
 */
export function getSessionLocalDateKey(
  s: Pick<FocusSession, "startedAt" | "endedAt" | "actualMinutes" | "plannedMinutes" | "lostMinutes">
): string {
  const d = new Date(getSessionAnchorTimestamp(s));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function getLocalDateKey(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * Formats minutes as "Xh Ym" (or "Ym" when under 1 hour, "0m" when 0).
 */
export function formatDurationHrMin(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  if (safe < 60) return `${safe}m`;
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

const SESSIONS_STORAGE_KEY = "focura.sessions.v1";

/**
 * Minimum duration (in minutes) required for a focus session to be stored in
 * local history or Supabase. Prevents accidental immediate starts/stops from
 * polluting stats and session logs.
 */
export const MIN_LOGGED_SESSION_MINUTES = 5;

export function isSessionLongEnoughToLog(
  session: Pick<FocusSession, "actualMinutes" | "lostMinutes">
): boolean {
  const effectiveMinutes = Math.max(session.actualMinutes || 0, session.lostMinutes || 0);
  return effectiveMinutes >= MIN_LOGGED_SESSION_MINUTES;
}

/**
 * Deduplicate sessions by id or near-identical timestamp/title/duration
 * (prevents accidental double-writes or local+cloud timestamp format mismatches from doubling focus time).
 */
export function dedupeSessions(list: FocusSession[]): FocusSession[] {
  const seenIds = new Set<string>();
  const result: FocusSession[] = [];

  for (const s of list) {
    const sid = String(s.id);
    if (seenIds.has(sid)) continue;

    const existingIdx = result.findIndex(
      (existing) =>
        (existing.taskTitle || "") === (s.taskTitle || "") &&
        existing.plannedMinutes === s.plannedMinutes &&
        existing.actualMinutes === s.actualMinutes &&
        Math.abs(existing.endedAt - s.endedAt) < 15_000
    );

    if (existingIdx !== -1) {
      // Keep whichever copy has richer metadata (startedAt / explicit non-default status)
      const existing = result[existingIdx];
      const existingScore =
        (existing.startedAt ? 2 : 0) + (existing.status && existing.status !== "completed" ? 2 : 0);
      const candidateScore =
        (s.startedAt ? 2 : 0) + (s.status && s.status !== "completed" ? 2 : 0);
      if (candidateScore > existingScore) {
        result[existingIdx] = s;
      }
      continue;
    }

    seenIds.add(sid);
    result.push(s);
  }

  return result;
}

export async function logSession(session: Omit<FocusSession, "id">): Promise<boolean> {
  if (!isSessionLongEnoughToLog(session)) {
    return false;
  }

  const fullSession: FocusSession = {
    id:
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `sess_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    status: "completed",
    ...session,
  };

  // 1. Local-first immediate persistence (with deduplication)
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(SESSIONS_STORAGE_KEY);
      const list: FocusSession[] = raw ? JSON.parse(raw) : [];

      const duplicateExists = list.some(
        (existing) =>
          existing.taskTitle === fullSession.taskTitle &&
          existing.plannedMinutes === fullSession.plannedMinutes &&
          existing.actualMinutes === fullSession.actualMinutes &&
          (existing.status || "completed") === (fullSession.status || "completed") &&
          Math.abs(existing.endedAt - fullSession.endedAt) < 5_000
      );

      if (!duplicateExists) {
        const next = dedupeSessions([fullSession, ...list]).slice(0, 500);
        localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(next));
      } else {
        return false;
      }
    } catch (e) {
      console.warn("LocalStorage session write error:", e);
    }
  }

  // 2. Background sync to Supabase if authenticated
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return true;

    const basePayload = {
      user_id: user.id,
      task_id: session.taskId || null,
      task_title: session.taskTitle,
      planned_minutes: session.plannedMinutes,
      actual_minutes: session.actualMinutes,
      ended_at: new Date(session.endedAt).toISOString(),
    };

    const extendedPayload = {
      ...basePayload,
      started_at: session.startedAt ? new Date(session.startedAt).toISOString() : null,
      status: fullSession.status || "completed",
      lost_minutes: session.lostMinutes ?? 0,
    };

    const { error } = await supabase.from("sessions").insert(extendedPayload);
    if (error) {
      // Graceful fallback if DB migration hasn't added started_at / status / lost_minutes yet
      await supabase.from("sessions").insert(basePayload);
    }
  } catch (err) {
    console.warn("Failed to log focus session to Supabase:", err);
  }

  return true;
}
