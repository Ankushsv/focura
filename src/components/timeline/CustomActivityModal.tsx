"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { type LifeCategory } from "@/lib/timeline/types";

interface CustomActivityModalProps {
  onClose: () => void;
  onSave: (cat: LifeCategory) => void;
}

const EMOJI_OPTIONS = [
  "🏃","🧘","📚","🎮","🎨","🎵","☕","🍕","💻","🛁",
  "🛒","🧹","📞","🌳","🏊","🚴","✍️","🤝","😴","🧠",
  "🎯","🌍","📝","🏠","💪","🎤","🎬","🌺","🚀","⚡",
];

const DURATION_OPTIONS = [5, 10, 15, 20, 30, 45, 60, 90, 120, 180];

export default function CustomActivityModal({ onClose, onSave }: CustomActivityModalProps) {
  const [emoji, setEmoji] = useState("🎯");
  const [label, setLabel] = useState("");
  const [duration, setDuration] = useState(30);
  const [showEmojiGrid, setShowEmojiGrid] = useState(false);

  const handleSave = () => {
    if (!label.trim()) return;
    onSave({
      id: `custom-${Date.now()}`,
      emoji,
      label: label.trim(),
      defaultDurationMinutes: duration,
      color: "rgba(167,148,200,0.12)",
    });
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 28 }}
          className="w-full max-w-sm mx-4 rounded-2xl border border-[#2F372B] bg-[#1F241C] p-6 shadow-2xl space-y-4"
          onClick={e => e.stopPropagation()}
        >
          <h3 className="font-display font-semibold text-sm text-[#ECEFE8]">Create Custom Activity</h3>

          {/* Emoji picker */}
          <div className="space-y-2">
            <label className="text-[10px] font-semibold uppercase tracking-wider text-[#848F7F] font-mono">Icon</label>
            <button
              onClick={() => setShowEmojiGrid(p => !p)}
              className="flex items-center gap-3 rounded-xl border border-[#2F372B] bg-[#282F24] px-4 py-2.5 text-sm w-full hover:border-[#A794C8]/40 transition"
            >
              <span className="text-xl">{emoji}</span>
              <span className="text-xs text-[#848F7F] font-sans">Click to change icon</span>
            </button>
            {showEmojiGrid && (
              <div className="grid grid-cols-10 gap-1 p-2 rounded-xl border border-[#2F372B] bg-[#282F24] max-h-36 overflow-y-auto">
                {EMOJI_OPTIONS.map(e => (
                  <button
                    key={e}
                    onClick={() => { setEmoji(e); setShowEmojiGrid(false); }}
                    className={`text-base rounded-lg p-1 hover:bg-[#2D3628] transition ${emoji === e ? "bg-[#2D3628] ring-1 ring-[#A794C8]/50" : ""}`}
                  >
                    {e}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Label input */}
          <div className="space-y-2">
            <label className="text-[10px] font-semibold uppercase tracking-wider text-[#848F7F] font-mono">Activity Name</label>
            <input
              type="text"
              value={label}
              onChange={e => setLabel(e.target.value)}
              placeholder="e.g. Evening Walk"
              maxLength={32}
              className="w-full rounded-xl border border-[#2F372B] bg-[#282F24] px-4 py-2.5 text-sm font-sans text-[#ECEFE8] placeholder:text-[#848F7F] focus:border-[#A794C8] focus:outline-none transition"
            />
          </div>

          {/* Duration picker */}
          <div className="space-y-2">
            <label className="text-[10px] font-semibold uppercase tracking-wider text-[#848F7F] font-mono">Default Duration</label>
            <div className="grid grid-cols-5 gap-1.5">
              {DURATION_OPTIONS.map(d => (
                <button
                  key={d}
                  onClick={() => setDuration(d)}
                  className={`rounded-xl py-2 text-[11px] font-mono tabular-nums font-medium transition ${
                    duration === d
                      ? "bg-[#A794C8]/15 border border-[#A794C8]/40 text-[#D6C7EB]"
                      : "border border-[#2F372B] bg-[#282F24] text-[#848F7F] hover:border-[#3E4839] hover:text-[#ECEFE8]"
                  }`}
                >
                  {d}m
                </button>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-2">
            <button
              onClick={onClose}
              className="flex-1 rounded-xl border border-[#2F372B] bg-[#282F24] hover:bg-[#2D3628] py-2.5 text-xs font-semibold font-sans text-[#B4BDB0] hover:text-[#ECEFE8] transition"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={!label.trim()}
              className="flex-1 rounded-xl bg-[#A794C8] hover:bg-[#B8A6D9] py-2.5 text-xs font-semibold font-sans text-[#161A14] disabled:opacity-40 disabled:cursor-not-allowed transition shadow-sm"
            >
              Add Activity
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
