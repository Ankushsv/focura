"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  JOURNEY_LIST,
  JOURNEY_THEMES,
  buildPartialPolylinePath,
  buildPolylinePath,
  computeCampBreakMinutes,
  computeJourneyTelemetry,
  formatJourneyClock,
  samplePolyline,
  type JourneyTheme,
  type JourneyThemeId,
  type VisualThemeId,
} from "@/lib/timer/journeys";
import { sound } from "@/lib/timer/sound";
import HighlandValleyScene from "@/components/timer/scenes/HighlandValleyScene";
import PaintedDioramaScene from "@/components/timer/scenes/PaintedDioramaScene";
import DeepSeaScene from "@/components/timer/scenes/DeepSeaScene";
import OrbitalScene from "@/components/timer/scenes/OrbitalScene";
import DesertScene from "@/components/timer/scenes/DesertScene";
import NightExpressScene from "@/components/timer/scenes/NightExpressScene";
import {
  IconPlayerPause,
  IconPlayerPlay,
  IconPlayerStop,
  IconVolume,
  IconVolumeOff,
  IconCompass,
  IconCircle,
} from "@tabler/icons-react";

export interface JourneyCanvasProps {
  themeId: JourneyThemeId;
  onChangeTheme: (theme: VisualThemeId) => void;
  progressPct: number;
  remainingSeconds: number;
  plannedMinutes?: number;
  running: boolean;
  isBreakMode: boolean;
  isMultiCycle: boolean;
  completedCycles: number;
  isChallengeMode: boolean;
  muted: boolean;
  /** Optional 100-Day Expedition props */
  expeditionLevel?: number;
  expeditionTitle?: string;
  expeditionTwist?: "steady" | "blind_horizon" | "zero_pause_bonus" | "milestone_aura";
  atmosphereTint?: string;
  beaconColorOverride?: string;
  onTogglePlay: () => void;
  onStop: () => void;
  onToggleMute: () => void;
}

/** Deterministic PRNG so stars never shift or cause hydration mismatch. */
function makeStars(count: number, seed = 42) {
  let s = seed;
  const next = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    cx: next() * 1440,
    cy: next() * 520,
    r: 0.6 + next() * 1.45,
    opacity: 0.22 + next() * 0.62,
  }));
}

const STARS = makeStars(115, 2027);

function CelestialElement({ theme }: { theme: JourneyTheme }) {
  const { x, y } = theme.celestialPos;

  if (theme.celestial === "moon") {
    return (
      <g>
        <circle cx={x} cy={y} r="95" fill={`url(#celestial-halo-${theme.id})`} />
        <path
          d={`M ${x + 6} ${y - 26} A 26 26 0 1 0 ${x + 6} ${y + 26} A 20 20 0 1 1 ${x + 6} ${y - 26} Z`}
          fill="#F4EEDB"
        />
      </g>
    );
  }

  if (theme.celestial === "planet") {
    return (
      <g>
        <circle cx={x} cy={y} r="88" fill={`url(#celestial-halo-${theme.id})`} />
        <ellipse
          cx={x}
          cy={y}
          rx="42"
          ry="10"
          fill="none"
          stroke="rgba(214,199,235,0.45)"
          strokeWidth="2.5"
          transform={`rotate(-18 ${x} ${y})`}
        />
        <circle cx={x} cy={y} r="22" fill="#2A334A" stroke="rgba(214,199,235,0.4)" strokeWidth="1.2" />
      </g>
    );
  }

  if (theme.celestial === "dusk-sun") {
    return (
      <g>
        <circle cx={x} cy={y} r="130" fill={`url(#celestial-halo-${theme.id})`} />
        <circle cx={x} cy={y} r="32" fill="#E8C690" fillOpacity="0.82" />
      </g>
    );
  }

  if (theme.celestial === "lighthouse") {
    return (
      <g>
        <circle cx={x} cy={y} r="95" fill={`url(#celestial-halo-${theme.id})`} />
        <polygon
          points={`${x},${y} ${x - 240},${y - 48} ${x - 240},${y + 18}`}
          fill="rgba(165,208,188,0.12)"
        />
        <rect x={x - 6} y={y + 4} width="12" height="58" fill="#1C2621" />
        <circle cx={x} cy={y} r="7" fill="#E8F0E5" />
      </g>
    );
  }

  // Deep sea surface buoy glow
  return (
    <g>
      <ellipse cx={x} cy={y} rx="120" ry="26" fill="rgba(120,194,189,0.10)" />
      <rect x={x - 4} y={y - 16} width="8" height="22" rx="3" fill="#9ED1CC" fillOpacity="0.7" />
      <circle cx={x} cy={y - 18} r="4.5" fill="#E3F5F2" />
    </g>
  );
}

export default function JourneyCanvas({
  themeId,
  onChangeTheme,
  progressPct,
  remainingSeconds,
  plannedMinutes = 25,
  running,
  isBreakMode,
  isMultiCycle,
  completedCycles,
  isChallengeMode,
  muted,
  expeditionLevel,
  expeditionTitle,
  expeditionTwist,
  atmosphereTint,
  beaconColorOverride,
  onTogglePlay,
  onStop,
  onToggleMute,
}: JourneyCanvasProps) {
  const prefersReduced = useReducedMotion();
  const theme = JOURNEY_THEMES[themeId];
  const [controlsVisible, setControlsVisible] = useState(true);
  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const [mounted, setMounted] = useState(false);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Optional non-Pomodoro camp rest state (only prompts on single blocks >= 45m)
  const suggestedBreakMins = useMemo(
    () => (isMultiCycle ? 0 : computeCampBreakMinutes(plannedMinutes)),
    [isMultiCycle, plannedMinutes]
  );
  const triggeredCampsRef = useRef<Set<string>>(new Set());
  const [campPrompt, setCampPrompt] = useState<{ idx: number; label: string } | null>(null);
  const [campRest, setCampRest] = useState<{ idx: number; label: string; secondsLeft: number } | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const revealControls = () => {
    setControlsVisible(true);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    if (running && !showThemeMenu) {
      hideTimerRef.current = setTimeout(() => {
        setControlsVisible(false);
      }, 3200);
    }
  };

  useEffect(() => {
    if (!running || showThemeMenu) {
      setControlsVisible(true);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      return;
    }
    hideTimerRef.current = setTimeout(() => setControlsVisible(false), 3200);
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, [running, showThemeMenu]);

  const telemetry = useMemo(
    () =>
      computeJourneyTelemetry(theme, {
        progressPct,
        isMultiCycle,
        completedCycles,
        isBreakMode: isBreakMode || Boolean(campRest),
      }),
    [theme, progressPct, isMultiCycle, completedCycles, isBreakMode, campRest]
  );

  // Detect crossing Camp 1 or Camp 2 on non-Pomodoro single blocks >= 45m
  useEffect(() => {
    if (isMultiCycle || isBreakMode || campRest || !running || suggestedBreakMins <= 0) return;
    for (let i = 0; i < 2; i++) {
      const ms = theme.milestones[i];
      if (!ms || triggeredCampsRef.current.has(ms.id)) continue;
      if (telemetry.progressT >= ms.t && telemetry.progressT < 0.99) {
        triggeredCampsRef.current.add(ms.id);
        setCampPrompt({ idx: i, label: ms.label });
        if (!muted) sound.chime();
        break;
      }
    }
  }, [isMultiCycle, isBreakMode, campRest, running, suggestedBreakMins, theme.milestones, telemetry.progressT, muted]);

  // Auto-dismiss non-blocking camp arrival prompt after 20s (protects hyperfocus)
  useEffect(() => {
    if (!campPrompt) return;
    const t = setTimeout(() => setCampPrompt(null), 20_000);
    return () => clearTimeout(t);
  }, [campPrompt]);

  // Self-contained camp rest countdown
  useEffect(() => {
    if (!campRest) return;
    const interval = setInterval(() => {
      setCampRest((prev) => {
        if (!prev) return null;
        if (prev.secondsLeft <= 1) {
          if (!muted) sound.chime();
          if (!running) onTogglePlay();
          return null;
        }
        return { ...prev, secondsLeft: prev.secondsLeft - 1 };
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [campRest, muted, running, onTogglePlay]);

  const effectiveIsBreak = isBreakMode || Boolean(campRest);
  const displayedSeconds = campRest ? campRest.secondsLeft : remainingSeconds;

  const handleAcceptCampRest = () => {
    if (!campPrompt) return;
    setCampRest({
      idx: campPrompt.idx,
      label: campPrompt.label,
      secondsLeft: suggestedBreakMins * 60,
    });
    setCampPrompt(null);
    if (running) onTogglePlay();
  };

  const handleResumeFromCampRest = () => {
    setCampRest(null);
    if (!running) onTogglePlay();
  };

  const fullTrailPath = useMemo(
    () => buildPolylinePath(theme.trailPoints),
    [theme.trailPoints]
  );
  const activeTrailPath = useMemo(
    () => buildPartialPolylinePath(theme.trailPoints, telemetry.progressT),
    [theme.trailPoints, telemetry.progressT]
  );
  const beacon = useMemo(
    () => samplePolyline(theme.trailPoints, telemetry.progressT),
    [theme.trailPoints, telemetry.progressT]
  );

  const activeStroke =
    !running && isChallengeMode && !isBreakMode
      ? theme.challengeColor
      : beaconColorOverride || theme.accentColor;

  const isBlindHorizonActive =
    expeditionTwist === "blind_horizon" &&
    running &&
    !effectiveIsBreak &&
    telemetry.progressT >= 0.4 &&
    telemetry.progressT <= 0.6;

  const statusLabel = effectiveIsBreak
    ? "REST AT CAMP"
    : !running
    ? "PAUSED"
    : "FOCUS";

  const statusColor = effectiveIsBreak
    ? "#98A869"
    : !running && isChallengeMode
    ? theme.challengeColor
    : theme.accentColor;

  if (!mounted || typeof document === "undefined") return null;

  return createPortal(
    <motion.div
      initial={prefersReduced ? { opacity: 1 } : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={prefersReduced ? { opacity: 0 } : { opacity: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      onMouseMove={revealControls}
      onClick={revealControls}
      className="fixed inset-0 z-[45] overflow-hidden select-none"
      style={{ backgroundColor: theme.skyTop }}
    >
      {/* Full-Bleed Painterly Diorama Scenes (Nano Banana backdrops + lightweight SVG overlays) */}
      {themeId === "highland-valley" ? (
        <HighlandValleyScene
          theme={theme}
          telemetry={telemetry}
          running={running}
          isBreakMode={effectiveIsBreak}
          activeStroke={activeStroke}
          prefersReduced={Boolean(prefersReduced)}
        />
      ) : theme.backgroundImage ? (
        <PaintedDioramaScene
          theme={theme}
          telemetry={telemetry}
          running={running}
          isBreakMode={effectiveIsBreak}
          activeStroke={activeStroke}
          atmosphereTint={atmosphereTint}
          prefersReduced={Boolean(prefersReduced)}
        />
      ) : themeId === "deep-sea" ? (
        <DeepSeaScene
          theme={theme}
          telemetry={telemetry}
          running={running}
          isBreakMode={isBreakMode}
          activeStroke={activeStroke}
          prefersReduced={Boolean(prefersReduced)}
        />
      ) : themeId === "orbital" ? (
        <OrbitalScene
          theme={theme}
          telemetry={telemetry}
          running={running}
          isBreakMode={isBreakMode}
          activeStroke={activeStroke}
          prefersReduced={Boolean(prefersReduced)}
        />
      ) : themeId === "desert" ? (
        <DesertScene
          theme={theme}
          telemetry={telemetry}
          running={running}
          isBreakMode={isBreakMode}
          activeStroke={activeStroke}
          prefersReduced={Boolean(prefersReduced)}
        />
      ) : themeId === "night-train" ? (
        <NightExpressScene
          theme={theme}
          telemetry={telemetry}
          running={running}
          isBreakMode={isBreakMode}
          activeStroke={activeStroke}
          prefersReduced={Boolean(prefersReduced)}
        />
      ) : (
        <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full block"
        role="img"
        aria-label={`${theme.name} focus journey`}
      >
        <defs>
          <linearGradient id={`sky-${theme.id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={theme.skyTop} />
            <stop offset="52%" stopColor={theme.skyMid} />
            <stop offset="100%" stopColor={theme.skyBottom} />
          </linearGradient>

          <radialGradient id={`celestial-halo-${theme.id}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={theme.accentColor} stopOpacity="0.24" />
            <stop offset="55%" stopColor={theme.accentColor} stopOpacity="0.06" />
            <stop offset="100%" stopColor={theme.accentColor} stopOpacity="0" />
          </radialGradient>

          <radialGradient id={`beacon-glow-${theme.id}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={activeStroke} stopOpacity="0.95" />
            <stop offset="35%" stopColor={activeStroke} stopOpacity="0.35" />
            <stop offset="100%" stopColor={activeStroke} stopOpacity="0" />
          </radialGradient>

          <linearGradient id={`haze-${theme.id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#94A9C4" stopOpacity="0" />
            <stop offset="50%" stopColor="#94A9C4" stopOpacity="0.11" />
            <stop offset="100%" stopColor="#94A9C4" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Sky */}
        <rect width="1440" height="900" fill={`url(#sky-${theme.id})`} />

        {/* Stars */}
        {theme.stars &&
          STARS.map((s) => (
            <circle
              key={s.id}
              cx={s.cx}
              cy={s.cy}
              r={s.r}
              fill="#DCE5F2"
              opacity={s.opacity}
            />
          ))}

        {/* Celestial Body / Lighthouse / Buoy */}
        <CelestialElement theme={theme} />

        {/* Distant Back Ridge */}
        <path d={theme.backRidgePath} fill={theme.silhouetteBack} />

        {/* Mid Ridge / Landscape */}
        <path d={theme.midRidgePath} fill={theme.silhouetteMid} />

        {/* Subtle Topographic Contour Lines */}
        {[34, 72, 118, 172, 232].map((offset) => (
          <path
            key={offset}
            d={theme.midRidgePath}
            fill="none"
            stroke={theme.contourColor}
            strokeWidth="1.2"
            transform={`translate(0, ${offset})`}
          />
        ))}

        {/* Optional Snowcap / Atmospheric Rim Highlight */}
        {theme.highlightPath && (
          <path d={theme.highlightPath} fill={theme.highlightColor} />
        )}

        {/* Subtle Horizon Haze Band */}
        {theme.hazeY !== undefined && (
          <rect
            x="0"
            y={theme.hazeY - 40}
            width="680"
            height="80"
            fill={`url(#haze-${theme.id})`}
          />
        )}

        {/* Subtle Environmental Annotations */}
        {theme.annotations.map((ann) => (
          <text
            key={ann.text}
            x={ann.x}
            y={ann.y}
            fill="rgba(186, 200, 218, 0.36)"
            fontSize="14"
            fontStyle="italic"
            fontFamily="var(--font-inter), sans-serif"
            letterSpacing="0.06em"
          >
            {ann.text}
          </text>
        ))}

        {/* Full Unwalked Dotted Trail */}
        <path
          d={fullTrailPath}
          fill="none"
          stroke="rgba(220, 229, 242, 0.42)"
          strokeWidth="2.4"
          strokeDasharray="3 9"
          strokeLinecap="round"
        />

        {/* Active Completed Glow Trail */}
        {activeTrailPath && (
          <>
            <path
              d={activeTrailPath}
              fill="none"
              stroke={activeStroke}
              strokeWidth="10"
              strokeOpacity="0.22"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={activeTrailPath}
              fill="none"
              stroke={activeStroke}
              strokeWidth="3.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        )}

        {/* Milestone Markers (Camp 1, Camp 2, Summit) */}
        {theme.milestones.map((ms, idx) => {
          const pt = samplePolyline(theme.trailPoints, ms.t);
          const reached = telemetry.progressT >= ms.t - 0.005;
          const restingHere = isBreakMode && telemetry.activeCampIndex === idx;
          const stemHeight = ms.kind === "summit" ? 72 : 58;
          return (
            <g key={ms.id}>
              <line
                x1={pt.x}
                y1={pt.y - 6}
                x2={pt.x}
                y2={pt.y - stemHeight}
                stroke={reached ? theme.accentColor : "rgba(210, 220, 234, 0.38)"}
                strokeWidth="1.2"
              />
              {ms.kind === "summit" ? (
                <polygon
                  points={`${pt.x},${pt.y - 42} ${pt.x + 22},${pt.y - 34} ${pt.x},${pt.y - 26}`}
                  fill={theme.accentColor}
                />
              ) : (
                <polygon
                  points={`${pt.x},${pt.y - 12} ${pt.x - 9},${pt.y + 4} ${pt.x + 9},${pt.y + 4}`}
                  fill={reached ? theme.accentColor : theme.campColor}
                  fillOpacity={reached ? 0.95 : 0.72}
                />
              )}
              {restingHere && (
                <circle
                  cx={pt.x}
                  cy={pt.y - 2}
                  r={prefersReduced ? 22 : 28}
                  fill={`url(#beacon-glow-${theme.id})`}
                />
              )}
              <text
                x={pt.x}
                y={pt.y - stemHeight - 10}
                textAnchor="middle"
                fill={reached ? "#ECEFE8" : "rgba(220, 229, 242, 0.78)"}
                fontSize="13.5"
                fontFamily="var(--font-mono), monospace"
                letterSpacing="0.14em"
              >
                {ms.label} · {ms.value.toLocaleString()} {theme.unit}
              </text>
            </g>
          );
        })}

        {/* Active Traveler Beacon */}
        <g>
          <motion.circle
            cx={beacon.x}
            cy={beacon.y}
            r={isBreakMode ? 36 : 30}
            fill={`url(#beacon-glow-${theme.id})`}
            animate={
              running && !prefersReduced
                ? { opacity: [0.65, 1, 0.65] }
                : { opacity: running ? 0.9 : 0.45 }
            }
            transition={
              running && !prefersReduced
                ? { duration: isBreakMode ? 2.4 : 3.2, repeat: Infinity, ease: "easeInOut" }
                : { duration: 0.3 }
            }
          />
          <circle
            cx={beacon.x}
            cy={beacon.y}
            r={running ? 6.5 : 5.5}
            fill={activeStroke}
            opacity={running ? 1 : 0.72}
          />
          <circle
            cx={beacon.x}
            cy={beacon.y}
            r="2.6"
            fill="#FFF7E4"
            opacity={running ? 0.95 : 0.55}
          />
        </g>

        {/* Subtle Right-Edge Vertical Scale */}
        <g>
          <line
            x1="1406"
            y1="250"
            x2="1406"
            y2="780"
            stroke="rgba(210, 220, 234, 0.22)"
            strokeWidth="1"
          />
          {theme.scaleTicks.map((val, i) => {
            const yPos = 265 + (i / (theme.scaleTicks.length - 1)) * 500;
            return (
              <g key={val}>
                <line
                  x1="1394"
                  y1={yPos}
                  x2="1406"
                  y2={yPos}
                  stroke="rgba(210, 220, 234, 0.28)"
                  strokeWidth="1"
                />
                <text
                  x="1384"
                  y={yPos + 4}
                  textAnchor="end"
                  fill="rgba(210, 220, 234, 0.48)"
                  fontSize="12"
                  fontFamily="var(--font-mono), monospace"
                  letterSpacing="0.06em"
                >
                  {val.toLocaleString()} {theme.unit}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
      )}

      {/* Adaptive Open-Space Countdown Telemetry (natural empty space per world) */}
      <div
        className={`pointer-events-none fixed z-10 flex flex-col ${
          themeId === "deep-sea"
            ? "right-8 sm:right-16 top-20 sm:top-28 text-right items-end"
            : themeId === "desert" || themeId === "night-train"
            ? "left-1/2 -translate-x-1/2 top-14 sm:top-20 text-center items-center"
            : "left-8 sm:left-14 top-16 sm:top-24 text-left items-start"
        }`}
      >
        <span
          className="font-mono text-xs sm:text-sm font-semibold uppercase tracking-[0.28em]"
          style={{ color: statusColor }}
        >
          {expeditionLevel ? `LVL ${expeditionLevel} · ${statusLabel}` : statusLabel}
        </span>

        <div className="font-sans font-extralight text-[#ECEFE8] text-6xl sm:text-8xl tracking-[-0.03em] leading-none mt-2 tabular-nums">
          {isBlindHorizonActive ? "··:··" : formatJourneyClock(displayedSeconds)}
        </div>
        {expeditionTitle && (
          <div className="font-mono text-[10px] tracking-[0.2em] uppercase text-[#D2D8CD]/65 mt-1">
            {expeditionTitle}
            {isBlindHorizonActive ? " · BLIND HORIZON" : ""}
          </div>
        )}

        {/* Segmented Horizontal Leg Progress Bar (Highland Valley & all 100-Day Challenge climbs) */}
        {(themeId === "highland-valley" || Boolean(expeditionLevel)) && (
          <div className="flex items-center gap-1.5 mt-4 w-64 sm:w-72" aria-label="Journey progress">
            {theme.milestones.map((ms, idx) => {
              const prevT = idx === 0 ? 0 : theme.milestones[idx - 1].t;
              const segSpan = Math.max(0.01, ms.t - prevT);
              const fillPct = Math.max(
                0,
                Math.min(100, ((telemetry.progressT - prevT) / segSpan) * 100)
              );
              return (
                <div key={ms.id} className="flex items-center gap-1.5 flex-1">
                  <div className="h-[3.5px] flex-1 bg-white/25 overflow-hidden rounded-full">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${fillPct}%`,
                        backgroundColor: activeStroke,
                      }}
                    />
                  </div>
                  {idx < theme.milestones.length - 1 && (
                    <div className="w-2.5 h-[3.5px] rounded-full bg-white/35 shrink-0" />
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="font-mono text-lg sm:text-2xl text-[#D2D8CD]/90 tracking-[0.12em] mt-3.5 tabular-nums">
          {theme.metricPrefix ? `${theme.metricPrefix}  ` : ""}
          {telemetry.metricLabel}
        </div>

        <div className="font-mono text-[11px] sm:text-xs text-[#95A190] tracking-[0.2em] uppercase mt-1.5">
          {themeId === "highland-valley"
            ? `NEXT  ${telemetry.nextMilestoneLabel}`
            : `LEG ${telemetry.legIndex} OF ${telemetry.totalLegs} · NEXT: ${telemetry.nextMilestoneLabel}`}
        </div>
      </div>

      {/* Distinct 100-Day Challenge Crest (only shown on Expedition climbs, not regular timer journeys) */}
      {expeditionLevel && (
        <div className="pointer-events-none fixed top-6 right-6 z-20 flex flex-col items-end gap-2">
          <div className="flex items-center gap-2 rounded-full border border-[#F2C679]/35 bg-[#0B1015]/78 backdrop-blur-md px-4 py-1.5 font-mono text-[11px] text-[#ECEFE8] shadow-xl">
            <span className="w-2 h-2 rounded-full bg-[#F2C679]" />
            <span className="tracking-[0.14em] uppercase">
              Challenge · Day {expeditionLevel} / 100
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {expeditionTwist && expeditionTwist !== "steady" && (
              <span className="rounded-full border border-[#D6C7EB]/35 bg-[#0B1015]/72 backdrop-blur-md px-3 py-1 font-mono text-[10px] tracking-[0.12em] uppercase text-[#D6C7EB]">
                {expeditionTwist.replace(/_/g, " ")}
              </span>
            )}
            {isChallengeMode && (
              <span className="rounded-full border border-[#F2C679]/40 bg-[#F2C679]/15 backdrop-blur-md px-3 py-1 font-mono text-[10px] tracking-[0.12em] uppercase text-[#F2C679]">
                Crown Run
              </span>
            )}
          </div>
        </div>
      )}

      {/* Non-Blocking Camp Arrival Prompt (for single blocks >= 45m) */}
      <AnimatePresence>
        {campPrompt && !campRest && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            onClick={(e) => e.stopPropagation()}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-30 flex items-center gap-3 rounded-full border border-white/15 bg-[#0E1318]/88 backdrop-blur-md px-5 py-2.5 shadow-2xl"
          >
            <span className="font-mono text-xs tracking-[0.14em] text-[#ECEFE8]">
              {campPrompt.label} REACHED
            </span>
            <button
              type="button"
              onClick={handleAcceptCampRest}
              className="rounded-full px-3.5 py-1 text-xs font-semibold text-[#0E1318] transition"
              style={{ backgroundColor: "#98A869" }}
            >
              Rest {suggestedBreakMins}m
            </button>
            <button
              type="button"
              onClick={() => setCampPrompt(null)}
              className="text-xs text-[#95A190] hover:text-[#ECEFE8] transition px-1"
            >
              Keep going
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Active Camp Rest Bar (when resting at a camp on a non-Pomodoro block) */}
      <AnimatePresence>
        {campRest && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.22 }}
            onClick={(e) => e.stopPropagation()}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-30 flex items-center gap-3 rounded-full border border-[#98A869]/40 bg-[#0E1318]/88 backdrop-blur-md px-5 py-2.5 shadow-2xl"
          >
            <span className="font-mono text-xs tracking-[0.14em] text-[#98A869]">
              {campRest.label} · {formatJourneyClock(campRest.secondsLeft)}
            </span>
            <button
              type="button"
              onClick={handleResumeFromCampRest}
              className="rounded-full px-3.5 py-1 text-xs font-semibold bg-[#ECEFE8] text-[#0E1318] hover:opacity-90 transition"
            >
              Resume early
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hover-Revealed Minimal Controls */}
      <AnimatePresence>
        {controlsVisible && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            onClick={(e) => e.stopPropagation()}
            className="fixed bottom-7 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 rounded-full border border-white/15 bg-[#0E1318]/75 backdrop-blur-md px-3.5 py-2 shadow-2xl"
          >
            <button
              type="button"
              onClick={onStop}
              title={isBreakMode ? "Skip break" : "End session"}
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#B4BDB0] hover:text-[#D4846A] hover:bg-white/10 transition"
            >
              <IconPlayerStop size={16} />
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              title={running ? "Pause" : "Resume"}
              className="w-10 h-10 rounded-full flex items-center justify-center text-[#0B111A] transition"
              style={{ backgroundColor: statusColor }}
            >
              {running ? (
                <IconPlayerPause size={18} className="fill-current" />
              ) : (
                <IconPlayerPlay size={18} className="fill-current ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              title={muted ? "Unmute" : "Mute"}
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#B4BDB0] hover:text-[#ECEFE8] hover:bg-white/10 transition"
            >
              {muted ? <IconVolumeOff size={16} /> : <IconVolume size={16} />}
            </button>

            <div className="w-px h-5 bg-white/15 mx-1" />

            <div className="relative">
              <button
                type="button"
                onClick={() => setShowThemeMenu((v) => !v)}
                className="h-9 px-3 rounded-full flex items-center gap-1.5 text-xs font-mono text-[#D2D8CD] hover:text-[#ECEFE8] hover:bg-white/10 transition"
              >
                <IconCompass size={14} />
                <span className="hidden sm:inline">{theme.name}</span>
              </button>

              <AnimatePresence>
                {showThemeMenu && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: 0.14 }}
                    className="absolute bottom-full right-0 mb-2 w-48 rounded-xl border border-white/15 bg-[#12171D]/95 backdrop-blur-lg p-1.5 shadow-2xl space-y-0.5"
                  >
                    {JOURNEY_LIST.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          onChangeTheme(opt.id);
                          setShowThemeMenu(false);
                        }}
                        className={`w-full text-left px-3 py-1.5 rounded-lg text-xs flex items-center justify-between transition ${
                          opt.id === themeId
                            ? "bg-white/12 text-[#ECEFE8] font-medium"
                            : "text-[#B4BDB0] hover:bg-white/5 hover:text-[#ECEFE8]"
                        }`}
                      >
                        <span>{opt.name}</span>
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: opt.accentColor }}
                        />
                      </button>
                    ))}
                    <div className="border-t border-white/10 my-1" />
                    <button
                      type="button"
                      onClick={() => {
                        onChangeTheme("ring");
                        setShowThemeMenu(false);
                      }}
                      className="w-full text-left px-3 py-1.5 rounded-lg text-xs text-[#B4BDB0] hover:bg-white/5 hover:text-[#ECEFE8] flex items-center gap-2 transition"
                    >
                      <IconCircle size={13} />
                      <span>Return to Ring View</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>,
    document.body
  );
}
