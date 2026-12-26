import { createClient } from "@/lib/supabase/client";
import { bus } from "@/lib/events";

export interface StrayThought {
  id: string;
  text: string;
  tag: "idea" | "thought" | "block" | "tip";
  createdAt: number;
  taskId?: string | null;
}

const STORAGE_KEY = "focura.memory_notes.local";

function uid() {
  if (typeof window !== "undefined" && window.crypto && window.crypto.randomUUID) {
    return window.crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2, 11);
}

export function getLocalStrayThoughts(): StrayThought[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as StrayThought[];
  } catch {
    return [];
  }
}

export async function saveStrayThought(
  text: string,
  tag: "idea" | "thought" | "block" | "tip" = "thought",
  taskId?: string | null
): Promise<StrayThought> {
  const trimmed = text.trim();
  const note: StrayThought = {
    id: uid(),
    text: trimmed,
    tag,
    createdAt: Date.now(),
    taskId: taskId || null,
  };

  // 1. Optimistic Local Storage update
  if (typeof window !== "undefined") {
    try {
      const existing = getLocalStrayThoughts();
      localStorage.setItem(STORAGE_KEY, JSON.stringify([note, ...existing]));
    } catch (e) {
      console.warn("Failed to save stray thought locally:", e);
    }
  }

  // 2. Broadcast event
  bus.emit("memory:note-added", { id: note.id, text: note.text, tag: note.tag });

  // 3. Sync to Supabase in background
  void (async () => {
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      await supabase.from("memory_notes").insert({
        id: note.id,
        user_id: user.id,
        text: note.text,
        tag: note.tag,
        created_at: new Date(note.createdAt).toISOString(),
      });
    } catch (err) {
      console.warn("Failed to sync stray thought to Supabase:", err);
    }
  })();

  return note;
}
