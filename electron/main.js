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
      background-color: #161A14;
      background-image: radial-gradient(circle at 50% 45%, rgba(167, 148, 200, 0.08) 0%, rgba(22, 26, 20, 0) 58%);
      color: #ECEFE8;
      font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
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
      max-width: 360px;
      padding: 32px;
      -webkit-app-region: no-drag;
    }
    .logo-wrap {
      margin-bottom: 16px;
      animation: settle-in 0.3s ease-out both;
    }
    .arc-draw {
      stroke-dasharray: 66;
      stroke-dashoffset: 66;
      animation: draw-arc 0.65s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }
    .dot-in {
      opacity: 0;
      transform-origin: 20px 20px;
      animation: dot-settle 0.25s ease-out 0.25s forwards;
    }
    .title {
      font-size: 24px;
      font-weight: 600;
      letter-spacing: -0.03em;
      color: #ECEFE8;
      line-height: 1;
      margin-bottom: 24px;
    }
    .title-dot {
      color: #A794C8;
      font-weight: 700;
    }
    .progress-bar-track {
      width: 160px;
      height: 2px;
      background: #282F24;
      border-radius: 9999px;
      overflow: hidden;
      position: relative;
      margin-bottom: 12px;
    }
    .progress-bar-fill {
      position: absolute;
      top: 0;
      left: 0;
      bottom: 0;
      width: 50%;
      background: #A794C8;
      border-radius: 9999px;
      animation: rail-glide 1.3s cubic-bezier(0.4, 0, 0.2, 1) infinite;
    }
    .status-text {
      font-family: "IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 11px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #848F7F;
    }
    @keyframes settle-in {
      from { opacity: 0; transform: translateY(6px); }
      to { opacity: 1; transform: translateY(0); }
    }
    @keyframes draw-arc {
      to { stroke-dashoffset: 0; }
    }
    @keyframes dot-settle {
      from { opacity: 0; transform: scale(0.6); }
      to { opacity: 1; transform: scale(1); }
    }
    @keyframes rail-glide {
      0% { transform: translateX(-100%); }
      100% { transform: translateX(200%); }
    }
    @media (prefers-reduced-motion: reduce) {
      .logo-wrap, .arc-draw, .dot-in, .progress-bar-fill { animation: none !important; opacity: 1 !important; stroke-dashoffset: 0 !important; transform: none !important; }
      .progress-bar-fill { width: 100%; opacity: 0.5; }
    }
  </style>
</head>
<body>
  <div class="splash-container">
    <div class="logo-wrap">
      <svg width="64" height="64" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="splash-grad" x1="6" y1="6" x2="34" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#A794C8" />
            <stop offset="100%" stop-color="#D6C7EB" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="36" height="36" rx="10" fill="#1F241C" stroke="rgba(167,148,200,0.32)" stroke-width="1.25" />
        <circle cx="20" cy="20" r="10.5" stroke="rgba(167,148,200,0.16)" stroke-width="2.5" />
        <path class="arc-draw" d="M 20 9.5 A 10.5 10.5 0 1 1 12.58 12.58" stroke="url(#splash-grad)" stroke-width="3" stroke-linecap="round" />
        <circle class="dot-in" cx="20" cy="20" r="3" fill="#A794C8" />
      </svg>
    </div>
    <div class="title">focura<span class="title-dot">.</span></div>
    <div class="progress-bar-track">
      <div class="progress-bar-fill"></div>
    </div>
    <div class="status-text" id="status">Preparing your focus workspace</div>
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
    backgroundColor: "#161A14",
    autoHideMenuBar: true,
    titleBarStyle: "hidden",
    titleBarOverlay: {
      color: "#1F241C",
      symbolColor: "#B4BDB0",
      height: 44,
    },
    title: "Focura - ADHD Focus Ecosystem",
    icon: path.join(__dirname, "icon.ico"),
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

  const overlayWidth = 260;
  const overlayHeight = 84;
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
  const iconPath = path.join(__dirname, "icon.png");
  const icon = fs.existsSync(iconPath)
    ? nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 })
    : nativeImage.createEmpty();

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
