import { selectFairFightGhost } from "@/lib/timer/youVsYou";

export type GhostOpponentMode = "pr" | "baseline" | "pure" | "off";

export interface GhostRunRecord {
  id: string;
  durationMinutes: number;
  actualMinutes: number;
  /** 0-100 flow integrity score (100 = zero pauses, full block completed) */
  score: number;
  unbrokenMaxStreakSec: number;
  pausesCount: number;
  totalPausedSec: number;
  /** Per-minute flow quality [0..1] for each minute of the session */
  minuteCurve: number[];
  createdAt: number;
}

export interface GhostComparisonResult {
  mode: GhostOpponentMode;
  yourScore: number;
  ghostScore: number;
  beatGhost: boolean;
  isNewPr: boolean;
  maxCombo: number;
  yourCurve: number[];
  ghostCurve: number[];
}

const GHOST_STORAGE_KEY = "focura.ghost_runs.v1";
const GHOST_MODE_KEY = "focura.timer.ghost_mode";

export function getStoredGhostMode(): GhostOpponentMode {
  if (typeof window === "undefined") return "off";
  const saved = localStorage.getItem(GHOST_MODE_KEY);
  if (saved === "pr" || saved === "baseline" || saved === "pure" || saved === "off") {
    return saved;
  }
  return "off";
}

export function setStoredGhostMode(mode: GhostOpponentMode) {
  if (typeof window !== "undefined") {
    localStorage.setItem(GHOST_MODE_KEY, mode);
  }
}

export function getStoredGhostRuns(): GhostRunRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(GHOST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Finds the best matching Personal Record Ghost for the given planned duration.
 * Prefers exact duration match, otherwise scales the closest completed run.
 */
export function getPrGhostForDuration(durationMinutes: number): GhostRunRecord | null {
  const runs = getStoredGhostRuns().filter((r) => r.actualMinutes >= 2 && r.minuteCurve.length > 0);
  if (runs.length === 0) return null;

  const exact = runs
    .filter((r) => r.durationMinutes === durationMinutes)
    .sort((a, b) => b.score - a.score || b.actualMinutes - a.actualMinutes);
  if (exact.length > 0) return exact[0];

  // Fallback to closest duration, preferring higher score
  const sorted = [...runs].sort((a, b) => {
    const diffA = Math.abs(a.durationMinutes - durationMinutes);
    const diffB = Math.abs(b.durationMinutes - durationMinutes);
    if (diffA !== diffB) return diffA - diffB;
    return b.score - a.score;
  });
  return sorted[0];
}

/**
 * Builds the minute-by-minute target curve [0..1] for the selected opponent mode.
 */
export function buildGhostTargetCurve(
  mode: GhostOpponentMode,
  plannedMinutes: number
): { curve: number[]; targetScore: number; label: string } {
  const mins = Math.max(1, plannedMinutes);

  if (mode === "off") {
    return { curve: [], targetScore: 0, label: "Off" };
  }

  if (mode === "pure") {
    return {
      curve: Array.from({ length: mins }, () => 1),
      targetScore: 100,
      label: "Pure 100%",
    };
  }

  if (mode === "baseline") {
    const runs = getStoredGhostRuns().filter((r) => r.minuteCurve.length > 0);
    // Prefer a real same-window 14-day trimmed-median opponent (Fair Fight Ghost)
    const fairFight = selectFairFightGhost(runs, mins);
    if (fairFight) {
      const curve: number[] = [];
      for (let i = 0; i < mins; i++) {
        const idx = Math.min(
          fairFight.run.minuteCurve.length - 1,
          Math.floor((i / mins) * fairFight.run.minuteCurve.length)
        );
        curve.push(fairFight.run.minuteCurve[idx] ?? 0.88);
      }
      return {
        curve,
        targetScore: fairFight.targetScore,
        label: `Fair Fight · ${fairFight.dateLabel} (${fairFight.targetScore}%)`,
      };
    }

    if (runs.length === 0) {
      return {
        curve: Array.from({ length: mins }, () => 0.88),
        targetScore: 88,
        label: "Baseline (88%)",
      };
    }
    const recent = runs.slice(0, 7);
    const avgScore = Math.round(
      recent.reduce((acc, r) => acc + r.score, 0) / recent.length
    );
    const curve: number[] = [];
    for (let i = 0; i < mins; i++) {
      const ratio = i / mins;
      let sum = 0;
      for (const r of recent) {
        const idx = Math.min(r.minuteCurve.length - 1, Math.floor(ratio * r.minuteCurve.length));
        sum += r.minuteCurve[idx] ?? 0.88;
      }
      curve.push(Math.round((sum / recent.length) * 100) / 100);
    }
    return {
      curve,
      targetScore: avgScore,
      label: `Baseline (${avgScore}%)`,
    };
  }

  // PR Ghost
  const pr = getPrGhostForDuration(mins);
  if (!pr) {
    // Starter ghost when user hasn't logged a PR yet
    return {
      curve: Array.from({ length: mins }, () => 0.9),
      targetScore: 90,
      label: "Starter Ghost (90%)",
    };
  }

  const curve: number[] = [];
  for (let i = 0; i < mins; i++) {
    const idx = Math.min(
      pr.minuteCurve.length - 1,
      Math.floor((i / mins) * pr.minuteCurve.length)
    );
    curve.push(pr.minuteCurve[idx] ?? 1);
  }
  return {
    curve,
    targetScore: pr.score,
    label: `PR Ghost (${pr.score}%)`,
  };
}

/**
 * Returns Ghost's cumulative clean-focus seconds and percentage [0..100] at elapsedSec.
 */
export function getGhostProgressAt(
  ghostCurve: number[],
  elapsedSec: number,
  totalDurationSec: number
): { ghostCleanSec: number; ghostPct: number } {
  if (ghostCurve.length === 0 || totalDurationSec <= 0) {
    return { ghostCleanSec: 0, ghostPct: 0 };
  }

  const clampedElapsed = Math.max(0, Math.min(elapsedSec, totalDurationSec));
  const secPerSlot = totalDurationSec / ghostCurve.length;
  let cleanSec = 0;

  for (let i = 0; i < ghostCurve.length; i++) {
    const slotStart = i * secPerSlot;
    const slotEnd = (i + 1) * secPerSlot;
    if (clampedElapsed <= slotStart) break;
    const activeInSlot = Math.min(clampedElapsed, slotEnd) - slotStart;
    cleanSec += activeInSlot * (ghostCurve[i] ?? 1);
  }

  const ghostPct = Math.min(100, (cleanSec / totalDurationSec) * 100);
  return { ghostCleanSec: cleanSec, ghostPct };
}

/**
 * Flow Combo multiplier based on unbroken focus seconds (no pauses).
 * Reading quietly never resets this!
 */
export function computeFlowCombo(unbrokenSec: number): {
  multiplier: number;
  label: string;
  nextTierSec: number | null;
} {
  if (unbrokenSec >= 1200) {
    return { multiplier: 4, label: "4x Deep Flow", nextTierSec: null };
  }
  if (unbrokenSec >= 600) {
    return { multiplier: 3, label: "3x Locked In", nextTierSec: 1200 };
  }
  if (unbrokenSec >= 300) {
    return { multiplier: 2, label: "2x Momentum", nextTierSec: 600 };
  }
  return { multiplier: 1, label: "1x Warming Up", nextTierSec: 300 };
}

/**
 * Computes flow score [0..100] from actual clean focus vs pauses and completion ratio.
 */
export function computeFlowScore(
  elapsedSec: number,
  plannedSec: number,
  pausesCount: number,
  totalPausedSec: number
): number {
  if (elapsedSec <= 0 || plannedSec <= 0) return 0;
  const completionRatio = Math.min(1, elapsedSec / plannedSec);
  const pauseCountPenalty = Math.min(35, pausesCount * 6);
  const pauseDurationPenalty = Math.min(30, Math.floor(totalPausedSec / 30) * 3);
  const raw = Math.round(completionRatio * 100 - pauseCountPenalty - pauseDurationPenalty);
  return Math.max(0, Math.min(100, raw));
}

export function saveGhostRun(
  run: Omit<GhostRunRecord, "id" | "createdAt">,
  opponentMode: GhostOpponentMode
): GhostComparisonResult {
  const fullRun: GhostRunRecord = {
    ...run,
    id: `ghost_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    createdAt: Date.now(),
  };

  const prevPr = getPrGhostForDuration(run.durationMinutes);
  const { curve: ghostCurve, targetScore } = buildGhostTargetCurve(
    opponentMode,
    run.durationMinutes
  );

  const isNewPr =
    run.actualMinutes >= 2 && (!prevPr || run.score > prevPr.score);
  const beatGhost = opponentMode !== "off" && run.score >= targetScore;

  if (typeof window !== "undefined" && run.actualMinutes >= 2) {
    const existing = getStoredGhostRuns();
    const next = [fullRun, ...existing].slice(0, 100);
    localStorage.setItem(GHOST_STORAGE_KEY, JSON.stringify(next));
  }

  return {
    mode: opponentMode,
    yourScore: run.score,
    ghostScore: targetScore,
    beatGhost,
    isNewPr,
    maxCombo: computeFlowCombo(run.unbrokenMaxStreakSec).multiplier,
    yourCurve: run.minuteCurve,
    ghostCurve,
  };
}
