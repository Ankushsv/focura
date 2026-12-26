"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import Mascot from "@/components/pet/Mascot";
import { fireConfetti } from "@/lib/confetti";
import { bus } from "@/lib/events";
import {
  type Task,
  type Subtask,
  ENERGY_LABELS,
  PRIORITY_STYLES,
} from "@/lib/tasks/types";
import {
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconPlayerPlay,
  IconBolt,
  IconSparkles,
  IconX,
  IconClock,
  IconFlame,
  IconCompass,
  IconArrowForward,
  IconListCheck,
  IconPlus,
} from "@tabler/icons-react";

interface TaskSpotlightViewProps {
  tasks: Task[];
  onCompleteTask: (task: Task) => void;
  onToggleSubtask: (task: Task, subId: string) => void;
  onBreakdown: (task: Task) => void;
  onClose: () => void;
}

export default function TaskSpotlightView({
  tasks,
  onCompleteTask,
  onToggleSubtask,
  onBreakdown,
  onClose,
}: TaskSpotlightViewProps) {
  const router = useRouter();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAllSteps, setShowAllSteps] = useState(false);
  const [newStepText, setNewStepText] = useState("");
  const [showNewStepInput, setShowNewStepInput] = useState(false);

  // Active tasks only
  const activeTasks = useMemo(() => tasks.filter((t) => !t.done), [tasks]);

  // Clamp current index if tasks array changes
  useEffect(() => {
    if (currentIndex >= activeTasks.length && activeTasks.length > 0) {
      setCurrentIndex(activeTasks.length - 1);
    }
  }, [activeTasks.length, currentIndex]);

  const currentTask: Task | undefined = activeTasks[currentIndex];

  // Identify next active subtask
  const activeSubtask = useMemo(() => {
    if (!currentTask || !currentTask.subtasks) return null;
    return currentTask.subtasks.find((s) => !s.done) || null;
  }, [currentTask]);

  const completedSubtasksCount = useMemo(() => {
    if (!currentTask || !currentTask.subtasks) return 0;
    return currentTask.subtasks.filter((s) => s.done).length;
  }, [currentTask]);

  const totalSubtasksCount = currentTask?.subtasks?.length || 0;
  const progressPct =
    totalSubtasksCount > 0
      ? Math.round((completedSubtasksCount / totalSubtasksCount) * 100)
      : 0;

  // Next up task
  const nextTask = activeTasks[(currentIndex + 1) % activeTasks.length];

  const handleNext = useCallback(() => {
    if (activeTasks.length <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % activeTasks.length);
  }, [activeTasks.length]);

  const handlePrev = useCallback(() => {
    if (activeTasks.length <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + activeTasks.length) % activeTasks.length);
  }, [activeTasks.length]);

  const handleCompleteCurrentTask = useCallback(() => {
    if (!currentTask) return;
    fireConfetti();
    onCompleteTask(currentTask);
    bus.emit("pet:react", {
      message: "Task complete. Momentum locked in.",
    });
    // Stay at same index which will now be the next task
  }, [currentTask, onCompleteTask]);

  const handleCheckActiveSubtask = useCallback(() => {
    if (!currentTask || !activeSubtask) return;
    fireConfetti();
    onToggleSubtask(currentTask, activeSubtask.id);
  }, [currentTask, activeSubtask, onToggleSubtask]);

  const handleLaunchTimer = useCallback(
    (rescue: boolean = false) => {
      if (!currentTask) return;
      const url = rescue
        ? `/app/timer?task=${currentTask.id}&rescue=true`
        : `/app/timer?task=${currentTask.id}`;
      router.push(url);
    },
    [currentTask, router]
  );

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowRight") {
        handleNext();
      } else if (e.key === "ArrowLeft") {
        handlePrev();
      } else if (e.key === " " || e.key === "Enter") {
        if (activeSubtask) {
          e.preventDefault();
          handleCheckActiveSubtask();
        }
      } else if (e.key.toLowerCase() === "f") {
        e.preventDefault();
        handleLaunchTimer(false);
      } else if (e.key.toLowerCase() === "c") {
        e.preventDefault();
        handleCompleteCurrentTask();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    onClose,
    handleNext,
    handlePrev,
    activeSubtask,
    handleCheckActiveSubtask,
    handleLaunchTimer,
    handleCompleteCurrentTask,
  ]);

  if (!currentTask) {
    return (
      <div className="rounded-2xl border border-[#2F372B] bg-[#1F241C] p-12 text-center space-y-4 max-w-xl mx-auto shadow-2xl">
        <IconCompass size={32} className="mx-auto text-[#98A869]" />
        <h2 className="text-xl font-display font-bold text-[#ECEFE8]">Your queue is 100% clear</h2>
        <p className="text-xs text-[#848F7F] max-w-md mx-auto leading-relaxed">
          No pending tasks in this filter. Your working memory is free. Rest or exit Spotlight to add a new task.
        </p>
        <button
          onClick={onClose}
          className="px-5 py-2.5 rounded-xl bg-[#A794C8] hover:bg-[#B8A6D9] text-[#161A14] font-display font-bold text-xs transition shadow-lg shadow-black/30"
        >
          Exit Spotlight
        </button>
      </div>
    );
  }

  const priorityStyle = PRIORITY_STYLES[currentTask.priority];

  return (
    <div className="relative max-w-3xl mx-auto w-full space-y-4 animate-fade-in select-none">
      {/* ── Top Bar: Spotlight Indicator & Exit ── */}
      <div className="flex items-center justify-between px-2">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#98A869]" />
          <span className="text-xs font-mono uppercase tracking-widest text-[#98A869] font-bold bg-[#98A869]/10 px-2.5 py-0.5 rounded-full border border-[#98A869]/25">
            Focus Spotlight Active
          </span>
          <span className="text-[11px] text-[#848F7F] font-mono hidden sm:inline">
            Other tasks hidden to protect focus
          </span>
        </div>

        <button
          onClick={onClose}
          className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#282F24] hover:bg-[#2D3628] border border-[#2F372B] text-[#B4BDB0] hover:text-[#ECEFE8] text-xs font-mono transition"
          title="Exit Spotlight Mode (Esc)"
        >
          <IconX size={14} />
          <span>Exit Spotlight (Esc)</span>
        </button>
      </div>

      {/* ── Primary Spotlight Card ── */}
      <div className="relative rounded-3xl border border-[#A794C8]/40 bg-[#1F241C] shadow-2xl shadow-black/30 p-6 sm:p-8 overflow-hidden">
        {/* Glow ambient gradients */}
        <div className="pointer-events-none absolute -top-16 -right-16 w-64 h-64 rounded-full bg-[#A794C8]/12 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-16 w-64 h-64 rounded-full bg-[#5C728E]/10 blur-3xl" />
        <div className="absolute top-0 left-0 right-0 h-1 bg-[#A794C8]" />

        {/* Card Header: Navigation & Task Metadata */}
        <div className="flex items-center justify-between border-b border-[#2F372B] pb-4 mb-5">
          {/* Task Counter */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold text-[#848F7F] tabular-nums">
              Task <span className="text-[#ECEFE8] font-bold">{currentIndex + 1}</span> of {activeTasks.length}
            </span>
            {activeTasks.length > 1 && (
              <div className="flex items-center gap-1 ml-2">
                <button
                  onClick={handlePrev}
                  className="p-1 rounded-md bg-[#282F24] hover:bg-[#2D3628] border border-[#2F372B] text-[#B4BDB0] hover:text-[#ECEFE8] transition"
                  title="Previous Task (←)"
                >
                  <IconChevronLeft size={14} />
                </button>
                <button
                  onClick={handleNext}
                  className="p-1 rounded-md bg-[#282F24] hover:bg-[#2D3628] border border-[#2F372B] text-[#B4BDB0] hover:text-[#ECEFE8] transition"
                  title="Next Task (→)"
                >
                  <IconChevronRight size={14} />
                </button>
              </div>
            )}
          </div>

          {/* Badges: Priority, Energy, Duration */}
          <div className="flex items-center gap-2">
            <span
              className={`text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded border border-[#3E4839] ${priorityStyle.text}`}
            >
              {priorityStyle.label} Priority
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#282F24] border border-[#2F372B] text-[#B4BDB0]">
              {ENERGY_LABELS[currentTask.energy]}
            </span>
            {currentTask.estimated_minutes && (
              <span className="text-[10px] font-mono tabular-nums px-2 py-0.5 rounded bg-[#5C728E]/15 border border-[#5C728E]/30 text-[#ECEFE8] flex items-center gap-1">
                <IconClock size={11} className="text-[#98A869]" />
                {currentTask.estimated_minutes}m
              </span>
            )}
          </div>
        </div>

        {/* Main Task Title */}
        <div className="space-y-2 mb-6">
          <span className="text-[10px] font-mono uppercase tracking-widest text-[#D6C7EB] font-bold flex items-center gap-1.5">
            <IconFlame size={13} className="text-[#A794C8]" />
            Spotlight Task
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#ECEFE8] tracking-tight leading-tight">
            {currentTask.title}
          </h1>
          {currentTask.due_date && (
            <p className="text-xs text-[#C8AE7D] font-mono tabular-nums flex items-center gap-1">
              <span>Due:</span>
              <span className="font-bold">{currentTask.due_date}</span>
            </p>
          )}
        </div>

        {/* ── THE ATOMIC MICRO-STEP (ONE SINGLE ACTION FOCUS) ── */}
        <div className="rounded-2xl border border-[#2F372B] bg-[#161A14] p-5 space-y-3 mb-6 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#98A869] font-bold flex items-center gap-1">
                <IconBolt size={13} className="text-[#98A869]" />
                Next Step
              </span>
              <span className="text-[10px] text-[#848F7F] font-mono">· Only focus here</span>
            </div>

            {totalSubtasksCount > 0 && (
              <span className="text-[11px] font-mono tabular-nums text-[#848F7F]">
                {completedSubtasksCount} of {totalSubtasksCount} steps done ({progressPct}%)
              </span>
            )}
          </div>

          {activeSubtask ? (
            <div className="flex items-start gap-3 pt-1">
              <button
                type="button"
                onClick={handleCheckActiveSubtask}
                className="mt-0.5 w-6 h-6 rounded-lg border-2 border-[#5C728E]/60 hover:border-[#A794C8] bg-[#5C728E]/10 hover:bg-[#A794C8]/15 flex items-center justify-center text-[#98A869] transition active:scale-95 shrink-0"
                title="Mark step complete (Space or Enter)"
              >
                <IconCheck size={14} className="opacity-0 hover:opacity-70 transition" />
              </button>
              <div className="min-w-0 flex-1">
                <p className="text-base sm:text-lg font-bold text-[#ECEFE8] tracking-tight">
                  {activeSubtask.text}
                </p>
                <p className="text-[11px] text-[#848F7F] mt-1 font-mono">
                  Press <kbd className="px-1.5 py-0.5 bg-[#282F24] border border-[#3E4839] text-[#ECEFE8] rounded text-[10px]">Space</kbd> or click to finish this step and reveal the next.
                </p>
              </div>
            </div>
          ) : totalSubtasksCount > 0 && completedSubtasksCount === totalSubtasksCount ? (
            <div className="text-center py-2 space-y-1">
              <p className="text-sm font-bold text-[#98A869] flex items-center justify-center gap-1.5">
                <IconCheck size={16} /> All micro-steps completed
              </p>
              <p className="text-xs text-[#848F7F]">
                You finished all steps for this task. Mark it complete below.
              </p>
            </div>
          ) : (
            <div className="py-2 space-y-3">
              <p className="text-xs text-[#B4BDB0]">
                This task does not have micro-steps yet. Breaking large tasks down reduces friction.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onBreakdown(currentTask)}
                  className="px-3 py-1.5 rounded-lg bg-[#A794C8] hover:bg-[#B8A6D9] text-[#161A14] font-display font-bold text-xs flex items-center gap-1.5 shadow-md transition"
                >
                  <IconSparkles size={14} />
                  <span>Break Down with AI</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleLaunchTimer(true)}
                  className="px-3 py-1.5 rounded-lg bg-[#C8AE7D]/15 hover:bg-[#C8AE7D]/25 border border-[#C8AE7D]/30 text-[#C8AE7D] font-mono font-bold text-xs flex items-center gap-1.5 transition"
                >
                  <IconBolt size={13} />
                  <span>Start 3m Sprint</span>
                </button>
              </div>
            </div>
          )}

          {/* Micro-steps progress bar */}
          {totalSubtasksCount > 0 && (
            <div className="w-full h-1.5 bg-[#282F24] rounded-full overflow-hidden mt-3">
              <div
                className="h-full bg-[#A794C8] transition-all duration-300 rounded-full"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          )}
        </div>

        {/* ── EXPANDABLE SUBTASK LIST (PEEK VIEW) ── */}
        {totalSubtasksCount > 1 && (
          <div className="mb-6">
            <button
              type="button"
              onClick={() => setShowAllSteps((v) => !v)}
              className="text-xs text-[#848F7F] hover:text-[#ECEFE8] font-mono flex items-center gap-1 transition"
            >
              <IconListCheck size={14} />
              <span>{showAllSteps ? "Hide" : "Show"} all {totalSubtasksCount} micro-steps</span>
            </button>

            {showAllSteps && (
              <div className="mt-3 space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {currentTask.subtasks.map((s, idx) => (
                  <div
                    key={s.id}
                    onClick={() => onToggleSubtask(currentTask, s.id)}
                    className={`p-2.5 rounded-xl border flex items-center justify-between text-xs cursor-pointer transition ${
                      s.done
                        ? "bg-[#161A14] border-[#2F372B] text-[#848F7F] line-through"
                        : "bg-[#282F24] border-[#2F372B] text-[#ECEFE8] hover:border-[#A794C8]/40"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <span className="font-mono tabular-nums text-[10px] text-[#848F7F]">#{idx + 1}</span>
                      <span className="truncate">{s.text}</span>
                    </div>
                    {s.done && <IconCheck size={14} className="text-[#98A869] shrink-0" />}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── ACTION COCKPIT ── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          {/* Action 1: Launch Focus Session */}
          <button
            type="button"
            onClick={() => handleLaunchTimer(false)}
            className="py-3 px-4 rounded-xl bg-[#A794C8] hover:bg-[#B8A6D9] text-[#161A14] font-display font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-black/30 transition active:scale-95"
            title="Start Focus Timer (Hotkey: F)"
          >
            <IconPlayerPlay size={16} className="fill-current" />
            <span>Start Timer (F)</span>
          </button>

          {/* Action 2: 3m Starter Sprint */}
          <button
            type="button"
            onClick={() => handleLaunchTimer(true)}
            className="py-3 px-4 rounded-xl bg-[#C8AE7D]/15 hover:bg-[#C8AE7D]/25 border border-[#C8AE7D]/35 text-[#C8AE7D] font-display font-bold text-xs flex items-center justify-center gap-2 transition active:scale-95 shadow-md"
            title="Lower initiation friction with a 3-minute session"
          >
            <IconBolt size={16} />
            <span>3m Sprint</span>
          </button>

          {/* Action 3: Mark Entire Task Complete */}
          <button
            type="button"
            onClick={handleCompleteCurrentTask}
            className="py-3 px-4 rounded-xl bg-[#282F24] hover:bg-[#98A869]/20 border border-[#2F372B] hover:border-[#98A869]/40 text-[#B4BDB0] hover:text-[#98A869] font-display font-bold text-xs flex items-center justify-center gap-2 transition active:scale-95"
            title="Mark entire task complete (Hotkey: C)"
          >
            <IconCheck size={16} />
            <span>Complete Task (C)</span>
          </button>
        </div>

        {/* Card Footer: Queue Peek */}
        {activeTasks.length > 1 && (
          <div className="mt-6 pt-4 border-t border-[#2F372B] flex items-center justify-between text-[11px] font-mono text-[#848F7F]">
            <span className="flex items-center gap-1.5 truncate max-w-sm">
              <IconArrowForward size={12} className="text-[#848F7F] shrink-0" />
              <span className="truncate">Up Next: {nextTask?.title}</span>
            </span>

            <button
              type="button"
              onClick={handleNext}
              className="text-[#B4BDB0] hover:text-[#ECEFE8] transition shrink-0 ml-2"
            >
              Skip / Defer →
            </button>
          </div>
        )}
      </div>

      {/* ── Mascot Whisper ── */}
      <div className="flex items-center justify-center gap-2 py-1 text-xs text-[#848F7F] font-mono">
        <Mascot size={22} state="focus" />
        <span>&ldquo;You only have to do this one thing right now. Everything else can wait.&rdquo;</span>
      </div>
    </div>
  );
}
