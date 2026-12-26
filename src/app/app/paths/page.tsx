"use client";

import { useState, useEffect } from "react";
import { usePaths } from "@/hooks/usePaths";
import { useXp } from "@/components/providers/XpProvider";
import { bus } from "@/lib/events";
import { fireConfetti } from "@/lib/confetti";
import Card from "@/components/ui/Card";
import {
  CATEGORY_ICONS,
  CATEGORY_COLORS,
  type MasteryPath,
} from "@/lib/paths/types";
import { IconSword, IconShield, IconLock, IconMap, IconBook, IconWand, IconFlag } from "@tabler/icons-react";

const CATEGORIES: MasteryPath["category"][] = [
  "coding",
  "fitness",
  "learning",
  "creative",
  "other",
];

const CATEGORY_LABELS = {
  coding: "Coding & Tech",
  fitness: "Fitness & Health",
  learning: "Academic & Studies",
  creative: "Creative & Design",
  other: "Daily & Productive",
};

export default function PathsPage() {
  const { paths, loaded, addPath, unlockNode, deletePath } = usePaths();
  const { awardXp } = useXp();

  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [goal, setGoal] = useState("");
  const [category, setCategory] = useState<MasteryPath["category"]>("coding");
  const [unlocking, setUnlocking] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [activeTab, setActiveTab] = useState<"active" | "completed">("active");
  const [name, setName] = useState("User");
  
  useEffect(() => {
    async function loadProfileName() {
      try {
        const { createClient } = await import("@/lib/supabase/client");
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("username, name")
            .eq("id", user.id)
            .single();
          if (profile) {
            setName(profile.username || profile.name || user.email?.split("@")[0] || "User");
          }
        }
      } catch {}
    }
    loadProfileName();
  }, []);

  const activePaths = (paths || []).filter((p) => (p.nodes || []).some((n) => n.status !== "done"));
  const completedPaths = (paths || []).filter((p) => (p.nodes || []).every((n) => n.status === "done"));
  const displayedPaths = activeTab === "active" ? activePaths : completedPaths;

  async function handleAddPath(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || creating) return;
    setCreating(true);
    bus.emit("pet:react", { message: "Designing your mastery path... 🗺️" });
    await addPath({ title: title.trim(), goal: goal.trim(), category });
    setTitle("");
    setGoal("");
    setCategory("coding");
    setCreating(false);
    setShowForm(false);
    bus.emit("pet:react", { message: "Your custom Mastery Path is ready! Let's begin. 🚀" });
  }

  function handleUnlock(pathId: string, nodeId: string) {
    setUnlocking(nodeId);
    setTimeout(() => {
      const xp = unlockNode(pathId, nodeId);
      if (xp > 0) {
        awardXp(xp, "paths");
        fireConfetti();
        
        // Check if the path is now fully completed
        const path = (paths || []).find((p) => p.id === pathId);
        if (path) {
          const nodesList = path.nodes || [];
          const doneCount = nodesList.filter((n) => n.status === "done" || n.id === nodeId).length;
          const isFullyDone = doneCount === nodesList.length;
          
          if (isFullyDone) {
            bus.emit("pet:react", { 
              message: `🏆 PATH COMPLETED! You have fully mastered "${path.title}"!` 
            });
            setTimeout(() => fireConfetti(), 400);
            setTimeout(() => fireConfetti(), 800);
          } else {
            bus.emit("pet:react", { message: "Milestone unlocked! XP earned! 🌳" });
          }
        }
      }
      setUnlocking(null);
    }, 300);
  }

  if (!loaded) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#5C728E]/30 border-t-[#5C728E]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ── Map / Compass Hero ── */}
      <div className="relative mx-auto max-w-[1400px]">
        <div className="relative overflow-hidden rounded-2xl border border-[#2F372B] bg-[#1F241C] px-7 py-7 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_12px_32px_rgba(0,0,0,0.4)]">
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-5">
              <div className="relative flex-shrink-0">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#5C728E]/25 bg-[#282F24]">
                  <IconMap className="h-8 w-8 text-[#5C728E]" />
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-[10px] font-mono font-semibold uppercase tracking-widest text-[#5C728E]">
                  Long-Term Journeys
                </div>
                <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#ECEFE8] tracking-tight">
                  Mastery Paths
                </h1>
                <p className="font-cursive text-lg text-[#B4BDB0]">
                  &ldquo;The journeys that shape you — built one calm milestone at a time.&rdquo;
                </p>
                {(paths || []).length > 0 && (
                  <div className="mt-3 flex gap-4 text-xs text-[#B4BDB0]">
                    <div>
                      <span className="text-sm font-mono font-semibold text-[#ECEFE8] tabular-nums">{(paths || []).length}</span> active paths
                    </div>
                    <div>
                      <span className="text-sm font-mono font-semibold text-[#5C728E] tabular-nums">
                        {(paths || []).reduce((acc, p) => acc + (p.nodes || []).filter((n) => n.status === "done").length, 0)}
                      </span> milestones completed
                    </div>
                  </div>
                )}
              </div>
            </div>

            <button
              onClick={() => setShowForm((v) => !v)}
              className="rounded-xl bg-[#5C728E] hover:bg-[#98A869] text-[#161A14] px-5 py-2.5 text-xs font-semibold transition shadow-sm"
            >
              {showForm ? "Cancel" : "+ Start Mastery Path"}
            </button>
          </div>
        </div>

        {/* ── New Path Form ── */}
        {showForm && (
          <div className="mt-5 overflow-hidden rounded-2xl border border-[#2F372B] bg-[#1F241C] shadow-xl border-l-4 border-l-[#5C728E]">
            <div className="border-b border-[#2F372B] bg-[#282F24] px-6 py-4">
              <h2 className="flex items-center gap-2 text-sm font-sans font-semibold text-[#ECEFE8] uppercase tracking-wider">
                <IconMap className="h-4 w-4 text-[#5C728E]" /> Start a New Mastery Path
              </h2>
            </div>
            <form onSubmit={handleAddPath} className="space-y-5 p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[10px] font-mono font-semibold uppercase tracking-wider text-[#B4BDB0]">
                    Path Title
                  </label>
                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Master the Rust Programming Language"
                    required
                    className="w-full rounded-xl border border-[#3E4839] bg-[#282F24] px-4 py-2.5 text-sm font-sans text-[#ECEFE8] placeholder-[#848F7F] outline-none focus:border-[#A794C8] transition"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[10px] font-mono font-semibold uppercase tracking-wider text-[#B4BDB0]">
                    End Goal
                  </label>
                  <input
                    value={goal}
                    onChange={(e) => setGoal(e.target.value)}
                    placeholder="e.g. Build a working CLI tool"
                    className="w-full rounded-xl border border-[#3E4839] bg-[#282F24] px-4 py-2.5 text-sm font-sans text-[#ECEFE8] placeholder-[#848F7F] outline-none focus:border-[#A794C8] transition"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-[10px] font-mono font-semibold uppercase tracking-wider text-[#B4BDB0]">
                  Discipline Category
                </label>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-sans font-semibold transition duration-200 ${
                        category === cat
                          ? "border-[#5C728E] bg-[#5C728E]/15 text-[#ECEFE8]"
                          : "border-[#2F372B] bg-[#282F24] text-[#B4BDB0] hover:text-[#ECEFE8]"
                      }`}
                    >
                      <span>{CATEGORY_ICONS[cat]}</span>
                      <span>{CATEGORY_LABELS[cat]}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-1">
                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-full bg-[#5C728E] text-[#161A14] px-6 py-2.5 text-xs font-sans font-semibold hover:bg-[#98A869] transition"
                >
                  {creating ? "Mapping path..." : "Start This Path"}
                </button>
                <button
                  type="button"
                  disabled={creating}
                  onClick={() => setShowForm(false)}
                  className="rounded-full bg-[#282F24] border border-[#3E4839] text-[#B4BDB0] px-6 py-2.5 text-xs font-sans font-semibold hover:text-[#ECEFE8] transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* ── Empty State ── */}
      {(paths || []).length === 0 && !showForm && (
        <div className="mx-auto max-w-[1400px]">
          <div className="flex flex-col items-center gap-6 rounded-2xl border border-[#5C728E]/30 border-dashed bg-[#1F241C] px-8 py-20 text-center shadow">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#5C728E]/30 bg-[#282F24]">
              <IconMap className="h-8 w-8 text-[#5C728E]" />
            </div>
            <div className="space-y-1">
              <h2 className="font-display text-lg font-semibold text-[#ECEFE8]">Begin a New Mastery Path</h2>
              <p className="font-sans text-xs text-[#B4BDB0] max-w-sm mx-auto">
                Every long-term goal starts with a clear sequence of small milestones.
              </p>
            </div>
            <button
              onClick={() => setShowForm(true)}
              className="rounded-full bg-[#5C728E] text-[#161A14] px-6 py-2.5 text-xs font-sans font-semibold hover:bg-[#98A869] transition"
            >
              Begin a Mastery Path
            </button>
          </div>
        </div>
      )}

      {/* ── Tabs Switcher ── */}
      {(paths || []).length > 0 && (
        <div className="mx-auto mb-6 flex max-w-[1400px] gap-2 border-b border-[#2F372B] pb-4">
          <button
            onClick={() => setActiveTab("active")}
            className={`rounded-full px-5 py-2 text-xs font-sans font-semibold transition duration-200 ${
              activeTab === "active"
                ? "bg-[#5C728E]/15 text-[#ECEFE8] border border-[#5C728E]/40"
                : "text-[#B4BDB0] hover:text-[#ECEFE8]"
            }`}
          >
            Active Paths ({activePaths.length})
          </button>
          <button
            onClick={() => setActiveTab("completed")}
            className={`rounded-full px-5 py-2 text-xs font-sans font-semibold transition duration-200 ${
              activeTab === "completed"
                ? "bg-[#5C728E]/15 text-[#ECEFE8] border border-[#5C728E]/40"
                : "text-[#B4BDB0] hover:text-[#ECEFE8]"
            }`}
          >
            Completed ({completedPaths.length})
          </button>
        </div>
      )}

      {/* ── Paths List ── */}
      {(paths || []).length > 0 && (
        <div className="relative mx-auto max-w-[1400px] space-y-8">
          {displayedPaths.length === 0 ? (
            <div className="rounded-2xl border border-[#2F372B] bg-[#1F241C] p-12 text-center text-[#B4BDB0] font-sans">
              {activeTab === "active"
                ? "All paths completed. Start a new mastery path when ready."
                : "No completed paths yet. Finishing milestones will build your progress."}
            </div>
          ) : (
            displayedPaths.map((path) => {
              const nodesList = path.nodes || [];
              const done = nodesList.filter((n) => n.status === "done").length;
              const total = nodesList.length;
              const pct = total > 0 ? (done / total) * 100 : 0;

              const currentRank = 
                pct === 100 ? "Master" : 
                pct >= 75 ? "Specialist" :
                pct >= 50 ? "Practitioner" :
                pct >= 25 ? "Apprentice" :
                "Novice";

              return (
                <div
                  key={path.id}
                  className="group overflow-hidden rounded-2xl border border-[#2F372B] bg-[#1F241C] p-6 shadow transition hover:border-[#3E4839]"
                >
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-4 pb-4">
                    <div className="flex items-center gap-4">
                      <div
                        className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl text-2xl bg-[#282F24] border border-[#3E4839]"
                      >
                        {CATEGORY_ICONS[path.category]}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-base font-display font-semibold text-[#ECEFE8]">{path.title}</h2>
                          <span
                            className="rounded-full border border-[#5C728E]/30 bg-[#5C728E]/12 px-2.5 py-0.5 text-[9px] font-mono font-semibold text-[#ECEFE8] uppercase tracking-wider"
                          >
                            {CATEGORY_LABELS[path.category]}
                          </span>
                          <span className="rounded-full border border-[#2F372B] bg-[#282F24] px-2.5 py-0.5 font-mono text-[10px] text-[#B4BDB0] tabular-nums">
                            {done}/{total} milestones
                          </span>
                        </div>
                        {path.goal && (
                          <p className="mt-1 text-xs font-sans text-[#B4BDB0]">Goal: {path.goal}</p>
                        )}
                      </div>
                    </div>
                    
                    {/* Rank Badge */}
                    <div className="flex items-center gap-3">
                      <span className="rounded border border-[#5C728E]/40 px-2.5 py-1 font-mono text-[10px] font-semibold text-[#ECEFE8] bg-[#5C728E]/12 uppercase tracking-wider">
                        {currentRank}
                      </span>
                      <button
                        onClick={() => deletePath(path.id)}
                        className="rounded-lg p-1.5 text-[#848F7F] opacity-0 hover:bg-[#282F24] hover:text-[#D4846A] group-hover:opacity-100 transition"
                        title="Delete path"
                      >
                        ✕
                      </button>
                    </div>
                  </div>

                  {/* Mountain visual & Progress bar */}
                  <div className="py-4 grid grid-cols-1 md:grid-cols-[1fr_200px] gap-6 items-center border-t border-[#2F372B]">
                    <div className="space-y-2">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#282F24] border border-[#2F372B]">
                        <div
                          className="h-full rounded-full transition-all duration-1000 bg-gradient-to-r from-[#5C728E] to-[#98A869]"
                          style={{
                            width: `${pct}%`,
                          }}
                        />
                      </div>
                      <div className="flex justify-between font-mono text-[10px] text-[#B4BDB0] tabular-nums">
                        <span>{Math.round(pct)}% of path completed</span>
                        <span>{total - done} steps remaining</span>
                      </div>
                    </div>

                    {/* SVG Mountain visualization */}
                    <div className="flex items-center justify-center bg-[#282F24] border border-[#2F372B] rounded-xl p-3 h-20 relative overflow-hidden">
                      <svg className="absolute inset-0 h-full w-full opacity-25" viewBox="0 0 100 40" preserveAspectRatio="none">
                        <polygon points="0,40 50,5 100,40" fill="url(#sandGrad)" />
                        <defs>
                          <linearGradient id="sandGrad" x1="0" y1="1" x2="0" y2="0">
                            <stop offset="0%" stopColor="#C8AE7D" stopOpacity="0" />
                            <stop offset="100%" stopColor="#C8AE7D" stopOpacity="0.4" />
                          </linearGradient>
                        </defs>
                      </svg>
                      {/* Summit Flag */}
                      <span className="absolute top-1 text-sm select-none" style={{ left: "calc(50% - 7px)" }}>🏁</span>
                      
                      {/* Climber emoji climbing mountain based on percentage */}
                      <span 
                        className="absolute text-sm select-none transition-all duration-1000"
                        style={{
                          left: `calc(${pct * 0.45}% + 2.5%)`,
                          bottom: `calc(${pct * 0.25}px + 12px)`,
                          transform: "translateX(-50%)",
                        }}
                      >
                        🧗
                      </span>
                      <span className="text-[10px] font-mono font-semibold text-[#5C728E] uppercase tracking-wider relative z-10">
                        THE CLIMB
                      </span>
                    </div>
                  </div>

                  {/* Skill Tree / Path of Mastery */}
                  <div className="border-t border-[#2F372B] pt-5">
                    <h3 className="text-xs font-mono font-semibold uppercase tracking-widest text-[#B4BDB0] mb-4">
                      Milestones
                    </h3>
                    <div className="mx-auto max-w-md">
                      {(path.nodes || []).map((node, idx) => {
                        const isDone = node.status === "done";
                        const isAvail = node.status === "available";
                        const isLocked = node.status === "locked";
                        
                        return (
                          <div key={node.id}>
                            <div className="flex items-center gap-4">
                              {/* Connector dot */}
                              <div className="relative flex-shrink-0 z-10">
                                {isDone && (
                                  <div
                                    className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold bg-[#98A869] text-[#161A14]"
                                  >
                                    ✓
                                  </div>
                                )}
                                {isAvail && (
                                  <button
                                    onClick={() => handleUnlock(path.id, node.id)}
                                    disabled={unlocking === node.id}
                                    className="relative flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#5C728E] bg-[#282F24]"
                                    title="Unlock milestone"
                                  >
                                    <span className="h-2 w-2 rounded-full bg-[#5C728E]" />
                                  </button>
                                )}
                                {isLocked && (
                                  <div className="flex h-8 w-8 items-center justify-center rounded-full border border-[#2F372B] bg-[#282F24] text-xs text-[#848F7F]">
                                    <IconLock className="h-3.5 w-3.5" />
                                  </div>
                                )}
                              </div>

                              {/* Info */}
                              <div className="flex-1">
                                <h4
                                  className={`font-sans font-semibold text-sm ${
                                    isLocked ? "text-[#848F7F]" : "text-[#ECEFE8]"
                                  }`}
                                >
                                  {node.label}
                                </h4>
                                <p className="text-xs font-sans text-[#B4BDB0] mt-0.5">{node.description}</p>
                              </div>

                              {/* XP value */}
                              <div className="text-right shrink-0">
                                <span
                                  className={`font-mono text-xs font-semibold tabular-nums ${
                                    isLocked ? "text-[#848F7F]" : "text-[#C8AE7D]"
                                  }`}
                                >
                                  +{node.xp} XP
                                </span>
                              </div>
                            </div>

                            {/* Connecting Line */}
                            {idx < (path.nodes || []).length - 1 && (
                              <div className="flex pl-[15px] my-1">
                                <div
                                  className="w-0.5 h-8 transition-colors duration-500"
                                  style={{
                                    backgroundColor: isDone ? "#98A869" : "#2F372B",
                                  }}
                                />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* AI Coach reflects */}
                  <div className="mt-6 border-t border-[#2F372B] pt-5">
                    <div className="bg-[#282F24] border-l-4 border-[#A794C8] rounded-r-xl p-4 flex gap-3.5">
                      <div className="shrink-0 flex h-7 w-7 items-center justify-center rounded-full bg-[#A794C8]/12 text-[#A794C8]">
                        <IconWand className="h-4 w-4" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-[10px] font-mono font-semibold uppercase tracking-widest text-[#A794C8]">
                          Coach Note
                        </p>
                        <p className="font-reading text-xs leading-relaxed text-[#ECEFE8]">
                          Progress on this path is steady. Current stage: {currentRank}.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
