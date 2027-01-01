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

/**
 * Pure merge of local and cloud expedition states so offline progress is never lost.
 * Keeps the highest currentLevel, unions completed levels (preserving any Crown),
 * and unions unlocked beacon skins.
 */
export function mergeExpeditionStates(
  local: ExpeditionState,
  cloud: ExpeditionState
): ExpeditionState {
  const mergedCompleted: Record<number, CompletedExpeditionEntry> = { ...cloud.completed };
  for (const [key, entry] of Object.entries(local.completed)) {
    const lvl = Number(key);
    const existing = mergedCompleted[lvl];
    if (!existing) {
      mergedCompleted[lvl] = entry;
    } else {
      mergedCompleted[lvl] = {
        clearedAt: Math.min(existing.clearedAt, entry.clearedAt),
        actualMinutes: Math.max(existing.actualMinutes, entry.actualMinutes),
        crown: Boolean(existing.crown || entry.crown),
      };
    }
  }

  const unlockedSet = new Set([...cloud.unlockedSkinIds, ...local.unlockedSkinIds, "amber"]);
  const lastClearedDate =
    local.lastClearedDate && cloud.lastClearedDate
      ? local.lastClearedDate > cloud.lastClearedDate
        ? local.lastClearedDate
        : cloud.lastClearedDate
      : local.lastClearedDate || cloud.lastClearedDate || null;

  return {
    currentLevel: Math.max(local.currentLevel, cloud.currentLevel),
    lastClearedDate,
    completed: mergedCompleted,
    unlockedSkinIds: Array.from(unlockedSet),
    selectedBeaconSkinId: local.selectedBeaconSkinId || cloud.selectedBeaconSkinId || "amber",
  };
}

export async function pushExpeditionToCloud(state: ExpeditionState): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    const { createClient } = await import("@/lib/supabase/client");
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    await supabase.from("expedition_progress").upsert({
      user_id: user.id,
      current_level: state.currentLevel,
      last_cleared_date: state.lastClearedDate,
      completed: state.completed,
      unlocked_skin_ids: state.unlockedSkinIds,
      selected_beacon_skin_id: state.selectedBeaconSkinId,
      updated_at: new Date().toISOString(),
    });
  } catch (err) {
    console.warn("Failed to sync expedition progress to Supabase:", err);
  }
}

export async function syncExpeditionFromCloud(): Promise<ExpeditionState> {
  const local = getStoredExpeditionState();
  if (typeof window === "undefined") return local;
  try {
    const { createClient } = await import("@/lib/supabase/client");
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return local;

    const { data, error } = await supabase
      .from("expedition_progress")
      .select("current_level, last_cleared_date, completed, unlocked_skin_ids, selected_beacon_skin_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error || !data) {
      if (Object.keys(local.completed).length > 0) {
        void pushExpeditionToCloud(local);
      }
      return local;
    }

    const cloud: ExpeditionState = {
      currentLevel: data.current_level ?? 1,
      lastClearedDate: data.last_cleared_date ?? null,
      completed: (data.completed as Record<number, CompletedExpeditionEntry>) || {},
      unlockedSkinIds: Array.isArray(data.unlocked_skin_ids) && data.unlocked_skin_ids.length > 0
        ? data.unlocked_skin_ids
        : ["amber"],
      selectedBeaconSkinId: data.selected_beacon_skin_id || "amber",
    };

    const merged = mergeExpeditionStates(local, cloud);
    saveExpeditionState(merged);
    if (
      merged.currentLevel !== cloud.currentLevel ||
      Object.keys(merged.completed).length !== Object.keys(cloud.completed).length
    ) {
      void pushExpeditionToCloud(merged);
    }
    return merged;
  } catch (err) {
    console.warn("Failed to load expedition progress from Supabase:", err);
    return local;
  }
}
