"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { bus } from "@/lib/events";
import { type RewardRollResult } from "@/lib/variableReward";
import { useSpoonMode } from "@/components/providers/SpoonModeProvider";
import { IconCheck, IconX } from "@tabler/icons-react";

/**
 * Calm, sensory-safe XP toast.
 * Replaces the previous full-viewport gold flash and bouncing overlay
 * to protect photosensitive and low-spoon ADHD users.
 */
export default function RewardOverlay() {
  const { isGentleMode } = useSpoonMode();
  const [activeReward, setActiveReward] = useState<(RewardRollResult & { baseXp: number }) | null>(
    null
  );

  useEffect(() => {
    let dismissTimer: ReturnType<typeof setTimeout> | null = null;
    const unsub = bus.on("reward:triggered", (payload) => {
      setActiveReward(payload);
      if (dismissTimer) clearTimeout(dismissTimer);
      dismissTimer = setTimeout(() => setActiveReward(null), 3500);
    });
    return () => {
      unsub();
      if (dismissTimer) clearTimeout(dismissTimer);
    };
  }, []);

  const totalXp = activeReward
    ? Math.round(activeReward.baseXp * activeReward.multiplier)
    : 0;

  return (
    <AnimatePresence>
      {activeReward && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={isGentleMode ? { opacity: 0 } : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={isGentleMode ? { opacity: 0 } : { opacity: 0, y: 6 }}
          transition={{ duration: 0.16, ease: "easeOut" }}
          className="fixed bottom-6 right-6 z-[9990] flex items-center gap-3 rounded-[10px] border border-[#606F58] bg-[#1F241C] px-4 py-3 shadow-[0_8px_24px_rgba(0,0,0,0.28)] select-none"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[rgba(126,181,155,0.14)] border border-[#7EB59B]/40 text-[#7EB59B]">
            <IconCheck size={14} strokeWidth={2.5} />
          </span>

          <div className="min-w-0">
            <p className="font-mono text-[13px] font-semibold text-[#D2D8CD] tabular-nums leading-tight">
              +{totalXp} XP
              {activeReward.multiplier > 1 && (
                <span className="ml-1.5 text-[11px] font-normal text-[#D6BE8A]">
                  ({activeReward.multiplier}x)
                </span>
              )}
            </p>
            <p className="text-[12px] text-[#95A190] leading-tight truncate">
              {activeReward.tier === "base" ? "Focus logged" : `${activeReward.tier} bonus`}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setActiveReward(null)}
            aria-label="Dismiss reward notification"
            className="ml-1 p-1 rounded-[6px] text-[#95A190] hover:text-[#D2D8CD] hover:bg-[#282F24] transition-colors"
          >
            <IconX size={13} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
