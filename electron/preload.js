const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {
  isElectron: true,
  platform: process.platform,

  // Window control
  minimize: () => ipcRenderer.send("window:minimize"),
  maximize: () => ipcRenderer.send("window:maximize"),
  close: () => ipcRenderer.send("window:close"),

  // Overlay HUD control
  showOverlay: () => ipcRenderer.send("overlay:show"),
  hideOverlay: () => ipcRenderer.send("overlay:hide"),
  toggleOverlay: () => ipcRenderer.send("overlay:toggle"),
  setOverlaySize: (width, height, anchor) => ipcRenderer.send("overlay:set-size", { width, height, anchor }),
  startOverlayDrag: () => ipcRenderer.send("overlay:start-drag"),
  dragOverlayMove: () => ipcRenderer.send("overlay:drag-move"),
  stopOverlayDrag: () => ipcRenderer.send("overlay:stop-drag"),
  openMainApp: () => ipcRenderer.send("overlay:open-main"),

  // Timer sync between windows
  sendTimerUpdate: (data) => ipcRenderer.send("timer:update", data),
  onTimerUpdate: (callback) => {
    const subscription = (_event, value) => callback(value);
    ipcRenderer.on("timer:update-client", subscription);
    return () => ipcRenderer.removeListener("timer:update-client", subscription);
  },

  // Remote timer control from tray / hotkeys
  sendTimerAction: (action) => ipcRenderer.send("timer:action", action),
  onTimerAction: (callback) => {
    const subscription = (_event, action) => callback(action);
    ipcRenderer.on("timer:action", subscription);
    return () => ipcRenderer.removeListener("timer:action", subscription);
  },

  // Focus mode preferences
  setFocusModeMinimizeOption: (shouldMinimize) =>
    ipcRenderer.send("settings:focus-minimize", shouldMinimize),
  getFocusModeMinimizeOption: () =>
    ipcRenderer.invoke("settings:get-focus-minimize"),
  getAutoLaunchOption: () =>
    ipcRenderer.invoke("settings:get-auto-launch"),
  setAutoLaunchOption: (enable) =>
    ipcRenderer.send("settings:set-auto-launch", enable),

  // ADHD Distraction Watchdog
  getWatchdogSettings: () => ipcRenderer.invoke("watchdog:get-settings"),
  setWatchdogSettings: (settings) => ipcRenderer.send("watchdog:set-settings", settings),
  setRestPassActive: (active) => ipcRenderer.send("watchdog:set-rest-pass-active", active),
  onDistractionDetected: (callback) => {
    const subscription = (_event, data) => callback(data);
    ipcRenderer.on("watchdog:distraction-detected", subscription);
    return () => ipcRenderer.removeListener("watchdog:distraction-detected", subscription);
  },

  // Idle & Absence Awareness
  getIdleSettings: () => ipcRenderer.invoke("idle:get-settings"),
  setIdleSettings: (settings) => ipcRenderer.send("idle:set-settings", settings),
  onUserAway: (callback) => {
    const subscription = (_event, data) => callback(data);
    ipcRenderer.on("idle:user-away", subscription);
    return () => ipcRenderer.removeListener("idle:user-away", subscription);
  },
  onUserReturned: (callback) => {
    const subscription = (_event, data) => callback(data);
    ipcRenderer.on("idle:user-returned", subscription);
    return () => ipcRenderer.removeListener("idle:user-returned", subscription);
  },

  // Native notifications
  notify: (title, body) => ipcRenderer.send("system:notify", { title, body }),

  // Open external URL in user's default browser (e.g. for OAuth)
  openExternal: (url) => ipcRenderer.send("system:open-external", url),
});
