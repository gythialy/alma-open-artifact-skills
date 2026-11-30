---
name: verify
description: >-
  Make a Verify acceptance page: approved design beside the built screen, a claim ledger where every conclusion carries its command and raw output, and Pass / Reject / Waive decisions that come back to the agent. Use after implementation, before review or release, when the decision has to be traceable to proof.
---

# Verify — usage guide

## What it is and when to use it

A Verify artifact is an acceptance gate, not a screenshot gallery. It puts the approved design next to the built result, turns each check into a claim with verifiable evidence, and lets the reviewer record a decision on the page. The decision comes back to the agent as a comment.

Use it when:

- an implementation needs to be judged against an approved design or an agreed spec;
- the judgment must survive later sessions, so it needs a file, not chat scrollback;
- the reviewer wants to point at a specific claim and have the agent fix that one thing.

Do not use it when:

- a single screenshot or a quick opinion answers the question — answer in the chat;
- the work is only a design draft — that is an OA `design` artifact;
- no built result exists yet. There is nothing to compare.

`visual-qa` stays the read-only reviewer that produces findings. Verify stores those findings as claims and collects the verdict. `design-router` routes "implementation acceptance / evidence ledger" requests here.

## Preflight gate

Before publishing a Verify artifact, all of these must be true:

- A runnable result exists: build, test, or rendered screen. No empty ledger for a future implementation.
- At least one real command has been run and its raw stdout is available.
- Implementation evidence exists: a test output, AVD/device screenshot, or simulator capture. Name what produced it.
- Image hashes are computed from the actual files in the artifact folder.
- The acceptance subject is traceable: repo, worktree path, branch, and base commit when the work lives in a git worktree. Do not describe a worktree as a new repository.

If any item is missing, write a plain progress report and come back after the built result exists.

## Prerequisites and how to call Open Artifact

The type is installed at user scope in `~/.agents/artifact-types/verify`. Build against the live server on port 4800. In Alma, attach the thread first so comments route back to this session:

```bash
node ~/.config/alma/skills/open-artifact/scripts/ensure-attach.mjs
oa() {
  OPEN_ARTIFACT_HARNESS=alma OPEN_ARTIFACT_SESSION="$ALMA_THREAD_ID" \
    node ~/.agents/skills/open-artifact/scripts/open-artifact.mjs "$@"
}
```

Use `oa artifact '<json>'` for artifact calls and `oa comments '<json>'` for comment calls. The same JSON arguments work with the `Artifact` / `ArtifactComments` tools when the app exposes them.

If you write files with your own tools, use the `root` path returned by `publish`. If the app restricts paths outside its workspace, pass the files through `artifact publish` with a `files` object instead.

## Create an artifact

```bash
oa artifact '{"action":"publish","type_url":"open-artifact://type/verify","title":"Time picker acceptance","location":"home"}'
```

The result gives `url`, `root` and `view_url`. Write `<root>/content.json`, then open `view_url` in the in-app browser. Never hand the reviewer a raw frame URL: the page needs the shell to inject the artifact, comments and user capabilities.

To revise an existing artifact, find it with `oa artifact '{"action":"list"}'` and edit that one. Read `content.json` and the comment threads again before writing — the reviewer may have saved verdicts in the page.

## `content.json` reference

### Top level

| Field           | Type                        | Meaning                                                          |
| --------------- | --------------------------- | ---------------------------------------------------------------- |
| `title`         | string                      | Short noun phrase used as the page and shell title               |
| `subject`       | string                      | What is being accepted, e.g. `Fermata · Settings / Skip periods` |
| `theme`         | `light` \| `dark` \| `both` | Display only; actual evidence lives in `views` and `claims`      |
| `updatedAt`     | ISO 8601 string             | Set by Save; you may write the initial value                     |
| `views[]`       | array                       | Evidence images, one card per entry                              |
| `claims[]`      | array                       | Ledger rows; one row per checkable requirement                   |
| `notVerified[]` | array                       | Things that could not be checked, with the reason                |

### `views[]`

| Field    | Meaning                                                                                                                     |
| -------- | --------------------------------------------------------------------------------------------------------------------------- |
| `role`   | `approved` (the design that was signed off) or `actual` (the built result)                                                  |
| `theme`  | `light`, `dark` or `both`                                                                                                   |
| `label`  | Card heading, e.g. `Approved · light`                                                                                       |
| `source` | Exact provenance: `OA snapshot`, `OA snapshot crop`, `AVD screenshot · Pixel 6a API 34`, `Xcode Simulator screenshot`, etc. |
| `image`  | Relative filename in the artifact folder, or a URL returned by `assets.upload`                                              |
| `sha256` | Hash of that image; get it with `shasum -a 256 <file>`                                                                      |
| `note`   | Optional state description, e.g. `Focus state`                                                                              |

### `claims[]`

| Field                                  | Meaning                                                                      |
| -------------------------------------- | ---------------------------------------------------------------------------- |
| `id`                                   | Stable short id (`c1`, `c2`). Comments stay anchored to it across revisions. |
| `theme`                                | `light`, `dark` or `both`; the page filter uses this                         |
| `text`                                 | The requirement in one sentence                                              |
| `requirement`                          | Expected value                                                               |
| `observed`                             | Measured value                                                               |
| `command`                              | The exact command you ran                                                    |
| `output`                               | Verbatim raw output; embedded newlines are fine                              |
| `result`                               | `pass`, `fail` or `not-verified` — your evidence-based conclusion            |
| `verdict`                              | `""`, `pass`, `reject` or `waive` — **reviewer-owned; leave empty**          |
| `verdictNote`, `verdictAt`, `reviewer` | Reviewer-owned; leave empty                                                  |

### `notVerified[]`

| Field  | Meaning                                                   |
| ------ | --------------------------------------------------------- |
| `text` | What could not be checked                                 |
| `why`  | Concrete blocker, e.g. `No screen reader on this machine` |

### Complete paired-theme example

```json
{
  "title": "Time picker acceptance",
  "subject": "Fermata · Settings / Skip periods",
  "theme": "both",
  "updatedAt": "2026-11-29T10:00:00Z",
  "views": [
    {
      "role": "approved",
      "theme": "light",
      "label": "Approved · light",
      "source": "OA snapshot",
      "image": "approved-light.png",
      "sha256": "replace-with-real-sha256",
      "note": "Focus state"
    },
    {
      "role": "actual",
      "theme": "light",
      "label": "Built · light",
      "source": "AVD screenshot · Pixel 6a API 34",
      "image": "actual-light.png",
      "sha256": "replace-with-real-sha256",
      "note": "Same state"
    },
    {
      "role": "approved",
      "theme": "dark",
      "label": "Approved · dark",
      "source": "OA snapshot",
      "image": "approved-dark.png",
      "sha256": "replace-with-real-sha256",
      "note": "Independently mapped dark scheme"
    },
    {
      "role": "actual",
      "theme": "dark",
      "label": "Built · dark",
      "source": "AVD screenshot · Pixel 6a API 34",
      "image": "actual-dark.png",
      "sha256": "replace-with-real-sha256",
      "note": "Same state"
    }
  ],
  "claims": [
    {
      "id": "c1",
      "theme": "both",
      "text": "Start and parent labels share the left edge",
      "requirement": "≤ 0.5pt",
      "observed": "0pt",
      "command": "go test ./internal/prefs -run TestGeometry",
      "output": "ok  \tapp/internal/prefs\t0.42s\nPASS",
      "result": "pass",
      "verdict": "",
      "verdictNote": "",
      "verdictAt": "",
      "reviewer": ""
    },
    {
      "id": "c2",
      "theme": "dark",
      "text": "Dark error text meets AA",
      "requirement": "≥ 4.5:1",
      "observed": "5.70:1",
      "command": "python3 contrast.py '#6cc5a8' '#202622'",
      "output": "ratio 5.70:1 · AA pass (normal text)",
      "result": "pass",
      "verdict": "",
      "verdictNote": "",
      "verdictAt": "",
      "reviewer": ""
    }
  ],
  "notVerified": [
    { "text": "Screen reader at 200% zoom", "why": "No screen reader on this machine" }
  ]
}
```

Replace every `replace-with-real-sha256` with the output of `shasum -a 256`. A missing or invented hash is a broken evidence chain.

## Evidence rules

- Keep four text classes separate:

```text
command = a command that can actually be run in the stated environment
output  = verbatim tool stdout, including every pass/fail line it printed
observed = measured or derived value; if derived, include the counting command
note     = human explanation, never pasted into output
```

- Do not use undefined aliases in `command`. If a wrapper such as `oa` is used in prose, expand it to the executable CLI command in the ledger.
- Never write "visually inspected", "looks correct", or "passed" into `output`. Put judgment in `note` or `verdictNote`.
- `result` is what you actually ran. `verdict` belongs to the reviewer. Never set or change a verdict yourself.
- A claim with `result: "pass"` must carry both `command` and `output`, with the output quoted verbatim. Never collapse it into the word "passed".
- If a check cannot be run, put it in `notVerified` with the concrete reason. Do not turn it into a pass or drop it silently.
- Design evidence is an Open Artifact snapshot only. Implementation evidence must name what produced it: AVD, Xcode Simulator, a device screenshot, or the real test command. DOM measurements and contrast scripts are numeric supplements, not image substitutes.
- For paired themes, ship one `approved` / `actual` view per theme and label each claim `light`, `dark` or `both`. Never derive one theme from the other.
- If light/dark approved images are cropped from the same OA page snapshot, label the source `OA snapshot crop` and hash the cropped file. Do not reuse the page hash and pretend the two theme cards are independent captures.
- Keep claim IDs stable across revisions. Changing `c1` to mean something else breaks anchored comments.
- A `fail` result is fine to record. It is evidence that the built result does not yet match, not a reason to hide the claim.

## Reviewer flow

The page shows a tally, then the view cards, then the ledger. The reviewer can:

- filter claims by `all / light / dark / both`;
- expand **原始证据** to read the command and raw output;
- choose 通过 / 驳回 / 豁免 for each claim — clicking the same button again clears the verdict;
- write a verdict note, which is saved with reviewer name and timestamp;
- press **评论这一条** to open a composer anchored to that row;
- press **保存判定** to write `content.json` back with an `ifMatch` guard;
- press **导出 JSON** to download the ledger;
- press **把判定发给 agent** to send the decisions back to the owning session.

The Save button refuses to overwrite a file that changed since the page loaded. That is intentional: if you must write from the agent side at the same time, re-read the file and merge.

## Agent loop after a verdict or comment

1. Comments arrive as `[Artifact comment sent to agent]` messages, or in the `messages` field of an OA call. Use `oa comments '{"action":"wait","timeout_ms":600000}'` when you need to wait.
2. Read the threads: `oa comments '{"action":"read","url":"<artifact url>"}'`.
3. Re-read `<root>/content.json`. The reviewer may have saved verdicts you have not seen.
4. Fix only what was rejected or commented on. Update the affected claim's `command`, `output`, `observed` and `result`. Leave the theme's other claims alone.
5. Reply in the same thread and resolve it: `oa comments '{"action":"reply","url":"<url>","thread_id":"<id>","text":"Fixed in commit …","resolve":true}'`.
6. Take a fresh snapshot for the affected theme and replace that evidence image and hash. Do not reuse the old image.
7. Never overwrite `verdict`, `verdictNote`, `verdictAt` or `reviewer`. Those are the reviewer's record.

## Verification before presenting

```bash
oa types check verify
oa artifact '{"action":"call","url":"<url>","name":"snapshot","args":{"width":1200,"height":900}}'
oa artifact '{"action":"call","url":"<url>","name":"snapshot","args":{"width":1200,"height":900,"scheme":"dark"}}'
oa artifact '{"action":"call","url":"<url>","name":"snapshot","args":{"width":390,"height":900}}'
```

- `types check verify` must report zero errors and zero warnings. Do it after any change to `index.html`, `artifact-type.json` or this file.
- Snapshot width must be 320–3840 and height 240–2160.
- Look at the snapshots for clipped text, missing images, empty first screen and lost theme colours. Report the evidence class honestly: OA snapshot for the page, numeric supplement for contrast numbers.
- A type artifact exposes only `info` and `snapshot` as artifact actions. There is no `check` action on the artifact itself.

## Troubleshooting

| Symptom                                      | Fix                                                                                                                              |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `unknown_action: verify has no action check` | Use `types check verify`; artifact actions are `info` and `snapshot`                                                             |
| Save says `此环境不能保存文件`               | You opened the inner frame URL. Open `view_url` in the in-app browser instead, so the shell injects capabilities                 |
| Save returns `conflict`                      | Someone edited `content.json`; re-read and merge before writing                                                                  |
| An image card is blank                       | The `image` path must be relative to the artifact root or an `assets.upload` URL; confirm the file exists and recompute the hash |
| A file path is rejected as `not_granted`     | Write it through `artifact publish` with a `files` object instead of your own file tools                                         |
| The verdict buttons do nothing               | Check that you opened `view_url` from the owning session; an unowned artifact cannot send comments back                          |

## Integration

- `design-router` routes implementation acceptance here. It files the request under the `verify` type and stops; the type's own instructions then drive the build.
- `visual-qa` produces the findings and hands them off as claims. It never sets verdicts and never patches source code.
- This type is personal, not a global rule. Do not add it to `MEMORY.md` or to external skills without explicit approval.
