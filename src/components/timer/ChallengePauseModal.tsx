"use client";

import React from "react";
import { useTimer } from "@/components/providers/TimerProvider";
import { useRestTokens } from "@/lib/rewards/restTokens";
import {
  IconShield,
  IconPlayerPlay,
  IconAlertTriangle,
  IconFlame,
  IconClock,
  IconCoins,
  IconHeart,
} from "@tabler/icons-react";

export default function ChallengePauseModal() {
  const {
    timerMode,
    isHardcoreChallenge,
    stage,
    running,
    isBreakMode,
    challengePauseRemaining,
    borrowChallengeLoan,
    deployDailyLifeLine,
    setRunning,
    startSelectedSoundscape,
  } = useTimer();

  const { restTokens, loanDebt, lifeLineAvailable } = useRestTokens();

  // Only render when paused in an active Challenge session
  if (timerMode !== "challenge" || stage !== "session" || running || isBreakMode) {
    return null;
  }

  const maxCeiling = isHardcoreChallenge ? 5 : 10;
  const canBorrow = loanDebt < maxCeiling;
  const isUrgent = challengePauseRemaining <= 30;

  const mins = Math.floor(challengePauseRemaining / 60);
  const secs = challengePauseRemaining % 60;
  const formattedTime = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

  const handleResume = () => {
    setRunning(true);
    startSelectedSoundscape();
  };

  const handleTakeLoan = () => {
    const borrowAmount = Math.min(5, maxCeiling - loanDebt);
    if (borrowAmount > 0) {
      borrowChallengeLoan(borrowAmount);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#161A14]/85 backdrop-blur-md animate-fade-in">
      <div
        className={`w-full max-w-lg rounded-2xl border p-6 flex flex-col space-y-5 shadow-2xl transition-all ${
          isUrgent
            ? "bg-[#1F241C] border-[#D4846A] ring-1 ring-[#D4846A]/40"
            : "bg-[#1F241C] border-[#3E4839]"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#2F372B] pb-3">
          <div className="flex items-center gap-2">
            <span
              className={`p-1.5 rounded-lg ${
                isUrgent ? "bg-[#D4846A]/20 text-[#D4846A]" : "bg-[#A794C8]/12 text-[#A794C8]"
              }`}
            >
              {isUrgent ? <IconAlertTriangle size={20} /> : <IconShield size={20} />}
            </span>
            <div>
              <h2 className="text-base font-display font-bold text-[#ECEFE8] flex items-center gap-2">
                <span>Pause Defense Active</span>
                {isHardcoreChallenge && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#D4846A]/15 text-[#D4846A] border border-[#D4846A]/40 flex items-center gap-1">
                    <IconFlame size={11} /> Hardcore
                  </span>
                )}
              </h2>
              <p className="text-xs text-[#848F7F]">Challenge Mode rules in effect</p>
            </div>
          </div>

          <span
            className={`font-mono text-xs px-2.5 py-1 rounded-full font-bold ${
              isUrgent
                ? "bg-[#D4846A]/20 text-[#D4846A] border border-[#D4846A]/40"
                : "bg-[#282F24] text-[#B4BDB0] border border-[#2F372B]"
            }`}
          >
            {isUrgent ? "CRITICAL RISK" : "GRACE ACTIVE"}
          </span>
        </div>

        {/* Countdown Timer Display */}
        <div className="text-center py-2 space-y-1">
          <span className="text-xs font-mono uppercase tracking-widest text-[#848F7F]">
            Time Before Session Collapse
          </span>
          <div
            className={`text-6xl font-mono font-bold tracking-tight tabular-nums ${
              isUrgent ? "text-[#D4846A]" : "text-[#ECEFE8]"
            }`}
          >
            {formattedTime}
          </div>
          <p className="text-xs text-[#B4BDB0]">
            {challengePauseRemaining > 60
              ? "Free 2-minute grace period buffer is ticking down."
              : isUrgent
              ? "Session progress will be lost when the timer reaches 00:00."
              : "Less than 1 minute remaining. Prepare to resume."}
          </p>
        </div>

        {/* Defense Shield Status */}
        <div className="space-y-3">
          {restTokens > 0 ? (
            <div className="p-3.5 rounded-xl bg-[#98A869]/12 border border-[#98A869]/30 flex items-start gap-3">
              <IconCoins size={18} className="text-[#98A869] shrink-0 mt-0.5" />
              <div className="text-xs space-y-0.5">
                <p className="font-semibold text-[#98A869]">
                  Earned Bank Defense: {restTokens}m Available
                </p>
                <p className="text-[#B4BDB0] text-[11px] leading-relaxed">
                  When the grace timer hits 00:00, 1 minute will automatically be deducted from your
                  Earned Bank every 60 seconds to keep your progress safe.
                </p>
              </div>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-[#D4846A]/12 border border-[#D4846A]/30 flex items-start gap-3">
              <IconAlertTriangle size={18} className="text-[#D4846A] shrink-0 mt-0.5" />
              <div className="text-xs space-y-1">
                <p className="font-semibold text-[#D4846A]">
                  Zero Bank Defense Tokens Available
                </p>
                <p className="text-[#B4BDB0] text-[11px] leading-relaxed">
                  You have no earned rest time in your bank. If the countdown reaches 00:00, progress
                  made in this focus block will be reset.
                </p>

                {/* Loan Option */}
                {canBorrow ? (
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={handleTakeLoan}
                      className="w-full py-2 px-3 rounded-lg bg-[#C8AE7D]/15 hover:bg-[#C8AE7D]/25 border border-[#C8AE7D]/40 text-[#C8AE7D] text-xs font-semibold flex items-center justify-between transition group"
                    >
                      <span className="flex items-center gap-1.5">
                        <IconClock size={14} className="text-[#C8AE7D]" />
                        <span>Borrow +{Math.min(5, maxCeiling - loanDebt)}m Emergency Time Loan</span>
                      </span>
                      <span className="font-mono text-[10px] text-[#C8AE7D] tabular-nums">
                        Debt: {loanDebt}m / {maxCeiling}m
                      </span>
                    </button>
                    <p className="text-[10px] text-[#848F7F] mt-1">
                      Loans add immediate pause buffer and are repaid automatically from future focus sessions.
                    </p>
                  </div>
                ) : (
                  <div className="pt-2 text-[11px] font-mono text-[#D4846A] bg-[#282F24] p-2 rounded-lg border border-[#D4846A]/30 tabular-nums">
                    Debt Ceiling Reached ({loanDebt}m / {maxCeiling}m max). You must repay your debt by
                    completing focus blocks before taking another loan.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Daily Emergency Life-Line */}
        <div className="pt-1 border-t border-[#2F372B]">
          {lifeLineAvailable ? (
            <div className="p-3 rounded-xl bg-[#282F24] border border-[#D4846A]/30 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="p-1.5 rounded-lg bg-[#D4846A]/20 text-[#D4846A] shrink-0">
                  <IconHeart size={16} className="fill-current" />
                </span>
                <div className="text-left truncate">
                  <span className="font-bold text-[#ECEFE8] block text-xs truncate">
                    Daily Life-Line (1/1 Ready)
                  </span>
                  <span className="text-[10px] text-[#848F7F] block truncate">
                    Unexpected interruption? Deploy once per day for +2m grace.
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => deployDailyLifeLine()}
                className="px-3 py-1.5 rounded-lg bg-[#D4846A] hover:opacity-90 text-[#161A14] font-mono font-bold text-[11px] shrink-0 shadow-sm active:scale-95 transition flex items-center gap-1"
              >
                <span>Use Life-Line</span>
              </button>
            </div>
          ) : (
            <div className="px-3 py-2 rounded-xl bg-[#282F24] border border-[#2F372B] flex items-center justify-between text-[11px] text-[#848F7F] font-mono">
              <span className="flex items-center gap-1.5">
                <IconHeart size={14} className="text-[#848F7F]" />
                <span>Daily Life-Line: Used today</span>
              </span>
              <span className="text-[10px]">Resets at midnight</span>
            </div>
          )}
        </div>

        {/* Action Button */}
        <div className="pt-2">
          <button
            type="button"
            onClick={handleResume}
            className="w-full py-3 rounded-xl bg-[#A794C8] hover:bg-[#B8A6D9] active:scale-[0.99] text-[#161A14] font-display font-bold text-sm tracking-wide shadow-lg flex items-center justify-center gap-2.5 transition"
          >
            <IconPlayerPlay size={16} className="fill-current" />
            <span>Resume Focus Now</span>
          </button>
        </div>
      </div>
    </div>
  );
}
