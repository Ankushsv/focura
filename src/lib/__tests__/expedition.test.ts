import { describe, it, expect } from "vitest";
import {
  EXPEDITION_BIOMES,
  getAllExpeditionLevels,
  getExpeditionLevel,
} from "../expedition/levels";
import {
  canClimbLevelToday,
  countCrowns,
  createInitialExpeditionState,
  hasClearedToday,
  mergeExpeditionStates,
  recordLevelCompletion,
} from "../expedition/state";

describe("100-day expedition level generator", () => {
  it("generates exactly 100 levels across 5 biomes of 20 levels each", () => {
    const all = getAllExpeditionLevels();
    expect(all).toHaveLength(100);
    expect(EXPEDITION_BIOMES).toHaveLength(5);
    expect(all[0].biome.id).toBe("highland-valley");
    expect(all[20].biome.id).toBe("night-train");
    expect(all[40].biome.id).toBe("desert");
    expect(all[60].biome.id).toBe("deep-sea");
    expect(all[80].biome.id).toBe("orbital");
  });

  it("uses a heavier starting curve (30m Day 1), recovery dips, Day 99 taper, and 180m Day 100", () => {
    expect(getExpeditionLevel(1).durationMinutes).toBe(30);
    expect(getExpeditionLevel(5).isRecoveryDay).toBe(true);
    expect(getExpeditionLevel(5).durationMinutes).toBeLessThan(getExpeditionLevel(4).durationMinutes);
    expect(getExpeditionLevel(99).durationMinutes).toBe(60);
    expect(getExpeditionLevel(99).isRecoveryDay).toBe(true);
    expect(getExpeditionLevel(100).durationMinutes).toBe(180);
    expect(getExpeditionLevel(100).isMilestone).toBe(true);
  });

  it("keeps Days 1–9 calm/steady before introducing twists", () => {
    for (let i = 1; i <= 9; i++) {
      expect(getExpeditionLevel(i).twist).toBe("steady");
    }
    expect(getExpeditionLevel(10).twist).toBe("milestone_aura");
    expect(getExpeditionLevel(10).unlockedSkinId).toBe("emerald");
  });
});

describe("100-day expedition state progression", () => {
  it("allows clearing only 1 level per calendar day and preserves permanent camps", () => {
    const s0 = createInitialExpeditionState();
    expect(canClimbLevelToday(s0, 1, "2027-01-02")).toBe(true);
    expect(canClimbLevelToday(s0, 2, "2027-01-02")).toBe(false);

    const { nextState: s1 } = recordLevelCompletion(s0, {
      level: 1,
      actualMinutes: 30,
      isChallengeMode: false,
      todayKey: "2027-01-02",
    });

    expect(s1.currentLevel).toBe(2);
    expect(hasClearedToday(s1, "2027-01-02")).toBe(true);
    expect(canClimbLevelToday(s1, 2, "2027-01-02")).toBe(false);

    // Missed 5 days later -> camp stays pitched at Level 2 (never resets to 1)
    expect(canClimbLevelToday(s1, 2, "2027-01-07")).toBe(true);
  });

  it("records optional Challenge Mode crowns and unlocks milestone beacon skins", () => {
    let state = createInitialExpeditionState();
    for (let lvl = 1; lvl <= 10; lvl++) {
      const res = recordLevelCompletion(state, {
        level: lvl,
        actualMinutes: getExpeditionLevel(lvl).durationMinutes,
        isChallengeMode: lvl % 2 === 0,
        todayKey: `2027-01-${String(lvl).padStart(2, "0")}`,
      });
      state = res.nextState;
    }

    expect(state.currentLevel).toBe(11);
    expect(countCrowns(state)).toBe(5);
    expect(state.unlockedSkinIds).toContain("emerald");
  });

  it("merges local and cloud states without losing offline progress or crowns", () => {
    const local = {
      currentLevel: 4,
      lastClearedDate: "2027-01-04",
      completed: {
        1: { clearedAt: 100, actualMinutes: 30, crown: true },
        2: { clearedAt: 200, actualMinutes: 35, crown: false },
        3: { clearedAt: 300, actualMinutes: 40, crown: false },
      },
      unlockedSkinIds: ["amber"],
      selectedBeaconSkinId: "emerald",
    };
    const cloud = {
      currentLevel: 3,
      lastClearedDate: "2027-01-03",
      completed: {
        1: { clearedAt: 120, actualMinutes: 30, crown: false },
        2: { clearedAt: 200, actualMinutes: 35, crown: true },
      },
      unlockedSkinIds: ["amber", "emerald"],
      selectedBeaconSkinId: "amber",
    };

    const merged = mergeExpeditionStates(local, cloud);
    expect(merged.currentLevel).toBe(4);
    expect(merged.lastClearedDate).toBe("2027-01-04");
    expect(merged.completed[1].crown).toBe(true);
    expect(merged.completed[2].crown).toBe(true);
    expect(merged.completed[3]).toBeDefined();
    expect(merged.unlockedSkinIds).toContain("emerald");
  });
});
