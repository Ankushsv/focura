const { spawn } = require("child_process");
const http = require("http");
const path = require("path");
const fs = require("fs");

const projectRoot = path.resolve(__dirname, "..");
const logFile = path.join(projectRoot, "focura-desktop.log");
const port = 3000;
let serverProcess = null;

function log(msg) {
  const line = `[${new Date().toISOString()}] ${msg}\n`;
  try {
    fs.appendFileSync(logFile, line);
  } catch {}
  console.log(msg);
}

function checkServerReady(targetPort) {
  return new Promise((resolve) => {
    const req = http.get(`http://127.0.0.1:${targetPort}/app`, (res) => {
      resolve(res.statusCode < 500);
    });
    req.on("error", () => resolve(false));
    req.setTimeout(800, () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function waitForServer(targetPort, maxWaitMs = 25000) {
  const start = Date.now();
  while (Date.now() - start < maxWaitMs) {
    if (await checkServerReady(targetPort)) return true;
    await new Promise((r) => setTimeout(r, 400));
  }
  return false;
}

async function startServer() {
  const isAlreadyRunning = await checkServerReady(port);
  if (isAlreadyRunning) {
    log(`Next.js server is already running on port ${port}.`);
    return null;
  }

  log(`Starting Next.js server on port ${port}...`);
  const isWin = process.platform === "win32";
  const cmd = isWin ? "npx.cmd" : "npx";

  const hasBuildId = fs.existsSync(path.join(projectRoot, ".next", "BUILD_ID"));
  const nextCmd = hasBuildId ? "start" : "dev";
  log(`Using 'next ${nextCmd}'...`);

  const child = spawn(cmd, ["next", nextCmd, "-p", String(port)], {
    cwd: projectRoot,
    stdio: "ignore",
    shell: isWin,
    windowsHide: true,
    env: { ...process.env, PORT: String(port) },
  });

  return child;
}

async function launchElectron() {
  log("Launching Electron app...");
  const electronPath = require("electron");
  const env = { ...process.env };
  delete env.ELECTRON_RUN_AS_NODE;

  const electronChild = spawn(electronPath, [projectRoot], {
    cwd: projectRoot,
    stdio: "inherit",
    shell: false, // Native .exe binary: must be shell: false so paths with spaces are preserved
    env,
    windowsHide: false,
  });

  return new Promise((resolve) => {
    electronChild.on("close", (code) => {
      log(`Electron closed with code ${code}.`);
      resolve(code || 0);
    });
  });
}

async function main() {
  try {
    fs.writeFileSync(logFile, `--- Focura Desktop Launch at ${new Date().toISOString()} ---\n`);
    serverProcess = await startServer();
    if (serverProcess) {
      log("Waiting for Next.js server to be ready on port 3000...");
      const ok = await waitForServer(port);
      log(`Server readiness: ${ok}`);
    }

    const exitCode = await launchElectron();

    if (serverProcess && serverProcess.pid) {
      log("Cleaning up background Next.js server...");
      try {
        if (process.platform === "win32") {
          spawn("taskkill.exe", ["/pid", String(serverProcess.pid), "/f", "/t"], {
            shell: true,
            windowsHide: true,
          });
        } else {
          serverProcess.kill("SIGTERM");
        }
      } catch {}
    }

    process.exit(exitCode);
  } catch (err) {
    log(`FATAL ERROR: ${err?.stack || err}`);
    if (serverProcess && serverProcess.pid) {
      try { serverProcess.kill(); } catch {}
    }
    process.exit(1);
  }
}

main();
