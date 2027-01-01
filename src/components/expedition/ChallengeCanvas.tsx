"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { MeridianStation } from "@/lib/expedition/meridianStory";
import { formatJourneyClock } from "@/lib/timer/journeys";
import {
  IconPlayerPause,
  IconPlayerPlay,
  IconPlayerStop,
  IconVolume,
  IconVolumeOff,
} from "@tabler/icons-react";

export interface ChallengeCanvasProps {
  station: MeridianStation;
  progressPct: number;
  remainingSeconds: number;
  running: boolean;
  muted: boolean;
  isCrownRun: boolean;
  beaconColor?: string;
  onTogglePlay: () => void;
  onRetreat: () => void;
  onToggleMute: () => void;
}

const PARTICLES = Array.from({ length: 12 }, (_, i) => ({
  cx: 120 + ((i * 197) % 1200),
  cy: 120 + ((i * 131) % 620),
  r: 1.1 + (i % 3) * 0.55,
  delay: i * 0.7,
}));

export default function ChallengeCanvas({
  station,
  progressPct,
  remainingSeconds,
  running,
  muted,
  isCrownRun,
  beaconColor,
  onTogglePlay,
  onRetreat,
  onToggleMute,
}: ChallengeCanvasProps) {
  const prefersReduced = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [clockHovered, setClockHovered] = useState(false);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const revealControls = () => {
    setControlsVisible(true);
    setClockHovered(true);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    if (running) {
      hideTimerRef.current = setTimeout(() => {
        setControlsVisible(false);
        setClockHovered(false);
      }, 3000);
    }
  };

  useEffect(() => {
    if (!running) {
      setControlsVisible(true);
      setClockHovered(true);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      return;
    }
    hideTimerRef.current = setTimeout(() => {
      setControlsVisible(false);
      setClockHovered(false);
    }, 3000);
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, [running]);

  const progressFraction = Math.max(0, Math.min(1, progressPct / 100));
  const accent = beaconColor || station.act.accentHex;

  // Veiled Watch: softly dims clock during flow (restores cleanly on hover/tap)
  const isVeiled =
    station.twist === "veiled_watch" && running && !clockHovered;

  // Anchored Breath allowance for Crown runs >= 60m
  const anchoredBreathAllowed = isCrownRun && station.durationMinutes >= 60;

  const eyebrow = useMemo(
    () =>
      `ACT ${station.act.roman} · STATION ${String(station.day).padStart(2, "0")} · ${station.title.toUpperCase()}`,
    [station]
  );

  if (!mounted || typeof document === "undefined") return null;

  return createPortal(
    <motion.div
      initial={prefersReduced ? { opacity: 1 } : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      onMouseMove={revealControls}
      onClick={revealControls}
      className="fixed inset-0 z-[45] overflow-hidden select-none bg-[#0B0F12]"
    >
      {/* Master Horizon-Locked Act Plate with Subtle Day-Indexed Camera Shift */}
      <div
        className="absolute inset-0 transition-transform duration-1000 ease-out"
        style={{ transform: station.cameraTransform }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={station.act.platePath}
          alt={station.act.title}
          className="w-full h-full object-cover"
        />
      </div>

      {/* Subtle Act Sky Wash & Upper Scrim (guarantees >= 4.5:1 clock contrast) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ backgroundColor: station.skyWash }}
      />
      <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-[#090D12]/65 via-transparent to-[#090D12]/55" />

      {/* Lightweight Ambient Particles & Dual-State Aqueduct Channel Overlay */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="weir-water-fill" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={station.act.waterStartHex} stopOpacity="0.45" />
            <stop offset="100%" stopColor={station.act.waterEndHex} stopOpacity="0.72" />
          </linearGradient>
        </defs>

        {/* Ambient Act-Specific Motes / Drips */}
        {!prefersReduced &&
          running &&
          PARTICLES.map((p, i) => (
            <motion.circle
              key={i}
              cx={p.cx}
              cy={p.cy}
              r={p.r}
              fill={station.act.particleKind === "dust_drift" ? "#E8C698" : "#DCE8F0"}
              animate={
                station.act.particleKind === "cistern_drips" || station.act.particleKind === "high_snow"
                  ? { cy: [p.cy - 20, p.cy + 55], opacity: [0, 0.45, 0] }
                  : { cx: [p.cx - 18, p.cx + 22], opacity: [0.06, 0.4, 0.06] }
              }
              transition={{
                duration: station.act.particleKind === "cistern_drips" ? 4.8 + i * 0.4 : 11 + i,
                repeat: Infinity,
                delay: p.delay,
                ease: "easeInOut",
              }}
            />
          ))}

        {/* Quiet Flowing Aqueduct Channel Progress along lower-third corridor */}
        <line
          x1="80"
          y1="742"
          x2="1360"
          y2="742"
          stroke="rgba(236,239,232,0.14)"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <line
          x1="80"
          y1="742"
          x2={80 + progressFraction * 1280}
          y2="742"
          stroke={isCrownRun ? "#C8AE7D" : "url(#weir-water-fill)"}
          strokeWidth="4"
          strokeLinecap="round"
        />
        <circle
          cx={80 + progressFraction * 1280}
          cy="742"
          r={running ? 5.5 : 4.5}
          fill={running ? accent : "#95A190"}
        />
      </svg>

      {/* Whisper-Weight Sky Clock (Dedicated Minimal Challenge Layout) */}
      <div
        className="pointer-events-none fixed left-8 sm:left-14 top-12 sm:top-16 z-20 flex flex-col items-start transition-opacity duration-700"
        style={{ opacity: isVeiled ? 0.3 : 1 }}
      >
        <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.26em] text-[#D2D8CD]/82">
          {eyebrow}
        </span>

        <div className="font-sans font-extralight text-[#ECEFE8] text-6xl sm:text-8xl tracking-[-0.03em] leading-none mt-2.5 tabular-nums">
          {formatJourneyClock(remainingSeconds)}
        </div>

        <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#95A190] mt-3 flex items-center gap-2.5">
          <span>{running ? station.twistLabel : "PAUSED"}</span>
          {isCrownRun && (
            <span className="text-[#C8AE7D]">
              · SURVEYOR&apos;S SEAL{anchoredBreathAllowed ? " (1× 3m BREATH)" : ""}
            </span>
          )}
          {station.twist === "veiled_watch" && running && (
            <span className="text-[#B4BDB0]/70">· HOVER TO PEEK</span>
          )}
        </div>
      </div>

      {/* Hover-Only Minimal Controls (zero free-timer switchers or badge clutter) */}
      <AnimatePresence>
        {controlsVisible && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            onClick={(e) => e.stopPropagation()}
            className="fixed bottom-9 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5 rounded-full border border-white/15 bg-[#0A0E12]/78 backdrop-blur-md px-4 py-2 shadow-2xl"
          >
            <button
              type="button"
              onClick={onRetreat}
              title="Retreat (retry allowed before 00:00)"
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#B4BDB0] hover:text-[#D4846A] hover:bg-white/10 transition"
            >
              <IconPlayerStop size={16} />
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              title={running ? "Pause" : "Resume"}
              className="w-10 h-10 rounded-full flex items-center justify-center text-[#0A0E12] transition"
              style={{ backgroundColor: accent }}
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
          </motion.div>
        )}
      </AnimatePresence>

      {/* signature 2px Bottom Horizon Hairline */}
      <div className="pointer-events-none fixed bottom-0 left-0 right-0 h-[2px] bg-white/10 z-30">
        <div
          className="h-full transition-all duration-700"
          style={{
            width: `${progressFraction * 100}%`,
            backgroundColor: isCrownRun ? "#C8AE7D" : accent,
          }}
        />
      </div>
    </motion.div>,
    document.body
  );
}
