# Alma Open Artifact skills

Open Artifact skills and artifact types for [Alma](https://alma.now/): a per-thread bridge that brings Artifact comments back to the right conversation, a design-quality gate, and a `verify` type for evidence-backed acceptance.

This repo contains only the Alma-side adaptation and the artifact types written for it. The upstream Open Artifact skill is installed separately and is not vendored here.

## What is inside

| Path                                             | Purpose                                                                                                                           |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| `skills/open-artifact/`                          | Personal wrapper that attaches the current Alma thread, loads the upstream skill, and injects session context into every CLI call |
| `skills/open-artifact/scripts/ensure-attach.mjs` | Idempotent, per-thread attach                                                                                                     |
| `skills/open-artifact/scripts/bridge.mjs`        | Harness bridge: `wake.deliver` → Alma thread                                                                                      |
| `skills/open-artifact-design-quality/`           | Design canvas quality gate: five-cell brief, paired themes, one snapshot pass                                                     |
| `artifact-types/verify/`                         | Acceptance artifact: approved vs built, claim ledger, Pass / Reject / Waive                                                       |
| `examples/verify/content.json`                   | Synthetic example, no real data                                                                                                   |

## Prerequisites

- Alma with the in-app browser and thread-scoped sessions.
- Node.js 18 or newer.
- The upstream Open Artifact skill and its local daemon:

```bash
alma skill install JimLiu/open-artifact
node ~/.agents/skills/open-artifact/scripts/open-artifact.mjs daemon ensure
```

Do not edit files under `~/.agents/skills/open-artifact/`; package updates overwrite them. This repo is the place for Alma-specific adaptations.

## Install

```bash
cp -R skills/open-artifact ~/.config/alma/skills/
cp -R skills/open-artifact-design-quality ~/.config/alma/skills/
cp -R artifact-types/verify ~/.agents/artifact-types/
node ~/.config/alma/skills/open-artifact/scripts/ensure-attach.mjs
```

See [install.md](docs/install.md) for verification, configuration, and uninstall steps.

## Configuration

The bridge talks to Alma's local API. It defaults to `http://127.0.0.1:23001`; override it when your Alma instance uses another port:

```bash
export ALMA_BASE="http://127.0.0.1:23001"
```

The Open Artifact daemon token is read at runtime from its own config. No token is stored in this repo.

## Verify at a glance

A `verify` artifact stores its content in `content.json`. Claims carry the exact command and raw output; `result` is written by the agent from evidence, while `verdict` belongs to the reviewer. See [the synthetic example](examples/verify/content.json) and the type's own [SKILL.md](artifact-types/verify/SKILL.md).

Architecture and message flow are in [architecture.md](docs/architecture.md).

## Workflow rules

Publish `verify` only after a built result exists. Keep `command`, `output`, `observed`, and `note` separate: `output` is verbatim stdout, `observed` may be derived only when its counting command is recorded, and `note` carries human judgment. For paired themes, ship one view pair per theme; cropped approved images must be labelled `OA snapshot crop` and hashed from the crop. Record repo/worktree/branch/base when acceptance work happens in a git worktree.

The SportEditor case that motivated these rules is summarized in [workflow lessons](docs/workflow-lessons.md).

## Checks

```bash
node --check skills/open-artifact/scripts/ensure-attach.mjs
node --check skills/open-artifact/scripts/bridge.mjs
node ~/.agents/skills/open-artifact/scripts/open-artifact.mjs types check verify
```

## License

MIT. See [LICENSE](LICENSE).
