import { describe, it, expect } from "vitest";
import {
  getSessionAnchorTimestamp,
  getSessionLocalDateKey,
  getLocalDateKey,
  formatDurationHrMin,
  dedupeSessions,
  MIN_LOGGED_SESSION_MINUTES,
  isSessionLongEnoughToLog,
  logSession,
  type FocusSession,
} from "../sessions";

describe("formatDurationHrMin", () => {
  it("formats zero and negative minutes as 0m", () => {
    expect(formatDurationHrMin(0)).toBe("0m");
    expect(formatDurationHrMin(-12)).toBe("0m");
  });

  it("formats durations under 60 minutes", () => {
    expect(formatDurationHrMin(1)).toBe("1m");
    expect(formatDurationHrMin(45)).toBe("45m");
    expect(formatDurationHrMin(59.4)).toBe("59m");
  });

  it("rounds 59.6m up to 1h", () => {
    expect(formatDurationHrMin(59.6)).toBe("1h");
  });

  it("formats exact hours and hours + minutes", () => {
    expect(formatDurationHrMin(60)).toBe("1h");
    expect(formatDurationHrMin(120)).toBe("2h");
    expect(formatDurationHrMin(90)).toBe("1h 30m");
    expect(formatDurationHrMin(125)).toBe("2h 5m");
  });
});

describe("getSessionAnchorTimestamp & overnight attribution", () => {
  it("prefers explicit startedAt over endedAt calculation", () => {
    const startedAt = new Date(2026, 11, 22, 23, 30, 0).getTime();
    const endedAt = new Date(2026, 11, 23, 0, 30, 0).getTime();

    expect(
      getSessionAnchorTimestamp({
        startedAt,
        endedAt,
        actualMinutes: 60,
        plannedMinutes: 60,
      })
    ).toBe(startedAt);
  });

  it("attributes an overnight session (11:30 PM -> 12:30 AM) to the start day", () => {
    const startedAt = new Date(2026, 11, 22, 23, 30, 0).getTime();
    const endedAt = new Date(2026, 11, 23, 0, 30, 0).getTime();

    const key = getSessionLocalDateKey({
      startedAt,
      endedAt,
      actualMinutes: 60,
      plannedMinutes: 60,
    });
    expect(key).toBe("2026-12-22");
  });

  it("falls back to endedAt - actualMinutes when startedAt is absent", () => {
    const endedAt = new Date(2026, 11, 23, 0, 30, 0).getTime();
    const key = getSessionLocalDateKey({
      endedAt,
      actualMinutes: 60,
      plannedMinutes: 60,
    });
    expect(key).toBe("2026-12-22");
  });

  it("uses lostMinutes for cancelled sessions with 0 actualMinutes", () => {
    const endedAt = new Date(2026, 11, 23, 0, 15, 0).getTime();
    const key = getSessionLocalDateKey({
      endedAt,
      actualMinutes: 0,
      lostMinutes: 30,
      plannedMinutes: 60,
    });
    expect(key).toBe("2026-12-22");
  });

  it("formats local date keys with zero-padding", () => {
    expect(getLocalDateKey(new Date(2026, 0, 5, 9, 0, 0))).toBe("2026-01-05");
  });
});

describe("dedupeSessions", () => {
  const baseTime = new Date(2026, 11, 23, 10, 0, 0).getTime();

  function makeSession(overrides: Partial<FocusSession>): FocusSession {
    return {
      id: "id-1",
      taskId: "task-1",
      taskTitle: "Write tests",
      plannedMinutes: 25,
      actualMinutes: 25,
      endedAt: baseTime,
      status: "completed",
      ...overrides,
    };
  }

  it("removes exact duplicate IDs", () => {
    const list = [makeSession({ id: "a" }), makeSession({ id: "a" })];
    expect(dedupeSessions(list)).toHaveLength(1);
  });

  it("collapses different IDs with same title/duration within 15 seconds", () => {
    const localCopy = makeSession({ id: "local-1", endedAt: baseTime });
    const cloudCopy = makeSession({ id: "cloud-1", endedAt: baseTime + 8_000 });
    expect(dedupeSessions([localCopy, cloudCopy])).toHaveLength(1);
  });

  it("prefers the copy with richer metadata (startedAt / non-default status)", () => {
    const sparse = makeSession({ id: "local-1", endedAt: baseTime, status: "completed" });
    const rich = makeSession({
      id: "cloud-1",
      endedAt: baseTime + 3_000,
      startedAt: baseTime - 25 * 60_000,
      status: "aborted",
    });

    const res = dedupeSessions([sparse, rich]);
    expect(res).toHaveLength(1);
    expect(res[0].id).toBe("cloud-1");
    expect(res[0].startedAt).toBeDefined();
    expect(res[0].status).toBe("aborted");
  });

  it("keeps distinct sessions separated by >= 15 seconds", () => {
    const first = makeSession({ id: "s1", endedAt: baseTime });
    const second = makeSession({ id: "s2", endedAt: baseTime + 15_000 });
    expect(dedupeSessions([first, second])).toHaveLength(2);
  });

  it("keeps sessions with different titles even at the same timestamp", () => {
    const a = makeSession({ id: "s1", taskTitle: "Task A", endedAt: baseTime });
    const b = makeSession({ id: "s2", taskTitle: "Task B", endedAt: baseTime });
    expect(dedupeSessions([a, b])).toHaveLength(2);
  });
});

describe("minimum session duration threshold", () => {
  it("exports a 5-minute minimum threshold", () => {
    expect(MIN_LOGGED_SESSION_MINUTES).toBe(5);
  });

  it("rejects sessions under 5 minutes", () => {
    expect(isSessionLongEnoughToLog({ actualMinutes: 0 })).toBe(false);
    expect(isSessionLongEnoughToLog({ actualMinutes: 1 })).toBe(false);
    expect(isSessionLongEnoughToLog({ actualMinutes: 4 })).toBe(false);
    expect(isSessionLongEnoughToLog({ actualMinutes: 4.9 })).toBe(false);
  });

  it("accepts sessions at or above 5 minutes (including lostMinutes for cancelled sessions)", () => {
    expect(isSessionLongEnoughToLog({ actualMinutes: 5 })).toBe(true);
    expect(isSessionLongEnoughToLog({ actualMinutes: 25 })).toBe(true);
    expect(isSessionLongEnoughToLog({ actualMinutes: 0, lostMinutes: 5 })).toBe(true);
  });

  it("skips persisting sessions shorter than 5 minutes in logSession()", async () => {
    const stored = await logSession({
      taskId: null,
      taskTitle: "Accidental click",
      plannedMinutes: 25,
      actualMinutes: 2,
      endedAt: Date.now(),
      status: "aborted",
    });
    expect(stored).toBe(false);
  });
});
