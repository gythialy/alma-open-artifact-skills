#!/usr/bin/env node
// 包一层 upstream Open Artifact CLI：先确保当前 Alma 线程已 attach，再带
// harness/session 转发。直接调 upstream 会用一个未注册的 session，OA 页面
// 就显示「agent 不在线」——2026-12-01 15:39 就是这么掉的。
//
// 用法：node ~/.config/alma/skills/open-artifact/scripts/oa.mjs <cmd> [args...]
//   oa.mjs status                      # 当前线程是否已 attach
//   oa.mjs artifact '{"action":"list","scope":"mine"}'
//   oa.mjs open art_xxx
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const home = path.join(os.homedir(), ".config", "alma", "open-artifact");
const runDir = path.join(home, "run");
const session = process.env.OPEN_ARTIFACT_SESSION || process.env.ALMA_THREAD_ID;
const pidFile = session ? path.join(runDir, `${session}.pid`) : "";
const readyFile = session ? path.join(runDir, `${session}.ready`) : "";
const ensure = path.join(os.homedir(), ".config", "alma", "skills", "open-artifact", "scripts", "ensure-attach.mjs");
const upstream = path.join(os.homedir(), ".agents", "skills", "open-artifact", "scripts", "open-artifact.mjs");

function alive(pid) {
  if (!pid) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function attached() {
  if (!session || !fs.existsSync(pidFile) || !fs.existsSync(readyFile)) return false;
  return alive(Number(fs.readFileSync(pidFile, "utf8").trim()));
}

const [cmd, ...rest] = process.argv.slice(2);

if (!session) {
  console.error("oa: 缺少 ALMA_THREAD_ID / OPEN_ARTIFACT_SESSION，无法注册到 OA。");
  process.exit(2);
}

if (cmd === "status") {
  console.log(
    JSON.stringify(
      { session, attached: attached(), pidFile: pidFile.replace(os.homedir(), "~"), ready: fs.existsSync(readyFile) },
      null,
      2,
    ),
  );
  process.exit(attached() ? 0 : 1);
}

if (!cmd) {
  console.error("oa: 缺少子命令，例如 status / artifact / open / comments / data。");
  process.exit(2);
}

try {
  execFileSync(process.execPath, [ensure], {
    stdio: ["ignore", "ignore", "inherit"],
    env: { ...process.env, OPEN_ARTIFACT_SESSION: session },
  });
} catch {
  console.error("oa: ensure-attach 失败，见 ~/.config/alma/open-artifact/bridge.log");
  process.exit(1);
}

try {
  execFileSync(process.execPath, [upstream, cmd, ...rest], {
    stdio: "inherit",
    env: { ...process.env, OPEN_ARTIFACT_HARNESS: "alma", OPEN_ARTIFACT_SESSION: session },
  });
} catch (err) {
  process.exit(typeof err.status === "number" ? err.status : 1);
}
