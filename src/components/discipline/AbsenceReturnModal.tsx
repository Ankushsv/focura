"use client";

import { useEffect, useState } from "react";
import Mascot from "@/components/pet/Mascot";
import { useTimer } from "@/components/providers/TimerProvider";
import { bus } from "@/lib/events";
import { Button, Card, Modal } from "@/components/ui";
import {
  IconPlayerPlay,
  IconCoffee,
  IconCheck,
  IconClockPause,
  IconSparkles,
} from "@tabler/icons-react";

export default function AbsenceReturnModal() {
  const [awaySeconds, setAwaySeconds] = useState<number | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const { setRunning, transitionToComplete, skipBreak } = useTimer() as any;

  useEffect(() => {
    // 1. Native Electron IPC
    if (typeof window !== "undefined") {
      const electronAPI = (window as unknown as { electronAPI?: {
        onUserReturned?: (cb: (data: { awayDurationSeconds: number }) => void) => () => void;
      } }).electronAPI;

      if (electronAPI?.onUserReturned) {
        const cleanup = electronAPI.onUserReturned((data) => {
          if (data?.awayDurationSeconds) {
            setAwaySeconds(data.awayDurationSeconds);
            setIsVisible(true);
          }
        });
        return cleanup;
      }
    }

    // 2. Fallback event bus
    const handleBusReturn = (data: { awayDurationSeconds: number }) => {
      if (data?.awayDurationSeconds) {
        setAwaySeconds(data.awayDurationSeconds);
        setIsVisible(true);
      }
    };

    bus.on("idle:user-returned", handleBusReturn);
    return () => {
      bus.off("idle:user-returned", handleBusReturn);
    };
  }, []);

  if (!isVisible || awaySeconds === null) return null;

  const awayMinutes = Math.max(1, Math.round(awaySeconds / 60));

  const handleResume = () => {
    setIsVisible(false);
    setAwaySeconds(null);
    setRunning(true);
    bus.emit("pet:react", { message: "Welcome back! Momentum restored. ⚡" });
  };

  const handleConvertToBreak = () => {
    setIsVisible(false);
    setAwaySeconds(null);
    setRunning(false);
    bus.emit("pet:react", { message: "Logged as intentional break. Rest well! ☕" });
  };

  const handleFinishEarly = () => {
    setIsVisible(false);
    setAwaySeconds(null);
    if (typeof transitionToComplete === "function") {
      transitionToComplete();
    } else {
      setRunning(false);
    }
    bus.emit("pet:react", { message: "Focus block saved with clean metrics! 🏁" });
  };

  return (
    <Modal open={isVisible} zIndexClass="z-[125]" className="overflow-hidden">
      {/* Top Header */}
      <div className="flex items-center gap-3 pb-3 border-b border-[#2F372B]">
        <div className="w-10 h-10 rounded-xl bg-[#A794C8]/12 border border-[#A794C8]/30 flex items-center justify-center text-[#A794C8]">
          <IconClockPause size={22} />
        </div>
        <div>
          <span className="text-[10px] font-mono uppercase tracking-wider text-[#A794C8] font-semibold">
            Absence Awareness Guard
          </span>
          <h3 className="text-base font-display font-semibold text-[#ECEFE8] tracking-tight">
            Welcome Back
          </h3>
        </div>
      </div>

      {/* Content Body */}
      <Card variant="muted" className="my-5 p-4 flex items-center gap-4">
        <Mascot size={46} state="rest" />
        <div className="min-w-0 flex-1">
          <p className="text-xs text-[#ECEFE8] leading-relaxed font-sans">
            You were away from your desk for <span className="font-mono tabular-nums font-semibold text-[#D6C7EB] bg-[#A794C8]/15 px-1.5 py-0.5 rounded border border-[#A794C8]/30">~{awayMinutes} minutes</span>.
          </p>
          <p className="text-[11px] text-[#B4BDB0] mt-1">
            Focura automatically paused your timer so your focus analytics stay accurate.
          </p>
        </div>
      </Card>

      {/* Actions */}
      <div className="space-y-2">
        <Button variant="primary" className="w-full" onClick={handleResume}>
          <IconPlayerPlay size={16} className="fill-current" />
          Resume Focus Session
        </Button>

        <Button
          variant="secondary"
          className="w-full bg-[#98A869]/15 hover:bg-[#98A869]/25 border-[#98A869]/30 text-[#98A869]"
          onClick={handleConvertToBreak}
        >
          <IconCoffee size={15} />
          Count Away Time as Rest Break
        </Button>

        <Button variant="secondary" className="w-full text-[#B4BDB0]" onClick={handleFinishEarly}>
          <IconCheck size={14} />
          Complete Focus Block Here
        </Button>
      </div>
    </Modal>
  );
}
