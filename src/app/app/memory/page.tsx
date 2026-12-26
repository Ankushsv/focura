"use client";

import { useEffect, useState, useMemo } from "react";
import type { Task } from "@/lib/tasks/types";
import { createClient } from "@/lib/supabase/client";
import { useTasks } from "@/hooks/useTasks";
import { 
  IconSparkles, 
  IconShieldOff, 
  IconBook, 
  IconWand, 
  IconSearch, 
  IconTrash, 
  IconChevronDown, 
  IconBookmark, 
  IconLock
} from "@tabler/icons-react";

type MemoryTag = "idea" | "block" | "thought" | "tip";

interface MemoryNote {
  id: string;
  text: string;
  tag: MemoryTag;
  createdAt: number;
}

const TAG_META: Record<MemoryTag, { label: string; icon: React.ReactNode; color: string; bg: string; border: string; leftBorder: string }> = {
  idea: {
    label: "Idea",
    icon: <IconSparkles size={14} />,
    color: "text-[#5C728E]",
    bg: "bg-[#5C728E]/12",
    border: "border-[#5C728E]/30",
    leftBorder: "#5C728E",
  },
  block: {
    label: "Blocker",
    icon: <IconShieldOff size={14} />,
    color: "text-[#D4846A]",
    bg: "bg-[#D4846A]/12",
    border: "border-[#D4846A]/30",
    leftBorder: "#D4846A",
  },
  thought: {
    label: "Reflection",
    icon: <IconBook size={14} />,
    color: "text-[#A794C8]",
    bg: "bg-[#A794C8]/12",
    border: "border-[#A794C8]/30",
    leftBorder: "#A794C8",
  },
  tip: {
    label: "Focus Tip",
    icon: <IconWand size={14} />,
    color: "text-[#C8AE7D]",
    bg: "bg-[#C8AE7D]/12",
    border: "border-[#C8AE7D]/30",
    leftBorder: "#C8AE7D",
  },
};

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function relativeDate(ts: number): string {
  const diff = Date.now() - ts;
  const m = Math.floor(diff / 60_000);
  const h = Math.floor(diff / 3_600_000);
  const d = Math.floor(diff / 86_400_000);
  if (m < 2) return "Just now";
  if (m < 60) return `${m}m ago`;
  if (h < 24) return `${h}h ago`;
  if (d === 1) return "Yesterday";
  return `${d}d ago`;
}

const TAGS: MemoryTag[] = ["idea", "block", "thought", "tip"];

export default function MemoryPage() {
  const [notes, setNotes] = useState<MemoryNote[]>([]);
  const { tasks, loaded: tasksLoaded } = useTasks();
  const [noteText, setNoteText] = useState("");
  const [selectedTag, setSelectedTag] = useState<MemoryTag>("thought");
  const [filterTag, setFilterTag] = useState<MemoryTag | "all">("all");
  const [search, setSearch] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [formOpen, setFormOpen] = useState(true);

  useEffect(() => {
    async function loadNotes() {
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data, error } = await supabase
          .from("memory_notes")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });

        if (error) throw error;

        if (data) {
          const mapped = data.map((d: any) => ({
            id: d.id,
            text: d.text,
            tag: d.tag as MemoryTag,
            createdAt: d.created_at ? new Date(d.created_at).getTime() : Date.now(),
          }));
          setNotes(mapped);
        }
      } catch (err) {
        console.warn("Failed to load memory notes from Supabase:", err);
      } finally {
        setLoaded(true);
      }
    }
    loadNotes();
  }, []);

  async function handleAddNote() {
    const trimmed = noteText.trim();
    if (!trimmed) return;
    const noteId = uid();
    const newNote: MemoryNote = {
      id: noteId,
      text: trimmed,
      tag: selectedTag,
      createdAt: Date.now(),
    };
    
    // Optimistic update
    setNotes((prev) => [newNote, ...prev]);
    setNoteText("");

    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase.from("memory_notes").insert({
        id: noteId,
        user_id: user.id,
        text: trimmed,
        tag: selectedTag,
        created_at: new Date().toISOString(),
      });
      if (error) throw error;
    } catch (err) {
      console.warn("Failed to add memory note:", err);
      // Revert on failure
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
    }
  }

  async function handleDeleteNote(id: string) {
    const originalNotes = [...notes];
    setNotes((prev) => prev.filter((n) => n.id !== id));

    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from("memory_notes")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id);
      if (error) throw error;
    } catch (err) {
      console.warn("Failed to delete memory note:", err);
      setNotes(originalNotes);
    }
  }

  const taskMemoryNotes = useMemo(
    () => tasks.filter((t) => t.memoryNote && t.memoryNote.trim()),
    [tasks]
  );

  const filteredNotes = useMemo(() => {
    let filtered = notes;
    if (filterTag !== "all") filtered = filtered.filter((n) => n.tag === filterTag);
    if (search.trim()) {
      const q = search.toLowerCase();
      filtered = filtered.filter((n) => n.text.toLowerCase().includes(q));
    }
    return filtered;
  }, [notes, filterTag, search]);

  const filteredTaskNotes = useMemo(() => {
    if (!search.trim()) return taskMemoryNotes;
    const q = search.toLowerCase();
    return taskMemoryNotes.filter(
      (t) =>
        t.memoryNote!.toLowerCase().includes(q) || t.title.toLowerCase().includes(q)
    );
  }, [taskMemoryNotes, search]);

  if (!loaded || !tasksLoaded)
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#A794C8]/30 border-t-[#A794C8]" />
      </div>
    );

  return (
    <div className="text-[#ECEFE8] space-y-6">
      <div className="relative mx-auto max-w-[1400px] w-full space-y-6">
        {/* Hero */}
        <div className="relative overflow-hidden rounded-2xl border border-[#2F372B] bg-[#1F241C] px-7 py-7 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_12px_32px_rgba(0,0,0,0.4)]">
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-5">
              <div className="relative flex-shrink-0">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#A794C8]/25 bg-[#282F24]">
                  <IconBook size={32} className="text-[#A794C8]" />
                </div>
              </div>
              <div>
                <div className="mb-1 flex items-center gap-2 text-[10px] font-mono font-semibold uppercase tracking-[0.18em] text-[#A794C8]">
                  Brain Dump
                </div>
                <h1 className="font-serif font-medium text-3xl tracking-tight text-[#ECEFE8] sm:text-4xl">
                  Focus Notes
                </h1>
                <p className="mt-1 font-cursive text-lg text-[#B4BDB0]">
                  No judgment — unload stray thoughts, clear blockers, and log reflections.
                </p>
              </div>
            </div>

            {/* Stats */}
            <div className="flex gap-6 font-mono">
              <div className="text-center">
                <div className="text-2xl font-semibold text-[#ECEFE8] tabular-nums">{notes.length}</div>
                <div className="text-[10px] text-[#848F7F] uppercase tracking-wider">General</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-semibold text-[#A794C8] tabular-nums">{taskMemoryNotes.length}</div>
                <div className="text-[10px] text-[#848F7F] uppercase tracking-wider">From Sessions</div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Add Note Form ── */}
        <div className="overflow-hidden rounded-2xl border border-[#2F372B] bg-[#1F241C] shadow-md">
          {/* Collapsible header */}
          <button
            onClick={() => setFormOpen((v) => !v)}
            className="flex w-full items-center justify-between px-6 py-4 transition-colors hover:bg-[#282F24]/60 font-sans"
          >
            <span className="flex items-center gap-2 text-sm font-semibold text-[#ECEFE8]">
              <IconBook size={18} className="text-[#C8AE7D]" />
              Record a Note
            </span>
            <IconChevronDown size={16} className={`text-[#848F7F] transition-transform duration-200 ${formOpen ? "rotate-180" : ""}`} />
          </button>

          {formOpen && (
            <div className="border-t border-[#2F372B] px-6 pb-6 pt-4 space-y-4">
              <textarea
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="What is on your mind? An idea, a blocker, or a reflection from your session..."
                rows={3}
                className="w-full resize-none rounded-xl border border-[#3E4839] bg-[#282F24] px-4 py-3 text-sm text-[#ECEFE8] placeholder-[#848F7F] outline-none transition-all focus:border-[#A794C8] font-reading"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && e.ctrlKey) handleAddNote();
                }}
              />

              <div className="flex flex-wrap items-center justify-between gap-3 font-sans">
                {/* Tag selector */}
                <div className="flex flex-wrap gap-2">
                  {TAGS.map((tag) => {
                    const m = TAG_META[tag];
                    return (
                      <button
                        key={tag}
                        onClick={() => setSelectedTag(tag)}
                        className={`flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all ${
                          selectedTag === tag
                            ? `${m.bg} ${m.border} ${m.color} shadow-sm`
                            : "border-[#2F372B] bg-[#282F24] text-[#B4BDB0] hover:border-[#3E4839] hover:text-[#ECEFE8]"
                        }`}
                      >
                        {m.icon}
                        <span>{m.label}</span>
                      </button>
                    );
                  })}
                </div>

                <button
                  onClick={handleAddNote}
                  disabled={!noteText.trim()}
                  className="rounded-xl bg-[#A794C8] hover:bg-[#B8A6D9] px-5 py-2.5 text-xs font-semibold text-[#161A14] shadow-md active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Save Note
                </button>
              </div>
              <p className="text-[10px] text-[#848F7F] font-mono">Press Ctrl+Enter to save quickly</p>
            </div>
          )}
        </div>

        {/* ── Search + Filter ── */}
        <div className="flex flex-col gap-3 sm:flex-row font-sans">
          <div className="relative flex-1">
            <IconSearch size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#848F7F]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search all focus notes…"
              className="w-full rounded-xl border border-[#2F372B] bg-[#1F241C] py-3 pl-10 pr-4 text-sm text-[#ECEFE8] placeholder-[#848F7F] outline-none transition-all focus:border-[#A794C8]"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setFilterTag("all")}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition-all ${
                filterTag === "all"
                  ? "bg-[#2D3628] border border-[#A794C8]/40 text-[#ECEFE8]"
                  : "border border-[#2F372B] bg-[#1F241C] text-[#B4BDB0] hover:text-[#ECEFE8]"
              }`}
            >
              All
            </button>
            {TAGS.map((tag) => {
              const m = TAG_META[tag];
              return (
                <button
                  key={tag}
                  onClick={() => setFilterTag(tag === filterTag ? "all" : tag)}
                  className={`flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-all ${
                    filterTag === tag
                      ? `${m.bg} ${m.border} ${m.color}`
                      : "border-[#2F372B] bg-[#1F241C] text-[#B4BDB0] hover:text-[#ECEFE8]"
                  }`}
                >
                  {m.icon} <span>{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── From Tasks Section (Task Session Notes) ── */}
        {filteredTaskNotes.length > 0 && (
          <div className="space-y-4">
            <h2 className="flex items-center gap-2 font-mono font-semibold text-xs text-[#B4BDB0] uppercase tracking-[0.15em]">
              Task Session Notes
              <span className="rounded-full border border-[#2F372B] bg-[#282F24] px-2 py-0.5 text-xs text-[#ECEFE8] font-mono tabular-nums">
                {filteredTaskNotes.length}
              </span>
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredTaskNotes.map((task) => (
                <div
                  key={task.id}
                  className="note-in group relative overflow-hidden rounded-2xl border border-[#2F372B] bg-[#1F241C] p-5 transition-all hover:border-[#A794C8]/30"
                >
                  {/* Left accent border */}
                  <div className="absolute left-0 top-0 h-full w-1 bg-gradient-to-b from-[#A794C8] to-[#5C728E]" />
                  <div className="pl-1.5">
                    <div className="mb-2.5 flex items-start justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-[#D6C7EB] font-sans">{task.title}</span>
                      <span className="shrink-0 rounded-full border border-[#A794C8]/25 bg-[#A794C8]/10 px-2 py-0.5 text-[10px] font-semibold text-[#A794C8] font-mono">
                        Task Note
                      </span>
                    </div>
                    <p className="text-sm text-[#ECEFE8] leading-relaxed font-reading">{task.memoryNote}</p>
                    <p className="mt-3 text-[10px] text-[#848F7F] font-mono">
                      {task.completedAt ? relativeDate(task.completedAt) : relativeDate(task.createdAt)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Standalone Notes (General Notes) ── */}
        <div className="space-y-4">
          <h2 className="flex items-center gap-2 font-mono font-semibold text-xs text-[#B4BDB0] uppercase tracking-[0.15em]">
            General Notes
            <span className="rounded-full border border-[#2F372B] bg-[#282F24] px-2 py-0.5 text-xs text-[#ECEFE8] font-mono tabular-nums">
              {filteredNotes.length}
            </span>
          </h2>

          {filteredNotes.length === 0 ? (
            <div className="flex flex-col items-center gap-5 rounded-2xl border border-[#2F372B] bg-[#1F241C] py-20 text-center">
              <IconBookmark size={56} className="text-[#848F7F]" />
              <div className="font-sans">
                <p className="font-semibold text-[#ECEFE8]">
                  {notes.length === 0
                    ? "Focus Notes is empty. Record your first thought above."
                    : "No notes match your filter."}
                </p>
                <p className="mt-1 text-xs text-[#B4BDB0]">
                  {notes.length === 0
                    ? "Use the form above to record your thoughts and clear the path to focus."
                    : "Try selecting a different filter or clearing your search."}
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredNotes.map((note) => {
                const m = TAG_META[note.tag];
                return (
                  <div
                    key={note.id}
                    className="note-in group relative overflow-hidden rounded-2xl border border-[#2F372B] bg-[#1F241C] p-5 transition-all hover:border-[#3E4839]"
                  >
                    {/* Left colored accent border */}
                    <div
                      className="absolute left-0 top-0 h-full w-1"
                      style={{ backgroundColor: m.leftBorder }}
                    />
                    <div
                      className="pointer-events-none absolute inset-0 opacity-20"
                      style={{
                        background: `linear-gradient(135deg, ${m.leftBorder}15 0%, transparent 50%)`,
                      }}
                    />

                    <div className="relative pl-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold font-mono ${m.bg} ${m.border} ${m.color}`}
                        >
                          {m.icon} <span>{m.label}</span>
                        </span>
                        <button
                          onClick={() => handleDeleteNote(note.id)}
                          className="shrink-0 rounded-lg p-1 text-[#848F7F] opacity-0 transition-all hover:bg-[#282F24] hover:text-[#D4846A] group-hover:opacity-100"
                          title="Delete Note"
                        >
                          <IconTrash size={14} />
                        </button>
                      </div>
                      <p className="mt-3 text-[16px] leading-[26px] tracking-[0.01em] max-w-[65ch] text-[#ECEFE8] font-reading">{note.text}</p>
                      <p className="mt-3.5 text-[10px] text-[#848F7F] font-mono">{relativeDate(note.createdAt)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes noteIn {
          from {
            opacity: 0;
            transform: translateY(8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .note-in {
          animation: noteIn 0.3s ease-out forwards;
        }
      `}</style>
    </div>
  );
}
