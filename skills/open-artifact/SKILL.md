---
name: open-artifact
description: "Use automatically for every Open Artifact request before any other OA action. Ensures the current Alma thread is attached to Open Artifact, then follows the latest upstream Open Artifact skill. Use when the user asks to create, open, revise, comment on, export, or inspect an Open Artifact."
allowed-tools:
  - Read
  - Bash
  - Glob
  - Grep
---

# Open Artifact · Alma attach wrapper

This personal skill shadows the external `open-artifact` skill so the Alma bridge survives `npx` updates. Never edit the external skill directory.

## 铁律：只用包装脚本

```bash
node ~/.config/alma/skills/open-artifact/scripts/oa.mjs status          # 先确保 attach，再报告（失败 exit 1）
node ~/.config/alma/skills/open-artifact/scripts/oa.mjs artifact '<json>'
node ~/.config/alma/skills/open-artifact/scripts/oa.mjs open art_xxx
node ~/.config/alma/skills/open-artifact/scripts/oa.mjs comments '<json>'
```

`oa.mjs` 对**每个**子命令（含 `status`）都先跑 `ensure-attach`（幂等，已 attach 时直接返回），再带 `OPEN_ARTIFACT_HARNESS=alma` 和当前线程 id 转发给 upstream CLI。`status` 也 attach 是有意的：一个只报「没连上」却不去连的 status 会骗人。

装了 `hooks.json` 时，线程一激活就已经 attach；`status` 仍然值得跑，用来确认而不是用来触发。

**不要**直接调 `~/.agents/skills/open-artifact/scripts/open-artifact.mjs`。直接调不会注册 session，OA 页面就显示「agent 不在线」，页面上「发送给 agent」也没有收件人 —— 2026-12-01 15:39 就是这么掉的。attach 失败就停下报错（含 `~/.config/alma/open-artifact/bridge.log`），不要静默降级成未注册的 session。

## 归属

画板若由 CLI 建过（`owner` 形如 `cli:ws:…` 或 `dsh:session-…`），先归到当前线程，否则页面同样没有收件人：

```bash
oa.mjs artifact '{"action":"adopt","url":"open-artifact://artifact/art_xxx"}'
```

返回的 `owner` 应是 `alma:<当前 thread id>`。

## Load the current upstream instructions

Read and follow the latest external skill:

```bash
cat ~/.agents/skills/open-artifact/SKILL.md
```

The upstream file is the source of truth for artifact format, authoring, checks, snapshots, comments, and sharing. This wrapper only adds the Alma session bridge.

## Lifecycle

- The attach script starts one lightweight bridge process per Alma thread and records `run/<thread>.{pid,ready}`.
- The bridge stays alive while the Alma thread exists, reconnects after OA daemon restarts, and exits when the thread is deleted or Alma is unavailable.
- No LaunchAgent or system supervisor is installed (user's 2026-11-29 decision).
- A bridge for an older thread does not cover a new one: every new thread needs its own attach, which is why `oa.mjs` attaches on every call.
- If Alma is uninstalled, remove this personal skill and clean the OA `alma` harness/session registration; preserve unrelated artifact data.
