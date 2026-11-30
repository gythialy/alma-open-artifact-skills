# Architecture

## Why a wrapper

The upstream Open Artifact skill is installed by a package manager and is overwritten on update. Alma-specific behavior therefore lives in a personal skill with the same name: `~/.config/alma/skills/open-artifact/`. Alma prefers it, and it delegates the actual artifact rules to the upstream `SKILL.md`.

```text
Alma skill (this repo)
  ├─ ensure-attach: idempotent per-thread attach
  ├─ load upstream SKILL.md as the source of truth
  └─ inject harness/session env vars into every CLI call

ensure-attach.mjs
  └─ start bridge.mjs for this thread when needed

bridge.mjs
  ├─ connect to the OA daemon harness WebSocket
  ├─ hello / session.attach / session.rename / session.status
  ├─ receive wake.deliver
  └─ POST the message to this Alma thread
```

## Message flow

1. An artifact page sends a comment with “Send to agent”.
2. The OA daemon emits `wake.deliver` to the `alma` harness.
3. `bridge.mjs` deduplicates by `artifactId + at + text`.
4. It posts the text to `${ALMA_BASE}/api/threads/<session>/send`.
5. Alma delivers it to that thread, and the owning agent handles it.

The bridge keeps a short delivered cache so a reconnect cannot replay the same message. It also checks thread liveness in its heartbeat: when the thread disappears, it detaches the OA session and exits rather than leaving a zombie bridge.

## Lifecycle

- One bridge per thread, keyed by `<thread-id>.pid` and `<thread-id>.ready` under `~/.config/alma/open-artifact/run/`.
- No LaunchAgent and no system-level supervisor.
- Reconnects automatically if the OA daemon restarts.
- Cleans its own session registration when the thread is gone.

## Verify type

`artifact-types/verify/` is a user-scoped OA type. It stores an acceptance ledger in `content.json`:

- `views[]` pairs an approved design with the built result; each view carries its source and sha256.
- `claims[]` records the requirement, the exact command, verbatim output, and an evidence-based `result`.
- `verdict`, `verdictNote`, `verdictAt` and `reviewer` are written only by the reviewer on the page.
- Evidence classes stay separate: OA snapshot / OA snapshot crop for approved design, AVD or simulator screenshot for implementation, contrast and DOM scripts only as numeric supplements.
- `command` must be executable, `output` must be verbatim stdout, and derived counts belong in `observed` with their counting command.
- When the built result comes from a git worktree, the ledger records repo, worktree path, branch, and base commit; a worktree is not a new repository.

“Send to agent” uses the same bridge as any other comment, so a rejected claim reaches the exact thread that built it. The agent fixes only the rejected claims, replies in the thread, and resolves it; it never overwrites the recorded verdict.

## Boundaries

- Do not vendor upstream OA files or edit them in place.
- Do not store daemon tokens, thread ids, workspace paths, or artifact data in this repo.
- Keep runtime files in the user's home directory, never in the repo.
- The `verify` type has only `info` and `snapshot` artifact actions; type validation is `open-artifact types check verify`.
