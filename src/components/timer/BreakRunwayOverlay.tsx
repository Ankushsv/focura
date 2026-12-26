"use client";

import { useEffect } from "react";
import Mascot from "@/components/pet/Mascot";
import { fireConfetti } from "@/lib/confetti";
import { bus } from "@/lib/events";
import { Button, Card, Modal } from "@/components/ui";
import {
  IconPlayerPlay,
  IconCoffee,
  IconSparkles,
  IconRocket,
  IconClock,
  IconBolt,
} from "@tabler/icons-react";

interface BreakRunwayOverlayProps {
  open?: boolean;
  breakRemaining: number;
  taskTitle?: string;
  onGlideBack: () => void;
  onExtendBreak: (seconds: number) => void;
  onLaunchRescue?: () => void;
}

export default function BreakRunwayOverlay({
  open = true,
  breakRemaining,
  taskTitle,
  onGlideBack,
  onExtendBreak,
  onLaunchRescue,
}: BreakRunwayOverlayProps) {
  const isFinalRunway = breakRemaining <= 60 && breakRemaining > 0;
  const isBreakFinished = breakRemaining <= 0;

  useEffect(() => {
    if (!open) return;
    // Chime once when entering 60s mark
    if (breakRemaining === 60) {
      bus.emit("pet:react", {
        message: "Final 60 seconds of break. Hydrate, stretch, and get ready to glide back in.",
      });
    }
  }, [open, breakRemaining]);

  const isVisible = open && (isFinalRunway || isBreakFinished);

  const handleGlide = () => {
    fireConfetti();
    bus.emit("xp:awarded", {
      amount: 10,
      source: "break_reentry",
      total: 10,
      level: 1,
    });
    onGlideBack();
  };

  return (
    <Modal open={isVisible} className="overflow-hidden text-center space-y-4">
      {/* Top accent line */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-[#98A869]" />

      {/* Mascot + Badge */}
      <div className="flex justify-center my-1">
        <div className="relative flex items-center justify-center">
          <div className="w-16 h-16 rounded-full bg-[#282F24] border border-[#98A869]/40 flex items-center justify-center">
            <Mascot size={44} state="idle" />
          </div>
          {isFinalRunway && (
            <span className="absolute -top-1 -right-1 text-base text-[#C8AE7D]">
              <IconClock size={18} />
            </span>
          )}
          {isBreakFinished && (
            <span className="absolute -top-1 -right-1 text-base text-[#98A869]">
              <IconBolt size={18} />
            </span>
          )}
        </div>
      </div>

      {/* Text Header */}
      <div className="space-y-1">
        <span className="text-[10px] font-mono uppercase tracking-widest text-[#98A869] font-bold bg-[#98A869]/12 px-2.5 py-0.5 rounded-full border border-[#98A869]/30 inline-block">
          {isBreakFinished ? "Break Complete" : "Re-Entry Runway Active"}
        </span>
        <h2 className="text-xl font-bold text-[#ECEFE8] tracking-tight font-display">
          {isBreakFinished ? "Ready to Resume" : "Glide Back into Flow"}
        </h2>
        <p className="text-xs text-[#B4BDB0] max-w-sm mx-auto leading-relaxed">
          {isBreakFinished
            ? "Your rest interval is complete. Take a breath and step back into your session."
            : `Break concluding in ${breakRemaining}s. Sip water, roll your shoulders, and ease back into focus.`}
        </p>
      </div>

      {/* Target Reminder Box */}
      <Card variant="muted" className="p-3.5 text-left">
        <span className="text-[10px] font-mono text-[#848F7F] font-bold uppercase tracking-wider block">
          Up Next:
        </span>
        <p className="text-xs font-semibold text-[#ECEFE8] truncate mt-0.5">
          {taskTitle || "Focus Block"}
        </p>
      </Card>

      {/* Choice Architecture */}
      <div className="space-y-2 pt-1">
        <Button variant="primary" className="w-full font-display" onClick={handleGlide}>
          <IconRocket size={16} />
          <span>Glide Back to Focus (+10 XP)</span>
        </Button>

        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onExtendBreak(120)}
            className="font-mono text-[11px]"
            title="Add 2 minutes of extra rest"
          >
            <IconCoffee size={14} className="text-[#C8AE7D]" />
            <span>+2m Grace Rest</span>
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              onGlideBack();
              onLaunchRescue?.();
            }}
            className="bg-[#C8AE7D]/12 hover:bg-[#C8AE7D]/20 border-[#C8AE7D]/30 text-[#C8AE7D] font-mono text-[11px]"
            title="Launch 3-minute starter sprint if feeling executive friction"
          >
            <IconBolt size={14} />
            <span>3m Starter Sprint</span>
          </Button>
        </div>
      </div>

      <p className="text-[10px] text-[#848F7F] font-mono">
        Anti-Drift Guard: Helping you return smoothly from your break.
      </p>
    </Modal>
  );
}
