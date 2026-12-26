"use client";

import { useState } from "react";
import { type Task } from "@/lib/tasks/types";
import { type LifeCategory, LIFE_CATEGORIES, minutesToTime } from "@/lib/timeline/types";
import { IconClock, IconX } from "@tabler/icons-react";

interface QuickAddSlotModalProps {
  startMinutes: number;
  unscheduledTasks: Task[];
  onClose: () => void;
  onAddFocus: (taskId: string | null, customTitle: string, durationMinutes: number) => void;
  onAddLife: (category: LifeCategory) => void;
}

const DURATION_PRESETS = [15, 25, 45, 60, 90];

export default function QuickAddSlotModal({
  startMinutes,
  unscheduledTasks,
  onClose,
  onAddFocus,
  onAddLife,
}: QuickAddSlotModalProps) {
  const [tab, setTab] = useState<"focus" | "routine">("focus");
  const [selectedTaskId, setSelectedTaskId] = useState<string>(
    unscheduledTasks.length > 0 ? unscheduledTasks[0].id : ""
  );
  const [customTitle, setCustomTitle] = useState("");
  const [duration, setDuration] = useState<number>(30);

  const timeString = minutesToTime(startMinutes);

  const handleSubmitFocus = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedTaskId) {
      const task = unscheduledTasks.find((t) => t.id === selectedTaskId);
      onAddFocus(selectedTaskId, task?.title || "Focus Session", duration);
    } else if (customTitle.trim()) {
      onAddFocus(null, customTitle.trim(), duration);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[#3E4839] bg-[#1F241C] p-5 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#2F372B] pb-3">
          <div className="flex items-center gap-2">
            <IconClock size={16} className="text-[#A794C8]" />
            <span className="font-display font-semibold text-sm text-[#ECEFE8]">
              Schedule at {timeString}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-[#848F7F] hover:text-[#ECEFE8] hover:bg-[#282F24] transition"
          >
            <IconX size={16} />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex rounded-lg border border-[#2F372B] bg-[#161A14] p-0.5">
          <button
            type="button"
            onClick={() => setTab("focus")}
            className={`flex-1 py-1 text-xs font-sans font-medium rounded-md transition ${
              tab === "focus"
                ? "bg-[#A794C8]/15 text-[#D6C7EB] border border-[#A794C8]/30"
                : "text-[#848F7F] hover:text-[#ECEFE8]"
            }`}
          >
            Focus Block
          </button>
          <button
            type="button"
            onClick={() => setTab("routine")}
            className={`flex-1 py-1 text-xs font-sans font-medium rounded-md transition ${
              tab === "routine"
                ? "bg-[#5C728E]/20 text-[#ECEFE8] border border-[#5C728E]/35"
                : "text-[#848F7F] hover:text-[#ECEFE8]"
            }`}
          >
            Routine & Break
          </button>
        </div>

        {/* Tab 1: Focus Block */}
        {tab === "focus" && (
          <form onSubmit={handleSubmitFocus} className="space-y-4">
            {unscheduledTasks.length > 0 ? (
              <div className="space-y-1.5">
                <label className="text-[11px] font-sans font-medium text-[#848F7F]">
                  Select Backlog Task
                </label>
                <select
                  value={selectedTaskId}
                  onChange={(e) => {
                    setSelectedTaskId(e.target.value);
                    const task = unscheduledTasks.find((t) => t.id === e.target.value);
                    if (task && (task.calibrated_estimate || task.estimated_minutes)) {
                      setDuration(task.calibrated_estimate || task.estimated_minutes || 30);
                    }
                  }}
                  className="w-full rounded-xl border border-[#2F372B] bg-[#282F24] px-3 py-2 text-xs font-sans text-[#ECEFE8] focus:outline-none focus:border-[#A794C8]"
                >
                  {unscheduledTasks.map((t) => (
                    <option key={t.id} value={t.id} className="bg-[#282F24] text-[#ECEFE8]">
                      {t.title} {t.estimated_minutes ? `(~${t.estimated_minutes}m)` : ""}
                    </option>
                  ))}
                  <option value="" className="bg-[#282F24] text-[#ECEFE8]">+ Enter quick custom title...</option>
                </select>
              </div>
            ) : null}

            {(!selectedTaskId || unscheduledTasks.length === 0) && (
              <div className="space-y-1.5">
                <label className="text-[11px] font-sans font-medium text-[#848F7F]">
                  Block Title
                </label>
                <input
                  type="text"
                  placeholder="e.g. Write design document..."
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  autoFocus
                  className="w-full rounded-xl border border-[#2F372B] bg-[#282F24] px-3 py-2 text-xs font-sans text-[#ECEFE8] placeholder:text-[#848F7F] focus:outline-none focus:border-[#A794C8]"
                />
              </div>
            )}

            {/* Duration Presets */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-sans font-medium text-[#848F7F]">
                Duration (minutes)
              </label>
              <div className="flex items-center gap-1.5">
                {DURATION_PRESETS.map((m) => (
                  <button
                    type="button"
                    key={m}
                    onClick={() => setDuration(m)}
                    className={`flex-1 py-1 rounded-lg text-xs font-mono tabular-nums transition ${
                      duration === m
                        ? "bg-[#A794C8] text-[#161A14] font-semibold shadow-sm"
                        : "bg-[#282F24] text-[#848F7F] hover:text-[#ECEFE8] hover:bg-[#2D3628]"
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2 rounded-xl border border-[#2F372B] bg-[#282F24] hover:bg-[#2D3628] text-xs font-sans text-[#B4BDB0] hover:text-[#ECEFE8] transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!selectedTaskId && !customTitle.trim()}
                className="flex-1 py-2 rounded-xl bg-[#A794C8] text-xs font-sans font-medium text-[#161A14] hover:bg-[#B8A6D9] disabled:opacity-40 transition shadow-sm"
              >
                Schedule Block
              </button>
            </div>
          </form>
        )}

        {/* Tab 2: Routine & Break */}
        {tab === "routine" && (
          <div className="space-y-3">
            <p className="text-[11px] font-sans text-[#848F7F]">
              Pick a routine activity to place at {timeString}:
            </p>
            <div className="grid grid-cols-2 gap-2">
              {LIFE_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    onAddLife(cat);
                    onClose();
                  }}
                  className="flex items-center gap-2 p-2.5 rounded-xl border border-[#2F372B] bg-[#282F24] hover:bg-[#2D3628] hover:border-[#5C728E]/50 text-left transition group"
                >
                  <span className="text-base">{cat.emoji}</span>
                  <div className="min-w-0">
                    <p className="text-xs font-sans font-medium text-[#ECEFE8] truncate">
                      {cat.label}
                    </p>
                    <span className="text-[10px] font-mono tabular-nums text-[#848F7F]">
                      {cat.defaultDurationMinutes}m
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
