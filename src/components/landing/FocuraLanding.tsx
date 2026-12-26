"use client";

import React, { useState } from "react";
import Link from "next/link";
import { MotionConfig, motion } from "framer-motion";
import Logo from "@/components/ui/Logo";
import { Badge, Button, Card } from "@/components/ui";
import {
  IconArrowRight,
  IconDownload,
  IconWorld,
  IconDeviceDesktop,
  IconCheck,
  IconLayoutSidebarLeftCollapse,
  IconPlayerPlay,
  IconRocket,
  IconCalendar,
  IconShieldCheck,
} from "@tabler/icons-react";

const DOWNLOAD_URL =
  process.env.NEXT_PUBLIC_DOWNLOAD_URL ||
  "https://github.com/Ankushsv/focura/releases/latest/download/focura.Setup.0.1.0.exe";

const PRESETS = [
  { id: "warmup", label: "Warm up", minutes: 3, note: "Low-pressure entry. Never escalates to Challenge Mode." },
  { id: "steady", label: "Steady", minutes: 25, note: "Paired with your real 14-day same-window Fair Fight Ghost." },
  { id: "deep", label: "Deep", minutes: 50, note: "Full Workspace Morph — chrome dims, focus takes over." },
] as const;

const EXHAUSTION_POINTS = [
  {
    index: "01",
    title: "Streak guilt makes you stop opening the app",
    body: "Most productivity apps treat one tired Tuesday like total failure. A broken streak triggers avoidance, not discipline.",
  },
  {
    index: "02",
    title: "Setup burns energy before minute one",
    body: "Choosing modes, tags, goals, and rules before you start turns a simple work block into executive-function friction.",
  },
  {
    index: "03",
    title: "Loud interfaces steal the focus you came for",
    body: "Pulsing rings, red countdowns, and crowded dashboards compete for attention right when your brain needs quiet.",
  },
];

const WORKFLOW_STEPS = [
  {
    icon: IconPlayerPlay,
    title: "One tap to start",
    desc: "Pick Warm up (3m), Steady (25m), or Deep (50m). Zero setup maze; press Space or Enter to begin.",
  },
  {
    icon: IconLayoutSidebarLeftCollapse,
    title: "Workspace Morph",
    desc: "As soon as a block starts, the sidebar folds into a quiet Zen rail and secondary chrome steps back.",
  },
  {
    icon: IconRocket,
    title: "You vs You — never strangers",
    desc: "Race a real past session from your own same-hour history (Fair Fight Ghost), with no idle penalty for reading or thinking.",
  },
  {
    icon: IconCalendar,
    title: "Honest, shame-free history",
    desc: "Completed and partial minutes stay separated on your heatmap, and overnight blocks credit the day you started.",
  },
];

const WEB_FEATURES = [
  "Opens instantly in any modern browser",
  "Zero installation or permissions required",
  "Offline-first sync outbox with cloud backup",
  "Same-Hour Shadow heatmap & Ghost Race replay",
];

const DESKTOP_FEATURES = [
  "Native frameless Windows app (.exe)",
  "Global shortcut (Ctrl+Shift+Space) & floating HUD",
  "Automatic idle awareness when you step away",
  "Gentle, opt-in distraction watchdog alerts",
];

export default function FocuraLanding() {
  const [selectedPreset, setSelectedPreset] = useState<(typeof PRESETS)[number]["id"]>("steady");
  const activePreset = PRESETS.find((p) => p.id === selectedPreset) || PRESETS[1];

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#161A14] text-[#ECEFE8] selection:bg-[#A794C8]/25 selection:text-[#ECEFE8]">
        {/* Subtle top radial ambience — static, zero blur loop */}
        <div
          className="pointer-events-none fixed inset-0 z-0"
          style={{
            backgroundImage:
              "radial-gradient(circle at 50% 0%, rgba(167, 148, 200, 0.08) 0%, rgba(22, 26, 20, 0) 48%)",
          }}
        />

        {/* ── Navigation ── */}
        <header className="sticky top-0 z-40 border-b border-[#2F372B] bg-[#161A14]/92 backdrop-blur-sm">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
            <Link href="/" className="shrink-0">
              <Logo size="sm" />
            </Link>

            <nav className="hidden md:flex items-center gap-7 text-[13px] font-sans text-[#B4BDB0]">
              <a href="#why" className="hover:text-[#ECEFE8] transition-colors">
                Why Focura
              </a>
              <a href="#how" className="hover:text-[#ECEFE8] transition-colors">
                How it works
              </a>
              <a href="#download" className="hover:text-[#ECEFE8] transition-colors">
                Web vs Desktop
              </a>
            </nav>

            <div className="flex items-center gap-2.5">
              <Link href="/app">
                <Button variant="ghost" size="sm">
                  Open Web App
                </Button>
              </Link>
              <a href={DOWNLOAD_URL} target="_blank" rel="noopener noreferrer">
                <Button variant="primary" size="sm">
                  <IconDownload size={14} />
                  <span>Download .exe</span>
                </Button>
              </a>
            </div>
          </div>
        </header>

        <main className="relative z-10">
          {/* ── Hero ── */}
          <section className="mx-auto max-w-6xl px-6 pt-16 pb-20 lg:pt-24 lg:pb-28">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: "easeOut" }}
                className="lg:col-span-7 space-y-6"
              >
                <Badge variant="lavender" className="font-mono text-[11px] font-medium tracking-[0.04em]">
                  CALM FOCUS WORKSPACE · WEB &amp; WINDOWS
                </Badge>

                <h1 className="font-display font-semibold text-[38px] sm:text-[50px] leading-[1.08] tracking-[-0.03em] text-[#ECEFE8]">
                  Built for the days when starting feels heavier than the work.
                </h1>

                <p className="font-reading text-[17px] leading-[1.65] text-[#B4BDB0] max-w-xl">
                  Focura is a quiet, ADHD-friendly deep-work workspace built around one rule:{" "}
                  <span className="text-[#ECEFE8]">you vs you.</span> No guilt streaks, no loud
                  leaderboards, no punishing dashboards — just calm momentum that meets your energy
                  where it actually is.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link href="/app">
                    <Button variant="primary" size="lg">
                      <span>Use Web Version</span>
                      <IconArrowRight size={16} />
                    </Button>
                  </Link>

                  <a href={DOWNLOAD_URL} target="_blank" rel="noopener noreferrer">
                    <Button variant="secondary" size="lg">
                      <IconDownload size={16} className="text-[#A794C8]" />
                      <span>Download Windows (.exe)</span>
                    </Button>
                  </a>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-1 text-[12px] font-mono text-[#848F7F]">
                  <span className="inline-flex items-center gap-1.5">
                    <IconCheck size={13} className="text-[#98A869]" />
                    Free to start in browser
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <IconCheck size={13} className="text-[#98A869]" />
                    Local-first + optional cloud sync
                  </span>
                </div>
              </motion.div>

              {/* Interactive Focus Cockpit Preview */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1, duration: 0.35, ease: "easeOut" }}
                className="lg:col-span-5"
              >
                <Card variant="hero" className="p-5 sm:p-6 space-y-5 shadow-[0_12px_36px_rgba(0,0,0,0.3)]">
                  <div className="flex items-center justify-between border-b border-[#2F372B] pb-3">
                    <span className="text-[11px] font-mono uppercase tracking-[0.08em] text-[#848F7F]">
                      Live Cockpit Preview
                    </span>
                    <Badge variant="sage" className="font-mono text-[10px] font-medium">
                      Ready
                    </Badge>
                  </div>

                  {/* Interactive Preset Picker */}
                  <div className="grid grid-cols-3 gap-2">
                    {PRESETS.map((preset) => {
                      const active = preset.id === selectedPreset;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setSelectedPreset(preset.id)}
                          className={`rounded-[10px] border p-3 text-left transition-colors ${
                            active
                              ? "bg-[#2D3628] border-[#A794C8] text-[#ECEFE8]"
                              : "bg-[#282F24]/60 border-[#2F372B] text-[#B4BDB0] hover:bg-[#282F24]"
                          }`}
                        >
                          <div className="font-display text-[13px] font-semibold">
                            {preset.label}
                          </div>
                          <div className="font-mono text-[18px] font-semibold text-[#D6C7EB] tabular-nums">
                            {preset.minutes}m
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Preview Detail */}
                  <div className="rounded-[10px] bg-[#161A14]/70 border border-[#2F372B] p-4 space-y-2.5">
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="text-[#848F7F]">Selected Mode</span>
                      <span className="text-[#D6C7EB] font-medium">
                        {activePreset.label} · {activePreset.minutes}:00
                      </span>
                    </div>
                    <p className="text-[13px] font-reading text-[#B4BDB0] leading-relaxed">
                      {activePreset.note}
                    </p>
                    <div className="pt-2 border-t border-[#2F372B] flex items-center justify-between text-[11px] font-mono text-[#848F7F]">
                      <span>Same-Hour Shadow</span>
                      <span className="text-[#98A869]">40m vs 52m typical Tue</span>
                    </div>
                  </div>

                  <Link href="/app/timer" className="block">
                    <Button variant="primary" className="w-full">
                      <IconPlayerPlay size={14} className="fill-current" />
                      <span>Try {activePreset.minutes}-Minute Block</span>
                    </Button>
                  </Link>
                </Card>
              </motion.div>
            </div>
          </section>

          {/* ── The Real Motive & Exhaustion ── */}
          <section id="why" className="border-t border-[#2F372B] bg-[#1F241C]/45 py-20">
            <div className="mx-auto max-w-6xl px-6 space-y-12">
              <div className="max-w-2xl space-y-3">
                <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#C8AE7D]">
                  Why we built Focura
                </span>
                <h2 className="font-display font-semibold text-[28px] sm:text-[34px] tracking-[-0.025em] text-[#ECEFE8]">
                  Productivity burnout isn&apos;t a laziness problem. It&apos;s a friction problem.
                </h2>
                <p className="font-reading text-[15px] text-[#B4BDB0] leading-relaxed">
                  After trying dozens of timers, habit trackers, and bloated planners, the pattern
                  is always the same: tools designed for guilt-driven sprints leave you exhausted by
                  week two.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {EXHAUSTION_POINTS.map((item, idx) => (
                  <motion.div
                    key={item.index}
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ delay: idx * 0.06, duration: 0.3, ease: "easeOut" }}
                  >
                    <Card className="p-6 h-full space-y-3">
                      <span className="font-mono text-[11px] text-[#A794C8] font-medium">
                        {item.index}
                      </span>
                      <h3 className="font-display font-semibold text-[16px] text-[#ECEFE8]">
                        {item.title}
                      </h3>
                      <p className="font-reading text-[14px] text-[#B4BDB0] leading-relaxed">
                        {item.body}
                      </p>
                    </Card>
                  </motion.div>
                ))}
              </div>
            </div>
          </section>

          {/* ── How It Works ── */}
          <section id="how" className="border-t border-[#2F372B] py-20">
            <div className="mx-auto max-w-6xl px-6 space-y-12">
              <div className="max-w-2xl space-y-3">
                <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#98A869]">
                  How it works
                </span>
                <h2 className="font-display font-semibold text-[28px] sm:text-[34px] tracking-[-0.025em] text-[#ECEFE8]">
                  Calm during the session. Honest right after.
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {WORKFLOW_STEPS.map((step, idx) => {
                  const Icon = step.icon;
                  return (
                    <motion.div
                      key={step.title}
                      initial={{ opacity: 0, y: 10 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ delay: idx * 0.05, duration: 0.3, ease: "easeOut" }}
                    >
                      <Card className="p-5 h-full space-y-3">
                        <div className="w-9 h-9 rounded-[8px] bg-[#282F24] border border-[#3E4839] flex items-center justify-center text-[#A794C8]">
                          <Icon size={18} />
                        </div>
                        <h3 className="font-display font-semibold text-[15px] text-[#ECEFE8]">
                          {step.title}
                        </h3>
                        <p className="font-reading text-[13px] text-[#B4BDB0] leading-relaxed">
                          {step.desc}
                        </p>
                      </Card>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* ── Web vs Windows Desktop (.exe) ── */}
          <section id="download" className="border-t border-[#2F372B] bg-[#1F241C]/45 py-20">
            <div className="mx-auto max-w-6xl px-6 space-y-10">
              <div className="max-w-2xl space-y-3">
                <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#5C728E]">
                  Choose how you run Focura
                </span>
                <h2 className="font-display font-semibold text-[28px] sm:text-[34px] tracking-[-0.025em] text-[#ECEFE8]">
                  Use it in your browser, or install the desktop app.
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Web Card */}
                <Card className="p-7 flex flex-col justify-between space-y-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-[8px] bg-[#282F24] border border-[#3E4839] flex items-center justify-center text-[#98A869]">
                          <IconWorld size={18} />
                        </div>
                        <div>
                          <h3 className="font-display font-semibold text-[17px] text-[#ECEFE8]">
                            Web Version
                          </h3>
                          <p className="text-[12px] font-mono text-[#848F7F]">Any browser</p>
                        </div>
                      </div>
                      <Badge variant="sage">Instant</Badge>
                    </div>

                    <ul className="space-y-2.5 text-[14px] font-sans text-[#B4BDB0]">
                      {WEB_FEATURES.map((f) => (
                        <li key={f} className="flex items-start gap-2.5">
                          <IconCheck size={15} className="text-[#98A869] shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link href="/app" className="block">
                    <Button variant="secondary" size="lg" className="w-full">
                      <span>Launch Web App</span>
                      <IconArrowRight size={15} />
                    </Button>
                  </Link>
                </Card>

                {/* Desktop .exe Card */}
                <Card variant="hero" className="p-7 flex flex-col justify-between space-y-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-[8px] bg-[rgba(167,148,200,0.12)] border border-[#A794C8]/35 flex items-center justify-center text-[#A794C8]">
                          <IconDeviceDesktop size={18} />
                        </div>
                        <div>
                          <h3 className="font-display font-semibold text-[17px] text-[#ECEFE8]">
                            Windows Desktop (.exe)
                          </h3>
                          <p className="text-[12px] font-mono text-[#848F7F]">v0.1.0 · x64 Installer</p>
                        </div>
                      </div>
                      <Badge variant="lavender">Recommended</Badge>
                    </div>

                    <ul className="space-y-2.5 text-[14px] font-sans text-[#B4BDB0]">
                      {DESKTOP_FEATURES.map((f) => (
                        <li key={f} className="flex items-start gap-2.5">
                          <IconCheck size={15} className="text-[#A794C8] shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2">
                    <a href={DOWNLOAD_URL} download="focura.Setup.0.1.0.exe" className="block">
                      <Button variant="primary" size="lg" className="w-full">
                        <IconDownload size={16} />
                        <span>Download focura Setup (.exe)</span>
                      </Button>
                    </a>
                    <p className="text-[11px] font-mono text-[#848F7F] text-center flex items-center justify-center gap-1.5">
                      <IconShieldCheck size={12} />
                      Direct GitHub download · Windows 10/11 (unsigned indie build)
                    </p>
                    <p className="text-[11px] text-[#848F7F] text-center leading-relaxed">
                      If Windows SmartScreen warns &ldquo;unrecognized app,&rdquo; choose{" "}
                      <span className="text-[#B4BDB0]">More info → Run anyway</span>, or use the
                      browser version above.
                    </p>
                  </div>
                </Card>
              </div>
            </div>
          </section>

          {/* ── Closing CTA ── */}
          <section className="border-t border-[#2F372B] py-20">
            <div className="mx-auto max-w-2xl px-6 text-center space-y-5">
              <h2 className="font-display font-semibold text-[28px] sm:text-[32px] tracking-[-0.025em] text-[#ECEFE8]">
                Start small. Keep your momentum.
              </h2>
              <p className="font-reading text-[15px] text-[#B4BDB0]">
                Three calm minutes today beats a perfect routine you never open tomorrow.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Link href="/app">
                  <Button variant="primary" size="lg">
                    Open Web App
                  </Button>
                </Link>
                <Link href="/login">
                  <Button variant="ghost" size="lg">
                    Sign In to Sync
                  </Button>
                </Link>
              </div>
            </div>
          </section>
        </main>

        {/* ── Footer ── */}
        <footer className="border-t border-[#2F372B] py-8">
          <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-4 px-6 text-[12px] text-[#848F7F]">
            <Logo size="xs" />
            <p className="font-sans">Calm deep work without burnout — You vs You.</p>
            <div className="flex items-center gap-5 font-mono">
              <Link href="/app" className="hover:text-[#ECEFE8] transition-colors">
                Web App
              </Link>
              <a
                href={DOWNLOAD_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#ECEFE8] transition-colors"
              >
                Windows .exe
              </a>
              <Link href="/login" className="hover:text-[#ECEFE8] transition-colors">
                Login
              </Link>
            </div>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
