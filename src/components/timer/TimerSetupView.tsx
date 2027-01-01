"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import type { Task } from "@/lib/tasks/types";
import type { GhostOpponentMode } from "@/lib/timer/ghostRace";
import { getSavedLoadout, saveLoadout, type FocusLoadout } from "@/lib/timer/loadout";
import { BUILT_IN_PRESETS, type CustomMix } from "@/lib/music/audioEngine";
import BackgroundSelector from "@/components/timer/BackgroundSelector";
import TimeRollerPicker from "@/components/timer/TimeRollerPicker";
import JourneyPicker from "@/components/timer/JourneyPicker";
import type { VisualThemeId } from "@/lib/timer/journeys";
import { Badge, Button, Card } from "@/components/ui";
import {
  IconTarget,
  IconClock,
  IconPlayerPlay,
  IconRotate,
  IconVolume,
  IconCheck,
  IconFlame,
  IconShieldLock,
  IconBrandSpotify,
  IconBolt,
  IconRocket,
  IconChevronDown,
  IconChevronUp,
  IconPlus,
} from "@tabler/icons-react";

export interface TimerSetupViewProps {
  timerMode: "normal" | "challenge";
  setTimerMode: (mode: "normal" | "challenge") => void;
  isHardcoreChallenge: boolean;
  setIsHardcoreChallenge: (v: boolean) => void;
  selectedBg: string;
  onSelectBg: (id: string) => void;
  bgOpacity: number;
  onChangeBgOpacity: (val: number) => void;
  onlyWhenRunning: boolean;
  onToggleOnlyWhenRunning: (val: boolean) => void;
  strictMode: boolean;
  onToggleStrictMode: () => void;
  task: Task | null | undefined;
  taskId: string;
  setTaskId: (id: string) => void;
  activeTasks: Task[];
  onAddTask?: (title: string) => void;
  onOpenRescueModal: () => void;
  isGentleMode: boolean;
  setupTimingMode: "blocks" | "pomo";
  setSetupTimingMode: (mode: "blocks" | "pomo") => void;
  cycleMode: string;
  setCycleMode: (mode: any) => void;
  currentLengths: number[];
  minutes: number;
  setMinutes: (m: number) => void;
  isCustomMode: boolean;
  setIsCustomMode: (v: boolean) => void;
  setIsRescueMode: (v: boolean) => void;
  ghostMode: GhostOpponentMode;
  setGhostMode: (mode: GhostOpponentMode) => void;
  ghostLabel: string;
  selectedSoundscapeId: string;
  setSelectedSoundscapeId: (id: string) => void;
  customSoundscapes: CustomMix[];
  muted: boolean;
  setMuted: (v: boolean) => void;
  soundVolume: number;
  setSoundVolume: (v: number) => void;
  visualTheme?: VisualThemeId;
  onSelectVisualTheme?: (theme: VisualThemeId) => void;
  onBegin: () => void;
}

const ONE_TAP_PRESETS = [
  { id: "warmup", label: "Warm up", minutes: 3, hint: "Low-pressure start" },
  { id: "steady", label: "Steady", minutes: 25, hint: "Balanced block" },
  { id: "deep", label: "Deep", minutes: 50, hint: "Uninterrupted flow" },
] as const;

export default function TimerSetupView({
  timerMode,
  setTimerMode,
  isHardcoreChallenge,
  setIsHardcoreChallenge,
  selectedBg,
  onSelectBg,
  bgOpacity,
  onChangeBgOpacity,
  onlyWhenRunning,
  onToggleOnlyWhenRunning,
  strictMode,
  onToggleStrictMode,
  task,
  taskId,
  setTaskId,
  activeTasks,
  onAddTask,
  onOpenRescueModal,
  isGentleMode,
  setupTimingMode,
  setSetupTimingMode,
  cycleMode,
  setCycleMode,
  currentLengths,
  minutes,
  setMinutes,
  isCustomMode,
  setIsCustomMode,
  setIsRescueMode,
  ghostMode,
  setGhostMode,
  ghostLabel,
  selectedSoundscapeId,
  setSelectedSoundscapeId,
  customSoundscapes,
  muted,
  setMuted,
  soundVolume,
  setSoundVolume,
  visualTheme = "ring",
  onSelectVisualTheme,
  onBegin,
}: TimerSetupViewProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showTaskList, setShowTaskList] = useState(false);
  const [showQuickAddTask, setShowQuickAddTask] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [showSoundscapeMenu, setShowSoundscapeMenu] = useState(false);
  const [savedLoadout, setSavedLoadout] = useState<FocusLoadout | null>(null);
  const soundscapeRef = useRef<HTMLDivElement>(null);

  const handleQuickAddTask = () => {
    const trimmed = newTaskTitle.trim();
    if (!trimmed || !onAddTask) return;
    onAddTask(trimmed);
    setNewTaskTitle("");
    setShowQuickAddTask(false);
    setShowTaskList(false);
  };

  useEffect(() => {
    setSavedLoadout(getSavedLoadout());
  }, []);

  useEffect(() => {
    if (!showSoundscapeMenu) return;
    const onDown = (e: MouseEvent) => {
      if (soundscapeRef.current && !soundscapeRef.current.contains(e.target as Node)) {
        setShowSoundscapeMenu(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowSoundscapeMenu(false);
    };
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [showSoundscapeMenu]);

  const soundscapeOptions = [
    { id: "muted", name: "Silence" },
    { id: "hums", name: "Phase Hums" },
    ...BUILT_IN_PRESETS.map((p) => ({ id: p.id, name: p.name })),
    ...customSoundscapes.map((c) => ({ id: c.id, name: `${c.name} (Custom)` })),
  ];
  const activeSoundscapeLabel =
    soundscapeOptions.find((o) => o.id === selectedSoundscapeId)?.name || "Silence";

  const selectPreset = (presetMinutes: number) => {
    setSetupTimingMode("blocks");
    setCycleMode("single");
    setIsCustomMode(false);
    setMinutes(presetMinutes);
    if (presetMinutes === 3) {
      // Consensus rule: Warm up 3m never auto-escalates into Challenge Mode
      setTimerMode("normal");
      setIsRescueMode(true);
    } else {
      setIsRescueMode(false);
    }
  };

  return (
    <div className="flex-1 max-w-2xl mx-auto w-full flex flex-col justify-start pt-4 pb-6 space-y-5">
      {/* Minimal Header */}
      <div className="flex items-center justify-between gap-3 border-b border-[#2F372B] pb-3">
        <div className="flex items-center gap-2.5">
          <h1 className="text-[20px] leading-[28px] font-display font-semibold text-[#ECEFE8] tracking-[-0.02em]">
            Focus Timer
          </h1>
          <Badge variant="sage" className="font-mono text-[11px] font-medium">
            Ready
          </Badge>
          {timerMode === "challenge" && (
            <Badge variant="terracotta" className="font-mono text-[11px] font-medium">
              {isHardcoreChallenge ? "Hardcore" : "Challenge"}
            </Badge>
          )}
          {isGentleMode && (
            <Badge variant="sand" className="font-mono text-[11px] font-medium">
              Gentle
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <BackgroundSelector
            selectedBg={selectedBg}
            onSelectBg={onSelectBg}
            bgOpacity={bgOpacity}
            onChangeOpacity={onChangeBgOpacity}
            onlyWhenRunning={onlyWhenRunning}
            onToggleOnlyWhenRunning={onToggleOnlyWhenRunning}
          />
        </div>
      </div>

      {/* Spotlight Task Slot */}
      <Card className="p-4 sm:p-5 space-y-3 bg-[#1F241C]">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.06em] text-[#848F7F] flex items-center gap-1.5">
            <IconTarget size={14} className="text-[#A794C8]" /> Current Focus
          </span>
          <div className="flex items-center gap-3">
            {onAddTask && (
              <button
                type="button"
                onClick={() => {
                  setShowQuickAddTask((v) => !v);
                  setShowTaskList(false);
                }}
                className="text-[11px] font-mono text-[#7EB59B] hover:text-[#ECEFE8] flex items-center gap-1"
              >
                <IconPlus size={12} />
                {showQuickAddTask ? "Cancel" : "New task"}
              </button>
            )}
            {taskId && (
              <button
                type="button"
                onClick={() => setTaskId("")}
                className="text-[11px] font-mono text-[#848F7F] hover:text-[#ECEFE8]"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setShowTaskList((v) => !v);
                setShowQuickAddTask(false);
              }}
              className="text-[11px] font-mono text-[#A794C8] hover:text-[#D6C7EB]"
            >
              {showTaskList ? "Hide queue" : activeTasks.length > 0 ? "Switch task" : "Tasks"}
            </button>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {showQuickAddTask && onAddTask && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.14, ease: "easeOut" }}
              className="flex items-center gap-2 pt-1"
            >
              <input
                type="text"
                autoFocus
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleQuickAddTask();
                  } else if (e.key === "Escape") {
                    setShowQuickAddTask(false);
                  }
                }}
                placeholder="What are you focusing on?"
                className="flex-1 rounded-[8px] border border-[#606F58] bg-[#282F24] px-3 py-2 text-[13px] text-[#ECEFE8] placeholder:text-[#95A190] focus:border-[#A794C8] focus:outline-none"
              />
              <Button
                variant="primary"
                size="sm"
                onClick={handleQuickAddTask}
                disabled={!newTaskTitle.trim()}
                className="shrink-0 px-3 py-2"
              >
                Add & Lock
              </Button>
            </motion.div>
          )}
        </AnimatePresence>

        {task && taskId ? (
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[15px] font-semibold text-[#ECEFE8] truncate">{task.title}</p>
              {task.subtasks && task.subtasks.find((s) => !s.done) && (
                <p className="text-[12px] text-[#D6C7EB] font-mono mt-0.5 truncate">
                  Next: {task.subtasks.find((s) => !s.done)?.text}
                </p>
              )}
            </div>
            <Badge variant="lavender" className="shrink-0 font-mono text-[10px]">
              {task.priority || "P1"}
            </Badge>
          </div>
        ) : (
          <p className="text-[14px] text-[#B4BDB0]">
            Free focus — or pick a task from your queue.
          </p>
        )}

        <AnimatePresence initial={false}>
        {showTaskList && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.14, ease: "easeOut" }}
            className="pt-2 border-t border-[#2F372B] space-y-1.5 max-h-48 overflow-y-auto pr-1"
          >
            {activeTasks.length > 0 ? (
              activeTasks.slice(0, 8).map((t) => {
                const isSelected = taskId === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setTaskId(t.id);
                      setShowTaskList(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-[8px] border transition text-xs flex items-center justify-between ${
                      isSelected
                        ? "bg-[#2D3628] border-[#A794C8] text-[#ECEFE8]"
                        : "bg-[#282F24]/50 border-[#2F372B] text-[#B4BDB0] hover:bg-[#282F24] hover:text-[#ECEFE8]"
                    }`}
                  >
                    <span className="font-medium truncate pr-2">{t.title}</span>
                    {isSelected && <IconCheck size={14} className="text-[#A794C8] shrink-0" />}
                  </button>
                );
              })
            ) : (
              <div className="py-2 text-center text-xs text-[#848F7F]">
                No pending tasks.{" "}
                <Link href="/app/tasks" className="text-[#A794C8] hover:underline">
                  Open Task Board
                </Link>
              </div>
            )}
          </motion.div>
        )}
        </AnimatePresence>
      </Card>

      {/* One-Tap Zero-Jargon Presets */}
      {savedLoadout && (
        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-[10px] bg-[#1F241C] border border-[#2F372B] text-xs">
          <span className="text-[#848F7F] font-mono truncate">
            Last loadout:{" "}
            <span className="text-[#ECEFE8]">{savedLoadout.taskTitle}</span> ·{" "}
            <span className="text-[#D6C7EB]">{savedLoadout.minutes}m</span>
          </span>
          <button
            type="button"
            onClick={() => {
              if (savedLoadout.taskId) setTaskId(savedLoadout.taskId);
              setMinutes(savedLoadout.minutes);
              setSetupTimingMode("blocks");
              setCycleMode("single");
              setIsCustomMode(![3, 25, 50].includes(savedLoadout.minutes));
              onBegin();
            }}
            className="shrink-0 px-2.5 py-1 rounded-[6px] bg-[#2D3628] hover:bg-[#3E4839] border border-[#3E4839] text-[#D6C7EB] font-mono text-[11px] font-medium transition-colors"
          >
            Re-drop →
          </button>
        </div>
      )}

      <div className="grid grid-cols-3 gap-3">
        {ONE_TAP_PRESETS.map((preset) => {
          const isSelected =
            !isCustomMode && setupTimingMode === "blocks" && minutes === preset.minutes;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => selectPreset(preset.minutes)}
              className={`rounded-[12px] border p-4 text-left transition-colors ${
                isSelected
                  ? "bg-[#2D3628] border-[#A794C8] text-[#ECEFE8]"
                  : "bg-[#1F241C] border-[#2F372B] text-[#B4BDB0] hover:bg-[#282F24] hover:text-[#ECEFE8]"
              }`}
            >
              <div className="font-display font-semibold text-[15px] text-[#ECEFE8]">
                {preset.label}
              </div>
              <div className="font-mono text-[20px] font-semibold text-[#D6C7EB] mt-0.5 tabular-nums">
                {preset.minutes}m
              </div>
              <div className="text-[11px] text-[#848F7F] mt-1">{preset.hint}</div>
            </button>
          );
        })}
      </div>

      {/* Primary Launch Button */}
      <div className="flex flex-col items-center space-y-2 pt-1">
        <Button
          variant={timerMode === "challenge" ? "danger" : "primary"}
          size="lg"
          onClick={() => {
            const nextLoadout = saveLoadout({
              taskId: taskId || null,
              taskTitle: task?.title || "Free Focus",
              minutes,
            });
            setSavedLoadout(nextLoadout);
            onBegin();
          }}
          className={`w-full py-3.5 text-[15px] ${
            timerMode === "challenge"
              ? "bg-[#D4846A] hover:bg-[#B45D43] text-[#161A14] border-transparent"
              : ""
          }`}
        >
          <IconPlayerPlay size={17} className="fill-current" />
          <span>Start {minutes}-Minute Focus</span>
        </Button>
        <p className="text-[11px] font-mono text-[#848F7F] flex items-center gap-1.5">
          <span>Press</span>
          <kbd className="px-1.5 py-0.5 rounded bg-[#282F24] border border-[#3E4839] text-[10px] text-[#B4BDB0]">
            Space
          </kbd>
          <span>or</span>
          <kbd className="px-1.5 py-0.5 rounded bg-[#282F24] border border-[#3E4839] text-[10px] text-[#B4BDB0]">
            Enter
          </kbd>
          <span>to start immediately</span>
        </p>
      </div>

      {/* Collapsed Opt-In Advanced Options */}
      <div className="border-t border-[#2F372B] pt-3">
        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          className="w-full flex items-center justify-between px-3 py-2 rounded-[8px] text-[12px] font-sans font-medium text-[#B4BDB0] hover:text-[#ECEFE8] hover:bg-[#282F24]/60 transition-colors"
        >
          <span>More options — Challenge Mode, Ghost Race, custom timing & audio</span>
          <IconChevronDown
            size={15}
            className={`transition-transform duration-150 ${showAdvanced ? "rotate-180" : ""}`}
          />
        </button>

        <AnimatePresence initial={false}>
        {showAdvanced && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
          >
          <Card className="mt-3 p-4 sm:p-5 space-y-5 bg-[#1F241C]/95">
            {/* Normal vs Challenge Mode (Opt-In) */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.06em] text-[#848F7F]">
                  Session Rules
                </span>
                <div className="flex items-center gap-2">
                  <div className="flex p-0.5 bg-[#161A14] border border-[#2F372B] rounded-[8px]">
                    <button
                      type="button"
                      onClick={() => setTimerMode("normal")}
                      className={`px-3 py-1 rounded-[6px] text-[12px] font-semibold transition-colors ${
                        timerMode === "normal"
                          ? "bg-[#2D3628] text-[#ECEFE8]"
                          : "text-[#848F7F] hover:text-[#ECEFE8]"
                      }`}
                    >
                      Normal
                    </button>
                    <button
                      type="button"
                      onClick={() => setTimerMode("challenge")}
                      className={`px-3 py-1 rounded-[6px] text-[12px] font-semibold transition-colors ${
                        timerMode === "challenge"
                          ? "bg-[rgba(212,132,106,0.16)] text-[#D4846A]"
                          : "text-[#848F7F] hover:text-[#ECEFE8]"
                      }`}
                    >
                      Challenge
                    </button>
                  </div>

                  {timerMode === "challenge" && (
                    <button
                      type="button"
                      onClick={() => setIsHardcoreChallenge(!isHardcoreChallenge)}
                      className={`px-2.5 py-1 rounded-[8px] text-[11px] font-mono border flex items-center gap-1 transition-colors ${
                        isHardcoreChallenge
                          ? "bg-[rgba(212,132,106,0.14)] text-[#D4846A] border-[#D4846A]/40"
                          : "bg-[#282F24] text-[#B4BDB0] border-[#3E4839]"
                      }`}
                    >
                      <IconFlame size={12} />
                      <span>Hardcore: {isHardcoreChallenge ? "ON" : "OFF"}</span>
                    </button>
                  )}
                </div>
              </div>

              {timerMode === "challenge" && (
                <p className="text-[11px] text-[#B4BDB0] bg-[rgba(212,132,106,0.08)] border border-[#D4846A]/25 rounded-[8px] px-3 py-2">
                  2m free grace. Pauses beyond 2m burn earned rest tokens (or loan).{" "}
                  {isHardcoreChallenge ? "10% earn rate · 5m cap." : "20% earn rate · 10m cap."}
                </p>
              )}

              <button
                type="button"
                onClick={onToggleStrictMode}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border text-[12px] font-semibold transition-colors ${
                  strictMode
                    ? "bg-[rgba(167,148,200,0.12)] border-[#A794C8]/40 text-[#D6C7EB]"
                    : "bg-[#282F24] border-[#3E4839] text-[#B4BDB0] hover:text-[#ECEFE8]"
                }`}
              >
                <IconShieldLock size={14} />
                <span>5s Exit Guardrail: {strictMode ? "ON" : "OFF"}</span>
              </button>
            </div>

            {/* Custom Duration & Pomodoro Cadence */}
            <div className="border-t border-[#2F372B] pt-4 space-y-3">
              <div className="grid grid-cols-2 p-1 bg-[#161A14]/70 border border-[#2F372B] rounded-[10px] gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setSetupTimingMode("blocks");
                    setCycleMode("single");
                  }}
                  className={`py-1.5 rounded-[8px] text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                    setupTimingMode === "blocks"
                      ? "bg-[#2D3628] text-[#D6C7EB] border border-[#A794C8]/40"
                      : "text-[#848F7F] hover:text-[#ECEFE8]"
                  }`}
                >
                  <IconClock size={13} />
                  <span>Custom Block</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSetupTimingMode("pomo");
                    if (cycleMode === "single") setCycleMode("pomo-25-5");
                    setMinutes(25);
                    setIsCustomMode(false);
                  }}
                  className={`py-1.5 rounded-[8px] text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                    setupTimingMode === "pomo"
                      ? "bg-[#2D3628] text-[#ECEFE8] border border-[#5C728E]/50"
                      : "text-[#848F7F] hover:text-[#ECEFE8]"
                  }`}
                >
                  <IconRotate size={13} />
                  <span>Pomodoro Cadence</span>
                </button>
              </div>

              {setupTimingMode === "blocks" ? (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-5 gap-1.5">
                    {currentLengths.map((len) => (
                      <button
                        key={len}
                        type="button"
                        onClick={() => selectPreset(len)}
                        className={`py-1.5 rounded-[8px] text-xs font-mono font-bold border transition ${
                          !isCustomMode && minutes === len
                            ? "bg-[#A794C8] text-[#161A14] border-[#A794C8]"
                            : "bg-[#282F24]/50 border-[#2F372B] text-[#B4BDB0] hover:bg-[#282F24] hover:text-[#ECEFE8]"
                        }`}
                      >
                        {len}m
                      </button>
                    ))}
                  </div>
                  <TimeRollerPicker
                    totalMinutes={minutes}
                    onChange={(newMins) => {
                      setIsCustomMode(true);
                      setCycleMode("single");
                      setMinutes(newMins);
                    }}
                  />
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    { id: "pomo-25-5", label: "25m / 5m", mins: 25, desc: "Classic rhythm" },
                    { id: "pomo-60-10", label: "50m / 10m", mins: 50, desc: "Deep work" },
                    { id: "pomo-120-20", label: "90m / 20m", mins: 90, desc: "Ultradian wave" },
                    { id: "pomo-180-30", label: "120m / 20m", mins: 120, desc: "Long block" },
                  ].map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setCycleMode(p.id);
                        setMinutes(p.mins);
                        setIsCustomMode(false);
                        setIsRescueMode(false);
                      }}
                      className={`text-left px-3 py-2 rounded-[8px] border text-xs flex items-center justify-between transition ${
                        cycleMode === p.id
                          ? "bg-[#2D3628] border-[#5C728E] text-[#ECEFE8]"
                          : "bg-[#282F24]/40 border-[#2F372B] text-[#B4BDB0] hover:bg-[#282F24]"
                      }`}
                    >
                      <div>
                        <p className="font-mono font-semibold text-[#ECEFE8]">{p.label}</p>
                        <p className="text-[10px] text-[#848F7F]">{p.desc}</p>
                      </div>
                      {cycleMode === p.id && <IconCheck size={14} className="text-[#5C728E]" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Ghost Race Opponent */}
            <div className="border-t border-[#2F372B] pt-4 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-[#B4BDB0] flex items-center gap-1.5">
                  <IconRocket size={13} className="text-[#5C728E]" /> Ghost Race
                </span>
                <span className="text-[#D6C7EB]">{ghostLabel}</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {(
                  [
                    { id: "pr", label: "PR Ghost" },
                    { id: "baseline", label: "Baseline" },
                    { id: "pure", label: "Pure 100%" },
                    { id: "off", label: "Off" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setGhostMode(opt.id)}
                    className={`py-1.5 px-2 rounded-[8px] text-[11px] font-sans font-semibold border transition-colors ${
                      ghostMode === opt.id
                        ? "bg-[#2D3628] border-[#A794C8] text-[#ECEFE8]"
                        : "bg-[#282F24]/60 border-[#2F372B] text-[#848F7F] hover:text-[#ECEFE8]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Focus Journey Scene Picker (Default: Classic Ring) */}
            {onSelectVisualTheme && (
              <div className="border-t border-[#2F372B] pt-4 space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-[#B4BDB0]">Session Visual</span>
                  <span className="text-[#848F7F]">
                    {visualTheme === "ring" ? "Classic Ring" : "Full-Canvas Journey"}
                  </span>
                </div>
                <JourneyPicker value={visualTheme} onChange={onSelectVisualTheme} />
              </div>
            )}

            {/* Soundscape & Spotify */}
            <div className="border-t border-[#2F372B] pt-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#848F7F] flex items-center gap-1.5 text-[11px] font-mono">
                  <IconVolume size={13} className="text-[#A794C8]" /> Soundscape
                </span>
                <div className="relative" ref={soundscapeRef}>
                  <button
                    type="button"
                    onClick={() => setShowSoundscapeMenu((v) => !v)}
                    className="inline-flex items-center gap-2 bg-[#282F24] hover:border-[#8E7AA6] border border-[#3E4839] rounded-[8px] px-2.5 py-1 text-xs text-[#ECEFE8] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A794C8]"
                  >
                    <span className="truncate max-w-[160px]">{activeSoundscapeLabel}</span>
                    <IconChevronDown
                      size={13}
                      className={`text-[#848F7F] transition-transform duration-150 ${
                        showSoundscapeMenu ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  <AnimatePresence>
                    {showSoundscapeMenu && (
                      <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4, pointerEvents: "none" }}
                        transition={{ duration: 0.14, ease: "easeOut" }}
                        className="absolute right-0 bottom-full mb-1.5 z-50 w-56 rounded-[10px] border border-[#3E4839] bg-[#1F241C] p-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.34)] max-h-60 overflow-y-auto space-y-0.5"
                      >
                        {soundscapeOptions.map((opt) => {
                          const active = selectedSoundscapeId === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                setSelectedSoundscapeId(opt.id);
                                setShowSoundscapeMenu(false);
                              }}
                              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-[7px] text-xs text-left transition-colors ${
                                active
                                  ? "bg-[#2D3628] text-[#ECEFE8] font-medium"
                                  : "text-[#B4BDB0] hover:bg-[#282F24] hover:text-[#ECEFE8]"
                              }`}
                            >
                              <span className="truncate pr-2">{opt.name}</span>
                              {active && <IconCheck size={13} className="text-[#A794C8] shrink-0" />}
                            </button>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {selectedSoundscapeId !== "muted" && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#848F7F] text-[11px] font-mono">Volume</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={muted ? 0 : Math.round(soundVolume * 100)}
                      onChange={(e) => {
                        const val = Number(e.target.value) / 100;
                        setSoundVolume(val);
                        if (muted && val > 0) setMuted(false);
                      }}
                      className="w-28 h-1.5 accent-[#98A869] bg-[#282F24] rounded-lg cursor-pointer"
                    />
                    <span className="font-mono text-[11px] text-[#B4BDB0] w-8 text-right tabular-nums">
                      {muted ? "0%" : `${Math.round(soundVolume * 100)}%`}
                    </span>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between px-3 py-1.5 rounded-[8px] bg-[rgba(152,168,105,0.08)] border border-[#98A869]/25 text-[11px]">
                <div className="flex items-center gap-2">
                  <IconBrandSpotify size={14} className="text-[#98A869] shrink-0" />
                  <span className="text-[#ECEFE8] font-medium">Spotify Focus Sync</span>
                </div>
                <span className="text-[10px] font-mono text-[#98A869]">Auto-resumes on start</span>
              </div>
            </div>

            {/* Rescue Sprint Launcher */}
            <button
              type="button"
              onClick={onOpenRescueModal}
              className="w-full p-2.5 rounded-[8px] bg-[rgba(200,174,125,0.08)] hover:bg-[rgba(200,174,125,0.14)] border border-[#C8AE7D]/30 text-xs flex items-center justify-between transition"
            >
              <span className="flex items-center gap-2 text-[#C8AE7D] font-semibold">
                <IconBolt size={15} /> Open guided 3m Rescue Sprint
              </span>
              <span className="text-[10px] font-mono text-[#B4BDB0]">→</span>
            </button>
          </Card>
          </motion.div>
        )}
        </AnimatePresence>
      </div>
    </div>
  );
}
