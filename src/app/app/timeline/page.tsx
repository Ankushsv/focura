"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useTimeline } from "@/hooks/useTimeline";
import { useTasks } from "@/hooks/useTasks";
import { useTimer } from "@/components/providers/TimerProvider";
import { bus } from "@/lib/events";
import {
  toDateString,
  type TimelineBlock,
  type TimelineLayer,
  type DayTemplate,
} from "@/lib/timeline/types";

import DndTimelineProvider, { type GhostBlock } from "@/components/timeline/DndTimelineProvider";
import TimelineGrid from "@/components/timeline/TimelineGrid";
import TaskBank from "@/components/timeline/TaskBank";
import DayNavBar from "@/components/timeline/DayNavBar";
import SummaryBar from "@/components/timeline/SummaryBar";
import TimelineSetupModal from "@/components/timeline/TimelineSetupModal";
import QuickAddSlotModal from "@/components/timeline/QuickAddSlotModal";
import { type LifeCategory, minutesToTime } from "@/lib/timeline/types";

// ── Conflict confirmation toast (inline) ──────────────────────────────────
function ConflictToast({
  label,
  onSwap,
  onCancel,
}: {
  label: string;
  onSwap: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 rounded-2xl border border-[#3E4839] bg-[#1F241C]/95 backdrop-blur-xl px-5 py-4 shadow-2xl animate-fade-in flex items-center gap-4 max-w-sm">
      <p className="text-sm font-sans font-medium text-[#ECEFE8] flex-1">
        Overlaps <span className="text-[#A794C8] font-semibold">&ldquo;{label}&rdquo;</span> — swap?
      </p>
      <button
        onClick={onSwap}
        className="rounded-xl bg-[#A794C8]/15 border border-[#A794C8]/40 px-3 py-1.5 text-xs font-semibold font-sans text-[#D6C7EB] hover:bg-[#B8A6D9]/30 transition"
      >
        Swap
      </button>
      <button
        onClick={onCancel}
        className="rounded-xl border border-[#2F372B] bg-[#282F24] px-3 py-1.5 text-xs font-semibold font-sans text-[#B4BDB0] hover:text-[#ECEFE8] transition"
      >
        Cancel
      </button>
    </div>
  );
}

// ── Overflow toast ─────────────────────────────────────────────────────────
function OverflowToast({
  taskName,
  onTomorrow,
  onKeep,
  onDrop,
}: {
  taskName: string;
  onTomorrow: () => void;
  onKeep: () => void;
  onDrop: () => void;
}) {
  return (
    <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 rounded-2xl border border-[#D4846A]/35 bg-[#1F241C]/95 backdrop-blur-xl px-5 py-4 shadow-2xl animate-fade-in max-w-sm w-full">
      <p className="text-sm font-sans font-medium text-[#ECEFE8] mb-3">
        Day is full — <span className="text-[#D4846A] font-semibold">&ldquo;{taskName}&rdquo;</span> cannot fit today.
      </p>
      <div className="flex gap-2">
        <button onClick={onTomorrow} className="flex-1 rounded-xl bg-[#5C728E]/15 border border-[#5C728E]/30 py-1.5 text-xs font-semibold font-sans text-[#ECEFE8] hover:bg-[#5C728E]/25 transition">
          Move Tomorrow
        </button>
        <button onClick={onKeep} className="flex-1 rounded-xl bg-[#A794C8] text-[#161A14] py-1.5 text-xs font-semibold font-sans hover:bg-[#B8A6D9] transition">
          Keep It
        </button>
        <button onClick={onDrop} className="flex-1 rounded-xl border border-[#2F372B] bg-[#282F24] py-1.5 text-xs font-semibold font-sans text-[#B4BDB0] hover:text-[#ECEFE8] transition">
          Drop It
        </button>
      </div>
    </div>
  );
}

// ── Save Template prompt ───────────────────────────────────────────────────
function SaveTemplatePrompt({
  onSave,
  onCancel,
}: {
  onSave: (name: string) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(() => {
    const d = new Date();
    return d.toLocaleDateString("en-US", { weekday: "long" }) + " Routine";
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onCancel}>
      <div
        className="w-80 rounded-2xl border border-[#2F372B] bg-[#1F241C] p-6 shadow-2xl space-y-4"
        onClick={e => e.stopPropagation()}
      >
        <h3 className="font-sans font-semibold text-sm text-[#ECEFE8]">Save Routine Template</h3>
        <input
          type="text"
          value={name}
          onChange={e => setName(e.target.value)}
          autoFocus
          className="w-full rounded-xl border border-[#2F372B] bg-[#282F24] px-4 py-2.5 text-sm font-sans text-[#ECEFE8] placeholder:text-[#848F7F] focus:border-[#A794C8]/50 focus:outline-none transition"
        />
        <div className="flex gap-2">
          <button onClick={onCancel} className="flex-1 rounded-xl border border-[#2F372B] bg-[#282F24] py-2 text-xs font-sans font-semibold text-[#B4BDB0] hover:text-[#ECEFE8] transition">
            Cancel
          </button>
          <button
            onClick={() => onSave(name)}
            disabled={!name.trim()}
            className="flex-1 rounded-xl bg-[#A794C8] hover:bg-[#B8A6D9] py-2 text-xs font-sans font-semibold text-[#161A14] disabled:opacity-40 transition shadow-sm"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────

export default function TimelinePage() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [layer, setLayer] = useState<TimelineLayer>("plan");
  const [ghostBlock, setGhostBlock] = useState<GhostBlock | null>(null);
  const [showOverflowToast, setShowOverflowToast] = useState<string[]>([]);
  const [showSaveTemplate, setShowSaveTemplate] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [conflictPending, setConflictPending] = useState<{
    label: string;
    resolve: (swap: boolean) => void;
  } | null>(null);
  const [quickAddMinutes, setQuickAddMinutes] = useState<number | null>(null);

  const dateStr = toDateString(selectedDate);

  const {
    blocks,
    loading,
    prefs,
    templates,
    summary,
    savePrefs,
    createBlock,
    updateBlock,
    deleteBlock,
    swapBlocks,
    completeSession,
    saveTemplate,
    applyTemplate,
    loadBlocks,
  } = useTimeline(dateStr);

  const { tasks } = useTasks();
  const timer = useTimer();
  const router = useRouter();

  // ── Onboarding setup ────────────────────────────────────────────────────
  const [showSetup, setShowSetup] = useState(false);
  useEffect(() => {
    if (!loading && !prefs.timeline_setup_done) {
      let isDoneLocally = false;
      try {
        isDoneLocally =
          localStorage.getItem("focura_timeline_setup_done") === "true" ||
          Boolean(JSON.parse(localStorage.getItem("focura.timeline.prefs") || "{}")?.timeline_setup_done);
      } catch {}

      if (!isDoneLocally) {
        setShowSetup(true);
      }
    } else if (prefs.timeline_setup_done) {
      setShowSetup(false);
    }
  }, [loading, prefs.timeline_setup_done]);

  const handleSetupComplete = async (wakeHour: number, sleepHour: number) => {
    await savePrefs({ wake_hour: wakeHour, sleep_hour: sleepHour, timeline_setup_done: true });
    setShowSetup(false);
  };

  // ── Familiar messages ───────────────────────────────────────────────────
  useEffect(() => {
    if (loading) return;
    const now = new Date();
    const isToday = selectedDate.toDateString() === now.toDateString();
    const hour = now.getHours();

    if (!isToday) return; // Only show context messages for today

    if (blocks.length === 0) {
      bus.emit("pet:react", { message: "Your day is open. Place your first focus block when ready." });
    } else {
      const focusBlocks = blocks.filter(b => b.block_type === "focus");
      const freeMins = summary.unallocatedMinutes ?? summary.freeMinutes;
      const plannedFocus = summary.focusPlannedMinutes ?? summary.focusMinutes;

      if (plannedFocus > 0 && freeMins > 60) {
        bus.emit("pet:react", {
          message: `${Math.round(plannedFocus / 60 * 10) / 10}h planned. Open time can drift without a light structure.`
        });
      }

      if (hour >= 20) {
        const done = focusBlocks.every(b => b.status === "completed" || b.status === "skipped");
        if (done) {
          bus.emit("pet:react", { message: "Today's plan is complete. Rest well for tomorrow." });
        } else {
          bus.emit("pet:react", { message: "A few blocks remain. They can wait for tomorrow." });
        }
      }
    }
  }, [loading, blocks.length, selectedDate]); // eslint-disable-line react-hooks/exhaustive-deps

  // 15-min upcoming block reminder
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      const nowMins = now.getHours() * 60 + now.getMinutes();
      const isToday = selectedDate.toDateString() === now.toDateString();
      if (!isToday) return;

      const upcoming = blocks.find(b => {
        if (b.block_type !== "focus" || b.status !== "planned") return false;
        const [h, m] = b.start_time.split(":").map(Number);
        const blockStartMins = h * 60 + m;
        const diff = blockStartMins - nowMins;
        return diff > 0 && diff <= 15;
      });

      if (upcoming) {
        const [h, m] = upcoming.start_time.split(":").map(Number);
        const diff = h * 60 + m - (new Date().getHours() * 60 + new Date().getMinutes());
        const title = (upcoming as any).task_title || "your next focus block";
        bus.emit("pet:react", { message: `Upcoming focus block — "${title}" in ~${Math.ceil(diff)} minutes.` });
      }
    }, 60000);
    return () => clearInterval(interval);
  }, [blocks, selectedDate]); // eslint-disable-line react-hooks/exhaustive-deps

  // Reload blocks on timer completion or stop
  useEffect(() => {
    const unsubComplete = bus.on("timer:session-complete", () => {
      void loadBlocks();
    });
    const unsubStop = bus.on("timer:stop", () => {
      void loadBlocks();
    });
    return () => {
      unsubComplete();
      unsubStop();
    };
  }, [loadBlocks]);

  // ── Start focus block ────────────────────────────────────────────────────
  const handleStartFocus = useCallback(async (block: TimelineBlock) => {
    // Find the task's expected duration if linked
    const task = block.task_id ? tasks.find(t => t.id === block.task_id) : null;
    const estimate = task ? (task.calibrated_estimate || task.estimated_minutes) : null;
    const hasEstimate = estimate && estimate > 0;
    const duration = hasEstimate ? estimate : block.planned_duration_minutes;

    // Pre-load timer with this task + expected duration
    timer.setActiveBlockId(block.id);
    timer.setTaskId(block.task_id || null);
    timer.setMinutes(duration);

    timer.begin();
    await updateBlock(block.id, {
      status: "active",
      start_time: new Date().toTimeString().split(" ")[0],
      planned_duration_minutes: duration,
    });
    bus.emit("pet:react", { message: "Focus session active. Let's do this! 🚀" });

    // Redirect to timer page
    router.push("/app/timer");
  }, [timer, tasks, router, updateBlock]);

  // ── Complete a session ──────────────────────────────────────────────────
  const handleCompleteBlock = useCallback(async (
    blockId: string,
    actualMinutes: number
  ) => {
    const result = await completeSession(blockId, actualMinutes);
    if (result.overflow.length > 0) {
      bus.emit("pet:react", { message: "The session ran long. The rest of your schedule has been adjusted." });
      setShowOverflowToast(result.overflow);
    }
    return result;
  }, [completeSession]);

  // ── Conflict confirmation ─────────────────────────────────────────────
  const handleConflictConfirm = useCallback((label: string): Promise<boolean> => {
    return new Promise(resolve => {
      setConflictPending({ label, resolve });
    });
  }, []);

  // ── Scheduled task IDs set ────────────────────────────────────────────
  const scheduledTaskIds = new Set(
    blocks.filter(b => b.task_id).map(b => b.task_id!)
  );

  // ── Template handling ─────────────────────────────────────────────────
  const handleApplyTemplate = useCallback(async (template: DayTemplate) => {
    await applyTemplate(template, handleConflictConfirm);
  }, [applyTemplate, handleConflictConfirm]);

  // ── Quick Add Slot Handlers ───────────────────────────────────────────
  const handleQuickAddFocus = useCallback(async (
    taskId: string | null,
    customTitle: string,
    durationMinutes: number
  ) => {
    if (quickAddMinutes === null) return;
    await createBlock({
      date: toDateString(selectedDate),
      block_type: "focus",
      task_id: taskId,
      task_title: customTitle,
      start_time: minutesToTime(quickAddMinutes),
      planned_duration_minutes: durationMinutes,
      status: "planned",
      position_order: 0,
      layer: "plan",
    } as any);
  }, [quickAddMinutes, selectedDate, createBlock]);

  const handleQuickAddLife = useCallback(async (cat: LifeCategory) => {
    if (quickAddMinutes === null) return;
    await createBlock({
      date: toDateString(selectedDate),
      block_type: "life",
      task_id: null,
      life_category: cat.id,
      life_label: cat.label,
      life_emoji: cat.emoji,
      start_time: minutesToTime(quickAddMinutes),
      planned_duration_minutes: cat.defaultDurationMinutes,
      status: "planned",
      position_order: 0,
      layer: "plan",
    });
  }, [quickAddMinutes, selectedDate, createBlock]);

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center space-y-3">
          <div className="h-8 w-8 mx-auto animate-spin rounded-full border-2 border-[#A794C8]/30 border-t-[#A794C8]" />
          <p className="text-sm font-sans font-medium text-[#848F7F]">Loading Timeline Schedule...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full w-full overflow-hidden bg-[#161A14]">
      {/* ── Setup modal (first visit) ────────────────────────────────── */}
      <AnimatePresence>
        {showSetup && (
          <TimelineSetupModal onComplete={handleSetupComplete} />
        )}
      </AnimatePresence>

      {/* ── Save template prompt ─────────────────────────────────────── */}
      <AnimatePresence>
        {showSaveTemplate && (
          <SaveTemplatePrompt
            onSave={async (name) => {
              await saveTemplate(name);
              setShowSaveTemplate(false);
            }}
            onCancel={() => setShowSaveTemplate(false)}
          />
        )}
      </AnimatePresence>

      {/* ── Conflict toast ────────────────────────────────────────────── */}
      <AnimatePresence>
        {conflictPending && (
          <ConflictToast
            label={conflictPending.label}
            onSwap={() => { conflictPending.resolve(true); setConflictPending(null); }}
            onCancel={() => { conflictPending.resolve(false); setConflictPending(null); }}
          />
        )}
      </AnimatePresence>

      {/* ── Overflow toast ────────────────────────────────────────────── */}
      <AnimatePresence>
        {showOverflowToast.length > 0 && (
          <OverflowToast
            taskName={
              (() => {
                const b = blocks.find(x => showOverflowToast.includes(x.id));
                return (b as any)?.task_title || b?.life_label || "a block";
              })()
            }
            onTomorrow={() => setShowOverflowToast([])}
            onKeep={() => setShowOverflowToast([])}
            onDrop={async () => {
              for (const id of showOverflowToast) {
                await deleteBlock(id);
              }
              setShowOverflowToast([]);
            }}
          />
        )}
      </AnimatePresence>

      {/* ── Top nav bar ───────────────────────────────────────────────── */}
      <DayNavBar
        selectedDate={selectedDate}
        onDateChange={setSelectedDate}
        layer={layer}
        onLayerChange={setLayer}
        templates={templates}
        onSaveTemplate={() => setShowSaveTemplate(true)}
        onUseTemplate={handleApplyTemplate}
      />

      {/* ── Main content ─────────────────────────────────────────────── */}
      <DndTimelineProvider
        selectedDate={selectedDate}
        blocks={blocks}
        onCreateBlock={createBlock}
        onUpdateBlock={updateBlock}
        onSwapBlocks={swapBlocks}
        ghostBlock={ghostBlock}
        setGhostBlock={setGhostBlock}
        onConflictConfirm={handleConflictConfirm}
      >
        <div className="flex flex-1 overflow-hidden relative px-4 pt-4 pb-2 gap-4 bg-[#161A14]">
          {/* ── Left panel: Task bank Card ───────────── */}
          <div
            className="hidden md:flex flex-col border border-[#2F372B] bg-[#1F241C] rounded-2xl overflow-hidden shrink-0 shadow-2xl"
            style={{ width: "300px", minWidth: "300px" }}
          >
            <div className="px-4 py-3.5 border-b border-[#2F372B] bg-white/[0.02]">
              <h2 className="font-sans font-semibold text-xs text-[#ECEFE8] flex items-center gap-1.5">
                Task Bank &amp; Unscheduled
              </h2>
              <p className="text-[10px] text-[#848F7F] font-mono mt-0.5 uppercase tracking-wider font-medium">Drag items to plan your day</p>
            </div>
            <TaskBank tasks={tasks} scheduledTaskIds={scheduledTaskIds} />
          </div>

          {/* ── Right column: Timeline Card ─────────── */}
          <div
            className="flex-1 flex flex-col border border-[#2F372B] bg-[#1F241C] rounded-2xl overflow-hidden shadow-2xl"
            data-scroll-container="true"
          >
            <div id="timeline-drop-zone" className="flex-1 overflow-hidden">
              <TimelineGrid
                blocks={blocks}
                prefs={prefs}
                layer={layer}
                selectedDate={selectedDate}
                onUpdateBlock={updateBlock}
                onDeleteBlock={deleteBlock}
                onStartFocus={handleStartFocus}
                onCompleteBlock={handleCompleteBlock}
                onSlotClick={setQuickAddMinutes}
                ghostBlock={ghostBlock}
              />
            </div>
          </div>

          {/* Quick Add Slot Modal (Double-click or click empty timeline grid) */}
          {quickAddMinutes !== null && (
            <QuickAddSlotModal
              startMinutes={quickAddMinutes}
              unscheduledTasks={tasks.filter(t => !t.done && !scheduledTaskIds.has(t.id))}
              onClose={() => setQuickAddMinutes(null)}
              onAddFocus={handleQuickAddFocus}
              onAddLife={handleQuickAddLife}
            />
          )}

          {/* ── Mobile: Task bank drawer ──────────────────────────── */}
          <div className="md:hidden">
            {/* Drawer handle */}
            <button
              onClick={() => setMobileDrawerOpen(p => !p)}
              className="fixed bottom-16 right-4 z-40 flex items-center gap-2 rounded-full border border-[#3E4839] bg-[#282F24] px-4 py-2.5 text-xs font-semibold font-sans text-[#ECEFE8] shadow-xl"
            >
              {mobileDrawerOpen ? "Close" : "Tasks"}
            </button>

            {/* Drawer */}
            <AnimatePresence>
              {mobileDrawerOpen && (
                <motion.div
                  initial={{ y: "100%" }}
                  animate={{ y: 0 }}
                  exit={{ y: "100%" }}
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  className="fixed bottom-0 left-0 right-0 z-40 rounded-t-2xl border-t border-[#3E4839] bg-[#1F241C] shadow-2xl"
                  style={{ maxHeight: "65vh" }}
                >
                  <div className="flex justify-center pt-3 pb-2">
                    <div className="w-10 h-1 rounded-full bg-white/10" />
                  </div>
                  <TaskBank tasks={tasks} scheduledTaskIds={scheduledTaskIds} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </DndTimelineProvider>

      {/* ── Fixed summary bar ─────────────────────────────────────────── */}
      <SummaryBar {...summary} />
    </div>
  );
}
