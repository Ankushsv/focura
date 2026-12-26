"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import Mascot from "@/components/pet/Mascot";

const fmt = (s: number) => {
  const m = Math.floor(s / 60);
  const sec = Math.max(0, s) % 60;
  return `${m}:${String(sec).padStart(2, "0")}`;
};

interface TimerMessage {
  type: string;
  progress: number;
  running: boolean;
  isBreakMode: boolean;
  remaining: number;
  color: string;
  taskTitle?: string;
}

export default function TimerPopupPage() {
  const [data, setData] = useState<TimerMessage | null>(null);
  const [offline, setOffline] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [distractionWarning, setDistractionWarning] = useState<string | null>(null);

  // Card element reference & dynamic ResizeObserver
  const cardRef = useRef<HTMLDivElement>(null);
  const [cardDim, setCardDim] = useState({ width: 210, height: 64 });

  // Width state for custom step buttons and manual resizing
  const [width, setWidth] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("focura.timer_popup.rect_width");
      if (saved) {
        const parsed = parseInt(saved, 10);
        if (!isNaN(parsed) && parsed >= 160 && parsed <= 460) return parsed;
      }
    }
    return 210; // Sleek, compact default HUD width
  });

  const height = Math.round(width * 0.305);

  const channelRef = useRef<BroadcastChannel | null>(null);
  const resizeStartRef = useRef<{ startX: number; startWidth: number }>({
    startX: 0,
    startWidth: 210,
  });

  const isWindowDraggingRef = useRef(false);
  const rafMoveRef = useRef<number | null>(null);

  // ResizeObserver for fluid typography scaling across all window sizes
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

  // Sync window size with Electron
  const applyWindowSize = useCallback((w: number, h: number, anchor = "center") => {
    if (typeof window === "undefined") return;
    const electronAPI = (
      window as unknown as {
        electronAPI?: { setOverlaySize?: (w: number, h: number, anchor?: string) => void };
      }
    ).electronAPI;
    if (electronAPI?.setOverlaySize) {
      electronAPI.setOverlaySize(w, h, anchor);
    }
  }, []);

  const stepWidth = (delta: number) => {
    const nextW = Math.max(160, Math.min(460, width + delta));
    const nextH = Math.round(nextW * 0.305);
    setWidth(nextW);
    localStorage.setItem("focura.timer_popup.rect_width", String(nextW));
    applyWindowSize(nextW, nextH, "center");
  };

  useEffect(() => {
    applyWindowSize(width, height, "center");
  }, []);

  // Listeners attached ONCE on mount
  useEffect(() => {
    if (typeof window === "undefined") return;

    const electronAPI = (
      window as unknown as {
        electronAPI?: {
          onTimerUpdate: (cb: (data: TimerMessage) => void) => () => void;
          onDistractionDetected?: (cb: (data: { appName: string }) => void) => () => void;
        };
      }
    ).electronAPI;

    let cleanupElectron: (() => void) | undefined;
    if (electronAPI?.onTimerUpdate) {
      cleanupElectron = electronAPI.onTimerUpdate((msg) => {
        if (msg && msg.type === "timer-update") {
          setData(msg);
          setOffline(false);
        }
      });
    }

    let cleanupWatchdog: (() => void) | undefined;
    if (electronAPI?.onDistractionDetected) {
      cleanupWatchdog = electronAPI.onDistractionDetected((info) => {
        if (info?.appName) {
          setDistractionWarning(info.appName);
          setTimeout(() => setDistractionWarning(null), 8000);
        }
      });
    }

    let bc: BroadcastChannel | null = null;
    let pingInterval: NodeJS.Timeout | null = null;
    try {
      bc = new BroadcastChannel("focura-timer");
      channelRef.current = bc;
      bc.postMessage({ type: "timer-ping" });

      bc.onmessage = (e) => {
        const msg = e.data;
        if (msg && msg.type === "timer-update") {
          setData(msg);
          setOffline(false);
        }
      };

      pingInterval = setInterval(() => {
        bc?.postMessage({ type: "timer-ping" });
      }, 4000);
    } catch {}

    return () => {
      if (cleanupElectron) cleanupElectron();
      if (cleanupWatchdog) cleanupWatchdog();
      if (bc) bc.close();
      if (pingInterval) clearInterval(pingInterval);
    };
  }, []);

  // Native Window Dragging
  const handlePointerDown = (e: React.PointerEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest("button") || target.closest("[data-no-drag]")) {
      return;
    }

    const electronAPI = (
      window as unknown as {
        electronAPI?: {
          startOverlayDrag?: () => void;
          dragOverlayMove?: () => void;
          stopOverlayDrag?: () => void;
        };
      }
    ).electronAPI;

    if (electronAPI?.startOverlayDrag) {
      isWindowDraggingRef.current = true;
      electronAPI.startOverlayDrag();

      const onPointerMove = () => {
        if (!isWindowDraggingRef.current) return;
        if (rafMoveRef.current) cancelAnimationFrame(rafMoveRef.current);
        rafMoveRef.current = requestAnimationFrame(() => {
          electronAPI.dragOverlayMove?.();
        });
      };

      const onPointerUp = () => {
        isWindowDraggingRef.current = false;
        if (rafMoveRef.current) cancelAnimationFrame(rafMoveRef.current);
        electronAPI.stopOverlayDrag?.();
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", onPointerUp);
      };

      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", onPointerUp);
    }
  };

  const startDragResize = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsResizing(true);
    resizeStartRef.current = {
      startX: e.clientX,
      startWidth: width,
    };

    let latestW = width;

    const onPointerMove = (ev: PointerEvent) => {
      const dx = ev.clientX - resizeStartRef.current.startX;
      latestW = Math.max(160, Math.min(460, resizeStartRef.current.startWidth + dx));
      setWidth(latestW);
    };

    const onPointerUp = () => {
      setIsResizing(false);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      const finalH = Math.round(latestW * 0.305);
      localStorage.setItem("focura.timer_popup.rect_width", String(latestW));
      applyWindowSize(latestW, finalH, "center");
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
  };

  const togglePlay = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    const electronAPI = (
      window as unknown as { electronAPI?: { sendTimerAction: (action: string) => void } }
    ).electronAPI;
    if (electronAPI?.sendTimerAction) {
      electronAPI.sendTimerAction("toggle-play");
    } else if (channelRef.current) {
      channelRef.current.postMessage({ type: "timer-action", action: "toggle-play" });
    }
  };

  const openMainApp = () => {
    const electronAPI = (
      window as unknown as { electronAPI?: { openMainApp?: () => void } }
    ).electronAPI;
    if (electronAPI?.openMainApp) {
      electronAPI.openMainApp();
    }
  };

  const closeOverlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    const electronAPI = (
      window as unknown as { electronAPI?: { hideOverlay: () => void } }
    ).electronAPI;
    if (electronAPI?.hideOverlay) {
      electronAPI.hideOverlay();
    } else {
      window.close();
    }
  };

  const progress = Math.min(100, Math.max(0, Math.round(data?.progress ?? 0)));
  const running = data?.running ?? false;
  const isBreakMode = data?.isBreakMode ?? false;
  const remaining = data?.remaining ?? 1500;
  const color = isBreakMode ? "#98A869" : data?.color ?? "#A794C8";
  const taskTitle = data?.taskTitle || "Focus Session";

  // Dynamic Typography: Percentage is the dominant visual HERO, numerical time is sleek secondary
  const curW = cardDim.width || 210;
  const fontSizePct = Math.max(19, Math.round(curW * 0.12));
  const fontSizeTime = Math.max(13, Math.round(curW * 0.075));
  const mascotSize = Math.max(14, Math.round(curW * 0.075));
  const fontSizeSub = Math.max(7, Math.round(curW * 0.034));
  const fontSizeGoal = Math.max(8, Math.round(curW * 0.038));

  return (
    <>
      <style jsx global>{`
        html,
        body {
          background: transparent !important;
          background-color: transparent !important;
          margin: 0 !important;
          padding: 0 !important;
          overflow: hidden !important;
          border: none !important;
          box-shadow: none !important;
          user-select: none !important;
        }
      `}</style>

      {/* Main Drag-enabled Root Container */}
      <div
        className="w-screen h-screen flex items-center justify-center bg-transparent select-none overflow-hidden relative m-0 p-0"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => {
          if (!isResizing) setIsHovered(false);
        }}
      >
        {/* Strictly Rectangular HUD Card */}
        <div
          ref={cardRef}
          onPointerDown={handlePointerDown}
          onDoubleClick={openMainApp}
          title="Drag to move · Double-click to open Focura"
          className="relative w-full h-full rounded-2xl flex flex-col justify-between overflow-hidden cursor-grab active:cursor-grabbing group select-none border backdrop-blur-2xl"
          style={
            {
              WebkitAppRegion: "drag",
              background:
                "linear-gradient(145deg, rgba(31, 36, 28, 0.96) 0%, rgba(22, 26, 20, 0.98) 100%)",
              borderColor: distractionWarning
                ? "rgba(212, 132, 106, 0.85)"
                : offline
                ? "#3E4839"
                : `${color}55`,
              boxShadow: distractionWarning
                ? "0 0 24px rgba(212, 132, 106, 0.35), inset 0 1px 0 rgba(236, 239, 232, 0.08)"
                : "0 14px 38px -6px rgba(0, 0, 0, 0.85), inset 0 1px 0 rgba(236, 239, 232, 0.08)",
            } as React.CSSProperties
          }
        >
          {/* ── Top Header Ribbon: Task Intention Pill & Mode Tag ── */}
          <div className="w-full flex items-center justify-between px-3 pt-2 pointer-events-none">
            {/* Task Goal Pill */}
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#282F24]/90 border border-[#2F372B] max-w-[155px]">
              <span
                style={{ fontSize: `${fontSizeGoal}px` }}
                className="font-medium text-[#ECEFE8] truncate tracking-tight"
              >
                {taskTitle}
              </span>
            </div>

            {/* Mode Tag */}
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#282F24]/90 border border-[#2F372B]">
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{
                  backgroundColor: offline ? "#848F7F" : color,
                }}
              />
              <span
                style={{ fontSize: `${fontSizeSub}px` }}
                className="font-bold uppercase tracking-wider text-[#ECEFE8] font-mono"
              >
                {offline ? "Standby" : isBreakMode ? "Rest" : running ? "Focus" : "Paused"}
              </span>
            </div>
          </div>

          {/* ── Center Content Row: Percentage on LEFT, Timer on RIGHT ── */}
          <div className="flex-1 flex items-center justify-between px-3.5 py-1 w-full pointer-events-none">
            {distractionWarning ? (
              <div className="flex-1 flex items-center justify-center gap-2 text-center">
                <div className="flex flex-col items-start leading-tight max-w-[170px] truncate">
                  <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-[#D4846A]">
                    Distraction Alert
                  </span>
                  <span className="text-xs font-bold text-[#ECEFE8] truncate max-w-full">
                    {distractionWarning}
                  </span>
                </div>
              </div>
            ) : (
              <>
                {/* ── Left Pod: Mascot & Percentage ── */}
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
                        color: offline ? "#ECEFE8" : color,
                      }}
                      className="font-bold font-mono tabular-nums tracking-tight leading-none"
                    >
                      {offline ? "0%" : `${progress}%`}
                    </span>
                    <span
                      style={{ fontSize: `${fontSizeSub}px` }}
                      className="font-bold uppercase tracking-widest text-[#B4BDB0] mt-0.5 font-mono"
                    >
                      {isBreakMode ? "Break" : "Progress"}
                    </span>
                  </div>
                </div>

                {/* Subtle Ambient Vertical Divider */}
                <div className="h-8 w-[1px] bg-gradient-to-b from-transparent via-[#3E4839] to-transparent mx-2.5 shrink-0" />

                {/* ── Right Pod: Sleek Secondary Countdown Timer ── */}
                <div className="flex flex-col items-end pr-0.5 leading-none">
                  <span
                    style={{
                      fontSize: `${fontSizeTime}px`,
                    }}
                    className="font-bold font-mono tabular-nums tracking-tight leading-none text-[#ECEFE8]"
                  >
                    {fmt(remaining)}
                  </span>
                  <span
                    style={{ fontSize: `${fontSizeSub}px` }}
                    className="font-bold uppercase tracking-widest text-[#848F7F] mt-0.5 font-mono"
                  >
                    Remaining
                  </span>
                </div>
              </>
            )}
          </div>

          {/* ── Bottom Accent Rail: Progress Line ── */}
          <div className="w-full h-1 bg-[#282F24] overflow-hidden relative pointer-events-none rounded-b-2xl">
            <div
              className="h-full transition-all duration-1000 ease-linear"
              style={{
                width: `${offline ? 0 : progress}%`,
                backgroundColor: offline ? "#3E4839" : color,
              }}
            />
          </div>

          {/* ── Centered Hover Play/Pause Action ── */}
          <div
            data-no-drag="true"
            className={`absolute inset-0 flex items-center justify-center transition-all duration-200 pointer-events-none ${
              isHovered && !isResizing
                ? "opacity-100 backdrop-blur-[2px] bg-black/45"
                : "opacity-0"
            }`}
          >
            <button
              type="button"
              onClick={togglePlay}
              title={running ? "Pause Timer" : "Resume / Start Timer"}
              className="pointer-events-auto w-11 h-11 rounded-full bg-[#A794C8] hover:bg-[#B8A6D9] hover:scale-105 active:scale-95 text-[#161A14] flex items-center justify-center shadow-2xl border border-[#A794C8]/50 transition-all"
              style={
                {
                  WebkitAppRegion: "no-drag",
                } as React.CSSProperties
              }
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

          {/* ── Top-Right Controls: Step Sizing (– and +), Drag Grip, Open Main, Close ── */}
          <div
            data-no-drag="true"
            className={`absolute top-1.5 right-2 flex items-center gap-1 transition-opacity duration-150 ${
              isHovered || isResizing ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
            }`}
            style={
              {
                WebkitAppRegion: "no-drag",
              } as React.CSSProperties
            }
          >
            {/* Step Shrink */}
            <button
              type="button"
              onClick={() => stepWidth(-20)}
              disabled={width <= 160}
              title="Shrink HUD size"
              className={`w-5 h-5 rounded-md bg-[#161A14]/80 hover:bg-[#282F24] text-[#ECEFE8] flex items-center justify-center text-[10px] font-mono font-bold transition border border-[#3E4839] ${
                width <= 160 ? "opacity-30 cursor-not-allowed" : "active:scale-95"
              }`}
            >
              –
            </button>

            {/* Step Enlarge */}
            <button
              type="button"
              onClick={() => stepWidth(20)}
              disabled={width >= 460}
              title="Enlarge HUD size"
              className={`w-5 h-5 rounded-md bg-[#161A14]/80 hover:bg-[#282F24] text-[#ECEFE8] flex items-center justify-center text-[10px] font-mono font-bold transition border border-[#3E4839] ${
                width >= 460 ? "opacity-30 cursor-not-allowed" : "active:scale-95"
              }`}
            >
              +
            </button>

            {/* Open Main App */}
            <button
              type="button"
              onClick={openMainApp}
              title="Open Focura Main Window"
              className="w-5 h-5 rounded-md bg-[#161A14]/80 hover:bg-[#A794C8]/30 active:scale-95 text-[#ECEFE8] flex items-center justify-center transition border border-[#3E4839]"
            >
              <svg className="w-2.5 h-2.5 fill-none stroke-current stroke-2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
              </svg>
            </button>

            {/* Drag Resize Corner Grip */}
            <div
              onPointerDown={startDragResize}
              title="Drag horizontally to resize HUD"
              className="h-5 px-1 rounded-md bg-[#5C728E]/30 hover:bg-[#5C728E]/55 text-[#ECEFE8] border border-[#5C728E]/50 flex items-center cursor-ew-resize active:scale-95 transition"
            >
              <svg className="w-2.5 h-2.5 fill-current" viewBox="0 0 24 24">
                <path d="M22 22H20V20H22V22ZM22 18H20V16H22V18ZM18 22H16V20H18V22ZM22 14H20V12H22V14ZM18 18H16V16H18V18ZM14 22H12V20H14V22Z" />
              </svg>
            </div>

            {/* Close Overlay */}
            <button
              type="button"
              onClick={closeOverlay}
              title="Hide HUD"
              className="w-5 h-5 rounded-md bg-[#161A14]/80 hover:bg-[#D4846A]/80 active:scale-95 text-[#ECEFE8] flex items-center justify-center transition border border-[#3E4839]"
            >
              <svg className="w-2.5 h-2.5 fill-none stroke-current stroke-2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
