"use client";

import { formatDuration } from "@/lib/timeline/types";

interface SummaryBarProps {
  focusMinutes: number;
  lifeMinutes: number;
  freeMinutes: number;
  completedTasks: number;
  focusPct: number;
  lifePct: number;
  freePct: number;
}

export default function SummaryBar({
  focusMinutes,
  lifeMinutes,
  freeMinutes,
  completedTasks,
  focusPct,
  lifePct,
  freePct,
}: SummaryBarProps) {
  return (
    <footer
      className="relative z-20 mx-4 mb-3 mt-2 rounded-xl border border-[#2F372B] bg-[#161A14]/95 backdrop-blur-md shadow-xl shrink-0"
      style={{ minHeight: "52px" }}
    >
      <div className="h-full flex flex-wrap items-center justify-between gap-4 px-5 py-2.5">
        {/* Metric Groups */}
        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          <Stat
            dotColor="bg-[#A794C8]"
            label="Focus"
            value={formatDuration(focusMinutes)}
            textColor="text-[#D6C7EB]"
          />
          <Stat
            dotColor="bg-[#98A869]"
            label="Routines"
            value={formatDuration(lifeMinutes)}
            textColor="text-[#98A869]"
          />
          <Stat
            dotColor="bg-[#848F7F]"
            label="Available"
            value={formatDuration(freeMinutes)}
            textColor="text-[#B4BDB0]"
          />
          <div className="h-4 w-px bg-[#2F372B] mx-1 hidden sm:block" />
          <div className="flex items-center gap-2 px-3 py-1 rounded-lg bg-[#98A869]/10 border border-[#98A869]/20">
            <span className="h-1.5 w-1.5 rounded-full bg-[#98A869]" />
            <span className="text-xs font-medium font-sans text-[#98A869]">
              {completedTasks} completed
            </span>
          </div>
        </div>

        {/* Visual Wake Window Allocation Bar */}
        <div className="flex items-center gap-3 min-w-[200px] max-w-sm flex-1 justify-end">
          <span className="text-[11px] text-[#B4BDB0] font-sans shrink-0 select-none">
            Active Day
          </span>
          <div className="flex-1 h-2 rounded-full overflow-hidden bg-[#1F241C] flex border border-[#2F372B]">
            {focusPct > 0 && (
              <div
                className="h-full bg-[#A794C8] transition-all duration-500"
                style={{ width: `${focusPct}%` }}
                title={`Focus: ${formatDuration(focusMinutes)} (${focusPct}%)`}
              />
            )}
            {lifePct > 0 && (
              <div
                className="h-full bg-[#98A869]/80 transition-all duration-500"
                style={{ width: `${lifePct}%` }}
                title={`Routines: ${formatDuration(lifeMinutes)} (${lifePct}%)`}
              />
            )}
            {freePct > 0 && (
              <div
                className="h-full bg-[#282F24] transition-all duration-500"
                style={{ width: `${freePct}%` }}
                title={`Available: ${formatDuration(freeMinutes)} (${freePct}%)`}
              />
            )}
          </div>
          <span className="text-[10px] text-[#B4BDB0] font-mono tabular-nums shrink-0 select-none">
            {focusPct + lifePct}%
          </span>
        </div>
      </div>
    </footer>
  );
}

function Stat({
  dotColor,
  label,
  value,
  textColor,
}: {
  dotColor: string;
  label: string;
  value: string;
  textColor: string;
}) {
  return (
    <div className="flex items-center gap-2 px-3 py-1 rounded-lg bg-[#1F241C] border border-[#2F372B] select-none">
      <span className={`h-2 w-2 rounded-full ${dotColor}`} />
      <div className="flex items-baseline gap-1.5">
        <span className="text-[11px] font-sans text-[#B4BDB0]">{label}</span>
        <span className={`text-xs font-semibold font-sans ${textColor}`}>{value}</span>
      </div>
    </div>
  );
}
