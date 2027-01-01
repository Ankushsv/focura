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

const ARCHES = Array.from({ length: 11 }, (_, i) => 60 + i * 82);
const RIPPLES = [
  { x: 180, y: 710, w: 92 },
  { x: 380, y: 745, w: 120 },
  { x: 610, y: 720, w: 80 },
  { x: 260, y: 790, w: 140 },
  { x: 540, y: 810, w: 105 },
  { x: 790, y: 760, w: 110 },
];

export default function NightExpressScene({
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

  return (
    <svg
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      className="w-full h-full block"
      role="img"
      aria-label="Night Express focus journey"
    >
      <defs>
        <linearGradient id="rail-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#091112" />
          <stop offset="55%" stopColor="#122120" />
          <stop offset="100%" stopColor="#1B302C" />
        </linearGradient>

        <linearGradient id="sea-mirror" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#132626" />
          <stop offset="100%" stopColor="#081011" />
        </linearGradient>

        <linearGradient id="lh-beam" x1="1" y1="0.5" x2="0" y2="0.5">
          <stop offset="0%" stopColor="#E6F4E8" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#E6F4E8" stopOpacity="0" />
        </linearGradient>

        <radialGradient id="train-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={activeStroke} stopOpacity="0.88" />
          <stop offset="100%" stopColor={activeStroke} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Night Sky */}
      <rect width="1440" height="670" fill="url(#rail-sky)" />

      {/* Subtle Coastal Night Stars */}
      {[
        { cx: 140, cy: 95, r: 1.1 },
        { cx: 290, cy: 165, r: 0.9 },
        { cx: 470, cy: 88, r: 1.2 },
        { cx: 620, cy: 140, r: 0.85 },
        { cx: 880, cy: 112, r: 1.15 },
        { cx: 1080, cy: 155, r: 1.0 },
        { cx: 1280, cy: 92, r: 1.25 },
        { cx: 1360, cy: 195, r: 0.9 },
      ].map((s, i) => (
        <circle key={`nstar-${i}`} cx={s.cx} cy={s.cy} r={s.r} fill="#DCECE4" opacity="0.5" />
      ))}

      {/* Coastal Sea below viaduct */}
      <rect x="0" y="670" width="1440" height="230" fill="url(#sea-mirror)" />

      {/* Moonlight Shimmering Water Ripples */}
      {RIPPLES.map((r, i) => (
        <motion.line
          key={i}
          x1={r.x}
          y1={r.y}
          x2={r.x + r.w}
          y2={r.y}
          stroke="rgba(165, 208, 188, 0.28)"
          strokeWidth="1.6"
          strokeLinecap="round"
          animate={
            running && !prefersReduced
              ? { opacity: [0.12, 0.42, 0.12] }
              : { opacity: 0.22 }
          }
          transition={{ duration: 4.5 + i * 0.6, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}

      {/* Distant Coastal Headland */}
      <path
        d="M 880 670 Q 980 430 1180 480 L 1440 500 L 1440 670 Z"
        fill="#0E1716"
      />

      {/* Sweeping Lighthouse Beam */}
      <motion.polygon
        points="1245,425 690,340 690,460"
        fill="url(#lh-beam)"
        animate={
          running && !prefersReduced
            ? { opacity: [0.35, 0.85, 0.35] }
            : { opacity: 0.45 }
        }
        transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* Lighthouse Tower on Right Headland */}
      <g transform="translate(1245, 425)">
        <polygon points="-10,120 -6,0 6,0 10,120" fill="#1E2C28" />
        <rect x="-8" y="-6" width="16" height="8" rx="1" fill="#0F1715" />
        <circle cx="0" cy="0" r="6" fill="#F0FAF2" />
      </g>

      {/* Arched Stone Viaduct spanning water */}
      <rect x="0" y="556" width="960" height="14" fill="#1C2926" />
      <path
        d={`M 0 570 L 950 570 L 950 680 ${ARCHES.slice()
          .reverse()
          .map(
            (ax) =>
              `L ${ax + 64} 680 L ${ax + 64} 620 A 26 26 0 0 0 ${ax + 12} 620 L ${ax + 12} 680`
          )
          .join(" ")} L 0 680 Z`}
        fill="#141F1D"
      />

      {/* Mountain Tunnel Portal */}
      <path d="M 915 568 A 28 32 0 0 1 971 568 Z" fill="#070B0B" />
      <rect x="910" y="566" width="66" height="6" fill="#1F2E2A" />

      {/* Unwalked Track */}
      <path
        d={fullPath}
        fill="none"
        stroke="rgba(165, 208, 188, 0.38)"
        strokeWidth="2.4"
        strokeDasharray="4 9"
      />

      {/* Active Lit Rail */}
      {activePath && (
        <>
          <path
            d={activePath}
            fill="none"
            stroke={activeStroke}
            strokeWidth="8"
            strokeOpacity="0.22"
            strokeLinecap="round"
          />
          <path
            d={activePath}
            fill="none"
            stroke={activeStroke}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </>
      )}

      {/* Milestones */}
      {theme.milestones.map((ms, idx) => {
        const pt = samplePolyline(theme.trailPoints, ms.t);
        const reached = telemetry.progressT >= ms.t - 0.005;
        const restingHere = isBreakMode && telemetry.activeCampIndex === idx;
        return (
          <g key={ms.id}>
            {restingHere && <circle cx={pt.x} cy={pt.y - 6} r="28" fill="url(#train-glow)" />}
            <line
              x1={pt.x}
              y1={pt.y - 12}
              x2={pt.x}
              y2={pt.y - 54}
              stroke="rgba(165, 208, 188, 0.38)"
              strokeWidth="1"
            />
            <text
              x={pt.x}
              y={pt.y - 64}
              textAnchor="middle"
              fill={reached ? "#ECEFE8" : "rgba(182, 218, 202, 0.78)"}
              fontSize="13"
              fontFamily="var(--font-mono), monospace"
              letterSpacing="0.14em"
            >
              {ms.label} · {ms.value} KM
            </text>
          </g>
        );
      })}

      {/* Miniature Multi-Car Glowing Night Train */}
      <g transform={`translate(${beacon.x}, ${beacon.y - 8})`}>
        {/* Gentle locomotive steam wisps when running */}
        {running && !prefersReduced && (
          <>
            <motion.circle
              cx="8"
              cy="-14"
              r="5"
              fill="rgba(220, 236, 228, 0.24)"
              animate={{ cx: [-14, -36], cy: [-14, -30], r: [4, 11], opacity: [0.35, 0] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: "easeOut" }}
            />
            <motion.circle
              cx="4"
              cy="-14"
              r="4"
              fill="rgba(220, 236, 228, 0.20)"
              animate={{ cx: [-10, -32], cy: [-12, -26], r: [3, 9], opacity: [0.28, 0] }}
              transition={{ duration: 2.2, repeat: Infinity, delay: 1.1, ease: "easeOut" }}
            />
          </>
        )}
        <circle cx="0" cy="0" r="32" fill="url(#train-glow)" opacity={running ? 0.55 : 0.25} />
        {/* Trailing Car */}
        <rect x="-46" y="-5" width="20" height="10" rx="2" fill="#1E2C28" stroke={activeStroke} strokeWidth="0.9" />
        <rect x="-43" y="-2" width="4" height="3" fill="#F2D08A" />
        <rect x="-36" y="-2" width="4" height="3" fill="#F2D08A" />
        {/* Mid Car */}
        <rect x="-23" y="-5" width="20" height="10" rx="2" fill="#1E2C28" stroke={activeStroke} strokeWidth="0.9" />
        <rect x="-20" y="-2" width="4" height="3" fill="#F2D08A" />
        <rect x="-13" y="-2" width="4" height="3" fill="#F2D08A" />
        {/* Locomotive */}
        <rect x="0" y="-6" width="22" height="11" rx="3" fill={activeStroke} />
        <rect x="11" y="-3" width="6" height="4" fill="#FFF7E4" />
        {/* Soft headlight cone */}
        {running && (
          <polygon points="22,-2 72,-14 72,8 22,2" fill="rgba(255, 240, 198, 0.16)" />
        )}
      </g>
    </svg>
  );
}
