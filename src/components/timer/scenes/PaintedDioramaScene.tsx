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

export interface PaintedSceneProps {
  theme: JourneyTheme;
  telemetry: JourneyTelemetry;
  running: boolean;
  isBreakMode: boolean;
  activeStroke: string;
  atmosphereTint?: string;
  prefersReduced: boolean;
}

const SOFT_MOTES = [
  { x: 240, y: 260, r: 1.5, d: 0 },
  { x: 480, y: 195, r: 1.2, d: 1.2 },
  { x: 760, y: 280, r: 1.6, d: 0.6 },
  { x: 980, y: 210, r: 1.3, d: 1.8 },
  { x: 1180, y: 310, r: 1.5, d: 2.3 },
  { x: 620, y: 390, r: 1.1, d: 0.9 },
];

export default function PaintedDioramaScene({
  theme,
  telemetry,
  running,
  isBreakMode,
  activeStroke,
  atmosphereTint,
  prefersReduced,
}: PaintedSceneProps) {
  const fullPath = buildPolylinePath(theme.trailPoints);
  const activePath = buildPartialPolylinePath(theme.trailPoints, telemetry.progressT);
  const beacon = samplePolyline(theme.trailPoints, telemetry.progressT);
  const ahead = samplePolyline(theme.trailPoints, Math.min(1, telemetry.progressT + 0.015));
  const headingDeg = (Math.atan2(ahead.y - beacon.y, ahead.x - beacon.x) * 180) / Math.PI;
  const summitPt = theme.trailPoints[theme.trailPoints.length - 1];
  const summitReached = telemetry.progressT >= 0.99;

  // Theme-calibrated vignette keeps the countdown legible on each painting's open sky
  const vignetteCx = theme.id === "deep-sea" ? "82%" : theme.id === "desert" || theme.id === "night-train" ? "50%" : "18%";
  const vignetteCy = "22%";

  return (
    <svg
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      className="w-full h-full block"
      role="img"
      aria-label={`${theme.name} painterly focus journey`}
    >
      <defs>
        <radialGradient id={`pd-glow-${theme.id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={activeStroke} stopOpacity="1" />
          <stop offset="35%" stopColor={activeStroke} stopOpacity="0.4" />
          <stop offset="100%" stopColor={activeStroke} stopOpacity="0" />
        </radialGradient>

        <radialGradient id={`pd-vig-${theme.id}`} cx={vignetteCx} cy={vignetteCy} r="52%">
          <stop offset="0%" stopColor="#070C14" stopOpacity="0.52" />
          <stop offset="100%" stopColor="#070C14" stopOpacity="0" />
        </radialGradient>

        <linearGradient id={`pd-mist-${theme.id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#DCE6F2" stopOpacity="0" />
          <stop offset="50%" stopColor="#DCE6F2" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#DCE6F2" stopOpacity="0" />
        </linearGradient>

        <filter id={`pd-blur-${theme.id}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Nano Banana Painterly Backdrop (GPU-accelerated static JPEG, ~480 KB) */}
      <image
        href={theme.backgroundImage}
        x="0"
        y="0"
        width="1440"
        height="900"
        preserveAspectRatio="xMidYMid slice"
      />

      {/* Subtle Expedition Sub-Level Atmosphere Tint */}
      {atmosphereTint && <rect width="1440" height="900" fill={atmosphereTint} />}

      {/* Contrast Vignette Behind Countdown */}
      <rect width="1440" height="900" fill={`url(#pd-vig-${theme.id})`} />

      {/* Lightweight Drifting Mist / Atmospheric Motes */}
      {!prefersReduced && running && (
        <>
          <motion.ellipse
            cx="520"
            cy="520"
            rx="220"
            ry="34"
            fill={`url(#pd-mist-${theme.id})`}
            animate={{ cx: [460, 580, 460], opacity: [0.22, 0.56, 0.22] }}
            transition={{ duration: 24, repeat: Infinity, ease: "easeInOut" }}
          />
          {SOFT_MOTES.map((m, i) => (
            <motion.circle
              key={`mote-${i}`}
              cx={m.x}
              cy={m.y}
              r={m.r}
              fill="#F2F6FA"
              animate={{ opacity: [0.08, 0.48, 0.08], y: [0, -14, 0] }}
              transition={{ duration: 7 + i * 0.9, repeat: Infinity, delay: m.d, ease: "easeInOut" }}
            />
          ))}
        </>
      )}

      {/* Summit Completion Halo */}
      {summitReached && (
        <motion.circle
          cx={summitPt.x}
          cy={summitPt.y}
          r="90"
          fill={`url(#pd-glow-${theme.id})`}
          animate={prefersReduced ? { opacity: 0.65 } : { r: [75, 110, 75], opacity: [0.45, 0.85, 0.45] }}
          transition={{ duration: 3.8, repeat: Infinity, ease: "easeInOut" }}
        />
      )}

      {/* Dotted Unwalked Guide Path */}
      <path
        d={fullPath}
        fill="none"
        stroke="rgba(236, 239, 232, 0.36)"
        strokeWidth="2.2"
        strokeDasharray="3 9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* 3-Layer Volumetric Active Glow Trail */}
      {activePath && (
        <>
          <path
            d={activePath}
            fill="none"
            stroke={activeStroke}
            strokeWidth="14"
            strokeOpacity="0.18"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={activePath}
            fill="none"
            stroke={activeStroke}
            strokeWidth="5.2"
            strokeOpacity="0.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter={`url(#pd-blur-${theme.id})`}
          />
          <path
            d={activePath}
            fill="none"
            stroke="#FFF5E0"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}

      {/* Landmark Pins */}
      {theme.milestones.map((ms, idx) => {
        const pt = samplePolyline(theme.trailPoints, ms.t);
        const reached = telemetry.progressT >= ms.t - 0.005;
        const restingHere = isBreakMode && telemetry.activeCampIndex === idx;
        const isSummit = ms.kind === "summit";

        return (
          <g key={ms.id}>
            {(reached || restingHere) && !prefersReduced && (
              <motion.circle
                cx={pt.x}
                cy={pt.y}
                r={restingHere ? 26 : 14}
                fill="none"
                stroke={activeStroke}
                strokeWidth="1.2"
                animate={{ r: restingHere ? [14, 34] : [8, 22], opacity: [0.75, 0] }}
                transition={{ duration: restingHere ? 2.4 : 3.6, repeat: Infinity, ease: "easeOut" }}
              />
            )}
            <circle
              cx={pt.x}
              cy={pt.y}
              r={isSummit ? 5.2 : 4.5}
              fill={reached ? activeStroke : "rgba(236, 239, 232, 0.78)"}
            />
            <line
              x1={pt.x}
              y1={pt.y - 6}
              x2={pt.x}
              y2={pt.y - (isSummit ? 34 : 26)}
              stroke="rgba(236, 239, 232, 0.42)"
              strokeWidth="1"
            />
            <text
              x={pt.x}
              y={pt.y - (isSummit ? 42 : 34)}
              textAnchor="middle"
              fill={reached ? "#FFF4DE" : "rgba(236, 239, 232, 0.88)"}
              fontSize="12"
              fontFamily="var(--font-mono), monospace"
              letterSpacing="0.16em"
            >
              {ms.label} · {ms.value.toLocaleString()} {theme.unit}
            </text>
          </g>
        );
      })}

      {/* Live Glowing Traveler Beacon */}
      <g transform={`translate(${beacon.x}, ${beacon.y})`}>
        <motion.circle
          r={isBreakMode ? 40 : 32}
          fill={`url(#pd-glow-${theme.id})`}
          animate={
            running && !prefersReduced
              ? { opacity: [0.65, 1, 0.65], r: isBreakMode ? [34, 44, 34] : [26, 35, 26] }
              : { opacity: running ? 0.9 : 0.45 }
          }
          transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
        />
        {running && !isBreakMode && (
          <g transform={`rotate(${headingDeg})`}>
            <polygon points="10,0 2,-3.5 3.5,0 2,3.5" fill="#FFF8E8" fillOpacity="0.92" />
          </g>
        )}
        <circle r={running ? 6.5 : 5.4} fill={activeStroke} opacity={running ? 1 : 0.78} />
        <circle r="2.6" fill="#FFF8E8" opacity={running ? 0.98 : 0.6} />
      </g>
    </svg>
  );
}
