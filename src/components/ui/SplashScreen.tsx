"use client";

import React, { useId } from "react";
import { motion } from "framer-motion";

interface SplashScreenProps {
  message?: string;
}

export default function SplashScreen({
  message = "Preparing your focus workspace",
}: SplashScreenProps) {
  const gradId = useId();

  return (
    <div
      className="h-screen w-screen bg-[#161A14] text-[#ECEFE8] flex flex-col items-center justify-center select-none relative overflow-hidden"
      style={{
        backgroundImage:
          "radial-gradient(circle at 50% 45%, rgba(167, 148, 200, 0.08) 0%, rgba(22, 26, 20, 0) 58%)",
      }}
    >
      {/* Aperture Mark with calm one-shot draw */}
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: "easeOut" }}
        className="flex flex-col items-center"
      >
        <svg
          width={64}
          height={64}
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          style={{ isolation: "isolate" }}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gradId} x1="6" y1="6" x2="34" y2="34" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#A794C8" />
              <stop offset="100%" stopColor="#D6C7EB" />
            </linearGradient>
          </defs>

          <rect
            x="2"
            y="2"
            width="36"
            height="36"
            rx="10"
            fill="#1F241C"
            stroke="rgba(167,148,200,0.32)"
            strokeWidth="1.25"
          />

          <circle cx="20" cy="20" r="10.5" stroke="rgba(167,148,200,0.16)" strokeWidth="2.5" />

          <motion.path
            d="M 20 9.5 A 10.5 10.5 0 1 1 12.58 12.58"
            stroke={`url(#${gradId})`}
            strokeWidth="3"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          />

          <motion.circle
            cx="20"
            cy="20"
            r="3"
            fill="#A794C8"
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.25, duration: 0.25, ease: "easeOut" }}
          />
        </svg>

        {/* Wordmark */}
        <motion.h1
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.15, duration: 0.3, ease: "easeOut" }}
          className="mt-4 font-display font-semibold text-[24px] tracking-[-0.03em] text-[#ECEFE8] leading-none"
        >
          focura<span className="text-[#A794C8] font-bold">.</span>
        </motion.h1>

        {/* Calm thin progress rail */}
        <div className="mt-6 w-40 h-[2px] rounded-full bg-[#282F24] overflow-hidden">
          <motion.div
            className="h-full w-1/2 rounded-full bg-[#A794C8]"
            initial={{ x: "-100%" }}
            animate={{ x: "200%" }}
            transition={{
              duration: 1.3,
              repeat: Infinity,
              ease: [0.4, 0, 0.2, 1],
            }}
          />
        </div>

        <p className="mt-3 text-[11px] font-mono tracking-[0.08em] uppercase text-[#848F7F]">
          {message}
        </p>
      </motion.div>
    </div>
  );
}
