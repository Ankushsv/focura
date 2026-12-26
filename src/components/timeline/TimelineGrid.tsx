"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { useDroppable } from "@dnd-kit/core";
import { useTimer } from "@/components/providers/TimerProvider";
import {
  formatHourLabel,
  timeToMinutes,
  type TimelineBlock,
  type TimelineUserPrefs,
  type TimelineLayer,
  minutesToTime,
} from "@/lib/timeline/types";
import FocusBlock from "./FocusBlock";
import LifeBlock from "./LifeBlock";

const formatTimeMinutes = (mins: number) => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const ampm = h >= 12 ? "PM" : "AM";
  const displayH = h % 12 === 0 ? 12 : h % 12;
  const displayM = String(m).padStart(2, "0");
  return `${displayH}:${displayM} ${ampm}`;
};

// 1 hour = 80px, 15 min = 20px
export const HOUR_PX = 80;
export const MIN_PX = HOUR_PX / 60;

interface TimelineGridProps {
  blocks: TimelineBlock[];
  prefs: TimelineUserPrefs;
  layer: TimelineLayer;
  selectedDate: Date;
  onUpdateBlock: (id: string, updates: Partial<TimelineBlock>) => Promise<void>;
  onDeleteBlock: (id: string) => Promise<void>;
  onStartFocus: (block: TimelineBlock) => void;
  onCompleteBlock: (blockId: string, actualMinutes: number) => Promise<{ overflow: string[]; overrun: number }>;
  onSlotClick?: (startMinutes: number) => void;
  ghostBlock?: { startMinutes: number; durationMinutes: number; label: string } | null;
}

const TOTAL_HOURS = 24;
const HOURS = Array.from({ length: TOTAL_HOURS + 1 }, (_, i) => i);

export default function TimelineGrid({
  blocks,
  prefs,
  layer,
  selectedDate,
  onUpdateBlock,
  onDeleteBlock,
  onStartFocus,
  onCompleteBlock,
  onSlotClick,
  ghostBlock,
}: TimelineGridProps) {
  const timer = useTimer();
  const [currentMinutes, setCurrentMinutes] = useState<number | null>(null);
  const isToday = selectedDate.toDateString() === new Date().toDateString();
  const scrollRef = useRef<HTMLDivElement>(null);
  const hasScrolled = useRef(false);

  // Update "now" indicator every 30 seconds
  useEffect(() => {
    const updateNow = () => {
      const now = new Date();
      setCurrentMinutes(now.getHours() * 60 + now.getMinutes());
    };
    updateNow();
    const interval = setInterval(updateNow, 30000);
    return () => clearInterval(interval);
  }, []);

  // Scroll to current time or wake time on mount
  useEffect(() => {
    if (hasScrolled.current || !scrollRef.current) return;
    hasScrolled.current = true;
    const targetMinutes =
      isToday && currentMinutes !== null
        ? Math.max(0, currentMinutes - 60)
        : (prefs.wake_hour ?? 7) * 60;
    const scrollTop = targetMinutes * MIN_PX - 40;
    scrollRef.current.scrollTop = Math.max(0, scrollTop);
  }, [isToday, currentMinutes, prefs.wake_hour]);

  const { setNodeRef: setDropRef } = useDroppable({ id: "timeline-grid" });

  const totalHeight = TOTAL_HOURS * HOUR_PX;

  const filteredBlocks = blocks.filter((b) => {
    if (layer === "plan") return b.layer === "plan" || !b.layer;
    if (layer === "actual") {
      return (
        b.layer === "actual" ||
        b.status === "completed" ||
        b.status === "overran" ||
        b.status === "active"
      );
    }
    return true; // "both"
  });

  // Live projection of running or paused timer session with strict single block guarantee
  const displayBlocks = React.useMemo(() => {
    if (!isToday || (timer.stage !== "session" && timer.stage !== "entrance")) {
      return filteredBlocks;
    }

    // 1. Check if an active block already exists in filteredBlocks
    const existingActiveIdx = filteredBlocks.findIndex(
      (b) =>
        (Boolean(timer.activeBlockId) && b.id === timer.activeBlockId) ||
        b.status === "active"
    );

    if (existingActiveIdx !== -1) {
      return filteredBlocks.map((b, i) =>
        i === existingActiveIdx
          ? {
              ...b,
              status: "active" as const,
              task_title: b.task_title || (timer.taskId && b.task_id === timer.taskId ? timer.taskTitle : b.task_title),
            }
          : b
      );
    }

    // 2. Check if a planned block for this taskId exists to transform into active
    const plannedIdx = timer.taskId
      ? filteredBlocks.findIndex((b) => b.task_id === timer.taskId && b.status === "planned")
      : -1;

    if (plannedIdx !== -1) {
      return filteredBlocks.map((b, i) =>
        i === plannedIdx
          ? {
              ...b,
              status: "active" as const,
              task_title: b.task_title || timer.taskTitle,
            }
          : b
      );
    }

    // 3. Otherwise, synthesize a single live projection block at start time
    const startMins = timer.sessionStartTime
      ? (() => {
          const d = new Date(timer.sessionStartTime);
          return d.getHours() * 60 + d.getMinutes();
        })()
      : (currentMinutes ?? (new Date().getHours() * 60 + new Date().getMinutes()));

    const activeProjectedBlock: TimelineBlock = {
      id: timer.activeBlockId || "active-timer-session",
      user_id: "local_user",
      date: new Date().toLocaleDateString("sv-SE"),
      block_type: "focus",
      task_id: timer.taskId || null,
      task_title: timer.taskTitle || "Focus Session",
      start_time: minutesToTime(startMins),
      planned_duration_minutes: timer.minutes,
      actual_duration_minutes: Math.max(1, Math.ceil(timer.elapsed / 60)),
      status: "active",
      layer: "plan",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    return [...filteredBlocks, activeProjectedBlock].sort((a, b) =>
      a.start_time.localeCompare(b.start_time)
    );
  }, [
    filteredBlocks,
    isToday,
    timer.stage,
    timer.activeBlockId,
    timer.taskId,
    timer.taskTitle,
    timer.sessionStartTime,
    timer.minutes,
    timer.elapsed,
    currentMinutes,
  ]);

  const wake = prefs.wake_hour ?? 7;
  const sleep = prefs.sleep_hour ?? 23;

  // Click on empty timeline grid to create block at clicked time
  const handleGridClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!onSlotClick) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relativeY = e.clientY - rect.top;
    const rawMinutes = relativeY / MIN_PX;
    // Snap to nearest 15-minute slot
    const snappedMinutes = Math.floor(rawMinutes / 15) * 15;
    onSlotClick(Math.max(0, Math.min(24 * 60 - 30, snappedMinutes)));
  };

  return (
    <div
      ref={(node) => {
        (scrollRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
        setDropRef(node);
      }}
      id="timeline-scroll-container"
      className="flex-1 overflow-y-auto relative bg-[#161A14]"
      style={{ height: "100%" }}
    >
      <div
        className="relative mx-auto w-full max-w-4xl px-4 select-none"
        style={{ height: `${totalHeight}px`, minWidth: "340px" }}
        onDoubleClick={handleGridClick}
      >
        {/* ── Vertical axis line ─────────────────────────────── */}
        <div
          className="absolute left-16 top-0 bottom-0 border-l pointer-events-none"
          style={{ borderColor: "rgba(255,255,255,0.06)" }}
        />

        {/* ── Rest / Night Windows (Subtle dark tint) ─────────── */}
        {[
          { start: 0, end: wake },
          { start: sleep, end: 24 },
        ].map(({ start, end }, idx) => {
          if (end <= start) return null;
          return (
            <div
              key={idx}
              className="absolute left-16 right-0 pointer-events-none bg-zinc-950/40 border-l border-white/[0.03]"
              style={{
                top: `${start * HOUR_PX}px`,
                height: `${(end - start) * HOUR_PX}px`,
              }}
            >
              <div className="flex items-center gap-2 p-3 text-[10px] text-zinc-600 font-sans">
                <span>Rest Window</span>
              </div>
            </div>
          );
        })}

        {/* ── Wake & Sleep Reference Lines ────────────────────── */}
        <div
          className="absolute left-16 right-0 pointer-events-none flex items-center z-10"
          style={{ top: `${wake * HOUR_PX}px`, transform: "translateY(-50%)" }}
        >
          <div className="h-px flex-1 border-t border-dashed border-[#A794C8]/25" />
          <span className="text-[10px] font-sans font-medium text-[#98A869]/80 bg-[#1F241C] px-2 py-0.5 border border-[#5C728E]/25 rounded-md shadow-sm ml-2">
            Wake • {wake}:00 AM
          </span>
        </div>

        <div
          className="absolute left-16 right-0 pointer-events-none flex items-center z-10"
          style={{ top: `${sleep * HOUR_PX}px`, transform: "translateY(-50%)" }}
        >
          <div className="h-px flex-1 border-t border-dashed border-[#5C728E]/25" />
          <span className="text-[10px] font-sans font-medium text-[#98A869]/80 bg-[#1F241C] px-2 py-0.5 border border-[#5C728E]/25 rounded-md shadow-sm ml-2">
            Sleep • {sleep > 12 ? sleep - 12 : sleep}:00 PM
          </span>
        </div>

        {/* ── Hour grid lines ─────────────────────────────────── */}
        {HOURS.map((h) => (
          <div
            key={h}
            className="absolute left-0 right-0 flex items-start pointer-events-none"
            style={{ top: `${h * HOUR_PX}px` }}
          >
            {/* Time label */}
            <div
              className="w-16 shrink-0 pr-3 text-right select-none"
              style={{ marginTop: "-9px" }}
            >
              <span className="font-mono text-[10px] font-medium text-zinc-500">
                {h < 24 ? formatHourLabel(h) : ""}
              </span>
            </div>

            {/* Solid hour line */}
            <div
              className="flex-1 border-t"
              style={{ borderColor: "rgba(255,255,255,0.04)" }}
            />

            {/* 15-min subtle tick markers */}
            {h < 24 &&
              [15, 30, 45].map((offset) => (
                <div
                  key={`${h}-${offset}`}
                  className="absolute left-16 h-1 w-1 rounded-full bg-white/[0.08] -ml-[2px] pointer-events-none"
                  style={{ top: `${offset * MIN_PX}px` }}
                />
              ))}
          </div>
        ))}

        {/* ── 30-min subtle dashed lines ──────────────────────── */}
        {Array.from({ length: TOTAL_HOURS }, (_, h) => (
          <div
            key={`half-${h}`}
            className="absolute left-16 right-0 pointer-events-none"
            style={{
              top: `${h * HOUR_PX + HOUR_PX / 2}px`,
              borderTop: "1px dashed rgba(255,255,255,0.025)",
            }}
          />
        ))}

        {/* ── Timeline Blocks Canvas ─────────────────────────── */}
        <div className="absolute left-16 right-2 top-0">
          {displayBlocks.map((block) => {
            const startMins = timeToMinutes(block.start_time);
            const topPx = startMins * MIN_PX;

            // Live duration stretch if currently active
            const isActive =
              (timer.activeBlockId === block.id ||
                (timer.taskId && block.task_id === timer.taskId) ||
                block.id === "active-timer-session") &&
              (block.status === "active" || timer.stage === "session");

            const elapsedMinutes = Math.max(0, Math.ceil(timer.elapsed / 60));
            const duration = isActive
              ? Math.max(block.planned_duration_minutes, elapsedMinutes)
              : (block.actual_duration_minutes || block.planned_duration_minutes);

            const heightPx = Math.max(26, duration * MIN_PX);
            const opacity = layer === "both" && block.layer === "plan" ? 0.7 : 1;

            return (
              <div
                key={block.id}
                className="absolute left-0 right-0 z-10"
                style={{ top: `${topPx}px`, height: `${heightPx}px`, opacity }}
              >
                {block.block_type === "focus" ? (
                  <FocusBlock
                    block={block}
                    heightPx={heightPx}
                    onUpdate={(updates) => onUpdateBlock(block.id, updates)}
                    onDelete={() => onDeleteBlock(block.id)}
                    onStart={() => onStartFocus(block)}
                    onComplete={async (actualMinutes) => {
                      if (isActive) {
                        timer.transitionToComplete(actualMinutes * 60);
                      }
                      return await onCompleteBlock(block.id, actualMinutes);
                    }}
                    onResizeEnd={(newDuration) =>
                      onUpdateBlock(block.id, { planned_duration_minutes: newDuration })
                    }
                  />
                ) : (
                  <LifeBlock
                    block={block}
                    heightPx={heightPx}
                    onUpdate={(updates) => onUpdateBlock(block.id, updates)}
                    onDelete={() => onDeleteBlock(block.id)}
                    onResizeEnd={(newDuration) =>
                      onUpdateBlock(block.id, { planned_duration_minutes: newDuration })
                    }
                  />
                )}
              </div>
            );
          })}

          {/* ── Drag Ghost Preview ─────────────────────────────── */}
          {ghostBlock && (
            <div
              className="absolute left-0 right-0 rounded-xl border border-[#A794C8]/50 bg-[#A794C8]/15 flex items-center px-4 pointer-events-none z-20 backdrop-blur-sm"
              style={{
                top: `${ghostBlock.startMinutes * MIN_PX}px`,
                height: `${Math.max(22, ghostBlock.durationMinutes * MIN_PX)}px`,
              }}
            >
              <span className="text-xs font-sans font-medium text-[#D6C7EB] truncate">
                {ghostBlock.label}
              </span>
            </div>
          )}
        </div>

        {/* ── Clean Precision Current Time Marker (Today Only) ── */}
        {isToday && currentMinutes !== null && (
          <div
            className="absolute left-0 right-0 flex items-center pointer-events-none z-30"
            style={{
              top: `${currentMinutes * MIN_PX}px`,
              transform: "translateY(-50%)",
            }}
          >
            {/* Timestamp Badge */}
            <div className="w-16 pr-2.5 text-right flex justify-end">
              <span className="bg-[#D4846A] text-[#161A14] text-[10px] font-mono tabular-nums font-semibold px-1.5 py-0.5 rounded shadow-sm">
                {formatTimeMinutes(currentMinutes)}
              </span>
            </div>

            {/* Razor Line & Dot */}
            <div className="flex-1 flex items-center relative">
              <div className="h-[1.5px] flex-1 bg-[#D4846A]/80" />
              <div className="absolute left-0 -ml-1 h-2 w-2 rounded-full bg-[#D4846A] shadow-[0_0_6px_#D4846A]" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
