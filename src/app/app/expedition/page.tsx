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
  saveExpeditionState,
  type ExpeditionState,
} from "@/lib/expedition/state";
import { formatDurationHrMin, getLocalDateKey } from "@/lib/sessions";
import ExpeditionFogMap from "@/components/expedition/ExpeditionFogMap";
import {
  IconCheck,
  IconCrown,
  IconLock,
  IconMap,
  IconMountain,
  IconPlayerPlay,
  IconSparkles,
  IconLayoutGrid,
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
  const progressPct = Math.round((clearedCount / 100) * 100);

  const handleSelectBeacon = (skinId: string) => {
    if (!state.unlockedSkinIds.includes(skinId)) return;
    const next: ExpeditionState = { ...state, selectedBeaconSkinId: skinId };
    setState(next);
    saveExpeditionState(next);
  };

  const handleStartClimb = (level: number) => {
    router.push(`/app/timer?expedition=${level}`);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16 select-none">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-[#2F372B] bg-[#1F241C] p-6 sm:p-7 shadow-[0_12px_32px_rgba(0,0,0,0.4)]">
        <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-[#F2C679]/[0.07] blur-3xl" />

        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <IconMountain size={16} className="text-[#F2C679]" />
              <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#F2C679] font-semibold">
                100-Day Expedition
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-display font-semibold text-[#ECEFE8] tracking-[-0.02em]">
              {allComplete
                ? "Grand Summit Complete"
                : `Level ${state.currentLevel} · ${activeLevelDef?.title}`}
            </h1>
            <p className="text-xs text-[#B4BDB0] max-w-lg leading-relaxed">
              Permanent camps—missing a day never resets your climb. One cleared camp per calendar day keeps momentum steady from 30m up to the 3h Grand Summit.
            </p>

            {/* Overall 100-Day Bar */}
            <div className="pt-2 flex items-center gap-3 max-w-md">
              <div className="h-2 flex-1 rounded-full bg-[#282F24] border border-[#2F372B] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#7EB59B] via-[#F2C679] to-[#B8A6D9] transition-all duration-700"
                  style={{ width: `${Math.max(2, progressPct)}%` }}
                />
              </div>
              <span className="font-mono text-[11px] text-[#D2D8CD] tabular-nums shrink-0">
                {clearedCount} / 100
              </span>
            </div>
          </div>

          <div className="flex flex-col items-start md:items-end gap-3 shrink-0">
            <div className="flex items-center gap-3 text-xs font-mono">
              <div className="flex items-center gap-1.5 rounded-lg border border-[#2F372B] bg-[#282F24]/80 px-3 py-1.5 text-[#F2C679]">
                <IconCrown size={14} />
                <span className="tabular-nums">{crownCount} Crowns</span>
              </div>
              <div className="rounded-lg border border-[#2F372B] bg-[#282F24]/80 px-3 py-1.5 text-[#B4BDB0]">
                {clearedToday ? "Done today" : "Ready"}
              </div>
            </div>

            {!allComplete && !clearedToday && activeLevelDef && (
              <button
                type="button"
                onClick={() => handleStartClimb(activeLevelDef.level)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#F2C679] hover:bg-[#E8B968] text-[#161A14] px-5 py-2.5 text-sm font-semibold transition active:scale-[0.98]"
              >
                <IconPlayerPlay size={15} className="fill-current" />
                <span>
                  Climb Level {activeLevelDef.level} ({formatDurationHrMin(activeLevelDef.durationMinutes)})
                </span>
              </button>
            )}

            {clearedToday && !allComplete && (
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono text-[#7EB59B]">
                  Camp secured · next opens tomorrow
                </span>
                <Link
                  href="/app/timer"
                  className="text-[11px] font-mono px-3 py-1.5 rounded-lg border border-[#3E4839] bg-[#282F24] text-[#ECEFE8] hover:bg-[#2D3628] transition"
                >
                  Free Focus →
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Beacon Skin Selector */}
      <div className="rounded-2xl border border-[#2F372B] bg-[#1F241C] px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#ECEFE8]">Traveler Beacon</p>
          <p className="text-[11px] text-[#848F7F]">Unlock new beacon lights at milestone summits.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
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
                className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-mono transition ${
                  active
                    ? "border-[#ECEFE8]/60 bg-[#2D3628] text-[#ECEFE8]"
                    : unlocked
                    ? "border-[#2F372B] bg-[#282F24]/60 text-[#B4BDB0] hover:text-[#ECEFE8]"
                    : "border-[#2F372B]/60 bg-[#161A14]/40 text-[#848F7F]/60 cursor-not-allowed"
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{
                    backgroundColor: unlocked ? skin.color : "#3E4839",
                    boxShadow: active ? `0 0 8px ${skin.glow}` : "none",
                  }}
                />
                <span>{unlocked ? skin.name : `L${skin.unlockLevel}`}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Challenge View Switcher: Fog-of-War World Map vs 100 Levels */}
      <div className="flex items-center justify-between gap-3">
        <div className="inline-flex items-center rounded-xl border border-[#2F372B] bg-[#1F241C] p-1">
          <button
            type="button"
            onClick={() => setActiveTab("map")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-mono transition ${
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
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-mono transition ${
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
          Only visited camps break the mist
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

      {/* Selected Level Inspector */}
      {selectedLevel && (
        <div className="rounded-2xl border border-[#3E4839] bg-[#1F241C] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-semibold text-[#F2C679]">
                LEVEL {selectedLevel.level}
              </span>
              <span className="text-xs font-semibold text-[#ECEFE8]">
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
              Reward: +{selectedLevel.rewardXp} XP · +{selectedLevel.bonusTokens}m rest tokens ·
              Optional Challenge Mode awards a Crown
            </p>
          </div>

          <div className="shrink-0">
            {state.completed[selectedLevel.level] ? (
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#7EB59B]/15 border border-[#7EB59B]/30 px-4 py-2 text-xs font-mono text-[#7EB59B]">
                <IconCheck size={14} />
                Cleared {state.completed[selectedLevel.level].crown ? "· Crown" : ""}
              </span>
            ) : canClimbLevelToday(state, selectedLevel.level, todayKey) ? (
              <button
                type="button"
                onClick={() => handleStartClimb(selectedLevel.level)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#F2C679] hover:bg-[#E8B968] text-[#161A14] px-4 py-2 text-xs font-semibold transition"
              >
                <IconPlayerPlay size={14} className="fill-current" />
                Start Climb
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#282F24] border border-[#2F372B] px-4 py-2 text-xs font-mono text-[#848F7F]">
                <IconLock size={13} />
                {selectedLevel.level === state.currentLevel ? "Unlocks tomorrow" : "Locked"}
              </span>
            )}
          </div>
        </div>
      )}

      {/* 5 Biome Expedition Bands (20 Levels each) */}
      {activeTab === "levels" && (
      <div className="space-y-6">
        {EXPEDITION_BIOMES.map((biome) => {
          const biomeLevels = allLevels.filter((l) => l.biome.id === biome.id);
          const biomeCleared = biomeLevels.filter((l) => state.completed[l.level]).length;
          const isCurrentBiome =
            state.currentLevel >= biome.startLevel && state.currentLevel <= biome.endLevel;

          return (
            <section
              key={biome.id}
              className="overflow-hidden rounded-2xl border border-[#2F372B] bg-[#1F241C]"
            >
              {/* Biome Artwork Header Strip */}
              <div className="relative h-28 sm:h-32 overflow-hidden flex items-end p-5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={biome.imagePath}
                  alt={biome.name}
                  className="absolute inset-0 w-full h-full object-cover opacity-55"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = "none";
                  }}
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
                          Current Biome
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
                    </div>
                    <div className="text-[10px] text-[#95A190]">
                      {biome.minMinutes}m → {biome.maxMinutes}m
                    </div>
                  </div>
                </div>
              </div>

              {/* 20-Level Winding Grid */}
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
                          ? "border-[#F2C679] bg-[#F2C679]/12 text-[#ECEFE8]"
                          : done
                          ? "border-[#7EB59B]/40 bg-[#7EB59B]/10 text-[#ECEFE8]"
                          : "border-[#2F372B] bg-[#161A14]/60 text-[#848F7F] hover:border-[#3E4839]"
                      } ${isSelected ? "ring-1 ring-[#ECEFE8]/50" : ""}`}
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
