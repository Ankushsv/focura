import { describe, it, expect } from "vitest";
import {
  LEDGER_FRAGMENTS,
  MERIDIAN_ACTS,
  detectWeatheredSeams,
  getAllMeridianStations,
  getMeridianStation,
} from "../expedition/meridianStory";

describe("The Meridian Weir 100-day story bible", () => {
  it("defines 5 cohesive acts and 100 continuous stations", () => {
    expect(MERIDIAN_ACTS).toHaveLength(5);
    const all = getAllMeridianStations();
    expect(all).toHaveLength(100);
    expect(all[0].day).toBe(1);
    expect(all[99].day).toBe(100);
    expect(all[0].act.title).toBe("The Salt Harbor");
    expect(all[99].act.title).toBe("The Lavender Spillway");
  });

  it("enforces anti-burnout curve guardrails: 30m D1, x5 hearths, 60m D99 taper, 180m D100", () => {
    expect(getMeridianStation(1).durationMinutes).toBe(30);
    expect(getMeridianStation(5).isHearth).toBe(true);
    expect(getMeridianStation(5).durationMinutes).toBe(25);
    expect(getMeridianStation(50).isLock).toBe(true);
    expect(getMeridianStation(50).durationMinutes).toBe(85);
    expect(getMeridianStation(99).durationMinutes).toBe(60);
    expect(getMeridianStation(99).isHearth).toBe(true);
    expect(getMeridianStation(100).durationMinutes).toBe(180);
    expect(getMeridianStation(100).isLock).toBe(true);

    // Non-lock days stay capped at <= 115m
    for (let d = 1; d <= 99; d++) {
      const s = getMeridianStation(d);
      if (!s.isLock) {
        expect(s.durationMinutes).toBeLessThanOrEqual(115);
      }
    }
  });

  it("contains exactly 25 sparse Keeper #09 Ledger fragments", () => {
    expect(LEDGER_FRAGMENTS).toHaveLength(25);
    expect(getMeridianStation(1).ledger?.title).toBe("Pier Zero");
    expect(getMeridianStation(50).ledger?.title).toBe("Lock V: Kiln No. 7");
    expect(getMeridianStation(99).ledger?.title).toBe("The Threshold Bench");
  });

  it("detects Weathered Seams only when >= 3 days elapse between cleared stations", () => {
    const dayMs = 86_400_000;
    const seams = detectWeatheredSeams({
      1: { clearedAt: 1000 },
      2: { clearedAt: 1000 + dayMs * 1 },
      3: { clearedAt: 1000 + dayMs * 5 }, // 4-day gap -> seam on day 3
      4: { clearedAt: 1000 + dayMs * 6 },
    });
    expect(seams.has(2)).toBe(false);
    expect(seams.has(3)).toBe(true);
    expect(seams.has(4)).toBe(false);
  });
});
