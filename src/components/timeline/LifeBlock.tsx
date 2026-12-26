"use client";

import { useRef, useState, useCallback } from "react";
import { useDraggable } from "@dnd-kit/core";
import {
  type TimelineBlock,
  formatDuration,
  snapToQuarter,
} from "@/lib/timeline/types";
import { MIN_PX } from "./TimelineGrid";
import { IconCheck, IconTrash, IconDotsVertical } from "@tabler/icons-react";

interface LifeBlockProps {
  block: TimelineBlock;
  heightPx: number;
  onUpdate: (updates: Partial<TimelineBlock>) => Promise<void>;
  onDelete: () => Promise<void>;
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

export default function LifeBlock({
  block,
  heightPx,
  onUpdate,
  onDelete,
  onResizeEnd,
}: LifeBlockProps) {
  const [popoverOpen, setPopoverOpen] = useState(false);

  // Draggable support
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: block.id,
    data: { type: "block", block },
  });

  // Resize handle
  const resizeRef = useRef<HTMLDivElement>(null);
  const dragStartY = useRef(0);
  const dragStartDuration = useRef(block.planned_duration_minutes);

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
    const el = resizeRef.current?.closest(".life-block-wrapper") as HTMLElement | null;
    if (el) el.style.height = `${snapped * MIN_PX}px`;
  }, []);

  const handleResizePointerUp = useCallback(async (e: React.PointerEvent) => {
    if (!resizeRef.current?.hasPointerCapture(e.pointerId)) return;
    resizeRef.current.releasePointerCapture(e.pointerId);
    const deltaPx = e.clientY - dragStartY.current;
    const snapped = Math.max(15, snapToQuarter(dragStartDuration.current + deltaPx / MIN_PX));
    await onResizeEnd(snapped);
  }, [onResizeEnd]);

  const category = block.life_category || "";
  let accentBorder = "#06b6d4"; // Cyan default

  if (category === "sleep") {
    accentBorder = "#6366f1"; // Indigo
  } else if (
    category.includes("breakfast") ||
    category.includes("lunch") ||
    category.includes("dinner") ||
    category.includes("routine") ||
    category.includes("commute")
  ) {
    accentBorder = "#A794C8"; // Emerald
  }

  const isCompact = heightPx < 44;
  const timeRange = formatBlockTimeRange(block.start_time, block.planned_duration_minutes);

  const getStatusStyles = () => {
    if (block.status === "completed") {
      return {
        background: "rgba(255, 255, 255, 0.02)",
        border: "1px solid rgba(255, 255, 255, 0.04)",
        borderLeft: "3px solid #A794C8",
        opacity: 0.5,
      };
    }
    if (block.status === "skipped") {
      return {
        background: "rgba(0, 0, 0, 0.3)",
        border: "1px solid rgba(255, 255, 255, 0.02)",
        borderLeft: "3px solid #3f3f46",
        opacity: 0.35,
      };
    }
    return {
      background: "#282F24",
      border: "1px solid rgba(255, 255, 255, 0.06)",
      borderLeft: `3px solid ${accentBorder}`,
    };
  };

  const st = getStatusStyles();

  return (
    <div
      ref={setNodeRef}
      style={{
        ...st,
        opacity: isDragging ? 0.35 : st.opacity ?? 1,
      }}
      className="life-block-wrapper relative h-full rounded-xl select-none group transition-all duration-150 hover:shadow-lg cursor-grab active:cursor-grabbing"
      {...listeners}
      {...attributes}
      onClick={() => setPopoverOpen((p) => !p)}
    >
      <div className="flex items-center justify-between h-full px-3 py-1 overflow-hidden">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-sm shrink-0 select-none">{block.life_emoji || "🌿"}</span>
          <div className="flex flex-col justify-center min-w-0">
            <p
              className={`font-sans font-medium text-xs text-zinc-200 truncate ${
                block.status === "completed" ? "line-through text-zinc-500" : ""
              }`}
            >
              {block.life_label || "Routine Activity"}
            </p>
            {!isCompact && (
              <span className="text-[10px] font-mono text-zinc-400">
                {timeRange} • {formatDuration(block.planned_duration_minutes)}
              </span>
            )}
          </div>
        </div>

        {/* Action button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            setPopoverOpen((p) => !p);
          }}
          className="p-1 rounded text-zinc-500 hover:text-white hover:bg-white/[0.08] opacity-0 group-hover:opacity-100 transition shrink-0"
        >
          <IconDotsVertical size={13} />
        </button>
      </div>

      {/* Safe Context Menu */}
      {popoverOpen && (
        <div
          className="absolute right-2 top-2 z-50 w-40 rounded-xl border border-[#3E4839] bg-[#282F24] shadow-2xl p-1 space-y-0.5 backdrop-blur-xl animate-fade-in"
          onClick={(e) => e.stopPropagation()}
        >
          {block.status !== "completed" && (
            <button
              onClick={async () => {
                await onUpdate({ status: "completed" });
                setPopoverOpen(false);
              }}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 text-left text-xs font-sans font-medium text-emerald-400 hover:bg-emerald-500/10 rounded-lg transition"
            >
              <IconCheck size={13} />
              <span>Mark Done</span>
            </button>
          )}

          <button
            onClick={async () => {
              await onUpdate({ status: "skipped" });
              setPopoverOpen(false);
            }}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 text-left text-xs font-sans font-medium text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-200 rounded-lg transition"
          >
            <span>Skip</span>
          </button>

          <div className="h-px bg-white/[0.06] my-1" />

          <button
            onClick={async (e) => {
              e.stopPropagation();
              await onDelete();
              setPopoverOpen(false);
            }}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 text-left text-xs font-sans font-medium text-rose-400 hover:bg-rose-500/10 rounded-lg transition"
          >
            <IconTrash size={13} />
            <span>Remove</span>
          </button>
        </div>
      )}

      {/* Resize handle */}
      <div
        ref={resizeRef}
        className="absolute bottom-0 left-0 right-0 h-2.5 flex items-center justify-center cursor-ns-resize opacity-0 group-hover:opacity-100 transition-opacity z-20"
        onPointerDown={handleResizePointerDown}
        onPointerMove={handleResizePointerMove}
        onPointerUp={handleResizePointerUp}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-5 h-0.5 rounded-full bg-white/20" />
      </div>
    </div>
  );
}
