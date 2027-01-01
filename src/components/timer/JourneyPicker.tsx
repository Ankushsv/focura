"use client";

import React from "react";
import {
  JOURNEY_LIST,
  buildPolylinePath,
  type JourneyTheme,
  type VisualThemeId,
} from "@/lib/timer/journeys";

function MiniJourneyPreview({ theme }: { theme: JourneyTheme }) {
  if (theme.backgroundImage) {
    return (
      <div className="w-full h-11 rounded-[6px] overflow-hidden relative bg-[#131D2E]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={theme.backgroundImage}
          alt={theme.name}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }
  const path = buildPolylinePath(theme.trailPoints);
  return (
    <svg
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      className="w-full h-11 rounded-[6px] overflow-hidden block"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`mini-sky-${theme.id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={theme.skyTop} />
          <stop offset="100%" stopColor={theme.skyBottom} />
        </linearGradient>
      </defs>
      <rect width="1440" height="900" fill={`url(#mini-sky-${theme.id})`} />
      <path d={theme.backRidgePath} fill={theme.silhouetteBack} />
      <path d={theme.midRidgePath} fill={theme.silhouetteMid} />
      <path
        d={path}
        fill="none"
        stroke={theme.accentColor}
        strokeWidth="22"
        strokeLinecap="round"
        strokeOpacity="0.85"
      />
      <circle
        cx={theme.trailPoints[theme.trailPoints.length - 1].x}
        cy={theme.trailPoints[theme.trailPoints.length - 1].y}
        r="34"
        fill={theme.accentColor}
      />
    </svg>
  );
}

function MiniRingPreview() {
  return (
    <div className="w-full h-11 rounded-[6px] bg-[#161A14] flex items-center justify-center border border-[#2F372B]/60">
      <svg viewBox="0 0 40 40" className="w-7 h-7" aria-hidden="true">
        <circle
          cx="20"
          cy="20"
          r="14"
          fill="none"
          stroke="#2F372B"
          strokeWidth="3"
        />
        <circle
          cx="20"
          cy="20"
          r="14"
          fill="none"
          stroke="#A794C8"
          strokeWidth="3"
          strokeDasharray="62 28"
          strokeLinecap="round"
          transform="rotate(-90 20 20)"
        />
      </svg>
    </div>
  );
}

export interface JourneyPickerProps {
  value: VisualThemeId;
  onChange: (theme: VisualThemeId) => void;
}

export default function JourneyPicker({ value, onChange }: JourneyPickerProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
      {/* Default Classic Ring */}
      <button
        type="button"
        onClick={() => onChange("ring")}
        className={`rounded-[10px] border p-2 text-left transition-colors ${
          value === "ring"
            ? "bg-[#2D3628] border-[#A794C8] text-[#ECEFE8]"
            : "bg-[#1F241C] border-[#2F372B] text-[#B4BDB0] hover:bg-[#282F24]"
        }`}
      >
        <MiniRingPreview />
        <p className="text-[11px] font-semibold text-[#ECEFE8] mt-1.5 truncate">
          Classic Ring
        </p>
        <p className="text-[10px] text-[#848F7F] truncate">Default focus view</p>
      </button>

      {/* 5 Procedural Journeys */}
      {JOURNEY_LIST.map((theme) => {
        const active = value === theme.id;
        return (
          <button
            key={theme.id}
            type="button"
            onClick={() => onChange(theme.id)}
            className={`rounded-[10px] border p-2 text-left transition-colors ${
              active
                ? "bg-[#2D3628] border-[#A794C8] text-[#ECEFE8]"
                : "bg-[#1F241C] border-[#2F372B] text-[#B4BDB0] hover:bg-[#282F24]"
            }`}
          >
            <MiniJourneyPreview theme={theme} />
            <p className="text-[11px] font-semibold text-[#ECEFE8] mt-1.5 truncate">
              {theme.name}
            </p>
            <p className="text-[10px] text-[#848F7F] truncate">{theme.subtitle}</p>
          </button>
        );
      })}
    </div>
  );
}
