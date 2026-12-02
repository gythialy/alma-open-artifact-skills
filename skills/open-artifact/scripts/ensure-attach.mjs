import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn, execFileSync } from "node:child_process";

const session = process.env.OPEN_ARTIFACT_SESSION || process.env.ALMA_THREAD_ID || process.argv[2];
if (!session)
  throw new Error("No Alma thread id; set ALMA_THREAD_ID or pass it as the first argument.");
const workspace = process.env.OPEN_ARTIFACT_WORKSPACE || process.cwd();
const home = path.join(os.homedir(), ".config", "alma", "open-artifact");
const runDir = path.join(home, "run");
const bridge = path.join(
  os.homedir(),
  ".config",
  "alma",
  "skills",
  "open-artifact",
  "scripts",
  "bridge.mjs",
);
const daemonFile = path.join(os.homedir(), ".agents", "open-artifact", "daemon.json");
const pidFile = path.join(runDir, `${session}.pid`);
const readyFile = path.join(runDir, `${session}.ready`);
const logFile = path.join(home, "bridge.log");

fs.mkdirSync(runDir, { recursive: true });

// Two callers can ask at once: the hook on thread activation and an oa.mjs
// command. Only one should spawn a bridge; the other returns as if it had.
const lockFile = path.join(runDir, `${session}.lock`);
for (let attempt = 0; ; attempt++) {
  try {
    fs.writeFileSync(lockFile, String(process.pid), { flag: "wx" });
    break;
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    let age = Infinity;
    try {
      age = Date.now() - fs.statSync(lockFile).mtimeMs;
    } catch {}
    // A lock older than 15s belongs to a caller that died holding it.
    if (age < 15000 || attempt > 3) {
      console.log(`Open Artifact attach already in progress for ${session}.`);
      process.exit(0);
    }
    fs.rmSync(lockFile, { force: true });
  }
}
process.on("exit", () => {
  try {
    fs.rmSync(lockFile, { force: true });
  } catch {}
});

function alive(pid) {
  if (!pid) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function attached(pid) {
  return alive(pid) && fs.existsSync(readyFile);
}

if (!fs.existsSync(daemonFile)) {
  execFileSync(
    "node",
    [
      path.join(os.homedir(), ".agents", "skills", "open-artifact", "scripts", "open-artifact.mjs"),
      "daemon",
      "ensure",
    ],
    {
      stdio: "inherit",
    },
  );
}

const oldPid = fs.existsSync(pidFile) ? Number(fs.readFileSync(pidFile, "utf8").trim()) : 0;
if (attached(oldPid)) {
  console.log(`Open Artifact already attached to ${session}.`);
  process.exit(0);
}

if (alive(oldPid)) {
  try {
    process.kill(oldPid, "SIGTERM");
  } catch {}
}

fs.rmSync(readyFile, { force: true });
const out = fs.openSync(logFile, "a");
const child = spawn(process.execPath, [bridge], {
  detached: true,
  stdio: ["ignore", out, out],
  env: {
    ...process.env,
    OPEN_ARTIFACT_HARNESS: "alma",
    OPEN_ARTIFACT_SESSION: session,
    OPEN_ARTIFACT_WORKSPACE: workspace,
  },
});
child.unref();
fs.closeSync(out);
fs.writeFileSync(pidFile, String(child.pid));

const deadline = Date.now() + 12000;
while (Date.now() < deadline) {
  if (fs.existsSync(readyFile) && alive(child.pid)) {
    console.log(`Open Artifact attached to ${session}.`);
    process.exit(0);
  }
  if (!alive(child.pid)) break;
  await new Promise((resolve) => setTimeout(resolve, 200));
}

console.error(`Open Artifact attach failed for ${session}; see ${logFile}`);
process.exit(1);
