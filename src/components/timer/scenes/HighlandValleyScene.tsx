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

export default function HighlandValleyScene({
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
  const startPt = theme.trailPoints[0];

  return (
    <svg
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      className="w-full h-full block"
      role="img"
      aria-label="Highland Valley painterly focus journey"
    >
      <defs>
        <radialGradient id="hv-beacon-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={activeStroke} stopOpacity="0.98" />
          <stop offset="35%" stopColor={activeStroke} stopOpacity="0.38" />
          <stop offset="100%" stopColor={activeStroke} stopOpacity="0" />
        </radialGradient>

        <radialGradient id="hv-vignette" cx="18%" cy="22%" r="55%">
          <stop offset="0%" stopColor="#0E1626" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#0E1626" stopOpacity="0" />
        </radialGradient>

        <filter id="hv-soft-glow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="4.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Painterly Aerial Diorama Background */}
      <image
        href={theme.backgroundImage || "/journeys/highland-valley.jpg"}
        x="0"
        y="0"
        width="1440"
        height="900"
        preserveAspectRatio="xMidYMid slice"
      />

      {/* Subtle Upper-Left Vignette for Razor-Sharp White Countdown Contrast */}
      <rect width="1440" height="900" fill="url(#hv-vignette)" />

      {/* Subtle Unwalked Path Guide */}
      <path
        d={fullPath}
        fill="none"
        stroke="rgba(242, 224, 186, 0.34)"
        strokeWidth="2.2"
        strokeDasharray="3 9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Glowing Amber Trail Completed So Far */}
      {activePath && (
        <>
          <path
            d={activePath}
            fill="none"
            stroke={activeStroke}
            strokeWidth="10"
            strokeOpacity="0.28"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={activePath}
            fill="none"
            stroke={activeStroke}
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#hv-soft-glow)"
          />
        </>
      )}

      {/* Origin Landmark: River Mouth */}
      <g>
        <circle cx={startPt.x} cy={startPt.y} r="4" fill="#F2E0BA" fillOpacity="0.88" />
        <text
          x={startPt.x + 14}
          y={startPt.y - 4}
          fill="rgba(236, 239, 232, 0.85)"
          fontSize="12.5"
          fontFamily="var(--font-mono), monospace"
          letterSpacing="0.14em"
        >
          RIVER MOUTH
        </text>
        <text
          x={startPt.x + 14}
          y={startPt.y + 13}
          fill="rgba(210, 218, 228, 0.68)"
          fontSize="11"
          fontFamily="var(--font-mono), monospace"
          letterSpacing="0.12em"
        >
          0 M
        </text>
      </g>

      {/* Painted Landmark Labels (Lower Lake, West Ridge, Summit) */}
      {theme.milestones.map((ms, idx) => {
        const pt = samplePolyline(theme.trailPoints, ms.t);
        const reached = telemetry.progressT >= ms.t - 0.005;
        const restingHere = isBreakMode && telemetry.activeCampIndex === idx;
        const labelOffsetX = ms.id === "camp-1" ? -16 : ms.id === "camp-2" ? -16 : 16;
        const textAnchor = ms.id === "summit" ? "start" : "end";
        const labelOffsetY = ms.id === "summit" ? -8 : -10;

        return (
          <g key={ms.id}>
            {restingHere && (
              <circle cx={pt.x} cy={pt.y} r="32" fill="url(#hv-beacon-glow)" />
            )}
            <circle
              cx={pt.x}
              cy={pt.y}
              r={ms.kind === "summit" ? 5 : 4.2}
              fill={reached ? theme.accentColor : "rgba(236, 239, 232, 0.72)"}
            />
            <text
              x={pt.x + labelOffsetX}
              y={pt.y + labelOffsetY}
              textAnchor={textAnchor}
              fill={reached ? "#FFF4DE" : "rgba(236, 239, 232, 0.86)"}
              fontSize="12.5"
              fontFamily="var(--font-mono), monospace"
              letterSpacing="0.14em"
            >
              {ms.label}
            </text>
            <text
              x={pt.x + labelOffsetX}
              y={pt.y + labelOffsetY + 16}
              textAnchor={textAnchor}
              fill="rgba(210, 218, 228, 0.7)"
              fontSize="11"
              fontFamily="var(--font-mono), monospace"
              letterSpacing="0.1em"
            >
              {ms.value.toLocaleString()} {theme.unit}
            </text>
          </g>
        );
      })}

      {/* Live Glowing Traveler Beacon */}
      <g>
        <motion.circle
          cx={beacon.x}
          cy={beacon.y}
          r={isBreakMode ? 38 : 30}
          fill="url(#hv-beacon-glow)"
          animate={
            running && !prefersReduced
              ? { opacity: [0.68, 1, 0.68] }
              : { opacity: running ? 0.92 : 0.48 }
          }
          transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
        />
        <circle
          cx={beacon.x}
          cy={beacon.y}
          r={running ? 6.5 : 5.5}
          fill={activeStroke}
          opacity={running ? 1 : 0.76}
        />
        <circle
          cx={beacon.x}
          cy={beacon.y}
          r="2.6"
          fill="#FFF8E8"
          opacity={running ? 0.98 : 0.6}
        />
      </g>
    </svg>
  );
}
