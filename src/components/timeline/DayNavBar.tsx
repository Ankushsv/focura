"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { type TimelineLayer, type DayTemplate } from "@/lib/timeline/types";
import {
  IconChevronLeft,
  IconChevronRight,
  IconCalendarEvent,
  IconDeviceFloppy,
  IconTemplate,
} from "@tabler/icons-react";

interface DayNavBarProps {
  selectedDate: Date;
  onDateChange: (d: Date) => void;
  layer: TimelineLayer;
  onLayerChange: (l: TimelineLayer) => void;
  templates: DayTemplate[];
  onSaveTemplate: () => void;
  onUseTemplate: (t: DayTemplate) => void;
}

const LAYERS: { value: TimelineLayer; label: string }[] = [
  { value: "plan",   label: "Planned" },
  { value: "actual", label: "Actual" },
  { value: "both",   label: "Compare" },
];

function formatDateDisplay(d: Date): { main: string; relative: string | null } {
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  const main = d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

  if (d.toDateString() === today.toDateString()) return { main, relative: "Today" };
  if (d.toDateString() === yesterday.toDateString()) return { main, relative: "Yesterday" };
  if (d.toDateString() === tomorrow.toDateString()) return { main, relative: "Tomorrow" };
  return { main, relative: null };
}

export default function DayNavBar({
  selectedDate,
  onDateChange,
  layer,
  onLayerChange,
  templates,
  onSaveTemplate,
  onUseTemplate,
}: DayNavBarProps) {
  const [templateMenuOpen, setTemplateMenuOpen] = useState(false);

  const goBack = () => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() - 1);
    onDateChange(d);
  };

  const goForward = () => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + 1);
    onDateChange(d);
  };

  const isToday = selectedDate.toDateString() === new Date().toDateString();
  const dateInfo = formatDateDisplay(selectedDate);

  return (
    <nav className="flex flex-wrap items-center justify-between gap-3 px-6 py-2.5 border-b border-[#2F372B] bg-[#161A14]/95 backdrop-blur-md sticky top-0 z-30 shadow-sm shrink-0">
      {/* Left: Date navigation */}
      <div className="flex items-center gap-2">
        <div className="flex items-center border border-[#2F372B] rounded-lg bg-[#1F241C] overflow-hidden">
          <button
            onClick={goBack}
            className="flex h-7 w-7 items-center justify-center text-[#B4BDB0] hover:text-[#ECEFE8] hover:bg-[#282F24] transition"
            title="Previous Day"
          >
            <IconChevronLeft size={16} />
          </button>
          <div className="h-4 w-px bg-[#2F372B]" />
          <button
            onClick={goForward}
            className="flex h-7 w-7 items-center justify-center text-[#B4BDB0] hover:text-[#ECEFE8] hover:bg-[#282F24] transition"
            title="Next Day"
          >
            <IconChevronRight size={16} />
          </button>
        </div>

        <div className="flex items-center gap-2 select-none pl-1">
          <span className="font-sans font-semibold text-sm text-[#ECEFE8]">
            {dateInfo.main}
          </span>
          {dateInfo.relative && (
            <span className="text-[10px] font-sans font-medium px-2 py-0.5 rounded-full bg-[#A794C8]/15 text-[#D6C7EB] border border-[#A794C8]/25">
              {dateInfo.relative}
            </span>
          )}
        </div>

        {!isToday && (
          <button
            onClick={() => onDateChange(new Date())}
            className="ml-1 text-[11px] font-sans font-medium text-[#B4BDB0] hover:text-[#ECEFE8] px-2 py-1 rounded-md hover:bg-[#282F24] transition"
          >
            Go to Today
          </button>
        )}
      </div>

      {/* Center: Segmented layer control */}
      <div className="flex items-center rounded-lg border border-[#2F372B] bg-[#1F241C] p-0.5 shadow-inner">
        {LAYERS.map(l => (
          <button
            key={l.value}
            onClick={() => onLayerChange(l.value)}
            className={`relative rounded-md px-3.5 py-1 text-xs font-sans font-medium transition-colors ${
              layer === l.value
                ? "text-[#ECEFE8]"
                : "text-[#B4BDB0] hover:text-[#ECEFE8]"
            }`}
          >
            {layer === l.value && (
              <motion.div
                layoutId="timeline-layer-pill"
                className="absolute inset-0 rounded-md bg-[#2D3628] border border-[#3E4839] shadow-sm"
                transition={{ type: "spring", stiffness: 400, damping: 30 }}
              />
            )}
            <span className="relative z-10">{l.label}</span>
          </button>
        ))}
      </div>

      {/* Right: Template management */}
      <div className="flex items-center gap-2">
        <button
          onClick={onSaveTemplate}
          className="flex items-center gap-1.5 rounded-lg border border-[#2F372B] bg-[#1F241C] px-2.5 py-1 text-xs font-sans font-medium text-[#B4BDB0] hover:text-[#ECEFE8] hover:bg-[#282F24] transition"
          title="Save today's schedule as a routine template"
        >
          <IconDeviceFloppy size={14} className="text-[#848F7F]" />
          <span>Save Routine</span>
        </button>

        <div className="relative">
          <button
            onClick={() => setTemplateMenuOpen(p => !p)}
            className="flex items-center gap-1.5 rounded-lg border border-[#2F372B] bg-[#1F241C] px-2.5 py-1 text-xs font-sans font-medium text-[#B4BDB0] hover:text-[#ECEFE8] hover:bg-[#282F24] transition"
          >
            <IconTemplate size={14} className="text-[#848F7F]" />
            <span>Templates</span>
            <span className="text-[9px] text-[#848F7F]">{templateMenuOpen ? "▲" : "▼"}</span>
          </button>

          {templateMenuOpen && (
            <div className="absolute right-0 top-9 w-60 rounded-xl border border-[#2F372B] bg-[#282F24] shadow-2xl p-1.5 z-50 space-y-0.5 backdrop-blur-xl animate-fade-in">
              <div className="px-2.5 py-1.5 text-[10px] font-sans font-medium uppercase tracking-wider text-[#848F7F] border-b border-[#2F372B] mb-1">
                Saved Routines
              </div>
              {templates.length === 0 ? (
                <p className="px-2.5 py-2 text-xs text-[#B4BDB0] font-sans">
                  No templates saved yet.
                </p>
              ) : (
                templates.map(t => (
                  <button
                    key={t.id}
                    onClick={() => {
                      onUseTemplate(t);
                      setTemplateMenuOpen(false);
                    }}
                    className="w-full text-left rounded-lg px-2.5 py-1.5 text-xs font-sans font-medium text-[#B4BDB0] hover:bg-[#2D3628] hover:text-[#ECEFE8] transition flex items-center justify-between"
                  >
                    <span className="truncate">{t.name}</span>
                    <span className="text-[10px] text-[#848F7F] font-mono tabular-nums">
                      {t.blocks.length} blocks
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
