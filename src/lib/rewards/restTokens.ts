"use client";

import { useState, useEffect, useCallback } from "react";
import { bus } from "@/lib/events";

export interface ActiveRestPass {
  id: string;
  name: string;
  icon: string;
  startedAt: number;
  durationMinutes: number;
}

const STORAGE_KEY_TOKENS = "focura.rest_tokens";
const STORAGE_KEY_PASS = "focura.active_rest_pass";
const STORAGE_KEY_LOAN = "focura.challenge_loan_debt";
const STORAGE_KEY_LIFELINE = "focura.challenge_lifeline_date";

export function isDailyLifeLineAvailable(): boolean {
  if (typeof window === "undefined") return true;
  const today = new Date().toLocaleDateString("sv-SE");
  const lastUsed = localStorage.getItem(STORAGE_KEY_LIFELINE);
  return lastUsed !== today;
}

export function useDailyLifeLine(): boolean {
  if (typeof window === "undefined") return false;
  const today = new Date().toLocaleDateString("sv-SE");
  const lastUsed = localStorage.getItem(STORAGE_KEY_LIFELINE);
  if (lastUsed === today) return false;
  localStorage.setItem(STORAGE_KEY_LIFELINE, today);
  bus.emit("challenge_lifeline:used", { date: today });
  return true;
}

export function getStoredRestTokens(): number {
  if (typeof window === "undefined") return 0;
  const val = localStorage.getItem(STORAGE_KEY_TOKENS);
  const parsed = parseInt(val || "0", 10);
  return isNaN(parsed) ? 0 : Math.max(0, parsed);
}

export function setStoredRestTokens(amount: number): void {
  if (typeof window === "undefined") return;
  const safe = Math.max(0, Math.round(amount));
  localStorage.setItem(STORAGE_KEY_TOKENS, String(safe));
  bus.emit("rest_tokens:changed", { balance: safe });
}

export function getStoredLoanDebt(): number {
  if (typeof window === "undefined") return 0;
  const val = localStorage.getItem(STORAGE_KEY_LOAN);
  const parsed = parseInt(val || "0", 10);
  return isNaN(parsed) ? 0 : Math.max(0, parsed);
}

export function setStoredLoanDebt(amount: number): void {
  if (typeof window === "undefined") return;
  const safe = Math.max(0, Math.round(amount));
  localStorage.setItem(STORAGE_KEY_LOAN, String(safe));
  bus.emit("challenge_loan:changed", { debt: safe });
}

export function getActiveRestPass(): ActiveRestPass | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(STORAGE_KEY_PASS);
  if (!raw) return null;
  try {
    const pass = JSON.parse(raw) as ActiveRestPass;
    const now = Date.now();
    const expiresAt = pass.startedAt + pass.durationMinutes * 60 * 1000;
    if (now >= expiresAt) {
      localStorage.removeItem(STORAGE_KEY_PASS);
      return null;
    }
    return pass;
  } catch {
    return null;
  }
}

export function setActiveRestPass(pass: ActiveRestPass | null): void {
  if (typeof window === "undefined") return;
  if (!pass) {
    localStorage.removeItem(STORAGE_KEY_PASS);
  } else {
    localStorage.setItem(STORAGE_KEY_PASS, JSON.stringify(pass));
  }
  bus.emit("rest_pass:changed", { pass });

  try {
    const electronAPI = (window as unknown as { electronAPI?: { setRestPassActive?: (active: boolean) => void } }).electronAPI;
    electronAPI?.setRestPassActive?.(Boolean(pass));
  } catch { /* ignore */ }
}

export function useRestTokens() {
  const [restTokens, setRestTokens] = useState<number>(0);
  const [activePass, setActivePass] = useState<ActiveRestPass | null>(null);
  const [loanDebt, setLoanDebt] = useState<number>(0);
  const [lifeLineAvailable, setLifeLineAvailable] = useState<boolean>(true);

  useEffect(() => {
    setRestTokens(getStoredRestTokens());
    setActivePass(getActiveRestPass());
    setLoanDebt(getStoredLoanDebt());
    setLifeLineAvailable(isDailyLifeLineAvailable());

    const unsubTokens = bus.on("rest_tokens:changed", (data: any) => {
      if (typeof data?.balance === "number") setRestTokens(data.balance);
    });

    const unsubPass = bus.on("rest_pass:changed", (data: any) => {
      setActivePass(data?.pass ?? null);
    });

    const unsubLoan = bus.on("challenge_loan:changed", (data: any) => {
      if (typeof data?.debt === "number") setLoanDebt(data.debt);
    });

    const unsubLifeLine = bus.on("challenge_lifeline:used", () => {
      setLifeLineAvailable(false);
    });

    // Check pass expiration and lifeline date rollover every 10s
    const interval = setInterval(() => {
      const current = getActiveRestPass();
      setActivePass(current);
      setLifeLineAvailable(isDailyLifeLineAvailable());
    }, 10000);

    return () => {
      unsubTokens();
      unsubPass();
      unsubLoan();
      unsubLifeLine();
      clearInterval(interval);
    };
  }, []);

  const addTokens = useCallback((minutes: number) => {
    const current = getStoredRestTokens();
    const updated = current + Math.max(0, Math.round(minutes));
    setStoredRestTokens(updated);
  }, []);

  const spendTokens = useCallback((minutes: number): boolean => {
    const current = getStoredRestTokens();
    if (current < minutes) return false;
    setStoredRestTokens(current - minutes);
    return true;
  }, []);

  const borrowLoan = useCallback((minutes: number, maxCeiling: number = 10): boolean => {
    const currentDebt = getStoredLoanDebt();
    if (currentDebt + minutes > maxCeiling) return false;
    const newDebt = currentDebt + minutes;
    setStoredLoanDebt(newDebt);
    return true;
  }, []);

  const claimDailyLifeLine = useCallback((): boolean => {
    const success = useDailyLifeLine();
    if (success) {
      setLifeLineAvailable(false);
    }
    return success;
  }, []);

  const repayLoanWithEarned = useCallback(
    (earnedMinutes: number): { netEarned: number; repaid: number; remainingDebt: number } => {
      const currentDebt = getStoredLoanDebt();
      if (currentDebt > 0) {
        // 50/50 split prevents debt fatigue: 50% pays down debt, 50% is credited directly to active bank
        const debtPortion = Math.max(1, Math.ceil(earnedMinutes * 0.5));
        const repaid = Math.min(currentDebt, debtPortion);
        const remainingDebt = currentDebt - repaid;
        setStoredLoanDebt(remainingDebt);
        const netEarned = Math.max(0, earnedMinutes - repaid);
        if (netEarned > 0) {
          const currentTokens = getStoredRestTokens();
          setStoredRestTokens(currentTokens + netEarned);
        }
        return { netEarned, repaid, remainingDebt };
      } else {
        const currentTokens = getStoredRestTokens();
        setStoredRestTokens(currentTokens + earnedMinutes);
        return { netEarned: earnedMinutes, repaid: 0, remainingDebt: 0 };
      }
    },
    []
  );

  const activatePass = useCallback((pass: { id: string; name: string; icon: string; durationMinutes: number }) => {
    const newPass: ActiveRestPass = {
      id: pass.id,
      name: pass.name,
      icon: pass.icon,
      startedAt: Date.now(),
      durationMinutes: pass.durationMinutes,
    };
    setActiveRestPass(newPass);
  }, []);

  const endPass = useCallback(() => {
    setActiveRestPass(null);
  }, []);

  return {
    restTokens,
    loanDebt,
    lifeLineAvailable,
    activePass,
    addTokens,
    spendTokens,
    borrowLoan,
    claimDailyLifeLine,
    repayLoanWithEarned,
    activatePass,
    endPass,
  };
}
