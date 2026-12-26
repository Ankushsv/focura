/**
 * Hot-Drop Loadout & Warm-Lobby Requeue persistence.
 * Stores the last focus setup locally so returning to work takes 1 tap
 * with zero cold-start friction.
 */

export const LOADOUT_STORAGE_KEY = "focura.loadout.v1";

export interface FocusLoadout {
  taskId: string | null;
  taskTitle: string;
  minutes: number;
  lastNote?: string;
  savedAt: number;
}

export function getSavedLoadout(): FocusLoadout | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(LOADOUT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<FocusLoadout>;
    if (!parsed || typeof parsed.minutes !== "number" || !parsed.taskTitle) return null;
    return {
      taskId: parsed.taskId ?? null,
      taskTitle: parsed.taskTitle,
      minutes: Math.max(1, Math.round(parsed.minutes)),
      lastNote: parsed.lastNote,
      savedAt: typeof parsed.savedAt === "number" ? parsed.savedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

export function saveLoadout(loadout: Omit<FocusLoadout, "savedAt">): FocusLoadout {
  const full: FocusLoadout = {
    taskId: loadout.taskId ?? null,
    taskTitle: loadout.taskTitle || "Free Focus",
    minutes: Math.max(1, Math.round(loadout.minutes)),
    lastNote: loadout.lastNote,
    savedAt: Date.now(),
  };
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(LOADOUT_STORAGE_KEY, JSON.stringify(full));
    } catch {
      // Non-fatal if storage unavailable
    }
  }
  return full;
}

export function clearLoadout(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(LOADOUT_STORAGE_KEY);
}
