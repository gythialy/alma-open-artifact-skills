# Alma skills

Skills and artifact types for [Alma](https://alma.now/): an eight-step delivery pipeline from a rough brief to acceptance, the per-thread Open Artifact bridge it calls, and a `verify` type for evidence-backed acceptance.

The pipeline is stack-neutral. A project declares its `stack` (`mygo` / `compose` / `swiftui` / `web` / `mkdocs` / `none`) and its design `baseline` (`none` / `m3` / `hig`); the skill set does the rest. `FLOW.md` is the index, `STACKS.md` is the registry.

## What is inside

| Path                                            | Purpose                                                                                                                            |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `FLOW.md`                                       | The eight steps, track branches, the ledger, and the two explicit axes                                                             |
| `STACKS.md`                                     | Stack registry, the unknown-stack path, and the per-stack verification ladder                                                      |
| `skills/01-plan-breakdown/`                     | Brief → F-IDs with given/when/then, track and stack decision, flow ledger                                                          |
| `skills/02-plan-route/`                         | UI only: owner, platform, presentation route, light/dark pairing                                                                   |
| `skills/03-plan-contract/`                      | The single source of truth: `contract.json` and `scripts/contract.mjs` (emit / verify)                                             |
| `skills/04-plan-canvas/`                        | UI only: Open Artifact canvas; colors and sizes come from the contract                                                             |
| `skills/05-make-implement/`                     | Implement from the contract; no design value invented in code                                                                      |
| `skills/06-check-parity/`                       | Contract ↔ canvas ↔ code: per-stack L0/L1 assertions, golden files, exit codes, JSON schema, `go doc` surface                      |
| `skills/07-check-visual/`                       | UI only: screenshots as the fallback for judgement, never as the gate                                                              |
| `skills/08-keep-taste/`                         | Turn a design correction into a project rule or a global one, on approval                                                          |
| `skills/open-artifact/`                         | Personal wrapper that attaches the current Alma thread and injects session context into every CLI call                            |
| `skills/open-artifact/scripts/ensure-attach.mjs`| Idempotent, per-thread attach                                                                                                      |
| `skills/open-artifact/scripts/bridge.mjs`       | Harness bridge: `wake.deliver` → Alma thread                                                                                       |
| `skills/open-artifact/scripts/oa.mjs`           | The only entry point skills call: attach, then forward with the thread id                                                          |
| `artifact-types/verify/`                        | Acceptance artifact: approved vs built, claim ledger, Pass / Reject / Waive                                                        |
| `examples/verify/content.json`                  | Synthetic example, no real data                                                                                                    |

## Prerequisites

- Alma with the in-app browser and thread-scoped sessions.
- Node.js 18 or newer.
- The upstream Open Artifact skill and its local daemon:

```bash
alma skill install JimLiu/open-artifact
node ~/.agents/skills/open-artifact/scripts/open-artifact.mjs daemon ensure
```

Do not edit files under `~/.agents/skills/open-artifact/`; package updates overwrite them. This repo is the place for Alma-side adaptations.

## Install

```bash
cp -R skills/* ~/.config/alma/skills/
cp FLOW.md STACKS.md ~/.config/alma/
cp -R artifact-types/verify ~/.agents/artifact-types/
node ~/.config/alma/skills/open-artifact/scripts/oa.mjs status
```

See [install.md](docs/install.md) for verification, configuration, and uninstall steps.

## Versions

- `v0.1.0` — the Open Artifact wrapper, the design-quality gate, and the `verify` type. The blog post [Integrate Open Artifact with Alma](https://gythialy.github.io/) describes this snapshot.
- `main` — adds the eight-step pipeline. `open-artifact-design-quality` is replaced by `04-plan-canvas`.

## Verifying a UI change

The gate is not a screenshot. Each stack has its own query surface:

| stack     | L0 (semantics)                        | L1 (geometry)                      | screenshots          |
| --------- | ------------------------------------- | ---------------------------------- | -------------------- |
| `mygo`    | `tt.AccessAll()`, `tt.AccessByRole`   | `Bounds`, `Find`, `tt.Click` error | fallback and evidence |
| `compose` | Compose semantics, Robolectric        | `assert*` geometry                 | fallback             |
| `swiftui` | XCUITest identifiers                  | `accessibilityFrame`               | fallback             |
| `web`     | Playwright roles, axe-core            | `boundingBox`, `getComputedStyle`  | fallback             |

Templates for the first three live in `skills/06-check-parity/templates/`.

## License

See [LICENSE](LICENSE).
