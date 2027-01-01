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

const LAKE_RIPPLES = [
  { x: 140, y: 260, w: 68 },
  { x: 265, y: 310, w: 94 },
  { x: 190, y: 380, w: 56 },
  { x: 350, y: 225, w: 72 },
  { x: 425, y: 335, w: 80 },
  { x: 295, y: 455, w: 62 },
];

const CAMP_EMBERS = [
  { dx: -10, dy: -6, delay: 0 },
  { dx: 8, dy: -10, delay: 0.9 },
  { dx: 2, dy: -14, delay: 1.7 },
  { dx: -6, dy: -12, delay: 2.4 },
];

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
  const ahead = samplePolyline(theme.trailPoints, Math.min(1, telemetry.progressT + 0.015));
  const headingDeg = (Math.atan2(ahead.y - beacon.y, ahead.x - beacon.x) * 180) / Math.PI;
  const startPt = theme.trailPoints[0];
  const summitPt = theme.trailPoints[theme.trailPoints.length - 1];
  const summitReached = telemetry.progressT >= 0.99;

  // Mini elevation profile curve in bottom-right corner
  const elevPct = Math.max(0, Math.min(1, telemetry.progressT));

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
          <stop offset="0%" stopColor={activeStroke} stopOpacity="1" />
          <stop offset="32%" stopColor={activeStroke} stopOpacity="0.42" />
          <stop offset="100%" stopColor={activeStroke} stopOpacity="0" />
        </radialGradient>

        <radialGradient id="hv-summit-aurora" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFE9B5" stopOpacity="0.58" />
          <stop offset="50%" stopColor="#F2C679" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#F2C679" stopOpacity="0" />
        </radialGradient>

        <radialGradient id="hv-vignette" cx="18%" cy="22%" r="55%">
          <stop offset="0%" stopColor="#0E1626" stopOpacity="0.52" />
          <stop offset="100%" stopColor="#0E1626" stopOpacity="0" />
        </radialGradient>

        <linearGradient id="hv-mist" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#B8C8DE" stopOpacity="0" />
          <stop offset="50%" stopColor="#B8C8DE" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#B8C8DE" stopOpacity="0" />
        </linearGradient>

        <linearGradient id="hv-bottom-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0A0F14" stopOpacity="0" />
          <stop offset="100%" stopColor="#0A0F14" stopOpacity="0.42" />
        </linearGradient>

        <filter id="hv-soft-glow" x="-50%" y="-50%" width="200%" height="200%">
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

      {/* Subtle Upper-Left Vignette & Bottom Depth Fade for Razor-Sharp Contrast */}
      <rect width="1440" height="900" fill="url(#hv-vignette)" />
      <rect y="720" width="1440" height="180" fill="url(#hv-bottom-fade)" />

      {/* Subtle Shimmering Lake Ripples on Upper-Left Indigo Water */}
      {LAKE_RIPPLES.map((r, i) => (
        <motion.line
          key={`ripple-${i}`}
          x1={r.x}
          y1={r.y}
          x2={r.x + r.w}
          y2={r.y}
          stroke="rgba(210, 224, 245, 0.22)"
          strokeWidth="1.2"
          strokeLinecap="round"
          animate={
            running && !prefersReduced
              ? { opacity: [0.06, 0.34, 0.06], x: [0, 8, 0] }
              : { opacity: 0.14 }
          }
          transition={{ duration: 5.5 + i * 0.7, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}

      {/* Drifting Valley Mist Wisps over River Delta & Lower Forest */}
      {!prefersReduced && running && (
        <>
          <motion.ellipse
            cx="330"
            cy="595"
            rx="165"
            ry="34"
            fill="url(#hv-mist)"
            animate={{ cx: [300, 390, 300], opacity: [0.35, 0.75, 0.35] }}
            transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.ellipse
            cx="655"
            cy="695"
            rx="185"
            ry="30"
            fill="url(#hv-mist)"
            animate={{ cx: [620, 710, 620], opacity: [0.25, 0.62, 0.25] }}
            transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.ellipse
            cx="930"
            cy="240"
            rx="145"
            ry="22"
            fill="url(#hv-mist)"
            animate={{ cx: [890, 970, 890], opacity: [0.18, 0.48, 0.18] }}
            transition={{ duration: 26, repeat: Infinity, ease: "easeInOut" }}
          />
        </>
      )}

      {/* Subtle Distant Soaring Birds near the High Ridge */}
      {!prefersReduced && running && (
        <motion.g
          stroke="rgba(220, 228, 240, 0.42)"
          strokeWidth="1.2"
          fill="none"
          strokeLinecap="round"
          animate={{ x: [820, 1080], y: [220, 175], opacity: [0, 0.55, 0.55, 0] }}
          transition={{ duration: 34, repeat: Infinity, ease: "linear" }}
        >
          <path d="M 0 0 Q 5 -5 10 0 Q 15 -5 20 0" />
          <path d="M 28 10 Q 32 6 36 10 Q 40 6 44 10" transform="scale(0.85)" />
        </motion.g>
      )}

      {/* Summit Completion Aurora */}
      {summitReached && (
        <motion.circle
          cx={summitPt.x}
          cy={summitPt.y}
          r="95"
          fill="url(#hv-summit-aurora)"
          animate={prefersReduced ? { opacity: 0.7 } : { r: [80, 110, 80], opacity: [0.55, 0.9, 0.55] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        />
      )}

      {/* Unwalked Dotted Path Guide */}
      <path
        d={fullPath}
        fill="none"
        stroke="rgba(248, 232, 198, 0.38)"
        strokeWidth="2.2"
        strokeDasharray="3 9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Glowing Amber Trail Completed So Far (3-layer volumetric glow) */}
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
            strokeWidth="5.5"
            strokeOpacity="0.48"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#hv-soft-glow)"
          />
          <path
            d={activePath}
            fill="none"
            stroke="#FFF4DA"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}

      {/* Origin Landmark: River Mouth */}
      <g>
        <circle cx={startPt.x} cy={startPt.y} r="4.2" fill="#F6E5C1" fillOpacity="0.92" />
        <line
          x1={startPt.x + 6}
          y1={startPt.y - 2}
          x2={startPt.x + 22}
          y2={startPt.y - 12}
          stroke="rgba(236, 239, 232, 0.42)"
          strokeWidth="1"
        />
        <text
          x={startPt.x + 26}
          y={startPt.y - 10}
          fill="rgba(236, 239, 232, 0.9)"
          fontSize="12.5"
          fontFamily="var(--font-mono), monospace"
          letterSpacing="0.16em"
        >
          RIVER MOUTH
        </text>
        <text
          x={startPt.x + 26}
          y={startPt.y + 6}
          fill="rgba(210, 218, 228, 0.7)"
          fontSize="11"
          fontFamily="var(--font-mono), monospace"
          letterSpacing="0.12em"
        >
          0 M · TRAILHEAD
        </text>
      </g>

      {/* Painted Landmark Pins (Lower Lake, West Ridge, Summit) */}
      {theme.milestones.map((ms, idx) => {
        const pt = samplePolyline(theme.trailPoints, ms.t);
        const reached = telemetry.progressT >= ms.t - 0.005;
        const restingHere = isBreakMode && telemetry.activeCampIndex === idx;
        const isSummit = ms.kind === "summit";

        const stemX = isSummit ? pt.x + 20 : pt.x - 20;
        const stemY = isSummit ? pt.y - 10 : pt.y - 14;
        const textX = isSummit ? stemX + 6 : stemX - 6;
        const textAnchor = isSummit ? "start" : "end";

        return (
          <g key={ms.id}>
            {/* Expanding golden pulse when reached or resting at camp */}
            {(reached || restingHere) && !prefersReduced && (
              <motion.circle
                cx={pt.x}
                cy={pt.y}
                r={restingHere ? 26 : 14}
                fill="none"
                stroke={theme.accentColor}
                strokeWidth="1.2"
                animate={{ r: restingHere ? [14, 34] : [8, 22], opacity: [0.75, 0] }}
                transition={{ duration: restingHere ? 2.4 : 3.6, repeat: Infinity, ease: "easeOut" }}
              />
            )}

            {/* Rising warm ember motes when resting at camp */}
            {restingHere &&
              !prefersReduced &&
              CAMP_EMBERS.map((e, ei) => (
                <motion.circle
                  key={`ember-${ei}`}
                  cx={pt.x + e.dx}
                  cy={pt.y}
                  r="1.8"
                  fill="#FFE6A8"
                  animate={{ cy: [pt.y, pt.y - 26], opacity: [0.9, 0] }}
                  transition={{ duration: 2.6, repeat: Infinity, delay: e.delay, ease: "easeOut" }}
                />
              ))}

            {/* Crisp Summit Expedition Flag */}
            {isSummit && (
              <g transform={`translate(${pt.x}, ${pt.y})`}>
                <line x1="0" y1="0" x2="0" y2="-28" stroke="#ECEFE8" strokeWidth="1.5" />
                <motion.polygon
                  points="0,-28 18,-22 0,-16"
                  fill={reached ? "#F2C679" : "rgba(242, 198, 121, 0.72)"}
                  animate={
                    running && !prefersReduced
                      ? { scaleX: [1, 0.88, 1] }
                      : { scaleX: 1 }
                  }
                  transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
                />
              </g>
            )}

            {/* Checkpoint Marker Dot */}
            <circle
              cx={pt.x}
              cy={pt.y}
              r={isSummit ? 5.2 : 4.6}
              fill={reached ? theme.accentColor : "rgba(236, 239, 232, 0.76)"}
            />
            <circle
              cx={pt.x}
              cy={pt.y}
              r={isSummit ? 2.2 : 1.8}
              fill="#0E1626"
            />

            {/* Hairline Leader & Crisp Label */}
            <line
              x1={pt.x + (isSummit ? 6 : -6)}
              y1={pt.y - 2}
              x2={stemX}
              y2={stemY}
              stroke={reached ? "rgba(242, 198, 121, 0.6)" : "rgba(236, 239, 232, 0.35)"}
              strokeWidth="1"
            />
            <text
              x={textX}
              y={stemY + 1}
              textAnchor={textAnchor}
              fill={reached ? "#FFF4DE" : "rgba(236, 239, 232, 0.88)"}
              fontSize="12.5"
              fontFamily="var(--font-mono), monospace"
              letterSpacing="0.16em"
            >
              {ms.label}
            </text>
            <text
              x={textX}
              y={stemY + 16}
              textAnchor={textAnchor}
              fill={reached ? "rgba(242, 198, 121, 0.85)" : "rgba(210, 218, 228, 0.7)"}
              fontSize="11"
              fontFamily="var(--font-mono), monospace"
              letterSpacing="0.1em"
            >
              {ms.value.toLocaleString()} {theme.unit}
            </text>
          </g>
        );
      })}

      {/* Live Glowing Traveler Beacon with Directional Leading Spark */}
      <g transform={`translate(${beacon.x}, ${beacon.y})`}>
        <motion.circle
          r={isBreakMode ? 42 : 34}
          fill="url(#hv-beacon-glow)"
          animate={
            running && !prefersReduced
              ? { opacity: [0.68, 1, 0.68], r: isBreakMode ? [36, 46, 36] : [28, 36, 28] }
              : { opacity: running ? 0.92 : 0.45 }
          }
          transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
        />
        {running && !isBreakMode && (
          <g transform={`rotate(${headingDeg})`}>
            <polygon points="10,0 2,-3.5 3.5,0 2,3.5" fill="#FFF8E8" fillOpacity="0.92" />
          </g>
        )}
        <circle
          r={running ? 6.8 : 5.5}
          fill={activeStroke}
          opacity={running ? 1 : 0.78}
        />
        <circle
          r="2.8"
          fill="#FFF8E8"
          opacity={running ? 0.98 : 0.6}
        />
      </g>

      {/* Ultra-Minimal Vertical Elevation Gauge (Right Edge) */}
      <g transform="translate(1396, 270)">
        <text
          x="0"
          y="-14"
          textAnchor="middle"
          fill="rgba(210, 218, 228, 0.48)"
          fontSize="9.5"
          fontFamily="var(--font-mono), monospace"
          letterSpacing="0.16em"
        >
          ELEV
        </text>
        <line
          x1="0"
          y1="0"
          x2="0"
          y2="340"
          stroke="rgba(210, 218, 228, 0.2)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line
          x1="0"
          y1={340 - elevPct * 340}
          x2="0"
          y2="340"
          stroke={activeStroke}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle
          cx="0"
          cy={340 - elevPct * 340}
          r="4"
          fill="#FFF4DA"
        />
        {[
          { label: "2.9K", y: 0 },
          { label: "1.8K", y: 126 },
          { label: "340M", y: 298 },
          { label: "0M", y: 340 },
        ].map((tick) => (
          <text
            key={tick.label}
            x="-12"
            y={tick.y + 3.5}
            textAnchor="end"
            fill="rgba(210, 218, 228, 0.42)"
            fontSize="10"
            fontFamily="var(--font-mono), monospace"
          >
            {tick.label}
          </text>
        ))}
      </g>
    </svg>
  );
}
