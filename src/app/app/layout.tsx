"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { XpProvider, useXp } from "@/components/providers/XpProvider";
import { PetProvider } from "@/components/providers/PetProvider";
import Mascot from "@/components/pet/Mascot";
import ProfessionalWalkthrough from "@/components/onboarding/ProfessionalWalkthrough";
import { TimerProvider, useTimer } from "@/components/providers/TimerProvider";
import { SpoonModeProvider, useSpoonMode } from "@/components/providers/SpoonModeProvider";
import FloatingTimerOverlay from "@/components/timer/FloatingTimerOverlay";
import FloatingAICoach from "@/components/coach/FloatingAICoach";
import CelestialBackground from "@/components/ui/CelestialBackground";
import Logo from "@/components/ui/Logo";
import SplashScreen from "@/components/ui/SplashScreen";
import RewardOverlay from "@/components/rewards/RewardOverlay";
import DistractionInterventionModal from "@/components/discipline/DistractionInterventionModal";
import AbsenceReturnModal from "@/components/discipline/AbsenceReturnModal";
import { bus } from "@/lib/events";
import { levelFromXp } from "@/lib/xp/levels";
import {
  IconUser,
  IconSettings,
  IconCalendar,
  IconChartBar,
  IconGift,
  IconLayoutDashboard,
  IconChecklist,
  IconPlayerPlay,
  IconPlayerPause,
  IconCalendarTime,
  IconMountain,
  IconShieldCheck,
  IconCompass,
  IconBrain,
  IconHeadphones,
  IconSparkles,
  IconAppWindow,
  IconLogout,
  IconLayoutSidebarLeftCollapse,
  IconLayoutSidebarLeftExpand,
} from "@tabler/icons-react";

function UserTitleBadge() {
  const { totalXp } = useXp();
  const currentLevel = levelFromXp(totalXp);
  const userTitle =
    currentLevel <= 2 ? "Novice" :
      currentLevel <= 5 ? "Apprentice" :
        currentLevel <= 9 ? "Practitioner" :
          currentLevel <= 14 ? "Specialist" :
            currentLevel <= 20 ? "Expert" :
              "Master";

  return (
    <span className="font-sans font-semibold text-xs uppercase tracking-wider text-[#C8AE7D]">
      Level {currentLevel} • {userTitle}
    </span>
  );
}

const fmt = (s: number) => {
  const m = Math.floor(s / 60);
  const sec = Math.max(0, s) % 60;
  return `${m}:${String(sec).padStart(2, "0")}`;
};

function DesktopTitleBar({
  user,
  name,
  avatar,
  handleLogout,
  morphEnabled,
  onToggleMorph,
  labsEnabled,
}: {
  user: any;
  name: string;
  avatar: string;
  handleLogout: () => void;
  morphEnabled: boolean;
  onToggleMorph: () => void;
  labsEnabled: boolean;
}) {
  const pathname = usePathname();
  const { running, remaining, isBreakMode, setRunning } = useTimer();
  const { isGentleMode, toggleSpoonMode } = useSpoonMode();
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [isElectron, setIsElectron] = useState(false);
  useEffect(() => {
    const api = (window as unknown as { electronAPI?: { isElectron?: boolean } }).electronAPI;
    setIsElectron(Boolean(api?.isElectron));
  }, []);
  const isMorphing = morphEnabled && running && !isBreakMode && pathname.startsWith("/app/timer");

  // Format active section name
  const pageTitle = useMemo(() => {
    if (pathname === "/app" || pathname === "/app/") return "Dashboard";
    if (pathname.startsWith("/app/tasks")) return "Task Board";
    if (pathname.startsWith("/app/timer")) return "Focus Timer";
    if (pathname.startsWith("/app/timeline")) return "Timeline & Planner";
    if (pathname.startsWith("/app/contracts")) return "Consistency & Streaks";
    if (pathname.startsWith("/app/paths")) return "Mastery Paths";
    if (pathname.startsWith("/app/memory")) return "Focus Memory";
    if (pathname.startsWith("/app/music")) return "Soundscapes";
    if (pathname.startsWith("/app/coach")) return "AI Coach";
    if (pathname.startsWith("/app/stats")) return "Chronicle & Stats";
    if (pathname.startsWith("/app/rewards")) return "Rewards Store";
    if (pathname.startsWith("/app/settings")) return "Settings";
    return "Workspace";
  }, [pathname]);

  const toggleOverlay = () => {
    const electron = (window as unknown as { electronAPI?: { toggleOverlay: () => void } }).electronAPI;
    if (electron?.toggleOverlay) {
      electron.toggleOverlay();
    } else {
      window.open(
        "/timer-popup",
        "focura-timer-popup",
        "width=260,height=84,resizable=no,scrollbars=no"
      );
    }
  };

  return (
    <header className="h-[44px] bg-[#1F241C] border-b border-[#2F372B] flex items-center justify-between px-4 select-none app-drag-region sticky top-0 z-50">
      {/* Left: App Brand & Breadcrumb */}
      <div className="flex items-center gap-2.5 app-no-drag">
        <Link href="/app" className="flex items-center group">
          <Logo size="xs" />
        </Link>
        <span className="text-[#3E4839] text-xs">/</span>
        <span className="text-[13px] font-medium text-[#B4BDB0] font-sans">
          {pageTitle}
        </span>
      </div>

      {/* Center: Live Focus Status Pill */}
      <div className="app-no-drag flex items-center">
        {running ? (
          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-[rgba(167,148,200,0.12)] border border-[#A794C8]/30 text-xs">
            <span className="inline-flex rounded-full h-2 w-2 bg-[#98A869]" />
            <span className="font-mono font-medium text-[#D6C7EB] text-[12px] tabular-nums">
              {isBreakMode ? "Rest" : "Focus"} · {fmt(remaining)}
            </span>
            <button
              onClick={() => setRunning(false)}
              title="Pause Focus Session"
              className="text-[#B4BDB0] hover:text-[#ECEFE8] transition-colors p-0.5"
            >
              <IconPlayerPause size={12} />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 px-3 py-0.5 rounded-full bg-[#282F24] border border-[#2F372B] text-[12px] text-[#848F7F]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#848F7F]" />
            <span className="font-sans font-medium">Ready</span>
            <span className="text-[11px] font-mono opacity-75 ml-1">Ctrl+Shift+Space</span>
          </div>
        )}
      </div>

      {/* Right: Morph Toggle + Spoon Mode + Floating HUD Trigger + User Profile + Space for Windows Caption Buttons */}
      <div
        className={`flex items-center gap-2 app-no-drag ${
          isElectron ? "pr-36" : "pr-0"
        } transition-opacity duration-300 ${
          isMorphing ? "opacity-45 hover:opacity-100" : "opacity-100"
        }`}
      >
        {/* Workspace Morph Toggle */}
        <button
          onClick={onToggleMorph}
          title={
            morphEnabled
              ? "Workspace Morph ON: collapses sidebar and dims chrome during active focus sessions"
              : "Workspace Morph OFF: keep full layout during focus sessions"
          }
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] font-sans font-semibold transition-colors duration-150 border ${
            morphEnabled
              ? "bg-[rgba(167,148,200,0.12)] border-[#A794C8]/35 text-[#D6C7EB]"
              : "bg-[#282F24] hover:border-[#8E7AA6] border-[#3E4839] text-[#848F7F]"
          }`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${morphEnabled ? "bg-[#A794C8]" : "bg-[#848F7F]"}`} />
          <span className="hidden md:inline">Morph</span>
        </button>

        {/* Spoon Theory Mode Toggle */}
        <button
          onClick={toggleSpoonMode}
          title={isGentleMode ? "Switch to High Flow Mode" : "Switch to Gentle / Low Spoons Mode"}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-sans font-semibold transition-colors duration-150 border ${
            isGentleMode
              ? "bg-[rgba(200,174,125,0.12)] border-[#C8AE7D]/40 text-[#C8AE7D]"
              : "bg-[#282F24] hover:border-[#8E7AA6] border-[#3E4839] text-[#ECEFE8]"
          }`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${isGentleMode ? "bg-[#C8AE7D]" : "bg-[#98A869]"}`} />
          <span>{isGentleMode ? "Gentle" : "Flow"}</span>
        </button>

        {/* Toggle Floating Overlay HUD */}
        <button
          onClick={toggleOverlay}
          title="Toggle Floating Desktop HUD (Ctrl+Shift+F)"
          className="flex items-center gap-1.5 px-3 py-1 rounded-[8px] bg-[#282F24] hover:border-[#8E7AA6] border border-[#3E4839] text-[#ECEFE8] text-[12px] font-sans font-semibold transition-colors duration-150"
        >
          <IconAppWindow size={13} className="text-[#5C728E]" />
          <span className="hidden sm:inline">Overlay HUD</span>
        </button>

        {/* User Avatar Menu */}
        <div className="relative">
          <button
            onClick={() => setUserDropdownOpen((prev) => !prev)}
            className="flex items-center gap-1.5 px-2 py-0.5 rounded-[8px] hover:bg-[#282F24] border border-transparent hover:border-[#2F372B] text-[#ECEFE8] transition-colors"
          >
            <span className="text-sm">{avatar}</span>
            <span className="text-[13px] font-medium max-w-[80px] truncate">{name}</span>
          </button>

          <AnimatePresence>
          {userDropdownOpen && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4, pointerEvents: "none" }}
              transition={{ duration: 0.12, ease: "easeOut" }}
              className="absolute top-[38px] right-0 bg-[#1F241C] border border-[#3E4839] rounded-[12px] p-3 shadow-[0_8px_24px_rgba(0,0,0,0.28)] w-56 space-y-3 z-50 text-left"
            >
              <div className="border-b border-[#2F372B] pb-2">
                <p className="text-[13px] font-semibold text-[#ECEFE8] truncate">{name}</p>
                <div className="mt-0.5">
                  <UserTitleBadge />
                </div>
              </div>

              <div className="space-y-0.5 text-[13px] font-sans">
                <Link
                  href="/app/stats"
                  onClick={() => setUserDropdownOpen(false)}
                  className="flex items-center gap-2 w-full rounded-[8px] px-2.5 py-1.5 text-[#B4BDB0] hover:bg-[#282F24] hover:text-[#ECEFE8] transition-colors"
                >
                  <IconChartBar size={14} className="text-[#A794C8]" />
                  Chronicle &amp; Stats
                </Link>
                {labsEnabled && (
                  <Link
                    href="/app/rewards"
                    onClick={() => setUserDropdownOpen(false)}
                    className="flex items-center gap-2 w-full rounded-[8px] px-2.5 py-1.5 text-[#B4BDB0] hover:bg-[#282F24] hover:text-[#ECEFE8] transition-colors"
                  >
                    <IconGift size={14} className="text-[#C8AE7D]" />
                    Rewards Store
                  </Link>
                )}
                <Link
                  href="/app/settings"
                  onClick={() => setUserDropdownOpen(false)}
                  className="flex items-center gap-2 w-full rounded-[8px] px-2.5 py-1.5 text-[#B4BDB0] hover:bg-[#282F24] hover:text-[#ECEFE8] transition-colors"
                >
                  <IconSettings size={14} className="text-[#848F7F]" />
                  Settings
                </Link>

                {user ? (
                  <button
                    onClick={() => {
                      setUserDropdownOpen(false);
                      handleLogout();
                    }}
                    className="flex items-center gap-2 w-full rounded-[8px] px-2.5 py-1.5 text-[#D4846A] hover:bg-[rgba(212,132,106,0.12)] transition-colors text-left"
                  >
                    <IconLogout size={14} />
                    Logout
                  </button>
                ) : (
                  <Link
                    href="/login"
                    onClick={() => setUserDropdownOpen(false)}
                    className="flex items-center gap-2 w-full rounded-[8px] px-2.5 py-1.5 text-[#D6C7EB] hover:bg-[rgba(167,148,200,0.12)] transition-colors"
                  >
                    <IconUser size={14} />
                    Login / Sync Account
                  </Link>
                )}
              </div>
            </motion.div>
          )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}

function DesktopSidebar({
  morphEnabled,
  labsEnabled,
}: {
  morphEnabled: boolean;
  labsEnabled: boolean;
}) {
  const pathname = usePathname();
  const { running, isBreakMode } = useTimer();
  const [collapsed, setCollapsed] = useState(false);
  const isMorphing = morphEnabled && running && !isBreakMode && pathname.startsWith("/app/timer");
  const effectiveCollapsed = collapsed || isMorphing;

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("focura.sidebar_collapsed");
      if (saved === "1") setCollapsed(true);
    }
    const unsub = bus.on("sidebar:toggle", () => {
      setCollapsed((prev) => {
        const next = !prev;
        if (typeof window !== "undefined") {
          localStorage.setItem("focura.sidebar_collapsed", next ? "1" : "0");
        }
        return next;
      });
    });
    return () => unsub();
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        localStorage.setItem("focura.sidebar_collapsed", next ? "1" : "0");
      }
      return next;
    });
  };

  const navigationGroups = [
    {
      group: "WORKSPACE",
      items: [
        { href: "/app", label: "Dashboard", icon: IconLayoutDashboard, matchExact: true },
        { href: "/app/expedition", label: "100-Day Climb", icon: IconMountain },
        { href: "/app/tasks", label: "Tasks", icon: IconChecklist },
        { href: "/app/timer", label: "Focus Timer", icon: IconPlayerPlay },
        { href: "/app/timeline", label: "Timeline", icon: IconCalendarTime },
      ],
    },
    ...(labsEnabled
      ? [
          {
            group: "LABS · DISCIPLINE",
            items: [
              { href: "/app/contracts", label: "Consistency", icon: IconShieldCheck },
              { href: "/app/paths", label: "Mastery Paths", icon: IconCompass },
              { href: "/app/memory", label: "Focus Memory", icon: IconBrain },
            ],
          },
        ]
      : []),
    {
      group: "ENVIRONMENT",
      items: [
        { href: "/app/music", label: "Soundscapes", icon: IconHeadphones },
        ...(labsEnabled ? [{ href: "/app/coach", label: "AI Coach", icon: IconSparkles }] : []),
      ],
    },
  ];

  if (effectiveCollapsed) {
    return (
      <aside className={`w-14 bg-[#1F241C] border-r border-[#2F372B] flex flex-col items-center justify-between shrink-0 select-none py-3 px-1.5 z-20 transition-all duration-300 ease-out ${isMorphing ? "opacity-60 hover:opacity-100" : running ? "opacity-75 hover:opacity-100" : ""}`}>
        {/* Top: Expand Sidebar Button & Timer Launch */}
        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={toggleCollapsed}
            title="Expand Sidebar"
            className="w-9 h-9 rounded-[8px] bg-[#282F24] hover:border-[#8E7AA6] text-[#B4BDB0] hover:text-[#ECEFE8] flex items-center justify-center transition-colors border border-[#3E4839]"
          >
            <IconLayoutSidebarLeftExpand size={16} />
          </button>

          <Link
            href="/app/timer"
            title="Focus Timer"
            className="w-9 h-9 rounded-[8px] bg-[#A794C8] hover:bg-[#B8A6D9] text-[#161A14] flex items-center justify-center transition-colors"
          >
            <IconPlayerPlay size={14} className="fill-current" />
          </Link>
        </div>

        {/* Middle: Compact Navigation Icons */}
        <div className="flex flex-col items-center gap-1.5 overflow-y-auto max-h-[50vh] no-scrollbar pr-0.5">
          {navigationGroups.flatMap((g) => g.items).map((item) => {
            const isActive = item.matchExact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                className={`w-9 h-9 rounded-[8px] flex items-center justify-center transition-colors ${
                  isActive
                    ? "bg-[#2D3628] text-[#ECEFE8] border border-[#3E4839]"
                    : "text-[#848F7F] hover:text-[#ECEFE8] hover:bg-[#282F24]"
                }`}
              >
                <Icon size={16} className={isActive ? "text-[#A794C8]" : undefined} />
              </Link>
            );
          })}
        </div>

        {/* Bottom: Mona Mascot */}
        <div title="Mona Companion">
          <Mascot size={28} state={running ? (isBreakMode ? "rest" : "focus") : "idle"} />
        </div>
      </aside>
    );
  }

  return (
    <aside className={`w-56 bg-[#1F241C] border-r border-[#2F372B] flex flex-col shrink-0 select-none py-3 px-2.5 z-20 transition-all duration-300 ease-out ${running ? "opacity-75 hover:opacity-100" : ""}`}>
      {/* Quick Action Button & Collapse Trigger */}
      <div className="px-1 mb-4 flex items-center justify-between gap-1.5">
        <Link
          href="/app/timer"
          className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-[8px] bg-[#A794C8] hover:bg-[#B8A6D9] text-[#161A14] text-[13px] font-sans font-semibold transition-colors duration-150"
        >
          <IconPlayerPlay size={13} className="fill-current" />
          <span>Start Focus Block</span>
        </Link>
        <button
          type="button"
          onClick={toggleCollapsed}
          title="Collapse Sidebar into Zen rail"
          className="w-8 h-8 rounded-[8px] bg-[#282F24] hover:border-[#8E7AA6] text-[#B4BDB0] hover:text-[#ECEFE8] flex items-center justify-center transition-colors shrink-0 border border-[#3E4839]"
        >
          <IconLayoutSidebarLeftCollapse size={15} />
        </button>
      </div>

      {/* Navigation Sections */}
      <div className="flex-1 space-y-5 overflow-y-auto pr-1 no-scrollbar">
        {navigationGroups.map((grp) => (
          <div key={grp.group} className="space-y-1">
            <span className="px-2.5 text-[11px] font-medium uppercase tracking-[0.06em] text-[#848F7F] font-mono">
              {grp.group}
            </span>
            <div className="space-y-0.5">
              {grp.items.map((item) => {
                const isActive = item.matchExact
                  ? pathname === item.href
                  : pathname.startsWith(item.href);
                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-[8px] text-[13px] font-sans font-medium transition-colors duration-150 ${
                      isActive
                        ? "bg-[#2D3628] text-[#ECEFE8] border border-[#3E4839]"
                        : "text-[#B4BDB0] hover:text-[#ECEFE8] hover:bg-[#282F24] border border-transparent"
                    }`}
                  >
                    <Icon
                      size={15}
                      className={isActive ? "text-[#A794C8]" : "text-[#848F7F]"}
                    />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Single Iconic Companion: Mona */}
      <div className="mx-1 mb-2 p-2.5 rounded-[10px] bg-[#282F24] border border-[#2F372B] flex items-center gap-2.5">
        <Mascot size={34} state={running ? (isBreakMode ? "rest" : "focus") : "idle"} />
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-[12px] font-semibold text-[#ECEFE8] truncate">Mona</span>
            <span className={`w-1.5 h-1.5 rounded-full ${running ? (isBreakMode ? "bg-[#C8AE7D]" : "bg-[#98A869]") : "bg-[#848F7F]"}`} />
          </div>
          <p className="text-[11px] text-[#B4BDB0] truncate">
            {running ? (isBreakMode ? "Taking a rest" : "Deep in focus") : "Desk companion"}
          </p>
        </div>
      </div>

      {/* Bottom Shortcuts */}
      <div className="border-t border-[#2F372B] pt-3 px-1 space-y-1">
        {labsEnabled && (
          <Link
            href="/app/rewards"
            className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-[8px] text-[13px] font-sans font-medium transition-colors ${
              pathname === "/app/rewards"
                ? "bg-[#2D3628] text-[#ECEFE8] border border-[#3E4839]"
                : "text-[#B4BDB0] hover:text-[#ECEFE8] hover:bg-[#282F24] border border-transparent"
            }`}
          >
            <IconGift size={15} className="text-[#C8AE7D]" />
            <span>Rewards Store</span>
          </Link>
        )}
        <Link
          href="/app/settings"
          className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-[8px] text-[13px] font-sans font-medium transition-colors ${
            pathname === "/app/settings"
              ? "bg-[#2D3628] text-[#ECEFE8] border border-[#3E4839]"
              : "text-[#B4BDB0] hover:text-[#ECEFE8] hover:bg-[#282F24] border border-transparent"
          }`}
        >
          <IconSettings size={15} className="text-[#848F7F]" />
          <span>Settings</span>
        </Link>
      </div>
    </aside>
  );
}

function MotionGate({ children }: { children: React.ReactNode }) {
  const { isGentleMode } = useSpoonMode();
  return (
    <MotionConfig reducedMotion={isGentleMode ? "always" : "user"}>
      {children}
    </MotionConfig>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const isTimeline = pathname?.startsWith("/app/timeline");

  // Global Header States
  const [user, setUser] = useState<any>(null);
  const [name, setName] = useState("Adventurer");
  const [avatar, setAvatar] = useState("🧗");
  const [equippedTheme, setEquippedTheme] = useState<string | null>(null);
  const [morphEnabled, setMorphEnabled] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    return localStorage.getItem("focura.workspace_morph") !== "0";
  });
  const [labsEnabled, setLabsEnabled] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("focura.labs_enabled") === "1";
  });

  useEffect(() => {
    const unsub = bus.on("labs:changed", (payload: any) => {
      if (typeof payload?.enabled === "boolean") {
        setLabsEnabled(payload.enabled);
      } else if (typeof window !== "undefined") {
        setLabsEnabled(localStorage.getItem("focura.labs_enabled") === "1");
      }
    });
    return () => unsub();
  }, []);

  const handleToggleMorph = () => {
    setMorphEnabled((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        localStorage.setItem("focura.workspace_morph", next ? "1" : "0");
      }
      return next;
    });
  };

  const [showWalkthrough, setShowWalkthrough] = useState(() => {
    if (typeof window === "undefined") return false;
    const completed =
      localStorage.getItem("focura.walkthrough_completed_v1") === "true" ||
      localStorage.getItem("focura.onboarded") === "1";
    return !completed;
  });
  const [syncing, setSyncing] = useState(() => {
    if (typeof window !== "undefined") {
      const completed =
        localStorage.getItem("focura.walkthrough_completed_v1") === "true" ||
        localStorage.getItem("focura.onboarded") === "1";
      if (completed) return false;
    }
    return true;
  });

  // Load User Preferences
  useEffect(() => {
    let active = true;

    async function loadUser() {
      try {
        const { createClient } = await import("@/lib/supabase/client");
        const supabase = createClient();
        let { data: { user: supabaseUser } } = await supabase.auth.getUser();

        if (!supabaseUser) {
          // Check if an OAuth session was bridged from the browser
          try {
            const bridgeRes = await fetch("/api/auth/session-bridge");
            const bridgeJson = await bridgeRes.json();
            if (bridgeJson?.session) {
              await supabase.auth.setSession(bridgeJson.session);
              const refreshed = await supabase.auth.getUser();
              supabaseUser = refreshed.data.user;
            }
          } catch {}
        }

        if (!active) return;

        if (supabaseUser) {
          setUser(supabaseUser);

          const { data: profile } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", supabaseUser.id)
            .single();

          if (profile && active) {
            const profileName = profile.name || profile.username || supabaseUser.email?.split("@")[0] || "Adventurer";
            setName(profileName);
            if (profile.avatar_emoji) setAvatar(profile.avatar_emoji);

            const alreadyOnboarded =
              localStorage.getItem("focura.walkthrough_completed_v1") === "true" ||
              localStorage.getItem("focura.onboarded") === "1";
            if (profile.onboarding_complete || alreadyOnboarded) {
              localStorage.setItem("focura.walkthrough_completed_v1", "true");
              localStorage.setItem("focura.onboarded", "1");
              setShowWalkthrough(false);
            } else {
              setShowWalkthrough(true);
            }
          }
        } else {
          setUser(null);
          const alreadyOnboarded =
            localStorage.getItem("focura.walkthrough_completed_v1") === "true" ||
            localStorage.getItem("focura.onboarded") === "1";
          setShowWalkthrough(!alreadyOnboarded);
        }
      } catch (err) {
        console.warn("Failed to load user profile:", err);
        if (active) {
          setUser(null);
          const alreadyOnboarded =
            localStorage.getItem("focura.walkthrough_completed_v1") === "true" ||
            localStorage.getItem("focura.onboarded") === "1";
          setShowWalkthrough(!alreadyOnboarded);
        }
      } finally {
        if (active) setSyncing(false);
      }
    }
    loadUser();

    // Listen to Supabase auth state transitions
    let authUnsub: (() => void) | undefined;
    void (async () => {
      try {
        const { createClient } = await import("@/lib/supabase/client");
        const supabase = createClient();
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
          if (session?.user && active) {
            setUser(session.user);
            loadUser();
          } else if (!session && active) {
            setUser(null);
          }
        });
        authUnsub = () => subscription.unsubscribe();
      } catch {}
    })();

    const loadEquippedTheme = async () => {
      try {
        const { createClient } = await import("@/lib/supabase/client");
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        const { data: dbRewards } = await supabase
          .from("user_rewards")
          .select("reward_id, equipped")
          .eq("user_id", user.id);
        if (dbRewards) {
          const equippedThemeReward = dbRewards.find(r => r.equipped && (r.reward_id === "r3" || r.reward_id === "r7"));
          if (equippedThemeReward) {
            setEquippedTheme(equippedThemeReward.reward_id);
          } else {
            setEquippedTheme(null);
          }
        }
      } catch {
        setEquippedTheme(null);
      }
    };
    loadEquippedTheme();

    window.addEventListener("focura:rewards-updated", loadEquippedTheme);
    return () => {
      active = false;
      if (authUnsub) authUnsub();
      window.removeEventListener("focura:rewards-updated", loadEquippedTheme);
    };
  }, [router]);

  const handleLogout = async () => {
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      await supabase.auth.signOut();
      setUser(null);
      router.push("/login");
    } catch (e) {
      console.error("Error signing out:", e);
    }
  };

  if (syncing) {
    return (
      <MotionConfig reducedMotion="user">
        <SplashScreen />
      </MotionConfig>
    );
  }

  return (
    <XpProvider>
      <PetProvider>
        <SpoonModeProvider>
          <MotionGate>
          <TimerProvider>
          <div className={`h-screen w-screen bg-[#161A14] text-[#ECEFE8] select-none flex flex-col overflow-hidden relative ${
            equippedTheme === "r3" ? "theme-emerald" : equippedTheme === "r7" ? "theme-sunset" : ""
          }`}>
            {/* Crisp Cool-Obsidian Ambient Lighting */}
            <CelestialBackground />

            {/* Desktop Draggable Top Titlebar */}
            <DesktopTitleBar
              user={user}
              name={name}
              avatar={avatar}
              handleLogout={handleLogout}
              morphEnabled={morphEnabled}
              onToggleMorph={handleToggleMorph}
              labsEnabled={labsEnabled}
            />

            {/* Desktop Workspace Body: Dark Sage Sidebar (#1F241C) + Deep Forest Canvas (#161A14) */}
            <div className="flex flex-1 h-[calc(100vh-44px)] w-full overflow-hidden relative z-10">
              <DesktopSidebar morphEnabled={morphEnabled} labsEnabled={labsEnabled} />

              {/* Main Content Viewport */}
              <main
                className={
                  isTimeline
                    ? "flex-1 h-full overflow-hidden p-0 relative bg-[#161A14]"
                    : "flex-1 h-full overflow-y-auto px-8 py-7 relative bg-[#161A14]"
                }
              >
                <div className={isTimeline ? "h-full w-full" : "max-w-[1360px] mx-auto"}>
                  {children}
                </div>
              </main>
            </div>

            {/* Overlay Systems */}
            <FloatingTimerOverlay />
            <FloatingAICoach />
            <RewardOverlay />
            <DistractionInterventionModal />
            <AbsenceReturnModal />
          </div>

          {/* Single Unified Professional Walkthrough (Shown once on initial setup) */}
          {showWalkthrough && (
            <ProfessionalWalkthrough
              initialName={name}
              initialAvatar={avatar}
              onUpdateUser={(newName, newAvatar) => {
                setName(newName);
                setAvatar(newAvatar);
              }}
              onComplete={() => setShowWalkthrough(false)}
            />
          )}
        </TimerProvider>
        </MotionGate>
      </SpoonModeProvider>
    </PetProvider>
  </XpProvider>
  );
}
