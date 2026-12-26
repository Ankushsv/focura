"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { bus } from "@/lib/events";

export type SpoonMode = "flow" | "gentle";

interface SpoonModeContextType {
  spoonMode: SpoonMode;
  isGentleMode: boolean;
  toggleSpoonMode: () => void;
  setSpoonMode: (mode: SpoonMode) => void;
}

const SpoonModeContext = createContext<SpoonModeContextType>({
  spoonMode: "flow",
  isGentleMode: false,
  toggleSpoonMode: () => {},
  setSpoonMode: () => {},
});

const STORAGE_KEY = "focura.spoon_mode";

export function SpoonModeProvider({ children }: { children: React.ReactNode }) {
  const [spoonMode, setSpoonModeState] = useState<SpoonMode>("flow");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(STORAGE_KEY) as SpoonMode | null;
      if (saved === "gentle" || saved === "flow") {
        setSpoonModeState(saved);
      }
    }
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.dataset.spoonMode = spoonMode;
    return () => {
      if (document.documentElement.dataset.spoonMode === spoonMode) {
        delete document.documentElement.dataset.spoonMode;
      }
    };
  }, [spoonMode]);

  const setSpoonMode = useCallback((mode: SpoonMode) => {
    setSpoonModeState(mode);
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEY, mode);
    }
    if (mode === "gentle") {
      bus.emit("pet:react", {
        message: "Gentle Mode active 🪫 No pressure today. Doing even 3 minutes is a massive victory.",
      });
    } else {
      bus.emit("pet:react", {
        message: "High Flow Mode active 🔋 Ready to conquer your deep work quests!",
      });
    }
  }, []);

  const toggleSpoonMode = useCallback(() => {
    setSpoonModeState((prev) => {
      const next = prev === "flow" ? "gentle" : "flow";
      if (typeof window !== "undefined") {
        localStorage.setItem(STORAGE_KEY, next);
      }
      if (next === "gentle") {
        bus.emit("pet:react", {
          message: "Gentle Mode active 🪫 Zero guilt, low friction, pacing your dopamine safely.",
        });
      } else {
        bus.emit("pet:react", {
          message: "High Flow Mode active 🔋 Let's ride the wave into deep focus!",
        });
      }
      return next;
    });
  }, []);

  return (
    <SpoonModeContext.Provider
      value={{
        spoonMode,
        isGentleMode: spoonMode === "gentle",
        toggleSpoonMode,
        setSpoonMode,
      }}
    >
      {children}
    </SpoonModeContext.Provider>
  );
}

export function useSpoonMode() {
  return useContext(SpoonModeContext);
}
