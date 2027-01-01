"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  BEACON_SKINS,
  EXPEDITION_BIOMES,
  getAllExpeditionLevels,
  getExpeditionLevel,
  type ExpeditionLevel,
} from "@/lib/expedition/levels";
import {
  canClimbLevelToday,
  countCrowns,
  getStoredExpeditionState,
  hasClearedToday,
  pushExpeditionToCloud,
  saveExpeditionState,
  syncExpeditionFromCloud,
  type ExpeditionState,
} from "@/lib/expedition/state";
import { formatDurationHrMin, getLocalDateKey } from "@/lib/sessions";
import ExpeditionFogMap from "@/components/expedition/ExpeditionFogMap";
import {
  IconCheck,
  IconCrown,
  IconLayoutGrid,
  IconLock,
  IconMap,
  IconMountain,
  IconPlayerPlay,
  IconSparkles,
} from "@tabler/icons-react";

export default function ExpeditionPage() {
  const router = useRouter();
  const [state, setState] = useState<ExpeditionState | null>(null);
  const [selectedLevel, setSelectedLevel] = useState<ExpeditionLevel | null>(null);
  const [activeTab, setActiveTab] = useState<"map" | "levels">("map");

  useEffect(() => {
    const loaded = getStoredExpeditionState();
    setState(loaded);
    if (loaded.currentLevel <= 100) {
      setSelectedLevel(getExpeditionLevel(loaded.currentLevel));
    }

    let active = true;
    void syncExpeditionFromCloud().then((merged) => {
      if (!active) return;
      setState(merged);
      if (merged.currentLevel <= 100) {
        setSelectedLevel(getExpeditionLevel(merged.currentLevel));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const allLevels = useMemo(() => getAllExpeditionLevels(), []);
  const todayKey = getLocalDateKey();

  if (!state) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="h-7 w-7 rounded-full border-2 border-[#A794C8]/30 border-t-[#A794C8] animate-spin" />
      </div>
    );
  }

  const clearedToday = hasClearedToday(state, todayKey);
  const clearedCount = Object.keys(state.completed).length;
  const crownCount = countCrowns(state);
  const allComplete = state.currentLevel > 100;
  const activeLevelDef = allComplete ? null : getExpeditionLevel(state.currentLevel);
  const heroBiome = activeLevelDef ? activeLevelDef.biome : EXPEDITION_BIOMES[EXPEDITION_BIOMES.length - 1];
  const progressPct = Math.round((clearedCount / 100) * 100);

  const handleSelectBeacon = (skinId: string) => {
    if (!state.unlockedSkinIds.includes(skinId)) return;
    const next: ExpeditionState = { ...state, selectedBeaconSkinId: skinId };
    setState(next);
    saveExpeditionState(next);
    void pushExpeditionToCloud(next);
  };

  const handleStartClimb = (level: number) => {
    router.push(`/app/timer?expedition=${level}`);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5 pb-16 select-none">
      {/* Cinematic Biome Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#0F1418] shadow-[0_18px_48px_rgba(0,0,0,0.45)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={heroBiome.imagePath}
          alt={heroBiome.name}
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0C1115]/95 via-[#0C1115]/78 to-[#0C1115]/35" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0C1115]/92 via-transparent to-[#0C1115]/40" />

        <div className="relative p-6 sm:p-8 flex flex-col gap-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2.5 max-w-xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/35 backdrop-blur-md px-3 py-1">
                <IconMountain size={13} style={{ color: heroBiome.accentColor }} />
                <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#ECEFE8]">
                  100-Day Challenge · {heroBiome.name}
                </span>
              </div>

              <h1 className="text-3xl sm:text-4xl font-display font-semibold text-[#ECEFE8] tracking-[-0.025em] leading-tight">
                {allComplete
                  ? "Grand Summit Complete"
                  : `Level ${state.currentLevel}`}
                {!allComplete && activeLevelDef && (
                  <span className="text-[#D2D8CD]/75 font-light">
                    {" "}
                    — {activeLevelDef.title}
                  </span>
                )}
              </h1>

              <p className="text-[13px] text-[#B4BDB0] leading-relaxed">
                Push back the fog one camp per day. Camps are permanent—missing a day never resets your journey.
              </p>
            </div>

            <div className="flex flex-col items-start md:items-end gap-3 shrink-0">
              <div className="flex items-center gap-2 text-[11px] font-mono">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F2C679]/35 bg-black/45 backdrop-blur-md px-3 py-1 text-[#F2C679]">
                  <IconCrown size={13} />
                  {crownCount} {crownCount === 1 ? "Crown" : "Crowns"}
                </span>
                <span className="rounded-full border border-white/15 bg-black/45 backdrop-blur-md px-3 py-1 text-[#D2D8CD] tabular-nums">
                  {clearedCount} / 100
                </span>
              </div>

              {!allComplete && !clearedToday && activeLevelDef ? (
                <button
                  type="button"
                  onClick={() => handleStartClimb(activeLevelDef.level)}
                  className="inline-flex items-center gap-2.5 rounded-full px-6 py-3 text-sm font-semibold text-[#0E1318] shadow-[0_0_24px_rgba(242,198,121,0.3)] transition hover:brightness-105 active:scale-[0.98]"
                  style={{ backgroundColor: heroBiome.accentColor }}
                >
                  <IconPlayerPlay size={15} className="fill-current" />
                  <span>
                    Start Climb · {formatDurationHrMin(activeLevelDef.durationMinutes)}
                  </span>
                </button>
              ) : clearedToday && !allComplete ? (
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-[11px] text-[#7EB59B] bg-black/45 backdrop-blur-md border border-[#7EB59B]/30 px-3 py-1.5 rounded-full">
                    Camp secured · next tomorrow
                  </span>
                  <Link
                    href="/app/timer"
                    className="font-mono text-[11px] px-3 py-1.5 rounded-full border border-white/15 bg-black/45 text-[#ECEFE8] hover:bg-white/10 transition"
                  >
                    Free Timer →
                  </Link>
                </div>
              ) : null}
            </div>
          </div>

          {/* Integrated Footer Strip: Progress Bar + Compact Beacon Skin Selector */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-white/10">
            <div className="flex items-center gap-3 flex-1 max-w-sm">
              <div className="h-1.5 flex-1 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#7EB59B] via-[#F2C679] to-[#B8A6D9] transition-all duration-700"
                  style={{ width: `${Math.max(2, progressPct)}%` }}
                />
              </div>
              <span className="font-mono text-[10px] text-[#D2D8CD]/80 tabular-nums shrink-0">
                {progressPct}%
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#95A190] mr-1">
                Beacon:
              </span>
              {BEACON_SKINS.map((skin) => {
                const unlocked = state.unlockedSkinIds.includes(skin.id);
                const active = state.selectedBeaconSkinId === skin.id;
                return (
                  <button
                    key={skin.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => handleSelectBeacon(skin.id)}
                    title={unlocked ? skin.name : `Unlocks at Level ${skin.unlockLevel}`}
                    className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-mono transition ${
                      active
                        ? "border-white/50 bg-white/15 text-[#ECEFE8]"
                        : unlocked
                        ? "border-white/15 bg-black/30 text-[#B4BDB0] hover:text-[#ECEFE8]"
                        : "border-white/5 bg-black/20 text-[#848F7F]/50 cursor-not-allowed"
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{
                        backgroundColor: unlocked ? skin.color : "#3E4839",
                        boxShadow: active ? `0 0 8px ${skin.glow}` : "none",
                      }}
                    />
                    <span>{unlocked ? skin.name.split(" ")[0] : `L${skin.unlockLevel}`}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* View Switcher */}
      <div className="flex items-center justify-between gap-3">
        <div className="inline-flex items-center rounded-full border border-[#2F372B] bg-[#1F241C] p-1">
          <button
            type="button"
            onClick={() => setActiveTab("map")}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-mono transition ${
              activeTab === "map"
                ? "bg-[#2D3628] text-[#ECEFE8] border border-[#3E4839]"
                : "text-[#848F7F] hover:text-[#ECEFE8]"
            }`}
          >
            <IconMap size={14} />
            <span>World Map</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("levels")}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-mono transition ${
              activeTab === "levels"
                ? "bg-[#2D3628] text-[#ECEFE8] border border-[#3E4839]"
                : "text-[#848F7F] hover:text-[#ECEFE8]"
            }`}
          >
            <IconLayoutGrid size={14} />
            <span>All 100 Levels</span>
          </button>
        </div>

        <span className="text-[11px] font-mono text-[#848F7F] hidden sm:inline">
          Click any revealed camp to inspect
        </span>
      </div>

      {/* Fog-of-War World Map */}
      {activeTab === "map" && (
        <ExpeditionFogMap
          state={state}
          levels={allLevels}
          selectedLevel={selectedLevel}
          onSelectLevel={setSelectedLevel}
        />
      )}

      {/* Selected Camp Inspector */}
      {selectedLevel && (
        <div className="rounded-2xl border border-[#2F372B] bg-[#1F241C] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="font-mono text-xs font-semibold"
                style={{ color: selectedLevel.biome.accentColor }}
              >
                LEVEL {selectedLevel.level}
              </span>
              <span className="text-sm font-semibold text-[#ECEFE8]">
                {selectedLevel.title}
              </span>
              {selectedLevel.isRecoveryDay && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#7EB59B]/15 text-[#7EB59B] border border-[#7EB59B]/30">
                  Recovery Day
                </span>
              )}
              {selectedLevel.isMilestone && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#F2C679]/15 text-[#F2C679] border border-[#F2C679]/30">
                  Milestone Peak
                </span>
              )}
            </div>
            <p className="text-xs text-[#B4BDB0]">
              {selectedLevel.biome.name} ·{" "}
              <span className="font-mono text-[#ECEFE8]">
                {formatDurationHrMin(selectedLevel.durationMinutes)}
              </span>{" "}
              · Twist: <span className="text-[#D6C7EB]">{selectedLevel.twistLabel}</span> —{" "}
              {selectedLevel.twistHint}
            </p>
            <p className="text-[11px] text-[#848F7F] font-mono">
              +{selectedLevel.rewardXp} XP · +{selectedLevel.bonusTokens}m rest tokens ·
              Optional Challenge Mode awards a Crown
            </p>
          </div>

          <div className="shrink-0">
            {state.completed[selectedLevel.level] ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#7EB59B]/15 border border-[#7EB59B]/30 px-4 py-2 text-xs font-mono text-[#7EB59B]">
                <IconCheck size={14} />
                Cleared {state.completed[selectedLevel.level].crown ? "· Crown" : ""}
              </span>
            ) : canClimbLevelToday(state, selectedLevel.level, todayKey) ? (
              <button
                type="button"
                onClick={() => handleStartClimb(selectedLevel.level)}
                className="inline-flex items-center gap-2 rounded-full bg-[#F2C679] hover:bg-[#E8B968] text-[#161A14] px-5 py-2 text-xs font-semibold transition"
              >
                <IconPlayerPlay size={13} className="fill-current" />
                Start Climb
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#282F24] border border-[#2F372B] px-4 py-2 text-xs font-mono text-[#848F7F]">
                <IconLock size={13} />
                {selectedLevel.level === state.currentLevel ? "Unlocks tomorrow" : "Locked"}
              </span>
            )}
          </div>
        </div>
      )}

      {/* All 100 Levels Gallery */}
      {activeTab === "levels" && (
        <div className="space-y-5">
          {EXPEDITION_BIOMES.map((biome) => {
            const biomeLevels = allLevels.filter((l) => l.biome.id === biome.id);
            const biomeCleared = biomeLevels.filter((l) => state.completed[l.level]).length;
            const biomeCrowns = biomeLevels.filter((l) => state.completed[l.level]?.crown).length;
            const isCurrentBiome =
              state.currentLevel >= biome.startLevel && state.currentLevel <= biome.endLevel;

            return (
              <section
                key={biome.id}
                className="overflow-hidden rounded-2xl border border-[#2F372B] bg-[#1F241C]"
              >
                <div className="relative h-28 sm:h-32 overflow-hidden flex items-end p-5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={biome.imagePath}
                    alt={biome.name}
                    className="absolute inset-0 w-full h-full object-cover opacity-50"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1F241C] via-[#1F241C]/50 to-transparent" />
                  <div className="relative flex items-end justify-between w-full gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: biome.accentColor }}
                        />
                        <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#D2D8CD]">
                          Levels {biome.startLevel}–{biome.endLevel} · {biome.titleBadge}
                        </span>
                        {isCurrentBiome && (
                          <span className="font-mono text-[9px] uppercase px-2 py-0.5 rounded-full bg-[#F2C679]/20 text-[#F2C679] border border-[#F2C679]/40">
                            Active
                          </span>
                        )}
                      </div>
                      <h2 className="text-lg sm:text-xl font-display font-semibold text-[#ECEFE8] mt-1">
                        {biome.name}
                      </h2>
                    </div>
                    <div className="text-right font-mono text-xs text-[#D2D8CD] tabular-nums">
                      <div>
                        {biomeCleared} / 20
                        {biomeCrowns > 0 && (
                          <span className="text-[#F2C679] ml-2">★ {biomeCrowns}</span>
                        )}
                      </div>
                      <div className="text-[10px] text-[#95A190]">
                        {biome.minMinutes}m → {biome.maxMinutes}m
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-4 sm:p-5 grid grid-cols-5 sm:grid-cols-10 gap-2">
                  {biomeLevels.map((lvl) => {
                    const done = state.completed[lvl.level];
                    const isCurrent = lvl.level === state.currentLevel;
                    const isSelected = selectedLevel?.level === lvl.level;

                    return (
                      <motion.button
                        key={lvl.level}
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() => setSelectedLevel(lvl)}
                        className={`relative rounded-xl border p-2 flex flex-col items-center justify-center gap-0.5 transition ${
                          isCurrent
                            ? "border-[#F2C679] bg-[#F2C679]/14 text-[#ECEFE8]"
                            : done
                            ? "border-[#7EB59B]/40 bg-[#7EB59B]/10 text-[#ECEFE8]"
                            : "border-[#2F372B] bg-[#161A14]/60 text-[#848F7F] hover:border-[#3E4839]"
                        } ${isSelected ? "ring-1 ring-[#ECEFE8]/55" : ""}`}
                      >
                        <span className="font-mono text-xs font-semibold tabular-nums">
                          {lvl.level}
                        </span>
                        <span className="font-mono text-[9px] tabular-nums opacity-75">
                          {lvl.durationMinutes}m
                        </span>
                        {done?.crown && (
                          <IconCrown
                            size={10}
                            className="absolute top-1 right-1 text-[#F2C679]"
                          />
                        )}
                        {lvl.isMilestone && !done && (
                          <IconSparkles
                            size={10}
                            className="absolute top-1 right-1 text-[#D6C7EB]/80"
                          />
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
