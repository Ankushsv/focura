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

const ORBIT_STARS = Array.from({ length: 120 }, (_, i) => {
  const s = (i * 9301 + 49297) % 233280;
  const t = ((i + 17) * 4231 + 17291) % 233280;
  return {
    cx: (s / 233280) * 1440,
    cy: (t / 233280) * 680,
    r: 0.55 + (i % 4) * 0.42,
    opacity: 0.25 + (i % 5) * 0.14,
  };
});

export default function OrbitalScene({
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
  const ahead = samplePolyline(theme.trailPoints, Math.min(1, telemetry.progressT + 0.02));
  const angleDeg = (Math.atan2(ahead.y - beacon.y, ahead.x - beacon.x) * 180) / Math.PI;

  const orbitPt = samplePolyline(theme.trailPoints, theme.milestones[1].t);

  return (
    <svg
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      className="w-full h-full block"
      role="img"
      aria-label="Orbital Ascent focus journey"
    >
      <defs>
        <linearGradient id="space-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#05070E" />
          <stop offset="60%" stopColor="#0B1020" />
          <stop offset="100%" stopColor="#141C32" />
        </linearGradient>

        <radialGradient id="planet-atmo" cx="50%" cy="0%" r="70%">
          <stop offset="0%" stopColor="#7C9CD6" stopOpacity="0.45" />
          <stop offset="32%" stopColor="#6E5FA8" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#05070E" stopOpacity="0" />
        </radialGradient>

        <radialGradient id="planet-body" cx="50%" cy="10%" r="75%">
          <stop offset="0%" stopColor="#18233A" />
          <stop offset="45%" stopColor="#0C1220" />
          <stop offset="100%" stopColor="#05070E" />
        </radialGradient>

        <radialGradient id="rocket-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={activeStroke} stopOpacity="0.92" />
          <stop offset="45%" stopColor={activeStroke} stopOpacity="0.28" />
          <stop offset="100%" stopColor={activeStroke} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Deep Space */}
      <rect width="1440" height="900" fill="url(#space-bg)" />

      {/* Starfield */}
      {ORBIT_STARS.map((s, i) => (
        <circle key={i} cx={s.cx} cy={s.cy} r={s.r} fill="#E4E9FA" opacity={s.opacity} />
      ))}

      {/* Faint Curved Orbital Reference Rings */}
      <ellipse
        cx="720"
        cy="1780"
        rx="1280"
        ry="1410"
        fill="none"
        stroke="rgba(184, 166, 217, 0.12)"
        strokeDasharray="6 14"
        strokeWidth="1.2"
      />
      <ellipse
        cx="720"
        cy="1780"
        rx="1440"
        ry="1540"
        fill="none"
        stroke="rgba(132, 158, 188, 0.12)"
        strokeDasharray="4 18"
        strokeWidth="1"
      />

      {/* Distant Ringed Moon / Target at Apoapsis */}
      <g transform="translate(1275, 222)">
        <circle r="72" fill="url(#rocket-glow)" opacity="0.22" />
        <ellipse
          rx="42"
          ry="9"
          fill="none"
          stroke="rgba(214, 199, 235, 0.48)"
          strokeWidth="2.2"
          transform="rotate(-16)"
        />
        <circle r="19" fill="#2A334E" stroke="rgba(214, 199, 235, 0.42)" strokeWidth="1.2" />
      </g>

      {/* Massive Curved Planetary Limb across the bottom */}
      <circle cx="720" cy="1890" r="1260" fill="url(#planet-atmo)" />
      <circle cx="720" cy="1890" r="1205" fill="url(#planet-body)" />
      <circle
        cx="720"
        cy="1890"
        r="1205"
        fill="none"
        stroke="rgba(148, 178, 226, 0.55)"
        strokeWidth="2.4"
      />

      {/* Subtle Longitude/Latitude Grid on Planet Surface */}
      <ellipse
        cx="720"
        cy="1890"
        rx="820"
        ry="1180"
        fill="none"
        stroke="rgba(148, 178, 226, 0.08)"
        strokeWidth="1"
      />
      <ellipse
        cx="720"
        cy="1890"
        rx="420"
        ry="1190"
        fill="none"
        stroke="rgba(148, 178, 226, 0.08)"
        strokeWidth="1"
      />

      {/* Tiny Launch Pad on Left Limb */}
      <g transform="translate(185, 728)">
        <line x1="-18" y1="6" x2="18" y2="6" stroke="#849EBC" strokeWidth="2.5" />
        <line x1="-10" y1="6" x2="-6" y2="-10" stroke="#849EBC" strokeWidth="1.5" />
        <circle cx="-6" cy="-12" r="2.2" fill={activeStroke} />
      </g>

      {/* Tiny Satellite Silhouette at Low Orbit */}
      <g transform={`translate(${orbitPt.x}, ${orbitPt.y - 26}) rotate(-18)`} opacity="0.72">
        <rect x="-18" y="-3" width="12" height="6" fill="#7C9CD6" />
        <rect x="6" y="-3" width="12" height="6" fill="#7C9CD6" />
        <rect x="-4" y="-5" width="8" height="10" rx="1" fill="#D6C7EB" />
      </g>

      {/* Unwalked Gravity-Turn Launch Arc */}
      <path
        d={fullPath}
        fill="none"
        stroke="rgba(214, 199, 235, 0.34)"
        strokeWidth="2.2"
        strokeDasharray="3 10"
        strokeLinecap="round"
      />

      {/* Active Glowing Launch Arc */}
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
            strokeWidth="3.4"
            strokeLinecap="round"
          />
        </>
      )}

      {/* Orbital Checkpoints */}
      {theme.milestones.map((ms, idx) => {
        const pt = samplePolyline(theme.trailPoints, ms.t);
        const reached = telemetry.progressT >= ms.t - 0.005;
        const restingHere = isBreakMode && telemetry.activeCampIndex === idx;
        return (
          <g key={ms.id}>
            <circle
              cx={pt.x}
              cy={pt.y}
              r={restingHere ? 20 : 6}
              fill={restingHere ? "url(#rocket-glow)" : reached ? theme.accentColor : "#D6C7EB"}
              fillOpacity={restingHere ? 0.9 : reached ? 0.95 : 0.72}
            />
            <line
              x1={pt.x}
              y1={pt.y + 8}
              x2={pt.x}
              y2={pt.y + 42}
              stroke="rgba(214, 199, 235, 0.35)"
              strokeWidth="1"
            />
            <text
              x={pt.x}
              y={pt.y + 58}
              textAnchor="middle"
              fill={reached ? "#ECEFE8" : "rgba(214, 199, 235, 0.75)"}
              fontSize="12.5"
              fontFamily="var(--font-mono), monospace"
              letterSpacing="0.14em"
            >
              {ms.label} · {ms.value} KM
            </text>
          </g>
        );
      })}

      {/* Rocket / Capsule Beacon with Plasma Plume */}
      <g transform={`translate(${beacon.x}, ${beacon.y}) rotate(${angleDeg})`}>
        {running && (
          <motion.polygon
            points="-6,0 -26,-5 -26,5"
            fill={activeStroke}
            opacity="0.7"
            animate={prefersReduced ? { opacity: 0.6 } : { opacity: [0.45, 0.9, 0.45], scaleX: [0.85, 1.15, 0.85] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
          />
        )}
        <circle r="24" fill="url(#rocket-glow)" opacity={running ? 0.85 : 0.4} />
        <polygon points="12,0 -5,-5 -3,0 -5,5" fill="#ECEFE8" />
      </g>
    </svg>
  );
}
