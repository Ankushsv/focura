"use client";

import React, { useState, useRef, useEffect } from "react";
import { IconArrowsMaximize, IconX } from "@tabler/icons-react";

interface DraggableFloatingWidgetProps {
  id: string;
  icon: React.ReactNode;
  label: string;
  badge?: number | string | null;
  glowColor?: string;
  borderColor?: string;
  defaultPosition: { x: number; y: number };
  children: React.ReactNode;
  onDock: () => void;
  activePulse?: boolean;
}

export default function DraggableFloatingWidget({
  id,
  icon,
  label,
  badge,
  glowColor = "rgba(167, 148, 200, 0.28)",
  borderColor = "#3E4839",
  defaultPosition,
  children,
  onDock,
  activePulse = false,
}: DraggableFloatingWidgetProps) {
  const [position, setPosition] = useState<{ x: number; y: number }>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem(`focura.float.${id}`);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (typeof parsed.x === "number" && typeof parsed.y === "number") {
            return parsed;
          }
        }
      } catch {}
    }
    return defaultPosition;
  });

  const [isOpen, setIsOpen] = useState(false);
  const isDraggingRef = useRef(false);
  const dragStartRef = useRef<{ startX: number; startY: number; originX: number; originY: number }>({
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
  });

  const handlePointerDown = (e: React.PointerEvent) => {
    // Only drag with primary mouse button
    if (e.button !== 0) return;
    isDraggingRef.current = false;
    dragStartRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: position.x,
      originY: position.y,
    };

    const handlePointerMove = (moveEvt: PointerEvent) => {
      const dx = moveEvt.clientX - dragStartRef.current.startX;
      const dy = moveEvt.clientY - dragStartRef.current.startY;

      if (Math.hypot(dx, dy) > 5) {
        isDraggingRef.current = true;
      }

      if (isDraggingRef.current) {
        const maxX = typeof window !== "undefined" ? window.innerWidth - 56 : 1000;
        const maxY = typeof window !== "undefined" ? window.innerHeight - 56 : 800;
        const newX = Math.max(12, Math.min(maxX, dragStartRef.current.originX + dx));
        const newY = Math.max(12, Math.min(maxY, dragStartRef.current.originY + dy));
        setPosition({ x: newX, y: newY });
      }
    };

    const handlePointerUp = () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);

      if (isDraggingRef.current) {
        try {
          localStorage.setItem(`focura.float.${id}`, JSON.stringify(position));
        } catch {}
      } else {
        // Simple click/tap: toggle popup
        setIsOpen((prev) => !prev);
      }
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
  };

  // Determine popup placement (left or right, top or bottom) based on screen position
  const isRightHalf = typeof window !== "undefined" && position.x > window.innerWidth / 2;
  const isBottomHalf = typeof window !== "undefined" && position.y > window.innerHeight / 2;

  return (
    <div
      className="fixed z-40 select-none touch-none"
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
      }}
    >
      {/* ── Floating Draggable Icon ── */}
      <div
        onPointerDown={handlePointerDown}
        title={`${label} (Drag anywhere, Click to open)`}
        className="group relative flex h-12 w-12 cursor-grab active:cursor-grabbing items-center justify-center rounded-2xl border bg-[#1F241C]/95 backdrop-blur-xl shadow-2xl transition-transform hover:scale-105 active:scale-95"
        style={{
          borderColor,
          boxShadow: `0 8px 24px -4px ${glowColor}, 0 0 0 1px rgba(255, 255, 255, 0.08)`,
        }}
      >
        {/* Active Pulse Animation */}
        {activePulse && (
          <span
            className="absolute -inset-1 rounded-2xl opacity-75  pointer-events-none"
            style={{ background: glowColor }}
          />
        )}

        {/* Icon */}
        <div className="relative z-10">{icon}</div>

        {/* Badge (e.g. Parked Thoughts count) */}
        {badge !== undefined && badge !== null && Number(badge) > 0 && (
          <span className="absolute -top-1.5 -right-1.5 z-20 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#A794C8] px-1 text-[9px] font-mono font-bold text-[#161A14] shadow-md tabular-nums">
            {badge}
          </span>
        )}

        {/* Hover Hint */}
        <div className="pointer-events-none absolute left-1/2 -bottom-6 -translate-x-1/2 whitespace-nowrap rounded bg-[#161A14] border border-[#2F372B] px-1.5 py-0.5 text-[9px] font-mono text-[#B4BDB0] opacity-0 group-hover:opacity-100 transition-opacity">
          {label}
        </div>
      </div>

      {/* ── Expandable Floating Content Popup ── */}
      {isOpen && (
        <div
          className={`absolute z-50 w-80 sm:w-88 rounded-2xl border border-[#3E4839] bg-[#1F241C]/98 backdrop-blur-2xl p-3.5 shadow-2xl space-y-2 animate-scale-in select-none ${
            isRightHalf ? "right-0" : "left-0"
          } ${isBottomHalf ? "bottom-full mb-2.5" : "top-full mt-2.5"}`}
          style={{
            boxShadow: `0 20px 40px -10px rgba(0, 0, 0, 0.8), 0 0 24px -8px ${glowColor}`,
          }}
        >
          {/* Top Bar of Floating Card */}
          <div className="flex items-center justify-between border-b border-[#2F372B] pb-2">
            <div className="flex items-center gap-1.5">
              <span className="text-xs">{icon}</span>
              <span className="text-xs font-bold text-[#ECEFE8] font-display">{label}</span>
            </div>

            <div className="flex items-center gap-1">
              {/* Dock button (restores to main layout) */}
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onDock();
                }}
                title="Dock back into side panel"
                className="flex items-center gap-1 rounded-md bg-[#282F24] hover:bg-[#2D3628] border border-[#2F372B] px-2 py-0.5 text-[10px] font-mono text-[#B4BDB0] hover:text-[#ECEFE8] transition"
              >
                <IconArrowsMaximize size={10} />
                <span>Dock</span>
              </button>

              {/* Close popup (keeps icon floating) */}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Collapse"
                className="rounded-md p-1 text-[#848F7F] hover:text-[#ECEFE8] hover:bg-[#282F24] transition"
              >
                <IconX size={12} />
              </button>
            </div>
          </div>

          {/* Body Content */}
          <div className="pt-1">{children}</div>
        </div>
      )}
    </div>
  );
}
