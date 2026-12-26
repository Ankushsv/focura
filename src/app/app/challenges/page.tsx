"use client";

import { useEffect, useState } from "react";
import { useChallenges } from "@/hooks/useChallenges";
import { useXp } from "@/components/providers/XpProvider";
import { bus } from "@/lib/events";
import { fireConfetti } from "@/lib/confetti";
import { 
  IconCircleCheck, 
  IconTrophy, 
  IconHourglass, 
  IconShield, 
  IconClock, 
  IconSun, 
  IconLock,
  IconFlame,
  IconChevronRight 
} from "@tabler/icons-react";
import { CATEGORY_COLORS, type ChallengeCategory } from "@/lib/challenges/types";

function useCountdown() {
  const [ms, setMs] = useState(0);

  useEffect(() => {
    function calc() {
      const now = new Date();
      const sunday = new Date(now);
      const daysUntilSunday = (7 - now.getDay()) % 7 || 7;
      sunday.setDate(now.getDate() + daysUntilSunday);
      sunday.setHours(0, 0, 0, 0);
      setMs(sunday.getTime() - now.getTime());
    }
    calc();
    const id = setInterval(calc, 1000);
    return () => clearInterval(id);
  }, []);

  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const s = totalSec % 60;
  const m = Math.floor(totalSec / 60) % 60;
  const h = Math.floor(totalSec / 3600) % 24;
  const d = Math.floor(totalSec / 86400);

  return { d, h, m, s };
}

const CATEGORY_LABELS: Record<ChallengeCategory, string> = {
  focus: "Focus",
  tasks: "Tasks",
  consistency: "Streaks",
  social: "Social",
};

const CATEGORY_BG: Record<ChallengeCategory, string> = {
  focus: "rgba(92, 114, 142, 0.12)", // slate tint
  tasks: "rgba(200, 174, 125, 0.12)", // sand tint
  consistency: "rgba(167, 148, 200, 0.12)", // lavender tint
  social: "rgba(212, 132, 106, 0.12)", // terracotta tint
};

function getChallengeIcon(iconStr: string, size = 24) {
  switch (iconStr) {
    case "⚔️":
      return <IconCircleCheck size={size} className="text-[#C8AE7D]" />;
    case "⏳":
      return <IconHourglass size={size} className="text-[#5C728E]" />;
    case "🛡️":
      return <IconShield size={size} className="text-[#A794C8]" />;
    case "⌛":
      return <IconClock size={size} className="text-[#5C728E]" />;
    case "🐉":
      return <IconFlame size={size} className="text-[#D4846A]" />;
    case "🌅":
      return <IconSun size={size} className="text-[#C8AE7D]" />;
    default:
      return <IconCircleCheck size={size} className="text-[#C8AE7D]" />;
  }
}

export default function ChallengesPage() {
  const { challenges, loaded, incrementProgress, claimChallenge } =
    useChallenges();
  const { awardXp } = useXp();
  const { d, h, m, s } = useCountdown();

  const [claiming, setClaiming] = useState<string | null>(null);
  const [incrementing, setIncrementing] = useState<string | null>(null);

  function handleClaim(challengeId: string) {
    setClaiming(challengeId);
    setTimeout(() => {
      const xp = claimChallenge(challengeId);
      if (xp > 0) {
        awardXp(xp, "challenges");
        fireConfetti();
        bus.emit("pet:react", {
          message: "Challenge complete! Keep up the great work! ✨",
        });
      }
      setClaiming(null);
    }, 400);
  }

  function handleIncrement(challengeId: string) {
    setIncrementing(challengeId);
    incrementProgress(challengeId, 1);
    setTimeout(() => setIncrementing(null), 300);
  }

  const totalChallenges = challenges.length;
  const completedChallenges = challenges.filter((c) => c.claimed).length;

  if (!loaded) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#C8AE7D]/30 border-t-[#C8AE7D]" />
      </div>
    );
  }

  return (
    <div className="text-[#ECEFE8] space-y-6">
      {/* ── Challenges Hero ── */}
      <div className="relative mx-auto max-w-[1400px]">
        <div className="relative overflow-hidden rounded-2xl border border-[#2F372B] bg-[#1F241C] px-7 py-7 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_12px_32px_rgba(0,0,0,0.4)]">
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            {/* Left: title */}
            <div className="flex items-start gap-5">
              <div className="relative flex-shrink-0">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#C8AE7D]/25 bg-[#282F24]">
                  <IconTrophy size={32} className="text-[#C8AE7D]" />
                </div>
              </div>
              <div>
                <div className="mb-1 flex items-center gap-2 text-[10px] font-mono font-semibold uppercase tracking-[0.18em] text-[#C8AE7D]">
                  Weekly Goals
                </div>
                <h1 className="font-serif font-medium text-3xl tracking-tight text-[#ECEFE8] sm:text-4xl">
                  Weekly Challenges
                </h1>
                <p className="mt-1 font-cursive text-lg text-[#B4BDB0]">
                  Complete these weekly milestones to earn bonus XP before they reset.
                </p>
                {/* Countdown */}
                <div className="mt-3 flex items-center gap-2">
                  <span className="text-[10px] font-mono text-[#848F7F] uppercase tracking-widest">Resets in</span>
                  <div className="flex items-center gap-1.5 font-mono">
                    {[
                      { val: d, label: "d" },
                      { val: h, label: "h" },
                      { val: m, label: "m" },
                      { val: s, label: "s" },
                    ].map(({ val, label }) => (
                      <div key={label} className="flex items-baseline gap-0.5">
                        <span className="rounded-lg border border-[#2F372B] bg-[#282F24] px-2 py-0.5 text-sm font-semibold text-[#C8AE7D] tabular-nums">
                          {String(val).padStart(2, "0")}
                        </span>
                        <span className="text-[10px] text-[#848F7F]">{label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Right: progress ring */}
            <div className="flex flex-col items-center gap-1.5">
              <div className="relative flex h-24 w-24 items-center justify-center rounded-full border border-[#2F372B] bg-[#282F24]">
                <svg className="absolute inset-0 h-full w-full -rotate-90">
                  <circle
                    cx="48"
                    cy="48"
                    r="40"
                    stroke="rgba(255,255,255,0.06)"
                    strokeWidth="6"
                    fill="transparent"
                  />
                  <circle
                    cx="48"
                    cy="48"
                    r="40"
                    stroke="#C8AE7D"
                    strokeWidth="6"
                    fill="transparent"
                    strokeDasharray={`${2 * Math.PI * 40}`}
                    strokeDashoffset={`${2 * Math.PI * 40 * (1 - (totalChallenges > 0 ? completedChallenges / totalChallenges : 0))}`}
                    strokeLinecap="round"
                    className="transition-all duration-1000"
                  />
                </svg>
                <div className="z-10 text-center">
                  <div className="text-lg font-mono font-semibold text-[#ECEFE8] tabular-nums">
                    {completedChallenges}
                  </div>
                  <div className="text-[10px] text-[#848F7F] font-mono">
                    / {totalChallenges}
                  </div>
                </div>
              </div>
              <div className="text-[10px] font-mono text-[#848F7F] uppercase tracking-wider">Completed</div>
            </div>
          </div>

          {/* Progress bar across bottom */}
          <div className="relative mt-6 h-1.5 w-full overflow-hidden rounded-full bg-[#2F372B]">
            <div
              className="h-full rounded-full transition-all duration-1000"
              style={{
                width: `${totalChallenges > 0 ? (completedChallenges / totalChallenges) * 100 : 0}%`,
                background: "linear-gradient(90deg, #C8AE7D, #A794C8)",
              }}
            />
          </div>
        </div>
      </div>

      {/* ── Challenge Grid ── */}
      <div className="relative mx-auto max-w-[1400px]">
        {challenges.length === 0 ? (
          <div className="flex flex-col items-center gap-6 py-24 text-center rounded-2xl border border-[#2F372B] bg-[#1F241C] p-8">
            <div className="relative">
              <IconTrophy size={64} className="text-[#848F7F]" />
            </div>
            <div>
              <h2 className="font-display font-medium text-2xl text-[#ECEFE8]">No challenges active this week</h2>
              <p className="mt-2 text-[#B4BDB0] font-sans">No challenges currently available. Check back soon.</p>
            </div>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2">
            {challenges.map((challenge) => {
              const categoryDetails: Record<ChallengeCategory, { color: string; bg: string; border: string }> = {
                focus: { color: "#5C728E", bg: CATEGORY_BG.focus, border: "rgba(92,114,142,0.25)" },
                tasks: { color: "#C8AE7D", bg: CATEGORY_BG.tasks, border: "rgba(200,174,125,0.25)" },
                consistency: { color: "#A794C8", bg: CATEGORY_BG.consistency, border: "rgba(167,148,200,0.25)" },
                social: { color: "#D4846A", bg: CATEGORY_BG.social, border: "rgba(212,132,106,0.25)" },
              };
              
              const detail = categoryDetails[challenge.category];
              const pct = Math.min(
                challenge.target > 0
                  ? (challenge.progress / challenge.target) * 100
                  : 0,
                100
              );
              const isComplete =
                challenge.progress >= challenge.target && !challenge.claimed;
              const isClaimed = challenge.claimed;

              return (
                <div
                  key={challenge.id}
                  className={`group relative overflow-hidden rounded-2xl border transition-all duration-300 ${
                    isComplete
                      ? "border-[#C8AE7D]/60 bg-[#1F241C]"
                      : isClaimed
                      ? "border-[#2F372B]/60 bg-[#282F24]/50 opacity-60"
                      : "border-[#2F372B] bg-[#1F241C] hover:border-[#C8AE7D]/40"
                  }`}
                >
                  {/* Left accent border */}
                  <div
                    className="absolute left-0 top-0 h-full w-1"
                    style={{ backgroundColor: isClaimed ? "rgba(236,239,232,0.12)" : detail.color }}
                  />

                  {/* Subtle bg tint */}
                  <div
                    className="pointer-events-none absolute inset-0 opacity-40"
                    style={{
                      background: `linear-gradient(135deg, ${detail.bg} 0%, transparent 60%)`,
                    }}
                  />

                  <div className="relative p-6">
                    {/* Header */}
                    <div className="mb-4 flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105"
                          style={{ backgroundColor: detail.bg, border: `1px solid ${detail.color}40` }}
                        >
                          {getChallengeIcon(challenge.icon, 24)}
                        </div>
                        <div>
                          <div className="font-semibold text-[#ECEFE8] font-display tracking-wide leading-tight">
                            {challenge.title}
                          </div>
                          <div className="mt-1 text-xs text-[#B4BDB0] font-sans leading-relaxed">
                            {challenge.description}
                          </div>
                        </div>
                      </div>

                      {/* Category badge */}
                      <span
                        className="flex-shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider font-mono"
                        style={{ backgroundColor: detail.bg, color: detail.color, border: `1px solid ${detail.color}30` }}
                      >
                        {CATEGORY_LABELS[challenge.category]}
                      </span>
                    </div>

                    {/* XP reward info */}
                    <div className="mb-3 flex items-center justify-between font-sans">
                      <span className="text-xs text-[#B4BDB0]">
                        Progress: <span className="text-[#ECEFE8] font-mono tabular-nums">{challenge.progress}</span> / <span className="text-[#ECEFE8] font-mono tabular-nums">{challenge.target}</span>{" "}
                        {challenge.category === "focus" && challenge.target > 10 ? "min" : challenge.category === "tasks" ? "tasks" : ""}
                      </span>
                      <span className="rounded-full border border-[#C8AE7D]/30 bg-[#C8AE7D]/10 px-2.5 py-0.5 text-xs font-mono font-semibold text-[#C8AE7D]">
                        +{challenge.xpReward} XP
                      </span>
                    </div>

                    {/* Progress bar */}
                    <div className="mb-2 h-2 w-full overflow-hidden rounded-full bg-[#282F24] border border-[#2F372B]">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${pct}%`,
                          background: isClaimed 
                            ? "rgba(236,239,232,0.12)" 
                            : `linear-gradient(90deg, ${detail.color}, #C8AE7D)`,
                        }}
                      />
                    </div>

                    {/* Status text */}
                    <div className="mb-4 text-xs font-sans">
                      {isClaimed ? (
                        <span className="text-[#848F7F] flex items-center gap-1">Reward claimed</span>
                      ) : isComplete ? (
                        <span className="text-[#C8AE7D] font-semibold flex items-center gap-1">Challenge completed — claim your reward</span>
                      ) : (
                        <span className="text-[#B4BDB0]">{challenge.target - challenge.progress} remaining to complete</span>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-3 flex-wrap">
                      {isClaimed ? (
                        <div className="flex items-center gap-1.5 rounded-xl border border-[#2F372B] bg-[#282F24] px-4 py-2 text-xs font-semibold text-[#848F7F]">
                          Claimed
                        </div>
                      ) : isComplete ? (
                        <button
                          onClick={() => handleClaim(challenge.id)}
                          disabled={claiming === challenge.id}
                          className="relative flex items-center gap-1.5 rounded-xl bg-[#C8AE7D] hover:bg-[#C8AE7D]/90 px-5 py-2.5 text-xs font-semibold text-[#161A14] transition-all active:scale-95 disabled:pointer-events-none"
                        >
                          {claiming === challenge.id ? (
                            <div className="h-4 w-4 animate-spin rounded-full border-2 border-[#161A14] border-t-transparent" />
                          ) : (
                            <>
                              <IconTrophy size={16} />
                              Claim XP
                            </>
                          )}
                        </button>
                      ) : (
                        <div className="h-8 w-8 rounded-full border border-[#2F372B] bg-[#282F24]/50 flex items-center justify-center">
                          <IconLock size={14} className="text-[#848F7F]" />
                        </div>
                      )}

                      {/* Simulate for testing */}
                      {!isClaimed && (
                        <button
                          onClick={() => handleIncrement(challenge.id)}
                          disabled={
                            incrementing === challenge.id ||
                            challenge.progress >= challenge.target
                          }
                          className={`rounded-lg border border-[#2F372B] px-3 py-1.5 text-[10px] text-[#B4BDB0] font-mono transition-all hover:border-[#C8AE7D]/40 hover:text-[#ECEFE8] disabled:pointer-events-none disabled:opacity-20 ${
                            incrementing === challenge.id ? "scale-95 opacity-50" : ""
                          }`}
                        >
                          + Simulate
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
