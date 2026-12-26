"use client";

import { useState, useEffect } from "react";
import Mascot from "@/components/pet/Mascot";
import { bus } from "@/lib/events";
import { fireConfetti } from "@/lib/confetti";
import {
  IconCoffee,
  IconSparkles,
  IconHeart,
  IconChevronDown,
  IconChevronUp,
  IconMaximize,
  IconMinimize,
} from "@tabler/icons-react";

interface BodyDoubleCompanionProps {
  running: boolean;
  isBreakMode: boolean;
  taskTitle?: string;
}

export default function BodyDoubleCompanion({
  running,
  isBreakMode,
  taskTitle,
}: BodyDoubleCompanionProps) {
  const [isCompact, setIsCompact] = useState(false);
  const [fistBumps, setFistBumps] = useState(0);
  const [showHeart, setShowHeart] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("focura.body_double.compact");
      if (saved === "1") setIsCompact(true);
    }
  }, []);

  const toggleCompact = () => {
    setIsCompact((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        localStorage.setItem("focura.body_double.compact", next ? "1" : "0");
      }
      return next;
    });
  };

  const handleFistBump = () => {
    setFistBumps((c) => c + 1);
    setShowHeart(true);
    fireConfetti();
    bus.emit("pet:react", {
      message: "🐾 Mona gives you a focused high-five! We're building greatness together.",
    });
    setTimeout(() => setShowHeart(false), 2000);
  };

  // Status badges & text
  const statusBadge = isBreakMode
    ? { text: "Resting with You", color: "text-[#98A869] bg-[#98A869]/10 border-[#98A869]/25", dot: "bg-[#98A869]" }
    : running
    ? { text: "Co-Working in Flow", color: "text-[#D6C7EB] bg-[#A794C8]/12 border-[#A794C8]/30", dot: "bg-[#A794C8]" }
    : { text: "Paused", color: "text-[#C8AE7D] bg-[#C8AE7D]/10 border-[#C8AE7D]/25", dot: "bg-[#C8AE7D]" };

  const partnerDialogue = isBreakMode
    ? "Taking a restful break. Hydrate and stretch your shoulders."
    : running
    ? `Quietly working beside you on "${taskTitle || "your focus session"}".`
    : "Holding your place while you pause. Ready whenever you are.";

  return (
    <div className="w-full max-w-xl mx-auto select-none transition-all duration-300">
      <div className="rounded-2xl border border-[#2F372B] bg-[#1F241C] p-4 relative overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#2F372B] pb-2.5 mb-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono uppercase tracking-wider text-[#848F7F] font-semibold">
              Body Double Partner
            </span>
            <span
              className={`text-[10px] font-mono px-2 py-0.5 rounded-full border flex items-center gap-1 font-semibold ${statusBadge.color}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${statusBadge.dot}`} />
              {statusBadge.text}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleFistBump}
              className="px-2 py-0.5 rounded-lg bg-[#282F24] hover:bg-[#2D3628] text-[#B4BDB0] hover:text-[#D6C7EB] border border-[#2F372B] text-[10px] font-mono flex items-center gap-1 transition active:scale-95"
              title="Silent Co-Working Check-In"
            >
              <IconSparkles size={11} className="text-[#C8AE7D]" />
              <span>Check-In</span>
              {fistBumps > 0 && <span className="opacity-70">({fistBumps})</span>}
            </button>

            <button
              type="button"
              onClick={toggleCompact}
              className="p-1 rounded-lg bg-[#282F24] hover:bg-[#2D3628] text-[#848F7F] hover:text-[#ECEFE8] border border-[#2F372B] transition"
              title={isCompact ? "Expand Co-Working View" : "Compact Co-Working View"}
            >
              {isCompact ? <IconMaximize size={12} /> : <IconMinimize size={12} />}
            </button>
          </div>
        </div>

        {/* Content */}
        {!isCompact ? (
          <div className="flex items-center gap-4 py-1">
            {/* Mona at Mini Desk */}
            <div className="relative shrink-0 flex flex-col items-center justify-center">
              <div
                onClick={handleFistBump}
                className="w-16 h-16 rounded-2xl bg-[#282F24] border border-[#3E4839] flex items-center justify-center cursor-pointer hover:border-[#8E7AA6] transition active:scale-95 relative group"
              >
                <div className={running && !isBreakMode ? "" : "opacity-90"}>
                  <Mascot size={46} state={isBreakMode ? "rest" : running ? "focus" : "idle"} />
                </div>

                {/* Floating Heart Reaction */}
                {showHeart && (
                  <div className="absolute -top-2 -right-2 text-[#D4846A]">
                    <IconHeart size={15} className="fill-current" />
                  </div>
                )}
              </div>
            </div>

            {/* Partner Dialogue & ADHD Social Anchor */}
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-xs text-[#ECEFE8] font-sans leading-relaxed">
                &ldquo;{partnerDialogue}&rdquo;
              </p>
              <p className="text-[10px] font-mono text-[#848F7F]">
                Body doubling reduces initiation friction through quiet shared presence.
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between text-xs py-0.5">
            <div className="flex items-center gap-2 truncate">
              <Mascot size={22} state={running && !isBreakMode ? "focus" : "idle"} />
              <span className="text-[#B4BDB0] truncate text-[11px] font-sans">
                {running && !isBreakMode
                  ? "Mona is working alongside you."
                  : "Mona is standing by."}
              </span>
            </div>
            <button
              onClick={handleFistBump}
              className="text-[10px] font-mono text-[#98A869] hover:text-[#ECEFE8] transition shrink-0 ml-2"
            >
              Check-In
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
