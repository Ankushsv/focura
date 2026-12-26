"use client";

import { useState, useRef, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  IconPhoto,
  IconCheck,
  IconX,
  IconSparkles,
  IconAdjustments,
} from "@tabler/icons-react";

export interface BackgroundOption {
  id: string;
  name: string;
  category: string;
  icon: string;
  url: string;
}

export const BACKGROUND_OPTIONS: BackgroundOption[] = [
  { id: "none", name: "Pitch Void", category: "Minimal", icon: "🌌", url: "" },
  { id: "beach", name: "Tropical Beach", category: "Nature", icon: "🏖️", url: "/backgrounds/beach.jpg" },
  { id: "rainy", name: "Rainy Window", category: "Atmosphere", icon: "🌧️", url: "/backgrounds/rainy.jpg" },
  { id: "forest", name: "Misty Forest", category: "Nature", icon: "🌲", url: "/backgrounds/forest.jpg" },
  { id: "desert", name: "Sunset Dunes", category: "Nature", icon: "🏜️", url: "/backgrounds/desert.jpg" },
  { id: "space", name: "Cosmic Nebula", category: "Space", icon: "✨", url: "/backgrounds/space.jpg" },
  { id: "mountains", name: "Alpine Peaks", category: "Nature", icon: "🏔️", url: "/backgrounds/mountains.jpg" },
  { id: "city", name: "Tokyo Skyline", category: "Urban", icon: "🌃", url: "/backgrounds/city.jpg" },
  { id: "coffeeshop", name: "Cozy Cafe", category: "Urban", icon: "☕", url: "/backgrounds/coffeeshop.jpg" },
  { id: "tech", name: "Cyber Matrix", category: "Tech", icon: "💻", url: "/backgrounds/tech.jpg" },
];

interface BackgroundSelectorProps {
  selectedBg: string;
  onSelectBg: (id: string) => void;
  bgOpacity: number;
  onChangeOpacity: (opacity: number) => void;
  onlyWhenRunning: boolean;
  onToggleOnlyWhenRunning: (val: boolean) => void;
}

export default function BackgroundSelector({
  selectedBg,
  onSelectBg,
  bgOpacity,
  onChangeOpacity,
  onlyWhenRunning,
  onToggleOnlyWhenRunning,
}: BackgroundSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  const activeOption = BACKGROUND_OPTIONS.find((b) => b.id === selectedBg) || BACKGROUND_OPTIONS[0];

  return (
    <div className="relative inline-block" ref={popoverRef}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        title="Choose Focus Background Atmosphere"
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-medium transition shadow-sm ${
          selectedBg !== "none"
            ? "bg-[#2D3628] border-[#A794C8]/40 text-[#D6C7EB] hover:bg-[#A794C8]/15"
            : "bg-[#282F24] border-[#2F372B] text-[#B4BDB0] hover:text-[#ECEFE8] hover:border-[#3E4839]"
        }`}
      >
        <span className="text-sm">{activeOption.icon}</span>
        <span className="font-sans truncate max-w-[90px]">{activeOption.name}</span>
        <IconAdjustments size={11} className="opacity-60 ml-0.5" />
      </button>

      {/* Popover Card */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4, pointerEvents: "none" }}
            transition={{ duration: 0.14, ease: "easeOut" }}
            className="absolute right-0 top-full mt-2 z-50 w-80 sm:w-96 rounded-2xl border border-[#3E4839] bg-[#1F241C] p-4 shadow-[0_8px_24px_rgba(0,0,0,0.32)] space-y-3.5 select-none"
          >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[#2F372B] pb-2.5">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#A794C8]/12 text-[#A794C8] border border-[#A794C8]/30">
                <IconPhoto size={14} />
              </span>
              <div>
                <h3 className="text-xs font-bold text-[#ECEFE8] font-display">Focus Atmosphere</h3>
                <p className="text-[10px] text-[#848F7F]">Calm sensory backdrop</p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="w-6 h-6 rounded-lg bg-[#282F24] hover:bg-[#2D3628] text-[#B4BDB0] hover:text-[#ECEFE8] flex items-center justify-center transition"
            >
              <IconX size={13} />
            </button>
          </div>

          {/* Opacity / Dimmer Bar */}
          <div className="space-y-1.5 bg-[#161A14] rounded-xl p-2.5 border border-[#2F372B]">
            <div className="flex items-center justify-between text-[10px] font-mono">
              <span className="text-[#848F7F]">Wallpaper Prominence:</span>
              <span className="text-[#D6C7EB] font-bold tabular-nums">{Math.round(bgOpacity * 100)}%</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { label: "Subtle", val: 0.35 },
                { label: "Balanced", val: 0.55 },
                { label: "Vivid", val: 0.75 },
              ].map((lvl) => (
                <button
                  key={lvl.val}
                  type="button"
                  onClick={() => onChangeOpacity(lvl.val)}
                  className={`py-1 rounded-md text-[10px] font-mono font-medium border transition ${
                    Math.abs(bgOpacity - lvl.val) < 0.05
                      ? "bg-[#2D3628] border-[#A794C8] text-[#ECEFE8] font-bold"
                      : "bg-[#282F24] border-[#2F372B] text-[#848F7F] hover:text-[#ECEFE8]"
                  }`}
                >
                  {lvl.label}
                </button>
              ))}
            </div>
          </div>

          {/* When to show toggle */}
          <label className="flex items-center justify-between cursor-pointer px-1">
            <span className="text-[11px] text-[#B4BDB0] font-sans">
              Only show during active focus running
            </span>
            <input
              type="checkbox"
              checked={onlyWhenRunning}
              onChange={(e) => onToggleOnlyWhenRunning(e.target.checked)}
              className="accent-[#A794C8] rounded cursor-pointer"
            />
          </label>

          {/* Backgrounds Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
            {BACKGROUND_OPTIONS.map((bg) => {
              const isSelected = selectedBg === bg.id;
              return (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() => {
                    onSelectBg(bg.id);
                  }}
                  className={`relative group rounded-xl overflow-hidden border p-2 text-left transition flex flex-col justify-between h-20 ${
                    isSelected
                      ? "border-[#98A869] ring-1 ring-[#98A869]/40 shadow-lg"
                      : "border-[#2F372B] hover:border-[#3E4839] bg-[#282F24]"
                  }`}
                >
                  {/* Thumbnail Image or Void Backdrop */}
                  {bg.url ? (
                    <div
                      className="absolute inset-0 bg-cover bg-center transition-transform duration-300 group-hover:scale-105"
                      style={{ backgroundImage: `url('${bg.url}')` }}
                    >
                      <div className="absolute inset-0 bg-black/45 group-hover:bg-black/30 transition-colors" />
                    </div>
                  ) : (
                    <div className="absolute inset-0 bg-[#161A14] border border-[#2F372B]" />
                  )}

                  {/* Top: Icon & Check Badge */}
                  <div className="relative z-10 flex items-center justify-between w-full">
                    <span className="text-base drop-shadow-md">{bg.icon}</span>
                    {isSelected && (
                      <span className="w-4 h-4 rounded-full bg-[#98A869] text-[#161A14] flex items-center justify-center font-bold shadow-md">
                        <IconCheck size={11} strokeWidth={3} />
                      </span>
                    )}
                  </div>

                  {/* Bottom: Label */}
                  <div className="relative z-10">
                    <span className="text-[11px] font-bold text-[#ECEFE8] drop-shadow-md block truncate">
                      {bg.name}
                    </span>
                    <span className="text-[9px] font-mono text-[#B4BDB0] block uppercase tracking-wider">
                      {bg.category}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
