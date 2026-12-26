"use client";

import { useState, useEffect, useRef } from "react";
import { saveStrayThought, getLocalStrayThoughts, type StrayThought } from "@/lib/memory/strayThoughts";
import { bus } from "@/lib/events";
import {
  IconBrain,
  IconSparkles,
  IconCheck,
  IconPencil,
  IconPin,
  IconChevronDown,
  IconChevronUp,
  IconMinus,
} from "@tabler/icons-react";

interface WorkingMemoryScratchpadProps {
  taskTitle?: string;
  taskId?: string | null;
  compact?: boolean;
  onMinimize?: () => void;
}

export default function WorkingMemoryScratchpad({
  taskTitle,
  taskId,
  compact = false,
  onMinimize,
}: WorkingMemoryScratchpadProps) {
  const [intention, setIntention] = useState("");
  const [isEditingIntention, setIsEditingIntention] = useState(false);
  const [thoughtInput, setThoughtInput] = useState("");
  const [showToast, setShowToast] = useState(false);
  const [sessionThoughts, setSessionThoughts] = useState<StrayThought[]>([]);
  const [isExpanded, setIsExpanded] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Initialize intention from taskTitle or localStorage
  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("focura.timer.active_intention");
      if (saved) {
        setIntention(saved);
      } else if (taskTitle) {
        setIntention(`Focused on: ${taskTitle}`);
      }
    }
  }, [taskTitle]);

  const handleSaveIntention = (val: string) => {
    const trimmed = val.trim();
    setIntention(trimmed);
    setIsEditingIntention(false);
    if (typeof window !== "undefined") {
      localStorage.setItem("focura.timer.active_intention", trimmed);
    }
  };

  const handleAddThought = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = thoughtInput.trim();
    if (!trimmed) return;

    const saved = await saveStrayThought(trimmed, "thought", taskId);
    setSessionThoughts((prev) => [saved, ...prev]);
    setThoughtInput("");
    setShowToast(true);

    bus.emit("pet:react", {
      message: "Stray thought parked safely. Mind is clear.",
    });

    setTimeout(() => {
      setShowToast(false);
    }, 2500);
  };

  return (
    <div
      className={`w-full rounded-2xl border border-[#2F372B] bg-[#1F241C]/90 backdrop-blur-md shadow-xl transition-all select-none space-y-2.5 ${
        compact ? "p-3 max-w-none" : "p-3.5 max-w-xl mx-auto"
      }`}
    >
      {/* ── Top Row: Working Memory Anchor ── */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <IconPin size={compact ? 12 : 13} className="text-[#A794C8] shrink-0" />
          <span className="text-[10px] font-mono uppercase tracking-wider text-[#A794C8]/90 font-bold shrink-0">
            Intention:
          </span>

          {isEditingIntention ? (
            <input
              autoFocus
              type="text"
              value={intention}
              onChange={(e) => setIntention(e.target.value)}
              onBlur={(e) => handleSaveIntention(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSaveIntention(e.currentTarget.value);
                if (e.key === "Escape") setIsEditingIntention(false);
              }}
              placeholder="What train of thought are you holding?"
              className="bg-[#161A14] border border-[#A794C8] rounded px-2 py-0.5 text-xs text-[#ECEFE8] placeholder-[#848F7F] focus:outline-none flex-1 font-sans"
            />
          ) : (
            <span
              onClick={() => setIsEditingIntention(true)}
              className="text-xs text-[#ECEFE8] truncate cursor-pointer hover:text-[#D6C7EB] transition font-medium flex items-center gap-1.5"
              title="Click to edit what you're holding in working memory"
            >
              <span className="truncate">{intention || taskTitle || "Holding focus..."}</span>
              <IconPencil size={11} className="text-[#848F7F] hover:text-[#ECEFE8] shrink-0" />
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {sessionThoughts.length > 0 && (
            <button
              type="button"
              onClick={() => setIsExpanded((v) => !v)}
              className="flex items-center gap-1 text-[10px] font-mono text-[#B4BDB0] hover:text-[#ECEFE8] transition tabular-nums"
            >
              <span>Parked ({sessionThoughts.length})</span>
              {isExpanded ? <IconChevronUp size={12} /> : <IconChevronDown size={12} />}
            </button>
          )}

          {onMinimize && (
            <button
              type="button"
              onClick={onMinimize}
              title="Minimize to floating draggable icon"
              className="p-1 rounded text-[#848F7F] hover:text-[#ECEFE8] hover:bg-[#282F24] transition"
            >
              <IconMinus size={12} />
            </button>
          )}
        </div>
      </div>

      {/* ── Bottom Row: Stray Thought Offloader Input ── */}
      <form onSubmit={handleAddThought} className="relative flex items-center gap-2">
        <div className="relative flex-1">
          <input
            ref={inputRef}
            type="text"
            value={thoughtInput}
            onChange={(e) => setThoughtInput(e.target.value)}
            placeholder={compact ? "Park stray thought... (Enter)" : "Intrusive thought? Type & press Enter..."}
            className={`w-full bg-[#282F24] border border-[#2F372B] hover:border-[#3E4839] focus:border-[#A794C8] rounded-xl px-3 py-1.5 text-xs text-[#ECEFE8] placeholder:text-[#848F7F] focus:outline-none transition font-sans ${
              compact ? "pr-16" : "pr-20"
            }`}
          />

          {showToast && (
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] font-mono text-[#98A869] font-bold flex items-center gap-1 animate-fade-in bg-[#161A14] px-1.5 py-0.5 rounded border border-[#98A869]/40">
              <IconCheck size={10} /> Saved
            </span>
          )}
        </div>

        <button
          type="submit"
          disabled={!thoughtInput.trim()}
          className="shrink-0 px-2.5 py-1.5 rounded-xl bg-[#A794C8]/15 hover:bg-[#A794C8]/25 disabled:opacity-30 border border-[#A794C8]/40 text-[#D6C7EB] text-xs font-mono font-bold transition active:scale-95 flex items-center gap-1"
          title="Deposit thought without switching tabs"
        >
          <IconSparkles size={11} />
          <span>Park</span>
        </button>
      </form>

      {/* ── Expandable Parked Thoughts Peek ── */}
      {isExpanded && sessionThoughts.length > 0 && (
        <div className="pt-2 border-t border-[#2F372B] space-y-1.5 max-h-32 overflow-y-auto">
          <span className="text-[10px] font-mono text-[#848F7F] uppercase tracking-wider block">
            Thoughts safely offloaded during this session:
          </span>
          {sessionThoughts.map((t) => (
            <div
              key={t.id}
              className="p-1.5 rounded-lg bg-[#282F24] border border-[#2F372B] text-[11px] text-[#B4BDB0] flex items-center justify-between"
            >
              <span className="truncate">{t.text}</span>
              <span className="text-[9px] font-mono text-[#98A869] shrink-0 ml-2">Stored</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
