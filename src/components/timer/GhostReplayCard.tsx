"use client";

import { useState } from "react";
import type { GhostComparisonResult } from "@/lib/timer/ghostRace";
import { annotateSessionMoves } from "@/lib/timer/youVsYou";

interface GhostReplayCardProps {
  result: GhostComparisonResult | null | undefined;
}

export default function GhostReplayCard({ result }: GhostReplayCardProps) {
  const [dipDismissed, setDipDismissed] = useState(false);

  if (!result || result.mode === "off") return null;

  const annotation = annotateSessionMoves(result.yourCurve);

  return (
    <div className="bg-[#1F241C] border border-[#2F372B] rounded-[12px] p-4 text-left space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-mono uppercase tracking-wider text-[#B4BDB0]">
          Ghost Race · {result.maxCombo}x Max Combo
        </span>
        {result.isNewPr ? (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-[rgba(167,148,200,0.16)] border border-[#A794C8]/40 text-[#D6C7EB]">
            New PR Ghost Saved
          </span>
        ) : result.beatGhost ? (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-[rgba(152,168,105,0.14)] border border-[#98A869]/40 text-[#98A869]">
            Beat Ghost
          </span>
        ) : (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-[rgba(200,174,125,0.14)] border border-[#C8AE7D]/40 text-[#C8AE7D]">
            Trailing ({result.yourScore}% vs {result.ghostScore}%)
          </span>
        )}
      </div>

      {/* Minute-by-minute You vs Ghost bar */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-2 text-[10px] font-mono text-[#848F7F]">
          <span className="w-10 shrink-0 text-[#ECEFE8]">You</span>
          <div className="flex-1 flex gap-0.5 h-2 rounded overflow-hidden bg-[#282F24]">
            {result.yourCurve.map((val, i) => (
              <div
                key={i}
                className="flex-1 h-full"
                style={{
                  backgroundColor:
                    val >= 0.9 ? "#A794C8" : val >= 0.6 ? "#C8AE7D" : "#D4846A",
                }}
              />
            ))}
          </div>
          <span className="w-9 text-right text-[#D6C7EB] tabular-nums">
            {result.yourScore}%
          </span>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-mono text-[#848F7F]">
          <span className="w-10 shrink-0">Ghost</span>
          <div className="flex-1 flex gap-0.5 h-2 rounded overflow-hidden bg-[#282F24]">
            {result.ghostCurve.map((val, i) => (
              <div
                key={i}
                className="flex-1 h-full"
                style={{
                  backgroundColor:
                    val >= 0.9 ? "#5C728E" : val >= 0.6 ? "#848F7F" : "#3E4839",
                }}
              />
            ))}
          </div>
          <span className="w-9 text-right tabular-nums">
            {result.ghostScore}%
          </span>
        </div>
      </div>

      {/* Post-Match Move Annotator (calm, shame-free chess telemetry) */}
      <div className="pt-2 border-t border-[#2F372B] flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-1.5 font-mono">
          {annotation.opening && (
            <span className="px-2 py-0.5 rounded bg-[#282F24] border border-[#3E4839] text-[#B4BDB0] text-[10px]">
              {annotation.opening}
            </span>
          )}
          {annotation.highlight && (
            <span className="px-2 py-0.5 rounded bg-[rgba(152,168,105,0.12)] border border-[#98A869]/35 text-[#98A869] text-[10px]">
              {annotation.highlight}
            </span>
          )}
          {annotation.dipCallout && !dipDismissed && (
            <span className="px-2 py-0.5 rounded bg-[rgba(200,174,125,0.10)] border border-[#C8AE7D]/30 text-[#C8AE7D] text-[10px]">
              {annotation.dipCallout.label}
            </span>
          )}
          {!annotation.dipCallout && (
            <span className="text-[#848F7F] font-sans">
              Steady curve from start to finish.
            </span>
          )}
        </div>

        {annotation.dipCallout && !dipDismissed && (
          <button
            type="button"
            onClick={() => setDipDismissed(true)}
            className="text-[10px] font-mono text-[#848F7F] hover:text-[#ECEFE8] transition-colors"
          >
            Away / Dismiss
          </button>
        )}
      </div>
    </div>
  );
}
