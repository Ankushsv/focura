const fs = require("fs");
const path = require("path");

let electron = require("electron");
if (typeof electron === "string") {
  const { spawn } = require("child_process");
  const cleanEnv = { ...process.env };
  delete cleanEnv.ELECTRON_RUN_AS_NODE;
  const projectRoot = fs.existsSync("C:\\Focura") ? "C:\\Focura" : path.resolve(__dirname, "..");
  const child = spawn(electron, [projectRoot], {
    detached: true,
    stdio: "ignore",
    env: cleanEnv,
  });
  child.unref();
  process.exit(0);
}

process.on("uncaughtException", (err) => {
  console.error("[Focura] Uncaught exception:", err);
});
process.on("unhandledRejection", (reason) => {
  console.error("[Focura] Unhandled rejection:", reason);
});

const {
  app,
  BrowserWindow,
  ipcMain,
  globalShortcut,
  Tray,
  Menu,
  nativeImage,
  Notification,
  screen,
  shell,
  powerSaveBlocker,
} = electron;
const http = require("http");
const distractionWatchdog = require("./distractionWatchdog");
const idleWatchdog = require("./idleWatchdog");

let mainWindow = null;
let overlayWindow = null;
let tray = null;
let minimizeOnFocus = false; // Default: do not force minimize unless user configured
let latestTimerData = null;
let powerBlockerId = null;

// Enforce single instance
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
      mainWindow.setAlwaysOnTop(true);
      mainWindow.setAlwaysOnTop(false);
    } else {
      createMainWindow();
    }
  });
}

const isDev = process.env.NODE_ENV !== "production" || !app.isPackaged;
const DEFAULT_PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
let activeBaseUrl = `http://localhost:${DEFAULT_PORT}`;

const net = require("net");
const { spawn: spawnChild } = require("child_process");

let internalServerProcess = null;

const SPLASH_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Focura</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background-color: #09090b;
      color: #fafafa;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 100vh;
      width: 100vw;
      user-select: none;
      -webkit-user-select: none;
      -webkit-app-region: drag;
      overflow: hidden;
    }
    .splash-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      max-width: 380px;
      padding: 32px;
      -webkit-app-region: no-drag;
    }
    .logo-wrapper {
      position: relative;
      margin-bottom: 24px;
    }
    .logo-glow {
      position: absolute;
      inset: -14px;
      background: radial-gradient(circle, rgba(16, 185, 129, 0.4) 0%, rgba(99, 102, 241, 0.25) 50%, transparent 70%);
      filter: blur(18px);
      border-radius: 50%;
      animation: pulse-glow 3s ease-in-out infinite alternate;
    }
    .logo-box {
      position: relative;
      width: 66px;
      height: 66px;
      background: linear-gradient(135deg, #10b981 0%, #059669 50%, #047857 100%);
      border-radius: 18px;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 10px 30px -5px rgba(16, 185, 129, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.15);
    }
    .logo-svg {
      width: 34px;
      height: 34px;
      fill: none;
      stroke: #ffffff;
      stroke-width: 2.2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .title {
      font-size: 24px;
      font-weight: 700;
      letter-spacing: -0.03em;
      color: #ffffff;
      margin-bottom: 6px;
    }
    .subtitle {
      font-size: 13px;
      color: #a1a1aa;
      font-weight: 400;
      margin-bottom: 28px;
      letter-spacing: -0.01em;
    }
    .progress-bar-track {
      width: 220px;
      height: 4px;
      background: rgba(255, 255, 255, 0.08);
      border-radius: 9999px;
      overflow: hidden;
      position: relative;
      margin-bottom: 14px;
    }
    .progress-bar-fill {
      position: absolute;
      top: 0;
      left: 0;
      bottom: 0;
      width: 50%;
      background: linear-gradient(90deg, #10b981, #6366f1);
      border-radius: 9999px;
      animation: indeterminate 1.8s cubic-bezier(0.65, 0.815, 0.735, 0.395) infinite;
    }
    .status-text {
      font-size: 12px;
      color: #71717a;
      letter-spacing: -0.01em;
    }
    @keyframes indeterminate {
      0% { left: -50%; width: 50%; }
      50% { left: 25%; width: 60%; }
      100% { left: 100%; width: 40%; }
    }
    @keyframes pulse-glow {
      0% { opacity: 0.5; transform: scale(0.95); }
      100% { opacity: 0.9; transform: scale(1.1); }
    }
  </style>
</head>
<body>
  <div class="splash-container">
    <div class="logo-wrapper">
      <div class="logo-glow"></div>
      <div class="logo-box">
        <svg class="logo-svg" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="5" />
          <circle cx="12" cy="12" r="1.5" />
        </svg>
      </div>
    </div>
    <div class="title">Focura</div>
    <div class="subtitle">ADHD Focus Ecosystem</div>
    <div class="progress-bar-track">
      <div class="progress-bar-fill"></div>
    </div>
    <div class="status-text" id="status">Waking up focus workspace...</div>
  </div>
</body>
</html>`;

function checkPortOpen(port) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(350);
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("timeout", () => {
      socket.destroy();
      resolve(false);
    });
    socket.once("error", () => {
      socket.destroy();
      resolve(false);
    });
    socket.connect(port, "127.0.0.1");
  });
}

function checkHttpReady(url, timeoutMs = 1200) {
  return new Promise((resolve) => {
    try {
      const parsed = new URL(url);
      const req = http.request(
        {
          hostname: parsed.hostname,
          port: parsed.port,
          path: parsed.pathname || "/",
          method: "GET",
          timeout: timeoutMs,
        },
        () => {
          resolve(true);
        }
      );
      req.on("error", () => resolve(false));
      req.on("timeout", () => {
        req.destroy();
        resolve(false);
      });
      req.end();
    } catch {
      resolve(false);
    }
  });
}

async function ensureLocalServer() {
  const isReady = await checkHttpReady(`http://127.0.0.1:${DEFAULT_PORT}/app`);
  if (isReady) {
    activeBaseUrl = `http://localhost:${DEFAULT_PORT}`;
    return activeBaseUrl;
  }

  // If port is listening but Next.js is still preparing, wait briefly
  if (await checkPortOpen(DEFAULT_PORT)) {
    for (let i = 0; i < 30; i++) {
      await new Promise((r) => setTimeout(r, 400));
      if (await checkHttpReady(`http://127.0.0.1:${DEFAULT_PORT}/app`)) {
        activeBaseUrl = `http://localhost:${DEFAULT_PORT}`;
        return activeBaseUrl;
      }
    }
    activeBaseUrl = `http://localhost:${DEFAULT_PORT}`;
    return activeBaseUrl;
  }

  const projectRoot = fs.existsSync("C:\\Focura") ? "C:\\Focura" : path.resolve(__dirname, "..");
  const nextCliPath = path.join(projectRoot, "node_modules", "next", "dist", "bin", "next");
  const isProd = fs.existsSync(path.join(projectRoot, ".next", "BUILD_ID"));
  const nextMode = isProd ? "start" : "dev";

  try {
    const logFile = path.join(projectRoot, "focura-server.log");
    const logStream = fs.createWriteStream(logFile, { flags: "a" });

    // Directly execute Next CLI using Electron's embedded Node runtime
    // Bypasses cmd.exe / shell: true quoting bugs on Windows paths with spaces!
    internalServerProcess = spawnChild(
      process.execPath,
      [nextCliPath, nextMode, "-H", "127.0.0.1", "-p", String(DEFAULT_PORT)],
      {
        cwd: projectRoot,
        stdio: ["ignore", "pipe", "pipe"],
        windowsHide: true,
        env: {
          ...process.env,
          ELECTRON_RUN_AS_NODE: "1",
          PORT: String(DEFAULT_PORT),
        },
      }
    );

    internalServerProcess.stdout?.pipe(logStream);
    internalServerProcess.stderr?.pipe(logStream);
  } catch (err) {
    console.error("Failed to spawn local server:", err);
  }

  for (let i = 0; i < 50; i++) {
    await new Promise((r) => setTimeout(r, 400));
    if (await checkHttpReady(`http://127.0.0.1:${DEFAULT_PORT}/app`)) break;
  }

  activeBaseUrl = `http://localhost:${DEFAULT_PORT}`;
  return activeBaseUrl;
}

/**
 * Ironclad Desktop Boundary & Navigation Guard
 * Ensures OAuth handshakes complete locally and NEVER redirects or loads
 * the remote web landing page or website inside the Electron desktop application.
 */
function setupNavigationGuards(win) {
  if (!win || !win.webContents) return;

  // Clean User-Agent: Strip "Electron" token so Google OAuth does not block with 403 disallowed_useragent
  try {
    const defaultUA = win.webContents.getUserAgent();
    const cleanUA = defaultUA.replace(/Electron\/\S+\s?/g, "");
    win.webContents.setUserAgent(cleanUA);
  } catch (err) {
    console.warn("Could not set clean User-Agent:", err);
  }

  const handleNavigation = (event, navUrl) => {
    try {
      const parsed = new URL(navUrl);
      const baseParsed = new URL(activeBaseUrl);
      const isLocal = parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";

      // ── CASE 1: Localhost Navigation ──
      if (isLocal) {
        // If landing on root '/' with auth parameters, rewrite to /auth/callback
        if (parsed.pathname === "/" && (parsed.searchParams.has("code") || parsed.hash.includes("access_token"))) {
          event.preventDefault();
          win.loadURL(`${activeBaseUrl}/auth/callback${parsed.search}${parsed.hash}`);
          return;
        }

        // If landing on root '/' without parameters, immediately route to /app
        if (parsed.pathname === "/") {
          event.preventDefault();
          win.loadURL(`${activeBaseUrl}/app`);
          return;
        }

        // If port mismatch (e.g. redirected to 3000 but server is on 3001)
        if (parsed.port && parsed.port !== baseParsed.port) {
          event.preventDefault();
          win.loadURL(`${activeBaseUrl}${parsed.pathname}${parsed.search}${parsed.hash}`);
          return;
        }

        return; // Allow internal app page navigation
      }

      // ── CASE 2: External Auth Provider Handshake ──
      const host = parsed.hostname.toLowerCase();
      const isOAuthProvider =
        host.includes("accounts.google.com") ||
        host.includes("supabase.co") ||
        host.includes("appleid.apple.com") ||
        host.includes("github.com") ||
        host.includes("gstatic.com") ||
        host.includes("google.com");

      // Check if this navigation is an auth redirect / callback carrying tokens or auth codes
      const isAuthCallback =
        parsed.pathname.includes("/auth/callback") ||
        parsed.searchParams.has("code") ||
        parsed.hash.includes("access_token") ||
        parsed.searchParams.has("access_token");

      if (isAuthCallback) {
        // Intercept remote web redirect! (e.g. Supabase redirected to deployed Vercel/web URL)
        // Immediately rewrite into local desktop app!
        event.preventDefault();
        const targetUrl = `${activeBaseUrl}/auth/callback${parsed.search}${parsed.hash}`;
        win.loadURL(targetUrl);
        return;
      }

      if (isOAuthProvider) {
        // Allow the user to complete Google/Supabase OAuth sign-in form
        return;
      }

      // ── CASE 3: Remote Website / Deployed Web Version ──
      // Never allow the remote web version to load inside the desktop app!
      event.preventDefault();
      if (parsed.pathname.startsWith("/app")) {
        win.loadURL(`${activeBaseUrl}${parsed.pathname}${parsed.search}${parsed.hash}`);
      } else {
        // Open non-app external links in user's default browser
        shell.openExternal(navUrl);
      }
    } catch (e) {
      console.warn("Navigation guard warning:", e);
    }
  };

  win.webContents.on("will-navigate", (event, url) => {
    handleNavigation(event, url);
  });

  win.webContents.on("will-redirect", (event, url) => {
    handleNavigation(event, url);
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    try {
      const parsed = new URL(url);
      const isLocal = parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
      if (!isLocal) {
        shell.openExternal(url);
        return { action: "deny" };
      }
    } catch {}
    return { action: "allow" };
  });
}

async function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1320,
    height: 880,
    minWidth: 1040,
    minHeight: 700,
    backgroundColor: "#09090b",
    autoHideMenuBar: true,
    titleBarStyle: "hidden",
    titleBarOverlay: {
      color: "#09090b",
      symbolColor: "#a1a1aa",
      height: 42,
    },
    title: "Focura - ADHD Focus Ecosystem",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
    show: false,
  });

  setupNavigationGuards(mainWindow);

  // Load animated splash screen immediately - zero cold-boot black screen!
  mainWindow.loadURL("data:text/html;charset=utf-8," + encodeURIComponent(SPLASH_HTML));

  const bringToFront = () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
    mainWindow.setAlwaysOnTop(true);
    mainWindow.setAlwaysOnTop(false);
  };

  mainWindow.once("ready-to-show", bringToFront);
  setTimeout(bringToFront, 300);

  // Self-healing auto-retry loop for cold Next.js compilation
  let appLoadedSuccessfully = false;
  mainWindow.webContents.on("did-fail-load", (event, errorCode, errorDescription, validatedURL) => {
    if (!appLoadedSuccessfully && validatedURL && (validatedURL.includes("localhost") || validatedURL.includes("127.0.0.1"))) {
      setTimeout(() => {
        if (mainWindow && !mainWindow.isDestroyed() && !appLoadedSuccessfully) {
          mainWindow.loadURL(validatedURL);
        }
      }, 1200);
    }
  });

  mainWindow.webContents.on("did-finish-load", () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const currentUrl = mainWindow.webContents.getURL();
    if (currentUrl.includes("/app")) {
      appLoadedSuccessfully = true;
    }
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  // Minimize to tray instead of quitting if preferred
  mainWindow.on("minimize", (event) => {
    // Keep running
  });

  // In background, ensure local server is ready, then transition smoothly to the app
  ensureLocalServer()
    .then((baseUrl) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        const startUrl = `${baseUrl}/app`;
        mainWindow.loadURL(startUrl);
      }
      if (overlayWindow && !overlayWindow.isDestroyed()) {
        overlayWindow.loadURL(`${baseUrl}/timer-popup`);
      }
    })
    .catch((err) => {
      console.error("Local server startup failed:", err);
    });
}

function createOverlayWindow() {
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width, height } = primaryDisplay.workAreaSize;

  const overlayWidth = 210;
  const overlayHeight = 64;
  overlayWindow = new BrowserWindow({
    width: overlayWidth,
    height: overlayHeight,
    x: width - overlayWidth - 20,
    y: 24,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    resizable: true,
    skipTaskbar: true,
    hasShadow: false,
    backgroundColor: "#00000000",
    show: false, // Hidden until active or requested
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });

  overlayWindow.setAlwaysOnTop(true, "screen-saver");
  overlayWindow.setVisibleOnAllWorkspaces?.(true, { visibleOnFullScreen: true });

  const overlayUrl = `${activeBaseUrl}/timer-popup`;
  checkHttpReady(`http://127.0.0.1:${DEFAULT_PORT}/timer-popup`, 300).then((ready) => {
    if (ready && overlayWindow && !overlayWindow.isDestroyed()) {
      overlayWindow.loadURL(overlayUrl);
    }
  });

  overlayWindow.webContents.on("did-fail-load", (event, errorCode, errorDescription, validatedURL) => {
    if (validatedURL && (validatedURL.includes("localhost") || validatedURL.includes("127.0.0.1"))) {
      setTimeout(() => {
        if (overlayWindow && !overlayWindow.isDestroyed()) {
          overlayWindow.loadURL(validatedURL);
        }
      }, 1500);
    }
  });

  overlayWindow.on("closed", () => {
    overlayWindow = null;
  });
}

function createTray() {
  // Create a minimal 16x16 icon in memory if no custom asset is provided
  const icon = nativeImage.createFromBuffer(
    Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAZElEQVQ4T2NkoBAwUqifYdQABjS+j4+P/8ePHyPj/fv3Y2z+9+/fv3Hjxv2fPHnyf1yG/P//n3Hq1Kn/Dx48+D8uQ44ePfr/4MGD/8fGxv7HY8j//8c8fvyYgfG5n5GR8T4hGgCfqT4xJ9aWRAAAAABJRU5ErkJggg==",
      "base64"
    )
  );

  tray = new Tray(icon);
  tray.setToolTip("Focura - ADHD Focus Ecosystem");

  const contextMenu = Menu.buildFromTemplate([
    {
      label: "Show Focura",
      click: () => {
        if (mainWindow) {
          if (mainWindow.isMinimized()) mainWindow.restore();
          mainWindow.show();
          mainWindow.focus();
          mainWindow.setAlwaysOnTop(true);
          mainWindow.setAlwaysOnTop(false);
        } else {
          createMainWindow();
        }
      },
    },
    {
      label: "Toggle Floating Overlay",
      click: () => {
        toggleOverlayWindow();
      },
    },
    { type: "separator" },
    {
      label: "Pause / Resume Focus",
      click: () => {
        if (mainWindow) {
          mainWindow.webContents.send("timer:action", "toggle-play");
        }
      },
    },
    { type: "separator" },
    {
      label: "Quit Focura",
      click: () => {
        app.isQuitting = true;
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);

  const activateMainWindow = () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
      mainWindow.setAlwaysOnTop(true);
      mainWindow.setAlwaysOnTop(false);
    } else {
      createMainWindow();
    }
  };

  tray.on("click", activateMainWindow);
  tray.on("double-click", activateMainWindow);
}

function toggleOverlayWindow() {
  if (!overlayWindow) {
    createOverlayWindow();
  }
  if (overlayWindow.isVisible()) {
    overlayWindow.hide();
  } else {
    overlayWindow.show();
    if (latestTimerData) {
      overlayWindow.webContents.send("timer:update-client", latestTimerData);
    }
  }
}

function registerGlobalShortcuts() {
  // Ctrl+Shift+F : Toggle Overlay Timer HUD
  globalShortcut.register("CommandOrControl+Shift+F", () => {
    toggleOverlayWindow();
  });

  // Ctrl+Shift+Space : Pause / Resume Focus Session
  globalShortcut.register("CommandOrControl+Shift+Space", () => {
    if (mainWindow) {
      mainWindow.webContents.send("timer:action", "toggle-play");
    }
  });

  // Ctrl+Shift+W : Bring Focura Window to Front
  globalShortcut.register("CommandOrControl+Shift+W", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
      mainWindow.setAlwaysOnTop(true);
      mainWindow.setAlwaysOnTop(false);
    }
  });
}

// App lifecycle
app.whenReady().then(async () => {
  if (process.platform === "win32") {
    app.setAppUserModelId("com.focura.app");
  }

  await createMainWindow();
  createOverlayWindow();
  createTray();
  registerGlobalShortcuts();

  distractionWatchdog.init({ mainWindow, overlayWindow });
  idleWatchdog.init({ mainWindow, overlayWindow });

  app.on("activate", async () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      await createMainWindow();
      distractionWatchdog.init({ mainWindow, overlayWindow });
      idleWatchdog.init({ mainWindow, overlayWindow });
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    // Keep running in system tray unless explicitly quit
    if (app.isQuitting) {
      app.quit();
    }
  }
});

app.on("will-quit", () => {
  globalShortcut.unregisterAll();
  if (powerBlockerId !== null && powerSaveBlocker) {
    try {
      powerSaveBlocker.stop(powerBlockerId);
    } catch {}
    powerBlockerId = null;
  }
  if (internalServerProcess && internalServerProcess.pid) {
    try {
      if (process.platform === "win32") {
        spawnChild("taskkill.exe", ["/pid", String(internalServerProcess.pid), "/f", "/t"], {
          shell: true,
          windowsHide: true,
        });
      } else {
        internalServerProcess.kill("SIGTERM");
      }
    } catch {}
  }
});

// IPC Communications
ipcMain.on("timer:update", (_event, data) => {
  latestTimerData = data;
  distractionWatchdog.updateTimerState(data);
  idleWatchdog.updateTimerState(data);

  // PowerSaveBlocker: Prevent OS from suspending or throttling CPU while focus session is running
  const isRunning = Boolean(data && (data.running || data.isRunning));
  if (isRunning) {
    if (powerBlockerId === null && powerSaveBlocker) {
      try {
        powerBlockerId = powerSaveBlocker.start("prevent-app-suspension");
      } catch {}
    }
  } else {
    if (powerBlockerId !== null && powerSaveBlocker) {
      try {
        powerSaveBlocker.stop(powerBlockerId);
      } catch {}
      powerBlockerId = null;
    }
  }

  if (overlayWindow && !overlayWindow.isDestroyed()) {
    overlayWindow.webContents.send("timer:update-client", data);
  }
});

ipcMain.on("timer:action", (_event, action) => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("timer:action", action);
  }
});

ipcMain.on("window:minimize", () => {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.minimize();
});

ipcMain.on("window:maximize", () => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (mainWindow.isMaximized()) mainWindow.unmaximize();
    else mainWindow.maximize();
  }
});

ipcMain.on("window:close", () => {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.close();
});

ipcMain.on("overlay:show", () => {
  if (!overlayWindow) createOverlayWindow();
  overlayWindow.show();
  if (minimizeOnFocus && mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.minimize();
  }
});

ipcMain.on("overlay:hide", () => {
  if (overlayWindow && !overlayWindow.isDestroyed()) {
    overlayWindow.hide();
  }
});

ipcMain.on("overlay:toggle", () => {
  toggleOverlayWindow();
});

ipcMain.on("overlay:open-main", () => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  } else {
    createMainWindow();
  }
});

let isOverlayDragging = false;
let overlayDragOffset = { x: 0, y: 0 };

ipcMain.on("overlay:start-drag", () => {
  if (!overlayWindow || overlayWindow.isDestroyed()) return;
  const cursor = screen.getCursorScreenPoint();
  const [winX, winY] = overlayWindow.getPosition();
  overlayDragOffset = { x: cursor.x - winX, y: cursor.y - winY };
  isOverlayDragging = true;
});

ipcMain.on("overlay:drag-move", () => {
  if (!isOverlayDragging || !overlayWindow || overlayWindow.isDestroyed()) return;
  const cursor = screen.getCursorScreenPoint();
  overlayWindow.setPosition(
    Math.round(cursor.x - overlayDragOffset.x),
    Math.round(cursor.y - overlayDragOffset.y)
  );
});

ipcMain.on("overlay:stop-drag", () => {
  isOverlayDragging = false;
});

ipcMain.on("overlay:set-size", (_event, { width, height, anchor }) => {
  if (!overlayWindow || overlayWindow.isDestroyed() || !width || !height) return;
  try {
    const targetW = Math.round(width);
    const targetH = Math.round(height);
    const [curW, curH] = overlayWindow.getSize();
    // Prevent infinite resize loops and jitter
    if (Math.abs(curW - targetW) <= 1 && Math.abs(curH - targetH) <= 1) return;

    const deltaW = targetW - curW;
    const deltaH = targetH - curH;
    overlayWindow.setSize(targetW, targetH);
    if (anchor === "top-left") {
      // Keep top-left anchored
    } else if (anchor === "bottom-right") {
      const [curX, curY] = overlayWindow.getPosition();
      overlayWindow.setPosition(Math.max(0, curX - deltaW), Math.max(0, curY - deltaH));
    } else if (anchor === "center") {
      const [curX, curY] = overlayWindow.getPosition();
      overlayWindow.setPosition(
        Math.max(0, Math.round(curX - deltaW / 2)),
        Math.max(0, Math.round(curY - deltaH / 2))
      );
    }
  } catch (err) {
    console.warn("Failed to set overlay window size:", err);
  }
});

ipcMain.on("settings:focus-minimize", (_event, shouldMinimize) => {
  minimizeOnFocus = Boolean(shouldMinimize);
});

ipcMain.handle("settings:get-focus-minimize", () => {
  return minimizeOnFocus;
});

ipcMain.handle("settings:get-auto-launch", () => {
  return app.getLoginItemSettings().openAtLogin;
});

ipcMain.on("settings:set-auto-launch", (_event, enable) => {
  app.setLoginItemSettings({
    openAtLogin: Boolean(enable),
    openAsHidden: true,
  });
});

// Watchdog IPC
ipcMain.handle("watchdog:get-settings", () => {
  return distractionWatchdog.getSettings();
});

ipcMain.on("watchdog:set-settings", (_event, settings) => {
  distractionWatchdog.setSettings(settings);
});

ipcMain.on("watchdog:set-rest-pass-active", (_event, isActive) => {
  distractionWatchdog.setRestPassActive(Boolean(isActive));
});

// Idle Watchdog IPC
ipcMain.handle("idle:get-settings", () => {
  return idleWatchdog.getSettings();
});

ipcMain.on("idle:set-settings", (_event, settings) => {
  idleWatchdog.setSettings(settings);
});

ipcMain.on("window:minimize", () => {
  if (mainWindow) mainWindow.minimize();
});

ipcMain.on("window:maximize", () => {
  if (mainWindow) {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  }
});

ipcMain.on("window:close", () => {
  if (mainWindow) mainWindow.hide();
});

ipcMain.on("system:notify", (_event, { title, body }) => {
  if (Notification.isSupported()) {
    new Notification({
      title: title || "Focura",
      body: body || "",
      silent: false,
    }).show();
  }
});

ipcMain.on("system:open-external", (_event, url) => {
  if (url && typeof url === "string") {
    shell.openExternal(url);
  }
});
