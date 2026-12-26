import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  isDailyLifeLineAvailable,
  useDailyLifeLine,
  getStoredRestTokens,
  setStoredRestTokens,
  getStoredLoanDebt,
  setStoredLoanDebt,
  getActiveRestPass,
  setActiveRestPass,
} from "../rewards/restTokens";
import { xpToNext, levelFromXp, levelProgress } from "../xp/levels";
import { installMockWindowLocalStorage } from "./mockStorage";

describe("restTokens & challenge loan storage", () => {
  let mock: ReturnType<typeof installMockWindowLocalStorage>;

  beforeEach(() => {
    mock = installMockWindowLocalStorage();
  });

  afterEach(() => {
    mock.cleanup();
  });

  it("clamps and rounds stored rest tokens and handles invalid values", () => {
    expect(getStoredRestTokens()).toBe(0);
    setStoredRestTokens(12.6);
    expect(getStoredRestTokens()).toBe(13);
    setStoredRestTokens(-5);
    expect(getStoredRestTokens()).toBe(0);
    mock.mockLocalStorage.setItem("focura.rest_tokens", "not-a-number");
    expect(getStoredRestTokens()).toBe(0);
  });

  it("clamps and rounds stored challenge loan debt", () => {
    expect(getStoredLoanDebt()).toBe(0);
    setStoredLoanDebt(4.4);
    expect(getStoredLoanDebt()).toBe(4);
    setStoredLoanDebt(-3);
    expect(getStoredLoanDebt()).toBe(0);
  });

  it("allows daily lifeline once per calendar day", () => {
    expect(isDailyLifeLineAvailable()).toBe(true);
    expect(useDailyLifeLine()).toBe(true);
    expect(isDailyLifeLineAvailable()).toBe(false);
    expect(useDailyLifeLine()).toBe(false);
  });

  it("returns active rest passes and automatically clears expired ones", () => {
    const active = {
      id: "p1",
      name: "Tea Break",
      icon: "cup",
      startedAt: Date.now(),
      durationMinutes: 10,
    };
    setActiveRestPass(active);
    expect(getActiveRestPass()?.id).toBe("p1");

    const expired = {
      ...active,
      startedAt: Date.now() - 20 * 60_000,
    };
    setActiveRestPass(expired);
    expect(getActiveRestPass()).toBeNull();
    expect(mock.mockLocalStorage.getItem("focura.active_rest_pass")).toBeNull();
  });
});

describe("xp levels", () => {
  it("computes progressive XP thresholds", () => {
    expect(xpToNext(1)).toBe(100);
    expect(xpToNext(2)).toBeGreaterThan(xpToNext(1));
  });

  it("maps total XP to levels and remaining progress", () => {
    expect(levelFromXp(0)).toBe(1);
    expect(levelFromXp(99)).toBe(1);
    expect(levelFromXp(100)).toBe(2);

    const prog = levelProgress(125);
    expect(prog.level).toBe(2);
    expect(prog.current).toBe(25);
    expect(prog.required).toBe(xpToNext(2));
  });
});
