"use client";

import { useState, useEffect } from "react";
import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { type Task } from "@/lib/tasks/types";
import {
  type LifeCategory,
  LIFE_CATEGORIES,
  formatDuration,
  PRIORITY_BORDER_COLOR,
} from "@/lib/timeline/types";
import CustomActivityModal from "./CustomActivityModal";
import { IconClock, IconSparkles, IconPlus, IconCheck } from "@tabler/icons-react";

interface TaskBankProps {
  tasks: Task[];
  scheduledTaskIds: Set<string>;
}

type CustomLifeCategory = LifeCategory & { isCustom?: boolean };

const CUSTOM_CATEGORIES_KEY = "focura.timeline.custom_categories";

// Draggable task item in the backlog
function DraggableTask({ task, isScheduled }: { task: Task; isScheduled: boolean }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `task-${task.id}`,
    data: { type: "task", task },
    disabled: isScheduled,
  });

  const style = {
    transform: isDragging ? undefined : CSS.Translate.toString(transform),
    opacity: isDragging ? 0.35 : isScheduled ? 0.4 : 1,
    zIndex: isDragging ? 999 : undefined,
  };

  const priorityColor =
    task.priority === "critical"
      ? "bg-[#D4846A]"
      : task.priority === "high"
      ? "bg-[#C8AE7D]"
      : task.priority === "medium"
      ? "bg-[#A794C8]"
      : "bg-[#848F7F]";

  const est = task.calibrated_estimate ?? task.estimated_minutes;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={`relative rounded-xl border border-[#2F372B] bg-[#282F24]/90 p-3 select-none transition-all duration-150 ${
        isScheduled
          ? "cursor-default opacity-40 bg-[#1F241C]"
          : "cursor-grab active:cursor-grabbing hover:border-[#A794C8]/40 hover:bg-[#2D3628] hover:shadow-md"
      } ${isDragging ? "shadow-2xl border-[#A794C8] ring-1 ring-[#A794C8]/40" : ""}`}
      title={isScheduled ? "Scheduled on timeline" : "Drag to timeline"}
    >
      <div className="flex items-start gap-2.5">
        {/* Priority indicator dot */}
        <span className={`mt-1 h-2 w-2 rounded-full shrink-0 ${priorityColor}`} />

        <div className="flex-1 min-w-0">
          <p className="font-sans font-medium text-xs text-[#ECEFE8] truncate leading-snug">
            {task.title}
          </p>

          <div className="flex items-center gap-3 mt-1.5 text-[11px] text-[#B4BDB0] font-sans">
            {est ? (
              <span className="flex items-center gap-1 font-mono tabular-nums text-[10px]">
                <IconClock size={12} className="text-[#848F7F]" />
                {formatDuration(est)}
              </span>
            ) : null}

            {task.due_date && (
              <span className="text-[10px] text-[#B4BDB0] font-mono tabular-nums">
                Due {new Date(task.due_date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
              </span>
            )}

            <span className="ml-auto font-mono tabular-nums text-[10px] font-semibold text-[#C8AE7D]/90">
              +{task.xp} XP
            </span>
          </div>
        </div>
      </div>

      {isScheduled && (
        <div className="absolute inset-0 rounded-xl bg-[#161A14]/60 backdrop-blur-[0.5px] flex items-center justify-center">
          <span className="flex items-center gap-1 text-[10px] font-medium text-[#98A869] font-sans bg-[#1F241C] border border-[#2F372B] px-2.5 py-0.5 rounded-full">
            <IconCheck size={11} /> Scheduled
          </span>
        </div>
      )}
    </div>
  );
}

// Draggable life activity chip
function DraggableLifeChip({ cat }: { cat: CustomLifeCategory }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `life-${cat.id}`,
    data: { type: "life", category: cat },
  });

  const style = {
    transform: isDragging ? undefined : CSS.Translate.toString(transform),
    opacity: isDragging ? 0.35 : 1,
    zIndex: isDragging ? 999 : undefined,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className="flex items-center gap-1.5 rounded-lg border border-[#2F372B] bg-[#1F241C] px-2.5 py-1.5 text-xs font-sans font-medium text-[#B4BDB0] cursor-grab active:cursor-grabbing select-none hover:border-[#A794C8]/40 hover:text-[#ECEFE8] hover:bg-[#2D3628] transition"
      title={`Drag to schedule ${cat.label} (${formatDuration(cat.defaultDurationMinutes)})`}
    >
      <span className="text-sm select-none">{cat.emoji}</span>
      <span className="truncate">{cat.label}</span>
      <span className="text-[10px] text-[#848F7F] font-mono tabular-nums ml-0.5">
        {cat.defaultDurationMinutes}m
      </span>
    </div>
  );
}

export default function TaskBank({ tasks, scheduledTaskIds }: TaskBankProps) {
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customCategories, setCustomCategories] = useState<CustomLifeCategory[]>([]);

  // Load custom categories from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(CUSTOM_CATEGORIES_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setCustomCategories(parsed);
      }
    } catch {}
  }, []);

  const handleSaveCustom = (cat: any) => {
    const updated = [...customCategories, { ...cat, isCustom: true }];
    setCustomCategories(updated);
    try {
      localStorage.setItem(CUSTOM_CATEGORIES_KEY, JSON.stringify(updated));
    } catch {}
    setShowCustomModal(false);
  };

  const unscheduled = tasks.filter(t => !t.done && !scheduledTaskIds.has(t.id));
  const allCategories: CustomLifeCategory[] = [...LIFE_CATEGORIES, ...customCategories];

  return (
    <div className="flex flex-col h-full overflow-hidden select-none">
      {/* ── Unscheduled Tasks Header ────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-2 border-b border-[#2F372B]">
        <div className="flex items-center justify-between pb-1 select-none">
          <h3 className="text-xs font-medium text-zinc-400 font-sans flex items-center gap-1.5">
            <span>Unscheduled Tasks</span>
            <span className="text-[10px] font-mono font-medium px-1.5 py-0.2 rounded-full bg-white/[0.06] text-zinc-300">
              {unscheduled.length}
            </span>
          </h3>
        </div>

        {unscheduled.length === 0 ? (
          <div className="rounded-xl border border-[#2F372B] bg-white/[0.02] p-5 text-center space-y-1.5 my-2">
            <p className="text-xs font-medium text-zinc-300">
              Backlog Empty
            </p>
            <p className="text-[11px] text-zinc-500 font-sans">
              All active tasks are scheduled on your timeline.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {unscheduled.map(task => (
              <DraggableTask
                key={task.id}
                task={task}
                isScheduled={scheduledTaskIds.has(task.id)}
              />
            ))}
          </div>
        )}
      </div>

      {/* ── Life Activities & Routines ────────────────────────────────────── */}
      <div className="overflow-y-auto p-3.5 space-y-2.5 shrink-0" style={{ maxHeight: "42%" }}>
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-medium text-zinc-400 font-sans">
            Routines & Breaks
          </h3>
          <span className="text-[10px] text-zinc-500 font-sans">Drag to day</span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {allCategories.map(cat => (
            <DraggableLifeChip key={cat.id} cat={cat} />
          ))}
        </div>

        <button
          onClick={() => setShowCustomModal(true)}
          className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#3E4839] bg-[#1F241C] px-3 py-1.5 text-xs font-sans text-[#B4BDB0] hover:border-[#A794C8]/40 hover:text-[#D6C7EB] hover:bg-[#A794C8]/10 transition mt-1"
        >
          <IconPlus size={13} />
          <span>Add Custom Routine</span>
        </button>
      </div>

      {/* Custom Activity Modal */}
      {showCustomModal && (
        <CustomActivityModal
          onClose={() => setShowCustomModal(false)}
          onSave={handleSaveCustom}
        />
      )}
    </div>
  );
}
