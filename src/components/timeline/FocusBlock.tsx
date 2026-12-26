"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useDraggable } from "@dnd-kit/core";
import {
  type TimelineBlock,
  formatDuration,
  snapToQuarter,
} from "@/lib/timeline/types";
import { MIN_PX } from "./TimelineGrid";
import { useTimer } from "@/components/providers/TimerProvider";
import { useTasks } from "@/hooks/useTasks";
import {
  IconPlayerPlay,
  IconPlayerPause,
  IconCheck,
  IconTrash,
  IconDotsVertical,
  IconExternalLink,
} from "@tabler/icons-react";

interface FocusBlockProps {
  block: TimelineBlock;
  heightPx: number;
  onUpdate: (updates: Partial<TimelineBlock>) => Promise<void>;
  onDelete: () => Promise<void>;
  onStart: () => void;
  onComplete: (actualMinutes: number) => Promise<{ overflow: string[]; overrun: number }>;
  onResizeEnd: (newDurationMinutes: number) => Promise<void>;
}

const formatBlockTimeRange = (startTimeStr: string, durationMinutes: number) => {
  if (!startTimeStr) return "";
  const [h, m] = startTimeStr.split(":").map(Number);
  const startMins = h * 60 + m;
  const endMins = startMins + durationMinutes;

  const formatClock = (mins: number) => {
    const hh = Math.floor(mins / 60) % 24;
    const mm = mins % 60;
    const ampm = hh >= 12 ? "pm" : "am";
    const displayH = hh % 12 === 0 ? 12 : hh % 12;
    const displayM = String(mm).padStart(2, "0");
    return `${displayH}:${displayM}${ampm}`;
  };

  return `${formatClock(startMins)} – ${formatClock(endMins)}`;
};

export default function FocusBlock({
  block,
  heightPx,
  onUpdate,
  onDelete,
  onStart,
  onComplete,
  onResizeEnd,
}: FocusBlockProps) {
  const router = useRouter();
  const timer = useTimer();
  const { tasks } = useTasks();
  const matchedTask = tasks.find((t) => t.id === block.task_id);
  const priority = (block as any).task_priority || matchedTask?.priority || "medium";
  const [popoverOpen, setPopoverOpen] = useState(false);

  // Active & Paused precision detection
  const isActive =
    (timer.activeBlockId === block.id ||
      (timer.taskId && block.task_id === timer.taskId) ||
      block.id === "active-timer-session") &&
    (block.status === "active" || timer.stage === "session");

  const isPaused = isActive && timer.stage === "session" && !timer.running;
  const isRunning = isActive && timer.stage === "session" && timer.running;
  const currentElapsed = isActive ? timer.elapsed : 0;
  const sessionProgress = Math.min(
    100,
    (currentElapsed / Math.max(1, block.planned_duration_minutes * 60)) * 100
  );

  // Draggable support to move block across timeline (disabled while actively in focus)
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: block.id,
    data: { type: "block", block },
    disabled: isActive,
  });

  // Resize handle
  const resizeRef = useRef<HTMLDivElement>(null);
  const dragStartY = useRef<number>(0);
  const dragStartDuration = useRef<number>(block.planned_duration_minutes);

  const handleResizePointerDown = useCallback((e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    dragStartY.current = e.clientY;
    dragStartDuration.current = block.planned_duration_minutes;
    resizeRef.current?.setPointerCapture(e.pointerId);
  }, [block.planned_duration_minutes]);

  const handleResizePointerMove = useCallback((e: React.PointerEvent) => {
    if (!resizeRef.current?.hasPointerCapture(e.pointerId)) return;
    const deltaPx = e.clientY - dragStartY.current;
    const snapped = Math.max(15, snapToQuarter(dragStartDuration.current + deltaPx / MIN_PX));
    const el = resizeRef.current?.closest(".focus-block-wrapper") as HTMLElement | null;
    if (el) el.style.height = `${snapped * MIN_PX}px`;
  }, []);

  const handleResizePointerUp = useCallback(async (e: React.PointerEvent) => {
    if (!resizeRef.current?.hasPointerCapture(e.pointerId)) return;
    resizeRef.current.releasePointerCapture(e.pointerId);
    const deltaPx = e.clientY - dragStartY.current;
    const snapped = Math.max(15, snapToQuarter(dragStartDuration.current + deltaPx / MIN_PX));
    await onResizeEnd(snapped);
  }, [onResizeEnd]);

  // Priority color accents
  const priorityBorder =
    priority === "critical"
      ? "#D4846A"
      : priority === "high"
      ? "#C8AE7D"
      : priority === "medium"
      ? "#A794C8"
      : "#848F7F";

  const getStatusStyles = () => {
    if (isPaused) {
      return {
        background: "rgba(200, 174, 125, 0.08)",
        border: "1.5px dashed rgba(200, 174, 125, 0.55)",
        borderLeft: "3.5px solid #C8AE7D",
        boxShadow: "0 4px 20px rgba(200, 174, 125, 0.12)",
      };
    }
    if (isActive) {
      return {
        background: "rgba(167, 148, 200, 0.12)",
        border: "1px solid rgba(167, 148, 200, 0.55)",
        borderLeft: `3.5px solid ${priorityBorder}`,
        boxShadow: "0 4px 20px rgba(167, 148, 200, 0.18)",
      };
    }
    if (block.status === "completed") {
      return {
        background: "rgba(255, 255, 255, 0.02)",
        border: "1px solid rgba(255, 255, 255, 0.04)",
        borderLeft: "3.5px solid #A794C8",
        opacity: 0.55,
      };
    }
    if (block.status === "skipped") {
      return {
        background: "rgba(0, 0, 0, 0.3)",
        border: "1px solid rgba(255, 255, 255, 0.02)",
        borderLeft: "3.5px solid #3f3f46",
        opacity: 0.35,
      };
    }
    return {
      background: "#282F24",
      border: "1px solid rgba(255, 255, 255, 0.08)",
      borderLeft: `3.5px solid ${priorityBorder}`,
    };
  };

  const st = getStatusStyles();
  const title = (block as any).task_title || matchedTask?.title || "Focus Mission";
  const timeRange = formatBlockTimeRange(block.start_time, block.planned_duration_minutes);
  const isCompact = heightPx < 48;

  return (
    <div
      ref={setNodeRef}
      style={{
        ...st,
        opacity: isDragging ? 0.35 : st.opacity ?? 1,
      }}
      className={`focus-block-wrapper relative h-full rounded-xl select-none group transition-all duration-150 hover:shadow-lg ${
        isActive ? "cursor-default" : "cursor-grab active:cursor-grabbing"
      }`}
      {...listeners}
      {...attributes}
      onClick={() => setPopoverOpen((p) => !p)}
    >
      {/* Active progress indicator bar */}
      {isActive && (
        <div
          className={`absolute left-0 bottom-0 h-1 transition-all duration-1000 rounded-b-xl ${
            isPaused
              ? "bg-[#C8AE7D]"
              : "bg-[#A794C8] shadow-[0_0_8px_rgba(167,148,200,0.6)]"
          }`}
          style={{ width: `${sessionProgress}%` }}
        />
      )}

      {/* Main card content */}
      <div className="flex flex-col justify-center h-full px-3 py-1.5 overflow-hidden">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className="h-1.5 w-1.5 rounded-full shrink-0"
              style={{
                backgroundColor: isPaused ? "#C8AE7D" : priorityBorder,
              }}
            />
            <p
              className={`font-sans font-medium text-xs text-zinc-100 truncate ${
                block.status === "completed" ? "line-through text-zinc-500" : ""
              }`}
            >
              {title}
            </p>
          </div>

          {/* Quick Actions / Hover Pill */}
          <div className="flex items-center gap-1 shrink-0">
            {/* If Paused: Quick Resume Pill */}
            {isPaused && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  timer.setRunning(true);
                }}
                className="flex items-center gap-1 px-2.5 py-0.5 rounded bg-[#C8AE7D] text-[#161A14] text-[10px] font-semibold font-sans hover:bg-[#C8AE7D]/90 transition shadow-sm"
                title="Resume focus session"
              >
                <IconPlayerPlay size={10} className="fill-current" />
                <span>Resume</span>
              </button>
            )}

            {/* If Running: Quick Pause & Finish Pills */}
            {isRunning && (
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    timer.setRunning(false);
                  }}
                  className="flex items-center gap-1 px-2 py-0.5 rounded bg-[#282F24] hover:bg-[#2D3628] border border-[#3E4839] text-[#ECEFE8] text-[10px] font-medium font-sans transition shadow-sm"
                  title="Pause focus session"
                >
                  <IconPlayerPause size={10} />
                  <span>Pause</span>
                </button>
                <button
                  onClick={async (e) => {
                    e.stopPropagation();
                    const actualMinutes = Math.max(1, Math.ceil(currentElapsed / 60));
                    await onComplete(actualMinutes);
                  }}
                  className="flex items-center gap-1 px-2 py-0.5 rounded bg-[#98A869]/20 hover:bg-[#98A869]/30 border border-[#98A869]/30 text-[#98A869] text-[10px] font-medium font-sans transition"
                  title="Complete session early"
                >
                  <IconCheck size={10} />
                  <span>Finish</span>
                </button>
              </div>
            )}

            {/* If Planned: Start Button */}
            {!isActive && block.status === "planned" && (
              <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onStart();
                  }}
                  className="flex items-center gap-1 px-2 py-0.5 rounded bg-[#A794C8] text-[#161A14] text-[10px] font-medium font-sans hover:bg-[#B8A6D9] transition shadow-sm"
                  title="Start focus timer"
                >
                  <IconPlayerPlay size={10} />
                  <span>Start</span>
                </button>
              </div>
            )}

            {/* Open full Timer page button if active */}
            {isActive && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  router.push("/app/timer");
                }}
                className="p-1 rounded text-[#B4BDB0] hover:text-[#ECEFE8] hover:bg-[#2D3628] transition"
                title="Open full timer page"
              >
                <IconExternalLink size={12} />
              </button>
            )}

            {/* Dots Menu */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                setPopoverOpen((p) => !p);
              }}
              className="p-1 rounded text-[#B4BDB0] hover:text-[#ECEFE8] hover:bg-[#2D3628] transition"
            >
              <IconDotsVertical size={13} />
            </button>
          </div>
        </div>

        {/* Subtitle with exact time range and duration */}
        {!isCompact && (
          <div className="flex items-center gap-2 mt-0.5 text-[10px] font-mono text-zinc-400">
            <span>{timeRange}</span>
            <span className="text-zinc-600">•</span>
            <span>{formatDuration(block.planned_duration_minutes)}</span>

            {/* Live Status Indicators */}
            {isPaused && (
              <span className="flex items-center gap-1 text-[#C8AE7D] font-sans font-medium ml-auto bg-[#C8AE7D]/10 px-1.5 py-0.2 rounded border border-[#C8AE7D]/20">
                <span className="h-1.5 w-1.5 rounded-full bg-[#C8AE7D]" />
                Paused • {Math.floor(currentElapsed / 60)}m
              </span>
            )}

            {isRunning && (
              <span className="flex items-center gap-1 text-[#D6C7EB] font-sans font-medium ml-auto bg-[#A794C8]/10 px-1.5 py-0.2 rounded border border-[#A794C8]/20">
                <span className="h-1.5 w-1.5 rounded-full bg-[#98A869]" />
                Focusing • {Math.floor(currentElapsed / 60)}m
              </span>
            )}
          </div>
        )}
      </div>

      {/* Safe Context Menu */}
      {popoverOpen && (
        <div
          className="absolute right-2 top-2 z-50 w-44 rounded-xl border border-[#3E4839] bg-[#282F24] shadow-2xl p-1 space-y-0.5 backdrop-blur-xl animate-fade-in"
          onClick={(e) => e.stopPropagation()}
        >
          {!isActive && block.status === "planned" && (
            <button
              onClick={() => {
                onStart();
                setPopoverOpen(false);
              }}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 text-left text-xs font-sans font-medium text-[#ECEFE8] hover:bg-[#2D3628] rounded-lg transition"
            >
              <IconPlayerPlay size={13} className="text-[#A794C8]" />
              <span>Start Timer</span>
            </button>
          )}

          {isActive && (
            <>
              {isRunning ? (
                <button
                  onClick={() => {
                    timer.setRunning(false);
                    setPopoverOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 text-left text-xs font-sans font-medium text-[#C8AE7D] hover:bg-[#C8AE7D]/10 rounded-lg transition"
                >
                  <IconPlayerPause size={13} />
                  <span>Pause Timer</span>
                </button>
              ) : (
                <button
                  onClick={() => {
                    timer.setRunning(true);
                    setPopoverOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 text-left text-xs font-sans font-medium text-[#98A869] hover:bg-[#98A869]/10 rounded-lg transition"
                >
                  <IconPlayerPlay size={13} />
                  <span>Resume Timer</span>
                </button>
              )}

              <button
                onClick={() => {
                  router.push("/app/timer");
                  setPopoverOpen(false);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 text-left text-xs font-sans font-medium text-[#ECEFE8] hover:bg-[#2D3628] rounded-lg transition"
              >
                <IconExternalLink size={13} className="text-[#A794C8]" />
                <span>Go to Timer Page</span>
              </button>

              <button
                onClick={async () => {
                  const actualMinutes = Math.max(1, Math.ceil(currentElapsed / 60));
                  await onComplete(actualMinutes);
                  setPopoverOpen(false);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 text-left text-xs font-sans font-medium text-[#98A869] hover:bg-[#98A869]/10 rounded-lg transition"
              >
                <IconCheck size={13} />
                <span>Mark Completed</span>
              </button>
            </>
          )}

          <button
            onClick={async () => {
              await onUpdate({ status: "skipped" });
              setPopoverOpen(false);
            }}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 text-left text-xs font-sans font-medium text-[#B4BDB0] hover:bg-[#2D3628] hover:text-[#ECEFE8] rounded-lg transition"
          >
            <span>Skip Session</span>
          </button>

          <div className="h-px bg-[#2F372B] my-1" />

          <button
            onClick={async (e) => {
              e.stopPropagation();
              await onDelete();
              setPopoverOpen(false);
            }}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 text-left text-xs font-sans font-medium text-[#D4846A] hover:bg-[#D4846A]/10 rounded-lg transition"
          >
            <IconTrash size={13} />
            <span>Remove</span>
          </button>
        </div>
      )}

      {/* Resize drag handle at bottom edge (disabled while active) */}
      {!isActive && (
        <div
          ref={resizeRef}
          className="absolute bottom-0 left-0 right-0 h-2.5 flex items-center justify-center cursor-ns-resize opacity-0 group-hover:opacity-100 transition-opacity z-20"
          onPointerDown={handleResizePointerDown}
          onPointerMove={handleResizePointerMove}
          onPointerUp={handleResizePointerUp}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="w-6 h-0.5 rounded-full bg-white/30" />
        </div>
      )}
    </div>
  );
}
