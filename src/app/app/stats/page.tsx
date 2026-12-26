"use client";

import { useEffect, useState, useMemo } from "react";
import { useXp } from "@/components/providers/XpProvider";
import { createClient } from "@/lib/supabase/client";
import { useTasks } from "@/hooks/useTasks";
import { bus } from "@/lib/events";
import FocusHeatmap from "@/components/stats/FocusHeatmap";
import Mascot from "@/components/pet/Mascot";
import {
  IconCircleCheck,
  IconShield,
  IconHourglass,
  IconFlame,
  IconCalendar,
  IconTrendingUp,
  IconClock,
  IconChartBar,
  IconBrain,
  IconHistory,
  IconSparkles,
  IconAward,
} from "@tabler/icons-react";
import {
  type FocusSession,
  dedupeSessions,
  formatDurationHrMin,
  getLocalDateKey,
  getSessionAnchorTimestamp,
  getSessionLocalDateKey,
  isSessionLongEnoughToLog,
} from "@/lib/sessions";

type DayBar = { label: string; dateKey: string; minutes: number };

function relativeDate(ts: number): string {
  const now = Date.now();
  const diff = now - ts;
  const minutes = Math.floor(diff / 60_000);
  const hours = Math.floor(diff / 3_600_000);
  const days = Math.floor(diff / 86_400_000);
  if (minutes < 2) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days === 1) return "Yesterday";
  return `${days}d ago`;
}

function formatClockTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function StatsPage() {
  const { totalXp } = useXp();
  const { tasks, loaded: tasksLoaded } = useTasks();
  const [sessions, setSessions] = useState<FocusSession[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("focura.sessions.v1");
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) return parsed.filter(isSessionLongEnoughToLog);
        }
      } catch {}
    }
    return [];
  });
  const [weekBars, setWeekBars] = useState<DayBar[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [ritualStats, setRitualStats] = useState({ started: 0, completed: 0, dismissed: 0 });

  useEffect(() => {
    async function loadSessions() {
      // 1. Instant local read
      let localList: FocusSession[] = [];
      if (typeof window !== "undefined") {
        try {
          const raw = localStorage.getItem("focura.sessions.v1");
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length > 0) {
              localList = dedupeSessions(parsed).filter(isSessionLongEnoughToLog);
              setSessions(localList);
              localStorage.setItem("focura.sessions.v1", JSON.stringify(localList.slice(0, 500)));
            }
          }
        } catch {}
      }

      // 2. Cloud sync if authenticated
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data: dbSessions } = await supabase
            .from("sessions")
            .select("*")
            .eq("user_id", user.id)
            .order("ended_at", { ascending: false });

          if (dbSessions && dbSessions.length > 0) {
            const parsedCloud: FocusSession[] = dbSessions.map((s: any) => {
              const endedMs = s.ended_at ? new Date(s.ended_at).getTime() : Date.now();
              // Preserve local status/startedAt/lostMinutes if DB hasn't been migrated yet
              const localMatch = localList.find(
                (l) =>
                  String(l.id) === String(s.id) ||
                  (l.taskTitle === (s.task_title || "Deep focus block") &&
                    Math.abs(l.endedAt - endedMs) < 5_000)
              );
              return {
                id: String(s.id),
                taskId: s.task_id,
                taskTitle: s.task_title || "Deep focus block",
                plannedMinutes: s.planned_minutes,
                actualMinutes: s.actual_minutes,
                startedAt: s.started_at
                  ? new Date(s.started_at).getTime()
                  : localMatch?.startedAt,
                endedAt: endedMs,
                status: s.status || localMatch?.status || "completed",
                lostMinutes: s.lost_minutes ?? localMatch?.lostMinutes,
              };
            });
            // Merge any local-only records (e.g. cancelled/aborted created offline or before sync)
            // and drop legacy accidental sessions under 5 minutes
            const merged = dedupeSessions([...localList, ...parsedCloud])
              .filter(isSessionLongEnoughToLog)
              .sort((a, b) => b.endedAt - a.endedAt);
            setSessions(merged);
            if (typeof window !== "undefined") {
              localStorage.setItem("focura.sessions.v1", JSON.stringify(merged.slice(0, 500)));
            }
          }

          // Fetch ritual events
          const { data: ritualEvents } = await supabase
            .from("user_app_events")
            .select("event_type")
            .eq("user_id", user.id)
            .in("event_type", ["ritual_started", "ritual_completed", "ritual_dismissed"]);
          const re = ritualEvents ?? [];
          setRitualStats({
            started: re.filter((e) => e.event_type === "ritual_started").length,
            completed: re.filter((e) => e.event_type === "ritual_completed").length,
            dismissed: re.filter((e) => e.event_type === "ritual_dismissed").length,
          });
        }
      } catch (err) {
        console.warn("Failed to load sessions from cloud for stats:", err);
      } finally {
        setLoaded(true);
      }
    }
    loadSessions();

    const unsub = bus.on("timer:session-complete", () => {
      loadSessions();
    });
    return () => {
      unsub();
    };
  }, [tasksLoaded]);

  // Compute 7-day bars whenever sessions change (attributed by session start day)
  useEffect(() => {
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const bars: DayBar[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateKey = getLocalDateKey(d);
      const dayMinutes = sessions
        .filter((s) => getSessionLocalDateKey(s) === dateKey)
        .reduce((acc, s) => acc + (s.actualMinutes || 0), 0);
      bars.push({ label: dayNames[d.getDay()], dateKey, minutes: dayMinutes });
    }
    setWeekBars(bars);
  }, [sessions]);

  // Computed Streak & Discipline Metrics
  const streakStats = useMemo(() => {
    if (sessions.length === 0) {
      return { currentStreak: 0, weeklyHours: 0, grade: "Initiate", thisWeekMinutes: 0 };
    }

    const datesWithFocus = new Set<string>();
    let thisWeekMinutes = 0;
    const now = new Date();
    const sevenDaysAgo = now.getTime() - 7 * 86_400_000;

    for (const s of sessions) {
      if (!s.endedAt || !s.actualMinutes || s.actualMinutes <= 0) continue;
      const key = getSessionLocalDateKey(s);
      datesWithFocus.add(key);

      if (getSessionAnchorTimestamp(s) >= sevenDaysAgo) {
        thisWeekMinutes += s.actualMinutes || 0;
      }
    }

    // Compute current consecutive streak
    let currentStreak = 0;
    const checkDate = new Date();
    const todayKey = getLocalDateKey(checkDate);
    if (!datesWithFocus.has(todayKey)) {
      // Check if yesterday had focus (streak still intact)
      checkDate.setDate(checkDate.getDate() - 1);
    }

    while (true) {
      const k = getLocalDateKey(checkDate);
      if (datesWithFocus.has(k)) {
        currentStreak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }

    const weeklyHours = Math.round((thisWeekMinutes / 60) * 10) / 10;
    let grade = "Initiate";
    if (weeklyHours >= 15) grade = "A+ (Elite Master)";
    else if (weeklyHours >= 10) grade = "A (Deep Flow)";
    else if (weeklyHours >= 5) grade = "B (Consistent)";
    else if (weeklyHours >= 1) grade = "B- (Active)";

    return {
      currentStreak,
      weeklyHours,
      grade,
      thisWeekMinutes,
    };
  }, [sessions]);

  const totalFocusMinutes = sessions.reduce((acc, s) => acc + (s.actualMinutes || 0), 0);
  const doneTasks = tasks.filter((t) => t.done).length;
  const totalTasks = tasks.length;

  // Daily sessions ONLY (today's date based on when session started)
  const todayKey = getLocalDateKey();
  const dailySessions = useMemo(() => {
    return [...sessions]
      .filter((s) => getSessionLocalDateKey(s) === todayKey)
      .sort((a, b) => b.endedAt - a.endedAt);
  }, [sessions, todayKey]);

  const todayFocusMinutes = dailySessions.reduce((acc, s) => acc + (s.actualMinutes || 0), 0);

  const tasksWithDifficulty = tasks.filter(
    (t) => t.difficultyBefore != null && t.difficultyAfter != null
  );
  const avgBefore =
    tasksWithDifficulty.length > 0
      ? tasksWithDifficulty.reduce((acc, t) => acc + (t.difficultyBefore ?? 0), 0) /
        tasksWithDifficulty.length
      : null;
  const avgAfter =
    tasksWithDifficulty.length > 0
      ? tasksWithDifficulty.reduce((acc, t) => acc + (t.difficultyAfter ?? 0), 0) /
        tasksWithDifficulty.length
      : null;

  const maxBarMinutes = Math.max(...weekBars.map((b) => b.minutes), 1);
  const longestSession = sessions.length > 0 ? Math.max(...sessions.map((s) => s.actualMinutes || 0)) : 0;
  const mostProductiveDay = weekBars.reduce((max, b) => (b.minutes > max.minutes ? b : max), { label: "—", minutes: 0 });

  return (
    <div className="space-y-8 select-none pb-12">
      {/* Top Hero Banner: Cool-Obsidian Chronicle */}
      <div className="relative overflow-hidden rounded-2xl border border-[#2F372B] bg-[#1F241C] p-7 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_12px_32px_rgba(0,0,0,0.4)]">
        <div className="pointer-events-none absolute -right-10 -top-10 h-56 w-56 rounded-full bg-[#A794C8]/[0.08] blur-3xl" />

        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
          {/* Left: XP & Level Status */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2 h-2 rounded-full bg-[#C8AE7D]" />
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#C8AE7D] font-semibold">
                Consistency Chronicle
              </span>
            </div>
            <div className="flex items-baseline gap-2.5">
              <span className="text-4xl font-semibold text-[#ECEFE8] font-sans tracking-tight tabular-nums">
                {totalXp.toLocaleString()}
              </span>
              <span className="text-xs font-mono text-[#848F7F] uppercase tracking-widest">XP</span>
            </div>
            <p className="mt-2 text-xs text-[#B4BDB0] max-w-md leading-relaxed">
              Every verified focus minute builds your neural resistance against distraction.
            </p>
          </div>

          {/* Right: Key Metric Cards */}
          <div className="flex flex-wrap gap-3">
            <div className="flex items-center gap-3 rounded-xl border border-[#2F372B] bg-[#282F24]/80 px-4 py-3">
              <div className="w-10 h-10 rounded-lg bg-[#5C728E]/15 border border-[#5C728E]/30 flex items-center justify-center text-[#5C728E]">
                <IconHourglass size={20} />
              </div>
              <div>
                <p className="text-base font-semibold text-[#ECEFE8] leading-tight font-mono tabular-nums">
                  {formatDurationHrMin(totalFocusMinutes)}
                </p>
                <p className="text-[10px] text-[#B4BDB0] uppercase tracking-wider mt-0.5">Total Focus Logged</p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-[#2F372B] bg-[#282F24]/80 px-4 py-3">
              <div className="w-10 h-10 rounded-lg bg-[#C8AE7D]/15 border border-[#C8AE7D]/30 flex items-center justify-center text-[#C8AE7D]">
                <IconFlame size={20} />
              </div>
              <div>
                <p className="text-base font-semibold text-[#ECEFE8] leading-tight font-mono tabular-nums">
                  {streakStats.currentStreak} Days
                </p>
                <p className="text-[10px] text-[#B4BDB0] uppercase tracking-wider mt-0.5">Active Streak</p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-[#2F372B] bg-[#282F24]/80 px-4 py-3">
              <div className="w-10 h-10 rounded-lg bg-[#A794C8]/15 border border-[#A794C8]/30 flex items-center justify-center text-[#A794C8]">
                <IconCircleCheck size={20} />
              </div>
              <div>
                <p className="text-base font-semibold text-[#ECEFE8] leading-tight font-mono tabular-nums">
                  {doneTasks} / {totalTasks}
                </p>
                <p className="text-[10px] text-[#B4BDB0] uppercase tracking-wider mt-0.5">Tasks Completed</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── FOCUS HEATMAP & CHRONICLE (16 WEEKS) ── */}
      <FocusHeatmap sessions={sessions} weeks={16} />

      {/* Two-Column Grid: Weekly Focus Graph + Discipline Shield */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Focus Bar Chart (2 cols) */}
        <div className="lg:col-span-2 rounded-2xl border border-[#2F372B] bg-[#1F241C] p-6 shadow-xl flex flex-col justify-between">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-sans font-bold text-sm text-[#ECEFE8] flex items-center gap-2">
                <IconChartBar size={18} className="text-[#5C728E]" />
                7-Day Focus Trajectory
              </h3>
              <p className="text-xs text-[#B4BDB0] mt-0.5">Verified focus time per day (by session start date)</p>
            </div>
            <span className="text-xs font-mono text-[#98A869] bg-[#5C728E]/10 px-2.5 py-1 rounded-lg border border-[#5C728E]/25">
              {formatDurationHrMin(streakStats.thisWeekMinutes)} this week
            </span>
          </div>

          <div className="flex items-end justify-between gap-3 px-2" style={{ height: "160px" }}>
            {weekBars.map((bar, i) => {
              const pct = bar.minutes / maxBarMinutes;
              const barH = Math.max(Math.round(pct * 115), bar.minutes > 0 ? 10 : 4);
              const isToday = i === 6;

              return (
                <div key={bar.dateKey} className="flex flex-1 flex-col items-center gap-2">
                  <div className="relative flex w-full flex-col items-center justify-end" style={{ height: "125px" }}>
                    {bar.minutes > 0 && (
                      <span className="mb-1 text-[10px] font-bold text-[#98A869] font-mono tabular-nums">
                        {formatDurationHrMin(bar.minutes)}
                      </span>
                    )}
                    <div
                      className={`w-full max-w-[42px] rounded-t-lg transition-all duration-700 ${
                        isToday
                          ? "bg-[#A794C8] shadow-lg shadow-black/30"
                          : bar.minutes > 0
                          ? "bg-[#8E7AA6]/60 border-t border-[#A794C8]/30"
                          : "bg-white/[0.03] border border-white/[0.05]"
                      }`}
                      style={{ height: `${barH}px` }}
                    />
                  </div>
                  <span
                    className={`text-xs font-medium font-sans ${
                      isToday ? "text-[#98A869] font-bold" : "text-[#848F7F]"
                    }`}
                  >
                    {bar.label}
                    {isToday && <span className="ml-1 text-[7px] text-[#5C728E]">●</span>}
                  </span>
                </div>
              );
            })}
          </div>

          {sessions.length === 0 && (
            <p className="mt-4 text-center text-xs text-[#848F7F]">
              Start your first focus block in the timer to watch your chart populate.
            </p>
          )}
        </div>

        {/* Discipline Shield & Consistency Grade (1 col) */}
        <div className="rounded-2xl border border-[#2F372B] bg-[#1F241C] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_8px_24px_rgba(0,0,0,0.35)] flex flex-col justify-between text-center relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#A794C8]/[0.04] to-transparent" />

          <div>
            <div className="flex items-center justify-center gap-2 mb-1.5">
              <IconShield size={18} className="text-[#C8AE7D]" />
              <span className="text-base font-display font-medium text-[#ECEFE8]">
                Discipline Shield
              </span>
            </div>
            <p className="text-xs text-[#B4BDB0]">Consistency integrity grade</p>
          </div>

          {/* Center Mascot & Ring */}
          <div className="my-5 flex flex-col items-center justify-center">
            <div className="relative flex items-center justify-center">
              <div className="w-28 h-28 rounded-full border border-[#A794C8]/25 bg-[#A794C8]/[0.06] flex items-center justify-center">
                <Mascot size={56} state={streakStats.currentStreak > 0 ? "focus" : "idle"} />
              </div>
              <div className="absolute -bottom-2 px-3 py-0.5 rounded-full bg-[#1F241C] border border-[#C8AE7D]/40 text-[11px] font-mono font-bold text-[#C8AE7D] shadow-lg tabular-nums">
                {streakStats.currentStreak} Day Streak
              </div>
            </div>

            <div className="mt-5 space-y-1">
              <p className="text-[10px] font-mono uppercase tracking-wider text-[#848F7F]">Weekly Honor</p>
              <p className="text-sm font-semibold text-[#D6C7EB]">{streakStats.grade}</p>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#282F24]/70 border border-[#2F372B] font-sans text-sm text-[#B4BDB0] leading-snug">
            {streakStats.currentStreak >= 3
              ? "Steady momentum. Your focus habit is taking hold."
              : "Show up gently every day to build a steady streak."}
          </div>
        </div>
      </div>

      {/* Two-Column Grid: ADHD Anticipation vs Reality + Session History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Task Difficulty Calibration (ADHD Cognitive Reframing) */}
        <div className="rounded-2xl border border-[#2F372B] bg-[#1F241C] p-6 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-sans font-bold text-sm text-[#ECEFE8] flex items-center gap-2">
              <IconBrain size={18} className="text-[#A794C8]" />
              Task Friction Calibration
            </h3>
            <span className="text-[10px] font-mono text-[#848F7F] uppercase">Anticipation vs Reality</span>
          </div>

          {avgBefore !== null && avgAfter !== null ? (
            <div className="space-y-5">
              <p className="text-xs text-[#B4BDB0]">
                Calibrated across {tasksWithDifficulty.length} evaluated tasks:
              </p>

              <div className="space-y-4 text-xs font-sans">
                <div>
                  <div className="mb-2 flex justify-between">
                    <span className="text-[#B4BDB0]">Anticipated Friction (Before Starting)</span>
                    <span className="font-bold font-mono text-[#C8AE7D] tabular-nums">{avgBefore.toFixed(1)} / 10</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#282F24] border border-[#2F372B]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#C8AE7D] to-[#D4846A] transition-all duration-700"
                      style={{ width: `${(avgBefore / 10) * 100}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex justify-between">
                    <span className="text-[#B4BDB0]">Actual Difficulty (After Finishing)</span>
                    <span className="font-bold font-mono text-[#5C728E] tabular-nums">{avgAfter.toFixed(1)} / 10</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#282F24] border border-[#2F372B]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#5C728E] to-[#98A869] transition-all duration-700"
                      style={{ width: `${(avgAfter / 10) * 100}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#2F372B] bg-[#282F24]/60 p-4 font-reading text-sm text-[#ECEFE8] leading-relaxed">
                {avgAfter < avgBefore
                  ? "Cognitive win: Tasks in your mind felt heavier than they actually were. The wall of resistance was mostly anticipatory anxiety."
                  : avgAfter > avgBefore
                  ? "Insight: Tasks took more energy than anticipated. Use the Micro-Steps decomposer to break them into smaller sprints."
                  : "Calibrated: Your perception of work difficulty matches reality."}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-xl bg-[#282F24] border border-[#2F372B] flex items-center justify-center text-[#848F7F]">
                <IconBrain size={24} />
              </div>
              <p className="text-xs text-[#B4BDB0] max-w-xs">
                Rate task difficulty before and after your focus sessions to calibrate mental resistance.
              </p>
            </div>
          )}
        </div>

        {/* Today's Daily Sessions Log */}
        <div className="rounded-2xl border border-[#2F372B] bg-[#1F241C] p-6 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-sans font-bold text-sm text-[#ECEFE8] flex items-center gap-2">
                <IconHistory size={18} className="text-[#C8AE7D]" />
                Today&apos;s Focus Sessions
              </h3>
              <p className="text-[11px] text-[#848F7F] mt-0.5">
                {dailySessions.length} {dailySessions.length === 1 ? "session" : "sessions"} today · {formatDurationHrMin(todayFocusMinutes)} logged
              </p>
            </div>
            <span className="text-[10px] font-mono text-[#98A869] bg-[#5C728E]/10 border border-[#5C728E]/25 px-2.5 py-1 rounded-lg">
              Daily Only
            </span>
          </div>

          {dailySessions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-xl bg-[#282F24] border border-[#2F372B] flex items-center justify-center text-[#848F7F]">
                <IconClock size={24} />
              </div>
              <p className="text-xs text-[#B4BDB0]">
                No focus sessions logged today yet. Start a block in the timer.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
              {dailySessions.map((s) => {
                const status = s.status || "completed";
                const startTs = getSessionAnchorTimestamp(s);
                return (
                  <div
                    key={s.id}
                    className="p-3 rounded-xl bg-[#282F24]/50 hover:bg-[#282F24] border border-[#2F372B] transition flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-[#ECEFE8] truncate">{s.taskTitle}</p>
                        {status === "aborted" && (
                          <span className="px-1.5 py-0.5 rounded bg-[#C8AE7D]/15 border border-[#C8AE7D]/30 text-[#C8AE7D] font-mono text-[9px] uppercase shrink-0">
                            Aborted
                          </span>
                        )}
                        {status === "cancelled" && (
                          <span className="px-1.5 py-0.5 rounded bg-[#D4846A]/15 border border-[#D4846A]/30 text-[#D4846A] font-mono text-[9px] uppercase shrink-0">
                            Cancelled (Pause)
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#848F7F] font-mono mt-0.5">
                        {formatClockTime(startTs)} → {formatClockTime(s.endedAt)} ({relativeDate(s.endedAt)})
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      {status === "cancelled" ? (
                        <span className="px-2 py-0.5 rounded-full bg-[#D4846A]/15 border border-[#D4846A]/30 text-[#D4846A] font-mono font-bold text-[11px]">
                          {s.lostMinutes && s.lostMinutes > 0
                            ? `${formatDurationHrMin(s.lostMinutes)} lost`
                            : "0m"}
                        </span>
                      ) : (
                        <span
                          className={`px-2 py-0.5 rounded-full font-mono font-bold text-[11px] border ${
                            status === "aborted"
                              ? "bg-[#C8AE7D]/15 border-[#C8AE7D]/30 text-[#C8AE7D]"
                              : "bg-[#A794C8]/12 border-[#A794C8]/30 text-[#D6C7EB]"
                          }`}
                        >
                          {formatDurationHrMin(s.actualMinutes)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
