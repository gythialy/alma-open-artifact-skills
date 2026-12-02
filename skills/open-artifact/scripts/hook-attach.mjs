#!/usr/bin/env node
// Alma hook: attach the thread that just became active, before the agent runs
// any OA command, so an artifact page never opens on "agent offline".
//
// Wired in ~/.config/alma/hooks.json:
//   thread.activated (and thread.created) → node hook-attach.mjs
//
// The hook payload arrives as JSON on stdin:
//   { hook: "thread.activated", input: { threadId, title, ... }, matcher: "" }
// This never blocks the app: attach runs detached, this process exits at once.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const ensure = path.join(os.homedir(), ".config", "alma", "skills", "open-artifact", "scripts", "ensure-attach.mjs");

let threadId = process.env.ALMA_THREAD_ID || "";
try {
  const payload = JSON.parse(fs.readFileSync(0, "utf8") || "{}");
  threadId = payload?.input?.threadId || payload?.input?.thread?.id || threadId;
} catch {}

if (!threadId) process.exit(0);

const child = spawn(process.execPath, [ensure], {
  detached: true,
  stdio: "ignore",
  env: {
    ...process.env,
    OPEN_ARTIFACT_SESSION: threadId,
    OPEN_ARTIFACT_WORKSPACE: process.env.OPEN_ARTIFACT_WORKSPACE || process.cwd(),
  },
});
child.unref();
process.exit(0);
