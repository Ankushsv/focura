"use client";

import { useState, useEffect } from "react";
import { useContracts } from "@/hooks/useContracts";
import { useXp } from "@/components/providers/XpProvider";
import { bus } from "@/lib/events";
import { fireConfetti } from "@/lib/confetti";
import Card from "@/components/ui/Card";
import { handleRewardRoll } from "@/lib/variableReward";
import {
  FREQ_LABELS,
  hasCheckedInToday,
  getContractProgress,
  todayStr,
  type ContractFrequency,
} from "@/lib/contracts/types";
import { IconShield, IconFlame, IconBook, IconSkull, IconSword, IconTrash, IconCheck } from "@tabler/icons-react";

const FREQUENCIES: ContractFrequency[] = ["daily", "weekdays", "weekly"];

export default function ContractsPage() {
  const { contracts, loaded, error, addContract, checkIn, restartContract, deleteContract } =
    useContracts();
  const { awardXp } = useXp();

  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [frequency, setFrequency] = useState<ContractFrequency>("daily");
  const [shields, setShields] = useState(3);
  const [checkingIn, setCheckingIn] = useState<string | null>(null);
  const [name, setName] = useState("User");

  useEffect(() => {
    async function loadProfileName() {
      try {
        const { createClient } = await import("@/lib/supabase/client");
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("username, name")
            .eq("id", user.id)
            .single();
          if (profile) {
            setName(profile.username || profile.name || user.email?.split("@")[0] || "User");
          }
        }
      } catch {}
    }
    loadProfileName();
  }, []);

  function handleAddContract(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    addContract({
      title: title.trim(),
      description: description.trim(),
      frequency,
      shields,
    });
    setTitle("");
    setDescription("");
    setFrequency("daily");
    setShields(3);
    setShowForm(false);
    bus.emit("pet:react", { message: "Your contract has been saved. 📜" });
  }

  function handleCheckIn(contractId: string) {
    setCheckingIn(contractId);
    setTimeout(() => {
      const { xpEarned, isCompleted } = checkIn(contractId);
      if (xpEarned > 0) {
        handleRewardRoll(xpEarned, "contracts", awardXp);
        if (isCompleted) {
          bus.emit("pet:react", { message: "Contract complete. You finished the 21-day cycle." });
        } else {
          bus.emit("pet:react", { message: "Check-in saved. Consistency strengthened." });
        }
      }
      setCheckingIn(null);
    }, 350);
  }

  function handleRestart(contractId: string) {
    if (confirm("Are you sure you want to restart this habit contract back to Day 1? Your current progress will be reset.")) {
      void restartContract(contractId);
      bus.emit("pet:react", { message: "Contract restarted. A fresh start begins today! 🌅" });
    }
  }

  if (!loaded) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#C8AE7D]/30 border-t-[#C8AE7D]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="mx-auto max-w-[1400px] rounded-xl border border-[#D4846A]/35 bg-[#D4846A]/10 p-4 text-sm text-[#ECEFE8] shadow-md">
          <p className="font-semibold flex items-center gap-2 text-[#D4846A]">
            Database Sync Error: {error}
          </p>
          <p className="text-xs text-[#B4BDB0] mt-1">
            Please make sure that the database tables and constraints are correctly configured in Supabase.
          </p>
        </div>
      )}
      {/* ── Consistency Hero ── */}
      <div className="relative mx-auto max-w-[1400px]">
        <div className="relative overflow-hidden rounded-2xl border border-[#2F372B] bg-[#1F241C] px-7 py-7 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_12px_32px_rgba(0,0,0,0.4)]">
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-5">
              <div className="relative flex-shrink-0">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#C8AE7D]/25 bg-[#282F24]">
                  <IconShield className="h-8 w-8 text-[#C8AE7D]" />
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-[10px] font-mono font-semibold uppercase tracking-widest text-[#C8AE7D]">
                  Consistency Contracts
                </div>
                <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#ECEFE8] tracking-tight">
                  Consistency Contracts
                </h1>
                <p className="font-cursive text-lg text-[#B4BDB0] max-w-lg">
                  &ldquo;Consistency isn&apos;t broken by a single hard day — it is kept by returning.&rdquo;
                </p>
              </div>
            </div>

            {/* Stats + New button */}
            <div className="flex flex-col items-end gap-3">
              {contracts.length > 0 && (
                <div className="flex gap-5">
                  <div className="text-center">
                    <div className="text-xl font-mono font-semibold text-[#ECEFE8] tabular-nums">{contracts.length}</div>
                    <div className="text-[10px] font-mono text-[#848F7F] uppercase tracking-wider">Contracts</div>
                  </div>
                  <div className="text-center">
                    <div className="text-xl font-mono font-semibold text-[#C8AE7D] tabular-nums">
                      {Math.max(...contracts.map((c) => c.streak), 0)}
                    </div>
                    <div className="text-[10px] font-mono text-[#848F7F] uppercase tracking-wider">Best Streak</div>
                  </div>
                </div>
              )}
              <button
                onClick={() => setShowForm((v) => !v)}
                className="rounded-xl bg-[#C8AE7D] hover:bg-[#C8AE7D] text-[#161A14] px-5 py-2.5 text-xs font-semibold transition shadow-sm"
              >
                {showForm ? "Cancel" : "+ Create Contract"}
              </button>
            </div>
          </div>
        </div>

        {/* ── New Contract Form ── */}
        {showForm && (
          <div className="mt-5 overflow-hidden rounded-2xl border border-[#2F372B] bg-[#1F241C] shadow-xl border-l-4 border-l-[#C8AE7D]">
            <div className="border-b border-[#2F372B] bg-[#282F24] px-6 py-4">
              <h2 className="flex items-center gap-2 text-sm font-sans font-semibold text-[#ECEFE8] uppercase tracking-wider">
                <IconShield className="h-4 w-4 text-[#C8AE7D]" /> Create Your Consistency Contract
              </h2>
            </div>
            <form onSubmit={handleAddContract} className="space-y-5 p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[10px] font-mono font-semibold uppercase tracking-wider text-[#B4BDB0]">
                    What do you commit to?
                  </label>
                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Daily workout (Exercise)"
                    required
                    className="w-full rounded-xl border border-[#3E4839] bg-[#282F24] px-4 py-2.5 text-sm font-sans text-[#ECEFE8] placeholder-[#848F7F] outline-none focus:border-[#A794C8] transition"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[10px] font-mono font-semibold uppercase tracking-wider text-[#B4BDB0]">
                    How much, how often? (Details)
                  </label>
                  <input
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="e.g. 20 minutes before breakfast"
                    className="w-full rounded-xl border border-[#3E4839] bg-[#282F24] px-4 py-2.5 text-sm font-sans text-[#ECEFE8] placeholder-[#848F7F] outline-none focus:border-[#A794C8] transition"
                  />
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-[10px] font-mono font-semibold uppercase tracking-wider text-[#B4BDB0]">
                    Contract Frequency
                  </label>
                  <div className="flex gap-2">
                    {FREQUENCIES.map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setFrequency(f)}
                        className={`rounded-xl border px-4 py-2 text-xs font-sans font-semibold transition duration-200 ${
                          frequency === f
                            ? "border-[#C8AE7D] bg-[#C8AE7D]/15 text-[#C8AE7D]"
                            : "border-[#2F372B] bg-[#282F24] text-[#B4BDB0] hover:text-[#ECEFE8]"
                        }`}
                      >
                        {FREQ_LABELS[f]}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-[10px] font-mono font-semibold uppercase tracking-wider text-[#B4BDB0]">
                    Safety Shields ({shields})
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={1}
                      max={3}
                      value={shields}
                      onChange={(e) => setShields(Number(e.target.value))}
                      className="h-1.5 w-28 accent-[#C8AE7D]"
                    />
                    <div className="flex gap-1.5">
                      {[1, 2, 3].map((s) => (
                        <IconShield
                          key={s}
                          className={`h-5 w-5 transition-all duration-300 ${
                            s <= shields
                              ? "text-[#C8AE7D]"
                              : "text-[#848F7F] opacity-25"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-1">
                <button
                  type="submit"
                  className="rounded-full bg-[#C8AE7D] text-[#161A14] px-6 py-2.5 text-xs font-sans font-semibold hover:bg-[#C8AE7D]/90 transition"
                >
                  Save Contract
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-full bg-[#282F24] border border-[#3E4839] text-[#B4BDB0] px-6 py-2.5 text-xs font-sans font-semibold hover:text-[#ECEFE8] transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* ── Empty State ── */}
      {contracts.length === 0 && !showForm && (
        <div className="mx-auto max-w-[1400px]">
          <div className="flex flex-col items-center gap-6 rounded-2xl border border-[#C8AE7D]/30 border-dashed bg-[#1F241C] px-8 py-20 text-center shadow">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#C8AE7D]/30 bg-[#282F24]">
              <IconShield className="h-8 w-8 text-[#C8AE7D]" />
            </div>
            <div className="space-y-1">
              <h2 className="font-display text-lg font-semibold text-[#ECEFE8]">No Custom Contracts Yet</h2>
              <p className="font-sans text-xs text-[#B4BDB0] max-w-sm mx-auto">
                Consistency is built by returning. Create a contract with yourself to track your daily progress.
              </p>
            </div>
            <button
              onClick={() => setShowForm(true)}
              className="rounded-full bg-[#C8AE7D] text-[#161A14] px-6 py-2.5 text-xs font-sans font-semibold hover:bg-[#C8AE7D]/90 transition"
            >
              Create consistency contract
            </button>
          </div>
        </div>
      )}

      {/* ── Contracts List ── */}
      {contracts.length > 0 && (
        <div className="relative mx-auto max-w-[1400px] space-y-6">
          {contracts.map((contract) => {
            const today = todayStr();
            const progress = getContractProgress(contract, today);
            const { shieldsUsed, streak, bestStreak, status, slots } = progress;
            const checkedInToday = hasCheckedInToday(contract);
            const shieldsRemaining = contract.shieldsMax - shieldsUsed;

            let statusLabel = "Active";
            let statusColor = "border-[#C8AE7D]/40 text-[#C8AE7D] bg-[#C8AE7D]/12";
            if (status === "completed") {
              statusLabel = "Completed";
              statusColor = "border-[#98A869]/40 text-[#98A869] bg-[#98A869]/12";
            } else if (status === "broken") {
              statusLabel = "Broken";
              statusColor = "border-[#D4846A]/40 text-[#D4846A] bg-[#D4846A]/12";
            } else if (checkedInToday) {
              statusLabel = "Checked in today";
              statusColor = "border-[#98A869]/40 text-[#98A869] bg-[#98A869]/12";
            } else {
              statusLabel = "Pending check-in";
              statusColor = "border-[#2F372B] text-[#B4BDB0] bg-[#282F24]";
            }

            return (
              <div
                key={contract.id}
                className="group overflow-hidden rounded-2xl border border-[#2F372B] bg-[#1F241C] p-6 shadow transition hover:border-[#3E4839]"
              >
                <div className="space-y-5">
                  {/* Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-3">
                        <h2 className="text-base font-display font-semibold text-[#ECEFE8]">{contract.title}</h2>
                        <span className="rounded-full border border-[#2F372B] bg-[#282F24] px-2.5 py-0.5 text-[10px] font-mono font-semibold text-[#B4BDB0] uppercase tracking-wider">
                          {FREQ_LABELS[contract.frequency]}
                        </span>
                        <span className="flex items-center gap-1.5 rounded-full border border-[#C8AE7D]/25 bg-[#C8AE7D]/12 px-2.5 py-0.5 text-[10px] font-mono font-semibold text-[#C8AE7D] uppercase tracking-wider">
                          <IconFlame className="h-3.5 w-3.5" /> {streak} day streak
                        </span>
                        <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-mono font-semibold uppercase tracking-wider ${statusColor}`}>
                          {statusLabel}
                        </span>
                      </div>
                      {contract.description && (
                        <p className="mt-1 text-xs font-sans text-[#B4BDB0]">{contract.description}</p>
                      )}
                    </div>
                    <button
                      onClick={() => {
                        if (confirm("Are you sure you want to abandon and permanently delete this consistency contract?")) {
                          deleteContract(contract.id);
                          bus.emit("pet:react", { message: "Contract deleted." });
                        }
                      }}
                      className="rounded-lg p-1.5 text-[#848F7F] opacity-0 hover:bg-[#282F24] hover:text-[#D4846A] group-hover:opacity-100 transition"
                      title="Delete contract"
                    >
                      <IconTrash className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Stats Row */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-[#2F372B] pt-5">
                    {/* The Safety Shield */}
                    <div className="rounded-xl border border-[#2F372B] bg-[#282F24] p-3 flex flex-col justify-center">
                      <div className="text-[10px] font-mono font-semibold uppercase tracking-wider text-[#B4BDB0] mb-2">
                        Safety Shields ({shieldsRemaining} / {contract.shieldsMax} left)
                      </div>
                      <div className="flex items-center gap-2">
                        {Array.from({ length: contract.shieldsMax }).map((_, i) => {
                          const isIntact = i < shieldsRemaining;
                          return (
                            <IconShield
                              key={i}
                              className={`h-5 w-5 transition-all duration-300 ${
                                isIntact
                                  ? "text-[#C8AE7D]"
                                  : "text-[#848F7F] opacity-25"
                              }`}
                            />
                          );
                        })}
                        <span className="text-[10px] font-sans font-semibold text-[#B4BDB0] ml-2">
                          {status === "broken" ? "Contract reset needed" : shieldsRemaining > 0 ? "Shields active" : "No shields left"}
                        </span>
                      </div>
                    </div>

                    {/* Streak */}
                    <div className="rounded-xl border border-[#2F372B] bg-[#282F24] p-3">
                      <div className="text-[10px] font-mono font-semibold uppercase tracking-wider text-[#B4BDB0] mb-1">
                        Best Streak
                      </div>
                      <div className="flex items-baseline gap-1 mt-1">
                        <span className="text-xl font-mono font-bold text-[#C8AE7D] tabular-nums">{bestStreak}</span>
                        <span className="text-[10px] font-mono font-semibold text-[#848F7F] uppercase tracking-wider">days active</span>
                      </div>
                    </div>

                    {/* XP Reward info */}
                    <div className="rounded-xl border border-[#2F372B] bg-[#282F24] p-3">
                      <div className="text-[10px] font-mono font-semibold uppercase tracking-wider text-[#B4BDB0] mb-1">
                        Completion Reward
                      </div>
                      <div className="text-xl font-mono font-bold text-[#C8AE7D] mt-1 tabular-nums">
                        +200
                        <span className="text-xs text-[#848F7F] ml-1.5 font-sans font-semibold">XP completion bonus</span>
                      </div>
                    </div>
                  </div>

                  {/* 21-Day Habit Journey Roadmap */}
                  <div className="border-t border-[#2F372B] pt-5 space-y-3">
                    <div className="flex items-center justify-between text-[10px] font-mono font-semibold uppercase tracking-wider text-[#B4BDB0]">
                      <span>21-Day Habit Roadmap</span>
                      <span className="text-[#C8AE7D] font-mono font-bold tabular-nums">
                        {slots.filter((s) => s.status === "checked").length} / 21 slots completed
                      </span>
                    </div>

                    <div className="grid grid-cols-7 gap-2 max-w-lg mx-auto sm:mx-0 py-2">
                      {slots.map((slot) => {
                        let nodeStyle = "border-[#2F372B] bg-[#282F24] text-[#848F7F]";
                        let nodeIcon = null;
                        
                        if (slot.status === "checked") {
                          nodeStyle = "bg-[#C8AE7D] border-[#C8AE7D] text-[#161A14] font-bold";
                          nodeIcon = <IconCheck className="h-3.5 w-3.5 stroke-[3]" />;
                        } else if (slot.status === "missed") {
                          nodeStyle = "border-l-2 border-r-2 border-dashed border-[#D4846A]/60 bg-[#D4846A]/10 text-[#D4846A]";
                          nodeIcon = <IconShield className="h-2.5 w-2.5 text-[#D4846A]" />;
                        } else if (slot.status === "pending") {
                          nodeStyle = "border-2 border-[#C8AE7D] bg-[#C8AE7D]/10 text-[#C8AE7D] font-bold";
                        } else {
                          nodeStyle = "border border-[#2F372B] bg-[#282F24]/40 text-[#848F7F]/50";
                        }

                        const label = slot.label.split(" ")[1] || slot.label;

                        return (
                          <div
                            key={slot.index}
                            title={`${slot.label}: ${slot.status.toUpperCase()}${slot.date ? ` (${slot.date})` : ""}`}
                            className={`relative aspect-square flex flex-col items-center justify-center rounded-xl text-xs transition-all duration-300 ${nodeStyle}`}
                          >
                            <span className="text-[9px] font-mono leading-none">{label}</span>
                            {nodeIcon && (
                              <div className="absolute -bottom-1 -right-1 bg-[#1F241C] rounded-full p-[1px] border border-[#2F372B] flex items-center justify-center">
                                {nodeIcon}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Actions row */}
                  <div className="flex flex-wrap items-center gap-3 border-t border-[#2F372B] pt-5">
                    {status === "completed" && (
                      <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                        <div className="flex items-center gap-2 rounded-full border border-[#98A869]/35 bg-[#98A869]/12 px-5 py-2 text-xs font-sans font-semibold text-[#98A869]">
                          21-Day Cycle Completed
                        </div>
                        <button
                          onClick={() => handleRestart(contract.id)}
                          className="rounded-full bg-[#C8AE7D] text-[#161A14] px-6 py-2.5 text-xs font-sans font-semibold hover:bg-[#C8AE7D]/90 transition"
                        >
                          Start New 21-Day Cycle
                        </button>
                        <button
                          onClick={() => {
                            if (confirm("Are you sure you want to archive and remove this completed contract?")) {
                              deleteContract(contract.id);
                              bus.emit("pet:react", { message: "Contract archived." });
                            }
                          }}
                          className="rounded-full bg-[#282F24] border border-[#3E4839] text-[#B4BDB0] px-5 py-2 text-xs font-sans font-semibold hover:text-[#ECEFE8] transition"
                        >
                          Archive Contract
                        </button>
                      </div>
                    )}

                    {status === "broken" && (
                      <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                        <div className="flex items-center gap-2 rounded-full border border-[#D4846A]/35 bg-[#D4846A]/12 px-5 py-2 text-xs font-sans font-semibold text-[#D4846A]">
                          Contract Reset Needed (Shields Depleted)
                        </div>
                        <button
                          onClick={() => handleRestart(contract.id)}
                          className="rounded-full bg-[#C8AE7D] text-[#161A14] px-6 py-2.5 text-xs font-sans font-semibold hover:bg-[#C8AE7D]/90 transition"
                        >
                          Restart Contract (Day 1)
                        </button>
                      </div>
                    )}

                    {status === "active" && (
                      <button
                        onClick={() => handleCheckIn(contract.id)}
                        disabled={checkedInToday || checkingIn === contract.id}
                        className={`relative flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-sans font-semibold transition duration-200 active:scale-95 disabled:cursor-not-allowed ${
                          checkedInToday
                            ? "border border-[#98A869]/35 bg-[#98A869]/12 text-[#98A869]"
                            : "bg-[#C8AE7D] text-[#161A14] hover:bg-[#C8AE7D]/90"
                        }`}
                      >
                        {checkingIn === contract.id ? (
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-[#161A14] border-t-transparent" />
                        ) : checkedInToday ? (
                          <>Checked In Today</>
                        ) : (
                          <>Check In</>
                        )}
                      </button>
                    )}
                  </div>
                  
                  {/* AI Coach reflects */}
                  <div className="border-t border-[#2F372B] pt-5">
                    <div className="bg-[#282F24] border-l-4 border-[#A794C8] rounded-r-xl p-4 flex gap-3.5">
                      <div className="shrink-0 flex h-7 w-7 items-center justify-center rounded-full bg-[#A794C8]/12 text-[#A794C8]">
                        <IconBook className="h-4 w-4" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-[10px] font-mono font-semibold uppercase tracking-widest text-[#A794C8]">
                          Coach Note
                        </p>
                        <p className="font-reading text-xs leading-relaxed text-[#ECEFE8]">
                          {status === "completed" ? (
                            <>You completed all 21 check-in slots. Archive this contract or start a new cycle whenever you&apos;re ready.</>
                          ) : status === "broken" ? (
                            <>Your shields ran out, which happens. Reset back to Day 1 and pick up where you left off.</>
                          ) : shieldsRemaining < contract.shieldsMax ? (
                            <>A safety shield absorbed a missed day to protect your streak. Show up today to keep momentum steady.</>
                          ) : (
                            <>All safety shields are intact. Consistency is about returning, not perfection.</>
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
