"use client";

import { useCallback, useEffect, useState, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  uid,
  seedTasks,
  type Energy,
  type Priority,
  type Subtask,
  type Task,
} from "@/lib/tasks/types";

const STORAGE_KEY = "focura.tasks.v2";
const ENERGY_KEY = "focura.energy.v2";

/**
 * Local-First Task Store with Background Supabase Cloud Sync.
 * Ensures zero data loss, instant page transitions, and offline desktop resilience.
 */
export function useTasks() {
  const [tasks, setTasks] = useState<Task[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch {}
    }
    return seedTasks();
  });

  const [energy, setEnergyState] = useState<Energy>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(ENERGY_KEY) as Energy;
      if (saved && ["low", "medium", "high"].includes(saved)) return saved;
    }
    return "medium";
  });

  const [loaded, setLoaded] = useState(false);
  const tasksRef = useRef(tasks);
  tasksRef.current = tasks;

  // Sync to localStorage whenever tasks change
  const persistLocally = useCallback((updated: Task[]) => {
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch (err) {
        console.warn("Failed to write tasks to localStorage:", err);
      }
    }
  }, []);

  // Load from Supabase on mount (if authenticated), merging with local state
  useEffect(() => {
    let active = true;

    async function loadData() {
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        
        // If not logged in, local-first state is already active
        if (!user) {
          if (active) setLoaded(true);
          return;
        }

        // Fetch cloud tasks
        const { data: dbTasks, error: tasksError } = await supabase
          .from("tasks")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });

        if (tasksError) throw tasksError;

        // Fetch subtasks
        const { data: dbSubtasks } = await supabase
          .from("subtasks")
          .select("*")
          .eq("user_id", user.id);

        // Fetch profile energy
        const { data: profile } = await supabase
          .from("profiles")
          .select("energy")
          .eq("id", user.id)
          .single();

        if (active) {
          if (profile?.energy) {
            setEnergyState(profile.energy as Energy);
            if (typeof window !== "undefined") {
              localStorage.setItem(ENERGY_KEY, profile.energy);
            }
          }

          if (dbTasks && dbTasks.length > 0) {
            const mappedTasks: Task[] = dbTasks.map((t: any) => {
              const subs = (dbSubtasks || [])
                .filter((s: any) => s.task_id === t.id)
                .map((s: any) => ({
                  id: s.id,
                  label: s.label || s.text || "",
                  text: s.label || s.text || "",
                  xp: s.xp || 10,
                  done: s.done || false,
                }));

              return {
                id: t.id,
                title: t.title,
                priority: t.priority as Priority,
                energy: (t.energy || t.energy_level || "medium") as Energy,
                tag: t.tag || undefined,
                xp: t.xp || 25,
                done: t.done || false,
                isBoss: t.is_boss || false,
                subtasks: subs,
                createdAt: t.created_at ? new Date(t.created_at).getTime() : Date.now(),
                completedAt: t.completed_at ? new Date(t.completed_at).getTime() : undefined,
                difficultyBefore: t.difficulty_before || undefined,
                difficultyAfter: t.difficulty_after || undefined,
                memoryNote: t.memory_note || undefined,
                due_date: t.due_date || null,
                estimated_minutes: t.estimated_minutes ?? null,
                calibrated_estimate: t.calibrated_estimate ?? null,
                actual_minutes_history: t.actual_minutes_history || [],
              };
            });

            // Merge: preserve locally created tasks that might not be synced yet
            const cloudIds = new Set(mappedTasks.map(t => t.id));
            const unsyncedLocal = tasksRef.current.filter(t => !cloudIds.has(t.id));
            const combined = [...unsyncedLocal, ...mappedTasks];
            
            setTasks(combined);
            persistLocally(combined);
          } else if (tasksRef.current.length > 0) {
            // Upload current local tasks to empty cloud account
            for (const t of tasksRef.current) {
              void saveTaskToDb(t);
            }
          }
        }
      } catch (err) {
        console.warn("Cloud tasks sync unavailable (running local-first mode):", err);
      } finally {
        if (active) setLoaded(true);
      }
    }

    loadData();

    return () => {
      active = false;
    };
  }, [persistLocally]);

  // Update energy in database and localStorage
  const setEnergy = useCallback((e: Energy) => {
    setEnergyState(e);
    if (typeof window !== "undefined") {
      localStorage.setItem(ENERGY_KEY, e);
    }
    void (async () => {
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        await supabase.from("profiles").update({ energy: e }).eq("id", user.id);
      } catch (err) {
        console.warn("Failed to save energy setting to cloud:", err);
      }
    })();
  }, []);

  // Helper to upsert tasks to Supabase if connected
  const saveTaskToDb = useCallback(async (task: Task) => {
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return; // Works locally if not logged in

      const payload = {
        id: task.id,
        user_id: user.id,
        title: task.title,
        priority: task.priority,
        energy: task.energy,
        energy_level: task.energy,
        tag: task.tag || null,
        xp: task.xp,
        done: task.done,
        is_boss: task.isBoss,
        memory_note: task.memoryNote || null,
        difficulty_before: task.difficultyBefore || null,
        difficulty_after: task.difficultyAfter || null,
        completed_at: task.completedAt ? new Date(task.completedAt).toISOString() : null,
        created_at: task.createdAt ? new Date(task.createdAt).toISOString() : new Date().toISOString(),
        due_date: task.due_date || null,
        estimated_minutes: task.estimated_minutes ?? null,
        calibrated_estimate: task.calibrated_estimate ?? null,
        actual_minutes_history: task.actual_minutes_history || [],
      };

      let { error } = await supabase.from("tasks").upsert(payload);
      if (error) {
        const errMsg = error.message.toLowerCase();
        const cleanPayload = { ...payload } as any;
        if (errMsg.includes("energy_level")) {
          delete cleanPayload.energy_level;
        } else if (errMsg.includes("energy")) {
          delete cleanPayload.energy;
        }
        await supabase.from("tasks").upsert(cleanPayload);
      }

      // Upsert subtasks
      if (task.subtasks && task.subtasks.length > 0) {
        const subPayloads = task.subtasks.map((sub) => ({
          id: sub.id,
          task_id: task.id,
          user_id: user.id,
          label: sub.text || "",
          text: sub.text || "",
          xp: sub.xp || 10,
          done: sub.done || false,
        }));
        
        let { error: subErr } = await supabase.from("subtasks").upsert(subPayloads);
        if (subErr) {
          const errMsg = subErr.message.toLowerCase();
          const cleanSubs = subPayloads.map(sub => {
            const cleanSub = { ...sub } as any;
            if (errMsg.includes("user_id")) delete cleanSub.user_id;
            if (errMsg.includes("label")) delete cleanSub.label;
            if (errMsg.includes("text")) delete cleanSub.text;
            return cleanSub;
          });
          await supabase.from("subtasks").upsert(cleanSubs);
        }
      }
    } catch (err) {
      console.warn("Background cloud task save skipped:", err);
    }
  }, []);

  const patchTask = useCallback(
    (id: string, patch: Partial<Task> | ((t: Task) => Partial<Task>)) => {
      setTasks((prev) => {
        const next = prev.map((t) =>
          t.id === id ? { ...t, ...(typeof patch === "function" ? patch(t) : patch) } : t
        );
        persistLocally(next);
        const updatedTask = next.find((t) => t.id === id);
        if (updatedTask) {
          void saveTaskToDb(updatedTask);
        }
        return next;
      });
    },
    [saveTaskToDb, persistLocally]
  );

  const addTask = useCallback(
    (input: {
      title: string;
      priority: Priority;
      energy: Energy;
      tag?: string;
      due_date?: string | null;
      estimated_minutes?: number | null;
    }) => {
      const task: Task = {
        id: uid(),
        title: input.title,
        priority: input.priority,
        energy: input.energy,
        tag: input.tag,
        xp: input.priority === "critical" ? 50 : input.priority === "high" ? 35 : 25,
        done: false,
        isBoss: false,
        subtasks: [],
        createdAt: Date.now(),
        due_date: input.due_date || null,
        estimated_minutes: input.estimated_minutes ?? null,
        actual_minutes_history: [],
      };
      setTasks((prev) => {
        const next = [task, ...prev];
        persistLocally(next);
        void saveTaskToDb(task);
        return next;
      });
      return task;
    },
    [saveTaskToDb, persistLocally]
  );

  const setDueDate = useCallback(
    (taskId: string, due_date: string | null) => patchTask(taskId, { due_date }),
    [patchTask]
  );

  const updateTimeCalibration = useCallback(
    (taskId: string, actualMinutes: number) => {
      setTasks((prev) => {
        const next = prev.map((t) => {
          if (t.id !== taskId) return t;
          const history = [...(t.actual_minutes_history || []), actualMinutes];
          const trimmed = history.slice(-10);
          const avg = Math.round(trimmed.reduce((sum, v) => sum + v, 0) / trimmed.length);
          const updated: Task = {
            ...t,
            actual_minutes_history: trimmed,
            calibrated_estimate: trimmed.length >= 2 ? avg : (t.estimated_minutes ?? actualMinutes),
          };
          void saveTaskToDb(updated);
          return updated;
        });
        persistLocally(next);
        return next;
      });
    },
    [saveTaskToDb, persistLocally]
  );

  const completeTask = useCallback(
    (id: string) => patchTask(id, { done: true, completedAt: Date.now() }),
    [patchTask]
  );

  const toggleSubtask = useCallback(
    (taskId: string, subId: string) => {
      patchTask(taskId, (t) => ({
        subtasks: t.subtasks.map((s) => (s.id === subId ? { ...s, done: !s.done } : s)),
      }));
    },
    [patchTask]
  );

  const applyBreakdown = useCallback(
    (taskId: string, subtasks: Subtask[]) => patchTask(taskId, { subtasks, isBoss: true }),
    [patchTask]
  );

  const setMemoryNote = useCallback(
    (taskId: string, memoryNote: string) => patchTask(taskId, { memoryNote }),
    [patchTask]
  );

  const rateDifficulty = useCallback(
    (taskId: string, difficultyBefore: number) => patchTask(taskId, { difficultyBefore }),
    [patchTask]
  );

  const rateDifficultyAfter = useCallback(
    (taskId: string, difficultyAfter: number) => patchTask(taskId, { difficultyAfter }),
    [patchTask]
  );

  const deleteTask = useCallback(
    async (id: string) => {
      setTasks((prev) => {
        const next = prev.filter((t) => t.id !== id);
        persistLocally(next);
        return next;
      });
      try {
        const supabase = createClient();
        const { error } = await supabase.from("tasks").delete().eq("id", id);
        if (error) throw error;
      } catch (err) {
        console.warn("Cloud task deletion skipped:", err);
      }
    },
    [persistLocally]
  );

  return {
    tasks,
    loaded,
    energy,
    setEnergy,
    addTask,
    deleteTask,
    completeTask,
    toggleSubtask,
    applyBreakdown,
    setMemoryNote,
    rateDifficulty,
    rateDifficultyAfter,
    setDueDate,
    updateTimeCalibration,
  };
}
