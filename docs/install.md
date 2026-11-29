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
   cp -R skills/open-artifact ~/.config/alma/skills/
   cp -R skills/open-artifact-design-quality ~/.config/alma/skills/
   cp -R artifact-types/verify ~/.agents/artifact-types/
   ```

4. Attach the current thread:

   ```bash
   node ~/.config/alma/skills/open-artifact/scripts/ensure-attach.mjs
   ```

   Expected output: `attached to <session>` or `already attached`.

## Verify the session is wired

Run a read-only call with the session variables set:

```bash
oa() {
  OPEN_ARTIFACT_HARNESS=alma OPEN_ARTIFACT_SESSION="$ALMA_THREAD_ID" \
    node ~/.agents/skills/open-artifact/scripts/open-artifact.mjs "$@"
}

oa artifact '{"action":"list","scope":"all"}'
oa types check verify
```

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

1. Remove `~/.config/alma/skills/open-artifact/` and `~/.config/alma/skills/open-artifact-design-quality/`.
2. Remove `~/.agents/artifact-types/verify/`.
3. Stop the per-thread bridge or let it exit when its thread is deleted.
4. Clean `~/.config/alma/open-artifact/` runtime state.
5. Remove `alma` harness/session registrations from Open Artifact only if nothing else uses them.

Do not delete unrelated artifact data; it does not belong to this integration.
