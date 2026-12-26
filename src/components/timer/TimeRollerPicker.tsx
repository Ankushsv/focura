"use client";

import React, { useCallback } from "react";
import {
  IconChevronUp,
  IconChevronDown,
  IconClock,
  IconPlus,
  IconMinus,
} from "@tabler/icons-react";

interface TimeRollerPickerProps {
  totalMinutes: number;
  onChange: (newMinutes: number) => void;
}

export default function TimeRollerPicker({
  totalMinutes,
  onChange,
}: TimeRollerPickerProps) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  const updateDuration = useCallback(
    (h: number, m: number) => {
      const clampedH = Math.max(0, Math.min(8, h));
      const clampedM = Math.max(0, Math.min(59, m));
      const total = clampedH * 60 + clampedM;
      // Guarantee at least 1 minute
      onChange(Math.max(1, total));
    },
    [onChange]
  );

  const incrementHours = () => updateDuration(hours + 1, minutes);
  const decrementHours = () => updateDuration(hours - 1, minutes);

  const incrementMinutes = (step = 5) => {
    let nextM = minutes + step;
    let nextH = hours;
    if (nextM >= 60) {
      nextM = nextM % 60;
      nextH = Math.min(8, nextH + 1);
    }
    updateDuration(nextH, nextM);
  };

  const decrementMinutes = (step = 5) => {
    let nextM = minutes - step;
    let nextH = hours;
    if (nextM < 0) {
      if (nextH > 0) {
        nextH -= 1;
        nextM = 60 + nextM;
      } else {
        nextM = 0;
      }
    }
    updateDuration(nextH, nextM);
  };

  // Wheel scroll handlers for fast tactile scrolling
  const handleHoursWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    if (e.deltaY < 0) incrementHours();
    else decrementHours();
  };

  const handleMinutesWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    if (e.deltaY < 0) incrementMinutes(5);
    else decrementMinutes(5);
  };

  return (
    <div className="p-3 rounded-[10px] bg-[#161A14] border border-[#2F372B] space-y-2.5">
      <div className="flex items-center justify-between text-[12px] font-mono text-[#B4BDB0] px-1">
        <span className="flex items-center gap-1.5">
          <IconClock size={12} className="text-[#A794C8]" />
          <span>Custom Duration</span>
        </span>
        <span className="text-[#D6C7EB] font-medium tabular-nums">
          {hours > 0 ? `${hours}h ` : ""}
          {minutes}m ({totalMinutes} mins)
        </span>
      </div>

      {/* Roller Instrument Cluster */}
      <div className="flex items-center justify-center gap-4 py-1">
        {/* HOURS ROLLER COLUMN */}
        <div
          onWheel={handleHoursWheel}
          className="flex flex-col items-center bg-[#1F241C] border border-[#2F372B] rounded-[10px] p-1.5 w-24 select-none hover:border-[#A794C8]/50 transition-colors group"
        >
          <button
            type="button"
            onClick={incrementHours}
            className="w-full py-1 rounded-[6px] text-[#B4BDB0] hover:text-[#ECEFE8] hover:bg-[#282F24] flex items-center justify-center transition-colors"
            title="Increment hours (or scroll wheel)"
          >
            <IconChevronUp size={16} />
          </button>

          <div className="py-1 text-center">
            <span className="text-2xl font-mono font-semibold text-[#ECEFE8] tracking-tight tabular-nums">
              {hours}
            </span>
            <span className="text-[10px] font-mono text-[#A794C8] uppercase block -mt-0.5 font-medium">
              {hours === 1 ? "Hour" : "Hours"}
            </span>
          </div>

          <button
            type="button"
            onClick={decrementHours}
            disabled={hours <= 0}
            className="w-full py-1 rounded-[6px] text-[#B4BDB0] hover:text-[#ECEFE8] hover:bg-[#282F24] disabled:opacity-20 flex items-center justify-center transition-colors"
            title="Decrement hours (or scroll wheel)"
          >
            <IconChevronDown size={16} />
          </button>
        </div>

        {/* COLON SEPARATOR */}
        <div className="text-2xl font-mono font-semibold text-[#848F7F] pb-2">
          :
        </div>

        {/* MINUTES ROLLER COLUMN */}
        <div
          onWheel={handleMinutesWheel}
          className="flex flex-col items-center bg-[#1F241C] border border-[#2F372B] rounded-[10px] p-1.5 w-24 select-none hover:border-[#C8AE7D]/50 transition-colors group"
        >
          <button
            type="button"
            onClick={() => incrementMinutes(5)}
            className="w-full py-1 rounded-[6px] text-[#B4BDB0] hover:text-[#ECEFE8] hover:bg-[#282F24] flex items-center justify-center transition-colors"
            title="Increment 5 mins (or scroll wheel)"
          >
            <IconChevronUp size={16} />
          </button>

          <div className="py-1 text-center">
            <span className="text-2xl font-mono font-semibold text-[#ECEFE8] tracking-tight tabular-nums">
              {String(minutes).padStart(2, "0")}
            </span>
            <span className="text-[10px] font-mono text-[#C8AE7D] uppercase block -mt-0.5 font-medium">
              Minutes
            </span>
          </div>

          <button
            type="button"
            onClick={() => decrementMinutes(5)}
            disabled={hours === 0 && minutes <= 1}
            className="w-full py-1 rounded-[6px] text-[#848F7F] hover:text-[#ECEFE8] hover:bg-[#282F24] disabled:opacity-20 flex items-center justify-center transition-colors active:scale-95"
            title="Decrement 5 mins (or scroll wheel)"
          >
            <IconChevronDown size={16} />
          </button>
        </div>
      </div>

      {/* QUICK NUDGE BUTTONS */}
      <div className="grid grid-cols-4 gap-1.5 pt-1">
        {[
          { label: "+5m", action: () => incrementMinutes(5) },
          { label: "+15m", action: () => incrementMinutes(15) },
          { label: "+30m", action: () => incrementMinutes(30) },
          { label: "+1h", action: () => incrementHours() },
        ].map((btn, i) => (
          <button
            key={i}
            type="button"
            onClick={btn.action}
            className="py-1 px-1.5 rounded-lg bg-[#282F24] hover:bg-[#2D3628] border border-[#2F372B] hover:border-[#3E4839] text-[#B4BDB0] hover:text-[#ECEFE8] font-mono text-[10px] font-semibold transition-colors active:scale-95 flex items-center justify-center tabular-nums"
          >
            {btn.label}
          </button>
        ))}
      </div>
    </div>
  );
}
