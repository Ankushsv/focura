import { getLocalDateKey } from "@/lib/sessions";
import { BEACON_SKINS, getExpeditionLevel } from "@/lib/expedition/levels";

export const EXPEDITION_STORAGE_KEY = "focura.expedition.v1";

export interface CompletedExpeditionEntry {
  clearedAt: number;
  actualMinutes: number;
  crown: boolean; // earned when cleared in Challenge Mode
}

export interface ExpeditionState {
  /** Next level waiting to be climbed (1..101; 101 = all 100 cleared) */
  currentLevel: number;
  /** Local YYYY-MM-DD of the most recent cleared expedition level (1-per-day gate) */
  lastClearedDate: string | null;
  completed: Record<number, CompletedExpeditionEntry>;
  unlockedSkinIds: string[];
  selectedBeaconSkinId: string;
}

export function createInitialExpeditionState(): ExpeditionState {
  return {
    currentLevel: 1,
    lastClearedDate: null,
    completed: {},
    unlockedSkinIds: ["amber"],
    selectedBeaconSkinId: "amber",
  };
}

export function getStoredExpeditionState(): ExpeditionState {
  if (typeof window === "undefined") return createInitialExpeditionState();
  try {
    const raw = localStorage.getItem(EXPEDITION_STORAGE_KEY);
    if (!raw) return createInitialExpeditionState();
    const parsed = JSON.parse(raw) as Partial<ExpeditionState>;
    return {
      currentLevel:
        typeof parsed.currentLevel === "number"
          ? Math.max(1, Math.min(101, parsed.currentLevel))
          : 1,
      lastClearedDate:
        typeof parsed.lastClearedDate === "string" ? parsed.lastClearedDate : null,
      completed: parsed.completed && typeof parsed.completed === "object" ? parsed.completed : {},
      unlockedSkinIds: Array.isArray(parsed.unlockedSkinIds) && parsed.unlockedSkinIds.length > 0
        ? parsed.unlockedSkinIds
        : ["amber"],
      selectedBeaconSkinId:
        typeof parsed.selectedBeaconSkinId === "string" ? parsed.selectedBeaconSkinId : "amber",
    };
  } catch {
    return createInitialExpeditionState();
  }
}

export function saveExpeditionState(state: ExpeditionState): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(EXPEDITION_STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

/** True if the user has already cleared an expedition level on the given local calendar date. */
export function hasClearedToday(
  state: ExpeditionState,
  todayKey: string = getLocalDateKey()
): boolean {
  return state.lastClearedDate === todayKey;
}

/** True if the user is allowed to start climbing the specified level today. */
export function canClimbLevelToday(
  state: ExpeditionState,
  level: number,
  todayKey: string = getLocalDateKey()
): boolean {
  if (state.currentLevel > 100) return false;
  if (level !== state.currentLevel) return false;
  return !hasClearedToday(state, todayKey);
}

/**
 * Pure transition: clears the active expedition level.
 * - Enforces permanent camp progression (never resets).
 * - Enforces 1 cleared level per calendar day via todayKey.
 * - Records optional Challenge Mode Crown without overwriting an existing crown.
 */
export function recordLevelCompletion(
  state: ExpeditionState,
  params: {
    level: number;
    actualMinutes: number;
    isChallengeMode: boolean;
    todayKey?: string;
    now?: number;
  }
): { nextState: ExpeditionState; newlyUnlockedSkinId: string | null } {
  const todayKey = params.todayKey ?? getLocalDateKey();
  const now = params.now ?? Date.now();
  const lvl = Math.max(1, Math.min(100, Math.floor(params.level)));

  // Already cleared today or wrong level: idempotent no-op
  if (state.currentLevel !== lvl || hasClearedToday(state, todayKey)) {
    return { nextState: state, newlyUnlockedSkinId: null };
  }

  const def = getExpeditionLevel(lvl);
  const existing = state.completed[lvl];
  const crown = Boolean(params.isChallengeMode || existing?.crown);

  const nextUnlocked = [...state.unlockedSkinIds];
  let newlyUnlockedSkinId: string | null = null;
  if (def.unlockedSkinId && !nextUnlocked.includes(def.unlockedSkinId)) {
    nextUnlocked.push(def.unlockedSkinId);
    newlyUnlockedSkinId = def.unlockedSkinId;
  }

  const nextState: ExpeditionState = {
    ...state,
    currentLevel: Math.min(101, lvl + 1),
    lastClearedDate: todayKey,
    completed: {
      ...state.completed,
      [lvl]: {
        clearedAt: now,
        actualMinutes: Math.max(0, Math.round(params.actualMinutes)),
        crown,
      },
    },
    unlockedSkinIds: nextUnlocked,
  };

  return { nextState, newlyUnlockedSkinId };
}

export function getSelectedBeaconColor(state: ExpeditionState): string {
  const skin = BEACON_SKINS.find((s) => s.id === state.selectedBeaconSkinId);
  return skin?.color ?? BEACON_SKINS[0].color;
}

export function countCrowns(state: ExpeditionState): number {
  return Object.values(state.completed).filter((c) => c.crown).length;
}
