# Alma skills

Skills and artifact types for [Alma](https://alma.now/): an eight-step delivery pipeline from a rough brief to acceptance, the per-thread Open Artifact bridge it calls, and a `verify` type for evidence-backed acceptance.

The pipeline is **stack-neutral**. A project declares its technical `stack` and its design `baseline`; the skills do the rest. Nothing is assumed to be MyGo, and nothing is assumed to be Material Design 3.

- `FLOW.md` — the eight steps, track branches, ledger, and the two axes.
- `STACKS.md` — stack registry, the unknown-stack path, and the per-stack verification ladder.

## What is inside

| Path                                         | Purpose                                                                                     |
| -------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `FLOW.md`                                    | The eight steps, track branches, the ledger, the two explicit axes                           |
| `STACKS.md`                                  | Stack registry, unknown-stack handling, per-stack verification ladder                        |
| `skills/01-plan-breakdown/`                  | Brief → F-IDs with given/when/then; decides track and stack; opens the flow ledger           |
| `skills/02-plan-route/`                      | UI only: owner, platform, presentation route, light/dark pairing                             |
| `skills/03-plan-contract/`                   | The single source of truth: `contract.json` and `scripts/contract.mjs` (emit / verify)      |
| `skills/04-plan-canvas/`                     | UI only: Open Artifact canvas; colors and sizes come from the contract                      |
| `skills/05-make-implement/`                  | Implement from the contract; no design value is invented in code                            |
| `skills/06-check-parity/`                    | Contract ↔ canvas ↔ code: per-stack L0/L1 assertions, golden files, exit codes, JSON schema |
| `skills/07-check-visual/`                    | UI only: screenshots as a fallback for judgement, never as the gate                         |
| `skills/08-keep-taste/`                      | Turn a design correction into a project rule or a global one, on approval                   |
| `skills/oa-liveness/`                        | Runbook for "agent offline": diagnose, repair, and self-test the attach chain                |
| `skills/open-artifact/`                      | Personal wrapper that attaches the current Alma thread and injects session context          |
| `skills/open-artifact/scripts/oa.mjs`        | The only entry point: attach, then forward to the upstream CLI with the thread id           |
| `skills/open-artifact/scripts/hook-attach.mjs` | Alma hook: attach a thread the moment it activates                                       |
| `skills/open-artifact/scripts/ensure-attach.mjs` | Idempotent, per-thread attach                                                           |
| `skills/open-artifact/scripts/bridge.mjs`    | Harness bridge: `wake.deliver` → Alma thread                                                |
| `artifact-types/verify/`                     | Acceptance artifact: approved vs built, claim ledger, Pass / Reject / Waive                 |
| `examples/verify/content.json`               | Synthetic example, no real data                                                             |

Not vendored here: `material-design-3-ui` and `mygo-*` (installed separately, read-only),
`plan-weave` / `gh stack` (bundled with Alma or the toolchain), and the personal skills the
pipeline only names (`motion-audit`, `platform-design-reference`, `ui-ux-audit-and-redesign`,
`app-icon-concepts`, `use-modern-go`). The pipeline works without them; it stops and names the
missing one when a step actually needs it.

## Quick start

Install (below), then start at step 01 with a prompt like this:

```text
调用 01-plan-breakdown
目标: 给设置页加一个「Agent 访问」分组
stack: mygo
stackSkills: mygo-usage, mygo-components
baseline: none
已有资料: docs/design/token-mapping.md
范围: 本次只做分组本身
```

Step 01 returns F-IDs plus the track, and stops for approval before writing
`docs/product/feature-breakdown.md` and the flow ledger. Each later step does the same: one gate,
one artifact, one handoff. `FLOW.md` has the exact `next:` line for every branch.

## The eight steps

```text
ui:    01 → 02 → 03 → 04 → 05 → 06 → 07
cli:   01 → 03 → 05 → 06
lib:   01 → 03 → 05 → 06
docs:  01 → 03 → 05 → 06
```

`02`, `04` and `07` are `N/A` outside `ui`, and the ledger has to say so with a reason. Silent
skips are a process failure, not a shortcut.

Every step follows the same shape: **prompt template → what it does → one approval gate → a
`next:` handoff**. The gate always answers five things: track/stack, the single source of truth,
who is next (including `N/A`), how it will be verified, and then it stops.

## Two axes, both explicit

```json
{
  "stack": "mygo",
  "stackSkills": ["mygo-usage", "mygo-components"],
  "baseline": "none"
}
```

- **`stack`** is how the thing is written: `mygo`, `compose`, `swiftui`, `web`, `mkdocs`, `none`.
  Choose `mygo` and the official `mygo-*` skills are loaded first; this repo does not restate
  their API. An unregistered stack (say `nsgo`) stops the flow until there is an official skill
  or a project profile at `docs/design/stack-<id>.md`. No cross-stack rule borrowing.
- **`baseline`** is the design language: `none` (project tokens or the platform's native idiom),
  `m3`, `hig`, or a design-system id. Material Design 3 is not the default; it is loaded only
  when a project asks for it. `baseline: none` means there is no "deviation from M3" to justify.

The two are independent: `stack: mygo` + `baseline: none` is the common case;
`stack: mygo` + `baseline: m3` means "M3 semantics, MyGo expression".

## The contract is the source of truth

`docs/design/contract.json` holds what the implementation and the canvas both read. A UI contract
looks like this:

```json
{
  "schema": 1,
  "track": "ui",
  "stack": "mygo",
  "stackSkills": ["mygo-usage", "mygo-components"],
  "baseline": "none",
  "emit": { "css": "docs/design/tokens.css", "goTest": "ui/contract_gen_test.go", "goPackage": "ui" },
  "tokens": {
    "surface":   { "light": "#f7f7f7", "dark": "#121212", "go": ["SurfaceLight", "SurfaceDark"] },
    "onSurface": { "light": "#1b1b1b", "dark": "#e6e6e6", "go": ["OnSurfaceLight", "OnSurfaceDark"] }
  },
  "geometry": { "rowHeight": { "value": 30, "go": "RowHeight" } },
  "contrast": { "pairs": [["onSurface", "surface", 4.5]] },
  "scan": { "include": ["^ui/.*\\.go$"], "allow": ["^ui/theme\\.go$"] }
}
```

Dependency-free: `contract.mjs` runs on plain Node, in any repository.

```bash
# generate tokens.css and the Go contract test
node ~/.config/alma/skills/03-plan-contract/scripts/contract.mjs emit --contract docs/design/contract.json

# re-emit in memory and byte-compare, then check contrast and the canvas hash
node ~/.config/alma/skills/03-plan-contract/scripts/contract.mjs verify --contract docs/design/contract.json
```

`verify` is the whole trick: drift is impossible to hand-wave, because the check is "run the
generator again and diff". A changed token that was not re-emitted fails with a line number; a
canvas file edited without updating `canvas.hash` fails the same way.

`06-check-parity` adds the code-side checks:

```bash
node ~/.config/alma/skills/06-check-parity/scripts/parity.mjs --contract docs/design/contract.json
```

- `ui`: bare hex / duration literals outside the token layer
- `cli`: golden `--help` text, exit-code probes, `--json` sample against its schema
- `lib`: `go doc -all` golden diff, declared symbols, sentinel errors
- `docs`: navigation targets exist

## UI verification, per stack

The gate is not a screenshot. L0 and L1 are the gate; L2 is pixel comparison only when pixels are
the contract; L3 is a fallback and delivery evidence, never a gate.

| Level | What it judges                                                   | Gate |
| ----- | ---------------------------------------------------------------- | ---- |
| L0    | Controls reachable, named, role and state exposed to assistive tech | yes  |
| L1    | Position, size, spacing, order, no clipping, no overlap, clickable  | yes  |
| L2    | Raster-only things: icons, radii, shadows, charts, custom drawing   | only if contractual |
| L3    | Look and feel, delivery evidence, one-off human review              | no |

| stack     | L0                                   | L1                                  | screenshots           |
| --------- | ------------------------------------ | ----------------------------------- | --------------------- |
| `mygo`    | `tt.AccessAll()`, `tt.AccessByRole`  | `Bounds`, `Find`, `tt.Click` errors | fallback and evidence |
| `compose` | Compose semantics, Robolectric       | `assert*` geometry                  | fallback              |
| `swiftui` | XCUITest identifiers                 | `accessibilityFrame`                | fallback              |
| `web`     | Playwright roles, axe-core           | `boundingBox`, `getComputedStyle`   | fallback              |
| `mkdocs`  | `build --strict`, link check         | not applicable                      | not applicable        |

Templates: `skills/06-check-parity/templates/{ui,web,compose}/`. The `mygo` one is in production
use on two apps; `swiftui` has no template yet and gets one when a project needs it.

Screenshots may gate a merge only if they are cropped, tolerance-based, produced in a fixed
environment (font, scale, theme, size), and shipped with the command that made them. Otherwise
they are reference images. That rule is reviewed, not scripted.

## Prerequisites

- Alma with the in-app browser and thread-scoped sessions.
- Node.js 18 or newer.
- The upstream Open Artifact skill and its local daemon:

```bash
alma skill install JimLiu/open-artifact
node ~/.agents/skills/open-artifact/scripts/open-artifact.mjs daemon ensure
```

Do not edit files under `~/.agents/skills/open-artifact/`; package updates overwrite them. This
repo is the place for Alma-side adaptations.

## Install

```bash
cp -R skills/* ~/.config/alma/skills/
cp FLOW.md STACKS.md ~/.config/alma/
cp -R artifact-types/verify ~/.agents/artifact-types/
node ~/.config/alma/skills/open-artifact/scripts/oa.mjs status
```

Expected: `attached to <session>` or `already attached`. `status` attaches if needed, so it never reports "offline" without trying.

Optionally, attach a thread the moment it activates, so an artifact page never opens on "agent offline":

```bash
cat > ~/.config/alma/hooks.json <<'JSON'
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
JSON
```

See [install.md](docs/install.md) for verification, configuration, and uninstall steps.

## Repository layout

```text
FLOW.md              eight steps, tracks, ledger, the two axes
STACKS.md            stack registry and per-stack verification paths
skills/
  01…08/             the pipeline, one gate each
  open-artifact/     the Alma-side wrapper (SKILL.md + scripts/)
artifact-types/
  verify/            the acceptance artifact type
docs/                install, architecture, workflow lessons
examples/verify/     a synthetic verify ledger
```

## Versions

| Ref      | Contents                                                                 |
| -------- | ------------------------------------------------------------------------ |
| `v0.1.0` | The Open Artifact wrapper, the design-quality gate, and the `verify` type |
| `main`   | Adds the eight-step pipeline; `04-plan-canvas` replaces `open-artifact-design-quality` |

The post [把 Open Artifact 接进 Alma](https://gythialy.github.io/Integrate-Open-Artifact-with-Alma/)
describes `v0.1.0` and pins its file links to that tag. The pipeline itself is written up in
[从需求到验收](https://gythialy.github.io/Skill-Pipeline-from-Requirement-to-Acceptance/), which
tracks `main`.

## License

See [LICENSE](LICENSE).
