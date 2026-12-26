# Focura Desktop Ecosystem: Strategic Vision & Architecture Plan

> **Document Version:** 1.0.0  
> **Target OS:** Windows 10 / 11 (64-bit)  
> **Architecture:** Electron + Next.js / React + Supabase  
> **Core Mission:** A strict, supportive, and disciplined desktop operating ecosystem engineered specifically for adults with ADHD to cultivate consistency, eliminate decision paralysis, and bridge the intention-action gap.

---

## 1. Executive Summary & Core Philosophies

Focura is transitioning from a browser-based web application into a **native Windows desktop ecosystem**. Web browsers expose ADHD users to infinite tabs, distractions, and lack system-level enforcement. As a native Windows application, Focura acts as a digital focus partner with deep operating system awareness.

### Foundational Principles:
1. **Strict Discipline with Compassionate Guardrails**: Unlike typical apps that let users abandon tasks with zero friction, Focura enforces accountability. Leaving a focus block or switching to blacklisted apps has real friction and feedback.
2. **Visual Anchoring (Never Hide Time)**: ADHD minds suffer from "time blindness". The floating screen overlay ensures time and the current active task are always anchored in the user's field of vision.
3. **Streamlined Single Companion**: Remove unnecessary pet choices and clutter. Replace with a single, iconic, minimal companion (inspired by the subtle charm of GitHub's animated mascot) that quietly reflects user discipline and consistency.
4. **Holistic Reward Architecture (Beyond Just XP)**: Gamification extends beyond abstract numbers into tangible progress logs, guilt-free rest passes, visual proof of accomplishment, and milestone unlockables.

---

## 2. Refined Plan Specifications (Based on User Direction)

### 2.1 Focus Mode Window Behavior (User Configurable)
* **No Forced Minimization**: When starting a focus session, the application does **not** force-minimize unless the user has opted into that behavior.
* **User Preferences for Focus Mode**:
  1. **Overlay Only (Stealth Mode)**: Minimizes main window to system tray; displays only the compact floating timer HUD over the workspace.
  2. **Split / Side-by-Side Mode**: Main dashboard remains open alongside active work windows, with the overlay available as an auxiliary HUD.
  3. **Full-Screen Immersion Mode**: Expands Focura to full screen with ambient soundscapes and distraction blockers active.
* Users can set their default behavior in Settings and override it at the start of any session.

### 2.2 Companion Evolution: Single Iconic Mascot
* **Retire Multi-Pet Catalog**: Remove the bloated selector of multiple pets and disparate skins.
* **Single Iconic Companion**:
  * Clean, minimal, high-aesthetic character (analogous to the understated, expressive GitHub Octocat / loading mascot).
  * Lives in the desktop HUD, system tray, and main dashboard.
  * Expresses states subtly:
    * *Focusing*: Deeply absorbed in work (wearing tiny headphones or reading).
    * *Distracted*: Gently tapping the glass or looking puzzled if the user strays.
    * *Resting*: Sleeping or stretching during designated break intervals.
    * *Milestone Celebrated*: Quiet, satisfying celebration animations when completing deep work blocks.

### 2.3 Strict ADHD Discipline & Accountability Engine
* **Friction Against Abandonment**: Ending a focus block prematurely requires an intentional cooldown (e.g., a 10-second reflection pause or noting the blocker) to break impulsive switching.
* **Active Window & Distraction Interventions**:
  * Desktop-level detection of active foreground process (e.g., `discord.exe`, `chrome.exe`, `steam.exe`).
  * If the user strays into unproductive apps during a locked focus block, Focura offers gentle alerts, screen dimming, or launches **Rescue Mode**.
* **Enforced Single-Tasking**: Only **one** primary task can be active in the HUD at any time. Multi-task juggling is structurally discouraged.
* **Idle & Absence Awareness**: Automatically detects when mouse/keyboard are inactive:
  * Pauses session if user walks away, preserving honest metrics.
  * Prompts the user on return: *"Welcome back. Continue this session or log an intentional break?"*

### 2.4 Multi-Tiered Progression & Reward System (Beyond XP)
* **Proof of Progress (Visual Heatmaps & Timelines)**:
  * Daily and weekly time-audit charts showing undeniable proof: *"You completed 3 hours and 40 minutes of deep focus today."*
  * The **Knight's Oath Shield / Consistency Ring**: Fills with golden energy as unbroken streaks continue.
* **The "Guilt-Free Rest" Vault**:
  * ADHD individuals often feel guilty during leisure time. Focura converts completed focus blocks into earned, guilt-free leisure tokens.
* **Real-World Reward Integrations**:
  * Users can configure custom real-life rewards (e.g., "Order favorite coffee", "1 hour of gaming") unlockable only upon completing defined discipline milestones.
* **Aesthetic & Environment Progression**:
  * Evolving ambient soundscapes, high-fidelity UI themes, and companion animations unlocked through sustained weekly streaks.

---

## 3. Desktop Technical Architecture (Windows / Electron)

```
┌────────────────────────────────────────────────────────────────────────┐
│                        FOCURA WINDOWS DESKTOP                          │
├────────────────────────────────────────────────────────────────────────┤
│                                                                        │
│  [Main Process (Node.js / Electron)]                                   │
│  ├── App Lifecycle (Auto-start on Windows boot, Single-Instance Lock)   │
│  ├── System Tray Service (Background daemon, quick actions)            │
│  ├── Global Hotkey Manager (System-wide shortcuts)                     │
│  ├── OS Activity Monitor (Foreground window check, idle detection)      │
│  └── Multi-Window IPC Coordinator (State broadcast via Electron IPC)  │
│                                                                        │
│  [Renderer Surface A: Main Window]                                     │
│  ├── Next.js 14 / React 18 / Tailwind UI                               │
│  ├── Full Dashboard, Task Manager, Consistency Tracker, Stats          │
│  ├── Ambient Soundscape Studio (Web Audio API)                         │
│  └── Supabase Data & Cloud Sync + Local Offline Storage                │
│                                                                        │
│  [Renderer Surface B: Floating Overlay HUD]                            │
│  ├── Frameless, Transparent, `alwaysOnTop: true`                       │
│  ├── Mini Pill / Dynamic Island Widget: Timer + Active Task + Subtasks │
│  ├── Interactive Drag & Snap (Snaps to screen edges or corners)        │
│  └── Single Mascot Reactive Micro-Animation                            │
│                                                                        │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 4. Phased Implementation Roadmap

### Phase 1: Desktop Shell & Build Pipeline
- Setup Electron runtime integrated with the existing Next.js / React application.
- Configure Windows packaging (`electron-builder`) targeting `.exe` installer.
- Establish background system tray icon with quick toggle menus.

### Phase 2: Floating Overlay Timer HUD
- Create dedicated lightweight overlay route (`/overlay`).
- Implement frameless, transparent, draggable window with `alwaysOnTop`.
- Build two-way IPC state sync (Zustand state synchronized between Main Window and Overlay).
- Add user toggle: [Minimize on Focus: ON/OFF].

### Phase 3: Single Mascot Overhaul
- Deprecate multi-pet selection tables and UI screens.
- Design and integrate the singular iconic mascot with smooth SVG / Lottie animations for Idle, Focus, Break, and Victory states.

### Phase 4: Windows OS Interactivity & Discipline Rules
- Global shortcuts (`Ctrl+Shift+Space` pause/resume, `Ctrl+Shift+F` HUD toggle).
- Foreground application detection (distraction watchdog).
- System idle detection (auto-pause on inactivity).
- Windows Action Center native notifications.

### Phase 5: Advanced Rewards & Consistency Dashboard
- Expand rewards store beyond XP to support the Guilt-Free Rest vault and real-world custom rewards.
- Detailed daily time-audit and timeline review screens.
