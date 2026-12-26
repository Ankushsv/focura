"use client";

import { useState } from "react";
import { fireConfetti } from "@/lib/confetti";
import { bus } from "@/lib/events";
import {
  IconRocket,
  IconBrain,
  IconBrandSpotify,
  IconAppWindow,
  IconArrowRight,
  IconArrowLeft,
  IconCheck,
  IconSparkles,
  IconPlayerPlay,
  IconShieldCheck,
  IconFlame,
} from "@tabler/icons-react";

interface ProfessionalWalkthroughProps {
  initialName?: string;
  initialAvatar?: string;
  onComplete: () => void;
  onUpdateUser?: (name: string, avatar: string) => void;
}

const AVATAR_OPTIONS = [
  "🧗", "⚡", "🦊", "🎯", "🚀", "🧠", "👾", "☕", "🧙‍♂️", "🎨", "💎", "🐉"
];

export default function ProfessionalWalkthrough({
  initialName = "Adventurer",
  initialAvatar = "🧗",
  onComplete,
  onUpdateUser,
}: ProfessionalWalkthroughProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [userName, setUserName] = useState(initialName !== "Adventurer" ? initialName : "");
  const [avatar, setAvatar] = useState(initialAvatar);
  const [saving, setSaving] = useState(false);

  const handleFinish = async () => {
    if (saving) return;
    setSaving(true);

    const finalName = userName.trim() || initialName || "Explorer";

    // 1. Local-first immediate persistence
    try {
      localStorage.setItem("focura.walkthrough_completed_v1", "true");
      localStorage.setItem("focura.onboarded", "1");
      localStorage.setItem("focura.profile.name", finalName);
      localStorage.setItem("focura.profile.avatar", avatar);
    } catch {}

    if (onUpdateUser) {
      onUpdateUser(finalName, avatar);
    }

    // 2. Background sync to Supabase if authenticated
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();

      if (user) {
        await supabase
          .from("profiles")
          .update({
            name: finalName,
            username: finalName,
            avatar_emoji: avatar,
            onboarding_complete: true,
          })
          .eq("id", user.id);
      }
    } catch (err) {
      console.warn("Background profile sync skipped:", err);
    }

    // 3. Celebrate with sound & confetti
    try {
      fireConfetti();
      bus.emit("xp:awarded", {
        amount: 100,
        source: "onboarding",
        total: 100,
        level: 1,
      });
      bus.emit("pet:react", { message: "Welcome to Focura! Ready for deep work? 🚀" });
    } catch {}

    setSaving(false);
    onComplete();
  };

  const handleSkip = () => {
    try {
      localStorage.setItem("focura.walkthrough_completed_v1", "true");
      localStorage.setItem("focura.onboarded", "1");
    } catch {}
    onComplete();
  };

  const steps = [
    {
      id: "identity",
      badge: "Step 1 of 4 · Identity",
      title: "Welcome to Focura Desktop",
      subtitle: "Your local-first, distraction-free workspace built for ADHD and deep work.",
      icon: IconRocket,
      color: "bg-[#A794C8] text-[#161A14]",
      content: (
        <div className="space-y-5 py-2">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#848F7F] mb-2">
              What should we call you?
            </label>
            <input
              type="text"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="Enter your name or alias..."
              maxLength={24}
              className="w-full px-4 py-2.5 rounded-xl bg-[#282F24] border border-[#2F372B] text-[#ECEFE8] placeholder-[#848F7F] text-sm focus:outline-none focus:border-[#A794C8] focus:ring-1 focus:ring-[#A794C8] transition font-sans"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#848F7F] mb-2">
              Pick your profile avatar
            </label>
            <div className="grid grid-cols-6 gap-2">
              {AVATAR_OPTIONS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setAvatar(emoji)}
                  className={`h-11 rounded-xl text-xl flex items-center justify-center transition-all ${
                    avatar === emoji
                      ? "bg-[#2D3628] border-2 border-[#A794C8]"
                      : "bg-[#282F24] border border-[#2F372B] hover:border-[#3E4839]"
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#282F24] border border-[#3E4839] flex items-center gap-3">
            <span className="text-2xl">{avatar}</span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#ECEFE8]">
                {userName.trim() ? userName.trim() : "Member"} is ready
              </p>
              <p className="text-[11px] text-[#B4BDB0]">
                100% local-first data. All progress is cached instantly on your machine.
              </p>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: "cockpit",
      badge: "Step 2 of 4 · Focus Engine",
      title: "Single-Task Focus Workspace",
      subtitle: "Eliminate cognitive overload with intentional flow blocks.",
      icon: IconBrain,
      color: "bg-[#5C728E] text-[#ECEFE8]",
      content: (
        <div className="space-y-4 py-2">
          {/* Visual Interactive Preview */}
          <div className="p-4 rounded-2xl bg-[#161A14] border border-[#2F372B] relative overflow-hidden">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#98A869]" />
                <span className="text-xs font-semibold text-[#98A869] uppercase tracking-wider font-mono">
                  Deep Flow Mode
                </span>
              </div>
              <span className="text-[10px] font-mono tabular-nums px-2 py-0.5 rounded-full bg-[#282F24] border border-[#3E4839] text-[#B4BDB0]">
                25:00 Focus
              </span>
            </div>

            <div className="p-3 rounded-xl bg-[#282F24] border border-[#2F372B] mb-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#ECEFE8]">
                  Target: Complete System Refactor
                </span>
                <span className="text-[10px] text-[#C8AE7D] font-mono font-semibold">+50 XP</span>
              </div>
              <div className="w-full bg-[#161A14] h-1.5 rounded-full mt-2.5 overflow-hidden">
                <div className="bg-[#A794C8] h-full w-[65%] rounded-full" />
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-[#848F7F]">
              <span className="flex items-center gap-1">
                <IconShieldCheck size={13} className="text-[#98A869]" />
                Initiation Support Active
              </span>
              <span>Companion Mona standing by</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-[#282F24] border border-[#2F372B]">
              <p className="font-semibold text-[#ECEFE8] mb-1">Customizable Timers</p>
              <p className="text-[#B4BDB0] text-[11px] leading-relaxed">
                25m classic Pomodoro or 50m deep sprint with gentle rest reminders.
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#282F24] border border-[#2F372B]">
              <p className="font-semibold text-[#ECEFE8] mb-1">Single-Task Lock</p>
              <p className="text-[#B4BDB0] text-[11px] leading-relaxed">
                Lock in one task at a time to prevent multi-tab rabbit holes.
              </p>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: "spotify",
      badge: "Step 3 of 4 · Music & Tasks",
      title: "Spotify Focus Sync & Tasks",
      subtitle: "Music starts when you focus, and stops the millisecond you pause.",
      icon: IconBrandSpotify,
      color: "bg-[#98A869] text-[#161A14]",
      content: (
        <div className="space-y-4 py-2">
          {/* Spotify integration preview */}
          <div className="p-4 rounded-2xl bg-[#161A14] border border-[#98A869]/30">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <IconBrandSpotify size={18} className="text-[#98A869]" />
                <span className="text-xs font-semibold text-[#ECEFE8]">
                  Spotify Automated Focus Sync
                </span>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#98A869]/12 border border-[#98A869]/30 text-[#98A869]">
                Zero Friction
              </span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-start gap-2.5 p-2 rounded-lg bg-[#282F24] border border-[#2F372B]">
                <span className="text-[#98A869] font-semibold">1.</span>
                <span className="text-[#B4BDB0]">
                  Select <strong className="text-[#ECEFE8]">Start Focus</strong> in the workspace or via <strong className="text-[#ECEFE8]">&ldquo;Focus on this&rdquo;</strong> in tasks.
                </span>
              </div>
              <div className="flex items-start gap-2.5 p-2 rounded-lg bg-[#282F24] border border-[#2F372B]">
                <span className="text-[#98A869] font-semibold">2.</span>
                <span className="text-[#B4BDB0]">
                  Spotify automatically resumes your focus playlist without manual clicking.
                </span>
              </div>
              <div className="flex items-start gap-2.5 p-2 rounded-lg bg-[#282F24] border border-[#2F372B]">
                <span className="text-[#98A869] font-semibold">3.</span>
                <span className="text-[#B4BDB0]">
                  When you pause or your session completes, music stops instantly.
                </span>
              </div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#282F24] border border-[#2F372B] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-[#98A869]/15 flex items-center justify-center text-[#98A869]">
                <IconPlayerPlay size={14} />
              </div>
              <div>
                <p className="text-xs font-semibold text-[#ECEFE8]">1-Click Task to Timer Sync</p>
                <p className="text-[11px] text-[#848F7F]">
                  Click &ldquo;Focus on this&rdquo; from any task to immediately start its dedicated session.
                </p>
              </div>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: "desktop",
      badge: "Step 4 of 4 · Desktop Immersion",
      title: "Floating HUD & Distraction Guard",
      subtitle: "Keep your flow visible across code editors, documents, and browsers.",
      icon: IconAppWindow,
      color: "bg-[#C8AE7D] text-[#161A14]",
      content: (
        <div className="space-y-4 py-2">
          {/* Floating HUD Preview */}
          <div className="p-4 rounded-2xl bg-[#161A14] border border-[#2F372B] text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#282F24] border border-[#3E4839] mb-3">
              <span className="w-2 h-2 rounded-full bg-[#A794C8]" />
              <span className="text-xs font-mono tabular-nums font-semibold text-[#ECEFE8]">24:45</span>
              <span className="text-[10px] text-[#848F7F]">|</span>
              <span className="text-[11px] text-[#D6C7EB] font-medium">Deep Work</span>
            </div>

            <p className="text-xs text-[#B4BDB0] max-w-sm mx-auto leading-relaxed">
              Use <kbd className="px-1.5 py-0.5 rounded bg-[#282F24] font-mono text-[10px] border border-[#3E4839] text-[#ECEFE8]">Ctrl+Shift+Space</kbd> or click <strong className="text-[#ECEFE8]">Overlay HUD</strong> in the titlebar to snap a compact floating timer over any app.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-[#282F24] border border-[#2F372B] flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#C8AE7D]/15 flex items-center justify-center text-[#C8AE7D] shrink-0">
                <IconFlame size={18} />
              </div>
              <div>
                <p className="font-semibold text-[#ECEFE8]">Consistent Streaks</p>
                <p className="text-[11px] text-[#848F7F]">Track daily momentum and progress.</p>
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#282F24] border border-[#2F372B] flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#A794C8]/12 flex items-center justify-center text-[#A794C8] shrink-0">
                <IconSparkles size={18} />
              </div>
              <div>
                <p className="font-semibold text-[#ECEFE8]">Daily Timeline</p>
                <p className="text-[11px] text-[#848F7F]">Sleep and wake times saved permanently.</p>
              </div>
            </div>
          </div>
        </div>
      ),
    },
  ];

  const current = steps[currentStep];
  const Icon = current.icon;
  const isLast = currentStep === steps.length - 1;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#161A14]/90 backdrop-blur-md select-none p-4">
      {/* Main Card */}
      <div className="relative w-full max-w-lg rounded-2xl bg-[#1F241C] border border-[#3E4839] p-6 overflow-hidden flex flex-col justify-between max-h-[92vh]">
        {/* Top Header */}
        <div>
          <div className="flex items-center justify-between pb-3 border-b border-[#2F372B]">
            <div className="flex items-center gap-2">
              <div
                className={`w-7 h-7 rounded-lg ${current.color} flex items-center justify-center`}
              >
                <Icon size={16} />
              </div>
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#848F7F]">
                {current.badge}
              </span>
            </div>

            <button
              onClick={handleSkip}
              className="text-xs text-[#848F7F] hover:text-[#ECEFE8] transition px-2 py-1 rounded-lg hover:bg-[#282F24]"
            >
              Skip
            </button>
          </div>

          <div className="mt-4 mb-2">
            <h2 className="text-lg font-display font-semibold text-[#ECEFE8] tracking-tight">
              {current.title}
            </h2>
            <p className="text-xs text-[#B4BDB0] mt-1 leading-relaxed">
              {current.subtitle}
            </p>
          </div>
        </div>

        {/* Step Content */}
        <div className="my-2">{current.content}</div>

        {/* Footer Navigation */}
        <div className="pt-4 border-t border-[#2F372B] flex items-center justify-between mt-auto">
          {/* Step Dots */}
          <div className="flex items-center gap-1.5">
            {steps.map((s, idx) => (
              <button
                key={s.id}
                onClick={() => setCurrentStep(idx)}
                className={`h-1.5 rounded-full transition-all ${
                  idx === currentStep
                    ? "w-6 bg-[#A794C8]"
                    : idx < currentStep
                    ? "w-2 bg-[#8E7AA6]"
                    : "w-2 bg-[#2F372B] hover:bg-[#3E4839]"
                }`}
                title={`Go to step ${idx + 1}`}
              />
            ))}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            {currentStep > 0 && (
              <button
                type="button"
                onClick={() => setCurrentStep((s) => Math.max(0, s - 1))}
                className="px-3 py-1.5 rounded-xl bg-[#282F24] hover:bg-[#2D3628] border border-[#2F372B] text-[#B4BDB0] hover:text-[#ECEFE8] text-xs font-medium flex items-center gap-1.5 transition"
              >
                <IconArrowLeft size={13} />
                Back
              </button>
            )}

            {isLast ? (
              <button
                type="button"
                onClick={handleFinish}
                disabled={saving}
                className="px-4 py-2 rounded-xl bg-[#A794C8] hover:bg-[#B8A6D9] text-[#161A14] text-xs font-semibold flex items-center gap-2 active:scale-95 transition disabled:opacity-50"
              >
                <IconCheck size={14} />
                {saving ? "Launching..." : "Launch Workspace"}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setCurrentStep((s) => Math.min(steps.length - 1, s + 1))}
                className="px-4 py-2 rounded-xl bg-[#A794C8] hover:bg-[#B8A6D9] text-[#161A14] text-xs font-semibold flex items-center gap-1.5 active:scale-95 transition"
              >
                Next
                <IconArrowRight size={13} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
