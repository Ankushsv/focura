"use client";

import { useEffect, useState } from "react";
import { useTimer } from "@/components/providers/TimerProvider";
import Mascot from "@/components/pet/Mascot";
import { fireConfetti } from "@/lib/confetti";
import { bus } from "@/lib/events";
import {
  IconFlame,
  IconRocket,
  IconCheck,
  IconSparkles,
  IconShield,
  IconChevronRight,
  IconCoffee,
  IconTrophy,
} from "@tabler/icons-react";

interface LadderConfig {
  tier: string;
  nextMins: number;
  additionalMins: number;
  badge: string;
  badgeColor: string;
  title: string;
  description: string;
  buttonText: string;
  buttonGradient: string;
  stopText: string;
  mascotMsg: string;
  icon: string;
  levelIndex: number;
}

const LADDER_STEPS = [
  { mins: 3, label: "3m Sprint" },
  { mins: 25, label: "25m Block" },
  { mins: 60, label: "60m (1h)" },
  { mins: 120, label: "120m (2h)" },
  { mins: 180, label: "180m (3h)" },
];

function getLadderConfig(currentMins: number): LadderConfig {
  if (currentMins <= 3) {
    return {
      tier: "starter",
      nextMins: 25,
      additionalMins: 22,
      badge: "Activation Barrier Cleared",
      badgeColor: "text-[#98A869] bg-[#98A869]/12 border-[#98A869]/30",
      title: "Momentum Unlocked",
      description:
        "Task initiation is often the hardest part. You completed the 3-minute starter sprint and built initial momentum.",
      buttonText: "Extend to 25m Focus Block (+22m)",
      buttonGradient:
        "bg-[#A794C8] hover:bg-[#B8A6D9] text-[#161A14]",
      stopText: "Stop & Claim Progress (+25 XP)",
      mascotMsg: "Momentum built. Continuing into a 25-minute focus block.",
      icon: "3m",
      levelIndex: 0,
    };
  } else if (currentMins <= 25) {
    return {
      tier: "pomodoro",
      nextMins: 60,
      additionalMins: 35,
      badge: "25-Minute Milestone Reached",
      badgeColor: "text-[#C8AE7D] bg-[#C8AE7D]/12 border-[#C8AE7D]/30",
      title: "Flow State Active",
      description:
        "You have passed the 25-minute mark. Stopping now interrupts attention. Continue into a 1-hour deep work block if you feel steady.",
      buttonText: "Extend to 60m Deep Work (+35m)",
      buttonGradient:
        "bg-[#A794C8] hover:bg-[#B8A6D9] text-[#161A14]",
      stopText: "Complete Session & Rest",
      mascotMsg: "Stepping into a 1-hour deep work block.",
      icon: "25m",
      levelIndex: 1,
    };
  } else if (currentMins <= 60) {
    return {
      tier: "deep-work",
      nextMins: 120,
      additionalMins: 60,
      badge: "60-Minute Block Completed",
      badgeColor: "text-[#D6C7EB] bg-[#A794C8]/12 border-[#A794C8]/30",
      title: "1-Hour Deep Work Complete",
      description:
        "You completed 60 uninterrupted minutes of focused work. Extend into a 2-hour block only if your energy remains clear.",
      buttonText: "Extend to 120m (2h) Flow (+60m)",
      buttonGradient:
        "bg-[#A794C8] hover:bg-[#B8A6D9] text-[#161A14]",
      stopText: "Complete Session & Rest",
      mascotMsg: "Continuing into the 2-hour focus block.",
      icon: "1h",
      levelIndex: 2,
    };
  } else if (currentMins <= 120) {
    return {
      tier: "flow-state",
      nextMins: 180,
      additionalMins: 60,
      badge: "120-Minute Block Completed",
      badgeColor: "text-[#98A869] bg-[#98A869]/12 border-[#98A869]/30",
      title: "2-Hour Focus Complete",
      description:
        "Two unbroken hours is strong cognitive stamina. You can extend to a 3-hour session or take a restorative break.",
      buttonText: "Extend to 180m (3h) Session (+60m)",
      buttonGradient:
        "bg-[#A794C8] hover:bg-[#B8A6D9] text-[#161A14]",
      stopText: "Complete Session & Rest",
      mascotMsg: "Extending into the 3-hour session.",
      icon: "2h",
      levelIndex: 3,
    };
  } else {
    return {
      tier: "master-summit",
      nextMins: 180,
      additionalMins: 0,
      badge: "3-Hour Session Complete",
      badgeColor: "text-[#C8AE7D] bg-[#C8AE7D]/12 border-[#C8AE7D]/30",
      title: "3-Hour Focus Complete",
      description:
        "You completed a 3-hour deep work session. A restorative break is recommended to sustain focus later today.",
      buttonText: "Complete Session (+300 XP)",
      buttonGradient:
        "bg-[#A794C8] hover:bg-[#B8A6D9] text-[#161A14]",
      stopText: "Complete Session",
      mascotMsg: "3-hour focus session completed. Time to rest.",
      icon: "3h",
      levelIndex: 4,
    };
  }
}

export default function RescueMomentumModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [currentMins, setCurrentMins] = useState(3);
  const { minutes, elapsed, extendSession, transitionToComplete, setIsRescueMode } = useTimer() as any;

  useEffect(() => {
    const unsub = bus.on("timer:rescue-momentum", (payload) => {
      const activeMinutes = payload?.currentMinutes || minutes || 3;
      setCurrentMins(activeMinutes);
      setIsOpen(true);
      fireConfetti();
      bus.emit("pet:react", { message: "Milestone reached. Momentum unlocked." });
    });
    return () => {
      unsub();
    };
  }, [minutes]);

  if (!isOpen) return null;

  const config = getLadderConfig(currentMins);

  const handleRideMomentum = () => {
    setIsOpen(false);
    if (config.additionalMins > 0) {
      extendSession(config.additionalMins);
      bus.emit("pet:react", { message: config.mascotMsg });
    } else {
      handleStopWithHonor();
    }
  };

  const handleStopWithHonor = () => {
    setIsOpen(false);
    setIsRescueMode(false);
    const baseMinutes = Math.max(3, currentMins);
    bus.emit("xp:awarded", {
      amount: Math.round(baseMinutes * 2),
      source: "momentum_flow",
      total: Math.round(baseMinutes * 2),
      level: 1,
    });
    transitionToComplete(elapsed || baseMinutes * 60);
    bus.emit("pet:react", { message: "Session saved. Good work pushing through friction." });
  };

  return (
    <div className="fixed inset-0 z-[125] flex items-center justify-center bg-[#161A14]/85 backdrop-blur-md select-none p-4 animate-fade-in">
      <div className="relative w-full max-w-lg rounded-2xl bg-[#1F241C] border border-[#3E4839] shadow-2xl p-6 overflow-hidden text-center">
        {/* Top accent line */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-[#A794C8]" />

        {/* Mascot */}
        <div className="my-2 flex justify-center">
          <div className="relative flex items-center justify-center">
            <div className="w-20 h-20 rounded-full bg-[#282F24] border border-[#3E4839] flex items-center justify-center shadow-lg">
              <Mascot size={52} state="focus" />
            </div>
            <span className="absolute -top-1 -right-1 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full bg-[#A794C8] text-[#161A14] tabular-nums">
              {config.icon}
            </span>
          </div>
        </div>

        <div className="mt-3 space-y-1">
          <span
            className={`text-[10px] font-mono uppercase tracking-widest font-bold px-3 py-0.5 rounded-full border inline-block ${config.badgeColor}`}
          >
            {config.badge}
          </span>
          <h2 className="text-xl font-bold text-[#ECEFE8] tracking-tight pt-1 font-display">
            {config.title}
          </h2>
          <p className="text-xs text-[#B4BDB0] max-w-md mx-auto leading-relaxed pt-1">
            {config.description}
          </p>
        </div>

        {/* ── Progressive Momentum Ladder Track ── */}
        <div className="my-5 p-3 rounded-xl bg-[#161A14] border border-[#2F372B]">
          <div className="flex items-center justify-between text-[11px] font-mono text-[#848F7F] mb-2 px-1">
            <span>Momentum Chain</span>
            <span className="text-[#D6C7EB] font-bold tabular-nums">
              Target: {config.nextMins}m
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {LADDER_STEPS.map((step, idx) => {
              const isPassed = currentMins >= step.mins;
              const isTarget = config.nextMins === step.mins;

              return (
                <div
                  key={step.mins}
                  className={`p-2 rounded-lg border text-center transition flex flex-col items-center justify-center ${
                    isTarget
                      ? "bg-[#A794C8]/15 border-[#A794C8] text-[#D6C7EB]"
                      : isPassed
                      ? "bg-[#2D3628] border-[#98A869]/40 text-[#98A869]"
                      : "bg-[#282F24] border-[#2F372B] text-[#848F7F]"
                  }`}
                >
                  <span className="text-[10px] font-bold tabular-nums">
                    {isPassed ? "✓ " : ""}
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Choice Architecture */}
        <div className="space-y-2.5">
          {/* Choice 1: Ride Momentum to Next Tier */}
          <button
            type="button"
            onClick={handleRideMomentum}
            className={`w-full py-3.5 px-4 rounded-xl ${config.buttonGradient} font-bold text-xs flex items-center justify-center gap-2 shadow-lg active:scale-[0.98] transition font-display`}
          >
            <IconRocket size={17} />
            <span>{config.buttonText}</span>
          </button>

          {/* Choice 2: Stop with Honor / Complete */}
          <button
            type="button"
            onClick={handleStopWithHonor}
            className="w-full py-2.5 px-4 rounded-xl bg-[#282F24] hover:bg-[#2D3628] border border-[#2F372B] text-[#B4BDB0] hover:text-[#ECEFE8] font-semibold text-xs flex items-center justify-center gap-2 transition"
          >
            {config.levelIndex === 0 ? (
              <IconShield size={15} className="text-[#C8AE7D]" />
            ) : (
              <IconCoffee size={15} className="text-[#98A869]" />
            )}
            <span>{config.stopText}</span>
          </button>
        </div>

        <p className="text-[10px] text-[#848F7F] font-mono mt-4">
          Either choice is valid progress. You remain in control of your pacing.
        </p>
      </div>
    </div>
  );
}
