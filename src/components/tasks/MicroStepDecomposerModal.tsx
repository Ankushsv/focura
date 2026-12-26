"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { type Task, type Subtask, uid } from "@/lib/tasks/types";
import { generateBreakdown, type Granularity } from "@/lib/tasks/breakdown";
import { useTimer } from "@/components/providers/TimerProvider";
import { bus } from "@/lib/events";
import {
  IconSparkles,
  IconBolt,
  IconFlame,
  IconArrowUp,
  IconArrowDown,
  IconTrash,
  IconPlus,
  IconPlayerPlay,
  IconCheck,
  IconRefresh,
} from "@tabler/icons-react";

interface MicroStepDecomposerModalProps {
  task: Task;
  onClose: () => void;
  onApply: (taskId: string, subtasks: Subtask[]) => void;
}

export default function MicroStepDecomposerModal({
  task,
  onClose,
  onApply,
}: MicroStepDecomposerModalProps) {
  const router = useRouter();
  const timer = useTimer();

  const [granularity, setGranularity] = useState<Granularity>("flow");
  const [steps, setSteps] = useState<Subtask[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Generate steps on initial mount or when granularity changes
  const runDecomposition = async (gran: Granularity) => {
    setLoading(true);
    try {
      const generated = await generateBreakdown(task.title, gran);
      setSteps(generated);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void runDecomposition(granularity);
  }, [granularity]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleStepTextChange = (id: string, newText: string) => {
    setSteps((prev) =>
      prev.map((s) => (s.id === id ? { ...s, text: newText } : s))
    );
  };

  const handleDeleteStep = (id: string) => {
    setSteps((prev) => prev.filter((s) => s.id !== id));
  };

  const handleMoveStep = (idx: number, direction: "up" | "down") => {
    const targetIdx = direction === "up" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= steps.length) return;
    const copy = [...steps];
    const temp = copy[idx];
    copy[idx] = copy[targetIdx];
    copy[targetIdx] = temp;
    setSteps(copy);
  };

  const handleAddStep = () => {
    const newStep: Subtask = {
      id: uid(),
      text: "",
      xp: 15,
      done: false,
    };
    setSteps((prev) => [...prev, newStep]);
    setEditingId(newStep.id);
  };

  // Standard save
  const handleApplySteps = () => {
    const valid = steps.filter((s) => s.text.trim().length > 0);
    if (valid.length === 0) return;
    onApply(task.id, valid);
    bus.emit("pet:react", {
      message: "Micro-steps locked in! Focus on just Step 1.",
    });
    onClose();
  };

  // Direct ADHD Initiation Launchpad (Instant 3-Minute Sprint)
  const handleLaunchFirstStepSprint = () => {
    const valid = steps.filter((s) => s.text.trim().length > 0);
    if (valid.length === 0) return;

    onApply(task.id, valid);

    // Pre-load timer for 3-minute low barrier sprint
    timer.setTaskId(task.id);
    timer.setMinutes(3);
    timer.begin();

    bus.emit("pet:react", {
      message: "3-minute sprint active. Focus on Step 1.",
    });

    onClose();
    router.push("/app/timer");
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ type: "spring", stiffness: 350, damping: 28 }}
          className="relative w-full max-w-xl rounded-2xl border border-[#2F372B] bg-[#1F241C] p-6 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Subtle Ambient Glow */}
          <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[#A794C8]/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-[#5C728E]/10 blur-3xl" />

          {/* Modal Header */}
          <div className="flex items-start justify-between gap-4 border-b border-[#2F372B] pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#A794C8]/15 text-[#A794C8] border border-[#A794C8]/30">
                  <IconSparkles size={14} />
                </span>
                <h2 className="font-display font-bold text-base text-[#ECEFE8]">
                  Break Down Into Micro-Steps
                </h2>
              </div>
              <p className="mt-1 text-xs text-[#848F7F] font-sans">
                Lowering friction for:{" "}
                <span className="font-semibold text-[#ECEFE8]">
                  &ldquo;{task.title}&rdquo;
                </span>
              </p>
            </div>
            <button
              onClick={onClose}
              className="rounded-lg p-1 text-[#848F7F] hover:bg-[#282F24] hover:text-[#ECEFE8] transition"
            >
              ✕
            </button>
          </div>

          {/* Granularity Selector Pills */}
          <div className="my-4">
            <label className="text-[10px] font-mono font-semibold uppercase tracking-wider text-[#848F7F] block mb-2">
              Step Granularity
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setGranularity("nano")}
                className={`rounded-xl px-3 py-2 text-left transition border ${
                  granularity === "nano"
                    ? "bg-[#A794C8]/15 border-[#A794C8]/50 text-[#ECEFE8] shadow-sm"
                    : "bg-[#282F24] border-[#2F372B] text-[#848F7F] hover:bg-[#2D3628] hover:text-[#B4BDB0]"
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#D6C7EB]">
                  <IconBolt size={13} />
                  <span>Nano Steps</span>
                </div>
                <p className="text-[10px] font-mono text-[#848F7F] mt-0.5">
                  3 tiny actions (~2m)
                </p>
              </button>

              <button
                type="button"
                onClick={() => setGranularity("flow")}
                className={`rounded-xl px-3 py-2 text-left transition border ${
                  granularity === "flow"
                    ? "bg-[#A794C8]/15 border-[#A794C8]/50 text-[#ECEFE8] shadow-sm"
                    : "bg-[#282F24] border-[#2F372B] text-[#848F7F] hover:bg-[#2D3628] hover:text-[#B4BDB0]"
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#98A869]">
                  <IconSparkles size={13} />
                  <span>Flow Curve</span>
                </div>
                <p className="text-[10px] font-mono text-[#848F7F] mt-0.5">
                  5 progressive steps
                </p>
              </button>

              <button
                type="button"
                onClick={() => setGranularity("deep")}
                className={`rounded-xl px-3 py-2 text-left transition border ${
                  granularity === "deep"
                    ? "bg-[#A794C8]/15 border-[#A794C8]/50 text-[#ECEFE8] shadow-sm"
                    : "bg-[#282F24] border-[#2F372B] text-[#848F7F] hover:bg-[#2D3628] hover:text-[#B4BDB0]"
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#C8AE7D]">
                  <IconFlame size={13} />
                  <span>Deep Project</span>
                </div>
                <p className="text-[10px] font-mono text-[#848F7F] mt-0.5">
                  7-8 milestone chunks
                </p>
              </button>
            </div>
          </div>

          {/* Interactive Steps List */}
          <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-[220px]">
            {loading ? (
              <div className="flex flex-col items-center justify-center h-48 space-y-3">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#A794C8] border-t-transparent" />
                <p className="text-xs font-mono text-[#848F7F]">
                  Decomposing into manageable steps...
                </p>
              </div>
            ) : steps.length === 0 ? (
              <div className="text-center py-10 text-[#848F7F] text-xs">
                No steps generated. Click regenerate or add one below.
              </div>
            ) : (
              steps.map((step, idx) => (
                <div
                  key={step.id}
                  className="group relative flex items-center gap-2.5 rounded-xl border border-[#2F372B] bg-[#282F24] px-3.5 py-2.5 transition hover:border-[#A794C8]/30 shadow-sm"
                >
                  {/* Step Sequence Badge */}
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#1F241C] border border-[#2F372B] text-[10px] font-mono tabular-nums font-bold text-[#B4BDB0]">
                    {idx + 1}
                  </span>

                  {/* Step Text (Editable) */}
                  <input
                    type="text"
                    value={step.text}
                    onChange={(e) => handleStepTextChange(step.id, e.target.value)}
                    placeholder="Describe micro-action..."
                    className="flex-1 bg-transparent text-xs font-sans text-[#ECEFE8] outline-none placeholder:text-[#848F7F] focus:text-[#ECEFE8]"
                  />

                  {/* XP Pill */}
                  <span className="font-mono tabular-nums text-[9px] font-semibold text-[#C8AE7D] bg-[#C8AE7D]/10 border border-[#C8AE7D]/25 px-2 py-0.5 rounded-full shrink-0">
                    +{step.xp} XP
                  </span>

                  {/* Reorder and Delete Controls */}
                  <div className="flex items-center gap-0.5 opacity-60 group-hover:opacity-100 transition">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveStep(idx, "up")}
                      className="p-1 text-[#848F7F] hover:text-[#ECEFE8] disabled:opacity-20 transition"
                      title="Move up"
                    >
                      <IconArrowUp size={12} />
                    </button>
                    <button
                      type="button"
                      disabled={idx === steps.length - 1}
                      onClick={() => handleMoveStep(idx, "down")}
                      className="p-1 text-[#848F7F] hover:text-[#ECEFE8] disabled:opacity-20 transition"
                      title="Move down"
                    >
                      <IconArrowDown size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteStep(step.id)}
                      className="p-1 text-[#D4846A]/80 hover:text-[#D4846A] transition ml-1"
                      title="Remove step"
                    >
                      <IconTrash size={12} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Add custom step & Regenerate bar */}
          <div className="flex items-center justify-between pt-3 border-t border-[#2F372B] text-xs">
            <button
              type="button"
              onClick={handleAddStep}
              className="flex items-center gap-1.5 text-xs font-medium text-[#848F7F] hover:text-[#ECEFE8] transition"
            >
              <IconPlus size={14} />
              <span>Add custom step</span>
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => runDecomposition(granularity)}
              className="flex items-center gap-1.5 text-xs font-medium text-[#A794C8] hover:text-[#D6C7EB] disabled:opacity-40 transition"
            >
              <IconRefresh size={13} className={loading ? "animate-spin" : ""} />
              <span>Regenerate</span>
            </button>
          </div>

          {/* Actions / Launchpad Footer */}
          <div className="mt-4 pt-4 border-t border-[#2F372B] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#2F372B] bg-[#282F24] hover:bg-[#2D3628] px-4 py-2 text-xs font-semibold font-sans text-[#B4BDB0] hover:text-[#ECEFE8] transition"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleApplySteps}
              className="rounded-xl border border-[#A794C8]/40 bg-[#A794C8]/10 hover:bg-[#B8A6D9]/20 px-4 py-2 text-xs font-semibold font-sans text-[#D6C7EB] transition flex items-center gap-1.5 shadow-sm"
            >
              <IconCheck size={14} />
              <span>Apply to Task</span>
            </button>

            <button
              type="button"
              onClick={handleLaunchFirstStepSprint}
              className="rounded-xl bg-[#A794C8] hover:bg-[#B8A6D9] text-[#161A14] px-4 py-2 text-xs font-semibold font-sans transition flex items-center gap-1.5 shadow-md active:scale-95"
            >
              <IconPlayerPlay size={13} className="fill-current" />
              <span>Start 3-Min Sprint</span>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
