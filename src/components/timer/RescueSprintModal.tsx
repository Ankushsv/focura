"use client";

import { useState } from "react";
import { useTimer } from "@/components/providers/TimerProvider";
import Mascot from "@/components/pet/Mascot";
import { bus } from "@/lib/events";
import {
  IconBolt,
  IconSparkles,
  IconRocket,
  IconCheck,
  IconX,
  IconShieldCheck,
  IconArrowRight,
} from "@tabler/icons-react";

interface RescueSprintModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const QUICK_MICRO_ACTIONS = [
  { icon: "📄", text: "Open file & read the first 2 lines" },
  { icon: "✍️", text: "Write 1 messy, imperfect rough sentence" },
  { icon: "💻", text: "Launch terminal or open IDE workspace" },
  { icon: "🔍", text: "Read the project / issue prompt once" },
  { icon: "🧹", text: "Clear 3 physical clutter items off desk" },
];

export default function RescueSprintModal({ isOpen, onClose }: RescueSprintModalProps) {
  const [selectedAction, setSelectedAction] = useState(QUICK_MICRO_ACTIONS[0].text);
  const [customAction, setCustomAction] = useState("");
  const { setMinutes, setIsRescueMode, setRescueMicroGoal, begin, setSelectedSoundscapeId } =
    useTimer() as any;

  if (!isOpen) return null;

  const handleLaunch = () => {
    const finalGoal = customAction.trim() || selectedAction;
    setMinutes(3);
    setIsRescueMode(true);
    setRescueMicroGoal(finalGoal);
    setSelectedSoundscapeId("binaural-gamma"); // 40Hz binaural beats stimulates working memory
    onClose();
    begin();
    bus.emit("pet:react", {
      message: "3 minutes on the clock. Just this one small step.",
    });
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-[#161A14]/85 backdrop-blur-md select-none p-4 animate-fade-in">
      <div className="relative w-full max-w-lg rounded-2xl bg-[#1F241C] border border-[#3E4839] shadow-2xl p-6 overflow-hidden">
        {/* Subtle top indicator bar */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-[#C8AE7D]" />

        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-[#2F372B]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#C8AE7D]/15 border border-[#C8AE7D]/30 flex items-center justify-center text-[#C8AE7D]">
              <IconBolt size={22} className="fill-current" />
            </div>
            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#C8AE7D] font-bold flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#C8AE7D]" />
                Anti-Paralysis Protocol
              </span>
              <h2 className="text-base font-bold text-[#ECEFE8] tracking-tight font-display">
                3-Minute Starter Sprint
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-[#848F7F] hover:text-[#ECEFE8] p-1 rounded-lg hover:bg-[#282F24] transition"
          >
            <IconX size={16} />
          </button>
        </div>

        {/* Scientific Core Explanation */}
        <div className="my-4 p-3.5 rounded-xl bg-[#282F24] border border-[#2F372B] flex items-center gap-3.5">
          <Mascot size={42} state="focus" />
          <div className="text-xs text-[#B4BDB0] leading-relaxed font-sans">
            <span className="font-semibold text-[#ECEFE8]">The Low-Stakes Contract:</span> You only have to stay for <strong className="text-[#C8AE7D]">180 seconds</strong>. No finishing required. You have full permission to stop when the bell rings.
          </div>
        </div>

        {/* Step: Pick a Micro-Target */}
        <div className="space-y-3">
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#848F7F] font-mono">
            Step 1: Pick ONE small physical action for 3 minutes
          </label>

          <div className="space-y-1.5">
            {QUICK_MICRO_ACTIONS.map((item) => {
              const isSelected = selectedAction === item.text && !customAction;
              return (
                <button
                  key={item.text}
                  type="button"
                  onClick={() => {
                    setSelectedAction(item.text);
                    setCustomAction("");
                  }}
                  className={`w-full text-left px-3 py-2 rounded-xl border text-xs font-medium transition flex items-center justify-between ${
                    isSelected
                      ? "bg-[#2D3628] border-[#C8AE7D]/50 text-[#ECEFE8] shadow-sm"
                      : "bg-[#282F24] border-[#2F372B] text-[#B4BDB0] hover:bg-[#2D3628] hover:text-[#ECEFE8]"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span>{item.icon}</span>
                    <span>{item.text}</span>
                  </span>
                  {isSelected && <IconCheck size={14} className="text-[#C8AE7D] shrink-0" />}
                </button>
              );
            })}
          </div>

          {/* Or custom micro action */}
          <div>
            <input
              type="text"
              placeholder="Or write your own 3-minute micro-action..."
              value={customAction}
              onChange={(e) => setCustomAction(e.target.value)}
              maxLength={70}
              className="w-full px-3.5 py-2 rounded-xl bg-[#282F24] border border-[#2F372B] text-xs text-[#ECEFE8] placeholder-[#848F7F] focus:outline-none focus:border-[#A794C8] transition font-sans"
            />
          </div>
        </div>

        {/* Footer CTAs */}
        <div className="mt-6 pt-4 border-t border-[#2F372B] flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 text-[11px] text-[#848F7F] font-mono">
            <IconShieldCheck size={14} className="text-[#98A869]" />
            <span>40Hz Gamma Focus Audio Auto-Engaged</span>
          </div>

          <button
            type="button"
            onClick={handleLaunch}
            className="px-5 py-2.5 rounded-xl bg-[#A794C8] hover:bg-[#B8A6D9] active:scale-95 text-[#161A14] text-xs font-bold font-sans flex items-center gap-2 shadow-lg transition"
          >
            Start Sprint (180s)
            <IconArrowRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
