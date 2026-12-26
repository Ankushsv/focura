"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { bus } from "@/lib/events";
import {
  type TimelineBlock,
  type DayTemplate,
  type DayTemplateBlock,
  type TimelineUserPrefs,
  minutesToTime,
  timeToMinutes,
  toDateString,
} from "@/lib/timeline/types";

// ─── Supabase column whitelist (task_title is local-only) ───────────────────
function toDbBlockPayload(block: Partial<TimelineBlock>): Record<string, unknown> {
  const allowed: (keyof TimelineBlock)[] = [
    "date",
    "block_type",
    "task_id",
    "life_category",
    "life_label",
    "life_emoji",
    "start_time",
    "planned_duration_minutes",
    "actual_duration_minutes",
    "status",
    "position_order",
    "layer",
    "pauses",
  ];
  const payload: Record<string, unknown> = {};
  for (const key of allowed) {
    if (block[key] !== undefined) {
      payload[key] = block[key];
    }
  }
  return payload;
}

// ─── Local-First Timeline Store ──────────────────────────────────────────────

export function useTimeline(date: string) {
  const [blocks, setBlocks] = useState<TimelineBlock[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem(`focura.timeline.blocks.${date}`);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) return parsed;
        }
      } catch {}
    }
    return [];
  });

  const [loading, setLoading] = useState(true);

  const [prefs, setPrefs] = useState<TimelineUserPrefs>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("focura.timeline.prefs");
        if (saved) {
          const parsed = JSON.parse(saved);
          return {
            wake_hour: parsed.wake_hour ?? 7,
            sleep_hour: parsed.sleep_hour ?? 23,
            timeline_setup_done: parsed.timeline_setup_done === true,
          };
        }
        const legacyDone = localStorage.getItem("focura_timeline_setup_done") === "true";
        if (legacyDone) {
          return { wake_hour: 7, sleep_hour: 23, timeline_setup_done: true };
        }
      } catch {}
    }
    return {
      wake_hour: 7,
      sleep_hour: 23,
      timeline_setup_done: false,
    };
  });

  const [templates, setTemplates] = useState<DayTemplate[]>([]);

  // ── Load blocks for the given date ─────────────────────────────────────
  const loadBlocks = useCallback(async () => {
    // 1. Instant local read (always replace state so stale blocks from another date never linger)
    let localBlocks: TimelineBlock[] = [];
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem(`focura.timeline.blocks.${date}`);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            localBlocks = parsed;
          }
        }
      } catch {}
    }
    setBlocks(localBlocks);

    // 2. Cloud sync if authenticated
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("timeline_blocks")
        .select("*")
        .eq("user_id", user.id)
        .eq("date", date)
        .order("start_time", { ascending: true });

      if (!error && data) {
        const localById = new Map(localBlocks.map((b) => [b.id, b]));
        const cloudBlocks = (data as TimelineBlock[]).map((cb) => {
          const cached = localById.get(cb.id);
          return cached?.task_title && !cb.task_title
            ? { ...cb, task_title: cached.task_title }
            : cb;
        });

        // Keep any unsynced local-only blocks so offline/fallback entries don't vanish
        const cloudIds = new Set(cloudBlocks.map((b) => b.id));
        const unsyncedLocal = localBlocks.filter(
          (b) => b.id.startsWith("tb_") && !cloudIds.has(b.id)
        );
        const merged = [...cloudBlocks, ...unsyncedLocal].sort((a, b) =>
          a.start_time.localeCompare(b.start_time)
        );

        setBlocks(merged);
        if (typeof window !== "undefined") {
          localStorage.setItem(`focura.timeline.blocks.${date}`, JSON.stringify(merged));
        }
      }
    } catch (err) {
      console.warn("Failed to load timeline blocks from cloud:", err);
    }
  }, [date]);

  // ── Load user prefs ────────────────────────────────────────────────────
  const loadPrefs = useCallback(async () => {
    // 1. Instant local load
    if (typeof window !== "undefined") {
      try {
        const localSaved = localStorage.getItem("focura.timeline.prefs");
        const localDone = localStorage.getItem("focura_timeline_setup_done") === "true";
        if (localSaved) {
          const parsed = JSON.parse(localSaved);
          setPrefs({
            wake_hour: parsed.wake_hour ?? 7,
            sleep_hour: parsed.sleep_hour ?? 23,
            timeline_setup_done: parsed.timeline_setup_done || localDone || false,
          });
        } else if (localDone) {
          setPrefs(prev => ({ ...prev, timeline_setup_done: true }));
        }
      } catch {}
    }

    // 2. Cloud sync if authenticated
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from("profiles")
        .select("wake_hour, sleep_hour, timeline_setup_done")
        .eq("id", user.id)
        .single();

      if (data) {
        setPrefs(prev => {
          const isDone = Boolean(data.timeline_setup_done || prev.timeline_setup_done);
          const next = {
            wake_hour: data.wake_hour ?? prev.wake_hour ?? 7,
            sleep_hour: data.sleep_hour ?? prev.sleep_hour ?? 23,
            timeline_setup_done: isDone,
          };
          if (typeof window !== "undefined") {
            localStorage.setItem("focura.timeline.prefs", JSON.stringify(next));
            if (isDone) localStorage.setItem("focura_timeline_setup_done", "true");
          }
          return next;
        });
      }
    } catch (err) {
      console.warn("Failed to load timeline prefs from cloud:", err);
    }
  }, []);

  // ── Load templates ─────────────────────────────────────────────────────
  const loadTemplates = useCallback(async () => {
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from("day_templates")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (data) setTemplates(data as DayTemplate[]);
    } catch (err) {
      console.warn("Failed to load templates:", err);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      setLoading(true);
      await Promise.all([loadBlocks(), loadPrefs(), loadTemplates()]);
      if (active) setLoading(false);
    };
    void init();
    return () => { active = false; };
  }, [date, loadBlocks, loadPrefs, loadTemplates]);

  // Synchronize blocks on timer events and cross-tab storage changes
  useEffect(() => {
    const unsubRefresh = bus.on("timeline:refresh", () => {
      void loadBlocks();
    });
    const unsubStart = bus.on("timer:start", () => {
      void loadBlocks();
    });
    const unsubStop = bus.on("timer:stop", () => {
      void loadBlocks();
    });
    const unsubComplete = bus.on("timer:session-complete", () => {
      void loadBlocks();
    });

    const handleStorage = (e: StorageEvent) => {
      if (e.key === `focura.timeline.blocks.${date}`) {
        void loadBlocks();
      }
    };
    if (typeof window !== "undefined") {
      window.addEventListener("storage", handleStorage);
    }

    return () => {
      unsubRefresh();
      unsubStart();
      unsubStop();
      unsubComplete();
      if (typeof window !== "undefined") {
        window.removeEventListener("storage", handleStorage);
      }
    };
  }, [date, loadBlocks]);

  // ── Save prefs (Local-First Guarantee) ──────────────────────────────────
  const savePrefs = useCallback(async (updates: Partial<TimelineUserPrefs>) => {
    // 1. Immediately write to state and localStorage so sleep modal NEVER pops up again
    setPrefs(prev => {
      const next = { ...prev, ...updates };
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem("focura.timeline.prefs", JSON.stringify(next));
          if (next.timeline_setup_done) {
            localStorage.setItem("focura_timeline_setup_done", "true");
          }
        } catch (e) {
          console.warn("LocalStorage timeline prefs write error:", e);
        }
      }
      return next;
    });

    // 2. Sync to Supabase in background without blocking
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      await supabase.from("profiles").update(updates).eq("id", user.id);
    } catch (err) {
      console.warn("Supabase timeline prefs sync warning:", err);
    }
  }, []);

  // ── Create block (Local-First Guarantee) ────────────────────────────────
  const createBlock = useCallback(async (
    block: Omit<TimelineBlock, "id" | "user_id" | "created_at" | "updated_at">
  ): Promise<TimelineBlock | null> => {
    const tempId = "tb_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);
    const newLocalBlock: TimelineBlock = {
      ...block,
      id: tempId,
      user_id: "local_user",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    setBlocks(prev => {
      const updated = [...prev, newLocalBlock].sort((a, b) =>
        a.start_time.localeCompare(b.start_time)
      );
      if (typeof window !== "undefined") {
        localStorage.setItem(`focura.timeline.blocks.${date}`, JSON.stringify(updated));
      }
      return updated;
    });

    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return newLocalBlock;

      const dbPayload = { ...toDbBlockPayload(block), user_id: user.id };
      const { data, error } = await supabase
        .from("timeline_blocks")
        .insert(dbPayload)
        .select()
        .single();

      if (!error && data) {
        const cloudBlock: TimelineBlock = {
          ...(data as TimelineBlock),
          ...(block.task_title ? { task_title: block.task_title } : {}),
        };
        setBlocks(prev => {
          const updated = prev.map(b => b.id === tempId ? cloudBlock : b);
          if (typeof window !== "undefined") {
            localStorage.setItem(`focura.timeline.blocks.${date}`, JSON.stringify(updated));
          }
          return updated;
        });
        return cloudBlock;
      } else if (error) {
        console.warn("Failed to insert timeline block to Supabase:", error.message);
      }
    } catch (err) {
      console.warn("Failed to create cloud block:", err);
    }
    return newLocalBlock;
  }, [date]);

  // ── Update block ───────────────────────────────────────────────────────
  const updateBlock = useCallback(async (
    id: string,
    updates: Partial<TimelineBlock>
  ) => {
    setBlocks(prev => {
      const updated = prev.map(b => b.id === id ? { ...b, ...updates } : b);
      if (typeof window !== "undefined") {
        localStorage.setItem(`focura.timeline.blocks.${date}`, JSON.stringify(updated));
      }
      return updated;
    });

    if (id.startsWith("tb_")) return;

    try {
      const supabase = createClient();
      const dbUpdates = toDbBlockPayload(updates);
      if (Object.keys(dbUpdates).length === 0) return;
      const { error } = await supabase.from("timeline_blocks").update(dbUpdates).eq("id", id);
      if (error) console.warn("Failed to update cloud block:", error.message);
    } catch (err) {
      console.warn("Failed to update cloud block:", err);
    }
  }, [date]);

  // ── Delete block ───────────────────────────────────────────────────────
  const deleteBlock = useCallback(async (id: string) => {
    setBlocks(prev => {
      const updated = prev.filter(b => b.id !== id);
      if (typeof window !== "undefined") {
        localStorage.setItem(`focura.timeline.blocks.${date}`, JSON.stringify(updated));
      }
      return updated;
    });

    if (id.startsWith("tb_")) return;

    try {
      const supabase = createClient();
      const { error } = await supabase.from("timeline_blocks").delete().eq("id", id);
      if (error) console.warn("Failed to delete cloud block:", error.message);
    } catch (err) {
      console.warn("Failed to delete cloud block:", err);
    }
  }, [date]);

  // ── Swap two blocks' start times or shift conflicting block ──────────────
  const swapBlocks = useCallback(async (idA: string, idBOrTime: string) => {
    const a = blocks.find(b => b.id === idA);
    const b = blocks.find(b => b.id === idBOrTime);

    if (a && b) {
      await Promise.all([
        updateBlock(idA, { start_time: b.start_time }),
        updateBlock(idBOrTime, { start_time: a.start_time }),
      ]);
    } else if (a && typeof idBOrTime === "string" && idBOrTime.includes(":")) {
      // Direct shift of block A to new start_time string
      await updateBlock(idA, { start_time: idBOrTime });
    }
  }, [blocks, updateBlock]);

  // ── Push blocks after an overrun ───────────────────────────────────────
  const pushBlocksAfter = useCallback(async (
    overranBlockId: string,
    overrunMinutes: number
  ): Promise<string[]> => {
    const overranBlock = blocks.find(b => b.id === overranBlockId);
    if (!overranBlock) return [];

    const overranEndMinutes =
      timeToMinutes(overranBlock.start_time) + overranBlock.planned_duration_minutes;

    const pushable = blocks
      .filter(b => b.id !== overranBlockId && timeToMinutes(b.start_time) >= overranEndMinutes)
      .sort((a, b) => timeToMinutes(a.start_time) - timeToMinutes(b.start_time));

    const overflow: string[] = [];

    for (const block of pushable) {
      const newStartMins = timeToMinutes(block.start_time) + overrunMinutes;
      const newEndMins = newStartMins + block.planned_duration_minutes;

      if (newEndMins > 24 * 60) {
        overflow.push(block.id);
      }

      await updateBlock(block.id, { start_time: minutesToTime(newStartMins) });
    }

    return overflow;
  }, [blocks, updateBlock]);

  // ── Complete a session (save actual duration, push if needed) ──────────
  const completeSession = useCallback(async (
    blockId: string,
    actualMinutes: number
  ) => {
    const block = blocks.find(b => b.id === blockId);
    if (!block) return { overflow: [] as string[], overrun: 0 };

    const overrun = actualMinutes - block.planned_duration_minutes;
    const status: TimelineBlock["status"] =
      actualMinutes < block.planned_duration_minutes
        ? "completed"
        : overrun > 5
        ? "overran"
        : "completed";

    await updateBlock(blockId, {
      actual_duration_minutes: actualMinutes,
      status,
    });

    let overflow: string[] = [];
    if (status === "overran" && overrun > 0) {
      overflow = await pushBlocksAfter(blockId, overrun);
    }

    return { overflow, overrun: Math.max(0, overrun) };
  }, [blocks, updateBlock, pushBlocksAfter]);

  // ── Save current blocks as a template ──────────────────────────────────
  const saveTemplate = useCallback(async (name: string) => {
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const templateBlocks: DayTemplateBlock[] = blocks.map(b => ({
        block_type: b.block_type,
        life_category: b.life_category ?? undefined,
        life_label: b.life_label ?? undefined,
        life_emoji: b.life_emoji ?? undefined,
        start_time: b.start_time,
        planned_duration_minutes: b.planned_duration_minutes,
      }));

      const { data } = await supabase
        .from("day_templates")
        .insert({
          user_id: user.id,
          name,
          blocks: templateBlocks,
        })
        .select()
        .single();

      if (data) {
        setTemplates(prev => [data as DayTemplate, ...prev]);
      }
    } catch (err) {
      console.warn("Failed to save template:", err);
    }
  }, [blocks]);

  // ── Apply a template (skip conflicts) ─────────────────────────────────
  const applyTemplate = useCallback(async (
    template: DayTemplate,
    onConflict?: (label: string) => Promise<boolean>
  ) => {
    for (const tblock of template.blocks) {
      const startMins = timeToMinutes(tblock.start_time);
      const endMins = startMins + tblock.planned_duration_minutes;

      // Check overlap
      const hasConflict = blocks.some(existing => {
        const eStart = timeToMinutes(existing.start_time);
        const eEnd = eStart + existing.planned_duration_minutes;
        return startMins < eEnd && endMins > eStart;
      });

      if (hasConflict) {
        const skip = onConflict
          ? !(await onConflict(tblock.life_label || tblock.life_category || "Block"))
          : true;
        if (skip) continue;
      }

      await createBlock({
        date,
        block_type: "life",
        life_category: tblock.life_category ?? null,
        life_label: tblock.life_label ?? null,
        life_emoji: tblock.life_emoji ?? null,
        start_time: tblock.start_time,
        planned_duration_minutes: tblock.planned_duration_minutes,
        status: "planned",
        position_order: 0,
        layer: "plan",
      });
    }
  }, [blocks, date, createBlock]);

  // ── Computed summary stats (Realistic waking hours) ───────────────────
  const summary = (() => {
    const wake = prefs.wake_hour ?? 7;
    const sleep = prefs.sleep_hour ?? 23;
    const wakingMinutes = sleep > wake ? (sleep - wake) * 60 : (24 - wake + sleep) * 60;

    let focusPlanned = 0;
    let lifePlanned = 0;

    for (const b of blocks) {
      if (b.block_type === "focus") focusPlanned += b.planned_duration_minutes;
      if (b.block_type === "life") lifePlanned += b.planned_duration_minutes;
    }

    const unallocated = Math.max(0, wakingMinutes - focusPlanned - lifePlanned);
    const focusBlocks = blocks.filter(b => b.block_type === "focus");
    const completedBlocks = blocks.filter(b => b.status === "completed" || b.status === "overran");

    const focusPct = Math.min(100, Math.round((focusPlanned / Math.max(1, wakingMinutes)) * 100));
    const lifePct = Math.min(100 - focusPct, Math.round((lifePlanned / Math.max(1, wakingMinutes)) * 100));
    const freePct = Math.max(0, 100 - focusPct - lifePct);

    return {
      focusMinutes: focusPlanned,
      focusPlannedMinutes: focusPlanned,
      lifeMinutes: lifePlanned,
      lifePlannedMinutes: lifePlanned,
      freeMinutes: unallocated,
      unallocatedMinutes: unallocated,
      wakingMinutes,
      completedTasks: completedBlocks.length,
      focusPct,
      lifePct,
      freePct,
      focusBlockCount: focusBlocks.length,
      completedBlockCount: completedBlocks.length,
      completionRate: focusBlocks.length > 0
        ? Math.round((completedBlocks.length / focusBlocks.length) * 100)
        : 0,
    };
  })();

  return {
    blocks,
    loading,
    prefs,
    templates,
    summary,
    savePrefs,
    createBlock,
    updateBlock,
    deleteBlock,
    swapBlocks,
    pushBlocksAfter,
    completeSession,
    saveTemplate,
    applyTemplate,
    loadBlocks,
  };
}
