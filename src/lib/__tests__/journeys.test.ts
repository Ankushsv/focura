import { describe, it, expect } from "vitest";
import {
  JOURNEY_LIST,
  JOURNEY_THEMES,
  computeJourneyTelemetry,
  formatJourneyClock,
  getPolylineLength,
  getStoredVisualTheme,
  isJourneyTheme,
  samplePolyline,
  buildPartialPolylinePath,
  computeCampBreakMinutes,
} from "../timer/journeys";

describe("journey themes & helpers", () => {
  it("defines all 6 journey themes with 3 milestones each", () => {
    expect(JOURNEY_LIST).toHaveLength(6);
    for (const theme of JOURNEY_LIST) {
      expect(theme.milestones).toHaveLength(3);
      expect(theme.trailPoints.length).toBeGreaterThanOrEqual(5);
      expect(theme.milestones[2].kind).toBe("summit");
      expect(theme.milestones[2].t).toBe(1);
    }
  });

  it("validates journey theme IDs properly", () => {
    expect(isJourneyTheme("alpine")).toBe(true);
    expect(isJourneyTheme("highland-valley")).toBe(true);
    expect(isJourneyTheme("deep-sea")).toBe(true);
    expect(isJourneyTheme("orbital")).toBe(true);
    expect(isJourneyTheme("desert")).toBe(true);
    expect(isJourneyTheme("night-train")).toBe(true);
    expect(isJourneyTheme("ring")).toBe(false);
    expect(isJourneyTheme("unknown")).toBe(false);
  });

  it("defaults stored visual theme to ring in non-browser environment", () => {
    expect(getStoredVisualTheme()).toBe("ring");
  });

  it("samples polyline start, midpoint, and end accurately", () => {
    const pts = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 100 },
    ];
    expect(getPolylineLength(pts)).toBe(200);
    expect(samplePolyline(pts, 0)).toEqual({ x: 0, y: 0 });
    expect(samplePolyline(pts, 0.5)).toEqual({ x: 100, y: 0 });
    expect(samplePolyline(pts, 1)).toEqual({ x: 100, y: 100 });
    expect(samplePolyline(pts, 0.25)).toEqual({ x: 50, y: 0 });
  });

  it("builds partial polyline path proportional to progress", () => {
    const pts = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
    ];
    expect(buildPartialPolylinePath(pts, 0)).toBe("");
    expect(buildPartialPolylinePath(pts, 0.5)).toBe("M 0.0 0.0 L 50.0 0.0");
    expect(buildPartialPolylinePath(pts, 1)).toBe("M 0.0 0.0 L 100.0 0.0");
  });

  it("computes single-block telemetry across 3 visual legs", () => {
    const alpine = JOURNEY_THEMES.alpine;
    const start = computeJourneyTelemetry(alpine, {
      progressPct: 0,
      isMultiCycle: false,
      completedCycles: 0,
      isBreakMode: false,
    });
    expect(start.legIndex).toBe(1);
    expect(start.nextMilestoneLabel).toBe("CAMP 1");
    expect(start.metricValue).toBe(1000);

    const mid = computeJourneyTelemetry(alpine, {
      progressPct: 55,
      isMultiCycle: false,
      completedCycles: 0,
      isBreakMode: false,
    });
    expect(mid.legIndex).toBe(2);
    expect(mid.nextMilestoneLabel).toBe("CAMP 2");

    const done = computeJourneyTelemetry(alpine, {
      progressPct: 100,
      isMultiCycle: false,
      completedCycles: 0,
      isBreakMode: false,
    });
    expect(done.nextMilestoneLabel).toBe("COMPLETE");
    expect(done.metricValue).toBe(5230);
  });

  it("maps multi-cycle Pomodoro breaks directly onto the reached camp", () => {
    const alpine = JOURNEY_THEMES.alpine;
    const atCamp1Break = computeJourneyTelemetry(alpine, {
      progressPct: 20,
      isMultiCycle: true,
      completedCycles: 0,
      isBreakMode: true,
    });
    expect(atCamp1Break.progressT).toBe(alpine.milestones[0].t);
    expect(atCamp1Break.activeCampIndex).toBe(0);
    expect(atCamp1Break.legIndex).toBe(1);
  });

  it("formats countdown clock for under and over 1 hour", () => {
    expect(formatJourneyClock(2011)).toBe("33:31");
    expect(formatJourneyClock(3665)).toBe("1:01:05");
    expect(formatJourneyClock(0)).toBe("00:00");
  });

  it("scales optional non-Pomodoro camp rest duration by session length", () => {
    expect(computeCampBreakMinutes(25)).toBe(0);
    expect(computeCampBreakMinutes(44)).toBe(0);
    expect(computeCampBreakMinutes(45)).toBe(5);
    expect(computeCampBreakMinutes(60)).toBe(5);
    expect(computeCampBreakMinutes(90)).toBe(10);
    expect(computeCampBreakMinutes(180)).toBe(15);
  });
});
