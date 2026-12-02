import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const session = process.env.OPEN_ARTIFACT_SESSION;
const workspace = process.env.OPEN_ARTIFACT_WORKSPACE || process.cwd();
if (!session) throw new Error("OPEN_ARTIFACT_SESSION is required.");
const daemonFile = path.join(os.homedir(), ".agents", "open-artifact", "daemon.json");
const runDir = path.join(os.homedir(), ".config", "alma", "open-artifact", "run");
const pidFile = path.join(runDir, `${session}.pid`);
const readyFile = path.join(runDir, `${session}.ready`);
const almaBase = process.env.ALMA_BASE || "http://127.0.0.1:23001";
let state;
let ws = null;
let nextId = 1;
let attached = false;
let intentional = false;
let reconnectTimer = null;
let unavailable = 0;
const pending = new Map();
const delivered = new Set();

fs.mkdirSync(runDir, { recursive: true });
fs.writeFileSync(pidFile, String(process.pid));
fs.rmSync(readyFile, { force: true });

function send(method, params) {
  if (!ws || ws.readyState !== WebSocket.OPEN) throw new Error("disconnected");
  const id = `a${nextId++}`;
  ws.send(JSON.stringify({ jsonrpc: "2.0", id, method, params }));
  return id;
}

function call(method, params, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    try {
      const id = send(method, params);
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`${method} timed out`));
      }, timeoutMs);
      pending.set(id, { resolve, reject, timer });
    } catch (error) {
      reject(error);
    }
  });
}

function scheduleReconnect() {
  if (intentional || reconnectTimer) return;
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    void connect();
  }, 2000);
  reconnectTimer.unref?.();
}

function cleanupRegistration() {
  // Only our own pid file: a newer bridge may already have replaced it.
  try {
    if (fs.readFileSync(pidFile, "utf8").trim() === String(process.pid)) fs.rmSync(pidFile, { force: true });
  } catch {}
  fs.rmSync(readyFile, { force: true });
  const sessionsFile = path.join(os.homedir(), ".agents", "open-artifact", "sessions.json");
  try {
    const data = JSON.parse(fs.readFileSync(sessionsFile, "utf8"));
    const key = `alma:${session}`;
    if (data.sessions && data.sessions[key]) {
      delete data.sessions[key];
      fs.writeFileSync(sessionsFile, JSON.stringify(data, null, 2) + "\n");
    }
  } catch {}
}

async function deliver(message) {
  const text = typeof message?.text === "string" ? message.text : "";
  if (!text) return { status: "failed" };
  const key = `${message.artifactId || ""}\n${message.at || ""}\n${text}`;
  if (delivered.has(key)) return { status: "delivered" };
  const url = `${almaBase}/api/threads/${encodeURIComponent(session)}/send`;
  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
        signal: AbortSignal.timeout(5000),
      });
      const body = await response.json().catch(() => ({}));
      if (response.ok) {
        delivered.add(key);
        if (delivered.size > 200) delivered.delete(delivered.values().next().value);
        console.error(
          `[alma-oa] delivered ${message.artifactId || "wake"} to ${session}${body.steered ? " (steered)" : ""}`,
        );
        return { status: "delivered" };
      }
      if (response.status !== 409)
        throw new Error(`HTTP ${response.status}${body.error ? `: ${body.error}` : ""}`);
    } catch (error) {
      if (attempt === 5) {
        console.error(`[alma-oa] delivery failed: ${error.message}`);
        return { status: "failed" };
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  return { status: "failed" };
}

async function attachSession() {
  const caps = { agentName: "Alma", tools: "cli", wake: { resume: true, mode: "auto" } };
  const hello = await call("hello", {
    harness: "alma",
    token: state.token,
    protocols: { min: 1, max: 1 },
    caps,
    profile: {
      title: "Alma",
      agentName: "Alma",
      level: "L3",
      entry: "harness-api",
      wake: ["inbox"],
      wakesIdle: true,
      caps,
      policy: { artifacts: "workspace" },
    },
  });
  let title = session;
  try {
    const response = await fetch(`${almaBase}/api/threads/${encodeURIComponent(session)}`, {
      signal: AbortSignal.timeout(3000),
    });
    if (response.ok) title = (await response.json()).title || title;
  } catch {}
  const result = await call("session.attach", { session, workspace, title, status: "running" });
  attached = true;
  if (Array.isArray(result.inbox)) {
    for (const message of result.inbox) await deliver(message);
  }
  await call("session.rename", { session, workspace, title });
  fs.writeFileSync(readyFile, String(Date.now()));
  console.error(
    `[alma-oa] attached ${result.key}; protocol ${hello.protocol}; wake delivery enabled`,
  );
}

async function connect() {
  try {
    state = JSON.parse(fs.readFileSync(daemonFile, "utf8"));
    ws = new WebSocket(`${state.url.replace(/^http/, "ws")}/__harness`, ["open-artifact-harness"]);
    ws.addEventListener(
      "open",
      () => {
        void attachSession().catch((error) => {
          console.error(`[alma-oa] attach failed: ${error.message}`);
          ws?.close();
        });
      },
      { once: true },
    );
    ws.addEventListener("message", async (event) => {
      let message;
      try {
        message = JSON.parse(String(event.data));
      } catch {
        return;
      }
      if (!message || typeof message !== "object") return;
      if (message.id !== undefined && !message.method) {
        const item = pending.get(String(message.id));
        if (!item) return;
        pending.delete(String(message.id));
        clearTimeout(item.timer);
        if (message.error) item.reject(new Error(message.error.message || "RPC error"));
        else item.resolve(message.result ?? null);
        return;
      }
      if (message.method !== "wake.deliver") return;
      const result = await deliver(message.params || {});
      if (message.id !== undefined && ws?.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ jsonrpc: "2.0", id: message.id, result }));
      }
    });
    ws.addEventListener("close", () => {
      attached = false;
      fs.rmSync(readyFile, { force: true });
      for (const item of pending.values()) {
        clearTimeout(item.timer);
        item.reject(new Error("disconnected"));
      }
      pending.clear();
      scheduleReconnect();
    });
    ws.addEventListener("error", () => {
      try {
        ws?.close();
      } catch {}
    });
  } catch (error) {
    console.error(`[alma-oa] connect failed: ${error.message}`);
    scheduleReconnect();
  }
}

setInterval(async () => {
  if (attached) {
    let status = "idle";
    try {
      const response = await fetch(
        `${almaBase}/api/threads/${encodeURIComponent(session)}/run-status`,
        { signal: AbortSignal.timeout(3000) },
      );
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      status = (await response.json()).state === "running" ? "running" : "idle";
    } catch {}
    try {
      await call("session.status", { session, workspace, status }, 5000);
    } catch {}
  }

  try {
    const response = await fetch(`${almaBase}/api/threads/${encodeURIComponent(session)}`, {
      signal: AbortSignal.timeout(3000),
    });
    if (response.status === 404) {
      intentional = true;
      try {
        if (attached) await call("session.detach", { session, workspace }, 2000);
      } catch {}
      try {
        ws?.close(1000);
      } catch {}
      cleanupRegistration();
      setTimeout(() => process.exit(0), 100).unref();
      return;
    }
    unavailable = response.ok ? 0 : unavailable + 1;
  } catch {
    unavailable++;
  }
  if (unavailable >= 40) {
    intentional = true;
    try {
      if (attached) await call("session.detach", { session, workspace }, 2000);
    } catch {}
    try {
      ws?.close(1000);
    } catch {}
    cleanupRegistration();
    setTimeout(() => process.exit(0), 100).unref();
  }
}, 10000).unref();

process.on("SIGTERM", async () => {
  intentional = true;
  if (reconnectTimer) clearTimeout(reconnectTimer);
  try {
    if (attached) await call("session.detach", { session, workspace }, 2000);
  } catch {}
  try {
    ws?.close(1000);
  } catch {}
  fs.rmSync(readyFile, { force: true });
  cleanupRegistration();
  setTimeout(() => process.exit(0), 100).unref();
});
process.on("SIGHUP", () => {});

console.error(`[alma-oa] starting bridge for alma:${session}`);
await connect();
