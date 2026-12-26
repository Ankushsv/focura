"use client";

import React, { useId } from "react";

interface LogoProps {
  theme?: "ember" | "purple" | "lavender" | "white";
  size?: "xs" | "sm" | "md" | "lg";
  showText?: boolean;
  className?: string;
}

const SIZE_MAP = {
  xs: { iconSize: 20, text: "text-[14px]", gap: "gap-2" },
  sm: { iconSize: 26, text: "text-[16px]", gap: "gap-2" },
  md: { iconSize: 32, text: "text-[18px]", gap: "gap-2.5" },
  lg: { iconSize: 48, text: "text-[26px]", gap: "gap-3" },
} as const;

export default function Logo({
  theme = "lavender",
  size = "md",
  showText = true,
  className = "",
}: LogoProps) {
  const gradId = useId();
  const { iconSize, text, gap } = SIZE_MAP[size];

  const isEmber = theme === "ember";
  const isWhite = theme === "white";

  const startColor = isEmber ? "#C8AE7D" : isWhite ? "#ECEFE8" : "#A794C8";
  const endColor = isEmber ? "#D4846A" : isWhite ? "#B4BDB0" : "#D6C7EB";
  const dotColor = isEmber ? "#D4846A" : isWhite ? "#ECEFE8" : "#A794C8";
  const trackColor = isWhite ? "rgba(236,239,232,0.16)" : "rgba(167,148,200,0.18)";

  return (
    <div className={`inline-flex items-center ${gap} group select-none ${className}`}>
      {/* Focura Focus-Aperture Mark */}
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        style={{ isolation: "isolate" }}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="6" y1="6" x2="34" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={startColor} />
            <stop offset="100%" stopColor={endColor} />
          </linearGradient>
        </defs>

        {/* Subtle circular container */}
        <rect
          x="2"
          y="2"
          width="36"
          height="36"
          rx="10"
          fill="#1F241C"
          stroke={isEmber ? "rgba(212,132,106,0.3)" : "rgba(167,148,200,0.28)"}
          strokeWidth="1.25"
        />

        {/* Quiet full guide ring */}
        <circle cx="20" cy="20" r="10.5" stroke={trackColor} strokeWidth="2.5" />

        {/* Focused 270° aperture arc (open at top-right to suggest forward momentum) */}
        <path
          d="M 20 9.5 A 10.5 10.5 0 1 1 12.58 12.58"
          stroke={`url(#${gradId})`}
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Single-point focal anchor dot */}
        <circle cx="20" cy="20" r="3" fill={dotColor} />
      </svg>

      {/* Wordmark */}
      {showText && (
        <span
          className={`font-display font-semibold tracking-[-0.03em] text-[#ECEFE8] leading-none ${text}`}
        >
          focura
          <span className="font-bold" style={{ color: dotColor }}>
            .
          </span>
        </span>
      )}
    </div>
  );
}
