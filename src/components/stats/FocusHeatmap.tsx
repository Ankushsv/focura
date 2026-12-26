"use client";

import { useMemo, useState } from "react";
import {
  type FocusSession,
  getSessionAnchorTimestamp,
  getSessionLocalDateKey,
  isSessionLongEnoughToLog,
} from "@/lib/sessions";
import { computeSameHourShadow } from "@/lib/timer/youVsYou";
import BreakwaterHorizon from "@/components/stats/BreakwaterHorizon";
import {
  IconChevronLeft,
  IconChevronRight,
  IconCalendar,
  IconFlame,
  IconClock,
  IconTrophy,
  IconSparkles,
} from "@tabler/icons-react";

export type HeatmapViewMode = "month" | "3months" | "6months" | "year";

interface FocusHeatmapProps {
  sessions: FocusSession[];
  weeks?: number;
}

interface DaySessionItem {
  taskTitle: string;
  actualMinutes: number;
  endedAt: number;
  isPartial?: boolean;
}

interface DayData {
  date: Date;
  dateStr: string;
  dayNumber: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  isFuture: boolean;
  minutes: number;
  partialMinutes: number;
  sessionCount: number;
  sessions: DaySessionItem[];
}

const fmtDuration = (mins: number) => {
  if (mins <= 0) return "0m";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
};

export default function FocusHeatmap({ sessions, weeks }: FocusHeatmapProps) {
  const [viewMode, setViewMode] = useState<HeatmapViewMode>("month");
  const [viewDate, setViewDate] = useState<Date>(() => new Date());
  const [selectedDay, setSelectedDay] = useState<DayData | null>(null);
  const [hoveredDay, setHoveredDay] = useState<DayData | null>(null);

  // Today reference (midnight cutoff)
  const today = useMemo(() => {
    const t = new Date();
    t.setHours(0, 0, 0, 0);
    return t;
  }, []);

  const sameHourShadow = useMemo(() => computeSameHourShadow(sessions), [sessions]);

  const todayKey = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }, []);

  // Pre-index sessions by YYYY-MM-DD (using session start time so overnight sessions stay on start day)
  // Tracks completed minutes separately from partial/interrupted minutes for honest accounting.
  const sessionsByDate = useMemo(() => {
    const map = new Map<string, { minutes: number; partialMinutes: number; items: DaySessionItem[] }>();
    for (const s of sessions) {
      if (!s.endedAt || !isSessionLongEnoughToLog(s)) continue;
      const key = getSessionLocalDateKey(s);
      const curr = map.get(key) || { minutes: 0, partialMinutes: 0, items: [] };
      const isPartial = s.status === "aborted" || s.status === "cancelled";
      const mins = isPartial ? (s.actualMinutes || s.lostMinutes || 0) : (s.actualMinutes || 0);
      if (isPartial) {
        curr.partialMinutes += mins;
      } else {
        curr.minutes += mins;
      }
      curr.items.push({
        taskTitle: s.taskTitle || (isPartial ? "Partial block" : "Deep focus block"),
        actualMinutes: mins,
        endedAt: s.endedAt,
        isPartial,
      });
      map.set(key, curr);
    }
    return map;
  }, [sessions]);

  // Compute available historical months for jump selector
  const availableMonths = useMemo(() => {
    const now = new Date();
    let earliest = new Date(now.getFullYear(), now.getMonth() - 11, 1);
    for (const s of sessions) {
      if (s.endedAt) {
        const d = new Date(getSessionAnchorTimestamp(s));
        if (d < earliest) {
          earliest = new Date(d.getFullYear(), d.getMonth(), 1);
        }
      }
    }

    const list: { year: number; month: number; label: string; key: string }[] = [];
    const iter = new Date(earliest.getFullYear(), earliest.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth(), 1);

    while (iter <= end) {
      const y = iter.getFullYear();
      const m = iter.getMonth();
      const label = iter.toLocaleDateString("en-US", { month: "long", year: "numeric" });
      list.unshift({ year: y, month: m, label, key: `${y}-${m}` });
      iter.setMonth(iter.getMonth() + 1);
    }
    return list;
  }, [sessions]);

  // Navigation handlers
  const handlePrev = () => {
    setViewDate((prev) => {
      const next = new Date(prev);
      if (viewMode === "month") {
        next.setMonth(next.getMonth() - 1);
      } else if (viewMode === "3months") {
        next.setMonth(next.getMonth() - 3);
      } else if (viewMode === "6months") {
        next.setMonth(next.getMonth() - 6);
      } else {
        next.setFullYear(next.getFullYear() - 1);
      }
      return next;
    });
  };

  const isAtLatest = useMemo(() => {
    const now = new Date();
    if (viewMode === "month") {
      return viewDate.getFullYear() === now.getFullYear() && viewDate.getMonth() === now.getMonth();
    }
    if (viewMode === "year") {
      return viewDate.getFullYear() >= now.getFullYear();
    }
    // Multi-month spans
    return (
      viewDate.getFullYear() === now.getFullYear() &&
      viewDate.getMonth() >= now.getMonth()
    );
  }, [viewDate, viewMode]);

  const handleNext = () => {
    if (isAtLatest) return;
    setViewDate((prev) => {
      const next = new Date(prev);
      if (viewMode === "month") {
        next.setMonth(next.getMonth() + 1);
      } else if (viewMode === "3months") {
        next.setMonth(next.getMonth() + 3);
      } else if (viewMode === "6months") {
        next.setMonth(next.getMonth() + 6);
      } else {
        next.setFullYear(next.getFullYear() + 1);
      }
      return next;
    });
  };

  const handleToday = () => {
    setViewDate(new Date());
  };

  const handleSelectMonth = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const [yStr, mStr] = e.target.value.split("-");
    const y = parseInt(yStr, 10);
    const m = parseInt(mStr, 10);
    if (!isNaN(y) && !isNaN(m)) {
      setViewDate(new Date(y, m, 1));
    }
  };

  // ── 1. MONTH VIEW GRID (Full Calendar layout) ──
  const monthCalendarData = useMemo(() => {
    if (viewMode !== "month") return null;

    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);
    const startWeekday = firstDayOfMonth.getDay(); // 0 is Sunday
    const daysInMonth = lastDayOfMonth.getDate();

    const days: DayData[] = [];

    // Preceding padding days from previous month
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = startWeekday - 1; i >= 0; i--) {
      const d = new Date(year, month - 1, prevMonthLastDay - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const entry = sessionsByDate.get(key);
      days.push({
        date: d,
        dateStr: key,
        dayNumber: d.getDate(),
        isCurrentMonth: false,
        isToday: key === todayKey,
        isFuture: d > today,
        minutes: entry?.minutes || 0,
        partialMinutes: entry?.partialMinutes || 0,
        sessionCount: entry?.items.length || 0,
        sessions: entry?.items || [],
      });
    }

    // Days of current month
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(year, month, day);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const entry = sessionsByDate.get(key);
      days.push({
        date: d,
        dateStr: key,
        dayNumber: day,
        isCurrentMonth: true,
        isToday: key === todayKey,
        isFuture: d > today,
        minutes: entry?.minutes || 0,
        partialMinutes: entry?.partialMinutes || 0,
        sessionCount: entry?.items.length || 0,
        sessions: entry?.items || [],
      });
    }

    // Trailing padding days to finish row (multiple of 7)
    const remainder = days.length % 7;
    if (remainder > 0) {
      const trailingCount = 7 - remainder;
      for (let day = 1; day <= trailingCount; day++) {
        const d = new Date(year, month + 1, day);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        const entry = sessionsByDate.get(key);
        days.push({
          date: d,
          dateStr: key,
          dayNumber: day,
          isCurrentMonth: false,
          isToday: key === todayKey,
          isFuture: d > today,
          minutes: entry?.minutes || 0,
          partialMinutes: entry?.partialMinutes || 0,
          sessionCount: entry?.items.length || 0,
          sessions: entry?.items || [],
        });
      }
    }

    // Calculate metrics for current month
    const currentMonthDays = days.filter((d) => d.isCurrentMonth);
    const eligibleDays = currentMonthDays.filter((d) => !d.isFuture);
    const activeDays = eligibleDays.filter((d) => d.minutes > 0);
    const totalMinutes = currentMonthDays.reduce((acc, d) => acc + d.minutes, 0);
    const totalSessions = currentMonthDays.reduce((acc, d) => acc + d.sessionCount, 0);
    const peakDay = currentMonthDays.reduce(
      (max, d) => (d.minutes > max.minutes ? d : max),
      currentMonthDays[0] || { minutes: 0 }
    );

    return {
      days,
      totalMinutes,
      activeDaysCount: activeDays.length,
      eligibleDaysCount: eligibleDays.length,
      totalSessions,
      peakDay,
    };
  }, [viewMode, viewDate, sessionsByDate, todayKey, today]);

  // ── 2. PANORAMIC MATRIX DATA (3 Months, 6 Months, 1 Year) ──
  const matrixData = useMemo(() => {
    if (viewMode === "month") return null;

    let weekCount = 14;
    if (viewMode === "6months") weekCount = 26;
    if (viewMode === "year") weekCount = 52;

    const totalDayCount = weekCount * 7;

    // Anchor end date
    const endDate = new Date(viewDate);
    // If viewing current month, snap to end of current week or today
    const now = new Date();
    if (
      endDate.getFullYear() === now.getFullYear() &&
      endDate.getMonth() === now.getMonth()
    ) {
      endDate.setFullYear(now.getFullYear(), now.getMonth(), now.getDate());
    } else {
      // Last day of viewed month
      endDate.setDate(new Date(endDate.getFullYear(), endDate.getMonth() + 1, 0).getDate());
    }
    endDate.setHours(23, 59, 59, 999);

    // End on the nearest Saturday to match GitHub 7-row layout
    const endDayOfWeek = endDate.getDay(); // 0 is Sunday, 6 is Saturday
    const adjustedEnd = new Date(endDate);
    adjustedEnd.setDate(endDate.getDate() + (6 - endDayOfWeek));

    const startDate = new Date(adjustedEnd);
    startDate.setDate(adjustedEnd.getDate() - (totalDayCount - 1));
    startDate.setHours(0, 0, 0, 0);

    const days: DayData[] = [];
    let totalMinutes = 0;
    let totalSessions = 0;
    let activeDaysCount = 0;
    let eligibleDaysCount = 0;

    for (let i = 0; i < totalDayCount; i++) {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const entry = sessionsByDate.get(key);
      const mins = entry?.minutes || 0;
      const count = entry?.items.length || 0;
      const isFuture = d > today;

      if (!isFuture) {
        eligibleDaysCount++;
        if (mins > 0) activeDaysCount++;
      }
      totalMinutes += mins;
      totalSessions += count;

      days.push({
        date: d,
        dateStr: key,
        dayNumber: d.getDate(),
        isCurrentMonth: true,
        isToday: key === todayKey,
        isFuture,
        minutes: mins,
        partialMinutes: entry?.partialMinutes || 0,
        sessionCount: count,
        sessions: entry?.items || [],
      });
    }

    // Chunk into columns of 7 days (Sun through Sat)
    const columns: DayData[][] = [];
    for (let c = 0; c < weekCount; c++) {
      columns.push(days.slice(c * 7, (c + 1) * 7));
    }

    // Month headers
    const months: { label: string; colIndex: number }[] = [];
    let lastMonth = -1;
    columns.forEach((col, colIdx) => {
      const firstDay = col[0];
      if (firstDay) {
        const m = firstDay.date.getMonth();
        if (m !== lastMonth) {
          lastMonth = m;
          const monthName = firstDay.date.toLocaleDateString("en-US", { month: "short" });
          months.push({ label: monthName, colIndex: colIdx });
        }
      }
    });

    const peakDay = days.reduce(
      (max, d) => (d.minutes > max.minutes ? d : max),
      days[0] || { minutes: 0 }
    );

    return {
      columns,
      monthLabels: months,
      totalMinutes,
      activeDaysCount,
      eligibleDaysCount,
      totalSessions,
      peakDay,
    };
  }, [viewMode, viewDate, sessionsByDate, todayKey, today]);

  // Color intensity calculation (Dark Sage -> Dusty Lavender spotlight; neutral Slate for partial-only days)
  const getCellColor = (minutes: number, isCurrentMonth = true, isFuture = false, partialMinutes = 0) => {
    if (isFuture) return "bg-[#161A14]/40 border-[#2F372B]/40 text-[#848F7F]/40";
    if (!isCurrentMonth) return "bg-[#161A14]/60 border-[#2F372B]/50 text-[#848F7F]/50";
    if (minutes === 0 && partialMinutes > 0) return "bg-[#5C728E]/20 border-[#5C728E]/40 text-[#B4BDB0] hover:border-[#5C728E]";
    if (minutes === 0) return "bg-[#282F24]/50 border-[#2F372B] text-[#848F7F] hover:border-[#3E4839]";
    if (minutes < 25) return "bg-[#2D3628] border-[#3E4839] text-[#B4BDB0] hover:border-[#8E7AA6]";
    if (minutes < 60) return "bg-[#8E7AA6]/45 border-[#8E7AA6]/60 text-[#ECEFE8] hover:bg-[#8E7AA6]/60";
    if (minutes < 120) return "bg-[#8E7AA6] border-[#A794C8] text-[#ECEFE8] hover:bg-[#A794C8] hover:text-[#161A14]";
    return "bg-[#A794C8] border-[#D6C7EB] text-[#161A14] font-semibold hover:bg-[#B8A6D9]";
  };

  // Active metrics to display
  const activeMetrics = useMemo(() => {
    if (viewMode === "month" && monthCalendarData) {
      const pct = monthCalendarData.eligibleDaysCount > 0
        ? Math.round((monthCalendarData.activeDaysCount / monthCalendarData.eligibleDaysCount) * 100)
        : 0;
      return {
        totalMinutes: monthCalendarData.totalMinutes,
        activeDays: monthCalendarData.activeDaysCount,
        eligibleDays: monthCalendarData.eligibleDaysCount,
        consistencyPct: pct,
        sessions: monthCalendarData.totalSessions,
        peakDay: monthCalendarData.peakDay,
      };
    }
    if (matrixData) {
      const pct = matrixData.eligibleDaysCount > 0
        ? Math.round((matrixData.activeDaysCount / matrixData.eligibleDaysCount) * 100)
        : 0;
      return {
        totalMinutes: matrixData.totalMinutes,
        activeDays: matrixData.activeDaysCount,
        eligibleDays: matrixData.eligibleDaysCount,
        consistencyPct: pct,
        sessions: matrixData.totalSessions,
        peakDay: matrixData.peakDay,
      };
    }
    return {
      totalMinutes: 0,
      activeDays: 0,
      eligibleDays: 0,
      consistencyPct: 0,
      sessions: 0,
      peakDay: null,
    };
  }, [viewMode, monthCalendarData, matrixData]);

  const activeInspectedDay = hoveredDay || selectedDay;

  // View Title Label
  const viewTitle = useMemo(() => {
    const monthName = viewDate.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    if (viewMode === "month") return monthName;
    if (viewMode === "3months") return `Past 3 Months · ending ${monthName}`;
    if (viewMode === "6months") return `Past 6 Months · ending ${monthName}`;
    return `Full Year Chronicle · ${viewDate.getFullYear()}`;
  }, [viewMode, viewDate]);

  const dayOfWeekLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return (
    <div className="rounded-2xl border border-[#2F372B] bg-[#1F241C] p-6 relative overflow-hidden">
      {/* Header with Title and Mode Toggles */}
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between pb-5 border-b border-[#2F372B] gap-4">
        <div>
          <div className="flex items-center gap-2">
            <IconCalendar size={18} className="text-[#A794C8]" />
            <h3 className="font-display font-semibold text-base text-[#ECEFE8] tracking-tight">
              Focus Heatmap
            </h3>
            <span className="text-[10px] font-mono font-medium uppercase tracking-wider text-[#D6C7EB] bg-[#A794C8]/12 border border-[#A794C8]/30 px-2 py-0.5 rounded-full">
              Multi-Month
            </span>
          </div>
          <p className="text-xs text-[#848F7F] mt-1 flex flex-wrap items-center gap-2">
            <span>Viewing:</span>
            <span className="text-[#98A869] font-mono font-medium">{viewTitle}</span>
            {sameHourShadow && (
              <>
                <span className="text-[#3E4839]">·</span>
                <span className="font-mono text-[11px] text-[#D6C7EB] bg-[#282F24] border border-[#2F372B] px-2 py-0.5 rounded-full">
                  {sameHourShadow.summary}
                </span>
              </>
            )}
          </p>
          <div className="mt-2">
            <BreakwaterHorizon sessions={sessions} />
          </div>
        </div>

        {/* View Mode Switcher Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Navigation Controls: Prev, Month Selector, Next, Today */}
          <div className="flex items-center gap-1 bg-[#161A14] border border-[#2F372B] p-1 rounded-xl">
            {/* Prev Button */}
            <button
              type="button"
              onClick={handlePrev}
              title="Previous period"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[#B4BDB0] hover:text-[#ECEFE8] hover:bg-[#282F24] active:scale-95 transition"
            >
              <IconChevronLeft size={16} />
            </button>

            {/* Jump Month Dropdown */}
            <select
              value={`${viewDate.getFullYear()}-${viewDate.getMonth()}`}
              onChange={handleSelectMonth}
              aria-label="Select focus month"
              className="bg-transparent text-xs font-mono font-medium text-[#ECEFE8] border-0 outline-none px-2 py-1 cursor-pointer hover:text-[#D6C7EB]"
            >
              {availableMonths.map((m) => (
                <option key={m.key} value={m.key} className="bg-[#1F241C] text-[#ECEFE8]">
                  {m.label}
                </option>
              ))}
            </select>

            {/* Next Button */}
            <button
              type="button"
              onClick={handleNext}
              disabled={isAtLatest}
              title={isAtLatest ? "Already at latest month" : "Next period"}
              className={`w-7 h-7 rounded-lg flex items-center justify-center text-[#B4BDB0] transition ${
                isAtLatest ? "opacity-30 cursor-not-allowed" : "hover:text-[#ECEFE8] hover:bg-[#282F24] active:scale-95"
              }`}
            >
              <IconChevronRight size={16} />
            </button>

            {/* Today Button */}
            <button
              type="button"
              onClick={handleToday}
              title="Jump to current month"
              className="text-[10px] font-mono font-medium text-[#98A869] bg-[#98A869]/10 hover:bg-[#98A869]/20 border border-[#98A869]/25 px-2 py-1 rounded-lg ml-0.5 transition"
            >
              Today
            </button>
          </div>

          {/* Span Switcher: Month, 3M, 6M, 1 Year */}
          <div className="flex items-center bg-[#161A14] border border-[#2F372B] p-1 rounded-xl text-xs font-mono">
            {(
              [
                { mode: "month", label: "Month" },
                { mode: "3months", label: "3M" },
                { mode: "6months", label: "6M" },
                { mode: "year", label: "1 Year" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.mode}
                type="button"
                onClick={() => setViewMode(tab.mode)}
                className={`px-2.5 py-1 rounded-lg font-medium transition ${
                  viewMode === tab.mode
                    ? "bg-[#A794C8] text-[#161A14] font-semibold"
                    : "text-[#848F7F] hover:text-[#ECEFE8] hover:bg-[#282F24]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Summary Metrics Bar */}
      <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-3 my-4">
        <div className="rounded-xl border border-[#2F372B] bg-[#282F24] p-3">
          <span className="text-[10px] font-mono uppercase text-[#848F7F] block">Focus Time</span>
          <span className="text-base font-semibold font-mono tabular-nums text-[#D6C7EB] mt-0.5 block">
            {fmtDuration(activeMetrics.totalMinutes)}
          </span>
        </div>
        <div className="rounded-xl border border-[#2F372B] bg-[#282F24] p-3">
          <span className="text-[10px] font-mono uppercase text-[#848F7F] block">Active Days</span>
          <span className="text-base font-semibold font-mono tabular-nums text-[#98A869] mt-0.5 block">
            {activeMetrics.activeDays} <span className="text-xs text-[#848F7F] font-normal">/ {activeMetrics.eligibleDays}d</span>
          </span>
        </div>
        <div className="rounded-xl border border-[#2F372B] bg-[#282F24] p-3">
          <span className="text-[10px] font-mono uppercase text-[#848F7F] block">Consistency</span>
          <span className="text-base font-semibold font-mono tabular-nums text-[#98A869] mt-0.5 block">
            {activeMetrics.consistencyPct}%
          </span>
        </div>
        <div className="rounded-xl border border-[#2F372B] bg-[#282F24] p-3">
          <span className="text-[10px] font-mono uppercase text-[#848F7F] block">Total Sessions</span>
          <span className="text-base font-semibold font-mono tabular-nums text-[#C8AE7D] mt-0.5 block">
            {activeMetrics.sessions} <span className="text-xs text-[#848F7F] font-normal">blocks</span>
          </span>
        </div>
      </div>

      {/* ── VIEW 1: MONTH CALENDAR GRID ── */}
      {viewMode === "month" && monthCalendarData && (
        <div className="mt-2">
          {/* Weekday column headers */}
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2 mb-1.5 text-center text-[10px] font-mono uppercase text-[#848F7F] font-medium select-none">
            {dayOfWeekLabels.map((lbl) => (
              <div key={lbl} className="py-1">
                {lbl}
              </div>
            ))}
          </div>

          {/* Day Cells Grid */}
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {monthCalendarData.days.map((day) => {
              const isSelected = selectedDay?.dateStr === day.dateStr;
              const isHovered = hoveredDay?.dateStr === day.dateStr;
              const isHighContrastCell = day.isCurrentMonth && !day.isFuture && day.minutes >= 120;

              return (
                <button
                  key={day.dateStr}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  onMouseEnter={() => setHoveredDay(day)}
                  onMouseLeave={() => setHoveredDay(null)}
                  className={`relative min-h-[52px] sm:min-h-[64px] rounded-xl border p-1.5 sm:p-2 text-left flex flex-col justify-between transition-all select-none group ${getCellColor(
                    day.minutes,
                    day.isCurrentMonth,
                    day.isFuture,
                    day.partialMinutes
                  )} ${
                    isSelected
                      ? "ring-2 ring-[#A794C8] z-10"
                      : isHovered
                      ? "ring-1 ring-[#8E7AA6] z-10"
                      : ""
                  } ${day.isToday ? "border-[#A794C8]" : ""}`}
                >
                  {/* Top: Day number + Today Tag */}
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`text-xs font-mono tabular-nums font-semibold ${
                        isHighContrastCell
                          ? "text-[#161A14]"
                          : day.isCurrentMonth
                          ? day.isToday
                            ? "text-[#D6C7EB]"
                            : "text-[#ECEFE8]"
                          : "text-[#848F7F]/50"
                      }`}
                    >
                      {day.dayNumber}
                    </span>
                    {day.isToday && (
                      <span className={`w-1.5 h-1.5 rounded-full ${isHighContrastCell ? "bg-[#161A14]" : "bg-[#A794C8]"}`} />
                    )}
                  </div>

                  {/* Bottom: Focus minutes indicator or session count */}
                  <div className="mt-1 flex items-end justify-between">
                    {day.minutes > 0 ? (
                      <div className="flex flex-col">
                        <span className={`text-[10px] font-mono tabular-nums font-semibold leading-none ${isHighContrastCell ? "text-[#161A14]" : "text-[#ECEFE8]"}`}>
                          {fmtDuration(day.minutes)}
                        </span>
                        <span className={`text-[8px] font-mono leading-none mt-0.5 ${isHighContrastCell ? "text-[#161A14]/75" : "text-[#B4BDB0]"}`}>
                          {day.sessionCount} {day.sessionCount === 1 ? "block" : "blocks"}
                        </span>
                      </div>
                    ) : day.partialMinutes > 0 ? (
                      <div className="flex flex-col">
                        <span className="text-[10px] font-mono tabular-nums font-medium leading-none text-[#B4BDB0]">
                          {fmtDuration(day.partialMinutes)}
                        </span>
                        <span className="text-[8px] font-mono leading-none mt-0.5 text-[#5C728E]">
                          partial
                        </span>
                      </div>
                    ) : (
                      <span className="text-[8px] font-mono text-[#848F7F]/60">
                        {day.isFuture ? "—" : "0m"}
                      </span>
                    )}

                    {day.minutes >= 120 && (
                      <span title="120+ min deep flow day" className="inline-flex">
                        <IconFlame
                          size={11}
                          className={isHighContrastCell ? "text-[#161A14]" : "text-[#C8AE7D]"}
                        />
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── VIEW 2: PANORAMIC MATRIX (3M, 6M, 1 Year) ── */}
      {viewMode !== "month" && matrixData && (
        <div className="mt-4 overflow-x-auto no-scrollbar pb-2">
          <div className="min-w-[660px]">
            {/* Month Labels Across Top */}
            <div className="flex text-[10px] text-[#848F7F] font-mono mb-2 pl-8 relative h-4">
              {matrixData.monthLabels.map((m, idx) => (
                <span
                  key={`${m.label}-${idx}`}
                  className="absolute"
                  style={{ left: `${m.colIndex * 15 + 32}px` }}
                >
                  {m.label}
                </span>
              ))}
            </div>

            {/* Grid: 7 rows x week columns */}
            <div className="flex gap-1.5">
              {/* Day of Week Labels */}
              <div className="flex flex-col justify-between text-[9px] text-[#848F7F] font-mono pr-1 select-none py-0.5">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((lbl, idx) => (
                  <span key={idx} className="h-3 flex items-center">
                    {idx % 2 === 1 ? lbl : ""}
                  </span>
                ))}
              </div>

              {/* Weeks Columns */}
              <div className="flex gap-1">
                {matrixData.columns.map((col, cIdx) => (
                  <div key={cIdx} className="flex flex-col gap-1">
                    {col.map((day) => {
                      const isHovered = activeInspectedDay?.dateStr === day.dateStr;
                      return (
                        <button
                          key={day.dateStr}
                          type="button"
                          onClick={() => setSelectedDay(day)}
                          onMouseEnter={() => setHoveredDay(day)}
                          onMouseLeave={() => setHoveredDay(null)}
                          className={`w-3.5 h-3.5 rounded-sm border transition-all ${getCellColor(
                            day.minutes,
                            true,
                            day.isFuture,
                            day.partialMinutes
                          )} ${
                            isHovered
                              ? "scale-125 z-10 ring-2 ring-[#A794C8]"
                              : "hover:scale-110"
                          }`}
                          title={`${day.dateStr}: ${day.minutes}m completed${day.partialMinutes > 0 ? `, ${day.partialMinutes}m partial` : ""} (${day.sessionCount} sessions)`}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── INSPECTED DAY DETAIL DRAWER ── */}
      <div className="mt-5 pt-4 border-t border-[#2F372B] transition-all">
        {activeInspectedDay ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#282F24] border border-[#2F372B] rounded-xl p-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm text-[#D6C7EB] font-mono">
                  {activeInspectedDay.date.toLocaleDateString("en-US", {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}
                </span>
                {activeInspectedDay.isToday && (
                  <span className="text-[9px] font-mono font-medium text-[#98A869] bg-[#98A869]/10 px-2 py-0.5 rounded-full border border-[#98A869]/25">
                    Today
                  </span>
                )}
              </div>
              <p className="text-xs text-[#B4BDB0] font-mono tabular-nums flex flex-wrap items-center gap-2">
                <span className="text-[#98A869] font-semibold">
                  {fmtDuration(activeInspectedDay.minutes)} Completed
                </span>
                {activeInspectedDay.partialMinutes > 0 && (
                  <>
                    <span>·</span>
                    <span className="text-[#5C728E] font-medium">
                      {fmtDuration(activeInspectedDay.partialMinutes)} Partial
                    </span>
                  </>
                )}
                <span>·</span>
                <span>
                  {activeInspectedDay.sessionCount} session
                  {activeInspectedDay.sessionCount !== 1 ? "s" : ""}
                </span>
              </p>
            </div>

            {/* Individual Task / Sessions Pills */}
            <div className="flex flex-wrap items-center gap-1.5 max-w-md">
              {activeInspectedDay.sessions.length > 0 ? (
                activeInspectedDay.sessions.slice(0, 3).map((s, idx) => (
                  <span
                    key={idx}
                    className="text-[10px] font-mono bg-[#1F241C] border border-[#2F372B] text-[#ECEFE8] px-2 py-0.5 rounded-md truncate max-w-[150px]"
                    title={`${s.taskTitle} (${s.actualMinutes}m)`}
                  >
                    {s.taskTitle}: <span className="text-[#D6C7EB] font-semibold">{s.actualMinutes}m</span>
                  </span>
                ))
              ) : (
                <span className="text-[11px] text-[#848F7F]">
                  {activeInspectedDay.isFuture
                    ? "Future day · No sessions scheduled yet"
                    : "No focus blocks recorded on this date"}
                </span>
              )}
              {activeInspectedDay.sessions.length > 3 && (
                <span className="text-[10px] text-[#848F7F] font-mono">
                  +{activeInspectedDay.sessions.length - 3} more
                </span>
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-center justify-between text-xs text-[#848F7F] gap-3">
            <p className="text-[11px]">Click or hover over any day for detailed session breakdown</p>
            {/* Color Legend */}
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono select-none">
              <span className="inline-flex items-center gap-1 mr-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#5C728E]/20 border border-[#5C728E]/40" />
                <span className="text-[#5C728E]">Partial</span>
              </span>
              <span>Less</span>
              <span className="w-2.5 h-2.5 rounded-sm bg-[#282F24]/50 border border-[#2F372B]" />
              <span className="w-2.5 h-2.5 rounded-sm bg-[#2D3628] border border-[#3E4839]" />
              <span className="w-2.5 h-2.5 rounded-sm bg-[#8E7AA6]/45 border border-[#8E7AA6]/60" />
              <span className="w-2.5 h-2.5 rounded-sm bg-[#8E7AA6] border border-[#A794C8]" />
              <span className="w-2.5 h-2.5 rounded-sm bg-[#A794C8] border border-[#D6C7EB]" />
              <span>More</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
