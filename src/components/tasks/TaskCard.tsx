"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ENERGY_LABELS, PRIORITY_STYLES, type Task, type Subtask } from "@/lib/tasks/types";
import { IconFlame, IconBook, IconShield, IconBrain, IconListDetails, IconClock, IconTrash, IconPlayerPlay } from "@tabler/icons-react";
import { useTimer } from "@/components/providers/TimerProvider";
import { bus } from "@/lib/events";

type DeadlineState =
  | { state: "overdue"; days: number }
  | { state: "today"; hours: number; minutes: number }
  | { state: "imminent"; days: number }
  | { state: "soon"; days: number }
  | { state: "upcoming"; days: number; dateLabel: string }
  | { state: "distant"; dateLabel: string }
  | null;

function getDeadlineState(dueDate: string | null | undefined): DeadlineState {
  if (!dueDate) return null;
  const now = new Date();
  const due = new Date(dueDate);
  const diffMs = due.getTime() - now.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  const dateLabel = due.toLocaleDateString("en-GB", { day: "numeric", month: "short" });

  if (diffMs < 0 && diffDays < 0) return { state: "overdue", days: Math.abs(diffDays) };
  if (diffDays <= 0) return { state: "today", hours: Math.max(0, diffHours), minutes: Math.max(0, diffMins) };
  if (diffDays <= 2) return { state: "imminent", days: diffDays };
  if (diffDays <= 6) return { state: "soon", days: diffDays };
  if (diffDays <= 14) return { state: "upcoming", days: diffDays, dateLabel };
  return { state: "distant", dateLabel };
}

type Props = {
  task: Task;
  hero?: boolean;
  showDifficulty?: boolean;
  due_date?: string | null;
  onComplete: (task: Task) => void;
  onToggleSubtask: (task: Task, subId: string) => void;
  onBreakdown: (task: Task) => void;
  onStuck: (task: Task) => void;
  onMemory: (task: Task, note: string) => void;
  onRate: (task: Task, rating: number) => void;
  onDelete?: (task: Task) => void;
};

export default function TaskCard({
  task,
  hero = false,
  showDifficulty = false,
  due_date,
  onComplete,
  onToggleSubtask,
  onBreakdown,
  onStuck,
  onMemory,
  onRate,
  onDelete,
}: Props) {
  const [showMemory, setShowMemory] = useState(false);
  const [deadline, setDeadline] = useState<DeadlineState>(() => getDeadlineState(due_date));
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const style = PRIORITY_STYLES[task.priority];

  const totalHp = task.subtasks.reduce((sum, s) => sum + s.xp, 0);
  const remainingHp = task.subtasks.filter((s) => !s.done).reduce((sum, s) => sum + s.xp, 0);
  const hpPct = totalHp > 0 ? Math.round((remainingHp / totalHp) * 100) : 0;
  const bossDefeated = task.isBoss && totalHp > 0 && remainingHp === 0;

  useEffect(() => {
    setDeadline(getDeadlineState(due_date));
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (due_date) {
      intervalRef.current = setInterval(() => {
        setDeadline(getDeadlineState(due_date));
      }, 60_000);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [due_date]);

  const priorityLeftRail =
    task.priority === "critical"
      ? "border-l-[#D4846A]"
      : task.priority === "high"
      ? "border-l-[#C8AE7D]"
      : task.priority === "medium"
      ? "border-l-[#5C728E]"
      : "border-l-[#3E4839]";

  return (
    <div
      className={`relative rounded-xl border border-[#2F372B] border-l-4 ${priorityLeftRail} bg-[#1F241C] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_4px_16px_rgba(0,0,0,0.3)] transition-all duration-200 select-none ${
        task.done ? "opacity-50" : ""
      } ${hero ? "ring-1 ring-[#A794C8]/30" : ""}`}
    >
      <CardInner
        task={task}
        style={style}
        hero={hero}
        showDifficulty={showDifficulty}
        totalHp={totalHp}
        remainingHp={remainingHp}
        hpPct={hpPct}
        bossDefeated={bossDefeated}
        deadline={deadline}
        timeEstimate={task.calibrated_estimate || task.estimated_minutes}
        showMemory={showMemory}
        setShowMemory={setShowMemory}
        onComplete={onComplete}
        onToggleSubtask={onToggleSubtask}
        onBreakdown={onBreakdown}
        onStuck={onStuck}
        onMemory={onMemory}
        onRate={onRate}
        onDelete={onDelete}
      />
    </div>
  );
}

function CardInner({
  task,
  style,
  totalHp,
  remainingHp,
  hpPct,
  bossDefeated,
  deadline,
  timeEstimate,
  showMemory,
  setShowMemory,
  onComplete,
  onToggleSubtask,
  onBreakdown,
  onStuck,
  onMemory,
  onRate,
  onDelete,
}: {
  task: Task;
  style: { border: string; label: string; text: string };
  hero: boolean;
  showDifficulty: boolean;
  totalHp: number;
  remainingHp: number;
  hpPct: number;
  bossDefeated: boolean;
  deadline: DeadlineState;
  timeEstimate: number | null | undefined;
  showMemory: boolean;
  setShowMemory: (v: boolean | ((prev: boolean) => boolean)) => void;
  onComplete: (task: Task) => void;
  onToggleSubtask: (task: Task, subId: string) => void;
  onBreakdown: (task: Task) => void;
  onStuck: (task: Task) => void;
  onMemory: (task: Task, note: string) => void;
  onRate: (task: Task, rating: number) => void;
  onDelete?: (task: Task) => void;
}) {
  const router = useRouter();
  const timerContext = useTimer();
  const totalFocused = task.actual_minutes_history?.reduce((a, b) => a + b, 0) || 0;
  const isCurrentTask = timerContext.taskId === task.id;
  const isTimerRunning = timerContext.running && timerContext.stage === "session" && !timerContext.isBreakMode;
  const liveMinutes = isCurrentTask && isTimerRunning ? timerContext.elapsed / 60 : 0;
  const currentFocused = totalFocused + liveMinutes;

  const handleSprintSubtask = (sub: Subtask) => {
    timerContext.setTaskId(task.id);
    timerContext.setMinutes(3);
    timerContext.begin();
    bus.emit("pet:react", { message: `Sprint active: "${sub.text}". 3 minutes on the clock.` });
    router.push("/app/timer");
  };

  const displayPercent = timeEstimate ? Math.round((currentFocused / timeEstimate) * 100) : 0;
  const barPercent = timeEstimate ? Math.min(100, Math.round((currentFocused / timeEstimate) * 100)) : 0;

  return (
    <>
      <div className="flex items-start gap-3">
        {/* Complete Checkbox */}
        <button
          aria-label="Complete task"
          onClick={() => !task.done && onComplete(task)}
          className={`mt-0.5 h-5 w-5 shrink-0 rounded-lg border transition flex items-center justify-center ${
            task.done
              ? "border-[#98A869] bg-[#98A869] text-[#161A14] font-bold text-xs"
              : "border-[#3E4839] hover:border-[#A794C8] hover:bg-[#A794C8]/12"
          }`}
        >
          {task.done && "✓"}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <h4
              className={`font-display font-bold leading-snug text-sm ${
                task.done ? "line-through text-[#848F7F]" : "text-[#ECEFE8]"
              }`}
            >
              {task.isBoss && <IconFlame size={15} className="inline mr-1 text-[#D4846A]" />}
              {task.title}
            </h4>

            {onDelete && (
              <button
                aria-label="Delete task"
                onClick={() => {
                  if (confirm("Are you sure you want to remove this task?")) {
                    onDelete(task);
                  }
                }}
                className="text-[#848F7F] hover:text-[#D4846A] transition p-1 rounded-lg hover:bg-[#282F24] shrink-0 -mt-1"
                title="Delete task"
              >
                <IconTrash size={14} />
              </button>
            )}
          </div>

          {/* Deadline Warning Badge */}
          {deadline && !task.done && (
            <div className="mt-1 flex items-center gap-1.5 font-mono tabular-nums text-[11px]">
              {deadline.state === "today" && (
                <span className="flex items-center gap-1 text-[#D4846A] font-bold">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#D4846A]" />
                  Due today · {deadline.hours}h {deadline.minutes}m remaining
                </span>
              )}
              {deadline.state === "overdue" && (
                <span className="text-[#D4846A] font-bold">
                  {deadline.days} day{deadline.days !== 1 ? "s" : ""} overdue
                </span>
              )}
              {deadline.state === "imminent" && (
                <span className="text-[#C8AE7D] font-medium">
                  Due in {deadline.days} day{deadline.days !== 1 ? "s" : ""}
                </span>
              )}
              {(deadline.state === "upcoming" || deadline.state === "distant" || deadline.state === "soon") && (
                <span className="text-[#848F7F]">
                  Due {deadline.state === "soon" ? `in ${deadline.days}d` : deadline.dateLabel}
                </span>
              )}
            </div>
          )}

          {/* Time & Energy Badges */}
          <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] font-mono tabular-nums">
            <span className="px-2 py-0.5 rounded-md border border-[#3E4839] bg-[#282F24] text-[#B4BDB0] uppercase">
              {style.label}
            </span>
            <span className="px-2 py-0.5 rounded-md border border-[#A794C8]/25 bg-[#A794C8]/12 text-[#D6C7EB] font-bold">
              +{task.xp} XP
            </span>
            <span className="px-2 py-0.5 rounded-md border border-[#2F372B] bg-[#282F24] text-[#848F7F] capitalize">
              {ENERGY_LABELS[task.energy]} Energy
            </span>

            {timeEstimate != null && (
              <span className="flex items-center gap-1 text-[#848F7F]">
                <IconClock size={12} />
                ~{timeEstimate}m
              </span>
            )}

            {currentFocused > 0 && (
              <span className="flex items-center gap-1 font-bold text-[#C8AE7D] bg-[#C8AE7D]/10 px-2 py-0.5 rounded-md border border-[#C8AE7D]/25">
                {Math.round(currentFocused * 10) / 10}m focused
              </span>
            )}
          </div>

          {/* Progress bar */}
          {timeEstimate != null && timeEstimate > 0 && (
            <div className="mt-3 space-y-1">
              <div className="flex justify-between items-center text-[10px] font-mono tabular-nums text-[#848F7F]">
                <span>Focus Progress</span>
                <span className={displayPercent >= 100 ? "text-[#98A869] font-bold" : "text-[#D6C7EB] font-bold"}>
                  {displayPercent}% ({Math.round(currentFocused * 10) / 10} / {timeEstimate}m)
                </span>
              </div>
              <div className="h-1.5 w-full bg-[#282F24] rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#A794C8] transition-all duration-500"
                  style={{ width: `${barPercent}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Subtasks Checklist */}
      {task.subtasks.length > 0 && !task.done && (
        <ul className="mt-3.5 space-y-2 border-t border-[#2F372B] pt-3">
          {task.subtasks.map((s) => (
            <li key={s.id} className="group/sub flex items-center gap-2 text-xs font-sans py-0.5">
              <input
                type="checkbox"
                checked={s.done}
                onChange={() => onToggleSubtask(task, s.id)}
                className="h-3.5 w-3.5 rounded border-[#3E4839] bg-[#282F24] text-[#A794C8] focus:ring-0 cursor-pointer"
              />
              <span className={`flex-1 transition ${s.done ? "text-[#848F7F] line-through" : "text-[#ECEFE8]"}`}>
                {s.text}
              </span>
              <span className="font-mono tabular-nums text-[9px] text-[#C8AE7D] bg-[#C8AE7D]/10 px-1.5 py-0.5 rounded border border-[#C8AE7D]/25 shrink-0">
                +{s.xp} XP
              </span>
              {!s.done && (
                <button
                  type="button"
                  onClick={() => handleSprintSubtask(s)}
                  title="Start 3-minute sprint"
                  className="opacity-0 group-hover/sub:opacity-100 transition rounded px-1.5 py-0.5 bg-[#A794C8]/12 hover:bg-[#B8A6D9]/25 text-[9px] font-mono text-[#D6C7EB] flex items-center gap-0.5 shrink-0 active:scale-95"
                >
                  <IconPlayerPlay size={9} className="fill-current" />
                  <span>3m</span>
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {/* Action Toolbar */}
      {!task.done && (
        <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-[#2F372B] pt-3">
          <button
            onClick={() => onBreakdown(task)}
            className="rounded-lg border border-[#A794C8]/30 bg-[#A794C8]/10 hover:bg-[#A794C8]/15 px-2.5 py-1 text-[11px] font-sans font-semibold text-[#D6C7EB] transition flex items-center gap-1 active:scale-95"
          >
            <IconListDetails size={13} />
            <span>{task.subtasks.length === 0 ? "AI Micro-Steps" : "+ AI Steps"}</span>
          </button>

          <button
            onClick={() => onStuck(task)}
            className="rounded-lg border border-[#D4846A]/35 bg-[#D4846A]/10 hover:bg-[#D4846A]/20 px-2.5 py-1 text-[11px] font-display font-bold text-[#D4846A] transition flex items-center gap-1 active:scale-95"
          >
            <IconShield size={13} />
            <span>I&apos;m Stuck</span>
          </button>

          <button
            onClick={() => setShowMemory((v) => !v)}
            className="rounded-lg border border-[#2F372B] bg-[#282F24] hover:bg-[#2D3628] px-2.5 py-1 text-[11px] font-display font-bold text-[#B4BDB0] hover:text-[#ECEFE8] transition flex items-center gap-1"
          >
            <IconBrain size={13} />
            <span>Note</span>
          </button>

          <button
            onClick={() => {
              const targetMins = task.calibrated_estimate || task.estimated_minutes || 25;
              timerContext.setTaskId(task.id);
              timerContext.setMinutes(targetMins);
              timerContext.begin();
              bus.emit("pet:react", { message: `Focus set on "${task.title}".` });
              router.push(`/app/timer?task=${task.id}&autostart=true`);
            }}
            className="ml-auto rounded-lg bg-[#A794C8] hover:bg-[#B8A6D9] text-[#161A14] px-3.5 py-1 text-[11px] font-sans font-bold transition shadow-md active:scale-95 flex items-center gap-1 cursor-pointer"
          >
            <IconPlayerPlay size={12} className="fill-current" />
            <span>Focus</span>
          </button>
        </div>
      )}

      {showMemory && !task.done && (
        <textarea
          defaultValue={task.memoryNote}
          onBlur={(e) => onMemory(task, e.target.value)}
          placeholder="Record notes for this focus block..."
          rows={2}
          className="mt-3 w-full rounded-xl border border-[#3E4839] bg-[#282F24] px-3 py-2 text-xs text-[#ECEFE8] placeholder:text-[#848F7F] outline-none focus:border-[#A794C8] transition font-sans"
        />
      )}

      {task.memoryNote && !showMemory && !task.done && (
        <p className="mt-2.5 rounded-lg bg-[#161A14] border border-[#2F372B] px-3 py-1.5 text-xs text-[#B4BDB0] flex items-center gap-1.5 font-sans">
          <IconBook size={13} className="shrink-0 text-[#A794C8]" />
          <span>Note: {task.memoryNote}</span>
        </p>
      )}
    </>
  );
}
