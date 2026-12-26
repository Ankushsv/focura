import {
  type FocusSession,
  getSessionAnchorTimestamp,
  getSessionLocalDateKey,
  getLocalDateKey,
  formatDurationHrMin,
} from "@/lib/sessions";
import type { GhostRunRecord } from "@/lib/timer/ghostRace";

// ── 1. Same-Hour Shadow (FocusHeatmap Circadian Pace Line) ──

export interface SameHourShadow {
  todayMinutes: number;
  typicalMinutes: number;
  deltaMinutes: number;
  comparableDays: number;
  weekdayLabel: string;
  /** Neutral one-line pace comparison */
  summary: string;
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? Math.round((sorted[mid - 1] + sorted[mid]) / 2)
    : Math.round(sorted[mid]);
}

/**
 * Compares today's completed focus minutes against the median of up to 4 past
 * matching weekdays (using session start-day attribution). Gated at >= 3 days.
 * Partial/interrupted minutes are excluded from completed totals.
 */
export function computeSameHourShadow(
  sessions: FocusSession[],
  nowMs: number = Date.now()
): SameHourShadow | null {
  const now = new Date(nowMs);
  const todayWeekday = now.getDay();
  const todayKey = getLocalDateKey(now);
  const currentMinutesOfDay = now.getHours() * 60 + now.getMinutes();

  // Build keys for the previous 4 matching weekdays
  const pastWeekdayKeys: string[] = [];
  for (let w = 1; w <= 4; w++) {
    const d = new Date(now);
    d.setDate(now.getDate() - w * 7);
    pastWeekdayKeys.push(getLocalDateKey(d));
  }
  const pastKeySet = new Set(pastWeekdayKeys);
  const minutesByPastKey = new Map<string, number>();

  let todayMinutes = 0;

  for (const s of sessions) {
    if (!s.endedAt) continue;
    // Exclude partial/interrupted sessions from completed pace comparison
    if (s.status === "aborted" || s.status === "cancelled") continue;
    const mins = s.actualMinutes || 0;
    if (mins <= 0) continue;

    const anchorMs = getSessionAnchorTimestamp(s);
    const key = getSessionLocalDateKey(s);

    if (key === todayKey) {
      todayMinutes += mins;
    } else if (pastKeySet.has(key)) {
      const anchorDate = new Date(anchorMs);
      if (anchorDate.getDay() !== todayWeekday) continue;
      const minsOfDay = anchorDate.getHours() * 60 + anchorDate.getMinutes();
      if (minsOfDay <= currentMinutesOfDay) {
        minutesByPastKey.set(key, (minutesByPastKey.get(key) || 0) + mins);
      }
    }
  }

  // Only count matching weekdays where user logged at least some completed focus
  const comparableValues = pastWeekdayKeys
    .map((k) => minutesByPastKey.get(k) || 0)
    .filter((v) => v > 0);

  if (comparableValues.length < 3) {
    return null;
  }

  const typicalMinutes = median(comparableValues);
  const deltaMinutes = todayMinutes - typicalMinutes;
  const weekdayLabel = now.toLocaleDateString("en-US", { weekday: "short" });

  let summary: string;
  if (deltaMinutes > 0) {
    summary = `${formatDurationHrMin(todayMinutes)} vs ${formatDurationHrMin(typicalMinutes)} typical ${weekdayLabel} · ${formatDurationHrMin(deltaMinutes)} ahead`;
  } else if (deltaMinutes < 0) {
    summary = `${formatDurationHrMin(todayMinutes)} vs ${formatDurationHrMin(typicalMinutes)} typical ${weekdayLabel} · ${formatDurationHrMin(Math.abs(deltaMinutes))} to match`;
  } else {
    summary = `${formatDurationHrMin(todayMinutes)} — right on your typical ${weekdayLabel} pace`;
  }

  return {
    todayMinutes,
    typicalMinutes,
    deltaMinutes,
    comparableDays: comparableValues.length,
    weekdayLabel,
    summary,
  };
}

// ── 2. Quiet Post-Session Debrief Dip-Split Helper ──

/**
 * Returns the 1-indexed first minute where flow quality dipped below 0.9,
 * or null if the session curve stayed clean throughout.
 */
export function findFirstDipMinute(curve: number[]): number | null {
  for (let i = 0; i < curve.length; i++) {
    if (curve[i] < 0.9) return i + 1;
  }
  return null;
}

// ── 3. Fair Fight Ghost (Real Same-Window 14-Day Trimmed Median Opponent) ──

export type DayWindow = "morning" | "afternoon" | "evening" | "late";

export function getDayWindow(timestampMs: number): DayWindow {
  const hour = new Date(timestampMs).getHours();
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 18) return "afternoon";
  if (hour >= 18 && hour < 23) return "evening";
  return "late";
}

export interface FairFightMatch {
  run: GhostRunRecord;
  window: DayWindow;
  dateLabel: string;
  targetScore: number;
}

/**
 * Pairs a planned session (excluding Warm up 3m) with an *actual* past run
 * from the last 14 days in the same time-of-day window closest to the
 * trimmed median score. Requires >= 3 matching runs.
 */
export function selectFairFightGhost(
  runs: GhostRunRecord[],
  targetMinutes: number,
  nowMs: number = Date.now()
): FairFightMatch | null {
  // Keep Warm up 3m strictly pressure-free
  if (targetMinutes <= 3) return null;

  const cutoff = nowMs - 14 * 24 * 60 * 60 * 1000;
  const currentWindow = getDayWindow(nowMs);

  const candidates = runs.filter((r) => {
    if (!r.minuteCurve || r.minuteCurve.length === 0) return false;
    if (r.actualMinutes < 2) return false;
    if (r.createdAt < cutoff) return false;
    if (Math.abs(r.durationMinutes - targetMinutes) > 5) return false;
    return getDayWindow(r.createdAt) === currentWindow;
  });

  if (candidates.length < 3) return null;

  const byScore = [...candidates].sort((a, b) => a.score - b.score);
  // Trim min/max outliers when we have at least 5 runs
  const trimmed = byScore.length >= 5 ? byScore.slice(1, -1) : byScore;
  const targetMedian = median(trimmed.map((r) => r.score));

  const best = [...trimmed].sort(
    (a, b) =>
      Math.abs(a.score - targetMedian) - Math.abs(b.score - targetMedian) ||
      b.createdAt - a.createdAt
  )[0];

  return {
    run: best,
    window: currentWindow,
    dateLabel: new Date(best.createdAt).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    }),
    targetScore: best.score,
  };
}

// ── 4. One-Tap Micro-Rematch (48h Expiring Comeback Chip) ──

export interface MicroRematch {
  sessionId: string;
  taskId: string | null;
  taskTitle: string;
  passMinutes: number;
  label: string;
  expiresAt: number;
}

const REMATCH_WINDOW_MS = 48 * 60 * 60 * 1000;

/**
 * Surfaces at most 1 dismissible comeback chip for the most recent aborted/cancelled
 * session (>= 2m) within the last 48 hours. Silently returns null once expired.
 */
export function selectMicroRematch(
  sessions: FocusSession[],
  nowMs: number = Date.now(),
  dismissedSessionId?: string | null
): MicroRematch | null {
  const cutoff = nowMs - REMATCH_WINDOW_MS;

  const eligible = sessions
    .filter((s) => {
      if (s.status !== "aborted" && s.status !== "cancelled") return false;
      if (!s.endedAt || s.endedAt < cutoff || s.endedAt > nowMs) return false;
      if (dismissedSessionId && String(s.id) === String(dismissedSessionId)) return false;
      const mins = Math.max(s.actualMinutes || 0, s.lostMinutes || 0);
      return mins >= 2;
    })
    .sort((a, b) => b.endedAt - a.endedAt);

  if (eligible.length === 0) return null;

  const latest = eligible[0];
  const passMinutes = Math.max(2, Math.round(Math.max(latest.actualMinutes || 0, latest.lostMinutes || 0)));

  return {
    sessionId: String(latest.id),
    taskId: latest.taskId,
    taskTitle: latest.taskTitle || "Previous focus block",
    passMinutes,
    label: `Pass ${passMinutes}m`,
    expiresAt: latest.endedAt + REMATCH_WINDOW_MS,
  };
}

// ── 5. Rolling-60m Anti-Tilt Circuit Breaker ──

export interface AntiTiltStatus {
  recommendRest: boolean;
  recentEarlyBreaks: number;
  reason: "early_breaks" | "wind_down" | null;
}

const ANTI_TILT_WINDOW_MS = 60 * 60 * 1000;

/**
 * Recommends a calm rest break instead of instant re-queue when the user has
 * >= 2 early breaks (aborted/cancelled) within the rolling last 60 minutes,
 * or during an optional user-configured wind-down hour (0-23).
 */
export function shouldRecommendRest(
  sessions: FocusSession[],
  nowMs: number = Date.now(),
  windDownHour?: number | null
): AntiTiltStatus {
  const cutoff = nowMs - ANTI_TILT_WINDOW_MS;
  const recentEarlyBreaks = sessions.filter(
    (s) =>
      (s.status === "aborted" || s.status === "cancelled") &&
      s.endedAt >= cutoff &&
      s.endedAt <= nowMs
  ).length;

  if (recentEarlyBreaks >= 2) {
    return { recommendRest: true, recentEarlyBreaks, reason: "early_breaks" };
  }

  if (typeof windDownHour === "number" && windDownHour >= 0 && windDownHour <= 23) {
    const currentHour = new Date(nowMs).getHours();
    if (currentHour === windDownHour) {
      return { recommendRest: true, recentEarlyBreaks, reason: "wind_down" };
    }
  }

  return { recommendRest: false, recentEarlyBreaks, reason: null };
}

// ── 6. Post-Match Move Annotator (Soft, Shame-Free Chess Telemetry) ──

export interface MoveAnnotation {
  opening: "Book Opening" | null;
  highlight: "Clean Run (!!)" | "Steady Recovery" | null;
  /** At most ONE soft-phrased dip callout (never scolding "Blunder") */
  dipCallout: { minute: number; label: string } | null;
}

export function annotateSessionMoves(curve: number[]): MoveAnnotation {
  if (!curve || curve.length === 0) {
    return { opening: null, highlight: null, dipCallout: null };
  }

  const openingWindow = curve.slice(0, Math.min(3, curve.length));
  const openingClean = openingWindow.length > 0 && openingWindow.every((v) => v >= 0.9);
  const firstDip = findFirstDipMinute(curve);

  if (firstDip === null) {
    return {
      opening: openingClean ? "Book Opening" : null,
      highlight: curve.length >= 10 ? "Clean Run (!!)" : null,
      dipCallout: null,
    };
  }

  const afterDip = curve.slice(firstDip);
  const recovered = afterDip.length >= 2 && afterDip.every((v) => v >= 0.85);

  return {
    opening: openingClean ? "Book Opening" : null,
    highlight: recovered ? "Steady Recovery" : null,
    dipCallout: {
      minute: firstDip,
      label: `Early dip · min ${firstDip}`,
    },
  };
}
