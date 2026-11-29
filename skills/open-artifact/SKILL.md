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

## Before any OA command

Run:

```bash
node ~/.config/alma/skills/open-artifact/scripts/ensure-attach.mjs
```

If it fails, stop and report the concrete error. Do not silently fall back to an unregistered session.

## Load the current upstream instructions

Read and follow the latest external skill:

```bash
cat ~/.agents/skills/open-artifact/SKILL.md
```

The upstream file is the source of truth for artifact format, authoring, checks, snapshots, comments, and sharing. This wrapper only adds the Alma session bridge.

## Session-aware OA commands

Prefix every `open-artifact.mjs` invocation with the current Alma thread so artifact ownership and comments route correctly:

```bash
OPEN_ARTIFACT_HARNESS=alma \
OPEN_ARTIFACT_SESSION="$ALMA_THREAD_ID" \
node ~/.agents/skills/open-artifact/scripts/open-artifact.mjs artifact '<json>'
```

Use the same environment for `comments` and `data` calls.

## Lifecycle

- The attach script starts one lightweight bridge process for the current thread.
- The bridge stays alive while the Alma thread exists, reconnects after OA daemon restarts, and exits when the thread is deleted or Alma is unavailable.
- No LaunchAgent or system supervisor is installed.
- If Alma is uninstalled, remove this personal skill and clean the OA `alma` harness/session registration; preserve unrelated artifact data.
