"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  buildPartialPolylinePath,
  buildPolylinePath,
  samplePolyline,
  type JourneyTelemetry,
  type JourneyTheme,
} from "@/lib/timer/journeys";

export interface SceneProps {
  theme: JourneyTheme;
  telemetry: JourneyTelemetry;
  running: boolean;
  isBreakMode: boolean;
  activeStroke: string;
  prefersReduced: boolean;
}

const BUBBLES = [
  { cx: 290, cy: 760, r: 3.5, delay: 0 },
  { cx: 480, cy: 660, r: 2.5, delay: 1.4 },
  { cx: 615, cy: 520, r: 4, delay: 0.7 },
  { cx: 360, cy: 410, r: 2.2, delay: 2.1 },
  { cx: 540, cy: 280, r: 3, delay: 1.1 },
  { cx: 455, cy: 790, r: 2.8, delay: 2.8 },
  { cx: 645, cy: 690, r: 2.4, delay: 0.3 },
];

export default function DeepSeaScene({
  theme,
  telemetry,
  running,
  isBreakMode,
  activeStroke,
  prefersReduced,
}: SceneProps) {
  const fullPath = buildPolylinePath(theme.trailPoints);
  const activePath = buildPartialPolylinePath(theme.trailPoints, telemetry.progressT);
  const beacon = samplePolyline(theme.trailPoints, telemetry.progressT);

  const depthBands = [
    { label: "SUNLIGHT ZONE · 0–200 M", y: 125 },
    { label: "TWILIGHT ZONE · 1,200 M", y: 365 },
    { label: "MIDNIGHT ZONE · 2,800 M", y: 615 },
    { label: "ABYSSAL TRENCH · 4,200 M", y: 815 },
  ];

  return (
    <svg
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      className="w-full h-full block"
      role="img"
      aria-label="Deep Sea Dive focus journey"
    >
      <defs>
        <linearGradient id="ocean-depth" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#164252" />
          <stop offset="22%" stopColor="#0E2A38" />
          <stop offset="58%" stopColor="#081722" />
          <stop offset="100%" stopColor="#03070B" />
        </linearGradient>

        <linearGradient id="god-ray" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#9ED1CC" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#9ED1CC" stopOpacity="0" />
        </linearGradient>

        <radialGradient id="sub-beam" cx="50%" cy="20%" r="80%">
          <stop offset="0%" stopColor={activeStroke} stopOpacity="0.52" />
          <stop offset="60%" stopColor={activeStroke} stopOpacity="0.12" />
          <stop offset="100%" stopColor={activeStroke} stopOpacity="0" />
        </radialGradient>

        <radialGradient id="sub-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={activeStroke} stopOpacity="0.88" />
          <stop offset="100%" stopColor={activeStroke} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Deep Ocean Gradient */}
      <rect width="1440" height="900" fill="url(#ocean-depth)" />

      {/* Sunlit God Rays filtering from top */}
      <polygon points="180,96 360,96 520,560 90,560" fill="url(#god-ray)" />
      <polygon points="440,96 590,96 730,620 330,620" fill="url(#god-ray)" />
      <polygon points="710,96 860,96 980,480 650,480" fill="url(#god-ray)" />

      {/* Top Waterline Surface */}
      <path
        d="M 0 98 Q 180 82 360 98 T 720 98 T 1080 98 T 1440 98 L 1440 0 L 0 0 Z"
        fill="#1F4E5F"
        fillOpacity="0.65"
      />
      <path
        d="M 0 98 Q 180 82 360 98 T 720 98 T 1080 98 T 1440 98"
        fill="none"
        stroke="#A5E0DA"
        strokeOpacity="0.45"
        strokeWidth="2"
      />

      {/* Surface Buoy */}
      <g transform="translate(420, 92)">
        <rect x="-10" y="-18" width="20" height="20" rx="4" fill="#9ED1CC" fillOpacity="0.75" />
        <line x1="0" y1="-18" x2="0" y2="-38" stroke="#9ED1CC" strokeWidth="2" />
        <circle cx="0" cy="-40" r="4" fill="#E8F9F7" />
      </g>

      {/* Horizontal Pressure Depth Lines */}
      {depthBands.map((band) => (
        <g key={band.label}>
          <line
            x1="0"
            y1={band.y}
            x2="1440"
            y2={band.y}
            stroke="rgba(158, 209, 204, 0.11)"
            strokeDasharray="4 10"
            strokeWidth="1"
          />
          <text
            x="1386"
            y={band.y - 8}
            textAnchor="end"
            fill="rgba(158, 209, 204, 0.36)"
            fontSize="11.5"
            fontFamily="var(--font-mono), monospace"
            letterSpacing="0.16em"
          >
            {band.label}
          </text>
        </g>
      ))}

      {/* Left Abyssal Canyon Wall */}
      <path
        d="M 0 185 L 120 220 L 210 315 L 175 420 L 270 510 L 245 645 L 330 740 L 385 835 L 440 900 L 0 900 Z"
        fill="#050D13"
      />
      <path
        d="M 0 215 L 95 255 L 165 340 L 145 450 L 215 545 L 195 680 L 275 780 L 350 900 L 0 900 Z"
        fill="#03070A"
      />

      {/* Right Abyssal Canyon Wall (frames the S-curve, keeps upper-right sky open for clock!) */}
      <path
        d="M 1440 530 L 1265 565 L 1110 610 L 965 655 L 820 715 L 725 795 L 650 900 L 1440 900 Z"
        fill="#050D13"
      />
      <path
        d="M 1440 600 L 1290 640 L 1150 695 L 995 755 L 840 825 L 730 900 L 1440 900 Z"
        fill="#03070A"
      />

      {/* Ambient Rising Bubbles */}
      {BUBBLES.map((b, i) => (
        <motion.circle
          key={i}
          cx={b.cx}
          cy={b.cy}
          r={b.r}
          fill="none"
          stroke="rgba(182, 232, 228, 0.38)"
          strokeWidth="1"
          animate={
            running && !prefersReduced
              ? { y: [0, -55, 0], opacity: [0.15, 0.55, 0.15] }
              : { opacity: 0.25 }
          }
          transition={{
            duration: 7 + i * 0.8,
            repeat: Infinity,
            delay: b.delay,
            ease: "easeInOut",
          }}
        />
      ))}

      {/* Bioluminescent Plankton Motes */}
      {[
        { cx: 760, cy: 290, r: 1.8 },
        { cx: 880, cy: 430, r: 1.4 },
        { cx: 690, cy: 560, r: 2.0 },
        { cx: 310, cy: 360, r: 1.5 },
        { cx: 615, cy: 210, r: 1.3 },
        { cx: 990, cy: 340, r: 1.6 },
      ].map((m, i) => (
        <motion.circle
          key={`mote-${i}`}
          cx={m.cx}
          cy={m.cy}
          r={m.r}
          fill="#9ED1CC"
          animate={
            running && !prefersReduced
              ? { opacity: [0.1, 0.65, 0.1], y: [0, -14, 0] }
              : { opacity: 0.22 }
          }
          transition={{ duration: 5.5 + i * 0.9, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}

      {/* Vertical S-Curve Unwalked Descent Line */}
      <path
        d={fullPath}
        fill="none"
        stroke="rgba(158, 209, 204, 0.34)"
        strokeWidth="2.4"
        strokeDasharray="3 10"
        strokeLinecap="round"
      />

      {/* Active Descent Glow Trail */}
      {activePath && (
        <>
          <path
            d={activePath}
            fill="none"
            stroke={activeStroke}
            strokeWidth="11"
            strokeOpacity="0.18"
            strokeLinecap="round"
          />
          <path
            d={activePath}
            fill="none"
            stroke={activeStroke}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </>
      )}

      {/* Sonar Ring Checkpoints */}
      {theme.milestones.map((ms, idx) => {
        const pt = samplePolyline(theme.trailPoints, ms.t);
        const reached = telemetry.progressT >= ms.t - 0.005;
        const restingHere = isBreakMode && telemetry.activeCampIndex === idx;
        return (
          <g key={ms.id}>
            <circle
              cx={pt.x}
              cy={pt.y}
              r={restingHere ? 26 : 14}
              fill="none"
              stroke={reached ? theme.accentColor : "rgba(158, 209, 204, 0.42)"}
              strokeWidth={reached ? 1.8 : 1.1}
              strokeOpacity={restingHere ? 0.9 : 0.6}
            />
            <circle
              cx={pt.x}
              cy={pt.y}
              r="5"
              fill={reached ? theme.accentColor : "#9ED1CC"}
            />
            <line
              x1={pt.x + 18}
              y1={pt.y}
              x2={pt.x + 56}
              y2={pt.y}
              stroke="rgba(158, 209, 204, 0.35)"
              strokeWidth="1"
            />
            <text
              x={pt.x + 64}
              y={pt.y + 4}
              fill={reached ? "#ECEFE8" : "rgba(210, 232, 230, 0.72)"}
              fontSize="13"
              fontFamily="var(--font-mono), monospace"
              letterSpacing="0.14em"
            >
              {ms.label} · {ms.value.toLocaleString()} M
            </text>
          </g>
        );
      })}

      {/* Bathyscaphe / Diver Lamp Beacon with Downward Cone Beam */}
      <g transform={`translate(${beacon.x}, ${beacon.y})`}>
        <polygon points="-4,4 4,4 42,105 -42,105" fill="url(#sub-beam)" opacity={running ? 0.95 : 0.4} />
        <motion.circle
          r="28"
          fill="url(#sub-halo)"
          animate={
            running && !prefersReduced
              ? { opacity: [0.6, 1, 0.6] }
              : { opacity: running ? 0.85 : 0.4 }
          }
          transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
        />
        <ellipse cx="0" cy="0" rx="13" ry="8" fill={activeStroke} />
        <circle cx="5" cy="0" r="3" fill="#ECFEFC" />
      </g>
    </svg>
  );
}
