const { powerMonitor } = require("electron");

class IdleWatchdog {
  constructor() {
    this.enabled = false; // Disabled by default so offline focus (reading/writing) is not interrupted
    this.idleThresholdSeconds = 300; // 5 minutes default
    this.checkIntervalMs = 5000;     // poll every 5s during active focus
    this.isFocusing = false;
    this.intervalId = null;
    this.isIdleState = false;
    this.idleStartTime = null;
    this.mainWindow = null;
    this.overlayWindow = null;
  }

  init({ mainWindow, overlayWindow }) {
    this.mainWindow = mainWindow;
    this.overlayWindow = overlayWindow;
  }

  updateTimerState(timerData) {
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
    this.intervalId = setInterval(() => this.checkIdle(), this.checkIntervalMs);
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isIdleState = false;
    this.idleStartTime = null;
  }

  checkIdle() {
    if (!this.enabled || !this.isFocusing) return;
    if (!powerMonitor || typeof powerMonitor.getSystemIdleTime !== "function") return;

    let idleSeconds = 0;
    try {
      idleSeconds = powerMonitor.getSystemIdleTime();
    } catch {
      return;
    }

    // CASE 1: User has become idle beyond threshold while focus was running
    if (!this.isIdleState && idleSeconds >= this.idleThresholdSeconds) {
      this.isIdleState = true;
      this.idleStartTime = Date.now() - (idleSeconds * 1000);

      // Auto-pause the timer so false focus metrics are not logged
      if (this.mainWindow && !this.mainWindow.isDestroyed()) {
        this.mainWindow.webContents.send("timer:action", "pause");
        this.mainWindow.webContents.send("idle:user-away", {
          idleSeconds,
          idleStartTime: this.idleStartTime,
        });
      }
      if (this.overlayWindow && !this.overlayWindow.isDestroyed()) {
        this.overlayWindow.webContents.send("idle:user-away", {
          idleSeconds,
          idleStartTime: this.idleStartTime,
        });
      }
      return;
    }

    // CASE 2: User was idle, but has now returned (idleSeconds dropped back down)
    if (this.isIdleState && idleSeconds < 10) {
      const awayDurationSeconds = Math.max(
        this.idleThresholdSeconds,
        Math.round((Date.now() - (this.idleStartTime || Date.now())) / 1000)
      );

      this.isIdleState = false;
      this.idleStartTime = null;

      // Bring window to front so user sees the return prompt
      if (this.mainWindow && !this.mainWindow.isDestroyed()) {
        if (this.mainWindow.isMinimized()) this.mainWindow.restore();
        this.mainWindow.show();
        this.mainWindow.focus();

        this.mainWindow.webContents.send("idle:user-returned", {
          awayDurationSeconds,
        });
      }
      if (this.overlayWindow && !this.overlayWindow.isDestroyed()) {
        this.overlayWindow.webContents.send("idle:user-returned", {
          awayDurationSeconds,
        });
      }
    }
  }

  getSettings() {
    return {
      enabled: this.enabled,
      idleThresholdSeconds: this.idleThresholdSeconds,
    };
  }

  setSettings(settings = {}) {
    if (typeof settings.enabled === "boolean") this.enabled = settings.enabled;
    if (typeof settings.idleThresholdSeconds === "number" && settings.idleThresholdSeconds >= 60) {
      this.idleThresholdSeconds = settings.idleThresholdSeconds;
    }
    if (!this.enabled && this.intervalId) {
      this.stop();
    }
  }
}

module.exports = new IdleWatchdog();
