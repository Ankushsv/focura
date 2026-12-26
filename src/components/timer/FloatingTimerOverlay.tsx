"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useTimer } from "@/components/providers/TimerProvider";
import { phaseFor } from "@/lib/timer/phases";
import { sound } from "@/lib/timer/sound";
import { audioEngine } from "@/lib/music/audioEngine";
import Mascot from "@/components/pet/Mascot";

const fmt = (s: number) => {
  const m = Math.floor(s / 60);
  const sec = Math.max(0, s) % 60;
  return `${m}:${String(sec).padStart(2, "0")}`;
};

export default function FloatingTimerOverlay() {
  const router = useRouter();
  const pathname = usePathname();
  const {
    minimized,
    running,
    stage,
    progress,
    remaining,
    isBreakMode,
    breakElapsed,
    breakDuration,
    taskTitle,
    setMinimized,
    broadcastProgress,
    isLoaded,
    guard,
    setGuard,
    setRunning,
  } = useTimer();

  const progressPercent = isBreakMode
    ? (breakElapsed / breakDuration) * 100
    : progress;
  const phase = phaseFor(progressPercent);
  const color = isBreakMode ? "#A794C8" : phase.glow;
  const timeLeft = isBreakMode ? breakDuration - breakElapsed : remaining;

  // Rectangular width & proportional height state
  const [width, setWidth] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("focura.floating_overlay.custom_width");
      if (saved) {
        const parsed = parseInt(saved, 10);
        if (!isNaN(parsed) && parsed >= 160 && parsed <= 460) return parsed;
      }
    }
    return 210; // Compact, unobtrusive default HUD width
  });

  const height = Math.round(width * 0.305);

  const [isResizing, setIsResizing] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const resizeStart = useRef({ startX: 0, startWidth: 210 });

  // ResizeObserver on card container
  const cardRef = useRef<HTMLDivElement>(null);
  const [cardDim, setCardDim] = useState({ width: 210, height: 64 });

  useEffect(() => {
    if (!cardRef.current) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: w, height: h } = entry.contentRect;
        if (w > 0 && h > 0) {
          setCardDim({ width: Math.round(w), height: Math.round(h) });
        }
      }
    });
    ro.observe(cardRef.current);
    return () => ro.disconnect();
  }, []);

  // Draggable position state: Default to TOP-RIGHT corner
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef({ mx: 0, my: 0, ox: 0, oy: 0 });

  useEffect(() => {
    setPos({
      x: window.innerWidth - (width + 24),
      y: 48, // Top-right corner!
    });
  }, []);

  const changeWidth = (targetWidth: number) => {
    const clamped = Math.max(160, Math.min(460, Math.round(targetWidth)));
    setWidth(clamped);
    if (typeof window !== "undefined") {
      localStorage.setItem("focura.floating_overlay.custom_width", String(clamped));
    }
    const currentHeight = Math.round(clamped * 0.32);
    setPos((prev) => ({
      x: Math.max(8, Math.min(window.innerWidth - clamped - 8, prev.x)),
      y: Math.max(8, Math.min(window.innerHeight - currentHeight - 8, prev.y)),
    }));
  };

  const onResizeMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsResizing(true);
    resizeStart.current = { startX: e.clientX, startWidth: width };

    const onMove = (moveEv: MouseEvent) => {
      const dx = moveEv.clientX - resizeStart.current.startX;
      changeWidth(resizeStart.current.startWidth + dx);
    };

    const onUp = () => {
      setIsResizing(false);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  const onMouseDown = useCallback(
    (e: React.MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("button") || target.closest("[data-no-drag]")) return;
      e.preventDefault();
      setDragging(true);
      dragStart.current = { mx: e.clientX, my: e.clientY, ox: pos.x, oy: pos.y };
    },
    [pos]
  );

  const rafDragRef = useRef<number | null>(null);

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: MouseEvent) => {
      const dx = e.clientX - dragStart.current.mx;
      const dy = e.clientY - dragStart.current.my;
      if (rafDragRef.current) cancelAnimationFrame(rafDragRef.current);
      rafDragRef.current = requestAnimationFrame(() => {
        setPos({
          x: Math.max(8, Math.min(window.innerWidth - width - 8, dragStart.current.ox + dx)),
          y: Math.max(8, Math.min(window.innerHeight - height - 8, dragStart.current.oy + dy)),
        });
      });
    };
    const onUp = () => {
      setDragging(false);
      if (rafDragRef.current) cancelAnimationFrame(rafDragRef.current);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      if (rafDragRef.current) cancelAnimationFrame(rafDragRef.current);
    };
  }, [dragging, width, height]);

  // Touch support
  const onTouchStart = useCallback(
    (e: React.TouchEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("button") || target.closest("[data-no-drag]")) return;
      const t = e.touches[0];
      setDragging(true);
      dragStart.current = { mx: t.clientX, my: t.clientY, ox: pos.x, oy: pos.y };
    },
    [pos]
  );

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: TouchEvent) => {
      const t = e.touches[0];
      const dx = t.clientX - dragStart.current.mx;
      const dy = t.clientY - dragStart.current.my;
      if (rafDragRef.current) cancelAnimationFrame(rafDragRef.current);
      rafDragRef.current = requestAnimationFrame(() => {
        setPos({
          x: Math.max(8, Math.min(window.innerWidth - width - 8, dragStart.current.ox + dx)),
          y: Math.max(8, Math.min(window.innerHeight - height - 8, dragStart.current.oy + dy)),
        });
      });
    };
    const onEnd = () => {
      setDragging(false);
      if (rafDragRef.current) cancelAnimationFrame(rafDragRef.current);
    };
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("touchend", onEnd);
    return () => {
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
      if (rafDragRef.current) cancelAnimationFrame(rafDragRef.current);
    };
  }, [dragging, width, height]);

  function openPopOut() {
    broadcastProgress();
    const electron = (
      window as unknown as {
        electronAPI?: { showOverlay: () => void };
      }
    ).electronAPI;

    if (electron?.showOverlay) {
      electron.showOverlay();
    } else {
      window.open(
        "/timer-popup",
        "focura-timer-popup",
        "width=210,height=64,resizable=no,scrollbars=no,toolbar=no,menubar=no,location=no,status=no"
      );
    }
  }

  const togglePlay = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setRunning(!running);
    if (!running) {
      sound.chime();
    }
  };

  if (!isLoaded) return null;

  const isTimerPage = pathname === "/app/timer";
  const shouldShow = running && stage === "session" && (minimized || !isTimerPage);

  if (!shouldShow) return null;

  const curW = cardDim.width || 210;
  const fontSizePct = Math.max(19, Math.round(curW * 0.12));
  const fontSizeTime = Math.max(13, Math.round(curW * 0.075));
  const mascotSize = Math.max(14, Math.round(curW * 0.075));
  const fontSizeSub = Math.max(7, Math.round(curW * 0.034));
  const fontSizeGoal = Math.max(8, Math.round(curW * 0.038));

  return (
    <>
      <div
        className="fixed z-[9999] select-none"
        style={{ left: pos.x, top: pos.y, cursor: dragging ? "grabbing" : "grab" }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => {
          if (!isResizing) setIsHovered(false);
        }}
      >
        <div className="relative group">
          {/* Top Control Bar: Step Shrink (–), Step Enlarge (+), Pop-out (↗) */}
          <div
            data-no-drag="true"
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            className="absolute -top-7 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#1F241C]/95 border border-[#3E4839] shadow-xl backdrop-blur-xl opacity-0 group-hover:opacity-100 transition-all duration-200 pointer-events-none group-hover:pointer-events-auto z-20 whitespace-nowrap"
          >
            {/* Decrease width */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                changeWidth(width - 20);
              }}
              disabled={width <= 200}
              title="Decrease HUD size"
              className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-mono font-black ${
                width <= 200 ? "text-[#848F7F]/40 cursor-not-allowed" : "text-[#B4BDB0] hover:text-[#ECEFE8] hover:bg-[#282F24]"
              }`}
            >
              –
            </button>

            {/* Width indicator */}
            <span className="text-[8px] font-mono font-bold text-[#98A869] px-1 select-none tabular-nums">
              {Math.round(width)}px
            </span>

            {/* Increase width */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                changeWidth(width + 20);
              }}
              disabled={width >= 500}
              title="Increase HUD size"
              className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-mono font-black ${
                width >= 500 ? "text-[#848F7F]/40 cursor-not-allowed" : "text-[#B4BDB0] hover:text-[#ECEFE8] hover:bg-[#282F24]"
              }`}
            >
              +
            </button>

            <div className="w-[1px] h-2.5 bg-[#3E4839] mx-0.5" />

            {/* Standalone pop-out window */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openPopOut();
              }}
              className="w-4 h-4 rounded-full flex items-center justify-center text-[10px] text-[#B4BDB0] hover:text-[#ECEFE8] hover:bg-[#282F24]"
              title="Pop out standalone desktop HUD"
            >
              ↗
            </button>
          </div>

          {/* Strictly Rectangular HUD Card */}
          <div
            ref={cardRef}
            onMouseDown={onMouseDown}
            onTouchStart={onTouchStart}
            onClick={() => {
              if (!dragging && !isResizing) {
                setMinimized(false);
                router.push("/app/timer");
              }
            }}
            role="button"
            tabIndex={0}
            aria-label="Expand focus timer"
            style={{
              width,
              height,
              background: "rgba(31, 36, 28, 0.96)",
              borderColor: `${color}55`,
              boxShadow: "0 14px 32px -6px rgba(0, 0, 0, 0.72)",
            }}
            className="relative flex flex-col justify-between rounded-2xl border backdrop-blur-2xl transition-all duration-150 hover:scale-[1.01] overflow-hidden"
            title="Click to expand · Drag to move"
          >
            {/* ── Top Header Ribbon: Task Intention Pill & Mode Tag ── */}
            <div className="w-full flex items-center justify-between px-3 pt-2 pointer-events-none">
              <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#282F24] border border-[#2F372B] max-w-[155px]">
                <span
                  style={{ fontSize: `${fontSizeGoal}px` }}
                  className="font-medium text-[#ECEFE8] truncate tracking-tight"
                >
                  {taskTitle}
                </span>
              </div>

              <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#282F24] border border-[#2F372B]">
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{
                    backgroundColor: color,
                  }}
                />
                <span
                  style={{ fontSize: `${fontSizeSub}px` }}
                  className="font-bold uppercase tracking-wider text-[#B4BDB0] font-mono"
                >
                  {isBreakMode ? "Rest" : "Focus"}
                </span>
              </div>
            </div>

            {/* ── Center Content Row: Percentage on LEFT, Timer on RIGHT ── */}
            <div className="flex-1 flex items-center justify-between px-3.5 py-1 w-full pointer-events-none">
              {/* Left Pod: Mascot & Percentage */}
              <div className="flex items-center gap-2 pl-0.5">
                <div className="w-8 h-8 rounded-full bg-[#282F24] border border-[#2F372B] flex items-center justify-center shrink-0">
                  <Mascot
                    size={mascotSize}
                    state={running ? (isBreakMode ? "rest" : "focus") : "idle"}
                  />
                </div>
                <div className="flex flex-col items-start leading-none">
                  <span
                    style={{
                      fontSize: `${fontSizePct}px`,
                      color: color,
                    }}
                    className="font-bold font-mono tracking-tight leading-none tabular-nums"
                  >
                    {Math.round(progressPercent)}%
                  </span>
                  <span
                    style={{ fontSize: `${fontSizeSub}px` }}
                    className="font-bold uppercase tracking-widest text-[#848F7F] mt-0.5 font-mono"
                  >
                    {isBreakMode ? "Break" : "Progress"}
                  </span>
                </div>
              </div>

              {/* Ambient Divider */}
              <div className="h-8 w-[1px] bg-[#2F372B] mx-2.5 shrink-0" />

              {/* Right Pod: Sleek Secondary Timer */}
              <div className="flex flex-col items-end pr-0.5 leading-none">
                <span
                  style={{
                    fontSize: `${fontSizeTime}px`,
                  }}
                  className="font-bold font-mono tracking-tight leading-none text-[#ECEFE8] tabular-nums"
                >
                  {fmt(timeLeft)}
                </span>
                <span
                  style={{ fontSize: `${fontSizeSub}px` }}
                  className="font-bold uppercase tracking-widest text-[#848F7F] mt-0.5 font-mono"
                >
                  Remaining
                </span>
              </div>
            </div>

            {/* Bottom Linear Progress Bar */}
            <div className="w-full h-1 bg-[#282F24] overflow-hidden relative pointer-events-none rounded-b-2xl">
              <div
                className="h-full transition-all duration-1000 ease-linear"
                style={{
                  width: `${Math.min(100, Math.max(0, progressPercent))}%`,
                  backgroundColor: color,
                }}
              />
            </div>

            {/* ── Centered Hover Play/Pause Action ── */}
            <div
              data-no-drag="true"
              className={`absolute inset-0 flex items-center justify-center transition-all duration-200 pointer-events-none ${
                isHovered && !isResizing
                  ? "opacity-100 backdrop-blur-[2px] bg-[#161A14]/55"
                  : "opacity-0"
              }`}
            >
              <button
                type="button"
                onClick={togglePlay}
                title={running ? "Pause Timer" : "Resume Timer"}
                className="pointer-events-auto w-11 h-11 rounded-full bg-[#A794C8] hover:bg-[#B8A6D9] hover:scale-105 active:scale-95 text-[#161A14] flex items-center justify-center shadow-xl border border-[#A794C8]/60 transition-all"
              >
                {running ? (
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                    <rect x="6" y="4" width="4" height="16" rx="1.5" />
                    <rect x="14" y="4" width="4" height="16" rx="1.5" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4 fill-current ml-0.5" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                )}
              </button>
            </div>

            {/* Corner Drag-to-Resize Handle */}
            <div
              onMouseDown={onResizeMouseDown}
              onClick={(e) => e.stopPropagation()}
              title="Drag horizontally to resize HUD"
              className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-tl-md bg-[#282F24] hover:bg-[#2D3628] text-[#98A869] flex items-center justify-center cursor-ew-resize opacity-0 group-hover:opacity-100 transition-opacity z-30"
            >
              <svg className="w-2 h-2 fill-current" viewBox="0 0 24 24">
                <path d="M22 22H20V20H22V22ZM22 18H20V16H22V18ZM18 22H16V20H18V22ZM22 14H20V12H22V14ZM18 18H16V16H18V18ZM14 22H12V20H14V22Z" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Hyperfocus guard overlay panel */}
      {guard && (
        <div className="fixed inset-0 z-[99999] flex items-start justify-center pt-24 bg-[#161A14]/65 backdrop-blur-sm pointer-events-auto select-none animate-fade-in">
          <div className="slide-down w-[360px] overflow-hidden rounded-2xl border border-[#C8AE7D]/40 bg-[#1F241C] p-6 shadow-2xl">
            <div className="flex gap-3">
              <div className="space-y-1">
                <p className="text-xs font-display font-bold text-[#C8AE7D] uppercase tracking-wider">
                  Break Guard Active
                </p>
                <p className="text-xs leading-relaxed text-[#B4BDB0] font-sans font-medium">
                  Time for a short pause. Step away, stretch, and drink some water.
                </p>
              </div>
            </div>
            <div className="mt-5 flex gap-2">
              <button
                onClick={() => setGuard(false)}
                className="flex-1 rounded-xl bg-[#A794C8] hover:bg-[#B8A6D9] px-3 py-2.5 text-xs font-display font-bold text-[#161A14] transition pointer-events-auto cursor-pointer"
              >
                Skip & Work
              </button>
              <button
                onClick={() => {
                  setRunning(false);
                  setGuard(false);
                  sound.stopAmbient();
                  audioEngine.stop();
                }}
                className="flex-1 rounded-xl border border-[#3E4839] bg-[#282F24] hover:bg-[#2D3628] px-3 py-2.5 text-xs font-display font-bold text-[#ECEFE8] transition pointer-events-auto cursor-pointer"
              >
                Accept Break
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
