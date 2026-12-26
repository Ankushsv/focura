"use client";

import React, { useMemo } from "react";
import type { FocusSession } from "@/lib/sessions";

interface BreakwaterHorizonProps {
  sessions: FocusSession[];
  /** Maximum recent attempts to render along the horizon (default 12). */
  limit?: number;
}

/**
 * The Breakwater — calm, zero-label 28px SVG horizontal horizon hanging recent
 * focus attempts downward against your 14-day median survival depth.
 * Zero scores, zero red error colors, zero streak wipes.
 */
export default function BreakwaterHorizon({
  sessions,
  limit = 12,
}: BreakwaterHorizonProps) {
  const model = useMemo(() => {
    const valid = sessions
      .filter((s) => s.endedAt && Math.max(s.actualMinutes || 0, s.lostMinutes || 0) > 0)
      .sort((a, b) => b.endedAt - a.endedAt);

    if (valid.length < 3) return null;

    const cutoff = Date.now() - 14 * 24 * 60 * 60 * 1000;
    const recent14 = valid.filter((s) => s.endedAt >= cutoff);
    const depths14 = (recent14.length >= 3 ? recent14 : valid)
      .map((s) => Math.max(s.actualMinutes || 0, s.lostMinutes || 0))
      .sort((a, b) => a - b);

    const mid = Math.floor(depths14.length / 2);
    const medianDepth =
      depths14.length % 2 === 0
        ? (depths14[mid - 1] + depths14[mid]) / 2
        : depths14[mid];

    const slice = valid.slice(0, limit).reverse();
    const maxDepth = Math.max(
      medianDepth * 1.35,
      ...slice.map((s) => Math.max(s.actualMinutes || 0, s.lostMinutes || 0)),
      25
    );

    return {
      medianDepth,
      maxDepth,
      bars: slice.map((s) => {
        const mins = Math.max(s.actualMinutes || 0, s.lostMinutes || 0);
        const isPartial = s.status === "aborted" || s.status === "cancelled";
        return {
          id: s.id,
          mins,
          isPartial,
          clearedMedian: mins >= medianDepth,
          heightPct: Math.min(100, Math.max(12, (mins / maxDepth) * 100)),
        };
      }),
    };
  }, [sessions, limit]);

  if (!model) return null;

  const medianY = Math.round((model.medianDepth / model.maxDepth) * 26);

  return (
    <div
      className="h-[28px] w-full max-w-[260px] flex items-center"
      title={`Breakwater · 14-day median depth: ${Math.round(model.medianDepth)}m`}
      aria-label="Recent session depth relative to your 14-day median"
    >
      <svg
        width="100%"
        height="28"
        viewBox="0 0 240 28"
        preserveAspectRatio="none"
        className="overflow-visible"
      >
        {/* Top waterline */}
        <line x1="0" y1="1" x2="240" y2="1" stroke="#2F372B" strokeWidth="1" />

        {/* 14-day median depth horizon */}
        <line
          x1="0"
          y1={medianY}
          x2="240"
          y2={medianY}
          stroke="#C8AE7D"
          strokeOpacity="0.45"
          strokeWidth="1"
          strokeDasharray="3 3"
        />

        {/* Attempt depth bars hanging downward */}
        {model.bars.map((bar, i) => {
          const slotW = 240 / model.bars.length;
          const barW = Math.max(6, Math.min(14, slotW - 5));
          const x = i * slotW + (slotW - barW) / 2;
          const h = Math.max(3, (bar.heightPct / 100) * 26);
          const fill = bar.isPartial ? "#5C728E" : "#A794C8";

          return (
            <g key={bar.id}>
              <rect
                x={x}
                y={1}
                width={barW}
                height={h}
                rx={2}
                fill={fill}
                fillOpacity={bar.isPartial ? 0.65 : 0.85}
              />
              {bar.clearedMedian && !bar.isPartial && (
                <rect
                  x={x}
                  y={h - 1}
                  width={barW}
                  height={2}
                  rx={1}
                  fill="#C8AE7D"
                />
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
