"use client";

import { useMemo, useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import HallOfLegends from "@/components/tasks/HallOfFame";
import TaskCard from "@/components/tasks/TaskCard";
import TaskSpotlightView from "@/components/tasks/TaskSpotlightView";
import MicroStepDecomposerModal from "@/components/tasks/MicroStepDecomposerModal";
import { useTasks } from "@/hooks/useTasks";
import { useSpoonMode } from "@/components/providers/SpoonModeProvider";
import { useXp } from "@/components/providers/XpProvider";
import { bus } from "@/lib/events";
import { generateBreakdown, generateMicroStep } from "@/lib/tasks/breakdown";
import { handleRewardRoll } from "@/lib/variableReward";
import {
  ENERGY_LABELS,
  PRIORITY_ORDER,
  PRIORITY_STYLES,
  energyDistance,
  type Energy,
  type Priority,
  type Task,
} from "@/lib/tasks/types";
import { IconFlame, IconPlus, IconSparkles, IconCheck, IconTarget, IconCompass, IconFocus2 } from "@tabler/icons-react";

const ENERGIES: Energy[] = ["low", "medium", "high"];

const TIPS = [
  { icon: "🎯", text: "One focus task at a time defeats executive decision fatigue." },
  { icon: "⚡", text: "Match your current targets to your mental energy level." },
  { icon: "🧩", text: "Stuck on a big task? Use AI breakdown to make it tiny." },
  { icon: "🛡️", text: "Activate Rescue Mode when initiation friction paralyzes you." },
];

export default function TasksPage() {
  const router = useRouter();
  const {
    tasks,
    loaded,
    energy,
    setEnergy,
    addTask,
    deleteTask,
    completeTask,
    toggleSubtask,
    applyBreakdown,
    setMemoryNote,
    rateDifficulty,
  } = useTasks();
  const { awardXp } = useXp();
  const { isGentleMode } = useSpoonMode();

  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [taskEnergy, setTaskEnergy] = useState<Energy>("medium");
  const [dueDate, setDueDate] = useState("");
  const [estimatedMinutes, setEstimatedMinutes] = useState<number>(30);
  const [rescue, setRescue] = useState<{ title: string; step: string } | null>(null);
  const [decomposingTask, setDecomposingTask] = useState<Task | null>(null);
  const [isSpotlightMode, setIsSpotlightMode] = useState<boolean>(false);
  const stuckCountRef = useRef(0);

  // When in Gentle Spoon Mode, default energy to low for quick frictionless dopamine wins
  useEffect(() => {
    if (isGentleMode) {
      setEnergy("low");
    }
  }, [isGentleMode, setEnergy]);

  // Load saved spotlight preference from localStorage or URL parameter
  useEffect(() => {
    if (typeof window !== "undefined") {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get("spotlight") === "true") {
        setIsSpotlightMode(true);
        localStorage.setItem("focura.tasks.spotlight_mode", "1");
        return;
      }
      const saved = localStorage.getItem("focura.tasks.spotlight_mode");
      if (saved === "1") setIsSpotlightMode(true);
    }
  }, []);

  const toggleSpotlightMode = () => {
    setIsSpotlightMode((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        localStorage.setItem("focura.tasks.spotlight_mode", next ? "1" : "0");
      }
      return next;
    });
  };

  // 90-second inactivity redirect to ritual if desired
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const resetTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        router.push("/app?ritual=true");
      }, 120_000);
    };

    const events = ["mousemove", "mousedown", "keydown", "touchstart", "scroll"];
    events.forEach((e) => window.addEventListener(e, resetTimer, { passive: true }));
    resetTimer();

    return () => {
      clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, resetTimer));
    };
  }, [router]);

  const active = useMemo(() => {
    const sorted = tasks
      .filter((t) => !t.done)
      .sort((a, b) => {
        const p = PRIORITY_ORDER.indexOf(a.priority) - PRIORITY_ORDER.indexOf(b.priority);
        if (p !== 0) return p;
        return energyDistance(a.energy, energy) - energyDistance(b.energy, energy);
      });

    // Deadline urgency sort: "today" tasks bubble to top
    return sorted.sort((a, b) => {
      const urgency = (t: Task) => {
        if (!t.due_date) return 4;
        const days = Math.ceil((new Date(t.due_date).getTime() - Date.now()) / 86_400_000);
        if (days <= 0) return 0;   // today
        if (days <= 2) return 1;   // imminent
        if (days < 0) return 2;    // overdue
        return 3;
      };
      return urgency(a) - urgency(b);
    });
  }, [tasks, energy]);

  const mainQuest = active[0];
  const sideQuests = active.slice(1);
  const doneTasks = useMemo(() => tasks.filter((t) => t.done), [tasks]);

  function handleComplete(task: Task) {
    completeTask(task.id);
    handleRewardRoll(task.xp, "tasks", awardXp);
    bus.emit("task:completed", { task });
    bus.emit("pet:react", {
      message: task.isBoss ? "Milestone task completed! High-five!" : "Task completed. One step closer! ✨",
    });
  }

  function handleDelete(task: Task) {
    void deleteTask(task.id);
    bus.emit("pet:react", {
      message: "Task removed from your focus list.",
    });
  }

  function handleToggleSubtask(task: Task, subId: string) {
    const sub = task.subtasks.find((s) => s.id === subId);
    toggleSubtask(task.id, subId);
    if (sub && !sub.done) {
      awardXp(sub.xp, "tasks");
      bus.emit("pet:react", { message: "Step completed! Keep it up! ⚡" });
    }
  }

  function handleBreakdown(task: Task) {
    setDecomposingTask(task);
  }

  async function handleStuck(task: Task) {
    stuckCountRef.current += 1;
    if (stuckCountRef.current >= 2) {
      router.push(`/app?ritual=true&task=${encodeURIComponent(task.title)}`);
      return;
    }
    bus.emit("pet:react", { message: "Finding the smallest non-threatening action..." });
    const step = await generateMicroStep(task.title);
    setRescue({ title: task.title, step });
    bus.emit("pet:react", { message: "Rescue Mode active! Start with this tiny step." });
  }

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    addTask({
      title: title.trim(),
      priority,
      energy: taskEnergy,
      due_date: dueDate || null,
      estimated_minutes: estimatedMinutes,
    });
    bus.emit("pet:react", { message: "Task added to your focus queue." });
    setTitle("");
    setDueDate("");
    setEstimatedMinutes(30);
    setShowAdd(false);
  }

  if (!loaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#161A14]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#A794C8]/30 border-t-[#A794C8]" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] w-full space-y-6 select-none text-[#ECEFE8]">
      {/* ── Page Hero Header ── */}
      <div className="relative overflow-hidden rounded-2xl border border-[#2F372B] bg-[#1F241C] p-6 sm:p-8 shadow-xl">
        <div className="absolute right-0 top-0 h-48 w-48 rounded-full bg-[#A794C8]/10 blur-3xl pointer-events-none" />

        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#A794C8] font-bold">
                FOCUS MANAGEMENT
              </span>
              <span className="h-1 w-1 rounded-full bg-[#848F7F]" />
              <span className="text-[10px] font-mono text-[#B4BDB0]">
                {active.length} Active Targets
              </span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#ECEFE8] tracking-tight">
              Focus Targets
            </h1>
            <p className="text-xs sm:text-sm text-[#B4BDB0] font-sans">
              Define your focus blocks, filter by current mental energy, and break complex tasks into micro-steps.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {/* Energy Level Filter */}
            <div className="flex items-center gap-1 rounded-xl border border-[#2F372B] bg-[#161A14] p-1">
              {ENERGIES.map((e) => (
                <button
                  key={e}
                  onClick={() => setEnergy(e)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-mono font-bold transition duration-200 capitalize ${
                    energy === e
                      ? "bg-[#A794C8] text-[#161A14] shadow-md shadow-black/25"
                      : "text-[#B4BDB0] hover:text-[#ECEFE8]"
                  }`}
                >
                  {e} Energy
                </button>
              ))}
            </div>

            {/* ADHD Tunnel Vision Spotlight Toggle */}
            <button
              type="button"
              onClick={toggleSpotlightMode}
              className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium transition active:scale-95 ${
                isSpotlightMode
                  ? "bg-[#5C728E]/15 border border-[#5C728E]/40 text-[#98A869]"
                  : "bg-[#282F24] border border-[#2F372B] text-[#B4BDB0] hover:text-[#ECEFE8] hover:border-[#3E4839]"
              }`}
              title="Toggle Spotlight Mode"
            >
              <IconFocus2 size={15} className={isSpotlightMode ? "text-[#5C728E]" : ""} />
              <span>{isSpotlightMode ? "Exit Spotlight" : "Spotlight"}</span>
            </button>

            <button
              onClick={() => setShowAdd((v) => !v)}
              className="flex items-center gap-1.5 rounded-xl bg-[#A794C8] hover:bg-[#B8A6D9] text-[#161A14] px-4 py-2 text-xs font-sans font-semibold transition shadow-md shadow-black/25 active:scale-95"
            >
              {showAdd ? (
                <span>✕ Close</span>
              ) : (
                <>
                  <IconPlus size={15} />
                  <span>New Target</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* ── Add New Task Form ── */}
      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="rounded-2xl border border-[#A794C8]/30 bg-[#1F241C] p-5 shadow-2xl space-y-4 animate-fade-in"
        >
          <div className="flex items-center justify-between border-b border-[#2F372B] pb-3">
            <span className="text-xs font-sans font-semibold uppercase tracking-wider text-[#A794C8] flex items-center gap-1.5">
              <IconTarget size={15} />
              <span>Create Focus Target</span>
            </span>
            <span className="text-[11px] text-[#848F7F] font-mono">Structured Planning</span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What specific task needs your attention?"
              className="min-w-[260px] flex-1 rounded-xl border border-[#2F372B] bg-[#282F24] px-4 py-2.5 text-sm text-[#ECEFE8] outline-none placeholder:text-[#848F7F] focus:border-[#A794C8] transition font-sans"
            />
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              className="rounded-xl border border-[#3E4839] bg-[#282F24] px-3.5 py-2.5 text-xs text-[#ECEFE8] focus:outline-none focus:border-[#A794C8] transition font-mono"
            >
              {PRIORITY_ORDER.map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_STYLES[p].label} Priority
                </option>
              ))}
            </select>
            <select
              value={taskEnergy}
              onChange={(e) => setTaskEnergy(e.target.value as Energy)}
              className="rounded-xl border border-[#3E4839] bg-[#282F24] px-3.5 py-2.5 text-xs text-[#ECEFE8] focus:outline-none focus:border-[#A794C8] transition font-mono"
            >
              {ENERGIES.map((e) => (
                <option key={e} value={e}>
                  {ENERGY_LABELS[e]} Energy
                </option>
              ))}
            </select>
          </div>

          {/* Due date + Duration Estimate row */}
          <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-[#2F372B]">
            {/* Time estimate pills */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-[#B4BDB0] uppercase">Estimate:</span>
              <div className="flex items-center gap-1.5">
                {[15, 25, 45, 60, 90].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setEstimatedMinutes(mins)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-mono font-bold transition ${
                      estimatedMinutes === mins
                        ? "border-[#A794C8] bg-[#A794C8]/15 text-[#D6C7EB]"
                        : "border-[#2F372B] bg-[#282F24] text-[#B4BDB0] hover:text-[#ECEFE8]"
                    }`}
                  >
                    {mins}m
                  </button>
                ))}
              </div>
            </div>

            {/* Due date picker + Submit */}
            <div className="flex items-center gap-3">
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="rounded-xl border border-[#2F372B] bg-[#282F24] px-3 py-1.5 text-xs font-mono text-[#ECEFE8] focus:outline-none focus:border-[#A794C8] transition"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#A794C8] hover:bg-[#B8A6D9] text-[#161A14] px-5 py-2 text-xs font-sans font-semibold transition shadow-md active:scale-95"
              >
                Add Target
              </button>
            </div>
          </div>
        </form>
      )}

      {/* ── Rescue Mode (Anti-Paralysis Intervention) ── */}
      {rescue && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex flex-col items-center justify-center p-6 animate-fade-in select-none">
          <div className="max-w-md w-full text-center space-y-5">
            <div className="w-14 h-14 rounded-full bg-[#A794C8]/15 border border-[#A794C8]/40 text-[#A794C8] flex items-center justify-center mx-auto text-2xl">
              <IconCompass size={28} />
            </div>

            <div className="space-y-1.5">
              <h2 className="font-display text-2xl font-semibold text-[#ECEFE8] tracking-tight">
                Anti-Paralysis Rescue
              </h2>
              <p className="text-xs text-[#B4BDB0] leading-relaxed font-sans">
                Executive dysfunction freeze is normal. Don&apos;t think about the whole project. Only do this one tiny action:
              </p>
            </div>

            <div className="rounded-2xl border border-[#A794C8]/40 bg-[#1F241C] p-6 shadow-2xl space-y-3">
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#98A869]">
                SMALLEST NON-THREATENING STEP
              </span>
              <h3 className="font-display font-semibold text-base text-[#ECEFE8]">
                {rescue.step}
              </h3>
              <p className="text-[11px] text-[#848F7F] font-mono">
                From target: &ldquo;{rescue.title}&rdquo;
              </p>

              <button
                onClick={() => {
                  setRescue(null);
                  bus.emit("pet:react", { message: "You took action. The hardest part is behind you." });
                }}
                className="w-full mt-3 rounded-xl bg-[#A794C8] hover:bg-[#B8A6D9] text-[#161A14] py-2.5 text-xs font-sans font-semibold shadow-lg transition active:scale-95"
              >
                I&apos;m Doing This Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── AI Micro-Step Decomposer Modal ── */}
      {decomposingTask && (
        <MicroStepDecomposerModal
          task={decomposingTask}
          onClose={() => setDecomposingTask(null)}
          onApply={(taskId, subtasks) => {
            applyBreakdown(taskId, subtasks);
            setDecomposingTask(null);
          }}
        />
      )}

      {/* ── View Switcher: Tunnel Vision Spotlight vs Full Board ── */}
      {isSpotlightMode ? (
        <TaskSpotlightView
          tasks={active}
          onCompleteTask={handleComplete}
          onToggleSubtask={handleToggleSubtask}
          onBreakdown={handleBreakdown}
          onClose={toggleSpotlightMode}
        />
      ) : (
        /* ── Main Two-Column Layout ── */
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        {/* LEFT COLUMN: Target Lists */}
        <div className="space-y-6">
          {/* Primary Focus Target */}
          {mainQuest ? (
            <section className="space-y-2.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#A794C8] flex items-center gap-1.5">
                  <IconFlame size={14} className="text-[#A794C8]" />
                  <span>Primary Focus Target</span>
                </span>
                <div className="h-px flex-1 bg-gradient-to-r from-[#A794C8]/30 to-transparent" />
              </div>

              <TaskCard
                task={mainQuest}
                hero
                showDifficulty
                due_date={mainQuest.due_date}
                onComplete={handleComplete}
                onToggleSubtask={handleToggleSubtask}
                onBreakdown={handleBreakdown}
                onStuck={handleStuck}
                onMemory={(t, note) => setMemoryNote(t.id, note)}
                onRate={(t, n) => rateDifficulty(t.id, n)}
                onDelete={handleDelete}
              />
            </section>
          ) : (
            <div className="rounded-2xl border border-[#2F372B] bg-[#1F241C] p-10 text-center space-y-3">
              <h3 className="font-display text-base font-semibold text-[#ECEFE8]">Your queue is clear</h3>
              <p className="text-xs text-[#B4BDB0] max-w-sm mx-auto font-sans leading-relaxed">
                No pending targets. Enjoy guilt-free downtime, review your timeline, or create a target when ready.
              </p>
            </div>
          )}

          {/* Queued Targets */}
          {sideQuests.length > 0 && (
            <section className="space-y-2.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-sans font-semibold uppercase tracking-wider text-[#B4BDB0]">
                  Queued Targets ({sideQuests.length})
                </span>
                <div className="h-px flex-1 bg-gradient-to-r from-[#2F372B] to-transparent" />
              </div>

              <div className="space-y-2.5">
                {sideQuests.map((t) => (
                  <div
                    key={t.id}
                    className="rounded-xl border border-[#2F372B] bg-[#1F241C] hover:border-[#3E4839] transition"
                  >
                    <TaskCard
                      task={t}
                      due_date={t.due_date}
                      onComplete={handleComplete}
                      onToggleSubtask={handleToggleSubtask}
                      onBreakdown={handleBreakdown}
                      onStuck={handleStuck}
                      onMemory={(task, note) => setMemoryNote(task.id, note)}
                      onRate={(task, n) => rateDifficulty(task.id, n)}
                      onDelete={handleDelete}
                    />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Completed Targets */}
          {doneTasks.length > 0 && (
            <section className="space-y-2.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-sans font-semibold uppercase tracking-wider text-[#98A869] flex items-center gap-1.5">
                  <IconCheck size={14} />
                  <span>Completed Targets ({doneTasks.length})</span>
                </span>
                <div className="h-px flex-1 bg-gradient-to-r from-[#98A869]/30 to-transparent" />
              </div>

              <div className="space-y-2 opacity-60">
                {doneTasks.map((t) => (
                  <div key={t.id} className="rounded-xl border border-[#2F372B] bg-[#1F241C]/60">
                    <TaskCard
                      task={t}
                      onComplete={() => {}}
                      onToggleSubtask={() => {}}
                      onBreakdown={() => {}}
                      onStuck={() => {}}
                      onMemory={() => {}}
                      onRate={() => {}}
                      onDelete={handleDelete}
                    />
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* RIGHT COLUMN: Sidebar (Victories + Guidelines) */}
        <div className="space-y-6">
          <HallOfLegends tasks={tasks} />

          {/* Focus Guidelines Card */}
          <div className="rounded-2xl border border-[#2F372B] bg-[#1F241C] p-5 space-y-4">
            <h3 className="text-xs font-sans font-semibold uppercase tracking-widest text-[#A794C8]">
              Focus Guidelines
            </h3>
            <ul className="space-y-3">
              {TIPS.map((tip) => (
                <li key={tip.icon} className="flex items-start gap-2.5 text-xs text-[#B4BDB0] leading-relaxed font-sans">
                  <span className="shrink-0 text-base">{tip.icon}</span>
                  <span>{tip.text}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      )}
    </div>
  );
}
