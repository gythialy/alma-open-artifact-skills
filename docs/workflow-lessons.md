# Workflow lessons

Rules distilled from a real requirement-to-acceptance run. They belong to the workflow around these OA skills; upstream Open Artifact behavior is unchanged.

## Verify after a built result

Do not create an empty `verify` ledger during requirement or design work. Use a plain report until a build, test, or rendered screen exists. The type's preflight gate must pass before publishing.

## Migration needs history as input

When a feature touches persisted settings or schema, collect `legacy key / old value → after migration → after reload → after explicit edit`. New-only tests can pass while upgrade behavior is broken.

## Concurrency needs interleaving tests

Generation ids, `bind/died`, async snapshots, and cached remote state need a deterministic test that injects the callback between validation and publication. Happy paths do not prove stale state cannot revive.

## Semantic tests are not visual proof

Robolectric / unit tests prove reachability. AVD / simulator screenshots prove rendering. For narrow or large-font targets, keep both and label the screenshot with px size, density, fontScale, theme, and state.

## Evidence text has four classes

```text
command = executable command
output  = verbatim tool stdout
observed = measured or derived value; include the counting command if derived
note     = human judgment
```

Never put "visually inspected" or "looks correct" into `output`.

## Approved images need independent hashes

When one OA page snapshot contains both light and dark artboards, crops are allowed. Label them `OA snapshot crop` and hash the crop itself. Do not reuse the page hash and call it two independent captures.

## Reduced motion must be a testable boundary

Say exactly which custom motion is suppressed. If the implementation only removes a checking spinner, do not write that every animation reaches a terminal state.

## Review roles stay read-only

Reviewers return a decision and evidence. The calling agent writes plan state and ledger fields. A review lane must not patch code, publish verdicts, or advance tasks by itself.

## Split large UI handoffs

Theme/navigation, home/connection, settings/diagnostics, and adaptive/accessibility plus tests are separate verifiable blocks. A single "implement all screens" block is too large and will stall.

## Worktree topology is metadata

When work happens in a git worktree, record repo, worktree path, branch, base commit, and `--git-common-dir`. A worktree is not a new repository.
