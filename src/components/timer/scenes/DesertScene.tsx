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

function PalmSilhouette({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`} fill="#120C0A">
      <path d="M -2 0 Q -4 -18 2 -34 L 5 -34 Q 0 -18 2 0 Z" />
      <path d="M 3 -33 Q -12 -42 -20 -31 Q -10 -34 3 -30 Z" />
      <path d="M 3 -33 Q 18 -44 26 -32 Q 14 -34 3 -30 Z" />
      <path d="M 3 -33 Q -8 -50 -14 -48 Q -4 -43 3 -32 Z" />
      <path d="M 3 -33 Q 14 -50 22 -46 Q 10 -41 3 -32 Z" />
    </g>
  );
}

export default function DesertScene({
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
  const oasis1 = samplePolyline(theme.trailPoints, theme.milestones[0].t);
  const oasis2 = samplePolyline(theme.trailPoints, theme.milestones[1].t);

  return (
    <svg
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      className="w-full h-full block"
      role="img"
      aria-label="Desert Crossing focus journey"
    >
      <defs>
        <linearGradient id="desert-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#120F17" />
          <stop offset="48%" stopColor="#2A1E22" />
          <stop offset="76%" stopColor="#5C3A2C" />
          <stop offset="100%" stopColor="#8C593B" />
        </linearGradient>

        <radialGradient id="dusk-sun-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F5CFA0" stopOpacity="0.95" />
          <stop offset="30%" stopColor="#E6A16B" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#E6A16B" stopOpacity="0" />
        </radialGradient>

        <radialGradient id="lantern-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={activeStroke} stopOpacity="0.95" />
          <stop offset="100%" stopColor={activeStroke} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Warm Dusk Sky */}
      <rect width="1440" height="900" fill="url(#desert-sky)" />

      {/* Faint Early Evening Stars */}
      {[
        { cx: 180, cy: 110, r: 1.1 },
        { cx: 340, cy: 165, r: 0.9 },
        { cx: 520, cy: 95, r: 1.2 },
        { cx: 920, cy: 118, r: 1.0 },
        { cx: 1140, cy: 175, r: 1.1 },
        { cx: 1290, cy: 105, r: 0.9 },
        { cx: 640, cy: 145, r: 0.8 },
        { cx: 1040, cy: 82, r: 1.3 },
      ].map((s, i) => (
        <circle key={`dstar-${i}`} cx={s.cx} cy={s.cy} r={s.r} fill="#F8E7CF" opacity="0.45" />
      ))}

      {/* Low Dusk Sun resting on the horizon */}
      <circle cx="720" cy="545" r="240" fill="url(#dusk-sun-glow)" />
      <circle cx="720" cy="545" r="76" fill="#F2CAA0" fillOpacity="0.88" />

      {/* Distant Stepped Citadel Silhouette on Far Right Crest */}
      <g transform="translate(1285, 496)" fill="#241513">
        <rect x="0" y="20" width="76" height="36" />
        <rect x="14" y="6" width="48" height="16" />
        <rect x="26" y="-8" width="24" height="16" />
        <path d="M 28 -8 Q 38 -28 48 -8 Z" />
        <rect x="6" y="-4" width="6" height="24" />
        <rect x="64" y="-4" width="6" height="24" />
      </g>

      {/* Back Dune Layer (Two-tone lit face vs cool shadow face) */}
      <path d="M 0 600 Q 250 515 510 568 Q 760 618 1050 520 Q 1260 465 1440 535 L 1440 900 L 0 900 Z" fill="#3B241E" />
      <path d="M 510 568 Q 760 618 1050 520 Q 980 610 910 900 L 420 900 Z" fill="#2A1916" />

      {/* Mid Razor-Edged Dune Ridge */}
      <path d="M 0 675 Q 240 615 470 656 Q 760 582 1080 582 Q 1290 540 1440 565 L 1440 900 L 0 900 Z" fill="#2B1A16" />
      <path d="M 0 675 Q 240 615 470 656 Q 410 735 330 900 L 0 900 Z" fill="#1C110F" />
      <path d="M 1080 582 Q 1290 540 1440 565 L 1440 900 L 960 900 Z" fill="#1A100E" />

      {/* Foreground Silhouette Dune */}
      <path d="M 0 785 Q 320 710 680 765 Q 1080 820 1440 725 L 1440 900 L 0 900 Z" fill="#120B0A" />

      {/* Subtle Wind-Sand Ribbon */}
      <motion.path
        d="M 80 720 Q 420 695 760 718 T 1380 680"
        fill="none"
        stroke="rgba(242, 202, 160, 0.14)"
        strokeWidth="1.6"
        animate={running && !prefersReduced ? { opacity: [0.08, 0.28, 0.08] } : { opacity: 0.1 }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* Oasis 1 Palms & Shimmering Pool */}
      <ellipse cx={oasis1.x} cy={oasis1.y + 8} rx="34" ry="6" fill="#63969B" fillOpacity="0.45" />
      <PalmSilhouette x={oasis1.x - 24} y={oasis1.y + 4} scale={0.78} />
      <PalmSilhouette x={oasis1.x + 26} y={oasis1.y + 6} scale={0.62} />

      {/* Oasis 2 Palms & Pool */}
      <ellipse cx={oasis2.x} cy={oasis2.y + 8} rx="36" ry="6" fill="#63969B" fillOpacity="0.45" />
      <PalmSilhouette x={oasis2.x - 22} y={oasis2.y + 4} scale={0.82} />
      <PalmSilhouette x={oasis2.x + 24} y={oasis2.y + 5} scale={0.66} />

      {/* Unwalked Caravan Trail */}
      <path
        d={fullPath}
        fill="none"
        stroke="rgba(242, 202, 160, 0.42)"
        strokeWidth="2.4"
        strokeDasharray="3 10"
        strokeLinecap="round"
      />

      {/* Active Warm Caravan Trail */}
      {activePath && (
        <>
          <path
            d={activePath}
            fill="none"
            stroke={activeStroke}
            strokeWidth="10"
            strokeOpacity="0.22"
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

      {/* Milestone Labels */}
      {theme.milestones.map((ms, idx) => {
        const pt = samplePolyline(theme.trailPoints, ms.t);
        const reached = telemetry.progressT >= ms.t - 0.005;
        const restingHere = isBreakMode && telemetry.activeCampIndex === idx;
        return (
          <g key={ms.id}>
            {restingHere && <circle cx={pt.x} cy={pt.y} r="30" fill="url(#lantern-glow)" />}
            <line
              x1={pt.x}
              y1={pt.y - 8}
              x2={pt.x}
              y2={pt.y - 52}
              stroke="rgba(242, 202, 160, 0.4)"
              strokeWidth="1"
            />
            <text
              x={pt.x}
              y={pt.y - 62}
              textAnchor="middle"
              fill={reached ? "#FFF1DD" : "rgba(242, 202, 160, 0.78)"}
              fontSize="13"
              fontFamily="var(--font-mono), monospace"
              letterSpacing="0.14em"
            >
              {ms.label} · {ms.value} KM
            </text>
          </g>
        );
      })}

      {/* Caravan Lantern Beacon */}
      <g transform={`translate(${beacon.x}, ${beacon.y})`}>
        <motion.circle
          r="28"
          fill="url(#lantern-glow)"
          animate={
            running && !prefersReduced
              ? { opacity: [0.65, 1, 0.65] }
              : { opacity: running ? 0.9 : 0.42 }
          }
          transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
        />
        <rect x="-5" y="-11" width="10" height="12" rx="2" fill={activeStroke} />
        <circle cx="0" cy="-5" r="3" fill="#FFF7E4" />
      </g>
    </svg>
  );
}
