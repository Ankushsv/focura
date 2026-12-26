"use client";

import React, { useId } from "react";

const fmt = (s: number) => {
  const m = Math.floor(s / 60);
  const sec = Math.max(0, s) % 60;
  return `${m}:${String(sec).padStart(2, "0")}`;
};

const fmtDelta = (sec: number) => {
  const abs = Math.abs(Math.round(sec));
  const m = Math.floor(abs / 60);
  const s = abs % 60;
  const sign = sec > 0 ? "+" : sec < 0 ? "-" : "";
  return `${sign}${m}:${String(s).padStart(2, "0")}`;
};

interface ClockRingProps {
  progress: number;
  remaining: number;
  running: boolean;
  isBreakMode: boolean;
  phaseName?: string;
  phaseGlow?: string;
  size?: number;
  onTogglePlay?: () => void;
  /** Ghost Race optional telemetry */
  ghostActive?: boolean;
  ghostProgressPct?: number;
  ghostDeltaSec?: number;
  flowCombo?: number;
  /** Optional silent hollow notch at the ghost's first dip percentage (0-100) */
  dipNotchPct?: number | null;
}

export default function ClockRing({
  progress,
  remaining,
  running,
  isBreakMode,
  phaseName = "Steady Flow",
  phaseGlow = "#A794C8",
  size = 250,
  onTogglePlay,
  ghostActive = false,
  ghostProgressPct = 0,
  ghostDeltaSec = 0,
  flowCombo = 1,
  dipNotchPct = null,
}: ClockRingProps) {
  const gradId = useId();
  const strokeWidth = size >= 360 ? 10 : size >= 300 ? 8 : 7;
  const radius = size / 2 - strokeWidth * 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - Math.min(progress, 100) / 100);

  // Inner concentric Ghost Arc (2.5px slate line)
  const ghostRadius = radius - strokeWidth - 5;
  const ghostCircumference = 2 * Math.PI * ghostRadius;
  const ghostDashoffset = ghostCircumference * (1 - Math.min(ghostProgressPct, 100) / 100);

  const isLandingHorizon = !isBreakMode && remaining <= 300 && remaining > 0 && progress >= 50;
  const activeColor = isBreakMode
    ? "#98A869"
    : isLandingHorizon
    ? "#C8AE7D"
    : phaseGlow || "#A794C8";

  const showGhost = ghostActive && !isBreakMode;

  return (
    <div
      className="relative flex flex-col items-center justify-center select-none"
      style={{ width: size, height: size }}
    >
      {/* Calm subtle radial tint */}
      <div
        className="absolute inset-4 rounded-full opacity-[0.06] pointer-events-none transition-colors duration-500"
        style={{
          background: `radial-gradient(circle, ${activeColor} 0%, transparent 70%)`,
        }}
      />

      {/* SVG Progress Ring + Inner Ghost Arc */}
      <svg
        width={size}
        height={size}
        className="absolute inset-0 -rotate-90 pointer-events-none"
        style={{ isolation: "isolate" }}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <stop
              offset="0%"
              stopColor={activeColor}
              style={{ transition: "stop-color 350ms ease-out" }}
            />
            <stop
              offset="100%"
              stopColor={isBreakMode ? "#98A869" : "#D6C7EB"}
              style={{ transition: "stop-color 350ms ease-out" }}
            />
          </linearGradient>
        </defs>

        {/* Inactive track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#282F24"
          strokeWidth={strokeWidth}
        />

        {/* Unlabeled 3-sector spatial hairline dividers (quiet pacing, zero esports labels) */}
        {[120, 240].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          const x1 = size / 2 + (radius - strokeWidth / 2 - 1) * Math.cos(rad);
          const y1 = size / 2 + (radius - strokeWidth / 2 - 1) * Math.sin(rad);
          const x2 = size / 2 + (radius + strokeWidth / 2 + 1) * Math.cos(rad);
          const y2 = size / 2 + (radius + strokeWidth / 2 + 1) * Math.sin(rad);
          return (
            <line
              key={deg}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#161A14"
              strokeWidth={2}
              strokeOpacity={0.65}
            />
          );
        })}

        {/* Active progress indicator: transition stroke-dashoffset ONLY while running */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className={
            running
              ? "transition-[stroke-dashoffset] duration-1000 ease-linear motion-reduce:transition-none"
              : ""
          }
        />

        {/* Inner Ghost Race Pace Arc */}
        {showGhost && (
          <>
            <circle
              cx={size / 2}
              cy={size / 2}
              r={ghostRadius}
              fill="none"
              stroke="rgba(92, 114, 142, 0.16)"
              strokeWidth={2.5}
            />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={ghostRadius}
              fill="none"
              stroke="#5C728E"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeDasharray={ghostCircumference}
              strokeDashoffset={ghostDashoffset}
              className={
                running
                  ? "transition-[stroke-dashoffset] duration-1000 ease-linear motion-reduce:transition-none"
                  : ""
              }
            />
          </>
        )}

        {/* Silent Dip-Split Notch (hollow Dusty Lavender dot that fills solid once cleared) */}
        {!isBreakMode && typeof dipNotchPct === "number" && dipNotchPct > 0 && dipNotchPct < 100 && (() => {
          const notchRad = ((dipNotchPct / 100) * 360 * Math.PI) / 180;
          const nx = size / 2 + radius * Math.cos(notchRad);
          const ny = size / 2 + radius * Math.sin(notchRad);
          const cleared = progress >= dipNotchPct;
          return (
            <circle
              cx={nx}
              cy={ny}
              r={3.75}
              fill={cleared ? "#A794C8" : "#161A14"}
              stroke="#A794C8"
              strokeWidth={1.75}
              style={{ transition: "fill 300ms ease-out" }}
            />
          );
        })()}
      </svg>

      {/* Center Display */}
      <div
        onClick={onTogglePlay}
        className="relative z-10 flex flex-col items-center justify-center text-center cursor-pointer group"
        title="Click to toggle timer (Space)"
      >
        <span
          className={`font-mono font-medium tracking-[0.12em] uppercase mb-1.5 transition-colors ${
            size >= 360 ? "text-[11px]" : "text-[10px]"
          }`}
          style={{ color: activeColor }}
        >
          {isLandingHorizon
            ? "Landing Horizon (5m)"
            : isBreakMode
            ? "Rest Interval"
            : "Deep Focus"}
        </span>

        <span
          className={`font-mono font-semibold text-[#ECEFE8] tracking-tight tabular-nums leading-none ${
            size >= 360 ? "text-7xl lg:text-8xl" : size >= 300 ? "text-6xl" : "text-5xl"
          }`}
        >
          {fmt(remaining)}
        </span>

        <div className="mt-2.5 flex items-center gap-2">
          <span
            className={`font-sans font-medium text-[#B4BDB0] ${
              size >= 360 ? "text-xs" : "text-[11px]"
            }`}
          >
            {Math.round(progress)}% · {phaseName}
          </span>
        </div>

        {/* Quiet Ghost Race Split & Flow Combo Pill */}
        {showGhost && (
          <div className="mt-2 flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#1F241C] border border-[#2F372B] text-[11px] font-mono tabular-nums">
            <span
              className={
                ghostDeltaSec > 0
                  ? "text-[#98A869]"
                  : ghostDeltaSec < 0
                  ? "text-[#C8AE7D]"
                  : "text-[#D6C7EB]"
              }
            >
              {fmtDelta(ghostDeltaSec)} vs Ghost
            </span>
            <span className="text-[#3E4839]">·</span>
            <span className="text-[#D6C7EB]">{flowCombo}x Flow</span>
          </div>
        )}

        <span className="text-[11px] font-mono text-[#848F7F] mt-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
          {running ? "Click to Pause" : "Click to Resume"}
        </span>
      </div>
    </div>
  );
}
