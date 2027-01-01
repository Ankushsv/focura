export type MeridianActId = 1 | 2 | 3 | 4 | 5;

export type MeridianTwistId =
  | "open_watch"
  | "recovery_hearth"
  | "lock_milestone"
  | "veiled_watch"
  | "still_watch";

export interface MeridianAct {
  id: MeridianActId;
  roman: "I" | "II" | "III" | "IV" | "V";
  title: string;
  subtitle: string;
  startDay: number;
  endDay: number;
  platePath: string;
  dominantHex: string;
  accentHex: string;
  waterStartHex: string;
  waterEndHex: string;
  musicalMode: string;
  particleKind: "salt_motes" | "olive_spores" | "dust_drift" | "cistern_drips" | "high_snow";
  thresholdExit: string;
}

export interface LedgerFragment {
  id: string;
  day: number;
  title: string;
  dateStamp: string;
  text: string;
}

export interface MeridianStation {
  day: number; // 1..100
  act: MeridianAct;
  chapterNumber: number; // 1..10
  chapterName: string;
  title: string;
  durationMinutes: number;
  twist: MeridianTwistId;
  twistLabel: string;
  isHearth: boolean; // x5 recovery day
  isLock: boolean; // x0 bronze sluice lock (floods preceding 10 stations)
  lockNumber: number | null; // 1..10
  skyWash: string;
  cameraTransform: string; // subtle day-indexed framing shift within act's master plate
  ledger: LedgerFragment | null;
  cliffhanger: string;
  reachIndex: number; // 1..10
}

export const MERIDIAN_ACTS: MeridianAct[] = [
  {
    id: 1,
    roman: "I",
    title: "The Salt Harbor",
    subtitle: "Low tide, reed-choked pilings & Pier Zero",
    startDay: 1,
    endDay: 20,
    platePath: "/expedition/act-1.jpg",
    dominantHex: "#161A14",
    accentHex: "#7EB59B",
    waterStartHex: "#4E6E64",
    waterEndHex: "#5E8A7C",
    musicalMode: "D Dorian",
    particleKind: "salt_motes",
    thresholdExit: "The Salt-Lock Arch",
  },
  {
    id: 2,
    roman: "II",
    title: "The Olive Viaduct",
    subtitle: "Elevated arches above terraced groves",
    startDay: 21,
    endDay: 40,
    platePath: "/expedition/act-2.jpg",
    dominantHex: "#1F241C",
    accentHex: "#C8AE7D",
    waterStartHex: "#699384",
    waterEndHex: "#78A194",
    musicalMode: "E Aeolian",
    particleKind: "olive_spores",
    thresholdExit: "The Canyon Gate",
  },
  {
    id: 3,
    roman: "III",
    title: "The Terracotta Gorge",
    subtitle: "Red-clay siphon arches & wind-carved chimneys",
    startDay: 41,
    endDay: 60,
    platePath: "/expedition/act-3.jpg",
    dominantHex: "#1E1916",
    accentHex: "#D4846A",
    waterStartHex: "#7EB59B",
    waterEndHex: "#749BAE",
    musicalMode: "A Suspended",
    particleKind: "dust_drift",
    thresholdExit: "The Black Cut Portal",
  },
  {
    id: 4,
    roman: "IV",
    title: "The Obsidian Cisterns",
    subtitle: "Subterranean basalt vaults & roof oculi",
    startDay: 61,
    endDay: 80,
    platePath: "/expedition/act-4.jpg",
    dominantHex: "#0B0F12",
    accentHex: "#A794C8",
    waterStartHex: "#547D8C",
    waterEndHex: "#747FA8",
    musicalMode: "G Deep",
    particleKind: "cistern_drips",
    thresholdExit: "The Upper Vent",
  },
  {
    id: 5,
    roman: "V",
    title: "The Lavender Spillway",
    subtitle: "Cloud-break limestone & The First Gate",
    startDay: 81,
    endDay: 100,
    platePath: "/expedition/act-5.jpg",
    dominantHex: "#16171E",
    accentHex: "#F2C679",
    waterStartHex: "#90A8C8",
    waterEndHex: "#F2C679",
    musicalMode: "D Lydian → D Maj 9",
    particleKind: "high_snow",
    thresholdExit: "The First Gate",
  },
];

const CHAPTER_NAMES: Record<number, string> = {
  1: "Low-Water Steps",
  2: "The Reed Sluices",
  3: "The Signal Cottages",
  4: "The Windbreak Wall",
  5: "Red Marl Flats",
  6: "The Broken Span",
  7: "The Quarry Cut",
  8: "The Chisel Vaults",
  9: "Cloud-Break Stair",
  10: "The First Gate",
};

// Exact 100-day duration curve (5m increments, weekday cap 115m, Locks VII-X 125-180m, Day 99 taper 60m)
const DURATION_TABLE: number[] = [
  // Ch 1 (1-10)
  30, 30, 35, 35, 25, 35, 40, 40, 45, 45,
  // Ch 2 (11-20)
  40, 45, 45, 45, 35, 45, 50, 50, 50, 55,
  // Ch 3 (21-30)
  45, 50, 50, 55, 40, 55, 55, 60, 60, 65,
  // Ch 4 (31-40)
  55, 60, 60, 65, 45, 65, 65, 70, 70, 75,
  // Ch 5 (41-50)
  60, 65, 65, 70, 50, 70, 70, 75, 75, 85,
  // Ch 6 (51-60)
  70, 75, 75, 80, 60, 80, 85, 85, 90, 95,
  // Ch 7 (61-70)
  75, 80, 80, 85, 65, 85, 90, 90, 95, 125,
  // Ch 8 (71-80)
  85, 90, 90, 95, 70, 95, 100, 100, 105, 135,
  // Ch 9 (81-90)
  90, 95, 95, 100, 75, 100, 105, 105, 110, 150,
  // Ch 10 (91-100)
  95, 100, 105, 105, 80, 110, 110, 115, 60, 180,
];

// 25 sparse, understated Field Ledger fragments (Keeper #09)
export const LEDGER_FRAGMENTS: LedgerFragment[] = [
  { id: "ledger-01", day: 1, title: "Pier Zero", dateStamp: "Day 99 (torn)", text: "I stood above the full tarn with my hand on the wheel. I did not turn it. If the water runs again, the silence stops being a promise. Tomorrow, or never." },
  { id: "ledger-02", day: 5, title: "The Net Shed", dateStamp: "Entry 05", text: "The early entries are neat and almost cheerful. Chalk marks every tenth pier, fresh tallow in the hinges, a kettle kept dry beneath an overturned cedar box." },
  { id: "ledger-03", day: 10, title: "Lock I: The Drowned Turnstile", dateStamp: "Entry 10", text: "The bronze gate was not broken by tide or storm. It was greased carefully and lowered evenly from the inside. Someone wanted the valley to rest." },
  { id: "ledger-04", day: 13, title: "Chalk Tally", dateStamp: "Entry 13", text: "Three parallel chalk strokes scratched into the damp inner wall. Their spacing matches the heel of your own boot. You are not walking alone in memory." },
  { id: "ledger-05", day: 15, title: "Weir-Keeper's Silt", dateStamp: "Entry 15", text: "Silence thickens inside the reeds. Keeper #09 stops writing about the weather and begins counting single drips echoing through the dry culverts." },
  { id: "ledger-06", day: 20, title: "The Salt-Lock Arch", dateStamp: "Entry 20", text: "Beyond the coastal gate the land lifts gently onto stone. Reach Two settles beneath still sage water, reflecting sky for the first time in a century." },
  { id: "ledger-07", day: 23, title: "Copper Hum", dateStamp: "Entry 23", text: "Pressed an ear against the dry siphon rail before dusk. Even empty, the long masonry remembers the pitch of moving water." },
  { id: "ledger-08", day: 25, title: "Cottage No. 3", dateStamp: "Entry 25", text: "A brass water-clock stopped precisely at midnight. Dry tea tins stacked in three straight rows beside a chair turned toward the viaduct." },
  { id: "ledger-09", day: 30, title: "Third-Rivet Bridge", dateStamp: "Entry 30", text: "Dual bootprints in the red silt. Keeper #09 did not walk forward here—they paced between Stations 29 and 31 for four days, listening to the wind." },
  { id: "ledger-10", day: 35, title: "Signalman's Gully", dateStamp: "Entry 35", text: "First clear sightline across the dry basin. Far east, the terracotta gorge rises like an old wall with no visible door." },
  { id: "ledger-11", day: 40, title: "Watchman's Cistern", dateStamp: "Entry 40", text: "Carved into sandstone above the gate: 'Shut in drought, opened in silence.' Four flooded spans now hold quiet light behind you." },
  { id: "ledger-12", day: 45, title: "The Clay Threshold", dateStamp: "Entry 45", text: "A kiln-brick windbreak still carrying the faintest trace of forty-year-old woodsmoke. No ash, only clean swept stone." },
  { id: "ledger-13", day: 47, title: "The Abandoned Pack", dateStamp: "Entry 47", text: "A canvas strap knotted patiently to an iron hook—no fray, no panic. Keeper #09 chose to travel lighter into the gorge." },
  { id: "ledger-14", day: 50, title: "Lock V: Kiln No. 7", dateStamp: "Entry 50", text: "The cracked brass plumb-compass lies beside their sharpest line: 'The weir does not block static. Once work stops, stone amplifies whatever was already inside you.'" },
  { id: "ledger-15", day: 55, title: "Catwalk Shelter", dateStamp: "Entry 55", text: "Suspended above the dry ash floor. Ochre dusk softens into cool slate twilight; you can no longer hear the valley you started from." },
  { id: "ledger-16", day: 60, title: "The Buried Sluice", dateStamp: "Entry 60", text: "Seating the counterweight uncovers a dark descending stone throat. The rest of the weir does not climb skyward—it goes beneath the ridge." },
  { id: "ledger-17", day: 65, title: "Tallow Alcove", dateStamp: "Entry 65", text: "The wind ceases completely. One cold drop falls from the vault ceiling into black stone every eleven seconds." },
  { id: "ledger-18", day: 70, title: "The Mirror Well", dateStamp: "Entry 70", text: "Once flooded, the dark cistern turns a narrow roof oculus into a calm inverted sky. Deep stillness stops feeling empty." },
  { id: "ledger-19", day: 74, title: "The Dead Branch-Line", dateStamp: "Entry 74", text: "A sealed side gallery holds seven unlit brass lanterns stacked neatly on dry stone. Earlier Keepers who turned back—not broken, simply unfinished." },
  { id: "ledger-20", day: 75, title: "Drip Gallery", dateStamp: "Entry 75", text: "A thin thread of cold mineral air drifts downward from overhead. Somewhere above this basalt ceiling, the ridge opens to sky." },
  { id: "ledger-21", day: 80, title: "Lock VIII: The Upper Vent", dateStamp: "Entry 80", text: "Beside Keeper #09's folded wool coat rests a copper plate: 'The hundred years are up. The deep spring is full. Leave the noise below.'" },
  { id: "ledger-22", day: 85, title: "High Windbreak", dateStamp: "Entry 85", text: "Frost lines every brass fitting. Below the limestone parapet, the entire cloud deck lies quiet and unbroken." },
  { id: "ledger-23", day: 90, title: "The Silent Vane", dateStamp: "Entry 90", text: "Nine lower reaches now hold standing sky-lit water. Only the glacial tarn waits behind the single bronze wheel ahead." },
  { id: "ledger-24", day: 95, title: "Rim Bench", dateStamp: "Entry 95", text: "Three feet of dry stone between your seat and the morning wind. Beyond this bend, the weir has no walls left." },
  { id: "ledger-25", day: 99, title: "The Threshold Bench", dateStamp: "Entry 99", text: "The exact limestone bench where Keeper #09 tore out Page 99. Their unlit lantern waits beside a blank copper plate. Gather quietly. Tomorrow the gate opens." },
];

const SPECIAL_TITLES: Record<number, string> = {
  1: "Pier Zero",
  5: "Hearth I · The Net Shed",
  10: "Lock I · The Drowned Turnstile",
  13: "Chalk Tally",
  15: "Hearth II · Weir-Keeper's Silt",
  20: "Lock II · The Salt-Lock Arch",
  25: "Hearth III · Cottage No. 3",
  30: "Lock III · Third-Rivet Bridge",
  35: "Hearth IV · Signalman's Gully",
  40: "Lock IV · Watchman's Cistern",
  45: "Hearth V · The Clay Threshold",
  47: "The Abandoned Pack",
  50: "Lock V · Kiln No. 7",
  55: "Hearth VI · Catwalk Shelter",
  60: "Lock VI · The Buried Sluice",
  65: "Hearth VII · Tallow Alcove",
  70: "Lock VII · The Mirror Well",
  74: "The Dead Branch-Line",
  75: "Hearth VIII · Drip Gallery",
  80: "Lock VIII · The Upper Vent",
  85: "Hearth IX · High Windbreak",
  90: "Lock IX · The Silent Vane",
  95: "Hearth X · Rim Bench",
  99: "The Threshold Bench",
  100: "The First Gate",
};

const SKY_WASHES = [
  "rgba(14, 22, 34, 0.00)",
  "rgba(20, 30, 44, 0.08)",
  "rgba(32, 24, 42, 0.07)",
  "rgba(48, 34, 26, 0.06)",
  "rgba(14, 34, 34, 0.06)",
];

export const CLOSING_LEDGER_KEY = "focura.meridian.closing_line.v1";

export function getActForDay(day: number): MeridianAct {
  const clamped = Math.max(1, Math.min(100, Math.floor(day)));
  return MERIDIAN_ACTS.find((a) => clamped >= a.startDay && clamped <= a.endDay) || MERIDIAN_ACTS[0];
}

export function getMeridianStation(rawDay: number): MeridianStation {
  const day = Math.max(1, Math.min(100, Math.floor(rawDay)));
  const act = getActForDay(day);
  const chapterNumber = Math.ceil(day / 10);
  const reachIndex = chapterNumber;
  const chapterName = CHAPTER_NAMES[chapterNumber] || act.title;
  const durationMinutes = DURATION_TABLE[day - 1] ?? 30;
  const isLock = day % 10 === 0;
  const isHearth = day % 10 === 5 || day === 99;
  const lockNumber = isLock ? day / 10 : null;

  let twist: MeridianTwistId = "open_watch";
  let twistLabel = "Open Watch";
  if (isLock) {
    twist = "lock_milestone";
    twistLabel = `Sluice Lock ${lockNumber}`;
  } else if (isHearth) {
    twist = "recovery_hearth";
    twistLabel = day === 99 ? "Pre-Gate Vigil" : "Watchman's Hearth";
  } else if (day === 13 || day === 47 || (day >= 12 && day % 7 === 0)) {
    twist = "veiled_watch";
    twistLabel = "Veiled Watch";
  } else if (day === 74 || (day >= 16 && day % 4 === 0)) {
    twist = "still_watch";
    twistLabel = "Still Watch";
  }

  const localIdx = day - act.startDay; // 0..19
  const panX = Math.round(((localIdx / 19) - 0.5) * 40); // -20px -> +20px
  const scale = (1.035 + (localIdx / 19) * 0.04).toFixed(3);
  const ledger = LEDGER_FRAGMENTS.find((f) => f.day === day) || null;

  const title = SPECIAL_TITLES[day] || `${chapterName} · Stn ${String(day).padStart(2, "0")}`;

  const cliffhanger =
    day === 100
      ? "All ten sluice locks stand open. Water remembers the harbor."
      : day === 99
      ? "Tomorrow: The First Gate awaits."
      : isLock
      ? `Reach ${reachIndex} is flooded. Ahead lies ${CHAPTER_NAMES[chapterNumber + 1] || "the crest"}.`
      : `Tomorrow: Station ${String(day + 1).padStart(2, "0")} — ${SPECIAL_TITLES[day + 1] || CHAPTER_NAMES[Math.ceil((day + 1) / 10)]}.`;

  return {
    day,
    act,
    chapterNumber,
    chapterName,
    title,
    durationMinutes,
    twist,
    twistLabel,
    isHearth,
    isLock,
    lockNumber,
    skyWash: SKY_WASHES[localIdx % SKY_WASHES.length],
    cameraTransform: `translateX(${panX}px) scale(${scale})`,
    ledger,
    cliffhanger,
    reachIndex,
  };
}

export function getAllMeridianStations(): MeridianStation[] {
  return Array.from({ length: 100 }, (_, i) => getMeridianStation(i + 1));
}

/**
 * Option 1A: Detects "Weathered Seams" where the user returned after >= 3 missed calendar days.
 * Returns the day numbers where the line resumed quietly.
 */
export function detectWeatheredSeams(
  completed: Record<number, { clearedAt: number }>
): Set<number> {
  const seams = new Set<number>();
  const sortedDays = Object.keys(completed)
    .map(Number)
    .filter((n) => !Number.isNaN(n))
    .sort((a, b) => a - b);

  for (let i = 1; i < sortedDays.length; i++) {
    const prev = completed[sortedDays[i - 1]];
    const curr = completed[sortedDays[i]];
    if (!prev?.clearedAt || !curr?.clearedAt) continue;
    const gapDays = (curr.clearedAt - prev.clearedAt) / 86_400_000;
    if (gapDays >= 3) {
      seams.add(sortedDays[i]);
    }
  }
  return seams;
}

export function getClosingLedgerLine(): string {
  if (typeof window === "undefined") return "";
  try {
    return localStorage.getItem(CLOSING_LEDGER_KEY) || "";
  } catch {
    return "";
  }
}

export function saveClosingLedgerLine(line: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CLOSING_LEDGER_KEY, line.trim().slice(0, 220));
  } catch {}
}
