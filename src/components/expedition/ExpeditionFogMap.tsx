"use client";

import React, { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  EXPEDITION_BIOMES,
  type ExpeditionLevel,
} from "@/lib/expedition/levels";
import {
  getSelectedBeaconColor,
  type ExpeditionState,
} from "@/lib/expedition/state";

export interface ExpeditionFogMapProps {
  state: ExpeditionState;
  levels: ExpeditionLevel[];
  selectedLevel: ExpeditionLevel | null;
  onSelectLevel: (level: ExpeditionLevel) => void;
}

const MAP_W = 1400;
const MAP_H = 560;

/**
 * Generates a calm winding expedition trail across 100 nodes spanning all 5 biomes.
 * Left -> Right progression: Highland Valley (1-20) -> Night Express (21-40) ->
 * Desert Crossing (41-60) -> Deep Sea Dive (61-80) -> Summit Ascent (81-100).
 */
function getNodeCoords(level: number): { x: number; y: number } {
  const idx = Math.max(0, Math.min(99, level - 1));
  const t = idx / 99;
  const x = 52 + t * (MAP_W - 104);
  // Gentle multi-wave ridge curve rising slightly toward Level 100
  const wave =
    Math.sin(t * Math.PI * 5) * 92 +
    Math.cos(t * Math.PI * 2.5) * 44;
  const climbLift = t * 58;
  const y = 305 + wave - climbLift;
  return { x, y };
}

export default function ExpeditionFogMap({
  state,
  levels,
  selectedLevel,
  onSelectLevel,
}: ExpeditionFogMapProps) {
  const prefersReduced = useReducedMotion();
  const beaconColor = getSelectedBeaconColor(state);

  const nodes = useMemo(
    () =>
      levels.map((lvl) => ({
        level: lvl,
        ...getNodeCoords(lvl.level),
        done: Boolean(state.completed[lvl.level]),
        crown: Boolean(state.completed[lvl.level]?.crown),
        isCurrent: lvl.level === state.currentLevel,
        isVisited: Boolean(state.completed[lvl.level]) || lvl.level <= state.currentLevel,
      })),
    [levels, state.completed, state.currentLevel]
  );

  const fullPathD = useMemo(
    () =>
      nodes
        .map((n, i) => `${i === 0 ? "M" : "L"} ${n.x.toFixed(1)} ${n.y.toFixed(1)}`)
        .join(" "),
    [nodes]
  );

  const visitedNodes = useMemo(
    () => nodes.filter((n) => n.level.level <= state.currentLevel),
    [nodes, state.currentLevel]
  );

  const visitedPathD = useMemo(
    () =>
      visitedNodes
        .map((n, i) => `${i === 0 ? "M" : "L"} ${n.x.toFixed(1)} ${n.y.toFixed(1)}`)
        .join(" "),
    [visitedNodes]
  );

  const revealedPct = Math.min(
    100,
    Math.round((Math.min(100, Object.keys(state.completed).length + 1) / 100) * 100)
  );

  const currentNode = nodes.find((n) => n.isCurrent);
  const bandW = MAP_W / EXPEDITION_BIOMES.length;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#2F372B] bg-[#0B0F12] shadow-2xl">
      {/* Top-left Map Status Chip */}
      <div className="pointer-events-none absolute top-4 left-4 z-20 flex items-center gap-2 rounded-full border border-white/15 bg-[#0B0F12]/80 backdrop-blur-md px-3.5 py-1.5 font-mono text-[11px] text-[#ECEFE8]">
        <span
          className="w-2 h-2 rounded-full"
          style={{ backgroundColor: beaconColor }}
        />
        <span>WORLD MAP</span>
        <span className="text-[#848F7F]">·</span>
        <span className="text-[#F2C679] tabular-nums">{revealedPct}% REVEALED</span>
      </div>

      {/* Top-right Map Legend */}
      <div className="pointer-events-none absolute top-4 right-4 z-20 hidden sm:flex items-center gap-3 rounded-full border border-white/10 bg-[#0B0F12]/72 backdrop-blur-md px-3.5 py-1.5 font-mono text-[10px] text-[#B4BDB0]">
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#7EB59B]" /> Visited
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#F2C679]" /> Crown
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className="w-2 h-2 rounded-full ring-2 ring-white/40"
            style={{ backgroundColor: beaconColor }}
          />
          Current
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#2F372B]" /> Mist
        </span>
      </div>

      {/* Horizontal scroll wrapper on smaller viewports */}
      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${MAP_W} ${MAP_H}`}
          className="w-full min-w-[920px] h-auto block select-none"
          role="img"
          aria-label="100-Day Expedition Fog-of-War World Map"
        >
          <defs>
            {/* Feathered Fog-of-War Radial Reveal */}
            <radialGradient id="fog-hole" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="black" stopOpacity="1" />
              <stop offset="52%" stopColor="black" stopOpacity="0.92" />
              <stop offset="100%" stopColor="black" stopOpacity="0" />
            </radialGradient>

            <mask id="expedition-fog-mask">
              {/* White = fogged/hidden, Black = revealed */}
              <rect width={MAP_W} height={MAP_H} fill="white" />
              {visitedNodes.map((n) => (
                <circle
                  key={`reveal-${n.level}`}
                  cx={n.x}
                  cy={n.y}
                  r={n.isCurrent ? 132 : 98}
                  fill="url(#fog-hole)"
                />
              ))}
            </mask>

            <radialGradient id="frontier-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={beaconColor} stopOpacity="0.95" />
              <stop offset="45%" stopColor={beaconColor} stopOpacity="0.25" />
              <stop offset="100%" stopColor={beaconColor} stopOpacity="0" />
            </radialGradient>

            <linearGradient id="mist-bank" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#94A8BF" stopOpacity="0" />
              <stop offset="50%" stopColor="#94A8BF" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#94A8BF" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* 5 Seamless Biome Backdrop Strips (reuses cached Nano Banana JPGs) */}
          {EXPEDITION_BIOMES.map((biome, i) => (
            <g key={biome.id}>
              <image
                href={biome.imagePath}
                x={i * bandW}
                y="0"
                width={bandW + 2}
                height={MAP_H}
                preserveAspectRatio="xMidYMid slice"
              />
              {i > 0 && (
                <line
                  x1={i * bandW}
                  y1="0"
                  x2={i * bandW}
                  y2={MAP_H}
                  stroke="rgba(255,255,255,0.08)"
                  strokeDasharray="4 8"
                />
              )}
              <text
                x={i * bandW + bandW / 2}
                y={MAP_H - 22}
                textAnchor="middle"
                fill="rgba(236,239,232,0.58)"
                fontSize="11.5"
                fontFamily="var(--font-mono), monospace"
                letterSpacing="0.18em"
              >
                {biome.name.toUpperCase()} · {biome.startLevel}–{biome.endLevel}
              </text>
            </g>
          ))}

          {/* Unvisited Faint Ghost Path */}
          <path
            d={fullPathD}
            fill="none"
            stroke="rgba(236,239,232,0.22)"
            strokeWidth="2"
            strokeDasharray="3 8"
          />

          {/* Visited Glowing Expedition Trail */}
          {visitedPathD && (
            <>
              <path
                d={visitedPathD}
                fill="none"
                stroke={beaconColor}
                strokeWidth="9"
                strokeOpacity="0.22"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={visitedPathD}
                fill="none"
                stroke={beaconColor}
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          )}

          {/* Fog-of-War Veiling All Unvisited Territory Ahead */}
          <g mask="url(#expedition-fog-mask)" pointerEvents="none">
            <rect width={MAP_W} height={MAP_H} fill="#090D11" fillOpacity="0.91" />
            {/* Subtle Drifting Mist Banks Inside the Unexplored Fog */}
            {!prefersReduced && (
              <>
                <motion.ellipse
                  cx="540"
                  cy="210"
                  rx="260"
                  ry="85"
                  fill="url(#mist-bank)"
                  animate={{ cx: [480, 620, 480], opacity: [0.35, 0.72, 0.35] }}
                  transition={{ duration: 24, repeat: Infinity, ease: "easeInOut" }}
                />
                <motion.ellipse
                  cx="980"
                  cy="340"
                  rx="290"
                  ry="95"
                  fill="url(#mist-bank)"
                  animate={{ cx: [920, 1080, 920], opacity: [0.3, 0.68, 0.3] }}
                  transition={{ duration: 28, repeat: Infinity, ease: "easeInOut" }}
                />
              </>
            )}
          </g>

          {/* Current Frontier Beacon Halo (always glows on the edge of the mist) */}
          {currentNode && (
            <motion.circle
              cx={currentNode.x}
              cy={currentNode.y}
              r="34"
              fill="url(#frontier-glow)"
              pointerEvents="none"
              animate={
                prefersReduced
                  ? { opacity: 0.8 }
                  : { r: [24, 42, 24], opacity: [0.55, 1, 0.55] }
              }
              transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
            />
          )}

          {/* Interactive Camp Nodes (Visited & Current clickable; Future veiled) */}
          {nodes.map((n) => {
            const isSelected = selectedLevel?.level === n.level.level;
            if (!n.isVisited) {
              // Subtle faint dot under mist for milestones only
              return n.level.isMilestone ? (
                <circle
                  key={n.level.level}
                  cx={n.x}
                  cy={n.y}
                  r="3.2"
                  fill="rgba(220,230,240,0.2)"
                  pointerEvents="none"
                />
              ) : null;
            }

            return (
              <g
                key={n.level.level}
                className="cursor-pointer"
                onClick={() => onSelectLevel(n.level)}
              >
                {isSelected && (
                  <circle
                    cx={n.x}
                    cy={n.y}
                    r={n.isCurrent ? 15 : 12}
                    fill="none"
                    stroke="#ECEFE8"
                    strokeWidth="1.5"
                  />
                )}
                <circle
                  cx={n.x}
                  cy={n.y}
                  r={n.isCurrent ? 8.5 : n.level.isMilestone ? 6.5 : 4.8}
                  fill={
                    n.isCurrent
                      ? beaconColor
                      : n.crown
                      ? "#F2C679"
                      : "#7EB59B"
                  }
                  stroke="#0B0F12"
                  strokeWidth="1.8"
                />
                {(n.isCurrent || n.level.isMilestone || n.level.level === 1) && (
                  <text
                    x={n.x}
                    y={n.y - (n.isCurrent ? 18 : 13)}
                    textAnchor="middle"
                    fill={n.isCurrent ? "#FFF4DE" : "rgba(236,239,232,0.78)"}
                    fontSize={n.isCurrent ? "12" : "10"}
                    fontFamily="var(--font-mono), monospace"
                    fontWeight={n.isCurrent ? "700" : "500"}
                    letterSpacing="0.1em"
                  >
                    {n.isCurrent ? `CAMP ${n.level.level}` : `L${n.level.level}`}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
