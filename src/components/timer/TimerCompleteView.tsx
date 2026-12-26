"use client";

import React from "react";
import type { Task } from "@/lib/tasks/types";
import type { GhostComparisonResult } from "@/lib/timer/ghostRace";
import GhostReplayCard from "@/components/timer/GhostReplayCard";
import { Button, Card } from "@/components/ui";
import { IconConfetti, IconCheck, IconRocket } from "@tabler/icons-react";

export interface TimerCompleteViewProps {
  focusXp: number;
  earnedRestMinutes: number;
  isHardcoreChallenge: boolean;
  lastRepayment: {
    netEarned: number;
    repaid: number;
    remainingDebt: number;
  } | null;
  lastGhostResult: GhostComparisonResult | null;
  task: Task | null | undefined;
  actualMinutesFocused: number;
  claimed: boolean;
  taskCompletedChoice: boolean | null;
  setTaskCompletedChoice: (val: boolean) => void;
  onExtendSession: (addMinutes: number) => void;
  onClaimRewards: () => void;
  onReset: () => void;
}

export default function TimerCompleteView({
  focusXp,
  earnedRestMinutes,
  isHardcoreChallenge,
  lastRepayment,
  lastGhostResult,
  task,
  actualMinutesFocused,
  claimed,
  taskCompletedChoice,
  setTaskCompletedChoice,
  onExtendSession,
  onClaimRewards,
  onReset,
}: TimerCompleteViewProps) {
  return (
    <div className="flex-1 max-w-lg mx-auto w-full flex flex-col justify-between py-2 select-none text-center">
      <div className="my-auto space-y-4">
        <div className="w-16 h-16 rounded-full bg-[rgba(152,168,105,0.14)] border border-[#98A869]/35 text-[#98A869] flex items-center justify-center mx-auto text-2xl">
          <IconConfetti size={28} />
        </div>

        <div className="space-y-1">
          <h1 className="text-xl font-display font-bold text-[#ECEFE8]">
            Focus Block Completed
          </h1>
          <p className="text-xs text-[#848F7F]">
            Session recorded to your consistency streak and timeline audit.
          </p>
        </div>

        {/* Reward Showcase: XP + Guilt-Free Rest Tokens */}
        <Card className="p-5 space-y-3">
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="bg-[#282F24]/60 border border-[#2F372B] rounded-lg p-3">
              <span className="text-[10px] font-mono text-[#A794C8] uppercase font-bold">
                Focus XP
              </span>
              <p className="text-2xl font-mono font-bold text-[#ECEFE8] mt-0.5 tabular-nums">
                +{focusXp}
              </p>
            </div>
            <div className="bg-[#282F24]/60 border border-[#2F372B] rounded-lg p-3">
              <span className="text-[10px] font-mono text-[#98A869] uppercase font-bold">
                Guilt-Free Rest
              </span>
              <p className="text-2xl font-mono font-bold text-[#98A869] mt-0.5 tabular-nums">
                +{earnedRestMinutes}m
              </p>
            </div>
          </div>
          {lastRepayment && lastRepayment.repaid > 0 ? (
            <div className="p-3 rounded-lg bg-[rgba(200,174,125,0.10)] border border-[#C8AE7D]/30 text-[#ECEFE8] text-xs text-left space-y-1">
              <p className="font-bold font-mono text-[11px] text-[#C8AE7D]">
                Time Loan Repayment:
              </p>
              <p className="text-[11px] text-[#B4BDB0] leading-relaxed">
                {lastRepayment.repaid}m was automatically deducted to pay off your emergency loan.
                {lastRepayment.remainingDebt > 0
                  ? ` ${lastRepayment.remainingDebt}m debt remaining.`
                  : " Your loan debt is now completely paid off."}
              </p>
              {lastRepayment.netEarned > 0 && (
                <p className="text-[11px] text-[#98A869] font-semibold">
                  +{lastRepayment.netEarned}m surplus added to your Earned Rest Bank.
                </p>
              )}
            </div>
          ) : (
            <p className="text-[11px] text-[#848F7F] leading-relaxed">
              You earned {earnedRestMinutes} minutes of guilt-free downtime tokens (
              {isHardcoreChallenge ? "10% hardcore rate" : "20% standard rate"}). Spend them
              without guilt.
            </p>
          )}
        </Card>

        {/* Ghost Race Replay Card */}
        <GhostReplayCard result={lastGhostResult} />

        {/* Task Completion Check */}
        {task && actualMinutesFocused >= 2 && !claimed && (
          <div className="bg-[#1F241C] border border-[#2F372B] rounded-xl p-4 text-left space-y-2.5">
            <p className="text-xs font-medium text-[#B4BDB0]">
              Did you complete:{" "}
              <span className="text-[#ECEFE8] font-bold">&ldquo;{task.title}&rdquo;</span>?
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setTaskCompletedChoice(true)}
                className={`py-2 rounded-lg text-xs font-medium border transition flex items-center justify-center gap-1.5 ${
                  taskCompletedChoice === true
                    ? "bg-[rgba(152,168,105,0.16)] border-[#98A869] text-[#98A869]"
                    : "bg-[#282F24]/50 border-[#2F372B] text-[#B4BDB0] hover:text-[#ECEFE8]"
                }`}
              >
                <IconCheck size={14} /> Yes, completed
              </button>
              <button
                onClick={() => setTaskCompletedChoice(false)}
                className={`py-2 rounded-lg text-xs font-medium border transition flex items-center justify-center gap-1.5 ${
                  taskCompletedChoice === false
                    ? "bg-[#2D3628] border-[#3E4839] text-[#ECEFE8]"
                    : "bg-[#282F24]/50 border-[#2F372B] text-[#B4BDB0] hover:text-[#ECEFE8]"
                }`}
              >
                Still in progress
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Keep Riding Flow Milestone Button */}
      {actualMinutesFocused < 180 && (
        <div className="pt-2 flex justify-center">
          <button
            type="button"
            onClick={() => {
              const target =
                actualMinutesFocused < 25
                  ? 25
                  : actualMinutesFocused < 60
                  ? 60
                  : actualMinutesFocused < 120
                  ? 120
                  : 180;
              const add = Math.max(5, target - actualMinutesFocused);
              onExtendSession(add);
            }}
            className="w-full max-w-md py-2.5 rounded-xl bg-[#2D3628] hover:bg-[#282F24] border border-[#5C728E]/40 text-[#98A869] font-display font-bold text-xs flex items-center justify-center gap-2 transition active:scale-[0.99]"
          >
            <IconRocket size={15} />
            <span>
              Still In Flow? Keep Riding to{" "}
              {actualMinutesFocused < 25
                ? "25m"
                : actualMinutesFocused < 60
                ? "60m (1h)"
                : actualMinutesFocused < 120
                ? "120m (2h)"
                : "180m (3h)"}
            </span>
          </button>
        </div>
      )}

      {/* Claim / Done Action + Quiet Post-00:00 +5m Binary */}
      <div className="pt-2 flex flex-col items-center gap-2">
        {!claimed ? (
          <div className="w-full max-w-md flex items-center gap-2">
            {actualMinutesFocused < 180 && (
              <Button
                variant="secondary"
                size="lg"
                onClick={() => onExtendSession(5)}
                className="shrink-0 font-mono text-[13px]"
                title="Add 5 quiet minutes to finish your current thought"
              >
                +5m
              </Button>
            )}
            <Button variant="primary" size="lg" className="flex-1 font-display" onClick={onClaimRewards}>
              Claim Rewards & Log Minutes
            </Button>
          </div>
        ) : (
          <Button variant="secondary" size="lg" className="w-full max-w-md font-display" onClick={onReset}>
            Return to Focus Cockpit
          </Button>
        )}
      </div>
    </div>
  );
}
