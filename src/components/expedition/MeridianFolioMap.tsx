"use client";

import React, { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  MERIDIAN_ACTS,
  detectWeatheredSeams,
  type MeridianStation,
} from "@/lib/expedition/meridianStory";
import { getSelectedBeaconColor, type ExpeditionState } from "@/lib/expedition/state";

export interface MeridianFolioMapProps {
  state: ExpeditionState;
  stations: MeridianStation[];
  selectedDay: number;
  onSelectDay: (day: number) => void;
}

const W = 1400;
const H = 500;

function getStationPos(day: number): { x: number; y: number } {
  const t = (Math.max(1, Math.min(100, day)) - 1) / 99;
  const x = 48 + t * (W - 96);
  // Continuous rising aqueduct spine dipping into Act IV cisterns then rising to First Gate
  let y = 355 - t * 140;
  if (day >= 61 && day <= 80) {
    const dip = Math.sin(((day - 61) / 19) * Math.PI) * 58;
    y += dip;
  }
  y += Math.sin(t * Math.PI * 10) * 14;
  return { x, y };
}

export default function MeridianFolioMap({
  state,
  stations,
  selectedDay,
  onSelectDay,
}: MeridianFolioMapProps) {
  const prefersReduced = useReducedMotion();
  const beaconColor = getSelectedBeaconColor(state);
  const weatheredSeams = useMemo(
    () => detectWeatheredSeams(state.completed),
    [state.completed]
  );

  const nodes = useMemo(
    () =>
      stations.map((st) => ({
        st,
        ...getStationPos(st.day),
        done: Boolean(state.completed[st.day]),
        crown: Boolean(state.completed[st.day]?.crown),
        isCurrent: st.day === state.currentLevel,
        isRevealed: Boolean(state.completed[st.day]) || st.day <= state.currentLevel,
        isSeam: weatheredSeams.has(st.day),
      })),
    [stations, state.completed, state.currentLevel, weatheredSeams]
  );

  // Build 10 Sluice Reaches (10 stations each): flooded if reach Lock x0 is cleared!
  const reaches = useMemo(() => {
    return Array.from({ length: 10 }, (_, idx) => {
      const start = idx * 10 + 1;
      const end = (idx + 1) * 10;
      const pts = nodes.filter((n) => n.st.day >= start && n.st.day <= end);
      const flooded = Boolean(state.completed[end]);
      const d = pts
        .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
        .join(" ");
      return { idx: idx + 1, d, flooded, pts };
    });
  }, [nodes, state.completed]);

  const currentAct =
    MERIDIAN_ACTS.find(
      (a) => state.currentLevel >= a.startDay && state.currentLevel <= a.endDay
    ) || MERIDIAN_ACTS[0];

  const revealedCount = Math.min(100, Object.keys(state.completed).length + 1);
  const currentNode = nodes.find((n) => n.isCurrent);

  return (
    <div className="relative overflow-hidden rounded-3xl border border-[#2F372B] bg-[#0B0F12] shadow-2xl">
      {/* Editorial Top Status Chips */}
      <div className="pointer-events-none absolute top-4 left-4 z-20 flex items-center gap-2 rounded-full border border-white/15 bg-[#0B0F12]/80 backdrop-blur-md px-3.5 py-1.5 font-mono text-[10px] tracking-[0.16em] text-[#ECEFE8]">
        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: beaconColor }} />
        <span>MERIDIAN FOLIO</span>
        <span className="text-[#848F7F]">·</span>
        <span className="text-[#F2C679] tabular-nums">{revealedCount} / 100</span>
      </div>

      <div className="pointer-events-none absolute top-4 right-4 z-20 hidden sm:flex items-center gap-3 rounded-full border border-white/10 bg-[#0B0F12]/72 backdrop-blur-md px-3.5 py-1.5 font-mono text-[10px] text-[#B4BDB0]">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-[2px] bg-[#7EB59B]" /> Flooded Reach
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rotate-45 bg-[#C8AE7D]" /> Seal Crown
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#3E4839]" /> Drift Fog
        </span>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto block select-none"
        role="img"
        aria-label="The Meridian Weir Cartographic Relief Folio"
      >
        <defs>
          <radialGradient id="folio-fog-hole" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="black" stopOpacity="1" />
            <stop offset="56%" stopColor="black" stopOpacity="0.92" />
            <stop offset="100%" stopColor="black" stopOpacity="0" />
          </radialGradient>

          <mask id="folio-fog-mask">
            <rect width={W} height={H} fill="white" />
            {nodes
              .filter((n) => n.isRevealed)
              .map((n) => (
                <circle
                  key={`hole-${n.st.day}`}
                  cx={n.x}
                  cy={n.y}
                  r={n.isCurrent ? 128 : 88}
                  fill="url(#folio-fog-hole)"
                />
              ))}
          </mask>

          <linearGradient id="folio-plate-fade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0B0F12" stopOpacity="0.32" />
            <stop offset="65%" stopColor="#0B0F12" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#0B0F12" stopOpacity="1" />
          </linearGradient>

          <radialGradient id="folio-beacon" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={beaconColor} stopOpacity="0.95" />
            <stop offset="50%" stopColor={beaconColor} stopOpacity="0.22" />
            <stop offset="100%" stopColor={beaconColor} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Active Act Painterly Plate fading softly into Cartographic Relief */}
        <image
          href={currentAct.platePath}
          x="0"
          y="0"
          width={W}
          height={H}
          preserveAspectRatio="xMidYMid slice"
          opacity="0.48"
        />
        <rect width={W} height={H} fill="url(#folio-plate-fade)" />

        {/* Subtle Topographic Relief Contour Lines */}
        {[120, 195, 270, 345, 420].map((cy, i) => (
          <path
            key={cy}
            d={`M 0 ${cy} Q ${W * 0.25} ${cy - 24 + i * 6} ${W * 0.5} ${cy + 14} T ${W} ${cy - 18}`}
            fill="none"
            stroke="rgba(210,218,228,0.06)"
            strokeWidth="1"
          />
        ))}

        {/* Act Dividers & Labels */}
        {MERIDIAN_ACTS.map((act, i) => {
          const xStart = (i / 5) * W;
          const xMid = xStart + W / 10;
          return (
            <g key={act.id}>
              {i > 0 && (
                <line
                  x1={xStart}
                  y1="72"
                  x2={xStart}
                  y2={H - 54}
                  stroke="rgba(210,218,228,0.08)"
                  strokeDasharray="3 8"
                />
              )}
              <text
                x={xMid}
                y={H - 24}
                textAnchor="middle"
                fill="rgba(210,218,228,0.52)"
                fontSize="11"
                fontFamily="var(--font-mono), monospace"
                letterSpacing="0.18em"
              >
                ACT {act.roman} · {act.title.toUpperCase()}
              </text>
            </g>
          );
        })}

        {/* 10 Sluice Reaches: Dry Stone vs Flooded Sky-Lit Sage Water */}
        {reaches.map((r) => (
          <g key={r.idx}>
            <path
              d={r.d}
              fill="none"
              stroke={r.flooded ? "#7EB59B" : "rgba(210,218,228,0.22)"}
              strokeWidth={r.flooded ? 8 : 2}
              strokeOpacity={r.flooded ? 0.22 : 1}
              strokeLinecap="round"
            />
            <path
              d={r.d}
              fill="none"
              stroke={r.flooded ? "#7EB59B" : "rgba(210,218,228,0.34)"}
              strokeWidth={r.flooded ? 3 : 1.6}
              strokeDasharray={r.flooded ? undefined : "3 7"}
              strokeLinecap="round"
            />
          </g>
        ))}

        {/* Option 1A: Weathered Seams (subtle matte hairline where line resumed after >=3 missed days) */}
        {nodes
          .filter((n) => n.isSeam)
          .map((n) => (
            <g key={`seam-${n.st.day}`}>
              <title>Resumed the line</title>
              <line
                x1={n.x - 10}
                y1={n.y - 16}
                x2={n.x - 10}
                y2={n.y + 16}
                stroke="rgba(200,174,125,0.42)"
                strokeWidth="1"
              />
            </g>
          ))}

        {/* Drift Fog-of-War Veil over Unvisited Stations */}
        <g mask="url(#folio-fog-mask)" pointerEvents="none">
          <rect width={W} height={H} fill="#080B0F" fillOpacity="0.88" />
        </g>

        {/* Current Frontier Halo */}
        {currentNode && (
          <motion.circle
            cx={currentNode.x}
            cy={currentNode.y}
            r="30"
            fill="url(#folio-beacon)"
            pointerEvents="none"
            animate={
              prefersReduced
                ? { opacity: 0.78 }
                : { r: [22, 38, 22], opacity: [0.55, 1, 0.55] }
            }
            transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
          />
        )}

        {/* Station Nodes */}
        {nodes.map((n) => {
          const isSelected = selectedDay === n.st.day;
          if (!n.isRevealed) {
            return n.st.isLock ? (
              <circle
                key={n.st.day}
                cx={n.x}
                cy={n.y}
                r="3.2"
                fill="rgba(220,230,240,0.22)"
                pointerEvents="none"
              />
            ) : null;
          }

          return (
            <g
              key={n.st.day}
              className="cursor-pointer"
              onClick={() => onSelectDay(n.st.day)}
            >
              {isSelected && (
                <circle
                  cx={n.x}
                  cy={n.y}
                  r={n.isCurrent ? 14 : 11}
                  fill="none"
                  stroke="#ECEFE8"
                  strokeWidth="1.4"
                />
              )}
              {n.crown ? (
                /* 4-Point Surveyor's Seal Star-Flare */
                <polygon
                  points={`${n.x},${n.y - 7} ${n.x + 2.2},${n.y - 2.2} ${n.x + 7},${n.y} ${n.x + 2.2},${n.y + 2.2} ${n.x},${n.y + 7} ${n.x - 2.2},${n.y + 2.2} ${n.x - 7},${n.y} ${n.x - 2.2},${n.y - 2.2}`}
                  fill="#C8AE7D"
                />
              ) : (
                <circle
                  cx={n.x}
                  cy={n.y}
                  r={n.isCurrent ? 7.5 : n.st.isLock ? 6 : 4}
                  fill={n.isCurrent ? beaconColor : "#7EB59B"}
                  stroke="#0B0F12"
                  strokeWidth="1.5"
                />
              )}
              {(n.isCurrent || n.st.isLock || n.st.day === 1) && (
                <text
                  x={n.x}
                  y={n.y - (n.isCurrent ? 18 : 13)}
                  textAnchor="middle"
                  fill={n.isCurrent ? "#FFF4DE" : "rgba(236,239,232,0.75)"}
                  fontSize={n.isCurrent ? "11.5" : "9.5"}
                  fontFamily="var(--font-mono), monospace"
                  letterSpacing="0.1em"
                >
                  {n.isCurrent
                    ? `STN ${String(n.st.day).padStart(2, "0")}`
                    : n.st.isLock
                    ? `LOCK ${n.st.lockNumber}`
                    : "PIER 0"}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
