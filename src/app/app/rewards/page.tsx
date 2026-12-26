"use client";

import { useState, useEffect } from "react";
import { useRewards } from "@/hooks/useRewards";
import { useXp } from "@/components/providers/XpProvider";
import { useRestTokens } from "@/lib/rewards/restTokens";
import { usePet } from "@/components/providers/PetProvider";
import Mascot from "@/components/pet/Mascot";
import { CATEGORY_LABELS, type RewardCategory } from "@/lib/rewards/types";
import { bus } from "@/lib/events";
import { fireConfetti } from "@/lib/confetti";
import {
  IconTrophy,
  IconCoin,
  IconVolume,
  IconVolumeOff,
  IconMessage,
  IconCookie,
  IconSparkles,
  IconLock,
  IconBookmark,
  IconCoffee,
  IconHourglass,
  IconPlus,
  IconTrash,
  IconCheck,
  IconPlayerPlay,
} from "@tabler/icons-react";

type Tab = "shop" | "pets" | "collection";

const CATEGORY_COLORS: Record<string, string> = {
  pass: "bg-[#98A869]/12 text-[#98A869] border-[#98A869]/30 font-mono",
  real_life: "bg-[#5C728E]/12 text-[#5C728E] border-[#5C728E]/30 font-mono",
  pet: "bg-[#A794C8]/12 text-[#A794C8] border-[#A794C8]/30 font-mono",
  title: "bg-[#C8AE7D]/12 text-[#C8AE7D] border-[#C8AE7D]/30 font-mono",
  theme: "bg-[#5C728E]/12 text-[#5C728E] border-[#5C728E]/30 font-mono",
  cosmetic: "bg-[#D4846A]/12 text-[#D4846A] border-[#D4846A]/30 font-mono",
};

const EMOJI_OPTIONS = ["🎮", "🍿", "📱", "😴", "🧋", "🍕", "📚", "🎧", "☕", "🍣", "🏖️", "👟", "🍰", "🎬", "🎨"];

export default function RewardsPage() {
  const { totalXp, awardXp } = useXp();
  const {
    shopRewards,
    unlockedRewards,
    purchaseReward,
    purchaseWithRestTokens,
    addCustomReward,
    deleteCustomReward,
    equipReward,
    loaded,
  } = useRewards();

  const {
    restTokens,
    activePass,
    spendTokens,
    activatePass,
    endPass,
  } = useRestTokens();

  const {
    activePet,
    petStats,
    feedPet,
    soundEnabled,
    toggleSound,
  } = usePet();

  const [activeTab, setActiveTab] = useState<Tab>("shop");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [justUnlocked, setJustUnlocked] = useState<string | null>(null);

  // Custom Reward Modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [customTitle, setCustomTitle] = useState("");
  const [customDesc, setCustomDesc] = useState("");
  const [customCost, setCustomCost] = useState("200");
  const [customCategory, setCustomCategory] = useState<RewardCategory>("pass");
  const [customIcon, setCustomIcon] = useState("🎮");

  function handlePurchaseXp(id: string) {
    const success = purchaseReward(id, totalXp);
    if (success) {
      setJustUnlocked(id);
      fireConfetti();
      bus.emit("pet:react", { message: "Reward unlocked! You earned this without guilt. ✨" });
      setTimeout(() => setJustUnlocked(null), 2500);
    }
  }

  function handlePurchaseRest(id: string, mins: number) {
    if (spendTokens(mins)) {
      const success = purchaseWithRestTokens(id, mins);
      if (success) {
        setJustUnlocked(id);
        fireConfetti();
        bus.emit("pet:react", { message: "Rest Pass claimed with your focus time! ☕" });
        setTimeout(() => setJustUnlocked(null), 2500);
      }
    }
  }

  function handleActivatePass(reward: { id: string; name: string; icon: string; durationMinutes?: number }) {
    activatePass({
      id: reward.id,
      name: reward.name,
      icon: reward.icon,
      durationMinutes: reward.durationMinutes || 25,
    });
    fireConfetti();
    bus.emit("pet:react", { message: "Rest Pass Active! Enjoy your leisure guilt-free! 🐱" });
  }

  function handleCreateCustomReward(e: React.FormEvent) {
    e.preventDefault();
    if (!customTitle.trim()) return;

    const costNum = Math.max(10, parseInt(customCost, 10) || 100);
    addCustomReward({
      name: customTitle.trim(),
      description: customDesc.trim() || "A personal real-world reward to fuel your motivation.",
      category: customCategory,
      icon: customIcon,
      cost: costNum,
      restCost: customCategory === "pass" ? Math.min(costNum, 60) : undefined,
      durationMinutes: customCategory === "pass" ? Math.min(costNum, 60) : undefined,
    });

    setShowAddModal(false);
    setCustomTitle("");
    setCustomDesc("");
    setCustomCost("200");
    fireConfetti();
  }

  function handleFeed() {
    feedPet();
    bus.emit("pet:react", { message: "Mona happily eats a snack! 🍖" });
  }

  function handleSpeak() {
    bus.emit("pet:react", { message: "Mona: You're building genuine consistency. Keep staying true to your goals! 🐱" });
  }

  const filteredShopRewards = shopRewards.filter((r) => {
    if (filterCategory === "all") return true;
    if (filterCategory === "pass") return r.category === "pass";
    if (filterCategory === "real_life") return r.category === "real_life";
    if (filterCategory === "cosmetic") return ["title", "theme", "cosmetic", "pet"].includes(r.category);
    if (filterCategory === "custom") return Boolean(r.isCustom);
    return true;
  });

  if (!loaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#161A14] text-[#ECEFE8]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#A794C8] border-t-transparent" />
          <p className="text-xs text-[#B4BDB0] font-mono">Loading Rewards Vault…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#161A14] text-[#ECEFE8] px-4 py-8 md:px-8 select-none">
      <div className="relative mx-auto max-w-[1400px] w-full space-y-6">

        {/* ═══════════════════════════════ ACTIVE REST PASS BANNER ══════════════════════════════ */}
        {activePass && (
          <div className="relative overflow-hidden rounded-2xl border border-[#98A869]/40 bg-[#2D3628] p-5 shadow-2xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 animate-fade-in">
            <div className="flex items-center gap-4">
              <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[#98A869]/30 bg-[#98A869]/15 text-3xl">
                {activePass.icon}
                <span className="absolute -top-1 -right-1 flex h-3 w-3 rounded-full bg-[#98A869]" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#98A869]">
                    Active Guilt-Free Rest Pass ({activePass.durationMinutes}m)
                  </span>
                </div>
                <h3 className="font-display text-lg font-semibold text-[#ECEFE8] mt-0.5">{activePass.name}</h3>
                <p className="text-xs text-[#B4BDB0] leading-relaxed font-sans mt-0.5">
                  Distraction monitors are suspended. Enjoy your downtime — you earned it.
                </p>
              </div>
            </div>

            <button
              onClick={endPass}
              className="shrink-0 rounded-xl border border-[#98A869]/30 bg-[#98A869]/20 hover:bg-[#98A869]/30 px-4 py-2 text-xs font-bold text-[#ECEFE8] font-sans transition"
            >
              Finish Rest Early
            </button>
          </div>
        )}

        {/* ═══════════════════════════════ DUAL CURRENCY HERO ══════════════════════════════ */}
        <div className="grid gap-4 md:grid-cols-2">
          {/* Card 1: Focus XP Balance */}
          <div className="relative overflow-hidden rounded-2xl border border-[#2F372B] bg-[#1F241C] p-6 shadow-xl flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[#C8AE7D]/30 bg-[#C8AE7D]/10 text-3xl text-[#C8AE7D]">
                <IconCoin size={36} />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#848F7F] font-mono">
                  Available XP Balance
                </span>
                <div className="text-4xl font-semibold font-mono text-[#ECEFE8] leading-none mt-1 tabular-nums">
                  {totalXp.toLocaleString()}
                </div>
                <p className="text-[11px] text-[#B4BDB0] mt-1 font-sans">
                  Earned from tasks, focus streaks, and rituals
                </p>
              </div>
            </div>
          </div>

          {/* Card 2: Guilt-Free Rest Token Bank */}
          <div className="relative overflow-hidden rounded-2xl border border-[#98A869]/25 bg-[#1F241C] p-6 shadow-xl flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[#98A869]/30 bg-[#98A869]/10 text-3xl text-[#98A869]">
                <IconHourglass size={34} />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#98A869] font-mono">
                  Guilt-Free Rest Bank
                </span>
                <div className="text-4xl font-semibold font-mono text-[#ECEFE8] leading-none mt-1 flex items-baseline gap-1 tabular-nums">
                  <span>{restTokens}</span>
                  <span className="text-base font-normal text-[#98A869]">mins</span>
                </div>
                <p className="text-[11px] text-[#B4BDB0] mt-1 font-sans">
                  Earned +1m per 5m focused to spend on guilt-free downtime
                </p>
              </div>
            </div>

            <span className="rounded-full border border-[#98A869]/30 bg-[#98A869]/10 px-2.5 py-1 text-[10px] font-bold text-[#98A869] font-mono shrink-0">
              REST SYSTEM
            </span>
          </div>
        </div>

        {/* ═══════════════════════════════ TAB BAR & ACTIONS ══════════════════════════════ */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#2F372B] pb-4">
          <div className="flex gap-1.5 rounded-2xl border border-[#2F372B] bg-[#1F241C] p-1.5 w-fit">
            {[
              { id: "shop", label: "Rewards Vault" },
              { id: "pets", label: "Mona Companion" },
              { id: "collection", label: `Unlocked Vault (${unlockedRewards.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as Tab)}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition-all duration-200 font-sans ${
                  activeTab === tab.id
                    ? "bg-[#A794C8] text-[#161A14] shadow-md shadow-black/25"
                    : "text-[#B4BDB0] hover:text-[#ECEFE8]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === "shop" && (
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-1.5 rounded-xl border border-[#A794C8]/30 bg-[#A794C8]/12 hover:bg-[#A794C8]/25 px-3.5 py-2 text-xs font-semibold text-[#D6C7EB] font-sans transition active:scale-95 w-fit"
            >
              <IconPlus size={14} />
              <span>Add Personal Reward</span>
            </button>
          )}
        </div>

        {/* ═══════════════════════════════ REWARDS VAULT TAB ══════════════════════════════ */}
        {activeTab === "shop" && (
          <div className="space-y-6">
            {/* Category Filter Pills */}
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: "all", label: "All Items" },
                { id: "pass", label: "Rest Passes" },
                { id: "real_life", label: "Real-Life Treats" },
                { id: "cosmetic", label: "Themes & Cosmetics" },
                { id: "custom", label: "My Custom Goals" },
              ].map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setFilterCategory(cat.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-medium border transition ${
                    filterCategory === cat.id
                      ? "border-[#A794C8]/40 bg-[#2D3628] text-[#ECEFE8] font-semibold"
                      : "border-[#2F372B] bg-[#1F241C] text-[#B4BDB0] hover:text-[#ECEFE8]"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {filteredShopRewards.length === 0 ? (
              <div className="rounded-2xl border border-[#2F372B] bg-[#1F241C] py-16 text-center space-y-3">
                <IconTrophy size={48} className="text-[#848F7F] mx-auto" />
                <h3 className="font-display text-lg font-semibold text-[#ECEFE8]">All rewards in this category unlocked</h3>
                <p className="text-xs text-[#B4BDB0] max-w-sm mx-auto">
                  Add custom real-world goals or continue building your focus streak.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filteredShopRewards.map((reward) => {
                  const reqRestMins = reward.restCost || reward.durationMinutes || 0;
                  const canAffordXp = totalXp >= reward.cost;
                  const canAffordRest = reward.category === "pass" && restTokens >= reqRestMins;
                  const isJustUnlocked = justUnlocked === reward.id;

                  return (
                    <div
                      key={reward.id}
                      className={`group relative overflow-hidden rounded-2xl border p-5 flex flex-col justify-between transition-all duration-300 ${
                        canAffordXp || canAffordRest
                          ? "border-[#2F372B] bg-[#1F241C] hover:border-[#A794C8]/40"
                          : "border-[#2F372B]/50 bg-[#1F241C]/60 opacity-60"
                      } ${isJustUnlocked ? "border-[#98A869] bg-[#2D3628] shadow-xl" : ""}`}
                    >
                      {/* Top Row: Icon + Badge + Custom Delete */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#282F24] border border-[#2F372B] text-2xl">
                            {reward.icon}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                                CATEGORY_COLORS[reward.category] || "border-[#3E4839] text-[#B4BDB0]"
                              }`}
                            >
                              {CATEGORY_LABELS[reward.category]}
                            </span>
                            {reward.isCustom && (
                              <button
                                onClick={() => deleteCustomReward(reward.id)}
                                title="Delete Custom Reward"
                                className="text-[#848F7F] hover:text-[#D4846A] transition p-1"
                              >
                                <IconTrash size={13} />
                              </button>
                            )}
                          </div>
                        </div>

                        <div>
                          <h4 className="font-display font-semibold text-sm text-[#ECEFE8] group-hover:text-[#D6C7EB] transition-colors">
                            {reward.name}
                          </h4>
                          <p className="mt-1 text-xs text-[#B4BDB0] leading-relaxed font-sans">
                            {reward.description}
                          </p>
                        </div>
                      </div>

                      {/* Bottom Row: Cost and Unlock Buttons */}
                      <div className="mt-5 pt-3 border-t border-[#2F372B] space-y-2">
                        {/* If it's a Rest Pass: Offer Rest Minutes purchase */}
                        {reward.category === "pass" && reqRestMins > 0 ? (
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-mono text-[#98A869] font-semibold flex items-center gap-1 tabular-nums">
                                {reqRestMins} Rest Mins
                              </span>
                              <button
                                disabled={!canAffordRest}
                                onClick={() => handlePurchaseRest(reward.id, reqRestMins)}
                                className="px-3 py-1 rounded-lg bg-[#98A869]/15 hover:bg-[#98A869]/25 border border-[#98A869]/30 text-[#98A869] text-xs font-semibold font-sans transition disabled:opacity-30 disabled:pointer-events-none"
                              >
                                Spend Tokens
                              </button>
                            </div>

                            <div className="flex items-center justify-between text-xs pt-1 border-t border-[#2F372B]">
                              <span className="font-mono text-[#C8AE7D] font-semibold flex items-center gap-1 tabular-nums">
                                {reward.cost} XP
                              </span>
                              <button
                                disabled={!canAffordXp}
                                onClick={() => handlePurchaseXp(reward.id)}
                                className="px-3 py-1 rounded-lg bg-[#282F24] hover:bg-[#2D3628] border border-[#2F372B] text-[#ECEFE8] text-xs font-semibold font-sans transition disabled:opacity-30 disabled:pointer-events-none"
                              >
                                Pay XP
                              </button>
                            </div>
                          </div>
                        ) : (
                          // Standard XP Purchase for Real-Life treats and Cosmetics
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-mono text-[#C8AE7D] font-semibold flex items-center gap-1 tabular-nums">
                              {reward.cost.toLocaleString()} XP
                            </span>
                            <button
                              disabled={!canAffordXp}
                              onClick={() => handlePurchaseXp(reward.id)}
                              className="px-3.5 py-1.5 rounded-lg bg-[#A794C8] hover:bg-[#B8A6D9] text-[#161A14] font-semibold text-xs transition active:scale-95 disabled:opacity-30 disabled:pointer-events-none"
                            >
                              {isJustUnlocked ? "Unlocked" : "Unlock"}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ═══════════════════════════════ MONA COMPANION TAB ══════════════════════════════ */}
        {activeTab === "pets" && (
          <div className="space-y-6">
            <div className="grid gap-6 md:grid-cols-3">
              {/* Mona Profile Card */}
              <div className="relative overflow-hidden rounded-2xl border border-[#2F372B] bg-[#1F241C] p-6 flex flex-col items-center text-center shadow-lg">
                <div className="absolute top-3 right-3 rounded-full border border-[#3E4839] bg-[#282F24] px-2.5 py-0.5 text-[10px] text-[#A794C8] font-mono">
                  Companion
                </div>
                <div className="relative mt-4 flex flex-col items-center">
                  <Mascot size={88} state="idle" />
                  <h2 className="font-display text-2xl mt-4 text-[#ECEFE8] font-semibold">Mona</h2>
                  <p className="text-xs text-[#848F7F] mt-1 uppercase tracking-widest font-mono">Focus Desk Buddy</p>
                  <p className="text-xs text-[#B4BDB0] mt-3 px-2 leading-relaxed font-sans">
                    Your digital focus partner. Mona sits quietly during focus sessions and acknowledges your consistency.
                  </p>
                </div>
                <div className="mt-6 flex gap-2 w-full font-sans">
                  <button
                    onClick={handleFeed}
                    className="flex-1 text-xs py-2 bg-[#98A869]/12 border border-[#98A869]/30 text-[#98A869] rounded-xl hover:bg-[#98A869]/20 active:scale-95 transition-all flex items-center justify-center gap-1 font-semibold"
                  >
                    <IconCookie size={14} />
                    Feed Snack
                  </button>
                  <button
                    onClick={handleSpeak}
                    className="flex-1 text-xs py-2 border border-[#3E4839] bg-[#282F24] text-[#ECEFE8] rounded-xl hover:bg-[#2D3628] active:scale-95 transition-all flex items-center justify-center gap-1 font-semibold"
                  >
                    <IconMessage size={14} />
                    Chat
                  </button>
                </div>
              </div>

              {/* Mona Attunement Stats */}
              <div className="rounded-2xl border border-[#2F372B] bg-[#1F241C] p-6 md:col-span-2 space-y-4 shadow-lg">
                <div className="flex items-center justify-between border-b border-[#2F372B] pb-3">
                  <h3 className="font-display font-semibold text-base text-[#ECEFE8] flex items-center gap-2">
                    Companion Attunement &amp; Stats
                  </h3>
                  <button
                    onClick={toggleSound}
                    className={`rounded-xl border px-3 py-1 text-xs font-semibold transition flex items-center gap-1.5 ${
                      soundEnabled
                        ? "border-[#5C728E]/40 bg-[#5C728E]/15 text-[#ECEFE8]"
                        : "border-[#2F372B] bg-[#282F24] text-[#848F7F] hover:text-[#ECEFE8]"
                    }`}
                  >
                    {soundEnabled ? <IconVolume size={13} /> : <IconVolumeOff size={13} />}
                    <span>{soundEnabled ? "Audio On" : "Muted"}</span>
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {[
                    { label: "Happiness", val: petStats.happiness, color: "bg-[#D4846A]", tip: "Increases when tasks are checked off" },
                    { label: "Focus Energy", val: petStats.energy, color: "bg-[#C8AE7D]", tip: "Replenishes during structured rest breaks" },
                    { label: "Attunement Bond", val: petStats.bond, color: "bg-[#A794C8]", tip: "Strengthens with daily unbroken streaks" },
                    { label: "Focus Synergy", val: petStats.focus, color: "bg-[#5C728E]", tip: "Grows with each completed focus block" },
                  ].map((stat) => (
                    <div key={stat.label} className="space-y-2 rounded-xl border border-[#2F372B] bg-[#282F24]/50 p-3">
                      <div className="flex justify-between text-xs font-semibold text-[#ECEFE8] font-sans">
                        <span>{stat.label}</span>
                        <span className="font-mono tabular-nums">{stat.val}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#161A14]">
                        <div
                          className={`h-full rounded-full ${stat.color} transition-all duration-700`}
                          style={{ width: `${stat.val}%` }}
                        />
                      </div>
                      <p className="text-[10px] text-[#848F7F]">{stat.tip}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════════════════════ UNLOCKED VAULT (INVENTORY) ══════════════════════════════ */}
        {activeTab === "collection" && (
          <div>
            {unlockedRewards.length === 0 ? (
              <div className="rounded-2xl border border-[#2F372B] bg-[#1F241C] py-20 text-center shadow-lg space-y-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#3E4839] bg-[#282F24] text-3xl mx-auto">
                  <IconBookmark size={32} className="text-[#848F7F]" />
                </div>
                <h3 className="font-display text-lg font-semibold text-[#ECEFE8]">Your Unlocked Vault is Empty</h3>
                <p className="text-xs text-[#B4BDB0] max-w-sm mx-auto font-sans">
                  Complete focus sessions and spend your earned Rest Tokens or XP in the shop.
                </p>
                <button
                  onClick={() => setActiveTab("shop")}
                  className="px-5 py-2 rounded-xl bg-[#A794C8] hover:bg-[#B8A6D9] text-[#161A14] font-semibold text-xs font-sans transition"
                >
                  Browse Rewards Shop
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {unlockedRewards.map((reward) => {
                  const isPass = reward.category === "pass";
                  const isPassActive = activePass?.id === reward.id;

                  return (
                    <div
                      key={reward.id}
                      className={`group relative overflow-hidden rounded-2xl border p-5 flex flex-col justify-between transition-all duration-300 ${
                        isPassActive
                          ? "border-[#98A869] bg-[#2D3628] shadow-lg"
                          : reward.equipped
                          ? "border-[#A794C8] bg-[#282F24] shadow-md"
                          : "border-[#2F372B] bg-[#1F241C] hover:border-[#3E4839]"
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#282F24] border border-[#2F372B] text-2xl">
                            {reward.icon}
                          </div>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                              CATEGORY_COLORS[reward.category] || "border-[#3E4839] text-[#B4BDB0]"
                            }`}
                          >
                            {CATEGORY_LABELS[reward.category]}
                          </span>
                        </div>

                        <div>
                          <h4 className="font-display font-semibold text-sm text-[#ECEFE8]">{reward.name}</h4>
                          <p className="mt-1 text-xs text-[#B4BDB0] leading-relaxed font-sans">{reward.description}</p>
                        </div>
                      </div>

                      <div className="mt-5 pt-3 border-t border-[#2F372B]">
                        {isPass ? (
                          <button
                            onClick={() => handleActivatePass(reward)}
                            disabled={isPassActive}
                            className={`w-full py-2 rounded-xl text-xs font-semibold font-sans transition flex items-center justify-center gap-1.5 ${
                              isPassActive
                                ? "bg-[#98A869]/20 border border-[#98A869]/40 text-[#98A869]"
                                : "bg-[#98A869] hover:bg-[#98A869]/90 text-[#161A14] shadow-md active:scale-95"
                            }`}
                          >
                            <IconPlayerPlay size={13} />
                            <span>{isPassActive ? "Currently Active" : `Activate ${reward.durationMinutes || 25}m Rest Pass`}</span>
                          </button>
                        ) : reward.category === "real_life" ? (
                          <div className="w-full py-2 rounded-xl border border-[#5C728E]/30 bg-[#5C728E]/10 text-center text-xs font-semibold text-[#98A869] font-sans flex items-center justify-center gap-1.5">
                            <IconCheck size={14} />
                            <span>Earned &amp; Claimed</span>
                          </div>
                        ) : (
                          <button
                            onClick={() => equipReward(reward.id)}
                            className={`w-full py-2 rounded-xl text-xs font-semibold font-sans transition ${
                              reward.equipped
                                ? "bg-[#282F24] border border-[#3E4839] text-[#B4BDB0] hover:text-[#ECEFE8]"
                                : "bg-[#A794C8] hover:bg-[#B8A6D9] text-[#161A14] shadow-md active:scale-95"
                            }`}
                          >
                            {reward.equipped ? "Unequip" : "Equip Cosmetic"}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ═══════════════════════════════ ADD CUSTOM REWARD MODAL ══════════════════════════════ */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <div className="w-full max-w-md rounded-2xl border border-[#3E4839] bg-[#1F241C] p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-[#2F372B] pb-3">
                <h3 className="font-display font-semibold text-base text-[#ECEFE8]">Create Real-World Reward</h3>
                <button onClick={() => setShowAddModal(false)} className="text-[#848F7F] hover:text-[#ECEFE8] text-lg">×</button>
              </div>

              <form onSubmit={handleCreateCustomReward} className="space-y-4">
                {/* Emoji Selector */}
                <div className="space-y-1.5">
                  <label className="text-xs text-[#B4BDB0] font-mono uppercase tracking-wider">Icon</label>
                  <div className="flex flex-wrap gap-2">
                    {EMOJI_OPTIONS.map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => setCustomIcon(em)}
                        className={`h-9 w-9 rounded-lg border text-lg flex items-center justify-center transition ${
                          customIcon === em
                            ? "border-[#A794C8] bg-[#A794C8]/15 scale-105"
                            : "border-[#2F372B] bg-[#282F24] hover:bg-[#2D3628]"
                        }`}
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Name */}
                <div className="space-y-1.5">
                  <label className="text-xs text-[#B4BDB0] font-mono uppercase tracking-wider">Reward Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Order Sushi, Play 1hr Cyberpunk"
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    className="w-full rounded-xl border border-[#3E4839] bg-[#282F24] px-3.5 py-2 text-xs text-[#ECEFE8] placeholder-[#848F7F] focus:border-[#A794C8] focus:outline-none"
                  />
                </div>

                {/* Description */}
                <div className="space-y-1.5">
                  <label className="text-xs text-[#B4BDB0] font-mono uppercase tracking-wider">Description</label>
                  <input
                    type="text"
                    placeholder="e.g. Enjoy completely guilt-free after hitting goals"
                    value={customDesc}
                    onChange={(e) => setCustomDesc(e.target.value)}
                    className="w-full rounded-xl border border-[#3E4839] bg-[#282F24] px-3.5 py-2 text-xs text-[#ECEFE8] placeholder-[#848F7F] focus:border-[#A794C8] focus:outline-none"
                  />
                </div>

                {/* Type and Cost */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs text-[#B4BDB0] font-mono uppercase tracking-wider">Category</label>
                    <select
                      value={customCategory}
                      onChange={(e) => setCustomCategory(e.target.value as RewardCategory)}
                      className="w-full rounded-xl border border-[#3E4839] bg-[#282F24] px-3 py-2 text-xs text-[#ECEFE8] focus:border-[#A794C8] focus:outline-none"
                    >
                      <option value="pass">Rest Pass (Mins)</option>
                      <option value="real_life">Real Life Treat</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs text-[#B4BDB0] font-mono uppercase tracking-wider">Cost (XP / Mins)</label>
                    <input
                      type="number"
                      min="10"
                      max="10000"
                      value={customCost}
                      onChange={(e) => setCustomCost(e.target.value)}
                      className="w-full rounded-xl border border-[#3E4839] bg-[#282F24] px-3.5 py-2 text-xs text-[#ECEFE8] focus:border-[#A794C8] focus:outline-none font-mono"
                    />
                  </div>
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2 rounded-xl border border-[#3E4839] text-xs font-semibold text-[#B4BDB0] hover:text-[#ECEFE8]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-[#A794C8] hover:bg-[#B8A6D9] text-[#161A14] font-semibold text-xs font-sans transition shadow-md"
                  >
                    Add Reward
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
