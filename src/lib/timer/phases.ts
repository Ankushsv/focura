export type Phase = {
  name: string;
  min: number;
  liquid: [string, string];
  glow: string;
  petMsg: string;
  ambientFreq: number;
  soundLabel: string;
  petClass: string;
};

export const PHASES: Phase[] = [
  {
    name: "Settling In",
    min: 0,
    liquid: ["#C8AE7D", "#B79A63"],
    glow: "#C8AE7D",
    petMsg: "Easing into focus. Take the first small step.",
    ambientFreq: 110,
    soundLabel: "Settling In",
    petClass: "",
  },
  {
    name: "Steady Flow",
    min: 30,
    liquid: ["#98A869", "#8E7AA6"],
    glow: "#98A869",
    petMsg: "You're in a steady rhythm. Keep going.",
    ambientFreq: 146,
    soundLabel: "Steady Flow",
    petClass: "",
  },
  {
    name: "Deep Focus",
    min: 70,
    liquid: ["#8E7AA6", "#A794C8"],
    glow: "#A794C8",
    petMsg: "Deep in the zone. Protect this momentum.",
    ambientFreq: 174,
    soundLabel: "Deep Focus",
    petClass: "",
  },
  {
    name: "Peak Flow",
    min: 90,
    liquid: ["#A794C8", "#D6C7EB"],
    glow: "#D6C7EB",
    petMsg: "Peak flow achieved. Strong finish ahead.",
    ambientFreq: 220,
    soundLabel: "Peak Flow",
    petClass: "",
  },
];

export function phaseFor(progress: number): Phase {
  return [...PHASES].reverse().find((p) => progress >= p.min) ?? PHASES[0];
}
