"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { BEACON_SKINS } from "@/lib/expedition/levels";
import {
  MERIDIAN_ACTS,
  detectWeatheredSeams,
  getAllMeridianStations,
  getClosingLedgerLine,
  getMeridianStation,
  saveClosingLedgerLine,
} from "@/lib/expedition/meridianStory";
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
import {
  formatDurationHrMin,
  getLocalDateKey,
  getSessionLocalDateKey,
  type FocusSession,
} from "@/lib/sessions";
import MeridianFolioMap from "@/components/expedition/MeridianFolioMap";
import {
  IconBook,
  IconCheck,
  IconCrown,
  IconLock,
  IconMap,
  IconPlayerPlay,
} from "@tabler/icons-react";

function getMinutesBankedToday(): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = localStorage.getItem("focura.sessions.v1");
    if (!raw) return 0;
    const list: FocusSession[] = JSON.parse(raw);
    const todayKey = getLocalDateKey();
    return list
      .filter((s) => s.endedAt && getSessionLocalDateKey(s) === todayKey)
      .reduce((acc, s) => acc + (s.actualMinutes || 0), 0);
  } catch {
    return 0;
  }
}

export default function ExpeditionPage() {
  const router = useRouter();
  const [state, setState] = useState<ExpeditionState | null>(null);
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<"folio" | "ledger">("folio");
  const [bankedToday, setBankedToday] = useState(0);
  const [closingLine, setClosingLine] = useState("");
  const [closingSaved, setClosingSaved] = useState(false);

  useEffect(() => {
    const loaded = getStoredExpeditionState();
    setState(loaded);
    setSelectedDay(Math.min(100, loaded.currentLevel));
    setBankedToday(getMinutesBankedToday());
    setClosingLine(getClosingLedgerLine());

    let active = true;
    void syncExpeditionFromCloud().then((merged) => {
      if (!active) return;
      setState(merged);
      setSelectedDay(Math.min(100, merged.currentLevel));
    });
    return () => {
      active = false;
    };
  }, []);

  const allStations = useMemo(() => getAllMeridianStations(), []);
  const todayKey = getLocalDateKey();

  const weatheredSeams = useMemo(
    () => (state ? detectWeatheredSeams(state.completed) : new Set<number>()),
    [state]
  );

  if (!state) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="h-7 w-7 rounded-full border-2 border-[#7EB59B]/30 border-t-[#7EB59B] animate-spin" />
      </div>
    );
  }

  const clearedToday = hasClearedToday(state, todayKey);
  const clearedCount = Object.keys(state.completed).length;
  const crownCount = countCrowns(state);
  const allComplete = state.currentLevel > 100;
  const currentStation = getMeridianStation(allComplete ? 100 : state.currentLevel);
  const selectedStation = getMeridianStation(selectedDay);
  const progressPct = Math.round((clearedCount / 100) * 100);

  const unlockedLedgers = allStations.filter(
    (s) => s.ledger && (s.day === 1 || Boolean(state.completed[s.day]))
  );

  const handleSelectBeacon = (skinId: string) => {
    if (!state.unlockedSkinIds.includes(skinId)) return;
    const next: ExpeditionState = { ...state, selectedBeaconSkinId: skinId };
    setState(next);
    saveExpeditionState(next);
    void pushExpeditionToCloud(next);
  };

  const handleDepart = (day: number) => {
    router.push(`/app/timer?expedition=${day}`);
  };

  const handleSaveClosingLine = () => {
    saveClosingLedgerLine(closingLine);
    setClosingSaved(true);
    setTimeout(() => setClosingSaved(false), 2000);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5 pb-16 select-none">
      {/* Cinematic Meridian Weir Act Hero */}
      <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#0B0F12] shadow-[0_20px_54px_rgba(0,0,0,0.5)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={currentStation.act.platePath}
          alt={currentStation.act.title}
          className="absolute inset-0 w-full h-full object-cover opacity-58"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#090D12]/95 via-[#090D12]/72 to-[#090D12]/30" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090D12]/92 via-transparent to-[#090D12]/35" />

        <div className="relative p-6 sm:p-8 flex flex-col gap-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2.5 max-w-xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/40 backdrop-blur-md px-3 py-1">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: currentStation.act.accentHex }}
                />
                <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#ECEFE8]">
                  The Meridian Weir · Act {currentStation.act.roman}
                </span>
              </div>

              <h1 className="text-3xl sm:text-4xl font-display font-semibold text-[#ECEFE8] tracking-[-0.025em] leading-tight">
                {allComplete ? "The First Gate Stands Open" : currentStation.title}
              </h1>

              <p className="text-[13px] text-[#B4BDB0] leading-relaxed">
                {allComplete
                  ? "All ten bronze sluice locks are unsealed. Water runs quietly back to Pier Zero."
                  : `${currentStation.act.title} · Ch ${currentStation.chapterNumber} (${currentStation.chapterName}) · ${currentStation.twistLabel}`}
              </p>

              {/* Option 4A: Quiet Same-Day Retry Readout */}
              {!clearedToday && !allComplete && bankedToday > 0 && (
                <p className="font-mono text-[11px] text-[#C8AE7D]/90">
                  Minutes banked today: {bankedToday}m — retry before 00:00
                </p>
              )}
            </div>

            <div className="flex flex-col items-start md:items-end gap-3 shrink-0">
              <div className="flex items-center gap-2 text-[11px] font-mono">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C8AE7D]/35 bg-black/45 backdrop-blur-md px-3 py-1 text-[#C8AE7D]">
                  <IconCrown size={13} />
                  {crownCount} {crownCount === 1 ? "Seal" : "Seals"}
                </span>
                <span className="rounded-full border border-white/15 bg-black/45 backdrop-blur-md px-3 py-1 text-[#D2D8CD] tabular-nums">
                  {clearedCount} / 100
                </span>
              </div>

              {!allComplete && !clearedToday ? (
                <button
                  type="button"
                  onClick={() => handleDepart(currentStation.day)}
                  className="inline-flex items-center gap-2.5 rounded-full px-6 py-3 text-sm font-semibold text-[#0B0F12] shadow-lg transition hover:brightness-105 active:scale-[0.98]"
                  style={{ backgroundColor: currentStation.act.accentHex }}
                >
                  <IconPlayerPlay size={14} className="fill-current" />
                  <span>
                    Depart · {formatDurationHrMin(currentStation.durationMinutes)}
                  </span>
                </button>
              ) : clearedToday && !allComplete ? (
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-[11px] text-[#7EB59B] bg-black/45 border border-[#7EB59B]/30 px-3 py-1.5 rounded-full">
                    {currentStation.cliffhanger}
                  </span>
                  <Link
                    href="/app/timer"
                    className="font-mono text-[11px] px-3 py-1.5 rounded-full border border-white/15 bg-black/45 text-[#ECEFE8] hover:bg-white/10 transition shrink-0"
                  >
                    Free Timer →
                  </Link>
                </div>
              ) : null}
            </div>
          </div>

          {/* Progress Bar + Beacon Skins */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-white/10">
            <div className="flex items-center gap-3 flex-1 max-w-sm">
              <div className="h-1.5 flex-1 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#7EB59B] via-[#C8AE7D] to-[#A794C8] transition-all duration-700"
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
                    title={unlocked ? skin.name : `Unlocks at Station ${skin.unlockLevel}`}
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
                    <span>{unlocked ? skin.name.split(" ")[0] : `S${skin.unlockLevel}`}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Day 100 Optional Closing Ledger Line (Option 3A) */}
      {allComplete && (
        <div className="rounded-2xl border border-[#C8AE7D]/35 bg-[#1F241C] p-6 space-y-3">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C8AE7D]">
            Keeper&apos;s Closing Page · Optional
          </p>
          <p className="text-xs text-[#B4BDB0]">
            Write one quiet line for whoever walks the weir after you.
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={closingLine}
              onChange={(e) => setClosingLine(e.target.value)}
              placeholder="The silence held. The water remembers."
              maxLength={220}
              className="flex-1 rounded-xl border border-[#3E4839] bg-[#161A14] px-4 py-2.5 text-sm text-[#ECEFE8] placeholder:text-[#848F7F] focus:border-[#C8AE7D] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleSaveClosingLine}
              className="rounded-xl bg-[#C8AE7D] text-[#161A14] px-5 py-2.5 text-xs font-semibold hover:brightness-105 transition shrink-0"
            >
              {closingSaved ? "Saved" : "Seal Line"}
            </button>
          </div>
        </div>
      )}

      {/* Editorial View Tabs */}
      <div className="flex items-center justify-between gap-3">
        <div className="inline-flex items-center rounded-full border border-[#2F372B] bg-[#1F241C] p-1">
          <button
            type="button"
            onClick={() => setActiveTab("folio")}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-mono transition ${
              activeTab === "folio"
                ? "bg-[#2D3628] text-[#ECEFE8] border border-[#3E4839]"
                : "text-[#848F7F] hover:text-[#ECEFE8]"
            }`}
          >
            <IconMap size={14} />
            <span>Folio Map</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("ledger")}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-mono transition ${
              activeTab === "ledger"
                ? "bg-[#2D3628] text-[#ECEFE8] border border-[#3E4839]"
                : "text-[#848F7F] hover:text-[#ECEFE8]"
            }`}
          >
            <IconBook size={14} />
            <span>Ledger &amp; Acts ({unlockedLedgers.length}/25)</span>
          </button>
        </div>

        <span className="font-mono text-[10px] text-[#848F7F] hidden sm:inline uppercase tracking-wider">
          {currentStation.act.musicalMode}
        </span>
      </div>

      {/* Cartographic Relief Folio Map */}
      {activeTab === "folio" && (
        <MeridianFolioMap
          state={state}
          stations={allStations}
          selectedDay={selectedDay}
          onSelectDay={setSelectedDay}
        />
      )}

      {/* Selected Station Inspector */}
      <div className="rounded-2xl border border-[#2F372B] bg-[#1F241C] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="font-mono text-xs font-semibold"
              style={{ color: selectedStation.act.accentHex }}
            >
              STATION {String(selectedStation.day).padStart(2, "0")}
            </span>
            <span className="text-sm font-semibold text-[#ECEFE8]">
              {selectedStation.title}
            </span>
            <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-white/[0.06] text-[#D2D8CD]">
              {selectedStation.twistLabel}
            </span>
            {weatheredSeams.has(selectedStation.day) && (
              <span className="font-mono text-[10px] px-2 py-0.5 rounded-full border border-[#C8AE7D]/35 text-[#C8AE7D]">
                Resumed the line
              </span>
            )}
          </div>
          <p className="text-xs text-[#B4BDB0]">
            Act {selectedStation.act.roman} · {selectedStation.act.title} ·{" "}
            <span className="font-mono text-[#ECEFE8]">
              {formatDurationHrMin(selectedStation.durationMinutes)}
            </span>
          </p>
          {selectedStation.ledger &&
            (selectedStation.day === 1 || state.completed[selectedStation.day]) && (
              <p className="font-reading text-[13px] italic text-[#D2D8CD]/90 border-l-2 border-[#C8AE7D]/40 pl-3 pt-0.5">
                &ldquo;{selectedStation.ledger.text}&rdquo;
              </p>
            )}
        </div>

        <div className="shrink-0">
          {state.completed[selectedStation.day] ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#7EB59B]/15 border border-[#7EB59B]/30 px-4 py-2 text-xs font-mono text-[#7EB59B]">
              <IconCheck size={14} />
              Cleared{state.completed[selectedStation.day].crown ? " · Seal" : ""}
            </span>
          ) : canClimbLevelToday(state, selectedStation.day, todayKey) ? (
            <button
              type="button"
              onClick={() => handleDepart(selectedStation.day)}
              className="inline-flex items-center gap-2 rounded-full bg-[#F2C679] hover:bg-[#E8B968] text-[#0B0F12] px-5 py-2 text-xs font-semibold transition"
            >
              <IconPlayerPlay size={13} className="fill-current" />
              Depart
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#282F24] border border-[#2F372B] px-4 py-2 text-xs font-mono text-[#848F7F]">
              <IconLock size={13} />
              {selectedStation.day === state.currentLevel ? "Unlocks at 00:00" : "Veiled"}
            </span>
          )}
        </div>
      </div>

      {/* Ledger & Acts Archive */}
      {activeTab === "ledger" && (
        <div className="space-y-6">
          {/* Keeper #09 Unlocked Field Ledger */}
          <div className="rounded-2xl border border-[#2F372B] bg-[#1F241C] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#ECEFE8]">
                Keeper #09&apos;s Field Ledger
              </h2>
              <span className="font-mono text-[10px] text-[#C8AE7D]">
                {unlockedLedgers.length} / 25 Entries
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {unlockedLedgers.map((s) => (
                <div
                  key={s.ledger!.id}
                  className="rounded-xl border border-[#2F372B] bg-[#161A14]/70 p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between font-mono text-[10px] text-[#C8AE7D]">
                    <span>{s.ledger!.title}</span>
                    <span className="text-[#848F7F]">{s.ledger!.dateStamp}</span>
                  </div>
                  <p className="font-reading text-[13px] text-[#D2D8CD] leading-relaxed">
                    &ldquo;{s.ledger!.text}&rdquo;
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* 5 Act Plate Cards */}
          <div className="space-y-4">
            {MERIDIAN_ACTS.map((act) => {
              const stationsInAct = allStations.filter((s) => s.act.id === act.id);
              const actCleared = stationsInAct.filter((s) => state.completed[s.day]).length;
              return (
                <section
                  key={act.id}
                  className="overflow-hidden rounded-2xl border border-[#2F372B] bg-[#1F241C]"
                >
                  <div className="relative h-28 flex items-end p-5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={act.platePath}
                      alt={act.title}
                      className="absolute inset-0 w-full h-full object-cover opacity-50"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#1F241C] via-[#1F241C]/50 to-transparent" />
                    <div className="relative flex items-end justify-between w-full">
                      <div>
                        <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#D2D8CD]">
                          Act {act.roman} · Days {act.startDay}–{act.endDay} · {act.musicalMode}
                        </span>
                        <h3 className="text-lg font-display font-semibold text-[#ECEFE8]">
                          {act.title}
                        </h3>
                      </div>
                      <span className="font-mono text-xs text-[#D2D8CD] tabular-nums">
                        {actCleared} / 20
                      </span>
                    </div>
                  </div>
                  <div className="p-4 grid grid-cols-5 sm:grid-cols-10 gap-2">
                    {stationsInAct.map((s) => {
                      const done = state.completed[s.day];
                      const isCurrent = s.day === state.currentLevel;
                      return (
                        <motion.button
                          key={s.day}
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          onClick={() => setSelectedDay(s.day)}
                          className={`relative rounded-xl border p-2 flex flex-col items-center justify-center transition ${
                            isCurrent
                              ? "border-[#F2C679] bg-[#F2C679]/14 text-[#ECEFE8]"
                              : done
                              ? "border-[#7EB59B]/40 bg-[#7EB59B]/10 text-[#ECEFE8]"
                              : "border-[#2F372B] bg-[#161A14]/60 text-[#848F7F]"
                          }`}
                        >
                          <span className="font-mono text-xs font-semibold tabular-nums">
                            {s.day}
                          </span>
                          <span className="font-mono text-[9px] tabular-nums opacity-75">
                            {s.durationMinutes}m
                          </span>
                          {done?.crown && (
                            <span className="absolute top-1 right-1 w-1.5 h-1.5 rotate-45 bg-[#C8AE7D]" />
                          )}
                        </motion.button>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
