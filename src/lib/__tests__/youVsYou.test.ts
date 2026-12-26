import { describe, it, expect } from "vitest";
import {
  computeSameHourShadow,
  findFirstDipMinute,
  selectFairFightGhost,
  selectMicroRematch,
  shouldRecommendRest,
  annotateSessionMoves,
} from "../timer/youVsYou";
import { saveLoadout, getSavedLoadout, clearLoadout } from "../timer/loadout";
import { installMockWindowLocalStorage } from "./mockStorage";
import type { FocusSession } from "../sessions";
import type { GhostRunRecord } from "../timer/ghostRace";

function makeSession(overrides: Partial<FocusSession>): FocusSession {
  return {
    id: Math.random().toString(36).slice(2),
    taskId: "t1",
    taskTitle: "Deep work",
    plannedMinutes: 25,
    actualMinutes: 25,
    endedAt: Date.now(),
    status: "completed",
    ...overrides,
  };
}

function makeGhostRun(overrides: Partial<GhostRunRecord>): GhostRunRecord {
  return {
    id: Math.random().toString(36).slice(2),
    durationMinutes: 25,
    actualMinutes: 25,
    score: 85,
    unbrokenMaxStreakSec: 900,
    pausesCount: 1,
    totalPausedSec: 30,
    minuteCurve: Array.from({ length: 25 }, () => 0.9),
    createdAt: Date.now(),
    ...overrides,
  };
}

describe("computeSameHourShadow", () => {
  const now = new Date(2026, 11, 22, 15, 0, 0).getTime(); // Tuesday 3:00 PM

  it("returns null when fewer than 3 comparable past weekdays exist", () => {
    const sessions = [
      makeSession({ startedAt: new Date(2026, 11, 15, 10, 0).getTime(), endedAt: new Date(2026, 11, 15, 10, 30).getTime(), actualMinutes: 30 }),
      makeSession({ startedAt: new Date(2026, 11, 8, 10, 0).getTime(), endedAt: new Date(2026, 11, 8, 10, 30).getTime(), actualMinutes: 30 }),
    ];
    expect(computeSameHourShadow(sessions, now)).toBeNull();
  });

  it("computes median across past matching weekdays and excludes partial/late sessions", () => {
    const sessions = [
      // Past 3 Tuesdays before 3 PM: 30, 50, 60 -> median 50
      makeSession({ startedAt: new Date(2026, 11, 15, 10, 0).getTime(), endedAt: new Date(2026, 11, 15, 10, 30).getTime(), actualMinutes: 30 }),
      makeSession({ startedAt: new Date(2026, 11, 8, 11, 0).getTime(), endedAt: new Date(2026, 11, 8, 11, 50).getTime(), actualMinutes: 50 }),
      makeSession({ startedAt: new Date(2026, 11, 1, 9, 0).getTime(), endedAt: new Date(2026, 11, 1, 10, 0).getTime(), actualMinutes: 60 }),
      // After 3 PM -> excluded
      makeSession({ startedAt: new Date(2026, 11, 15, 17, 0).getTime(), endedAt: new Date(2026, 11, 15, 18, 0).getTime(), actualMinutes: 60 }),
      // Aborted -> excluded
      makeSession({ startedAt: new Date(2026, 11, 15, 12, 0).getTime(), endedAt: new Date(2026, 11, 15, 12, 20).getTime(), actualMinutes: 20, status: "aborted" }),
      // Today: 40m completed
      makeSession({ startedAt: new Date(2026, 11, 22, 13, 0).getTime(), endedAt: new Date(2026, 11, 22, 13, 40).getTime(), actualMinutes: 40 }),
    ];

    const res = computeSameHourShadow(sessions, now);
    expect(res).not.toBeNull();
    expect(res?.typicalMinutes).toBe(50);
    expect(res?.todayMinutes).toBe(40);
    expect(res?.deltaMinutes).toBe(-10);
    expect(res?.comparableDays).toBe(3);
    expect(res?.summary).toContain("10m to match");
  });
});

describe("findFirstDipMinute", () => {
  it("returns null for spotless curves and 1-indexed minute for first <0.9 dip", () => {
    expect(findFirstDipMinute([1, 0.95, 0.9])).toBeNull();
    expect(findFirstDipMinute([1, 1, 0.85, 0.7])).toBe(3);
  });
});

describe("selectFairFightGhost", () => {
  const afternoon = new Date(2026, 11, 26, 14, 0, 0).getTime();

  it("excludes Warm up 3m and requires >= 3 matching window runs", () => {
    const runs = [
      makeGhostRun({ createdAt: new Date(2026, 11, 25, 14, 0).getTime(), score: 80 }),
      makeGhostRun({ createdAt: new Date(2026, 11, 24, 15, 0).getTime(), score: 90 }),
    ];
    expect(selectFairFightGhost(runs, 3, afternoon)).toBeNull();
    expect(selectFairFightGhost(runs, 25, afternoon)).toBeNull();
  });

  it("trims outliers when >= 5 runs exist and picks the real run closest to median", () => {
    const runs = [
      makeGhostRun({ id: "outlier-low", createdAt: new Date(2026, 11, 25, 13, 0).getTime(), score: 35 }),
      makeGhostRun({ id: "mid-a", createdAt: new Date(2026, 11, 24, 14, 0).getTime(), score: 78 }),
      makeGhostRun({ id: "mid-b", createdAt: new Date(2026, 11, 23, 15, 0).getTime(), score: 84 }),
      makeGhostRun({ id: "mid-c", createdAt: new Date(2026, 11, 22, 16, 0).getTime(), score: 88 }),
      makeGhostRun({ id: "outlier-high", createdAt: new Date(2026, 11, 21, 12, 30).getTime(), score: 100 }),
      // Wrong window (morning) -> ignored
      makeGhostRun({ id: "wrong-win", createdAt: new Date(2026, 11, 25, 8, 0).getTime(), score: 84 }),
    ];

    const match = selectFairFightGhost(runs, 25, afternoon);
    expect(match).not.toBeNull();
    expect(match?.run.id).toBe("mid-b");
    expect(match?.window).toBe("afternoon");
    expect(match?.targetScore).toBe(84);
  });
});

describe("selectMicroRematch", () => {
  const now = new Date(2026, 11, 26, 16, 0, 0).getTime();

  it("picks the most recent aborted/cancelled run >= 2m within 48h and respects dismissal", () => {
    const sessions = [
      makeSession({ id: "old", status: "aborted", actualMinutes: 15, endedAt: now - 50 * 3600_000 }),
      makeSession({ id: "tiny", status: "aborted", actualMinutes: 1, endedAt: now - 1 * 3600_000 }),
      makeSession({ id: "recent", status: "aborted", actualMinutes: 11, taskTitle: "API refactor", endedAt: now - 3 * 3600_000 }),
      makeSession({ id: "completed", status: "completed", actualMinutes: 25, endedAt: now - 30 * 60_000 }),
    ];

    const rematch = selectMicroRematch(sessions, now);
    expect(rematch).not.toBeNull();
    expect(rematch?.sessionId).toBe("recent");
    expect(rematch?.label).toBe("Pass 11m");

    expect(selectMicroRematch(sessions, now, "recent")).toBeNull();
  });
});

describe("shouldRecommendRest (anti-tilt circuit breaker)", () => {
  const now = new Date(2026, 11, 26, 16, 0, 0).getTime();

  it("recommends rest after 2 early breaks within the rolling 60m window", () => {
    const sessions = [
      makeSession({ status: "aborted", endedAt: now - 15 * 60_000 }),
      makeSession({ status: "cancelled", endedAt: now - 40 * 60_000 }),
      // Older than 60m -> ignored
      makeSession({ status: "aborted", endedAt: now - 90 * 60_000 }),
    ];

    const status = shouldRecommendRest(sessions, now);
    expect(status.recommendRest).toBe(true);
    expect(status.recentEarlyBreaks).toBe(2);
    expect(status.reason).toBe("early_breaks");
  });

  it("stays clear with 1 early break and respects optional user wind-down hour", () => {
    const oneBreak = [makeSession({ status: "aborted", endedAt: now - 10 * 60_000 })];
    expect(shouldRecommendRest(oneBreak, now).recommendRest).toBe(false);
    expect(shouldRecommendRest(oneBreak, now, 16)).toEqual({
      recommendRest: true,
      recentEarlyBreaks: 1,
      reason: "wind_down",
    });
  });
});

describe("annotateSessionMoves", () => {
  it("labels Book Opening and Clean Run (!!) for spotless 10m+ sessions", () => {
    const res = annotateSessionMoves(Array.from({ length: 12 }, () => 1));
    expect(res.opening).toBe("Book Opening");
    expect(res.highlight).toBe("Clean Run (!!)");
    expect(res.dipCallout).toBeNull();
  });

  it("emits one soft dip callout and detects Steady Recovery", () => {
    const res = annotateSessionMoves([1, 1, 1, 0.7, 0.9, 0.95, 1]);
    expect(res.opening).toBe("Book Opening");
    expect(res.highlight).toBe("Steady Recovery");
    expect(res.dipCallout).toEqual({ minute: 4, label: "Early dip · min 4" });
  });
});

describe("Hot-Drop Loadout persistence", () => {
  it("saves, reads, and clears the last focus loadout", () => {
    const mock = installMockWindowLocalStorage();
    try {
      expect(getSavedLoadout()).toBeNull();
      saveLoadout({ taskId: "t-9", taskTitle: "Finish auth", minutes: 25, lastNote: "line 42" });
      const loaded = getSavedLoadout();
      expect(loaded?.taskId).toBe("t-9");
      expect(loaded?.taskTitle).toBe("Finish auth");
      expect(loaded?.minutes).toBe(25);
      expect(loaded?.lastNote).toBe("line 42");
      clearLoadout();
      expect(getSavedLoadout()).toBeNull();
    } finally {
      mock.cleanup();
    }
  });
});
