"use client";

import React from "react";

interface LogoProps {
  theme?: "ember" | "purple" | "white";
  size?: "sm" | "md" | "lg";
  showText?: boolean;
  className?: string;
}

export default function Logo({
  theme = "purple",
  size = "md",
  showText = true,
  className = "",
}: LogoProps) {
  // Size mapping
  const sizeMap = {
    sm: { text: "text-base", iconSize: 28 },
    md: { text: "text-lg", iconSize: 32 },
    lg: { text: "text-2xl", iconSize: 44 },
  };

  const currentSize = sizeMap[size];

  // Colors
  const dotColor = theme === "ember" ? "#D4846A" : theme === "purple" ? "#A794C8" : "#ECEFE8";

  return (
    <div className={`flex items-center gap-2.5 group cursor-pointer ${className}`}>
      {/* Logo Icon */}
      <svg
        width={currentSize.iconSize}
        height={currentSize.iconSize}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
      >
        <defs>
          {/* Ember (Terracotta / Sand) Gradients */}
          <linearGradient id="logoSegEmber1" x1="11" y1="9" x2="11" y2="31" gradientUnits="userSpaceOnUse">
            <stop stopColor="#C8AE7D" />
            <stop offset="100%" stopColor="#D4846A" />
          </linearGradient>
          <linearGradient id="logoSegEmber2" x1="18.5" y1="9" x2="29.5" y2="9" gradientUnits="userSpaceOnUse">
            <stop stopColor="#C8AE7D" />
            <stop offset="100%" stopColor="#D4846A" />
          </linearGradient>
          <linearGradient id="logoSegEmber3" x1="18.5" y1="17.5" x2="25.5" y2="17.5" gradientUnits="userSpaceOnUse">
            <stop stopColor="#C8AE7D" />
            <stop offset="100%" stopColor="#D4846A" />
          </linearGradient>

          {/* Primary Lavender Gradients */}
          <linearGradient id="logoSegPurple1" x1="11" y1="9" x2="11" y2="31" gradientUnits="userSpaceOnUse">
            <stop stopColor="#B8A6D9" />
            <stop offset="100%" stopColor="#8E7AA6" />
          </linearGradient>
          <linearGradient id="logoSegPurple2" x1="18.5" y1="9" x2="29.5" y2="9" gradientUnits="userSpaceOnUse">
            <stop stopColor="#A794C8" />
            <stop offset="100%" stopColor="#98A869" />
          </linearGradient>
          <linearGradient id="logoSegPurple3" x1="18.5" y1="17.5" x2="25.5" y2="17.5" gradientUnits="userSpaceOnUse">
            <stop stopColor="#A794C8" />
            <stop offset="100%" stopColor="#98A869" />
          </linearGradient>

          {/* Primary Ink Gradients */}
          <linearGradient id="logoSegWhite" x1="0" y1="9" x2="40" y2="31" gradientUnits="userSpaceOnUse">
            <stop stopColor="#ECEFE8" />
            <stop offset="100%" stopColor="#B4BDB0" />
          </linearGradient>
        </defs>

        {/* Segment 1: Left Vertical Pillar */}
        <rect
          x="11"
          y="9"
          width="5"
          height="22"
          rx="2.5"
          fill={
            theme === "ember"
              ? "url(#logoSegEmber1)"
              : theme === "purple"
              ? "url(#logoSegPurple1)"
              : "url(#logoSegWhite)"
          }
          className="transition-transform duration-300 ease-out origin-left group-hover:scale-y-[1.03]"
        />

        {/* Segment 2: Top Horizontal bar */}
        <rect
          x="18.5"
          y="9"
          width="11"
          height="5"
          rx="2.5"
          fill={
            theme === "ember"
              ? "url(#logoSegEmber2)"
              : theme === "purple"
              ? "url(#logoSegPurple2)"
              : "url(#logoSegWhite)"
          }
          className="transition-transform duration-300 ease-out group-hover:translate-x-[2px]"
        />

        {/* Segment 3: Middle Horizontal bar */}
        <rect
          x="18.5"
          y="17.5"
          width="7"
          height="5"
          rx="2.5"
          fill={
            theme === "ember"
              ? "url(#logoSegEmber3)"
              : theme === "purple"
              ? "url(#logoSegPurple3)"
              : "url(#logoSegWhite)"
          }
          className="transition-transform duration-300 ease-out group-hover:translate-x-[1px]"
        />
      </svg>

      {/* Logo Text */}
      {showText && (
        <span
          className={`font-display font-semibold tracking-tight text-[#ECEFE8] ${currentSize.text}`}
        >
          focura
          <span
            className="font-bold transition-all duration-300"
            style={{ color: dotColor }}
          >
            .
          </span>
        </span>
      )}
    </div>
  );
}
