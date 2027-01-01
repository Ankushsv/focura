import type { JourneyThemeId } from "@/lib/timer/journeys";

export type BiomeId =
  | "highland-valley"
  | "night-train"
  | "desert"
  | "deep-sea"
  | "orbital";

export type DailyTwistId =
  | "steady"
  | "blind_horizon"
  | "zero_pause_bonus"
  | "milestone_aura";

export interface BeaconSkin {
  id: string;
  name: string;
  color: string;
  glow: string;
  unlockLevel: number;
}

export const BEACON_SKINS: BeaconSkin[] = [
  { id: "amber", name: "Amber Flare", color: "#F2C679", glow: "rgba(242,198,121,0.72)", unlockLevel: 1 },
  { id: "emerald", name: "Emerald Lantern", color: "#7EB59B", glow: "rgba(126,181,155,0.72)", unlockLevel: 10 },
  { id: "pearl", name: "Lunar Pearl", color: "#DDE6F2", glow: "rgba(221,230,242,0.75)", unlockLevel: 30 },
  { id: "aurora", name: "Aurora Spark", color: "#B8A6D9", glow: "rgba(184,166,217,0.75)", unlockLevel: 60 },
  { id: "rose", name: "Rose Summit", color: "#E09A89", glow: "rgba(224,154,137,0.75)", unlockLevel: 100 },
];

export interface BiomeDefinition {
  id: BiomeId;
  name: string;
  sceneId: JourneyThemeId;
  startLevel: number;
  endLevel: number;
  titleBadge: string;
  minMinutes: number;
  maxMinutes: number;
  accentColor: string;
  imagePath: string;
}

export const EXPEDITION_BIOMES: BiomeDefinition[] = [
  {
    id: "highland-valley",
    name: "Highland Valley",
    sceneId: "highland-valley",
    startLevel: 1,
    endLevel: 20,
    titleBadge: "Valley Walker",
    minMinutes: 30,
    maxMinutes: 55,
    accentColor: "#F2C679",
    imagePath: "/journeys/highland-valley.jpg",
  },
  {
    id: "night-train",
    name: "Night Express",
    sceneId: "night-train",
    startLevel: 21,
    endLevel: 40,
    titleBadge: "Night Conductor",
    minMinutes: 50,
    maxMinutes: 75,
    accentColor: "#7EB59B",
    imagePath: "/journeys/night-train.jpg",
  },
  {
    id: "desert",
    name: "Desert Crossing",
    sceneId: "desert",
    startLevel: 41,
    endLevel: 60,
    titleBadge: "Dune Runner",
    minMinutes: 70,
    maxMinutes: 100,
    accentColor: "#D6BE8A",
    imagePath: "/journeys/desert.jpg",
  },
  {
    id: "deep-sea",
    name: "Deep Sea Dive",
    sceneId: "deep-sea",
    startLevel: 61,
    endLevel: 80,
    titleBadge: "Abyss Diver",
    minMinutes: 90,
    maxMinutes: 130,
    accentColor: "#78C2BD",
    imagePath: "/journeys/deep-sea.jpg",
  },
  {
    id: "orbital",
    name: "Summit Ascent",
    sceneId: "orbital",
    startLevel: 81,
    endLevel: 100,
    titleBadge: "Summit Legend",
    minMinutes: 120,
    maxMinutes: 180,
    accentColor: "#B8A6D9",
    imagePath: "/journeys/orbital.jpg",
  },
];

const CAMP_NOTES: string[] = [
  "First step matters most — camp secured.",
  "Quiet consistency outlasts bursts of panic.",
  "Your mind warmed up faster than yesterday.",
  "You stayed when distraction knocked. Remember this.",
  "Recovery is part of the climb, never weakness.",
  "Deep work feels lighter on the other side of minute 15.",
  "Small steady breaths widen the horizon.",
  "Every camp here stays yours forever.",
  "Half the climb is simply showing up calmly.",
  "Milestone reached — look back at how far you came.",
];

export interface ExpeditionLevel {
  level: number; // 1..100
  title: string;
  biome: BiomeDefinition;
  sceneId: JourneyThemeId;
  durationMinutes: number;
  isRecoveryDay: boolean;
  isMilestone: boolean;
  twist: DailyTwistId;
  twistLabel: string;
  twistHint: string;
  /** Subtle atmosphere tint overlay per sub-level inside a biome */
  atmosphereTint: string;
  rewardXp: number;
  bonusTokens: number;
  campNote: string;
  unlockedSkinId: string | null;
}

const ATMOSPHERE_TINTS = [
  "rgba(14, 22, 38, 0.00)", // twilight baseline
  "rgba(18, 28, 52, 0.08)", // deep blue dusk
  "rgba(34, 22, 46, 0.08)", // violet rim
  "rgba(58, 38, 26, 0.07)", // warm pre-dawn
  "rgba(12, 32, 36, 0.07)", // cool mist
];

export function getBiomeForLevel(level: number): BiomeDefinition {
  const clamped = Math.max(1, Math.min(100, Math.floor(level)));
  return (
    EXPEDITION_BIOMES.find((b) => clamped >= b.startLevel && clamped <= b.endLevel) ||
    EXPEDITION_BIOMES[0]
  );
}

/**
 * Deterministic sawtooth acclimatization curve across Levels 1..100.
 * - Day 1 starts heavier at 30m.
 * - Every 5th day (5, 15, 25, ...) dips ~20% for recovery/consolidation.
 * - Day 99 tapers to 60m right before the Day 100 Grand Summit (180m).
 */
export function getExpeditionLevel(rawLevel: number): ExpeditionLevel {
  const level = Math.max(1, Math.min(100, Math.floor(rawLevel)));
  const biome = getBiomeForLevel(level);
  const localIdx = level - biome.startLevel; // 0..19
  const localProgress = localIdx / 19; // 0..1

  const isMilestone = level % 10 === 0;
  const isRecoveryDay = level % 10 === 5 || level === 99;

  // Base linear ramp inside biome
  const rawBase = biome.minMinutes + (biome.maxMinutes - biome.minMinutes) * localProgress;
  // Round to nearest 5 minutes for clean focus blocks
  let durationMinutes = Math.round(rawBase / 5) * 5;

  if (level === 1) {
    durationMinutes = 30;
  } else if (level === 99) {
    durationMinutes = 60; // deliberate taper before Day 100
  } else if (level === 100) {
    durationMinutes = 180; // Grand Summit (3h)
  } else if (isRecoveryDay) {
    durationMinutes = Math.max(25, Math.round((durationMinutes * 0.78) / 5) * 5);
  } else if (isMilestone) {
    durationMinutes = Math.min(180, Math.round((durationMinutes * 1.05) / 5) * 5);
  }

  // Daily twist cadence (Days 1..9 stay calm/steady for onboarding)
  let twist: DailyTwistId = "steady";
  let twistLabel = "Steady Climb";
  let twistHint = "Standard focus climb at your own pace.";

  if (isMilestone) {
    twist = "milestone_aura";
    twistLabel = "Milestone Ascent";
    twistHint = "Signature summit glow and permanent title unlock.";
  } else if (level >= 12 && !isRecoveryDay) {
    if (level % 7 === 0) {
      twist = "blind_horizon";
      twistLabel = "Blind Horizon";
      twistHint = "Clock softly hides during the middle stretch to stop clock-watching.";
    } else if (level % 4 === 0) {
      twist = "zero_pause_bonus";
      twistLabel = "Zero-Pause Bonus";
      twistHint = "Clear this climb without pausing for 2x Rest Tokens.";
    }
  }

  const skinUnlock = BEACON_SKINS.find((s) => s.unlockLevel === level) || null;
  const rewardXp = isMilestone ? 200 + level * 2 : isRecoveryDay ? 80 : 100 + Math.floor(durationMinutes * 0.8);
  const bonusTokens = isRecoveryDay ? 8 : isMilestone ? 15 : Math.max(3, Math.floor(durationMinutes / 10));

  const title =
    level === 100
      ? "The Grand Summit"
      : isMilestone
      ? `${biome.name} Peak`
      : isRecoveryDay
      ? "Basecamp Rest"
      : `${biome.name} · Day ${level}`;

  return {
    level,
    title,
    biome,
    sceneId: biome.sceneId,
    durationMinutes,
    isRecoveryDay,
    isMilestone,
    twist,
    twistLabel,
    twistHint,
    atmosphereTint: ATMOSPHERE_TINTS[localIdx % ATMOSPHERE_TINTS.length],
    rewardXp,
    bonusTokens,
    campNote: CAMP_NOTES[(level - 1) % CAMP_NOTES.length],
    unlockedSkinId: skinUnlock ? skinUnlock.id : null,
  };
}

export function getAllExpeditionLevels(): ExpeditionLevel[] {
  return Array.from({ length: 100 }, (_, i) => getExpeditionLevel(i + 1));
}
