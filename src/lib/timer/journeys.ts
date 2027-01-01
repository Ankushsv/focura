export type JourneyThemeId =
  | "alpine"
  | "highland-valley"
  | "deep-sea"
  | "orbital"
  | "desert"
  | "night-train";

export type VisualThemeId = "ring" | JourneyThemeId;

export const VISUAL_THEME_STORAGE_KEY = "focura.timer.visual_theme";

export interface Point {
  x: number; // SVG viewBox 0..1440
  y: number; // SVG viewBox 0..900
}

export interface JourneyMilestone {
  id: string;
  label: string;
  /** Progress fraction along trail (0..1) */
  t: number;
  /** Display metric value at this milestone */
  value: number;
  /** Marker style */
  kind: "camp" | "summit";
}

export interface JourneyAnnotation {
  text: string;
  x: number;
  y: number;
}

export interface JourneyTheme {
  id: JourneyThemeId;
  name: string;
  subtitle: string;
  unit: string;
  startValue: number;
  endValue: number;
  /** Optional real audio track path (drop file into public/audio/<id>.mp3) */
  audioTrackUrl: string;
  /** Optional painterly illustration image for overhead diorama themes */
  backgroundImage?: string;
  /** Optional metric readout label prefix (e.g. "ALTITUDE") */
  metricPrefix?: string;
  /** Color palette */
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  silhouetteBack: string;
  silhouetteMid: string;
  silhouetteFront: string;
  contourColor: string;
  accentColor: string;
  accentGlow: string;
  challengeColor: string;
  campColor: string;
  /** Right-side scale ticks (ascending or descending label order) */
  scaleTicks: number[];
  /** Main trail polyline in 1440x900 SVG coordinate space */
  trailPoints: Point[];
  /** Secondary background ridge layers */
  backRidgePath: string;
  midRidgePath: string;
  /** Optional cap/snow/highlight overlay path */
  highlightPath?: string;
  highlightColor?: string;
  /** Three checkpoints (Camp 1, Camp 2, Summit) */
  milestones: JourneyMilestone[];
  /** Subtle italicized environmental labels */
  annotations: JourneyAnnotation[];
  /** Celestial/ambient element */
  celestial: "moon" | "buoy" | "planet" | "dusk-sun" | "lighthouse";
  celestialPos: Point;
  /** Whether to draw starfield dots */
  stars: boolean;
  /** Whether to draw subtle horizon fog / haze band */
  hazeY?: number;
}

export const JOURNEY_THEMES: Record<JourneyThemeId, JourneyTheme> = {
  alpine: {
    id: "alpine",
    name: "Alpine Summit",
    subtitle: "Starry ridge climb",
    unit: "M",
    startValue: 1000,
    endValue: 5230,
    audioTrackUrl: "/audio/alpine.mp3",
    skyTop: "#0B111A",
    skyMid: "#131C28",
    skyBottom: "#1B2635",
    silhouetteBack: "#182230",
    silhouetteMid: "#141D29",
    silhouetteFront: "#0E1621",
    contourColor: "rgba(182, 200, 224, 0.08)",
    accentColor: "#E8B968",
    accentGlow: "rgba(232, 185, 104, 0.65)",
    challengeColor: "#D4846A",
    campColor: "#B7C6DC",
    scaleTicks: [5000, 4000, 3000, 2000, 1000],
    trailPoints: [
      { x: 20, y: 805 },
      { x: 95, y: 785 },
      { x: 180, y: 760 },
      { x: 280, y: 710 },
      { x: 375, y: 660 },
      { x: 470, y: 600 },
      { x: 565, y: 540 }, // Camp 1 (~0.33)
      { x: 650, y: 505 },
      { x: 740, y: 440 },
      { x: 825, y: 382 },
      { x: 882, y: 368 }, // Camp 2 (~0.66)
      { x: 945, y: 330 },
      { x: 1015, y: 268 },
      { x: 1072, y: 242 },
      { x: 1106, y: 246 }, // Summit (~1.0)
    ],
    backRidgePath:
      "M 0 760 Q 110 660 210 635 Q 290 615 355 665 Q 430 610 510 570 Q 610 605 700 540 L 1440 760 L 1440 900 L 0 900 Z",
    midRidgePath:
      "M 0 810 L 180 760 L 380 658 L 565 540 L 660 500 L 790 400 L 882 368 L 995 292 L 1068 242 L 1112 246 L 1185 310 L 1280 415 L 1385 520 L 1440 580 L 1440 900 L 0 900 Z",
    highlightPath:
      "M 1018 282 L 1068 242 L 1112 246 L 1168 296 L 1142 308 L 1115 292 L 1085 302 L 1052 288 L 1028 296 Z",
    highlightColor: "rgba(222, 232, 245, 0.92)",
    milestones: [
      { id: "camp-1", label: "CAMP 1", t: 0.42, value: 2870, kind: "camp" },
      { id: "camp-2", label: "CAMP 2", t: 0.72, value: 4200, kind: "camp" },
      { id: "summit", label: "SUMMIT", t: 1.0, value: 5230, kind: "summit" },
    ],
    annotations: [
      { text: "treeline · 1,950 m", x: 468, y: 632 },
      { text: "snowline · 4,250 m", x: 912, y: 405 },
    ],
    celestial: "moon",
    celestialPos: { x: 1272, y: 128 },
    stars: true,
    hazeY: 735,
  },

  "highland-valley": {
    id: "highland-valley",
    name: "Highland Valley",
    subtitle: "Painted aerial diorama",
    unit: "M",
    metricPrefix: "ALTITUDE",
    startValue: 0,
    endValue: 2960,
    audioTrackUrl: "/audio/alpine.mp3",
    backgroundImage: "/journeys/highland-valley.jpg",
    skyTop: "#131D2E",
    skyMid: "#1B283E",
    skyBottom: "#141D22",
    silhouetteBack: "#1D2A44",
    silhouetteMid: "#2A362E",
    silhouetteFront: "#161F1A",
    contourColor: "rgba(232, 185, 104, 0.12)",
    accentColor: "#F2C679",
    accentGlow: "rgba(242, 198, 121, 0.72)",
    challengeColor: "#D4846A",
    campColor: "#D9C398",
    scaleTicks: [2960, 1850, 340, 0],
    trailPoints: [
      { x: 348, y: 558 }, // River Mouth (0 M)
      { x: 425, y: 615 },
      { x: 505, y: 682 },
      { x: 608, y: 730 },
      { x: 705, y: 765 }, // Lower Lake (340 M)
      { x: 805, y: 742 },
      { x: 892, y: 684 },
      { x: 942, y: 608 },
      { x: 938, y: 515 },
      { x: 994, y: 420 }, // West Ridge (1850 M)
      { x: 1052, y: 315 },
      { x: 1122, y: 210 },
      { x: 1188, y: 86 }, // Summit (2960 M)
    ],
    backRidgePath: "",
    midRidgePath: "",
    milestones: [
      { id: "camp-1", label: "LOWER LAKE", t: 0.34, value: 340, kind: "camp" },
      { id: "camp-2", label: "WEST RIDGE", t: 0.68, value: 1850, kind: "camp" },
      { id: "summit", label: "SUMMIT", t: 1.0, value: 2960, kind: "summit" },
    ],
    annotations: [],
    celestial: "moon",
    celestialPos: { x: 0, y: 0 },
    stars: false,
  },

  "deep-sea": {
    id: "deep-sea",
    name: "Deep Sea Dive",
    subtitle: "Abyssal canyon descent",
    unit: "M",
    metricPrefix: "DEPTH",
    startValue: 0,
    endValue: 4200,
    audioTrackUrl: "/audio/deep-sea.mp3",
    backgroundImage: "/journeys/deep-sea.jpg",
    skyTop: "#06121C",
    skyMid: "#0E2C3B",
    skyBottom: "#040A10",
    silhouetteBack: "#0C212C",
    silhouetteMid: "#081720",
    silhouetteFront: "#050D13",
    contourColor: "rgba(126, 181, 185, 0.09)",
    accentColor: "#78C2BD",
    accentGlow: "rgba(120, 194, 189, 0.65)",
    challengeColor: "#D4846A",
    campColor: "#9ED1CC",
    scaleTicks: [0, 1000, 2000, 3000, 4200],
    trailPoints: [
      { x: 382, y: 92 },
      { x: 420, y: 205 },
      { x: 495, y: 318 },
      { x: 565, y: 425 }, // Twilight
      { x: 655, y: 535 },
      { x: 735, y: 635 },
      { x: 795, y: 705 }, // Midnight
      { x: 915, y: 765 }, // Trench
    ],
    backRidgePath:
      "M 0 360 Q 190 420 350 470 Q 520 520 710 615 Q 910 680 1120 790 L 1440 820 L 1440 900 L 0 900 Z",
    midRidgePath:
      "M 0 430 Q 150 470 290 525 Q 470 600 660 665 Q 880 735 1070 810 L 1280 785 L 1440 730 L 1440 900 L 0 900 Z",
    milestones: [
      { id: "camp-1", label: "TWILIGHT", t: 0.36, value: 1200, kind: "camp" },
      { id: "camp-2", label: "MIDNIGHT", t: 0.69, value: 2800, kind: "camp" },
      { id: "summit", label: "TRENCH", t: 1.0, value: 4200, kind: "summit" },
    ],
    annotations: [
      { text: "thermocline · 800 m", x: 350, y: 390 },
      { text: "abyssal zone · 3,400 m", x: 950, y: 705 },
    ],
    celestial: "buoy",
    celestialPos: { x: 1265, y: 185 },
    stars: false,
    hazeY: 205,
  },

  orbital: {
    id: "orbital",
    name: "Summit Ascent",
    subtitle: "Edge of space horizon",
    unit: "KM",
    metricPrefix: "ALTITUDE",
    startValue: 0,
    endValue: 408,
    audioTrackUrl: "/audio/orbital.mp3",
    backgroundImage: "/journeys/orbital.jpg",
    skyTop: "#060914",
    skyMid: "#0D162B",
    skyBottom: "#172033",
    silhouetteBack: "#121B2E",
    silhouetteMid: "#0D1524",
    silhouetteFront: "#090E18",
    contourColor: "rgba(167, 148, 200, 0.08)",
    accentColor: "#B8A6D9",
    accentGlow: "rgba(184, 166, 217, 0.7)",
    challengeColor: "#D4846A",
    campColor: "#D6C7EB",
    scaleTicks: [400, 300, 200, 100, 0],
    trailPoints: [
      { x: 145, y: 785 },
      { x: 320, y: 705 },
      { x: 505, y: 625 },
      { x: 685, y: 552 }, // Stratosphere
      { x: 845, y: 502 },
      { x: 995, y: 455 }, // High Peaks
      { x: 1105, y: 432 },
      { x: 1192, y: 420 }, // Grand Summit
    ],
    backRidgePath:
      "M 0 790 Q 480 650 960 660 Q 1220 665 1440 725 L 1440 900 L 0 900 Z",
    midRidgePath:
      "M 0 825 Q 480 715 960 725 Q 1220 730 1440 785 L 1440 900 L 0 900 Z",
    highlightPath:
      "M 0 790 Q 480 648 960 658 Q 1220 663 1440 723 L 1440 734 Q 1220 674 960 669 Q 480 659 0 801 Z",
    highlightColor: "rgba(132, 158, 188, 0.28)",
    milestones: [
      { id: "camp-1", label: "STRATOSPHERE", t: 0.42, value: 120, kind: "camp" },
      { id: "camp-2", label: "LOW ORBIT", t: 0.69, value: 260, kind: "camp" },
      { id: "summit", label: "APOAPSIS", t: 1.0, value: 408, kind: "summit" },
    ],
    annotations: [
      { text: "kármán line · 100 km", x: 470, y: 585 },
      { text: "thermosphere · 310 km", x: 940, y: 325 },
    ],
    celestial: "planet",
    celestialPos: { x: 1280, y: 155 },
    stars: true,
    hazeY: 690,
  },

  desert: {
    id: "desert",
    name: "Desert Crossing",
    subtitle: "Twilight dune expedition",
    unit: "KM",
    metricPrefix: "DISTANCE",
    startValue: 0,
    endValue: 48,
    audioTrackUrl: "/audio/desert.mp3",
    backgroundImage: "/journeys/desert.jpg",
    skyTop: "#16131D",
    skyMid: "#3B2622",
    skyBottom: "#7A4D38",
    silhouetteBack: "#2B1F1B",
    silhouetteMid: "#201715",
    silhouetteFront: "#15100E",
    contourColor: "rgba(214, 190, 138, 0.08)",
    accentColor: "#D6BE8A",
    accentGlow: "rgba(214, 190, 138, 0.65)",
    challengeColor: "#D4846A",
    campColor: "#E8D4A8",
    scaleTicks: [48, 36, 24, 12, 0],
    trailPoints: [
      { x: 125, y: 720 },
      { x: 295, y: 730 },
      { x: 465, y: 728 }, // Oasis 1
      { x: 640, y: 652 },
      { x: 785, y: 604 },
      { x: 895, y: 575 }, // Oasis 2
      { x: 1045, y: 530 },
      { x: 1125, y: 486 },
      { x: 1185, y: 446 }, // Citadel
    ],
    backRidgePath:
      "M 0 650 Q 220 560 440 620 Q 680 680 940 535 Q 1180 410 1440 480 L 1440 900 L 0 900 Z",
    midRidgePath:
      "M 0 745 Q 240 680 490 660 Q 740 640 960 515 Q 1140 418 1260 435 Q 1360 450 1440 495 L 1440 900 L 0 900 Z",
    milestones: [
      { id: "camp-1", label: "OASIS 1", t: 0.42, value: 18, kind: "camp" },
      { id: "camp-2", label: "OASIS 2", t: 0.72, value: 34, kind: "camp" },
      { id: "summit", label: "CITADEL", t: 1.0, value: 48, kind: "summit" },
    ],
    annotations: [
      { text: "salt flats · 12 km", x: 355, y: 725 },
      { text: "high ridge · 39 km", x: 990, y: 545 },
    ],
    celestial: "dusk-sun",
    celestialPos: { x: 1245, y: 270 },
    stars: true,
    hazeY: 590,
  },

  "night-train": {
    id: "night-train",
    name: "Night Express",
    subtitle: "Coastal viaduct crossing",
    unit: "KM",
    metricPrefix: "DISTANCE",
    startValue: 0,
    endValue: 120,
    audioTrackUrl: "/audio/night-train.mp3",
    backgroundImage: "/journeys/night-train.jpg",
    skyTop: "#0B1416",
    skyMid: "#142529",
    skyBottom: "#1E2924",
    silhouetteBack: "#18211C",
    silhouetteMid: "#121915",
    silhouetteFront: "#0C110E",
    contourColor: "rgba(126, 181, 155, 0.08)",
    accentColor: "#7EB59B",
    accentGlow: "rgba(126, 181, 155, 0.65)",
    challengeColor: "#D4846A",
    campColor: "#A5D0BC",
    scaleTicks: [120, 90, 60, 30, 0],
    trailPoints: [
      { x: 0, y: 742 },
      { x: 145, y: 690 },
      { x: 310, y: 642 },
      { x: 495, y: 604 },
      { x: 560, y: 594 }, // Bridge
      { x: 745, y: 568 },
      { x: 935, y: 548 },
      { x: 1125, y: 534 },
      { x: 1205, y: 525 }, // Tunnel
      { x: 1095, y: 465 },
      { x: 912, y: 365 }, // Lighthouse
    ],
    backRidgePath:
      "M 0 680 Q 190 590 380 630 Q 600 660 820 510 Q 1040 370 1280 410 L 1440 445 L 1440 900 L 0 900 Z",
    midRidgePath:
      "M 0 760 Q 250 700 545 608 Q 760 545 905 486 Q 1080 430 1210 382 L 1360 400 L 1440 430 L 1440 900 L 0 900 Z",
    milestones: [
      { id: "camp-1", label: "BRIDGE", t: 0.44, value: 45, kind: "camp" },
      { id: "camp-2", label: "TUNNEL", t: 0.74, value: 84, kind: "camp" },
      { id: "summit", label: "LIGHTHOUSE", t: 1.0, value: 120, kind: "summit" },
    ],
    annotations: [
      { text: "coastline · 32 km", x: 370, y: 705 },
      { text: "headland · 96 km", x: 1015, y: 492 },
    ],
    celestial: "lighthouse",
    celestialPos: { x: 1212, y: 315 },
    stars: true,
    hazeY: 650,
  },
};

export const JOURNEY_LIST: JourneyTheme[] = [
  JOURNEY_THEMES.alpine,
  JOURNEY_THEMES["highland-valley"],
  JOURNEY_THEMES["deep-sea"],
  JOURNEY_THEMES.orbital,
  JOURNEY_THEMES.desert,
  JOURNEY_THEMES["night-train"],
];

export function isJourneyTheme(id: string): id is JourneyThemeId {
  return id in JOURNEY_THEMES;
}

export function getStoredVisualTheme(): VisualThemeId {
  if (typeof window === "undefined") return "ring";
  try {
    const raw = localStorage.getItem(VISUAL_THEME_STORAGE_KEY);
    if (raw === "ring") return "ring";
    if (raw && isJourneyTheme(raw)) return raw;
  } catch {}
  return "ring";
}

export function setStoredVisualTheme(theme: VisualThemeId): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(VISUAL_THEME_STORAGE_KEY, theme);
  } catch {}
}

/** Total Euclidean arc length of a polyline. */
export function getPolylineLength(points: Point[]): number {
  let len = 0;
  for (let i = 1; i < points.length; i++) {
    len += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  }
  return len;
}

/** Sample an exact point along a polyline for normalized progress t in [0, 1]. */
export function samplePolyline(points: Point[], t: number): Point {
  if (points.length === 0) return { x: 0, y: 0 };
  if (points.length === 1) return points[0];
  const clamped = Math.max(0, Math.min(1, t));
  if (clamped === 0) return points[0];
  if (clamped === 1) return points[points.length - 1];

  const total = getPolylineLength(points);
  const target = clamped * total;
  let walked = 0;

  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const seg = Math.hypot(b.x - a.x, b.y - a.y);
    if (walked + seg >= target && seg > 0) {
      const localT = (target - walked) / seg;
      return {
        x: a.x + (b.x - a.x) * localT,
        y: a.y + (b.y - a.y) * localT,
      };
    }
    walked += seg;
  }
  return points[points.length - 1];
}

/** Convert a polyline to an SVG path `d` string. */
export function buildPolylinePath(points: Point[]): string {
  if (points.length === 0) return "";
  return points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");
}

/** Build a partial SVG path from t=0 up to normalized progress t in [0, 1]. */
export function buildPartialPolylinePath(points: Point[], t: number): string {
  if (points.length < 2) return "";
  const clamped = Math.max(0, Math.min(1, t));
  if (clamped <= 0) return "";
  if (clamped >= 1) return buildPolylinePath(points);

  const total = getPolylineLength(points);
  const target = clamped * total;
  let walked = 0;
  const out: Point[] = [points[0]];

  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const seg = Math.hypot(b.x - a.x, b.y - a.y);
    if (walked + seg >= target && seg > 0) {
      const localT = (target - walked) / seg;
      out.push({
        x: a.x + (b.x - a.x) * localT,
        y: a.y + (b.y - a.y) * localT,
      });
      break;
    }
    out.push(b);
    walked += seg;
  }

  return buildPolylinePath(out);
}

export interface JourneyTelemetry {
  /** Normalized progress along full trail (0..1) */
  progressT: number;
  /** Formatted metric readout (e.g. "1,300 M") */
  metricLabel: string;
  /** Raw interpolated metric value */
  metricValue: number;
  /** 1-indexed current leg (1, 2, or 3) */
  legIndex: number;
  totalLegs: number;
  /** Next milestone label (or "COMPLETE" at summit) */
  nextMilestoneLabel: string;
  /** Currently reached milestone index during break, if applicable */
  activeCampIndex: number;
}

export function computeJourneyTelemetry(
  theme: JourneyTheme,
  params: {
    /** Progress within the current focus leg (0..100) */
    progressPct: number;
    /** True if running a multi-cycle Pomodoro session */
    isMultiCycle: boolean;
    /** Completed focus cycles so far (from TimerProvider.breakCycleCount) */
    completedCycles: number;
    /** True during a rest break */
    isBreakMode: boolean;
  }
): JourneyTelemetry {
  const totalLegs = theme.milestones.length; // 3
  const clampedPct = Math.max(0, Math.min(100, params.progressPct)) / 100;

  let progressT = clampedPct;
  let legIndex = 1;
  let activeCampIndex = -1;

  if (params.isMultiCycle) {
    // Map each Pomodoro block to 1 leg between milestones
    const cycleIdx = Math.min(totalLegs - 1, Math.max(0, params.completedCycles % totalLegs));
    const prevT = cycleIdx === 0 ? 0 : theme.milestones[cycleIdx - 1].t;
    const nextT = theme.milestones[cycleIdx].t;
    if (params.isBreakMode) {
      // Rest directly at the camp just reached
      progressT = nextT;
      legIndex = cycleIdx + 1;
      activeCampIndex = cycleIdx;
    } else {
      progressT = prevT + (nextT - prevT) * clampedPct;
      legIndex = cycleIdx + 1;
    }
  } else {
    // Single block divides evenly across all 3 milestones
    progressT = clampedPct;
    const idx = theme.milestones.findIndex((m) => progressT < m.t);
    legIndex = idx === -1 ? totalLegs : idx + 1;
    if (params.isBreakMode) {
      activeCampIndex = Math.max(0, Math.min(totalLegs - 1, legIndex - 1));
      progressT = theme.milestones[activeCampIndex].t;
    }
  }

  const metricValue = Math.round(
    theme.startValue + (theme.endValue - theme.startValue) * progressT
  );
  const metricLabel = `${metricValue.toLocaleString()} ${theme.unit}`;

  const nextMilestone =
    progressT >= 0.999
      ? null
      : theme.milestones[Math.min(totalLegs - 1, legIndex - 1)];

  return {
    progressT,
    metricLabel,
    metricValue,
    legIndex,
    totalLegs,
    nextMilestoneLabel: nextMilestone ? nextMilestone.label : "COMPLETE",
    activeCampIndex,
  };
}

export function formatJourneyClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/**
 * Computes the optional camp rest duration (in minutes) for non-Pomodoro
 * single blocks so long sessions offer natural recovery stops without
 * requiring upfront Pomodoro setup.
 * Returns 0 for sessions under 45 minutes (keeps short blocks uninterrupted).
 */
export function computeCampBreakMinutes(totalPlannedMinutes: number): number {
  if (totalPlannedMinutes < 45) return 0;
  if (totalPlannedMinutes < 90) return 5;
  if (totalPlannedMinutes < 150) return 10;
  return 15;
}

