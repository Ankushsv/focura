"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import { PHASES, phaseFor, type Phase } from "@/lib/timer/phases";
import {
  type GhostOpponentMode,
  type GhostComparisonResult,
  getStoredGhostMode,
  setStoredGhostMode,
  buildGhostTargetCurve,
  getGhostProgressAt,
  computeFlowCombo,
  computeFlowScore,
  saveGhostRun,
} from "@/lib/timer/ghostRace";
import { sound } from "@/lib/timer/sound";
import { audioEngine, BUILT_IN_PRESETS } from "@/lib/music/audioEngine";
import { logSession, MIN_LOGGED_SESSION_MINUTES } from "@/lib/sessions";
import { useTasks } from "@/hooks/useTasks";
import { useXp } from "@/components/providers/XpProvider";
import { usePet } from "@/components/providers/PetProvider";
import { bus } from "@/lib/events";
import { fireConfetti } from "@/lib/confetti";
import { logUserEvent } from "@/lib/userEvents";
import {
  getStoredRestTokens,
  setStoredRestTokens,
  getStoredLoanDebt,
  setStoredLoanDebt,
  useDailyLifeLine,
} from "@/lib/rewards/restTokens";

// ─── Types ────────────────────────────────────────────────────────────────────
export type TimerStage = "setup" | "entrance" | "session" | "complete";
export type TimerMode = "normal" | "challenge";
export type CycleMode =
  | "single"
  | "pomo-25-5"
  | "pomo-60-10"
  | "pomo-120-20"
  | "pomo-180-30";

export interface TimerContextValue {
  stage: TimerStage;
  timerMode: TimerMode;
  setTimerMode: (m: TimerMode) => void;
  isHardcoreChallenge: boolean;
  setIsHardcoreChallenge: (v: boolean) => void;
  challengePauseRemaining: number;
  borrowChallengeLoan: (minutes?: number) => boolean;
  deployDailyLifeLine: () => boolean;
  collapseChallengeSession: () => void;
  taskId: string | null;
  taskTitle: string;
  minutes: number;
  elapsed: number;
  running: boolean;
  minimized: boolean;
  muted: boolean;
  soundVolume: number;
  setSoundVolume: (v: number) => void;
  cycleMode: CycleMode;
  selectedSoundscapeId: string;
  isBreakMode: boolean;
  breakElapsed: number;
  breakDuration: number;
  breakCycleCount: number;
  guard: boolean;
  petMsg: string;
  showStopConfirm: boolean;
  wasRunningBeforeConfirm: boolean;
  actualMinutesFocused: number;
  taskCompletedChoice: boolean | null;
  rating: number | null;
  claimed: boolean;
  duration: number;
  remaining: number;
  progress: number;
  phase: Phase;

  activeBlockId: string | null;
  setActiveBlockId: (id: string | null) => void;
  sessionStartTime: number | null;
  pauses: { startOffsetSeconds: number; durationSeconds: number }[];
  currentPauseStartTime: number | null;
  isLoaded: boolean;

  setTaskId: (id: string | null) => void;
  setMinutes: (m: number) => void;
  setCycleMode: (mode: CycleMode) => void;
  setSelectedSoundscapeId: (id: string) => void;
  setMinimized: (v: boolean) => void;
  setMuted: (v: boolean) => void;
  setGuard: (v: boolean) => void;
  setRunning: (v: boolean) => void;
  setStage: (s: TimerStage) => void;
  setShowStopConfirm: (v: boolean) => void;
  setWasRunningBeforeConfirm: (v: boolean) => void;
  setTaskCompletedChoice: (v: boolean | null) => void;
  setRating: (v: number | null) => void;
  setClaimed: (v: boolean) => void;
  isRescueMode: boolean;
  rescueMicroGoal: string;
  setIsRescueMode: (v: boolean) => void;
  setRescueMicroGoal: (goal: string) => void;
  extendSession: (additionalMinutes: number) => void;
  extendBreak: (additionalSeconds: number) => void;
  glideBackToFocus: () => void;
  begin: () => void;
  reset: () => void;
  abortSession: () => void;
  skipBreak: () => void;
  toggleMute: () => void;
  transitionToComplete: (finalElapsed: number) => void;
  startSelectedSoundscape: () => void;
  broadcastProgress: () => void;
  // 👻 Ghost Race Telemetry
  ghostMode: GhostOpponentMode;
  setGhostMode: (m: GhostOpponentMode) => void;
  ghostProgressPct: number;
  ghostDeltaSec: number;
  ghostLabel: string;
  flowCombo: number;
  unbrokenStreakSec: number;
  lastGhostResult: GhostComparisonResult | null;
}

// ─── Context ──────────────────────────────────────────────────────────────────
const TimerContext = createContext<TimerContextValue | null>(null);

export function useTimer(): TimerContextValue {
  const ctx = useContext(TimerContext);
  if (!ctx) throw new Error("useTimer must be used inside TimerProvider");
  return ctx;
}

// ─── Provider ─────────────────────────────────────────────────────────────────
export function TimerProvider({ children }: { children: ReactNode }) {
  const { tasks, updateTimeCalibration } = useTasks();
  const { awardXp } = useXp();
  const { activePet, incrementFocusMinutes, addXpForActivePet } = usePet();

  const [stage, setStage] = useState<TimerStage>("setup");
  const [taskId, setTaskId] = useState<string | null>(null);

  // ─── Active Timeline Block & Pause Tracking States ─────────────────────────
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
  const [sessionStartTime, setSessionStartTime] = useState<number | null>(null);
  const [pauses, setPauses] = useState<{ startOffsetSeconds: number; durationSeconds: number }[]>([]);
  const [currentPauseStartTime, setCurrentPauseStartTime] = useState<number | null>(null);

  const activeTasks = tasks ? tasks.filter((t) => !t.done) : [];
  const task = tasks ? (tasks.find((t) => t.id === taskId) ?? activeTasks[0]) : undefined;
  const taskTitle = task?.title ?? "Free focus";
  const [minutes, setMinutes] = useState(25);
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [muted, setMuted] = useState(false);

  // Synchronous, closure-free refs for 100% drift-free wall-clock synchronization
  const sessionStartTimeRef = useRef<number | null>(null);
  const pausesRef = useRef<{ startOffsetSeconds: number; durationSeconds: number }[]>([]);
  const currentPauseStartTimeRef = useRef<number | null>(null);
  const elapsedRef = useRef<number>(0);
  const runningRef = useRef<boolean>(false);
  const focusRunAnchorRef = useRef<{ startTimestamp: number; baseElapsed: number } | null>(null);
  const sessionLoggedRef = useRef<boolean>(false);
  const breakStartTimeRef = useRef<number | null>(null);
  const breakElapsedRef = useRef<number>(0);

  // 👻 Ghost Race State & Telemetry Refs (no idle-time penalty — reading quietly stays 100% clean)
  const [ghostMode, setGhostModeState] = useState<GhostOpponentMode>(() => getStoredGhostMode());
  const setGhostMode = useCallback((m: GhostOpponentMode) => {
    setGhostModeState(m);
    setStoredGhostMode(m);
  }, []);
  const [unbrokenStreakSec, setUnbrokenStreakSec] = useState<number>(0);
  const [lastGhostResult, setLastGhostResult] = useState<GhostComparisonResult | null>(null);
  const unbrokenAnchorRef = useRef<{ startTimestamp: number; baseSec: number } | null>(null);
  const maxUnbrokenSecRef = useRef<number>(0);
  const minuteCurveRef = useRef<number[]>([]);
  const lastSampledMinuteRef = useRef<number>(-1);
  const pauseCountAtMinuteStartRef = useRef<number>(0);
  const overtakenNotifiedRef = useRef<boolean>(false);

  const handleSetRunning = useCallback((next: boolean | ((prev: boolean) => boolean)) => {
    setRunning((prev) => {
      const willRun = typeof next === "function" ? next(prev) : next;
      runningRef.current = willRun;
      const now = Date.now();
      if (!willRun) {
        // Pausing: record current pause timestamp synchronously and reset anchor
        focusRunAnchorRef.current = null;
        unbrokenAnchorRef.current = null;
        setUnbrokenStreakSec(0);
        if (!currentPauseStartTimeRef.current) {
          currentPauseStartTimeRef.current = now;
          setCurrentPauseStartTime(now);
        }
      } else {
        // Resuming: anchor focus clock from current elapsed so pause never leaks into remaining time
        focusRunAnchorRef.current = {
          startTimestamp: now,
          baseElapsed: elapsedRef.current,
        };
        if (!unbrokenAnchorRef.current) {
          unbrokenAnchorRef.current = { startTimestamp: now, baseSec: 0 };
        }
        // Record completed pause duration
        if (currentPauseStartTimeRef.current) {
          const pauseDuration = Math.max(0, Math.round((now - currentPauseStartTimeRef.current) / 1000));
          const start = sessionStartTimeRef.current || (now - elapsedRef.current * 1000);
          const startOffset = Math.max(0, Math.round((currentPauseStartTimeRef.current - start) / 1000));
          const updatedPauses = [...pausesRef.current, { startOffsetSeconds: startOffset, durationSeconds: pauseDuration }];
          pausesRef.current = updatedPauses;
          setPauses(updatedPauses);
          currentPauseStartTimeRef.current = null;
          setCurrentPauseStartTime(null);
        } else if (!sessionStartTimeRef.current) {
          const initStart = now - elapsedRef.current * 1000;
          sessionStartTimeRef.current = initStart;
          setSessionStartTime(initStart);
        }
      }
      return willRun;
    });
  }, []);
  const [soundVolume, setSoundVolumeState] = useState(() => {
    if (typeof window !== "undefined") {
      const cached = localStorage.getItem("focura.timer.soundVolume");
      if (cached !== null) {
        const parsed = parseFloat(cached);
        if (!isNaN(parsed)) return Math.max(0, Math.min(1, parsed));
      }
    }
    return 0.7;
  });

  const setSoundVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setSoundVolumeState(clamped);
    if (typeof window !== "undefined") {
      localStorage.setItem("focura.timer.soundVolume", String(clamped));
    }
    if (!muted) {
      audioEngine.setMasterVolume(clamped);
      sound.setAmbientVolume(clamped);
    }
  }, [muted]);
  const [cycleMode, setCycleMode] = useState<CycleMode>("single");
  const [selectedSoundscapeId, setSelectedSoundscapeId] = useState("hums");

  const [isBreakMode, setIsBreakMode] = useState(false);
  const [breakElapsed, setBreakElapsed] = useState(0);
  const [breakDuration, setBreakDuration] = useState(300);
  const [breakCycleCount, setBreakCycleCount] = useState(0);

  const [guard, setGuard] = useState(false);
  const [petMsg, setPetMsg] = useState(PHASES[0].petMsg);
  const [showStopConfirm, setShowStopConfirm] = useState(false);
  const [wasRunningBeforeConfirm, setWasRunningBeforeConfirm] = useState(false);
  const [actualMinutesFocused, setActualMinutesFocused] = useState(0);
  const [taskCompletedChoice, setTaskCompletedChoice] = useState<boolean | null>(null);
  const [rating, setRating] = useState<number | null>(null);
  const [claimed, setClaimed] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  // ⚡ ADHD 3-Minute Rescue Sprint State
  const [isRescueMode, setIsRescueMode] = useState(false);
  const [rescueMicroGoal, setRescueMicroGoal] = useState("");

  // ⚔️ Challenge Mode & Hardcore States
  const [timerMode, setTimerModeState] = useState<TimerMode>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("focura.timer.mode");
      if (saved === "challenge" || saved === "normal") return saved;
    }
    return "normal";
  });

  const setTimerMode = useCallback((m: TimerMode) => {
    setTimerModeState(m);
    if (typeof window !== "undefined") {
      localStorage.setItem("focura.timer.mode", m);
    }
  }, []);

  const [isHardcoreChallenge, setIsHardcoreChallengeState] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("focura.timer.hardcore") === "1";
    }
    return false;
  });

  const setIsHardcoreChallenge = useCallback((v: boolean) => {
    setIsHardcoreChallengeState(v);
    if (typeof window !== "undefined") {
      localStorage.setItem("focura.timer.hardcore", v ? "1" : "0");
    }
  }, []);

  const [extraPauseBuffer, setExtraPauseBuffer] = useState<number>(0);
  const [challengePauseRemaining, setChallengePauseRemaining] = useState<number>(120);
  const warnedAt30Ref = useRef<boolean>(false);

  const borrowChallengeLoan = useCallback((minutes: number = 5): boolean => {
    const maxCeiling = isHardcoreChallenge ? 5 : 10;
    const currentDebt = getStoredLoanDebt();
    if (currentDebt + minutes > maxCeiling) return false;
    const newDebt = currentDebt + minutes;
    setStoredLoanDebt(newDebt);
    setExtraPauseBuffer((prev) => prev + minutes * 60);
    bus.emit("pet:react", { message: `⚡ Emergency Time Loan of +${minutes}m granted! Debt: ${newDebt}m/${maxCeiling}m` });
    return true;
  }, [isHardcoreChallenge]);

  const deployDailyLifeLine = useCallback((): boolean => {
    const success = useDailyLifeLine();
    if (success) {
      setExtraPauseBuffer((prev) => prev + 120);
      warnedAt30Ref.current = false;
      bus.emit("pet:react", {
        message: "❤️ Daily Life-Line deployed! +2m safe pause granted. Zero life-lines remaining today.",
      });
      return true;
    }
    return false;
  }, []);

  const collapseChallengeSession = useCallback(async () => {
    sound.collapseSting();
    const survivedMins = Math.max(0, Math.floor(elapsedRef.current / 60));
    const meetsMinDuration = survivedMins >= MIN_LOGGED_SESSION_MINUTES;
    bus.emit("pet:react", {
      message: meetsMinDuration
        ? `Challenge bonus forfeited. Banked ${survivedMins}m as partial focus.`
        : `Challenge block ended under ${MIN_LOGGED_SESSION_MINUTES}m — discarded (not saved).`,
    });

    if (!sessionLoggedRef.current) {
      sessionLoggedRef.current = true;
      if (meetsMinDuration) {
        const startedAt = sessionStartTimeRef.current || Date.now() - elapsedRef.current * 1000;
        void logSession({
          taskId,
          taskTitle,
          plannedMinutes: minutes,
          // Honest partial banking: preserve survived minutes as isolated partialMinutes
          actualMinutes: survivedMins,
          startedAt,
          endedAt: Date.now(),
          status: "cancelled",
          lostMinutes: survivedMins,
        });
        bus.emit("timer:session-complete", { minutes: survivedMins });
      }
    }

    if (activeBlockId) {
      if (typeof window !== "undefined") {
        try {
          const now = new Date();
          const localDateStr = now.toLocaleDateString("sv-SE");
          const storageKey = `focura.timeline.blocks.${localDateStr}`;
          const raw = localStorage.getItem(storageKey);
          if (raw) {
            const list = JSON.parse(raw);
            const idx = list.findIndex((b: any) => b.id === activeBlockId);
            if (idx !== -1) {
              list[idx].status = "cancelled";
              list[idx].actual_duration_minutes = 0;
              localStorage.setItem(storageKey, JSON.stringify(list));
              bus.emit("timeline:refresh", {});
            }
          }
        } catch {}
      }
    }

    runningRef.current = false;
    focusRunAnchorRef.current = null;
    handleSetRunning(false);
    setElapsed(0);
    elapsedRef.current = 0;
    setActiveBlockId(null);
    setSessionStartTime(null);
    sessionStartTimeRef.current = null;
    setPauses([]);
    pausesRef.current = [];
    setCurrentPauseStartTime(null);
    currentPauseStartTimeRef.current = null;
    setExtraPauseBuffer(0);
    setChallengePauseRemaining(120);
    warnedAt30Ref.current = false;
    if (typeof window !== "undefined") {
      localStorage.removeItem("focura.timer.activeBlockId");
      localStorage.removeItem("focura.timer.sessionStartTime");
      localStorage.removeItem("focura.timer.pauses");
      localStorage.removeItem("focura.timer.currentPauseStartTime");
      localStorage.setItem("focura.timer.elapsed", "0");
      localStorage.setItem("focura.timer.running", "false");
    }
    setStage("setup");
  }, [activeBlockId, handleSetRunning, minutes, taskId, taskTitle]);

  // Challenge Mode Pause Monitor
  useEffect(() => {
    if (stage !== "session" || running || isBreakMode || timerMode !== "challenge") {
      warnedAt30Ref.current = false;
      return;
    }

    const interval = setInterval(() => {
      const now = Date.now();
      const pauseStart = currentPauseStartTimeRef.current || now;
      const pausedSeconds = Math.max(0, Math.floor((now - pauseStart) / 1000));
      const totalAllowed = 120 + extraPauseBuffer;
      const remainingSecs = Math.max(0, totalAllowed - pausedSeconds);

      setChallengePauseRemaining(remainingSecs);

      // Warning alert at <= 30 seconds
      if (remainingSecs <= 30 && remainingSecs > 0 && !warnedAt30Ref.current) {
        warnedAt30Ref.current = true;
        sound.urgentWarning();
        bus.emit("pet:react", {
          message: "⚠️ 30 seconds left before session collapses! Resume focus or take a loan!",
        });
      }

      // If pause countdown reaches 0
      if (remainingSecs <= 0) {
        const currentTokens = getStoredRestTokens();
        if (currentTokens >= 1) {
          setStoredRestTokens(currentTokens - 1);
          setExtraPauseBuffer((prev) => prev + 60);
          warnedAt30Ref.current = false;
          bus.emit("pet:react", {
            message: `🛡️ 1m used from Earned Bank to absorb pause (${currentTokens - 1}m left)!`,
          });
        } else {
          clearInterval(interval);
          void collapseChallengeSession();
        }
      }
    }, 500);

    return () => clearInterval(interval);
  }, [stage, running, isBreakMode, timerMode, extraPauseBuffer, collapseChallengeSession]);

  const handleSetCycleMode = useCallback((mode: CycleMode) => {
    setCycleMode(mode);
    if (mode === "pomo-25-5") {
      setMinutes(25);
      setBreakDuration(300);
      setIsRescueMode(false);
    } else if (mode === "pomo-60-10") {
      setMinutes(60);
      setBreakDuration(600);
      setIsRescueMode(false);
    } else if (mode === "pomo-120-20") {
      setMinutes(120);
      setBreakDuration(1200);
      setIsRescueMode(false);
    } else if (mode === "pomo-180-30") {
      setMinutes(180);
      setBreakDuration(1800);
      setIsRescueMode(false);
    }
  }, []);

  const handleSetMinutes = useCallback((m: number) => {
    setMinutes(m);
    setIsRescueMode(m === 3);
    setCycleMode("single");
  }, []);

  const extendSession = useCallback((additionalMinutes: number) => {
    setMinutes((prev) => {
      const next = prev + additionalMinutes;
      if (activeBlockId) {
        if (typeof window !== "undefined") {
          try {
            const now = new Date();
            const localDateStr = now.toLocaleDateString("sv-SE");
            const storageKey = `focura.timeline.blocks.${localDateStr}`;
            const raw = localStorage.getItem(storageKey);
            if (raw) {
              const list = JSON.parse(raw);
              const idx = list.findIndex((b: any) => b.id === activeBlockId || b.status === "active");
              if (idx !== -1) {
                list[idx].planned_duration_minutes = next;
                localStorage.setItem(storageKey, JSON.stringify(list));
                bus.emit("timeline:refresh", {});
              }
            }
          } catch {}
        }
        void (async () => {
          try {
            const { createClient } = await import("@/lib/supabase/client");
            const supabase = createClient();
            await supabase
              .from("timeline_blocks")
              .update({ planned_duration_minutes: next })
              .eq("id", activeBlockId);
          } catch (e) {
            console.warn("Failed to sync extended minutes to active timeline block:", e);
          }
        })();
      }
      return next;
    });
    setIsRescueMode(true);
    handleSetRunning(true);
    setStage("session");
    bus.emit("timer:resume", {});
    startSelectedSoundscape();
    bus.emit("pet:react", { message: `Momentum unlocked! Extended by ${additionalMinutes}m 🚀` });
  }, [activeBlockId]);

  // Load and save timer & active block state to/from localStorage
  useEffect(() => {
    if (typeof window === "undefined") return;
    const cachedStage = localStorage.getItem("focura.timer.stage");
    const cachedTaskId = localStorage.getItem("focura.timer.taskId");
    const cachedMinutes = localStorage.getItem("focura.timer.minutes");
    const cachedElapsed = localStorage.getItem("focura.timer.elapsed");
    const cachedRunning = localStorage.getItem("focura.timer.running");

    const cachedBlockId = localStorage.getItem("focura.timer.activeBlockId");
    const cachedStartTime = localStorage.getItem("focura.timer.sessionStartTime");
    const cachedPauses = localStorage.getItem("focura.timer.pauses");
    const cachedPauseStartTime = localStorage.getItem("focura.timer.currentPauseStartTime");

    const cachedIsBreakMode = localStorage.getItem("focura.timer.isBreakMode");
    const cachedBreakElapsed = localStorage.getItem("focura.timer.breakElapsed");
    const cachedBreakDuration = localStorage.getItem("focura.timer.breakDuration");
    const cachedBreakCycleCount = localStorage.getItem("focura.timer.breakCycleCount");
    const cachedCycleMode = localStorage.getItem("focura.timer.cycleMode");

    if (cachedStage) setStage(cachedStage as any);
    if (cachedTaskId) setTaskId(cachedTaskId);
    if (cachedMinutes) setMinutes(Number(cachedMinutes));
    if (cachedCycleMode) setCycleMode(cachedCycleMode as any);
    if (cachedElapsed) {
      const e = Number(cachedElapsed);
      setElapsed(e);
      elapsedRef.current = e;
    }
    if (cachedRunning === "true") {
      runningRef.current = true;
      setRunning(true);
    }

    if (cachedBlockId) setActiveBlockId(cachedBlockId);
    if (cachedStartTime) {
      const s = Number(cachedStartTime);
      setSessionStartTime(s);
      sessionStartTimeRef.current = s;
    }
    if (cachedPauses) {
      try {
        const p = JSON.parse(cachedPauses);
        setPauses(p);
        pausesRef.current = p;
      } catch (e) {
        console.warn("Error parsing pauses cache:", e);
      }
    }
    if (cachedPauseStartTime) {
      const ps = Number(cachedPauseStartTime);
      setCurrentPauseStartTime(ps);
      currentPauseStartTimeRef.current = ps;
    }

    if (cachedIsBreakMode === "true") setIsBreakMode(true);
    if (cachedBreakElapsed) {
      const be = Number(cachedBreakElapsed);
      setBreakElapsed(be);
      breakElapsedRef.current = be;
    }
    if (cachedBreakDuration) setBreakDuration(Number(cachedBreakDuration));
    if (cachedBreakCycleCount) setBreakCycleCount(Number(cachedBreakCycleCount));

    const cachedSoundVolume = localStorage.getItem("focura.timer.soundVolume");
    if (cachedSoundVolume !== null) {
      const parsed = parseFloat(cachedSoundVolume);
      if (!isNaN(parsed)) {
        const clamped = Math.max(0, Math.min(1, parsed));
        setSoundVolumeState(clamped);
        audioEngine.setMasterVolume(clamped);
        sound.setAmbientVolume(clamped);
      }
    }

    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (!isLoaded || typeof window === "undefined") return;
    localStorage.setItem("focura.timer.stage", stage);
  }, [stage, isLoaded]);

  useEffect(() => {
    if (!isLoaded || typeof window === "undefined") return;
    if (taskId) localStorage.setItem("focura.timer.taskId", taskId);
    else localStorage.removeItem("focura.timer.taskId");
  }, [taskId, isLoaded]);

  useEffect(() => {
    if (!isLoaded || typeof window === "undefined") return;
    localStorage.setItem("focura.timer.minutes", String(minutes));
  }, [minutes, isLoaded]);

  useEffect(() => {
    if (!isLoaded || typeof window === "undefined") return;
    localStorage.setItem("focura.timer.cycleMode", cycleMode);
  }, [cycleMode, isLoaded]);

  useEffect(() => {
    if (!isLoaded || typeof window === "undefined") return;
    localStorage.setItem("focura.timer.elapsed", String(elapsed));
  }, [elapsed, isLoaded]);

  useEffect(() => {
    if (!isLoaded || typeof window === "undefined") return;
    localStorage.setItem("focura.timer.running", String(running));
  }, [running, isLoaded]);

  useEffect(() => {
    if (!isLoaded || typeof window === "undefined") return;
    if (activeBlockId) localStorage.setItem("focura.timer.activeBlockId", activeBlockId);
    else localStorage.removeItem("focura.timer.activeBlockId");
  }, [activeBlockId, isLoaded]);

  useEffect(() => {
    if (!isLoaded || typeof window === "undefined") return;
    if (sessionStartTime) localStorage.setItem("focura.timer.sessionStartTime", String(sessionStartTime));
    else localStorage.removeItem("focura.timer.sessionStartTime");
  }, [sessionStartTime, isLoaded]);

  useEffect(() => {
    if (!isLoaded || typeof window === "undefined") return;
    localStorage.setItem("focura.timer.pauses", JSON.stringify(pauses));
  }, [pauses, isLoaded]);

  useEffect(() => {
    if (!isLoaded || typeof window === "undefined") return;
    if (currentPauseStartTime) localStorage.setItem("focura.timer.currentPauseStartTime", String(currentPauseStartTime));
    else localStorage.removeItem("focura.timer.currentPauseStartTime");
  }, [currentPauseStartTime, isLoaded]);

  useEffect(() => {
    if (!isLoaded || typeof window === "undefined") return;
    localStorage.setItem("focura.timer.isBreakMode", String(isBreakMode));
  }, [isBreakMode, isLoaded]);

  useEffect(() => {
    if (!isLoaded || typeof window === "undefined") return;
    localStorage.setItem("focura.timer.breakElapsed", String(breakElapsed));
  }, [breakElapsed, isLoaded]);

  useEffect(() => {
    if (!isLoaded || typeof window === "undefined") return;
    localStorage.setItem("focura.timer.breakDuration", String(breakDuration));
  }, [breakDuration, isLoaded]);

  useEffect(() => {
    if (!isLoaded || typeof window === "undefined") return;
    localStorage.setItem("focura.timer.breakCycleCount", String(breakCycleCount));
  }, [breakCycleCount, isLoaded]);

  // Audio & bus event handlers for pause/resume
  useEffect(() => {
    if (stage !== "session" || isBreakMode) return;
    if (!running) {
      sound.stopAmbient();
      audioEngine.stop();
      bus.emit("timer:pause", {});
    } else {
      startSelectedSoundscape();
      bus.emit("timer:resume", {});
    }
  }, [running, stage, isBreakMode]);

  const prevPhaseRef = useRef(0);
  const broadcastRef = useRef<BroadcastChannel | null>(null);

  const duration = minutes * 60;
  const remaining = duration - elapsed;
  const progress = stage === "complete" ? 100 : Math.min((elapsed / Math.max(duration, 1)) * 100, 100);
  const phase = phaseFor(progress);

  // 👻 Live Ghost Race Calculations
  const ghostTarget = buildGhostTargetCurve(ghostMode, minutes);
  const { ghostCleanSec, ghostPct: ghostProgressPct } =
    ghostMode === "off"
      ? { ghostCleanSec: 0, ghostPct: 0 }
      : getGhostProgressAt(ghostTarget.curve, elapsed, duration);
  const totalPausedSecSoFar = pauses.reduce((acc, p) => acc + p.durationSeconds, 0);
  const yourCleanSec = Math.max(0, elapsed - Math.min(elapsed, totalPausedSecSoFar * 0.25));
  const ghostDeltaSec = ghostMode === "off" ? 0 : Math.round(yourCleanSec - ghostCleanSec);
  const { multiplier: flowCombo } = computeFlowCombo(unbrokenStreakSec);

  const broadcastProgress = useCallback(() => {
    const pct = isBreakMode ? (breakElapsed / breakDuration) * 100 : progress;
    const payload = {
      type: "timer-update",
      mode: isBreakMode ? "break" : "focus",
      isRunning: running,
      progress: Math.round(pct),
      running,
      isBreakMode,
      remaining: isBreakMode ? breakDuration - breakElapsed : remaining,
      color: isBreakMode ? "#A794C8" : phase.glow,
      taskTitle: rescueMicroGoal || task?.title || "Focus Session",
    };

    // BroadcastChannel for browser pop-out
    try {
      if (broadcastRef.current) {
        broadcastRef.current.postMessage(payload);
      }
    } catch { /* ignore */ }

    // Native Electron IPC for floating overlay HUD
    try {
      if (typeof window !== "undefined" && (window as unknown as { electronAPI?: { sendTimerUpdate: (data: unknown) => void } }).electronAPI) {
        (window as unknown as { electronAPI: { sendTimerUpdate: (data: unknown) => void } }).electronAPI.sendTimerUpdate(payload);
      }
    } catch { /* ignore */ }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress, running, isBreakMode, breakElapsed, breakDuration, remaining, phase.glow, task?.title]);

  // ── Electron Remote Controls (Global hotkeys / Tray menu) ───────────────────
  useEffect(() => {
    if (typeof window === "undefined") return;
    const electron = (window as unknown as {
      electronAPI?: {
        onTimerAction: (cb: (action: string) => void) => () => void;
      };
    }).electronAPI;

    if (electron?.onTimerAction) {
      const unsub = electron.onTimerAction((action) => {
        if (action === "toggle-play") {
          handleSetRunning((r) => !r);
        } else if (action === "pause") {
          handleSetRunning(false);
        } else if (action === "play") {
          handleSetRunning(true);
        }
      });
      return () => {
        if (unsub) unsub();
      };
    }
  }, []);

  // ── BroadcastChannel for pop-out sync ────────────────────────────────────
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      broadcastRef.current = new BroadcastChannel("focura-timer");
      broadcastRef.current.onmessage = (e) => {
        if (e.data?.type === "timer-ping") {
          broadcastProgress();
        }
      };
    } catch { /* not supported */ }
    return () => { broadcastRef.current?.close(); };
  }, [broadcastProgress]);

  useEffect(() => {
    broadcastProgress();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, elapsed, breakElapsed, broadcastProgress]);

  // ── Work tick (Anchor-based, drift-free, pause-leak-proof) ────────────────
  useEffect(() => {
    if (stage !== "session" || !running || isBreakMode) {
      focusRunAnchorRef.current = null;
      return;
    }

    const now = Date.now();
    if (!focusRunAnchorRef.current) {
      focusRunAnchorRef.current = {
        startTimestamp: now,
        baseElapsed: elapsedRef.current,
      };
    }
    if (!unbrokenAnchorRef.current) {
      unbrokenAnchorRef.current = { startTimestamp: now, baseSec: 0 };
    }
    if (!sessionStartTimeRef.current) {
      const initStart = sessionStartTime || (now - elapsedRef.current * 1000);
      sessionStartTimeRef.current = initStart;
      setSessionStartTime(initStart);
    }

    const syncWallClockElapsed = () => {
      if (!runningRef.current || !focusRunAnchorRef.current) return;
      const t = Date.now();
      const deltaSeconds = Math.max(0, Math.floor((t - focusRunAnchorRef.current.startTimestamp) / 1000));
      const calculated = focusRunAnchorRef.current.baseElapsed + deltaSeconds;
      elapsedRef.current = calculated;
      setElapsed(calculated);

      // Update unbroken focus streak (no idle penalty — reading quietly stays 100% clean)
      if (unbrokenAnchorRef.current) {
        const streak = unbrokenAnchorRef.current.baseSec + Math.max(0, Math.floor((t - unbrokenAnchorRef.current.startTimestamp) / 1000));
        setUnbrokenStreakSec(streak);
        if (streak > maxUnbrokenSecRef.current) {
          maxUnbrokenSecRef.current = streak;
        }
      }

      // Sample per-minute flow quality [0..1]
      const currentMinIdx = Math.floor(calculated / 60);
      if (currentMinIdx > lastSampledMinuteRef.current && currentMinIdx > 0) {
        const pausesInMin = pausesRef.current.length - pauseCountAtMinuteStartRef.current;
        const quality = pausesInMin > 0 ? Math.max(0.35, 1 - pausesInMin * 0.35) : 1;
        while (minuteCurveRef.current.length < currentMinIdx) {
          minuteCurveRef.current.push(quality);
        }
        lastSampledMinuteRef.current = currentMinIdx;
        pauseCountAtMinuteStartRef.current = pausesRef.current.length;
      }
    };

    syncWallClockElapsed();
    const interval = setInterval(syncWallClockElapsed, 250);

    const onWakeOrFocus = () => {
      syncWallClockElapsed();
    };

    window.addEventListener("focus", onWakeOrFocus);
    document.addEventListener("visibilitychange", onWakeOrFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onWakeOrFocus);
      document.removeEventListener("visibilitychange", onWakeOrFocus);
    };
  }, [stage, running, isBreakMode, sessionStartTime]);

  // ── Break tick (Wall-clock accurate) ──────────────────────────────────────
  useEffect(() => {
    if (stage !== "session" || !running || !isBreakMode) {
      breakStartTimeRef.current = null;
      return;
    }

    const now = Date.now();
    if (!breakStartTimeRef.current) {
      breakStartTimeRef.current = now - breakElapsedRef.current * 1000;
    }

    const syncBreakClock = () => {
      if (!runningRef.current) return;
      const t = Date.now();
      const start = breakStartTimeRef.current || t;
      const calculated = Math.max(0, Math.floor((t - start) / 1000));
      breakElapsedRef.current = calculated;
      setBreakElapsed(calculated);
      if (calculated >= breakDuration) {
        handleBreakEnd();
      }
    };

    syncBreakClock();
    const interval = setInterval(syncBreakClock, 250);

    const onWakeOrFocus = () => {
      syncBreakClock();
    };

    window.addEventListener("focus", onWakeOrFocus);
    document.addEventListener("visibilitychange", onWakeOrFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onWakeOrFocus);
      document.removeEventListener("visibilitychange", onWakeOrFocus);
    };
  }, [stage, running, isBreakMode, breakDuration]);

  // ── Silent Web Audio Keepalive (Bypasses Chromium Background Timer Throttling) ──
  const silentKeepaliveRef = useRef<{ ctx: AudioContext; osc: OscillatorNode; gain: GainNode } | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (stage === "session" && running) {
      if (!silentKeepaliveRef.current) {
        try {
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
          if (AudioCtx) {
            const ctx = new AudioCtx();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            // Inaudible 1e-6 gain creates active audio render quantum preventing Chromium timer throttling
            gain.gain.value = 0.000001;
            osc.frequency.value = 25;
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            silentKeepaliveRef.current = { ctx, osc, gain };
          }
        } catch {}
      }
    } else {
      if (silentKeepaliveRef.current) {
        try {
          silentKeepaliveRef.current.osc.stop();
          void silentKeepaliveRef.current.ctx.close();
        } catch {}
        silentKeepaliveRef.current = null;
      }
    }

    return () => {
      if (silentKeepaliveRef.current) {
        try {
          silentKeepaliveRef.current.osc.stop();
          void silentKeepaliveRef.current.ctx.close();
        } catch {}
        silentKeepaliveRef.current = null;
      }
    };
  }, [stage, running]);

  // ── Completion & guard ────────────────────────────────────────────────────
  useEffect(() => {
    if (stage !== "session" || isBreakMode) return;
    if (elapsed > 0 && elapsed % 60 === 0 && elapsed < duration) awardXp(2, "timer");
    if (elapsed > 0 && elapsed % 1200 === 0 && elapsed < duration) setGuard(true);

    // ⏱️ Sensory Time-Pacer: Halfway Checkpoint (Curing Time Blindness)
    if (duration >= 600 && elapsed === Math.floor(duration / 2)) {
      if (!muted) sound.halfwayChime();
      bus.emit("pet:react", { message: "Halfway point reached! You are cruising in the groove 🌊" });
    }

    // 🌅 Sensory Time-Pacer: 5-Minute Landing Horizon Alert
    if (duration > 600 && (duration - elapsed) === 300) {
      if (!muted) sound.landingHorizonPulse();
      bus.emit("pet:react", { message: "5 minutes left. Start gently wrapping up your train of thought 🌅" });
    }

    if (elapsed >= duration && duration > 0) handleFocusEnd();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elapsed, stage, isBreakMode]);

  // ── Phase transitions ─────────────────────────────────────────────────────
  useEffect(() => {
    if (stage !== "session" || isBreakMode) return;
    const idx = PHASES.indexOf(phase);
    if (idx !== prevPhaseRef.current) {
      prevPhaseRef.current = idx;
      setPetMsg(phase.petMsg);
      if (!muted) {
        sound.chime();
        if (selectedSoundscapeId === "hums") sound.setAmbient(phase.ambientFreq);
      }
    }
  }, [phase, stage, muted, isBreakMode, selectedSoundscapeId]);

  // ── Audio ─────────────────────────────────────────────────────────────────
  function startSelectedSoundscape() {
    sound.stopAmbient();
    audioEngine.stop();
    if (muted) return;
    audioEngine.setMasterVolume(soundVolume);
    sound.setAmbientVolume(soundVolume);
    if (selectedSoundscapeId === "hums") {
      sound.startAmbient(PHASES[0].ambientFreq);
    } else if (selectedSoundscapeId !== "muted") {
      const preset = BUILT_IN_PRESETS.find((p) => p.id === selectedSoundscapeId);
      if (preset) audioEngine.playMix(preset.volumes, preset.id);
    }
  }

  function toggleMute() {
    setMuted((m) => {
      const next = !m;
      if (next) {
        sound.stopAmbient();
        audioEngine.stop();
        audioEngine.setMasterVolume(0);
        sound.setAmbientVolume(0);
      } else {
        audioEngine.setMasterVolume(soundVolume);
        sound.setAmbientVolume(soundVolume);
        if (isBreakMode) {
          const bp = BUILT_IN_PRESETS.find((p) => p.id === "adhd-calm");
          if (bp) audioEngine.playMix(bp.volumes, "break-calm");
        } else {
          if (selectedSoundscapeId === "hums") {
            sound.startAmbient(phase.ambientFreq);
          } else if (selectedSoundscapeId !== "muted") {
            const preset = BUILT_IN_PRESETS.find((p) => p.id === selectedSoundscapeId);
            if (preset) audioEngine.playMix(preset.volumes, preset.id);
          }
        }
      }
      return next;
    });
  }

  // ── Timer control ─────────────────────────────────────────────────────────
  const syncCompleteBlock = useCallback(async () => {
    if (!activeBlockId && !sessionStartTime) return;
    try {
      const now = new Date();
      const localDateStr = now.toLocaleDateString("sv-SE");
      const storageKey = `focura.timeline.blocks.${localDateStr}`;

      const finalPauses = [...pauses];
      if (currentPauseStartTime && sessionStartTime) {
        const durationMs = Date.now() - currentPauseStartTime;
        const startOffsetSeconds = Math.round((currentPauseStartTime - sessionStartTime) / 1000);
        finalPauses.push({
          startOffsetSeconds,
          durationSeconds: Math.round(durationMs / 1000),
        });
      }

      const totalWallClockMins = sessionStartTime
        ? Math.max(1, Math.ceil((Date.now() - sessionStartTime) / 60000))
        : Math.max(1, Math.ceil(elapsed / 60));

      // 1. Instant local update
      if (typeof window !== "undefined") {
        try {
          const raw = localStorage.getItem(storageKey);
          if (raw) {
            const localBlocks: any[] = JSON.parse(raw);
            const blockIndex = localBlocks.findIndex(
              (b) =>
                b.id === activeBlockId ||
                (b.task_id && b.task_id === taskId && b.status === "active") ||
                b.status === "active"
            );
            if (blockIndex !== -1) {
              const blk = localBlocks[blockIndex];
              const plannedDuration = blk.planned_duration_minutes || minutes;
              const overrun = totalWallClockMins - plannedDuration;
              const status =
                totalWallClockMins < plannedDuration
                  ? "completed"
                  : overrun > 5
                  ? "overran"
                  : "completed";

              localBlocks[blockIndex] = {
                ...blk,
                status,
                actual_duration_minutes: totalWallClockMins,
                planned_duration_minutes: status === "overran" ? totalWallClockMins : plannedDuration,
                pauses: finalPauses,
                updated_at: new Date().toISOString(),
              };

              if (status === "overran" && overrun > 0) {
                const { timeToMinutes, minutesToTime } = await import("@/lib/timeline/types");
                const currentEndMins = timeToMinutes(blk.start_time) + plannedDuration;
                for (let i = 0; i < localBlocks.length; i++) {
                  if (i !== blockIndex && localBlocks[i].layer === blk.layer) {
                    const siblingStart = timeToMinutes(localBlocks[i].start_time);
                    if (siblingStart >= currentEndMins) {
                      localBlocks[i].start_time = minutesToTime(siblingStart + overrun);
                    }
                  }
                }
              }

              localStorage.setItem(storageKey, JSON.stringify(localBlocks));
            }
          }
        } catch (e) {
          console.warn("Error updating local timeline block on completion:", e);
        }
      }

      // 2. Cloud update if authenticated
      const { createClient } = await import("@/lib/supabase/client");
      const { timeToMinutes, minutesToTime } = await import("@/lib/timeline/types");
      const supabase = createClient();

      if (activeBlockId && !activeBlockId.startsWith("tb_")) {
        const { data: blockData } = await supabase
          .from("timeline_blocks")
          .select("planned_duration_minutes, date, start_time, user_id")
          .eq("id", activeBlockId)
          .single();

        if (blockData) {
          const plannedDuration = blockData.planned_duration_minutes;
          const overrun = totalWallClockMins - plannedDuration;
          const status =
            totalWallClockMins < plannedDuration
              ? "completed"
              : overrun > 5
              ? "overran"
              : "completed";

          const updatePayload: any = {
            status,
            actual_duration_minutes: totalWallClockMins,
            planned_duration_minutes: status === "overran" ? totalWallClockMins : plannedDuration,
          };

          try {
            updatePayload.pauses = finalPauses;
            await supabase.from("timeline_blocks").update(updatePayload).eq("id", activeBlockId);
          } catch {
            delete updatePayload.pauses;
            await supabase.from("timeline_blocks").update(updatePayload).eq("id", activeBlockId);
          }

          if (status === "overran" && overrun > 0) {
            const { data: siblingBlocks } = await supabase
              .from("timeline_blocks")
              .select("*")
              .eq("user_id", blockData.user_id)
              .eq("date", blockData.date)
              .neq("id", activeBlockId);

            if (siblingBlocks) {
              const pushable = siblingBlocks
                .filter((b) => timeToMinutes(b.start_time) >= timeToMinutes(blockData.start_time) + plannedDuration)
                .sort((a, b) => timeToMinutes(a.start_time) - timeToMinutes(b.start_time));

              for (const sibling of pushable) {
                const currentStartMins = timeToMinutes(sibling.start_time);
                const newStartMins = currentStartMins + overrun;
                await supabase
                  .from("timeline_blocks")
                  .update({ start_time: minutesToTime(newStartMins) })
                  .eq("id", sibling.id);
              }
            }
          }
        }
      }
    } catch (err) {
      console.warn("Failed to sync active timeline block completion:", err);
    } finally {
      setActiveBlockId(null);
      setSessionStartTime(null);
      setPauses([]);
      setCurrentPauseStartTime(null);
      if (typeof window !== "undefined") {
        localStorage.removeItem("focura.timer.activeBlockId");
        localStorage.removeItem("focura.timer.sessionStartTime");
        localStorage.removeItem("focura.timer.pauses");
        localStorage.removeItem("focura.timer.currentPauseStartTime");
      }
      bus.emit("timeline:refresh", {});
    }
  }, [activeBlockId, sessionStartTime, pauses, currentPauseStartTime, elapsed, minutes, taskId]);

  function begin() {
    prevPhaseRef.current = 0;
    sessionLoggedRef.current = false;
    setLastGhostResult(null);
    setUnbrokenStreakSec(0);
    unbrokenAnchorRef.current = null;
    maxUnbrokenSecRef.current = 0;
    minuteCurveRef.current = [];
    lastSampledMinuteRef.current = -1;
    pauseCountAtMinuteStartRef.current = 0;
    overtakenNotifiedRef.current = false;
    setElapsed(0);
    elapsedRef.current = 0;
    setRating(null);
    setClaimed(false);
    setMinimized(false);
    setIsBreakMode(false);
    setTaskCompletedChoice(null);
    setPetMsg(PHASES[0].petMsg);
    setStage("entrance");
    setExtraPauseBuffer(0);
    setChallengePauseRemaining(120);
    warnedAt30Ref.current = false;
    setTimeout(() => {
      setStage("session");
      handleSetRunning(true);
      const startTime = Date.now();
      sessionStartTimeRef.current = startTime;
      setSessionStartTime(startTime);
      pausesRef.current = [];
      setPauses([]);
      currentPauseStartTimeRef.current = null;
      setCurrentPauseStartTime(null);

      const now = new Date();
      const localDateStr = now.toLocaleDateString("sv-SE");
      const localTimeStr = now.toTimeString().split(" ")[0];
      const storageKey = `focura.timeline.blocks.${localDateStr}`;

      // Local-first single block handling:
      let adoptedId = activeBlockId;
      if (typeof window !== "undefined") {
        try {
          const raw = localStorage.getItem(storageKey);
          let localBlocks: any[] = raw ? JSON.parse(raw) : [];

          // 1. If activeBlockId is already known, find and activate it
          if (adoptedId) {
            const idx = localBlocks.findIndex((b) => b.id === adoptedId);
            if (idx !== -1) {
              localBlocks[idx].status = "active";
              localBlocks[idx].planned_duration_minutes = minutes;
              localBlocks[idx].start_time = localTimeStr;
            }
          } else if (taskId) {
            // 2. Look for existing planned block for this taskId on today's timeline
            const existingTaskBlock = localBlocks.find(
              (b) => b.task_id === taskId && (b.status === "planned" || b.status === "active")
            );
            if (existingTaskBlock) {
              adoptedId = existingTaskBlock.id;
              existingTaskBlock.status = "active";
              existingTaskBlock.planned_duration_minutes = minutes;
              existingTaskBlock.start_time = localTimeStr;
            }
          }

          // 3. If still no block, create a brand new local-first block
          if (!adoptedId) {
            adoptedId = "tb_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);
            const newBlock = {
              id: adoptedId,
              user_id: "local_user",
              date: localDateStr,
              block_type: "focus",
              task_id: taskId || null,
              task_title: taskTitle,
              start_time: localTimeStr,
              planned_duration_minutes: minutes,
              actual_duration_minutes: 0,
              status: "active",
              layer: "plan",
              created_at: now.toISOString(),
              updated_at: now.toISOString(),
            };
            localBlocks.push(newBlock);
          }

          localBlocks.sort((a, b) => a.start_time.localeCompare(b.start_time));
          localStorage.setItem(storageKey, JSON.stringify(localBlocks));
          setActiveBlockId(adoptedId);
          localStorage.setItem("focura.timer.activeBlockId", adoptedId);
          localStorage.setItem("focura.timer.sessionStartTime", String(startTime));
        } catch (e) {
          console.warn("Failed to manage local timeline block on begin:", e);
        }
      }

      // Cloud sync in background
      void (async () => {
        try {
          const { createClient } = await import("@/lib/supabase/client");
          const supabase = createClient();
          const { data: { user } } = await supabase.auth.getUser();
          if (!user) return;

          if (adoptedId && !adoptedId.startsWith("tb_")) {
            // Update existing cloud block
            await supabase
              .from("timeline_blocks")
              .update({
                status: "active",
                start_time: localTimeStr,
                planned_duration_minutes: minutes,
              })
              .eq("id", adoptedId);
          } else {
            // Insert cloud block
            const { data, error } = await supabase
              .from("timeline_blocks")
              .insert({
                user_id: user.id,
                date: localDateStr,
                block_type: "focus",
                task_id: taskId || null,
                start_time: localTimeStr,
                planned_duration_minutes: minutes,
                status: "active",
                layer: "plan",
              })
              .select()
              .single();

            if (!error && data) {
              const oldId = adoptedId;
              adoptedId = data.id;
              setActiveBlockId(data.id);
              if (typeof window !== "undefined") {
                localStorage.setItem("focura.timer.activeBlockId", data.id);
                try {
                  const raw = localStorage.getItem(storageKey);
                  if (raw) {
                    const localBlocks = JSON.parse(raw).map((b: any) =>
                      b.id === oldId ? { ...b, id: data.id, user_id: user.id } : b
                    );
                    localStorage.setItem(storageKey, JSON.stringify(localBlocks));
                  }
                } catch {}
              }
            }
          }
        } catch (e) {
          console.warn("Failed to sync timeline block with cloud on begin:", e);
        } finally {
          bus.emit("timeline:refresh", {});
        }
      })();

      bus.emit("timeline:refresh", {});
      bus.emit("timer:start", {});
      startSelectedSoundscape();
      logUserEvent("session_started", { task_id: taskId, minutes });
    }, 2800);
  }

  function finalizeGhostRun(secsFocused: number, minsFocused: number) {
    const totalPausedSec = pausesRef.current.reduce((acc, p) => acc + p.durationSeconds, 0);
    const flowScore = computeFlowScore(
      secsFocused,
      minutes * 60,
      pausesRef.current.length,
      totalPausedSec
    );
    const curve =
      minuteCurveRef.current.length > 0
        ? [...minuteCurveRef.current]
        : Array.from({ length: Math.max(1, minsFocused) }, () => 1);
    const ghostRes = saveGhostRun(
      {
        durationMinutes: minutes,
        actualMinutes: minsFocused,
        score: flowScore,
        unbrokenMaxStreakSec: maxUnbrokenSecRef.current,
        pausesCount: pausesRef.current.length,
        totalPausedSec,
        minuteCurve: curve,
      },
      ghostMode
    );
    setLastGhostResult(ghostRes);
  }

  function handleFocusEnd() {
    if (sessionLoggedRef.current) return;
    sessionLoggedRef.current = true;
    runningRef.current = false;
    focusRunAnchorRef.current = null;
    void syncCompleteBlock();
    handleSetRunning(false);
    sound.stopAmbient();
    audioEngine.stop();
    if (!muted) sound.fanfare();
    const minsFocused = Math.max(0, Math.floor(elapsedRef.current / 60));
    const startedAt = sessionStartTimeRef.current || Date.now() - elapsedRef.current * 1000;
    setActualMinutesFocused(minsFocused);
    if (minsFocused >= MIN_LOGGED_SESSION_MINUTES) {
      incrementFocusMinutes(minsFocused);
      void logSession({
        taskId,
        taskTitle,
        plannedMinutes: minutes,
        actualMinutes: minsFocused,
        startedAt,
        endedAt: Date.now(),
        status: "completed",
      });
      if (taskId) {
        updateTimeCalibration(taskId, minsFocused);
      }
      logUserEvent("session_completed", { task_id: taskId, actual_minutes: minsFocused });
    }
    finalizeGhostRun(elapsedRef.current, minsFocused);
    fireConfetti();
    bus.emit("timer:session-complete", { minutes: minsFocused });
    bus.emit("pet:react", {
      message:
        minsFocused >= MIN_LOGGED_SESSION_MINUTES
          ? "Focus session completed! Great job!"
          : `Warm-up complete! (Sessions under ${MIN_LOGGED_SESSION_MINUTES}m aren't logged to history.)`,
    });

    if (isRescueMode) {
      bus.emit("timer:rescue-momentum", { elapsed, currentMinutes: minutes });
      return;
    }

    if (cycleMode !== "single") {
      let sb = 300;
      if (cycleMode === "pomo-60-10") sb = 600;
      if (cycleMode === "pomo-120-20") sb = 1200;
      if (cycleMode === "pomo-180-30") sb = 1800;
      setBreakDuration(sb);
      setBreakElapsed(0);
      setIsBreakMode(true);
      handleSetRunning(true);
      setPetMsg("Rest time! Step away from your computer. 🧘");
      if (!muted) {
        const bp = BUILT_IN_PRESETS.find((p) => p.id === "adhd-calm");
        if (bp) audioEngine.playMix(bp.volumes, "break-calm");
      }
    } else {
      if (minutes < 180) {
        bus.emit("timer:rescue-momentum", { elapsed, currentMinutes: minutes });
        return;
      }
      bus.emit("timer:stop", {});
      setStage("complete");
    }
  }

  function transitionToComplete(finalElapsed: number) {
    if (sessionLoggedRef.current) {
      bus.emit("timer:stop", {});
      setStage("complete");
      return;
    }
    sessionLoggedRef.current = true;
    runningRef.current = false;
    focusRunAnchorRef.current = null;
    void syncCompleteBlock();
    handleSetRunning(false);
    sound.stopAmbient();
    audioEngine.stop();
    if (!muted) sound.fanfare();
    const minsFocused = Math.max(0, Math.floor(finalElapsed / 60));
    const startedAt = sessionStartTimeRef.current || Date.now() - finalElapsed * 1000;
    setActualMinutesFocused(minsFocused);
    if (minsFocused >= MIN_LOGGED_SESSION_MINUTES) {
      incrementFocusMinutes(minsFocused);
      void logSession({
        taskId,
        taskTitle,
        plannedMinutes: minutes,
        actualMinutes: minsFocused,
        startedAt,
        endedAt: Date.now(),
        status: "completed",
      });
      if (taskId) {
        updateTimeCalibration(taskId, minsFocused);
      }
      logUserEvent("session_completed", { task_id: taskId, actual_minutes: minsFocused });
    }
    finalizeGhostRun(finalElapsed, minsFocused);
    fireConfetti();
    bus.emit("timer:session-complete", { minutes: minsFocused });
    bus.emit("pet:react", {
      message:
        minsFocused >= MIN_LOGGED_SESSION_MINUTES
          ? "Focus session completed! Great job!"
          : `Warm-up complete! (Sessions under ${MIN_LOGGED_SESSION_MINUTES}m aren't logged to history.)`,
    });

    if (isRescueMode) {
      bus.emit("timer:rescue-momentum", { elapsed });
      return;
    }
    bus.emit("timer:stop", {});
    setStage("complete");
  }

  function handleBreakEnd() {
    handleSetRunning(false);
    audioEngine.stop();
    if (!muted) sound.chime();
    setBreakCycleCount((c) => c + 1);
    setIsBreakMode(false);
    setElapsed(0);
    bus.emit("pet:react", { message: "Break is over! Ready to focus again?" });
    setPetMsg("Break complete! Ready to start the next focus cycle?");
  }

  function skipBreak() {
    audioEngine.stop();
    setIsBreakMode(false);
    setElapsed(0);
    setPetMsg("Ready when you are!");
  }

  const extendBreak = useCallback((additionalSeconds: number) => {
    setBreakDuration((prev) => prev + additionalSeconds);
    bus.emit("pet:react", {
      message: `Grace break extended by ${Math.round(additionalSeconds / 60)}m ☕`,
    });
  }, []);

  const glideBackToFocus = useCallback(() => {
    audioEngine.stop();
    sessionLoggedRef.current = false;
    const now = Date.now();
    sessionStartTimeRef.current = now;
    setSessionStartTime(now);
    setIsBreakMode(false);
    setBreakElapsed(0);
    setElapsed(0);
    elapsedRef.current = 0;
    handleSetRunning(true);
    setStage("session");
    bus.emit("timer:resume", {});
    startSelectedSoundscape();
    bus.emit("pet:react", { message: "Gliding back into deep focus! 🚀" });
  }, []);

  function abortSession() {
    const secsFocused = elapsedRef.current;
    const minsFocused = Math.max(0, Math.floor(secsFocused / 60));
    const startedAt = sessionStartTimeRef.current || Date.now() - secsFocused * 1000;
    const meetsMinDuration = minsFocused >= MIN_LOGGED_SESSION_MINUTES;

    if (!sessionLoggedRef.current && secsFocused > 0) {
      sessionLoggedRef.current = true;
      if (meetsMinDuration) {
        incrementFocusMinutes(minsFocused);
        if (taskId) {
          updateTimeCalibration(taskId, minsFocused);
        }
        void logSession({
          taskId,
          taskTitle,
          plannedMinutes: minutes,
          actualMinutes: minsFocused,
          startedAt,
          endedAt: Date.now(),
          status: "aborted",
        });
        logUserEvent("session_aborted", { task_id: taskId, actual_minutes: minsFocused });
        bus.emit("timer:session-complete", { minutes: minsFocused });
      }
    }

    const blockToUpdate = activeBlockId;
    if (blockToUpdate && typeof window !== "undefined") {
      try {
        const now = new Date();
        const localDateStr = now.toLocaleDateString("sv-SE");
        const storageKey = `focura.timeline.blocks.${localDateStr}`;
        const raw = localStorage.getItem(storageKey);
        if (raw) {
          const localBlocks: any[] = JSON.parse(raw).map((b: any) =>
            b.id === blockToUpdate
              ? {
                  ...b,
                  status: minsFocused > 0 ? "completed" : "cancelled",
                  actual_duration_minutes: minsFocused,
                }
              : b
          );
          localStorage.setItem(storageKey, JSON.stringify(localBlocks));
        }
      } catch {}
    }

    if (blockToUpdate && !blockToUpdate.startsWith("tb_")) {
      void (async () => {
        try {
          const { createClient } = await import("@/lib/supabase/client");
          const supabase = createClient();
          await supabase
            .from("timeline_blocks")
            .update({
              status: minsFocused > 0 ? "completed" : "cancelled",
              actual_duration_minutes: minsFocused,
            })
            .eq("id", blockToUpdate);
        } catch (err) {
          console.warn("Failed to update active block on abort:", err);
        } finally {
          bus.emit("timeline:refresh", {});
        }
      })();
    }

    runningRef.current = false;
    focusRunAnchorRef.current = null;
    setElapsed(0);
    elapsedRef.current = 0;
    setBreakElapsed(0);
    breakElapsedRef.current = 0;
    setIsBreakMode(false);
    prevPhaseRef.current = 0;
    setPetMsg(PHASES[0].petMsg);
    handleSetRunning(false);
    setGuard(false);
    sound.stopAmbient();
    audioEngine.stop();
    setTaskCompletedChoice(null);
    setStage("setup");
    bus.emit("timer:stop", {});

    setActiveBlockId(null);
    setSessionStartTime(null);
    sessionStartTimeRef.current = null;
    setPauses([]);
    pausesRef.current = [];
    setCurrentPauseStartTime(null);
    currentPauseStartTimeRef.current = null;

    if (typeof window !== "undefined") {
      localStorage.removeItem("focura.timer.activeBlockId");
      localStorage.removeItem("focura.timer.sessionStartTime");
      localStorage.removeItem("focura.timer.pauses");
      localStorage.removeItem("focura.timer.currentPauseStartTime");
    }
    bus.emit("timeline:refresh", {});
  }

  function reset() {
    sessionLoggedRef.current = false;
    setElapsed(0);
    elapsedRef.current = 0;
    focusRunAnchorRef.current = null;
    setBreakElapsed(0);
    breakElapsedRef.current = 0;
    setIsBreakMode(false);
    prevPhaseRef.current = 0;
    setPetMsg(PHASES[0].petMsg);
    handleSetRunning(false);
    setGuard(false);
    sound.stopAmbient();
    audioEngine.stop();
    setTaskCompletedChoice(null);
    setStage("setup");
    bus.emit("timer:stop", {});

    const blockToRevert = activeBlockId;
    setActiveBlockId(null);
    setSessionStartTime(null);
    sessionStartTimeRef.current = null;
    setPauses([]);
    pausesRef.current = [];
    setCurrentPauseStartTime(null);
    currentPauseStartTimeRef.current = null;

    if (typeof window !== "undefined") {
      localStorage.removeItem("focura.timer.activeBlockId");
      localStorage.removeItem("focura.timer.sessionStartTime");
      localStorage.removeItem("focura.timer.pauses");
      localStorage.removeItem("focura.timer.currentPauseStartTime");

      try {
        const now = new Date();
        const localDateStr = now.toLocaleDateString("sv-SE");
        const storageKey = `focura.timeline.blocks.${localDateStr}`;
        const raw = localStorage.getItem(storageKey);
        if (raw) {
          let localBlocks: any[] = JSON.parse(raw);
          if (blockToRevert) {
            localBlocks = localBlocks.map((b) =>
              b.id === blockToRevert ? { ...b, status: "planned" } : b
            );
            localStorage.setItem(storageKey, JSON.stringify(localBlocks));
          }
        }
      } catch {}
    }

    if (blockToRevert && !blockToRevert.startsWith("tb_")) {
      void (async () => {
        try {
          const { createClient } = await import("@/lib/supabase/client");
          const supabase = createClient();
          await supabase.from("timeline_blocks").update({ status: "planned" }).eq("id", blockToRevert);
        } catch (err) {
          console.warn("Failed to revert active block on reset:", err);
        } finally {
          bus.emit("timeline:refresh", {});
        }
      })();
    }
    bus.emit("timeline:refresh", {});
  }

  const value: TimerContextValue = {
    stage,
    timerMode,
    setTimerMode,
    isHardcoreChallenge,
    setIsHardcoreChallenge,
    challengePauseRemaining,
    borrowChallengeLoan,
    deployDailyLifeLine,
    collapseChallengeSession,
    taskId,
    taskTitle,
    minutes,
    elapsed,
    running,
    minimized,
    muted,
    soundVolume,
    setSoundVolume,
    cycleMode,
    selectedSoundscapeId,
    isBreakMode,
    breakElapsed,
    breakDuration,
    breakCycleCount,
    guard,
    petMsg,
    showStopConfirm,
    wasRunningBeforeConfirm,
    actualMinutesFocused,
    taskCompletedChoice,
    rating,
    claimed,
    duration,
    remaining,
    progress,
    phase,
    activeBlockId,
    setActiveBlockId,
    sessionStartTime,
    pauses,
    currentPauseStartTime,
    isLoaded,
    isRescueMode,
    rescueMicroGoal,
    setIsRescueMode,
    setRescueMicroGoal,
    extendSession,
    setTaskId,
    setMinutes: handleSetMinutes,
    setCycleMode: handleSetCycleMode,
    setSelectedSoundscapeId,
    setMinimized,
    setMuted,
    setGuard,
    setRunning: handleSetRunning,
    setStage,
    setShowStopConfirm,
    setWasRunningBeforeConfirm,
    setTaskCompletedChoice,
    setRating: (v) => setRating(v),
    setClaimed,
    begin,
    reset,
    abortSession,
    skipBreak,
    extendBreak,
    glideBackToFocus,
    toggleMute,
    transitionToComplete,
    startSelectedSoundscape,
    broadcastProgress,
    ghostMode,
    setGhostMode,
    ghostProgressPct,
    ghostDeltaSec,
    ghostLabel: ghostTarget.label,
    flowCombo,
    unbrokenStreakSec,
    lastGhostResult,
  };

  return (
    <TimerContext.Provider value={value}>
      {children}
    </TimerContext.Provider>
  );
}
