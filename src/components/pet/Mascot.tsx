"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";

export type MascotState = "idle" | "focus" | "rest" | "celebrate";

interface MascotProps {
  state?: MascotState;
  size?: number;
  className?: string;
  showSpeech?: boolean;
  message?: string;
}

export default function Mascot({
  state = "idle",
  size = 72,
  className = "",
  showSpeech = false,
  message,
}: MascotProps) {
  const [blink, setBlink] = useState(false);

  // Natural blinking interval
  useEffect(() => {
    if (state === "rest") return;

    const blinkInterval = setInterval(() => {
      setBlink(true);
      setTimeout(() => setBlink(false), 200);
    }, 4000 + Math.random() * 2000);

    return () => clearInterval(blinkInterval);
  }, [state]);

  const defaultMessages = {
    idle: "Ready when you are.",
    focus: "Locked in. You've got this.",
    rest: "Breathe. Rest is part of the work.",
    celebrate: "Mission accomplished!",
  };

  const currentMessage = message || defaultMessages[state];

  return (
    <div className={`relative flex flex-col items-center select-none ${className}`}>
      {/* Optional Speech Bubble */}
      {showSpeech && (
        <motion.div
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-2 px-3 py-1 rounded-xl bg-[#282F24] border border-[#3E4839] text-[11px] text-[#ECEFE8] whitespace-nowrap relative font-sans"
        >
          {currentMessage}
          <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-[#282F24] border-r border-b border-[#3E4839] rotate-45" />
        </motion.div>
      )}

      {/* Mascot Animated Vector Body */}
      <motion.div
        animate={
          state === "focus"
            ? { y: [0, -2, 0] }
            : state === "celebrate"
            ? { y: [0, -6, 0], scale: [1, 1.05, 1] }
            : state === "rest"
            ? { y: [0, 1.5, 0] }
            : { y: [0, -1, 0] }
        }
        transition={{
          repeat: Infinity,
          duration: state === "focus" ? 1.4 : state === "celebrate" ? 0.6 : 3,
          ease: "easeInOut",
        }}
        style={{ width: size, height: size }}
        className="relative flex items-center justify-center cursor-pointer group"
      >
        {/* Soft Ambient Glow Halo */}
        <div
          className="absolute inset-0 rounded-full blur-xl opacity-20 pointer-events-none transition-all duration-700"
          style={{
            background:
              state === "focus"
                ? "#A794C8"
                : state === "rest"
                ? "#98A869"
                : state === "celebrate"
                ? "#C8AE7D"
                : "rgba(236,239,232,0.08)",
          }}
        />

        {/* SVG Mascot */}
        <svg
          viewBox="0 0 100 100"
          width={size}
          height={size}
          className="relative z-10 overflow-visible"
        >
          <defs>
            {/* Body gradient */}
            <linearGradient id="mona-body" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#282F24" />
              <stop offset="100%" stopColor="#161A14" />
            </linearGradient>

            {/* Face plate gradient */}
            <linearGradient id="mona-face" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2D3628" />
              <stop offset="100%" stopColor="#1F241C" />
            </linearGradient>

            {/* Headphones gradient */}
            <linearGradient id="mona-hp" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#A794C8" />
              <stop offset="100%" stopColor="#98A869" />
            </linearGradient>
          </defs>

          {/* ── CAT EARS ── */}
          {/* Left Ear */}
          <polygon
            points="24,34 33,12 44,28"
            fill="url(#mona-body)"
            stroke="#3E4839"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <polygon points="27,31 34,17 41,27" fill="#A794C8" opacity="0.35" />

          {/* Right Ear */}
          <polygon
            points="76,34 67,12 56,28"
            fill="url(#mona-body)"
            stroke="#3E4839"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <polygon points="73,31 66,17 59,27" fill="#A794C8" opacity="0.35" />

          {/* ── HEAD / BODY SILHOUETTE ── */}
          <rect
            x="20"
            y="24"
            width="60"
            height="56"
            rx="26"
            fill="url(#mona-body)"
            stroke="#3E4839"
            strokeWidth="2.5"
          />

          {/* Inner Face Plate */}
          <rect
            x="26"
            y="30"
            width="48"
            height="44"
            rx="20"
            fill="url(#mona-face)"
          />

          {/* ── EYES & EXPRESSIONS ── */}
          {state === "rest" ? (
            /* Sleeping / Rest Eyes (^  ^) */
            <g stroke="#98A869" strokeWidth="2.5" strokeLinecap="round" fill="none">
              <path d="M 37 49 Q 42 44 47 49" />
              <path d="M 53 49 Q 58 44 63 49" />
            </g>
          ) : state === "celebrate" ? (
            /* Sparkle Joy Eyes (*  *) */
            <g fill="#C8AE7D">
              <circle cx="42" cy="48" r="4.5" />
              <circle cx="58" cy="48" r="4.5" />
              <polygon points="42,40 43,43 46,43 43.5,45 44.5,48 42,46 39.5,48 40.5,45 38,43 41,43" fill="#ECEFE8" />
              <polygon points="58,40 59,43 62,43 59.5,45 60.5,48 58,46 55.5,48 56.5,45 54,43 57,43" fill="#ECEFE8" />
            </g>
          ) : (
            /* Standard Awake Eyes with Blinking */
            <g fill="#ECEFE8">
              {blink ? (
                /* Closed eye line when blinking */
                <g stroke="#ECEFE8" strokeWidth="2" strokeLinecap="round">
                  <line x1="38" y1="48" x2="46" y2="48" />
                  <line x1="54" y1="48" x2="62" y2="48" />
                </g>
              ) : (
                /* Expressive Eyes */
                <>
                  <circle cx="42" cy="48" r="4" fill="#ECEFE8" />
                  <circle cx="58" cy="48" r="4" fill="#ECEFE8" />
                  {/* Iris Pupil */}
                  <circle cx="43" cy="48" r="2.2" fill="#8E7AA6" />
                  <circle cx="59" cy="48" r="2.2" fill="#8E7AA6" />
                  {/* Catchlight */}
                  <circle cx="41.2" cy="46.5" r="1.2" fill="#ECEFE8" />
                  <circle cx="57.2" cy="46.5" r="1.2" fill="#ECEFE8" />
                </>
              )}
            </g>
          )}

          {/* Warm Cheeks */}
          <ellipse cx="34" cy="54" rx="3.5" ry="2" fill="#D4846A" opacity="0.4" />
          <ellipse cx="66" cy="54" rx="3.5" ry="2" fill="#D4846A" opacity="0.4" />

          {/* Tiny Cat Mouth */}
          <path
            d="M 46 56 Q 50 59 54 56"
            stroke="#B4BDB0"
            strokeWidth="1.5"
            strokeLinecap="round"
            fill="none"
          />

          {/* ── FOCUS HEADPHONES (When Focusing) ── */}
          {state === "focus" && (
            <g>
              {/* Headband */}
              <path
                d="M 18 45 A 32 32 0 0 1 82 45"
                fill="none"
                stroke="url(#mona-hp)"
                strokeWidth="4"
                strokeLinecap="round"
              />
              {/* Left Ear Cushion */}
              <rect
                x="15"
                y="38"
                width="8"
                height="18"
                rx="4"
                fill="#8E7AA6"
                stroke="#A794C8"
                strokeWidth="1.5"
              />
              {/* Right Ear Cushion */}
              <rect
                x="77"
                y="38"
                width="8"
                height="18"
                rx="4"
                fill="#8E7AA6"
                stroke="#A794C8"
                strokeWidth="1.5"
              />
            </g>
          )}

          {/* ── COFFEE / TEA MUG (When Resting) ── */}
          {state === "rest" && (
            <g transform="translate(42, 60)">
              <rect x="0" y="0" width="16" height="13" rx="3" fill="#A794C8" />
              <path d="M 16 3 C 20 3, 20 10, 16 10" fill="none" stroke="#A794C8" strokeWidth="2" />
              {/* Steam waves */}
              <path
                d="M 4 -3 Q 6 -6 4 -9"
                fill="none"
                stroke="#ECEFE8"
                strokeWidth="1"
                opacity="0.55"
              />
              <path
                d="M 10 -3 Q 12 -6 10 -9"
                fill="none"
                stroke="#ECEFE8"
                strokeWidth="1"
                opacity="0.55"
              />
            </g>
          )}
        </svg>
      </motion.div>
    </div>
  );
}
