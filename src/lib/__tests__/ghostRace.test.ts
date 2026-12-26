import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  buildGhostTargetCurve,
  getGhostProgressAt,
  computeFlowCombo,
  computeFlowScore,
  saveGhostRun,
  getStoredGhostRuns,
} from "../timer/ghostRace";
import { installMockWindowLocalStorage } from "./mockStorage";

describe("computeFlowCombo", () => {
  it("progresses through combo tiers without any idle-time penalty", () => {
    expect(computeFlowCombo(0)).toEqual({
      multiplier: 1,
      label: "1x Warming Up",
      nextTierSec: 300,
    });
    expect(computeFlowCombo(299).multiplier).toBe(1);
    expect(computeFlowCombo(300)).toEqual({
      multiplier: 2,
      label: "2x Momentum",
      nextTierSec: 600,
    });
    expect(computeFlowCombo(600)).toEqual({
      multiplier: 3,
      label: "3x Locked In",
      nextTierSec: 1200,
    });
    expect(computeFlowCombo(1200)).toEqual({
      multiplier: 4,
      label: "4x Deep Flow",
      nextTierSec: null,
    });
    // Reading quietly for 40 minutes unbroken stays at max tier
    expect(computeFlowCombo(2400).multiplier).toBe(4);
  });
});

describe("computeFlowScore", () => {
  it("returns 0 when elapsed or planned time is non-positive", () => {
    expect(computeFlowScore(0, 1500, 0, 0)).toBe(0);
    expect(computeFlowScore(100, 0, 0, 0)).toBe(0);
  });

  it("awards 100 for a full uninterrupted session", () => {
    expect(computeFlowScore(1500, 1500, 0, 0)).toBe(100);
    expect(computeFlowScore(1800, 1500, 0, 0)).toBe(100);
  });

  it("scales proportionally for partial sessions without pauses", () => {
    expect(computeFlowScore(750, 1500, 0, 0)).toBe(50);
  });

  it("applies pause count (-6 each, capped at 35) and duration (-3 per 30s, capped at 30) penalties", () => {
    // 2 pauses = -12, 60s paused = -6 -> 100 - 18 = 82
    expect(computeFlowScore(1500, 1500, 2, 60)).toBe(82);
    // Extreme penalties cap at 35 + 30 = 65 -> min 35 on a completed session
    expect(computeFlowScore(1500, 1500, 20, 600)).toBe(35);
  });
});

describe("getGhostProgressAt", () => {
  it("returns zero progress for empty curve or zero duration", () => {
    expect(getGhostProgressAt([], 300, 1500)).toEqual({ ghostCleanSec: 0, ghostPct: 0 });
    expect(getGhostProgressAt([1, 1], 300, 0)).toEqual({ ghostCleanSec: 0, ghostPct: 0 });
  });

  it("computes exact cumulative progress across uniform and variable curves", () => {
    expect(getGhostProgressAt([1, 1, 1, 1], 600, 1200)).toEqual({
      ghostCleanSec: 600,
      ghostPct: 50,
    });

    // Slot 0 (0-60s): 1.0 * 60 = 60s; Slot 1 (60-120s): 0.5 * 30 = 15s -> 75s / 120s = 62.5%
    const res = getGhostProgressAt([1, 0.5], 90, 120);
    expect(res.ghostCleanSec).toBeCloseTo(75, 5);
    expect(res.ghostPct).toBeCloseTo(62.5, 5);
  });

  it("clamps elapsedSec to [0, totalDurationSec]", () => {
    expect(getGhostProgressAt([1, 1], -50, 120).ghostPct).toBe(0);
    expect(getGhostProgressAt([1, 1], 999, 120).ghostPct).toBe(100);
  });
});

describe("Ghost Race storage, target curves, and PR tracking", () => {
  let mock: ReturnType<typeof installMockWindowLocalStorage>;

  beforeEach(() => {
    mock = installMockWindowLocalStorage();
  });

  afterEach(() => {
    mock.cleanup();
  });

  it("returns expected defaults when no runs are stored", () => {
    expect(buildGhostTargetCurve("off", 25)).toEqual({
      curve: [],
      targetScore: 0,
      label: "Off",
    });

    const pure = buildGhostTargetCurve("pure", 25);
    expect(pure.targetScore).toBe(100);
    expect(pure.curve).toHaveLength(25);
    expect(pure.curve.every((v) => v === 1)).toBe(true);

    const baseline = buildGhostTargetCurve("baseline", 25);
    expect(baseline.targetScore).toBe(88);
    expect(baseline.curve).toHaveLength(25);

    const prStarter = buildGhostTargetCurve("pr", 25);
    expect(prStarter.targetScore).toBe(90);
    expect(prStarter.label).toContain("Starter Ghost");
  });

  it("skips persisting runs shorter than 2 minutes", () => {
    const result = saveGhostRun(
      {
        durationMinutes: 25,
        actualMinutes: 1,
        score: 95,
        unbrokenMaxStreakSec: 60,
        pausesCount: 0,
        totalPausedSec: 0,
        minuteCurve: [1],
      },
      "pr"
    );
    expect(result.isNewPr).toBe(false);
    expect(getStoredGhostRuns()).toHaveLength(0);
  });

  it("saves valid runs, detects PRs, and uses best matching PR curve", () => {
    const first = saveGhostRun(
      {
        durationMinutes: 25,
        actualMinutes: 25,
        score: 88,
        unbrokenMaxStreakSec: 900,
        pausesCount: 1,
        totalPausedSec: 30,
        minuteCurve: Array.from({ length: 25 }, () => 0.88),
      },
      "pr"
    );
    expect(first.isNewPr).toBe(true);
    expect(first.beatGhost).toBe(false); // starter ghost is 90
    expect(first.maxCombo).toBe(3);

    const second = saveGhostRun(
      {
        durationMinutes: 25,
        actualMinutes: 25,
        score: 94,
        unbrokenMaxStreakSec: 1200,
        pausesCount: 1,
        totalPausedSec: 0,
        minuteCurve: Array.from({ length: 25 }, () => 0.94),
      },
      "pr"
    );
    expect(second.isNewPr).toBe(true);
    expect(second.beatGhost).toBe(true);
    expect(second.maxCombo).toBe(4);

    const target = buildGhostTargetCurve("pr", 25);
    expect(target.targetScore).toBe(94);
    expect(target.label).toBe("PR Ghost (94%)");
  });
});
