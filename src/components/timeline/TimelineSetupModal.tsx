"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface TimelineSetupModalProps {
  onComplete: (wakeHour: number, sleepHour: number) => void;
}

const HOUR_OPTIONS = Array.from({ length: 24 }, (_, i) => {
  const ampm = i < 12 ? "AM" : "PM";
  const h = i === 0 ? 12 : i > 12 ? i - 12 : i;
  return { value: i, label: `${h}:00 ${ampm}` };
});

export default function TimelineSetupModal({ onComplete }: TimelineSetupModalProps) {
  const [wakeHour, setWakeHour] = useState(6);
  const [sleepHour, setSleepHour] = useState(23);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm"
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 28 }}
          className="relative w-full max-w-md mx-4 rounded-2xl border border-[#2F372B] bg-[#1F241C] p-8 shadow-2xl"
        >
          {/* Subtle gradient highlight */}
          <div className="pointer-events-none absolute inset-0 rounded-2xl bg-gradient-to-br from-[#A794C8]/8 via-transparent to-[#5C728E]/5" />

          <div className="relative z-10 space-y-6">
            {/* Header */}
            <div className="text-center space-y-2">
              <div className="text-4xl">📅</div>
              <h2 className="font-display font-bold text-xl text-[#ECEFE8]">
                Set Up Your Daily Rhythm
              </h2>
              <p className="text-sm text-[#B4BDB0] font-sans">
                Tell us your active hours so we can structure your timeline.
                <br />
                <span className="text-[#848F7F] text-xs font-mono">You can update this anytime in Settings.</span>
              </p>
            </div>

            {/* Wake Time */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#B4BDB0] font-mono">
                <span>🌅</span>
                Wake Up Time
              </label>
              <select
                value={wakeHour}
                onChange={e => setWakeHour(Number(e.target.value))}
                className="w-full rounded-xl border border-[#2F372B] bg-[#282F24] px-4 py-3 text-sm font-sans text-[#ECEFE8] focus:border-[#A794C8] focus:outline-none focus:ring-1 focus:ring-[#A794C8]/30 transition"
              >
                {HOUR_OPTIONS.slice(0, 18).map(opt => (
                  <option key={opt.value} value={opt.value} className="bg-[#282F24] text-[#ECEFE8]">{opt.label}</option>
                ))}
              </select>
            </div>

            {/* Sleep Time */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#B4BDB0] font-mono">
                <span>😴</span>
                Sleep Target
              </label>
              <select
                value={sleepHour}
                onChange={e => setSleepHour(Number(e.target.value))}
                className="w-full rounded-xl border border-[#2F372B] bg-[#282F24] px-4 py-3 text-sm font-sans text-[#ECEFE8] focus:border-[#A794C8] focus:outline-none focus:ring-1 focus:ring-[#A794C8]/30 transition"
              >
                {HOUR_OPTIONS.slice(18).concat(HOUR_OPTIONS.slice(0, 6)).map(opt => (
                  <option key={opt.value} value={opt.value} className="bg-[#282F24] text-[#ECEFE8]">{opt.label}</option>
                ))}
              </select>
            </div>

            {/* Note */}
            <p className="text-[11px] text-[#848F7F] font-mono text-center">
              The timeline provides a full 24-hour canvas, highlighting your core wake window.
            </p>

            {/* CTA */}
            <div className="space-y-2">
              <button
                onClick={() => onComplete(wakeHour, sleepHour)}
                className="w-full rounded-xl bg-[#A794C8] hover:bg-[#B8A6D9] py-3 text-sm font-semibold font-sans text-[#161A14] shadow-sm hover:scale-[1.01] active:scale-[0.98] transition"
              >
                Save & Enter Timeline
              </button>
              <button
                onClick={() => onComplete(7, 23)}
                className="w-full rounded-xl bg-[#282F24] hover:bg-[#2D3628] border border-[#2F372B] py-2 text-xs font-sans text-[#B4BDB0] hover:text-[#ECEFE8] transition"
              >
                Use Standard Schedule (7:00 AM – 11:00 PM)
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
