"use client";

import { useEffect, useState } from "react";
import Mascot from "@/components/pet/Mascot";
import { useTimer } from "@/components/providers/TimerProvider";
import { useRestTokens } from "@/lib/rewards/restTokens";
import { bus } from "@/lib/events";
import { Button, Card, Modal } from "@/components/ui";
import {
  IconAlertTriangle,
  IconTarget,
  IconCoffee,
  IconClockPause,
  IconShieldCheck,
  IconX,
} from "@tabler/icons-react";

export default function DistractionInterventionModal() {
  const [distractionApp, setDistractionApp] = useState<string | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const { running, setRunning, isBreakMode } = useTimer();
  const { restTokens, spendTokens, activatePass } = useRestTokens();

  useEffect(() => {
    // 1. Listen via native Electron IPC
    if (typeof window !== "undefined") {
      const electronAPI = (window as unknown as { electronAPI?: {
        onDistractionDetected?: (cb: (data: { appName: string }) => void) => () => void;
        setRestPassActive?: (active: boolean) => void;
      } }).electronAPI;

      if (electronAPI?.onDistractionDetected) {
        const cleanup = electronAPI.onDistractionDetected((info) => {
          if (info?.appName) {
            setDistractionApp(info.appName);
            setIsVisible(true);
          }
        });
        return cleanup;
      }
    }

    // 2. Fallback event bus
    const handleBusAlert = (payload: { appName: string }) => {
      if (payload?.appName) {
        setDistractionApp(payload.appName);
        setIsVisible(true);
      }
    };
    bus.on("watchdog:distraction-detected", handleBusAlert);
    return () => {
      bus.off("watchdog:distraction-detected", handleBusAlert);
    };
  }, []);

  if (!isVisible || !distractionApp) return null;

  const handleReturnToFocus = () => {
    setIsVisible(false);
    setDistractionApp(null);
    bus.emit("pet:react", { message: "Great discipline! Back to deep work. ⚔️" });
  };

  const handleTakeRestPass = () => {
    // Activate a 5-minute rest pass
    if (restTokens > 0) {
      spendTokens(1);
    }
    activatePass({
      id: "quick-5m",
      name: "Guilt-Free Rest",
      icon: "☕",
      durationMinutes: 5,
    });
    setRunning(false);

    // Notify electron watchdog to silence alerts during pass
    const electronAPI = (window as unknown as { electronAPI?: {
      setRestPassActive?: (active: boolean) => void;
    } }).electronAPI;
    electronAPI?.setRestPassActive?.(true);

    setIsVisible(false);
    setDistractionApp(null);
    bus.emit("pet:react", { message: "Rest pass activated! Enjoy 5 minutes guilt-free. ☕" });
  };

  const handleAllowTemporarily = () => {
    setIsVisible(false);
    setDistractionApp(null);
    bus.emit("pet:react", { message: `App allowed temporarily for 15 minutes.` });
  };

  return (
    <Modal
      open={isVisible}
      onClose={() => setIsVisible(false)}
      className="relative border-[#C8AE7D]/40 overflow-hidden"
    >
      {/* Subtle warning top bar */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-[#C8AE7D]" />

      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#C8AE7D]/15 border border-[#C8AE7D]/30 flex items-center justify-center text-[#C8AE7D]">
            <IconAlertTriangle size={22} />
          </div>
          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#C8AE7D] font-semibold">
              Distraction Watchdog
            </span>
            <h3 className="text-base font-display font-semibold text-[#ECEFE8] tracking-tight">
              Stay on Track
            </h3>
          </div>
        </div>

        <button
          onClick={() => setIsVisible(false)}
          className="text-[#848F7F] hover:text-[#ECEFE8] transition p-1 rounded-lg hover:bg-[#282F24]"
        >
          <IconX size={16} />
        </button>
      </div>

      {/* Content Body */}
      <Card variant="muted" className="my-5 p-4 flex items-center gap-4">
        <Mascot size={48} state="idle" />
        <div className="min-w-0 flex-1">
          <p className="text-xs text-[#ECEFE8] leading-relaxed font-sans">
            Mona noticed <span className="font-mono font-semibold text-[#C8AE7D] bg-[#C8AE7D]/15 px-1.5 py-0.5 rounded border border-[#C8AE7D]/30">{distractionApp}</span> was opened while your focus timer is running.
          </p>
          <p className="text-[11px] text-[#B4BDB0] mt-1">
            Context switching interrupts deep flow. What would you like to do?
          </p>
        </div>
      </Card>

      {/* Decision Actions */}
      <div className="space-y-2">
        <Button variant="primary" className="w-full" onClick={handleReturnToFocus}>
          <IconTarget size={16} />
          Return to Focus Session
        </Button>

        <Button
          variant="secondary"
          className="w-full bg-[#98A869]/15 hover:bg-[#98A869]/25 border-[#98A869]/30 text-[#98A869]"
          onClick={handleTakeRestPass}
        >
          <IconCoffee size={15} />
          Take 5m Rest Pass ({restTokens} tokens available)
        </Button>

        <Button variant="ghost" size="sm" className="w-full text-[#848F7F]" onClick={handleAllowTemporarily}>
          I need this for work · Allow for 15 minutes
        </Button>
      </div>
    </Modal>
  );
}
