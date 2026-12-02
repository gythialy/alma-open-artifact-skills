# Install and verify

## Install

1. Install the upstream Open Artifact skill:

   ```bash
   alma skill install JimLiu/open-artifact
   ```

2. Make sure its daemon can start:

   ```bash
   node ~/.agents/skills/open-artifact/scripts/open-artifact.mjs daemon ensure
   ```

3. Copy the Alma-side pieces from this repo:

   ```bash
   cp -R skills/* ~/.config/alma/skills/
   cp FLOW.md STACKS.md ~/.config/alma/
   cp -R artifact-types/verify ~/.agents/artifact-types/
   ```

4. Attach the current thread:

   ```bash
   node ~/.config/alma/skills/open-artifact/scripts/ensure-attach.mjs
   ```

   Expected output: `attached to <session>` or `already attached`.

## Attach on thread activation (optional)

With `~/.config/alma/hooks.json` in place, a thread attaches the moment it activates or is
created, so an artifact page never opens on "agent offline". Alma watches the file; no restart.

```json
{
  "hooks": {
    "thread.activated": [
      { "matcher": ".*", "hooks": [{ "command": "node ~/.config/alma/skills/open-artifact/scripts/hook-attach.mjs", "timeout": 5000 }] }
    ],
    "thread.created": [
      { "matcher": ".*", "hooks": [{ "command": "node ~/.config/alma/skills/open-artifact/scripts/hook-attach.mjs", "timeout": 5000 }] }
    ]
  }
}
```

The hook reads `{ hook, input: { threadId } }` from stdin and spawns `ensure-attach.mjs` detached,
so it never blocks the app. This does not survive Alma being unreachable for more than about
seven minutes: the bridge detaches itself then, and the next OA command or thread switch
re-attaches.

## Verify the session is wired

Run a read-only call through the wrapper, which attaches the thread and forwards
the session itself:

```bash
node ~/.config/alma/skills/open-artifact/scripts/oa.mjs status
node ~/.config/alma/skills/open-artifact/scripts/oa.mjs artifact '{"action":"list","scope":"all"}'
node ~/.config/alma/skills/open-artifact/scripts/oa.mjs types check verify
```

Do not call `~/.agents/skills/open-artifact/scripts/open-artifact.mjs` directly:
that registers no session, so the Artifact page reports the agent as offline and
comments have no recipient.

Then open an artifact page, leave a comment, and confirm it arrives in the Alma thread that owns the artifact. If two threads receive the same comment, check `OPEN_ARTIFACT_SESSION` and make sure the `*.ready` file is not left over from an old process.

## Runtime files

```text
~/.config/alma/open-artifact/run/
  <thread-id>.pid
  <thread-id>.ready
  bridge.log
```

These files are local state. They are not part of this repo.

## Configuration

| Variable                  | Default                  | Purpose                             |
| ------------------------- | ------------------------ | ----------------------------------- |
| `OPEN_ARTIFACT_SESSION`   | none, required           | Alma thread id                      |
| `OPEN_ARTIFACT_WORKSPACE` | current directory        | Workspace reported to the OA daemon |
| `ALMA_BASE`               | `http://127.0.0.1:23001` | Alma local API base URL             |

## Uninstall

1. Remove `~/.config/alma/skills/open-artifact/` and the pipeline skills you copied (`~/.config/alma/skills/0[1-8]-*/`), plus `~/.config/alma/FLOW.md` and `STACKS.md`.
2. Remove `~/.agents/artifact-types/verify/`.
3. Stop the per-thread bridge or let it exit when its thread is deleted.
4. Clean `~/.config/alma/open-artifact/` runtime state.
5. Remove `alma` harness/session registrations from Open Artifact only if nothing else uses them.

Do not delete unrelated artifact data; it does not belong to this integration.
