"use client";

import { Suspense, useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import ClockRing from "@/components/timer/ClockRing";
import { useTasks } from "@/hooks/useTasks";
import { useXp } from "@/components/providers/XpProvider";
import { useRestTokens } from "@/lib/rewards/restTokens";
import { bus } from "@/lib/events";
import { fireConfetti } from "@/lib/confetti";
import { PHASES } from "@/lib/timer/phases";
import { handleRewardRoll } from "@/lib/variableReward";
import { sound } from "@/lib/timer/sound";
import type { Task } from "@/lib/tasks/types";
import { useTimer } from "@/components/providers/TimerProvider";
import SpotifyFocusPlayer from "@/components/timer/SpotifyFocusPlayer";
import RescueSprintModal from "@/components/timer/RescueSprintModal";
import RescueMomentumModal from "@/components/timer/RescueMomentumModal";
import ChallengePauseModal from "@/components/timer/ChallengePauseModal";
import TimeRollerPicker from "@/components/timer/TimeRollerPicker";
import WorkingMemoryScratchpad from "@/components/timer/WorkingMemoryScratchpad";
import BreakRunwayOverlay from "@/components/timer/BreakRunwayOverlay";
import BackgroundSelector, { BACKGROUND_OPTIONS } from "@/components/timer/BackgroundSelector";
import DraggableFloatingWidget from "@/components/timer/DraggableFloatingWidget";
import TimerSetupView from "@/components/timer/TimerSetupView";
import TimerCompleteView from "@/components/timer/TimerCompleteView";
import JourneyCanvas from "@/components/timer/JourneyCanvas";
import ChallengeCanvas from "@/components/expedition/ChallengeCanvas";
import { getMeridianStation } from "@/lib/expedition/meridianStory";
import { meridianAudio } from "@/lib/expedition/meridianAudio";
import {
  JOURNEY_THEMES,
  getStoredVisualTheme,
  isJourneyTheme,
  setStoredVisualTheme,
  type VisualThemeId,
} from "@/lib/timer/journeys";
import { journeyAudio } from "@/lib/music/journeyAudio";
import { getExpeditionLevel, type ExpeditionLevel } from "@/lib/expedition/levels";
import {
  getSelectedBeaconColor,
  getStoredExpeditionState,
  pushExpeditionToCloud,
  recordLevelCompletion,
  saveExpeditionState,
} from "@/lib/expedition/state";
import { Button, Modal } from "@/components/ui";
import { useSpoonMode } from "@/components/providers/SpoonModeProvider";
import Mascot from "@/components/pet/Mascot";
import {
  audioEngine,
  BUILT_IN_PRESETS,
  type CustomMix,
} from "@/lib/music/audioEngine";
import {
  IconTarget,
  IconClock,
  IconPlayerPlay,
  IconPlayerPause,
  IconPlayerStop,
  IconRotate,
  IconVolume,
  IconVolumeOff,
  IconConfetti,
  IconSparkles,
  IconCheck,
  IconX,
  IconFlame,
  IconAppWindow,
  IconShieldLock,
  IconCoffee,
  IconChevronDown,
  IconBrandSpotify,
  IconBolt,
  IconRocket,
  IconArrowsExchange,
  IconPhoto,
  IconBrain,
  IconMinus,
  IconLayoutSidebarLeftCollapse,
  IconArrowsMinimize,
  IconArrowsMaximize,
  IconCompass,
} from "@tabler/icons-react";

const FLOW_LENGTHS = [3, 15, 25, 45, 60];
const GENTLE_LENGTHS = [3, 5, 10, 15];

const fmt = (s: number) => {
  const m = Math.floor(s / 60);
  const sec = Math.max(0, s) % 60;
  return `${m}:${String(sec).padStart(2, "0")}`;
};

export default function TimerPage() {
  return (
    <Suspense fallback={null}>
      <TimerInner />
    </Suspense>
  );
}

function TimerInner() {
  const { isGentleMode } = useSpoonMode();
  const currentLengths = isGentleMode ? GENTLE_LENGTHS : FLOW_LENGTHS;
  const { tasks, addTask, completeTask, rateDifficultyAfter } = useTasks();
  const { awardXp } = useXp();
  const { addTokens, repayLoanWithEarned } = useRestTokens();
  const params = useSearchParams();

  const {
    stage,
    timerMode,
    setTimerMode,
    isHardcoreChallenge,
    setIsHardcoreChallenge,
    taskId,
    minutes,
    elapsed,
    running,
    muted,
    soundVolume,
    setSoundVolume,
    cycleMode,
    selectedSoundscapeId,
    isBreakMode,
    breakElapsed,
    breakDuration,
    breakCycleCount,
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
    setTaskId,
    setMinutes,
    setCycleMode,
    setSelectedSoundscapeId,
    setMuted,
    setRunning,
    setStage,
    setShowStopConfirm,
    setWasRunningBeforeConfirm,
    setTaskCompletedChoice,
    setRating,
    setClaimed,
    isRescueMode,
    rescueMicroGoal,
    setIsRescueMode,
    setRescueMicroGoal,
    extendSession,
    extendBreak,
    glideBackToFocus,
    begin,
    reset,
    abortSession,
    skipBreak,
    toggleMute,
    transitionToComplete,
    startSelectedSoundscape,
    ghostMode,
    setGhostMode,
    ghostProgressPct,
    ghostDeltaSec,
    ghostLabel,
    flowCombo,
    lastGhostResult,
  } = useTimer() as any;

  // Local state
  const [showRescueModal, setShowRescueModal] = useState(false);
  const [lastRepayment, setLastRepayment] = useState<{
    netEarned: number;
    repaid: number;
    remainingDebt: number;
  } | null>(null);
  const [customMinutes, setCustomMinutes] = useState("");
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [setupTimingMode, setSetupTimingMode] = useState<"blocks" | "pomo">(() =>
    cycleMode && cycleMode !== "single" ? "pomo" : "blocks"
  );
  const [customSoundscapes, setCustomSoundscapes] = useState<CustomMix[]>([]);
  const autoStartedTasks = useRef<Set<string>>(new Set());
  const [strictMode, setStrictMode] = useState(true);

  // Strict Cooldown state (5s anti-impulse reflection barrier)
  const [cooldown, setCooldown] = useState(5);
  const cooldownIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // 🧘 ADHD 5-Minute Structured Breather State
  const [showBreatherModal, setShowBreatherModal] = useState(false);
  const [breatherSecondsLeft, setBreatherSecondsLeft] = useState(300);

  // 🖼️ Focus Atmosphere Background State
  const [visualTheme, setVisualTheme] = useState<VisualThemeId>("ring");
  const [activeExpedition, setActiveExpedition] = useState<ExpeditionLevel | null>(null);
  const [beaconColorOverride, setBeaconColorOverride] = useState<string | undefined>(undefined);
  const expeditionRecordedRef = useRef<number | null>(null);
  const expeditionPauseCountRef = useRef<number>(0);

  // Track real pause count for strict Zero-Pause Bonus verification
  useEffect(() => {
    const unsubStart = bus.on("timer:start", () => {
      expeditionPauseCountRef.current = 0;
    });
    const unsubPause = bus.on("timer:pause", () => {
      expeditionPauseCountRef.current += 1;
    });
    return () => {
      unsubStart();
      unsubPause();
    };
  }, []);

  useEffect(() => {
    setVisualTheme(getStoredVisualTheme());
    const expState = getStoredExpeditionState();
    setBeaconColorOverride(getSelectedBeaconColor(expState));
  }, []);

  // Preload 100-Day Expedition level when launched from /app/expedition?expedition=N
  useEffect(() => {
    const rawExp = params.get("expedition");
    if (!rawExp) {
      setActiveExpedition(null);
      return;
    }
    const parsed = parseInt(rawExp, 10);
    if (isNaN(parsed) || parsed < 1 || parsed > 100) return;

    const lvl = getExpeditionLevel(parsed);
    setActiveExpedition(lvl);
    setVisualTheme(lvl.sceneId);
    setStoredVisualTheme(lvl.sceneId);
    setMinutes(lvl.durationMinutes);
    setIsCustomMode(true);
    setCustomMinutes(String(lvl.durationMinutes));
    setCycleMode("single");
    expeditionRecordedRef.current = null;
  }, [params, setMinutes, setCycleMode]);

  // Record 100-Day Expedition level completion when the session reaches complete
  useEffect(() => {
    if (stage !== "complete" || !activeExpedition) return;
    if (expeditionRecordedRef.current === activeExpedition.level) return;
    if (actualMinutesFocused < Math.max(5, Math.floor(activeExpedition.durationMinutes * 0.9))) {
      return;
    }

    expeditionRecordedRef.current = activeExpedition.level;
    const prev = getStoredExpeditionState();
    const { nextState, newlyUnlockedSkinId } = recordLevelCompletion(prev, {
      level: activeExpedition.level,
      actualMinutes: actualMinutesFocused,
      isChallengeMode: timerMode === "challenge",
    });

    if (nextState !== prev) {
      saveExpeditionState(nextState);
      void pushExpeditionToCloud(nextState);

      const stationDef = getMeridianStation(activeExpedition.level);
      if (stationDef.isLock || activeExpedition.level === 100) {
        meridianAudio.playSluiceBell(soundVolume);
      }

      const zeroPauseEarned =
        activeExpedition.twist === "zero_pause_bonus" &&
        expeditionPauseCountRef.current === 0;
      const tokensAwarded = zeroPauseEarned
        ? activeExpedition.bonusTokens * 2
        : activeExpedition.bonusTokens;

      awardXp(activeExpedition.rewardXp, "expedition");
      addTokens(tokensAwarded);
      bus.emit("pet:react", {
        message: `${stationDef.title} secured${timerMode === "challenge" ? " with Surveyor's Seal" : ""}. ${stationDef.cliffhanger}`,
      });
    }
  }, [stage, activeExpedition, actualMinutesFocused, timerMode, awardXp, addTokens]);

  const handleSelectVisualTheme = (nextTheme: VisualThemeId) => {
    setVisualTheme(nextTheme);
    setStoredVisualTheme(nextTheme);
  };

  // Sync audio: Meridian Weir leitmotif on Challenge climbs, Journey audio on regular timer journeys
  useEffect(() => {
    const activeJourney =
      stage === "session" && running && !muted && isJourneyTheme(visualTheme);

    if (activeExpedition && stage === "session" && running && !muted) {
      sound.stopAmbient();
      audioEngine.stop();
      journeyAudio.stop();
      meridianAudio.start(
        getMeridianStation(activeExpedition.level).act.id,
        activeExpedition.level,
        soundVolume
      );
    } else if (activeJourney && !activeExpedition) {
      meridianAudio.stop();
      sound.stopAmbient();
      audioEngine.stop();
      const themeCfg = JOURNEY_THEMES[visualTheme];
      void journeyAudio.play(visualTheme, themeCfg.audioTrackUrl, soundVolume);
    } else {
      journeyAudio.stop();
      meridianAudio.stop();
    }

    return () => {
      journeyAudio.stop();
      meridianAudio.stop();
    };
  }, [stage, running, muted, visualTheme, activeExpedition]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    journeyAudio.setVolume(soundVolume);
    meridianAudio.setVolume(soundVolume);
  }, [soundVolume]);

  const [selectedBg, setSelectedBg] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("focura.timer.bg") || "none";
    }
    return "none";
  });
  const [bgOpacity, setBgOpacity] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("focura.timer.bg_opacity");
      if (saved) return parseFloat(saved);
    }
    return 0.55;
  });
  const [onlyWhenRunning, setOnlyWhenRunning] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("focura.timer.bg_only_running") === "1";
    }
    return false;
  });

  const handleSelectBg = (id: string) => {
    setSelectedBg(id);
    if (typeof window !== "undefined") {
      localStorage.setItem("focura.timer.bg", id);
    }
  };

  const handleChangeBgOpacity = (val: number) => {
    setBgOpacity(val);
    if (typeof window !== "undefined") {
      localStorage.setItem("focura.timer.bg_opacity", String(val));
    }
  };

  const handleToggleOnlyWhenRunning = (val: boolean) => {
    setOnlyWhenRunning(val);
    if (typeof window !== "undefined") {
      localStorage.setItem("focura.timer.bg_only_running", val ? "1" : "0");
    }
  };

  // ⇄ Layout Side Swap (Default: Left = Thoughts/Spotify, Right = Clock with Major Size)
  const [layoutFlip, setLayoutFlip] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("focura.timer.layout_flip") === "1";
    }
    return false;
  });

  const toggleLayoutFlip = () => {
    setLayoutFlip((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        localStorage.setItem("focura.timer.layout_flip", next ? "1" : "0");
      }
      return next;
    });
  };

  // 🪟 Minimized Draggable Floating Tools State
  const [thoughtFloating, setThoughtFloating] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("focura.thought_floating") === "1";
    }
    return false;
  });

  const [spotifyFloating, setSpotifyFloating] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("focura.spotify_floating") === "1";
    }
    return false;
  });

  const toggleThoughtFloating = (val?: boolean) => {
    setThoughtFloating((prev) => {
      const next = typeof val === "boolean" ? val : !prev;
      if (typeof window !== "undefined") {
        localStorage.setItem("focura.thought_floating", next ? "1" : "0");
      }
      return next;
    });
  };

  const toggleSpotifyFloating = (val?: boolean) => {
    setSpotifyFloating((prev) => {
      const next = typeof val === "boolean" ? val : !prev;
      if (typeof window !== "undefined") {
        localStorage.setItem("focura.spotify_floating", next ? "1" : "0");
      }
      return next;
    });
  };

  const toggleBothToolsFloating = () => {
    const both = thoughtFloating && spotifyFloating;
    const next = !both;
    toggleThoughtFloating(next);
    toggleSpotifyFloating(next);
  };

  useEffect(() => {
    if (!showBreatherModal) return;
    const interval = setInterval(() => {
      setBreatherSecondsLeft((prev) => {
        if (prev <= 1) {
          setShowBreatherModal(false);
          setRunning(true);
          startSelectedSoundscape();
          bus.emit("timer:resume", {});
          bus.emit("pet:react", { message: "5m Breather complete! Mind reset, resuming focus 🌿" });
          return 300;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [showBreatherModal, setRunning, startSelectedSoundscape]);

  const activeTasks = tasks.filter((t) => !t.done);
  const task: Task | undefined = tasks.find((t) => t.id === taskId) ?? activeTasks[0];

  // Load URL task & saved soundscapes
  useEffect(() => {
    const fromUrl = params.get("task");
    if (fromUrl) setTaskId(fromUrl);

    async function fetchSounds() {
      const list = await audioEngine.loadCustomMixes();
      setCustomSoundscapes(list);
    }
    fetchSounds();

    // Load strict mode preference from local storage
    if (typeof window !== "undefined") {
      const savedStrict = localStorage.getItem("focura.strict_mode");
      if (savedStrict !== null) {
        setStrictMode(savedStrict === "1");
      }
    }
  }, [params, setTaskId]);

  // Distraction Watchdog Alert State
  const [distractionAlert, setDistractionAlert] = useState<{ appName: string } | null>(null);

  useEffect(() => {
    const electron = (window as unknown as { electronAPI?: {
      onDistractionDetected?: (cb: (data: { appName: string }) => void) => () => void;
    } }).electronAPI;

    if (electron?.onDistractionDetected) {
      const unsub = electron.onDistractionDetected((info) => {
        if (info?.appName) {
          setDistractionAlert({ appName: info.appName });
          setTimeout(() => setDistractionAlert(null), 12000);
        }
      });
      return () => { if (unsub) unsub(); };
    }
  }, []);

  const toggleStrictMode = () => {
    setStrictMode((prev) => {
      const next = !prev;
      localStorage.setItem("focura.strict_mode", next ? "1" : "0");
      return next;
    });
  };

  // Cooldown countdown when stop confirmation modal opens
  useEffect(() => {
    if (showStopConfirm && strictMode) {
      setCooldown(5);
      if (cooldownIntervalRef.current) clearInterval(cooldownIntervalRef.current);

      cooldownIntervalRef.current = setInterval(() => {
        setCooldown((prev) => {
          if (prev <= 1) {
            if (cooldownIntervalRef.current) clearInterval(cooldownIntervalRef.current);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      setCooldown(0);
      if (cooldownIntervalRef.current) clearInterval(cooldownIntervalRef.current);
    }

    return () => {
      if (cooldownIntervalRef.current) clearInterval(cooldownIntervalRef.current);
    };
  }, [showStopConfirm, strictMode]);

  // Keyboard shortcut: Space or Enter to launch focus session when in setup cockpit
  useEffect(() => {
    if (stage !== "setup") return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = (document.activeElement?.tagName || "").toLowerCase();
      if (activeTag === "input" || activeTag === "textarea" || activeTag === "select") {
        return;
      }

      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        begin();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [stage, begin]);

  // Only pre-fill minutes and handle autostart when explicitly launched via URL params (e.g. from task board)
  const initializedUrlRef = useRef<string | null>(null);

  useEffect(() => {
    const urlTaskId = params.get("task");
    const autostart = params.get("autostart");

    if (urlTaskId && initializedUrlRef.current !== urlTaskId) {
      initializedUrlRef.current = urlTaskId;
      setTaskId(urlTaskId);

      const matchingTask = tasks.find((t) => t.id === urlTaskId);
      if (matchingTask) {
        const targetMins = matchingTask.calibrated_estimate || matchingTask.estimated_minutes;
        if (targetMins && targetMins > 0) {
          setMinutes(targetMins);
          if (!currentLengths.includes(targetMins)) {
            setIsCustomMode(true);
            setCustomMinutes(String(targetMins));
          } else {
            setIsCustomMode(false);
          }
        }
      }

      if (
        (autostart === "true" || autostart === "1") &&
        stage === "setup" &&
        !running &&
        !autoStartedTasks.current.has(urlTaskId)
      ) {
        autoStartedTasks.current.add(urlTaskId);
        begin();
      }
    }
  }, [params, tasks, setTaskId, setMinutes, currentLengths, stage, running, begin]);

  const toggleOverlay = () => {
    const electron = (window as unknown as { electronAPI?: { toggleOverlay: () => void } }).electronAPI;
    if (electron?.toggleOverlay) {
      electron.toggleOverlay();
    } else {
      window.open(
        "/timer-popup",
        "focura-timer-popup",
        "width=260,height=84,resizable=no,scrollbars=no"
      );
    }
  };

  const handleCustomMinuteChange = (val: string) => {
    setCustomMinutes(val);
    const parsed = parseInt(val, 10);
    if (!isNaN(parsed) && parsed > 0 && parsed <= 360) {
      setMinutes(parsed);
    }
  };

  // Claim focus rewards + Guilt-Free Rest Token
  const focusXp = actualMinutesFocused >= 2 ? 10 + actualMinutesFocused : 0;
  // ADHD Rest Token: 1 min per 5 mins focused (20%), or 1 min per 10 mins in hardcore (10%)
  const earnRatio = isHardcoreChallenge ? 10 : 5;
  const earnedRestMinutes = Math.max(1, Math.floor(actualMinutesFocused / earnRatio));

  function claimRewards() {
    if (actualMinutesFocused >= 2) {
      const taskXp = task && taskCompletedChoice === true ? task.xp : 0;
      const totalAwarded = focusXp + taskXp;
      const reward = handleRewardRoll(totalAwarded, "timer", awardXp);
      const multipliedXp = Math.round(totalAwarded * reward.multiplier);

      awardXp(multipliedXp, "timer");

      // Auto-repay any outstanding emergency loan debt first
      if (repayLoanWithEarned) {
        const result = repayLoanWithEarned(earnedRestMinutes);
        setLastRepayment(result);
      } else {
        addTokens(earnedRestMinutes);
      }

      fireConfetti();

      if (task && taskCompletedChoice === true) {
        completeTask(task.id);
      }
      if (rating !== null && task) {
        rateDifficultyAfter(task.id, rating);
      }
    }
    setClaimed(true);
  }

  const activeBgOption = BACKGROUND_OPTIONS.find((b) => b.id === selectedBg);
  const showBgImage =
    Boolean(activeBgOption?.url) &&
    (!onlyWhenRunning || running);

  // ─────────────────────────────────────────────────────────────────────────────
  // RENDER UNIFIED TIMEPAGE (Setup, Session, Complete with Focus Atmosphere)
  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <div className="relative min-h-[calc(100vh-42px-3.5rem)] max-w-5xl xl:max-w-6xl w-full mx-auto flex flex-col justify-between py-2 select-none z-10">
      {/* ── IMMERSIVE FOCUS ATMOSPHERE WALLPAPER ── */}
      {showBgImage && activeBgOption?.url && (
        <div
          className="fixed inset-0 pointer-events-none z-[-1] transition-all duration-700 bg-cover bg-center"
          style={{
            backgroundImage: `url('${activeBgOption.url}')`,
          }}
        >
          {/* Darkness dimming mask for razor-sharp legibility */}
          <div
            className="absolute inset-0 bg-[#161A14] transition-opacity duration-500"
            style={{ opacity: 1 - bgOpacity }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#161A14] via-transparent to-[#161A14]/80" />
        </div>
      )}

      {/* ── STAGE 1: SETUP COCKPIT ── */}
      {stage === "setup" && (
        <TimerSetupView
          timerMode={timerMode}
          setTimerMode={setTimerMode}
          isHardcoreChallenge={isHardcoreChallenge}
          setIsHardcoreChallenge={setIsHardcoreChallenge}
          selectedBg={selectedBg}
          onSelectBg={handleSelectBg}
          bgOpacity={bgOpacity}
          onChangeBgOpacity={handleChangeBgOpacity}
          onlyWhenRunning={onlyWhenRunning}
          onToggleOnlyWhenRunning={handleToggleOnlyWhenRunning}
          strictMode={strictMode}
          onToggleStrictMode={toggleStrictMode}
          task={task}
          taskId={taskId}
          setTaskId={setTaskId}
          activeTasks={activeTasks}
          onAddTask={(title) => {
            const created = addTask({
              title,
              priority: "medium",
              energy: isGentleMode ? "low" : "medium",
            });
            setTaskId(created.id);
          }}
          onOpenRescueModal={() => setShowRescueModal(true)}
          isGentleMode={isGentleMode}
          setupTimingMode={setupTimingMode}
          setSetupTimingMode={setSetupTimingMode}
          cycleMode={cycleMode}
          setCycleMode={setCycleMode}
          currentLengths={currentLengths}
          minutes={minutes}
          setMinutes={setMinutes}
          isCustomMode={isCustomMode}
          setIsCustomMode={setIsCustomMode}
          setIsRescueMode={setIsRescueMode}
          ghostMode={ghostMode}
          setGhostMode={setGhostMode}
          ghostLabel={ghostLabel}
          selectedSoundscapeId={selectedSoundscapeId}
          setSelectedSoundscapeId={setSelectedSoundscapeId}
          customSoundscapes={customSoundscapes}
          muted={muted}
          setMuted={setMuted}
          soundVolume={soundVolume}
          setSoundVolume={setSoundVolume}
          visualTheme={visualTheme}
          onSelectVisualTheme={handleSelectVisualTheme}
          onBegin={begin}
        />
      )}

      {/* ── STAGE 2: SESSION & ENTRANCE ── */}
      {(stage === "session" || stage === "entrance") && (
        <div className="flex-1 w-full flex flex-col justify-between py-2 relative">
          {/* Dedicated Meridian Weir Canvas for 100-Day Challenge Climbs */}
          {stage === "session" && activeExpedition && (
            <ChallengeCanvas
              station={getMeridianStation(activeExpedition.level)}
              progressPct={isBreakMode ? (breakElapsed / breakDuration) * 100 : progress}
              remainingSeconds={isBreakMode ? breakDuration - breakElapsed : remaining}
              running={running}
              muted={muted}
              isCrownRun={timerMode === "challenge"}
              beaconColor={beaconColorOverride}
              onTogglePlay={() => {
                const next = !running;
                setRunning(next);
                if (next) {
                  bus.emit("timer:resume", {});
                } else {
                  bus.emit("timer:pause", {});
                  sound.stopAmbient();
                  audioEngine.stop();
                  meridianAudio.stop();
                }
              }}
              onRetreat={() => {
                if (elapsed > 0 && elapsed < duration) {
                  setWasRunningBeforeConfirm(running);
                  setRunning(false);
                  sound.stopAmbient();
                  audioEngine.stop();
                  meridianAudio.stop();
                  setShowStopConfirm(true);
                } else {
                  transitionToComplete(elapsed);
                }
              }}
              onToggleMute={toggleMute}
            />
          )}

          {/* Full-Canvas Journey Mode (regular Focus Timer visual journeys stay untouched!) */}
          {stage === "session" && !activeExpedition && isJourneyTheme(visualTheme) && (
            <JourneyCanvas
              themeId={visualTheme}
              onChangeTheme={handleSelectVisualTheme}
              progressPct={isBreakMode ? (breakElapsed / breakDuration) * 100 : progress}
              remainingSeconds={isBreakMode ? breakDuration - breakElapsed : remaining}
              plannedMinutes={minutes}
              running={running}
              isBreakMode={isBreakMode}
              isMultiCycle={cycleMode !== "single"}
              completedCycles={breakCycleCount}
              isChallengeMode={timerMode === "challenge"}
              muted={muted}
              beaconColorOverride={beaconColorOverride}
              onTogglePlay={() => {
                const next = !running;
                setRunning(next);
                if (next) {
                  bus.emit("timer:resume", {});
                } else {
                  bus.emit("timer:pause", {});
                  sound.stopAmbient();
                  audioEngine.stop();
                  journeyAudio.stop();
                }
              }}
              onStop={() => {
                if (isBreakMode) {
                  skipBreak();
                } else if (elapsed > 0 && elapsed < duration) {
                  setWasRunningBeforeConfirm(running);
                  setRunning(false);
                  sound.stopAmbient();
                  audioEngine.stop();
                  journeyAudio.stop();
                  setShowStopConfirm(true);
                } else {
                  transitionToComplete(elapsed);
                }
              }}
              onToggleMute={toggleMute}
            />
          )}

          {/* Top: Active Focus Target Bar */}
          <div className="w-full bg-[#1F241C]/90 backdrop-blur-md border border-[#2F372B] rounded-xl px-4 py-2.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className={`w-2 h-2 rounded-full shrink-0 ${isBreakMode ? "bg-[#98A869]" : "bg-[#A794C8]"}`} />
              <div className="truncate">
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#848F7F] block">
                  {isBreakMode ? "Rest Interval" : "Locked Focus Target"}
                </span>
                <p className="text-xs font-semibold text-[#ECEFE8] truncate">
                  {isBreakMode ? "Recharge & Hydrate" : (task?.title ?? "Free Focus Session")}
                  {!isBreakMode && task?.subtasks && task.subtasks.find((s) => !s.done) && (
                    <span className="text-[#D6C7EB] font-normal ml-2 font-mono text-[11px]">
                      → Next: {task.subtasks.find((s) => !s.done)?.text}
                    </span>
                  )}
                  {timerMode === "challenge" && !isBreakMode && (
                    <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[rgba(212,132,106,0.14)] text-[#D4846A] border border-[#D4846A]/35 ml-2">
                      {isHardcoreChallenge ? "Hardcore" : "Challenge"}
                    </span>
                  )}
                </p>
              </div>
            </div>

            {/* Quick Actions: Atmosphere, Swap Layout, Popout HUD, Minimize Tools, Hide Sidebar */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 ml-3">
              <BackgroundSelector
                selectedBg={selectedBg}
                onSelectBg={handleSelectBg}
                bgOpacity={bgOpacity}
                onChangeOpacity={handleChangeBgOpacity}
                onlyWhenRunning={onlyWhenRunning}
                onToggleOnlyWhenRunning={handleToggleOnlyWhenRunning}
              />

              {/* Minimize / Float Tools Toggle */}
              <button
                type="button"
                onClick={toggleBothToolsFloating}
                title={thoughtFloating && spotifyFloating ? "Dock Tools back into sidebar" : "Minimize Tools to floating draggable icons"}
                className={`h-8 flex items-center gap-1.5 px-2.5 rounded-lg border text-xs font-medium transition ${
                  thoughtFloating && spotifyFloating
                    ? "bg-[rgba(167,148,200,0.14)] border-[#A794C8]/40 text-[#D6C7EB] hover:bg-[rgba(167,148,200,0.22)]"
                    : "bg-[#282F24]/50 hover:bg-[#282F24] border-[#2F372B] text-[#B4BDB0] hover:text-[#ECEFE8]"
                }`}
              >
                {thoughtFloating && spotifyFloating ? (
                  <>
                    <IconArrowsMaximize size={13} className="text-[#A794C8]" />
                    <span className="hidden sm:inline text-[11px]">Dock</span>
                  </>
                ) : (
                  <>
                    <IconArrowsMinimize size={13} className="text-[#5C728E]" />
                    <span className="hidden sm:inline text-[11px]">Float</span>
                  </>
                )}
              </button>

              {/* Toggle App Sidebar (Zen Fullscreen) */}
              <button
                type="button"
                onClick={() => bus.emit("sidebar:toggle", {})}
                title="Toggle App Navigation Sidebar (Zen Mode)"
                className="h-8 flex items-center gap-1.5 px-2.5 rounded-lg bg-[#282F24]/50 hover:bg-[#282F24] border border-[#2F372B] text-[#B4BDB0] hover:text-[#ECEFE8] text-[11px] font-medium transition"
              >
                <IconLayoutSidebarLeftCollapse size={13} className="text-[#C8AE7D]" />
                <span className="hidden sm:inline text-[11px]">Zen</span>
              </button>

              {/* Swap Column Layout (only shown when tools are docked) */}
              {(!thoughtFloating || !spotifyFloating) && (
                <button
                  type="button"
                  onClick={toggleLayoutFlip}
                  title={layoutFlip ? "Swap: Clock on Right, Tools on Left" : "Swap: Clock on Left, Tools on Right"}
                  className="h-8 hidden md:flex items-center gap-1.5 px-2.5 rounded-lg bg-[#282F24]/50 hover:bg-[#282F24] border border-[#2F372B] text-[#B4BDB0] hover:text-[#ECEFE8] text-[11px] font-medium transition"
                >
                  <IconArrowsExchange size={13} className="text-[#5C728E]" />
                  <span className="text-[11px]">Swap</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => handleSelectVisualTheme("alpine")}
                title="Switch to Full-Canvas Journey Mode"
                className="h-8 flex items-center gap-1.5 px-2.5 rounded-lg bg-[#282F24]/50 hover:bg-[#282F24] border border-[#2F372B] text-[#B4BDB0] hover:text-[#ECEFE8] text-[11px] font-medium transition shrink-0"
              >
                <IconCompass size={13} className="text-[#E8B968]" />
                <span className="hidden sm:inline text-[11px]">Journey</span>
              </button>

              <button
                type="button"
                onClick={toggleOverlay}
                title="Pop out Floating Desktop HUD (Ctrl+Shift+F)"
                className="h-8 flex items-center gap-1.5 px-2.5 rounded-lg bg-[#282F24]/50 hover:bg-[#282F24] border border-[#2F372B] text-[#B4BDB0] hover:text-[#ECEFE8] text-[11px] font-medium transition shrink-0"
              >
                <IconAppWindow size={13} className="text-[#A794C8]" />
                <span className="text-[11px]">HUD</span>
              </button>
            </div>
          </div>

          {/* Active 3-Minute Rescue Sprint Banner */}
          {isRescueMode && !isBreakMode && (
            <div className="w-full mt-2 rounded-xl border border-[#C8AE7D]/35 bg-[rgba(200,174,125,0.10)] px-3.5 py-2.5 backdrop-blur-md flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <IconBolt size={18} className="text-[#C8AE7D] shrink-0" />
                <div className="text-left truncate">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-[#C8AE7D] font-bold">
                      Rescue Sprint Active (180s)
                    </span>
                    <span className="text-[10px] text-[#848F7F]">• 100% permission to quit after</span>
                  </div>
                  <p className="text-xs font-semibold text-[#ECEFE8] truncate mt-0.5">
                    Micro-Step: <span className="text-[#C8AE7D] font-medium">&ldquo;{rescueMicroGoal || "Just take one small step"}&rdquo;</span>
                  </p>
                </div>
              </div>
              <div className="shrink-0 flex items-center gap-1.5 pl-3">
                <Mascot size={28} state="focus" />
              </div>
            </div>
          )}

          {/* Watchdog Intervention Banner */}
          {distractionAlert && (
            <div className="w-full mt-2 rounded-xl border border-[#D4846A]/40 bg-[rgba(212,132,106,0.12)] px-3.5 py-2.5 backdrop-blur-md flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <IconShieldLock size={17} className="text-[#D4846A] shrink-0" />
                <div className="text-left truncate">
                  <p className="text-xs font-semibold text-[#D4846A] font-display truncate">
                    Mona noticed {distractionAlert.appName} is running
                  </p>
                  <p className="text-[11px] text-[#B4BDB0] font-sans truncate">
                    Stay with your task: {task?.title || "Focus block"}.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setDistractionAlert(null)}
                className="text-[10px] text-[#D4846A] hover:text-[#ECEFE8] px-2 py-1 rounded bg-[rgba(212,132,106,0.18)] hover:bg-[rgba(212,132,106,0.28)] font-mono shrink-0 ml-2"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* ── 2-COLUMN MAIN FOCUS ARENA ── */}
          <div
            className={`w-full flex-1 flex flex-col lg:flex-row items-center justify-between gap-6 my-auto py-3 ${
              layoutFlip ? "lg:flex-row-reverse" : ""
            }`}
          >
            {/* ── REDUCED SIZE TOOLS (Shown when either tool is docked) ── */}
            {(!thoughtFloating || !spotifyFloating) && (
              <div className="w-full lg:w-[320px] xl:w-[350px] flex flex-col gap-3 shrink-0 order-2 lg:order-1 animate-fade-in">
                {!isBreakMode && !thoughtFloating && (
                  <WorkingMemoryScratchpad
                    taskTitle={task?.title}
                    taskId={task?.id}
                    compact
                    onMinimize={() => toggleThoughtFloating(true)}
                  />
                )}

                {!spotifyFloating && (
                  <SpotifyFocusPlayer
                    running={running}
                    stage={stage}
                    isBreakMode={isBreakMode}
                    compact
                    onMinimize={() => toggleSpotifyFloating(true)}
                  />
                )}
              </div>
            )}

            {/* ── MAJOR SIZE CLOCK RING & COCKPIT CONTROLS ── */}
            <div
              className={`flex-1 w-full flex flex-col items-center justify-center gap-5 order-1 lg:order-2 transition-all ${
                thoughtFloating && spotifyFloating ? "max-w-2xl mx-auto" : ""
              }`}
            >
              {/* Major Size Hero Clock Ring (size 390 when floating, size 350 when docked) */}
              <div className="py-2">
                <ClockRing
                  progress={isBreakMode ? (breakElapsed / breakDuration) * 100 : progress}
                  remaining={isBreakMode ? breakDuration - breakElapsed : remaining}
                  running={running}
                  isBreakMode={isBreakMode}
                  phaseName={isBreakMode ? `Break Interval (${breakCycleCount + 1})` : phase.name}
                  phaseGlow={isBreakMode ? "#98A869" : phase.glow}
                  size={thoughtFloating && spotifyFloating ? 390 : 350}
                  ghostActive={ghostMode !== "off"}
                  ghostProgressPct={ghostProgressPct}
                  ghostDeltaSec={ghostDeltaSec}
                  flowCombo={flowCombo}
                  onTogglePlay={() => {
                    const next = !running;
                    setRunning(next);
                    if (next) {
                      bus.emit("timer:resume", {});
                      startSelectedSoundscape();
                    } else {
                      bus.emit("timer:pause", {});
                      sound.stopAmbient();
                      audioEngine.stop();
                    }
                  }}
                />
              </div>

              {/* Bottom: Cockpit Controls */}
              <div className="bg-[#1F241C]/90 backdrop-blur-md border border-[#2F372B] px-6 py-2.5 rounded-full flex items-center gap-5">
                {/* Stop / Reset */}
                <button
                  onClick={() => {
                    if (isBreakMode) {
                      skipBreak();
                    } else if (elapsed > 0 && elapsed < duration) {
                      setWasRunningBeforeConfirm(running);
                      setRunning(false);
                      sound.stopAmbient();
                      audioEngine.stop();
                      setShowStopConfirm(true);
                    } else {
                      transitionToComplete(elapsed);
                    }
                  }}
                  title={isBreakMode ? "Skip Rest Interval" : "End Focus Session"}
                  className="w-9 h-9 rounded-full bg-[#282F24]/60 hover:bg-[rgba(212,132,106,0.16)] text-[#B4BDB0] hover:text-[#D4846A] border border-[#2F372B] flex items-center justify-center transition"
                >
                  <IconPlayerStop size={15} />
                </button>

                {/* Primary Play/Pause Toggle */}
                <button
                  onClick={() => {
                    const next = !running;
                    setRunning(next);
                    if (isBreakMode) {
                      if (next && !muted) {
                        const breakPreset = BUILT_IN_PRESETS.find((p) => p.id === "adhd-calm");
                        if (breakPreset) audioEngine.playMix(breakPreset.volumes, "break-calm");
                      } else {
                        audioEngine.stop();
                      }
                    } else {
                      if (next) {
                        bus.emit("timer:resume", {});
                        startSelectedSoundscape();
                      } else {
                        bus.emit("timer:pause", {});
                        sound.stopAmbient();
                        audioEngine.stop();
                      }
                    }
                  }}
                  title={running ? "Pause (Ctrl+Shift+Space)" : "Resume (Ctrl+Shift+Space)"}
                  className={`w-12 h-12 rounded-full flex items-center justify-center text-[#161A14] transition-transform active:scale-95 ${
                    isBreakMode
                      ? "bg-[#98A869] hover:bg-[#98A869]/90"
                      : "bg-[#A794C8] hover:bg-[#B8A6D9]"
                  }`}
                >
                  {running ? (
                    <IconPlayerPause size={20} className="fill-current" />
                  ) : (
                    <IconPlayerPlay size={20} className="fill-current ml-0.5" />
                  )}
                </button>

                {/* Soundscape Volume & Mute Controller */}
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#282F24]/60 hover:bg-[#282F24] border border-[#2F372B] transition">
                  <button
                    type="button"
                    onClick={toggleMute}
                    title={muted ? "Unmute Soundscape" : "Mute Soundscape"}
                    className="text-[#B4BDB0] hover:text-[#ECEFE8] transition flex items-center justify-center p-0.5"
                  >
                    {muted || soundVolume === 0 ? (
                      <IconVolumeOff size={15} className="text-[#848F7F]" />
                    ) : (
                      <IconVolume size={15} className="text-[#A794C8]" />
                    )}
                  </button>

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
                    className="w-16 sm:w-20 h-1.5 accent-[#A794C8] bg-[#161A14] rounded-lg cursor-pointer transition-all"
                    title="Decrease or Increase Soundscape Volume"
                  />

                  <span className="font-mono text-[10px] text-[#B4BDB0] min-w-[28px] text-right select-none tabular-nums">
                    {muted ? "0%" : `${Math.round(soundVolume * 100)}%`}
                  </span>
                </div>

                {/* Quick 5m Guided Breather Button */}
                <button
                  onClick={() => {
                    setRunning(false);
                    sound.stopAmbient();
                    audioEngine.stop();
                    setBreatherSecondsLeft(300);
                    setShowBreatherModal(true);
                  }}
                  title="Take a 5-Minute Guided Breathing Break (Timer Pauses Without Restarting)"
                  className="w-9 h-9 rounded-full bg-[rgba(152,168,105,0.10)] hover:bg-[rgba(152,168,105,0.18)] text-[#98A869] border border-[#98A869]/30 flex items-center justify-center transition active:scale-95"
                >
                  <IconCoffee size={15} />
                </button>
              </div>

              {/* In-Session Progressive Momentum Ladder Extender */}
              {!isBreakMode && (
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <span className="text-[10px] font-mono text-[#848F7F] uppercase tracking-wider flex items-center gap-1">
                    <IconRocket size={11} className="text-[#5C728E]" /> Momentum Ladder:
                  </span>
                  {minutes < 25 && (
                    <button
                      type="button"
                      onClick={() => extendSession(25 - minutes)}
                      className="px-2.5 py-1 rounded-full text-[11px] font-mono font-bold bg-[rgba(92,114,142,0.14)] hover:bg-[rgba(92,114,142,0.22)] text-[#98A869] border border-[#5C728E]/35 transition active:scale-95"
                      title="Extend session to 25m Focus Block"
                    >
                      +Extend to 25m
                    </button>
                  )}
                  {minutes >= 25 && minutes < 60 && (
                    <button
                      type="button"
                      onClick={() => extendSession(60 - minutes)}
                      className="px-2.5 py-1 rounded-full text-[11px] font-mono font-bold bg-[rgba(167,148,200,0.12)] hover:bg-[rgba(167,148,200,0.20)] text-[#D6C7EB] border border-[#A794C8]/35 transition active:scale-95"
                      title="Extend session to 60m (1 hr) Deep Work"
                    >
                      +Extend to 60m (1h)
                    </button>
                  )}
                  {minutes >= 60 && minutes < 120 && (
                    <button
                      type="button"
                      onClick={() => extendSession(120 - minutes)}
                      className="px-2.5 py-1 rounded-full text-[11px] font-mono font-bold bg-[rgba(167,148,200,0.12)] hover:bg-[rgba(167,148,200,0.20)] text-[#D6C7EB] border border-[#8E7AA6]/40 transition active:scale-95"
                      title="Extend session to 120m (2 hr) Flow State"
                    >
                      +Extend to 120m (2h)
                    </button>
                  )}
                  {minutes >= 120 && minutes < 180 && (
                    <button
                      type="button"
                      onClick={() => extendSession(180 - minutes)}
                      className="px-2.5 py-1 rounded-full text-[11px] font-mono font-bold bg-[rgba(200,174,125,0.12)] hover:bg-[rgba(200,174,125,0.20)] text-[#C8AE7D] border border-[#C8AE7D]/35 transition active:scale-95"
                      title="Extend session to 180m (3 hr) Deep Flow"
                    >
                      +Extend to 180m (3h)
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* ── STRICT DISCIPLINE COOLDOWN MODAL (Anti-Impulse Reflection Barrier) ── */}
          <Modal
            open={showStopConfirm}
            className="space-y-4 text-center"
          >
            <div className="w-12 h-12 rounded-full bg-[rgba(167,148,200,0.12)] border border-[#A794C8]/30 text-[#A794C8] flex items-center justify-center mx-auto text-xl font-bold tabular-nums">
              {cooldown > 0 ? cooldown : <IconShieldLock size={22} />}
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-display font-bold text-[#ECEFE8]">
                {cooldown > 0 ? "Pause for a Breath" : "Reflection Barrier"}
              </h3>
              <p className="text-xs text-[#B4BDB0] leading-relaxed max-w-sm mx-auto">
                {cooldown > 0
                  ? `Pausing for ${cooldown} seconds to interrupt impulsive task abandonment. Breathe in, breathe out.`
                  : "ADHD dopamine dips often trigger an urge to quit. Are you genuinely blocked, or is this impulsive friction?"}
              </p>
            </div>

            <div className="space-y-2 pt-2">
              <Button
                variant="primary"
                className="w-full font-display"
                onClick={() => {
                  setShowStopConfirm(false);
                  if (wasRunningBeforeConfirm) {
                    setRunning(true);
                    startSelectedSoundscape();
                  }
                }}
              >
                <IconSparkles size={15} />
                <span>Stay the Course (Resume Focus)</span>
              </Button>

              <Button
                variant="secondary"
                className="w-full bg-[rgba(152,168,105,0.12)] hover:bg-[rgba(152,168,105,0.20)] border-[#98A869]/35 text-[#98A869]"
                onClick={() => {
                  setShowStopConfirm(false);
                  setRunning(false);
                  sound.stopAmbient();
                  audioEngine.stop();
                  setBreatherSecondsLeft(300);
                  setShowBreatherModal(true);
                }}
              >
                <IconCoffee size={15} />
                <span>Take a Structured 5m Breather</span>
              </Button>

              <Button
                variant="danger"
                className="w-full"
                disabled={cooldown > 0}
                onClick={() => {
                  setShowStopConfirm(false);
                  abortSession();
                }}
              >
                {cooldown > 0 ? `Abandoning locked for ${cooldown}s...` : "Abandon Focus Block"}
              </Button>
            </div>
          </Modal>

          {/* ── 5-MINUTE GUIDED BREATHING OVERLAY (DOES NOT RESTART TIMER) ── */}
          {showBreatherModal && (() => {
            const cycleSec = (300 - breatherSecondsLeft) % 16;
            let phaseText = "Inhale slowly";
            let phaseSub = "Deep through nose";
            let scaleClass = "scale-125 duration-[4000ms]";
            let glowColor = "rgba(152, 168, 105, 0.35)"; // sage

            if (cycleSec < 4) {
              phaseText = "Inhale";
              phaseSub = "Expand chest & belly";
              scaleClass = "scale-125 duration-[4000ms]";
              glowColor = "rgba(92, 114, 142, 0.45)"; // slate
            } else if (cycleSec < 8) {
              phaseText = "Hold";
              phaseSub = "Gentle stillness";
              scaleClass = "scale-125 duration-[1000ms]";
              glowColor = "rgba(167, 148, 200, 0.42)"; // lavender
            } else if (cycleSec < 12) {
              phaseText = "Exhale";
              phaseSub = "Slowly through mouth";
              scaleClass = "scale-90 duration-[4000ms]";
              glowColor = "rgba(152, 168, 105, 0.42)"; // sage
            } else {
              phaseText = "Rest";
              phaseSub = "Calm empty state";
              scaleClass = "scale-90 duration-[1000ms]";
              glowColor = "rgba(200, 174, 125, 0.35)"; // sand
            }

            const m = Math.floor(breatherSecondsLeft / 60);
            const s = breatherSecondsLeft % 60;
            const timeStr = `${m}:${String(s).padStart(2, "0")}`;

            return (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#161A14]/90 backdrop-blur-xl p-4 select-none animate-fade-in">
                <div className="w-full max-w-sm rounded-3xl bg-[#1F241C] border border-[#3E4839] p-6 flex flex-col items-center text-center relative overflow-hidden">
                  {/* Subtle Background Glow */}
                  <div
                    className="absolute -top-16 -left-16 w-48 h-48 rounded-full blur-3xl pointer-events-none transition-colors duration-1000"
                    style={{ backgroundColor: glowColor }}
                  />

                  {/* Header */}
                  <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#98A869] mb-1">
                    5-Minute Mindful Breather
                  </span>
                  <p className="text-xs text-[#B4BDB0] mb-5">
                    Focus is paused. Your session will resume automatically in{" "}
                    <span className="font-mono font-bold text-[#ECEFE8] tabular-nums">{timeStr}</span>.
                  </p>

                  {/* Animated Breathing Orb in Center */}
                  <div className="relative w-48 h-48 flex items-center justify-center my-4">
                    {/* Outer Breathing Rings */}
                    <div
                      className={`absolute inset-0 rounded-full border border-[#98A869]/25 transition-transform ease-in-out ${scaleClass}`}
                      style={{ boxShadow: `0 0 35px ${glowColor}` }}
                    />
                    <div
                      className={`absolute inset-4 rounded-full border border-[#5C728E]/30 transition-transform ease-in-out ${scaleClass}`}
                    />

                    {/* Core Breathing Sphere */}
                    <div
                      className={`w-32 h-32 rounded-full flex flex-col items-center justify-center text-[#ECEFE8] transition-all ease-in-out ${scaleClass}`}
                      style={{
                        background:
                          "radial-gradient(circle at 40% 40%, rgba(92, 114, 142, 0.28) 0%, rgba(152, 168, 105, 0.18) 70%, rgba(22, 26, 20, 0.95) 100%)",
                        border: "1.5px solid #3E4839",
                      }}
                    >
                      <span className="text-lg font-display font-semibold tracking-wide leading-tight">
                        {phaseText}
                      </span>
                      <span className="text-[10px] text-[#B4BDB0] font-medium tracking-tight mt-0.5">
                        {phaseSub}
                      </span>
                      <span className="text-[9px] font-mono text-[#98A869] font-bold mt-1 tabular-nums">
                        {(cycleSec % 4) + 1}s / 4s
                      </span>
                    </div>
                  </div>

                  {/* Countdown Readout */}
                  <div className="my-2">
                    <span className="text-2xl font-bold font-mono tracking-tight text-[#ECEFE8] tabular-nums">
                      {timeStr}
                    </span>
                  </div>

                  {/* Resume Early Button */}
                  <button
                    type="button"
                    onClick={() => {
                      setShowBreatherModal(false);
                      setRunning(true);
                      startSelectedSoundscape();
                      bus.emit("timer:resume", {});
                    }}
                    className="w-full mt-4 py-2.5 rounded-xl bg-[#98A869] hover:bg-[#98A869]/90 text-[#161A14] font-display font-bold text-xs transition active:scale-95 flex items-center justify-center gap-2"
                  >
                    <span>Ready Now — Resume Focus</span>
                  </button>
                </div>
              </div>
            );
          })()}

          {/* ── DRAGGABLE FLOATING TOOL: THOUGHT CAPTURE ── */}
          {thoughtFloating && (
            <DraggableFloatingWidget
              id="thought"
              label="Stray Thoughts"
              icon={<IconBrain size={20} className="text-[#A794C8]" />}
              glowColor="rgba(167, 148, 200, 0.35)"
              borderColor="rgba(167, 148, 200, 0.4)"
              defaultPosition={{ x: 24, y: 140 }}
              onDock={() => toggleThoughtFloating(false)}
            >
              <WorkingMemoryScratchpad
                taskTitle={task?.title}
                taskId={task?.id}
                compact
              />
            </DraggableFloatingWidget>
          )}

          {/* ── DRAGGABLE FLOATING TOOL: SPOTIFY FOCUS SYNC ── */}
          {spotifyFloating && (
            <DraggableFloatingWidget
              id="spotify"
              label="Spotify Sync"
              icon={<IconBrandSpotify size={20} className="text-[#98A869]" />}
              glowColor="rgba(152, 168, 105, 0.35)"
              borderColor="rgba(152, 168, 105, 0.4)"
              defaultPosition={{ x: 24, y: 204 }}
              activePulse={running && stage === "session" && !isBreakMode}
              onDock={() => toggleSpotifyFloating(false)}
            >
              <SpotifyFocusPlayer
                running={running}
                stage={stage}
                isBreakMode={isBreakMode}
                compact
              />
            </DraggableFloatingWidget>
          )}
        </div>
      )}

      {/* ── STAGE 3: COMPLETE REWARD SHOWCASE ── */}
      {stage === "complete" && (
        <TimerCompleteView
          focusXp={focusXp}
          earnedRestMinutes={earnedRestMinutes}
          isHardcoreChallenge={isHardcoreChallenge}
          lastRepayment={lastRepayment}
          lastGhostResult={lastGhostResult}
          task={task}
          actualMinutesFocused={actualMinutesFocused}
          claimed={claimed}
          taskCompletedChoice={taskCompletedChoice}
          setTaskCompletedChoice={setTaskCompletedChoice}
          onExtendSession={extendSession}
          onClaimRewards={claimRewards}
          onReset={reset}
        />
      )}

      {/* ── ⚡ 3-MINUTE RESCUE SPRINT MODALS ── */}
      <RescueSprintModal
        isOpen={showRescueModal}
        onClose={() => setShowRescueModal(false)}
      />
      <RescueMomentumModal />

      {/* ── ⚔️ CHALLENGE MODE PAUSE DEFENSE MODAL ── */}
      <ChallengePauseModal />

      {/* ── 🧘 BREAK RE-ENTRY RUNWAY OVERLAY ── */}
      <BreakRunwayOverlay
        open={isBreakMode}
        breakRemaining={breakDuration - breakElapsed}
        taskTitle={task?.title}
        onGlideBack={glideBackToFocus}
        onExtendBreak={extendBreak}
        onLaunchRescue={() => setShowRescueModal(true)}
      />
    </div>
  );
}
