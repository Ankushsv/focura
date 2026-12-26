const { execFile } = require("child_process");
const electron = require("electron");
const Notification = electron && electron.Notification ? electron.Notification : null;

const DEFAULT_BLOCKED_APPS = [
  "discord.exe",
  "steam.exe",
  "epicgameslauncher.exe",
  "battlenet.exe",
  "spotify.exe",
  "tiktok.exe",
  "telegram.exe",
  "whatsapp.exe",
  "leagueclient.exe",
  "valorant.exe",
  "riotclientservices.exe",
  "genshinimpact.exe",
  "robloxplayerbeta.exe",
];

class DistractionWatchdog {
  constructor() {
    this.enabled = true;
    this.strictMode = false;
    this.blockedApps = [...DEFAULT_BLOCKED_APPS];
    this.isFocusing = false;
    this.intervalId = null;
    this.lastAlertTimes = new Map();
    this.cooldownMs = 45000; // 45s cooldown per app to prevent spam
    this.isRestPassActive = false;
    this.mainWindow = null;
    this.overlayWindow = null;
  }

  setRestPassActive(active) {
    this.isRestPassActive = Boolean(active);
    if (this.isRestPassActive && this.intervalId) {
      this.stop();
    }
  }

  init({ mainWindow, overlayWindow }) {
    this.mainWindow = mainWindow;
    this.overlayWindow = overlayWindow;
  }

  getSettings() {
    return {
      enabled: this.enabled,
      strictMode: this.strictMode,
      blockedApps: this.blockedApps,
      isFocusing: this.isFocusing,
    };
  }

  setSettings(settings = {}) {
    if (typeof settings.enabled === "boolean") this.enabled = settings.enabled;
    if (typeof settings.strictMode === "boolean") this.strictMode = settings.strictMode;
    if (Array.isArray(settings.blockedApps)) {
      this.blockedApps = settings.blockedApps
        .map((a) => a.trim().toLowerCase())
        .filter(Boolean);
    }

    if (!this.enabled && this.intervalId) {
      this.stop();
    } else if (this.enabled && this.isFocusing && !this.intervalId) {
      this.start();
    }
  }

  updateTimerState(timerData) {
    // Only monitor when in active focus mode and the timer is running
    const isRunning = Boolean(timerData && (timerData.running || timerData.isRunning));
    const isFocus = Boolean(timerData && (timerData.mode === "focus" || (!timerData.isBreakMode && timerData.type === "timer-update")));
    const shouldBeMonitoring = this.enabled && isRunning && isFocus;

    this.isFocusing = Boolean(shouldBeMonitoring);

    if (this.isFocusing && !this.intervalId) {
      this.start();
    } else if (!this.isFocusing && this.intervalId) {
      this.stop();
    }
  }

  start() {
    if (this.intervalId) clearInterval(this.intervalId);
    // Check every 6 seconds during active focus blocks
    this.intervalId = setInterval(() => this.checkProcesses(), 6000);
    // Initial check
    this.checkProcesses();
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  checkProcesses() {
    if (!this.enabled || !this.isFocusing || this.isRestPassActive) return;
    if (process.platform !== "win32") return;

    // Fast check: inspect only Console session processes (700ms, skips service session 0)
    execFile(
      "tasklist",
      ["/FI", "SESSIONNAME eq Console", "/FO", "CSV", "/NH"],
      { maxBuffer: 1024 * 1024 * 2 },
      (err, stdout) => {
        if (err || !stdout) return;

        const lines = stdout.split(/\r?\n/);
        const runningProcs = new Set();

        for (const line of lines) {
          if (!line.trim()) continue;
          const firstComma = line.indexOf(",");
          if (firstComma > 0) {
            let proc = line.slice(0, firstComma).replace(/^"|"$/g, "").trim().toLowerCase();
            if (proc) runningProcs.add(proc);
          }
        }

        const now = Date.now();

        for (const blocked of this.blockedApps) {
          const target = blocked.endsWith(".exe") ? blocked : `${blocked}.exe`;
          if (runningProcs.has(target.toLowerCase())) {
            const lastAlert = this.lastAlertTimes.get(target) || 0;
            if (now - lastAlert >= this.cooldownMs) {
              this.lastAlertTimes.set(target, now);
              this.handleDistraction(target);
              break; // Handle one at a time
            }
          }
        }
      }
    );
  }

  handleDistraction(appName) {
    const cleanName = appName.replace(/\.exe$/i, "");
    const alertData = {
      appName: cleanName,
      timestamp: Date.now(),
      strictMode: this.strictMode,
    };

    // 1. Notify Renderer Windows
    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
      this.mainWindow.webContents.send("watchdog:distraction-detected", alertData);
      if (this.strictMode) {
        if (!this.mainWindow.isVisible()) this.mainWindow.show();
        if (this.mainWindow.isMinimized()) this.mainWindow.restore();
        this.mainWindow.focus();
      }
    }

    if (this.overlayWindow && !this.overlayWindow.isDestroyed()) {
      this.overlayWindow.webContents.send("watchdog:distraction-detected", alertData);
    }

    // 2. Windows Native Notification
    if (Notification && typeof Notification.isSupported === "function" && Notification.isSupported()) {
      new Notification({
        title: "⚠️ Focura Discipline Alert",
        body: `Mona noticed ${cleanName} is running. Stay with your focus session! 🐱`,
        silent: false,
      }).show();
    }
  }
}

module.exports = new DistractionWatchdog();
