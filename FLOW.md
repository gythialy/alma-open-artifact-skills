# 交付链路 · 8 步

从"一句需求"到"验收过的实现"。每一步一个 skill，名字里带序号，序号就是顺序。

| # | skill | 干什么 | 产物 | ui | cli | lib | docs |
| - | ----- | ------ | ---- | -- | --- | --- | ---- |
| 01 | `01-plan-breakdown` | 场景 + F-ID + 判 track | `docs/product/feature-breakdown.md`、`docs/product/flow.md` | ✓ | ✓ | ✓ | ✓ |
| 02 | `02-plan-route` | 定 owner / 平台 / 呈现路由 / 亮暗成对 | 路由决定（不落文件） | ✓ | N/A | N/A | N/A |
| 03 | `03-plan-contract` | 唯一真源：token、几何、状态 / 命令、退出码 / 导出面 | `docs/design/contract.json` + 生成物 | ✓ | ✓ | ✓ | ✓ |
| 04 | `04-plan-canvas` | OA 画布，颜色/尺寸从契约取 | `open-artifact://artifact/…` | ✓ | N/A | N/A | N/A |
| 05 | `05-make-implement` | 从契约落代码 | 代码 + 测试 | ✓ | ✓ | ✓ | ✓ |
| 06 | `06-check-parity` | 契约 ↔ 画布 ↔ 代码 三方一致 + 按 stack 的 L0/L1 断言 / golden / 退出码 / schema / 导出面 | 报告 + CI 门 | ✓ | ✓ | ✓ | ✓ |
| 07 | `07-check-visual` | 截图兜底 + 与画布并排（只判观感） | OA verify 页 | ✓ | N/A | N/A | N/A |
| 08 | `08-keep-taste` | 纠正 → 规则定级 | `MEMORY.md` 或仓库 `docs/design/` | ✓ | ✓ | ✓ | ✓ |

技术栈登记（`mygo` / `compose` / `swiftui` / `web` / `mkdocs` / `none`，以及未登记栈怎么办）见 `~/.config/alma/STACKS.md`。

旁路 skill（不在链路上，按需调用）：`motion-audit`（动效）、`platform-design-reference`（平台参考）、`oa-liveness`（Open Artifact 在线排查）。

## 链路

```text
ui:    01 → 02 → 03 → 04 → 05 → 06 → 07
cli:   01 → 03 → 05 → 06
lib:   01 → 03 → 05 → 06
docs:  01 → 03 → 05 → 06
```

`02` / `04` / `07` 对 cli/lib/docs 是 **N/A**，必须在台账写 `N/A + 理由`。静默跳过算流程失败。

## 台账 `docs/product/flow.md`

由 01 建，之后每步改自己那一行。

| stage | status | artifact | approved |
| ----- | ------ | -------- | -------- |
| 01 | done | feature-breakdown.md | 2026-12-02 |
| 02 | N/A | track=cli，无界面 | — |
| 03 | in-review | docs/design/contract.json | — |

`status` ∈ `pending` / `in-review` / `done` / `N/A` / `blocked`。

## 三条硬规矩

1. **先出五格再动手**：① track/平台/owner 及理由 ② 唯一真源是哪个文件 ③ 交棒给谁（含 N/A 的步骤） ④ 验收用什么命令和证据 ⑤ 停。五格见各 skill 的"审批门"。
2. **唯一真源是 `contract.json`**：实现和验收都不许从画布、截图或对话里抄值。画布也是从契约生成的。
3. **跳过要留痕**：任何一步不适用，在台账写 `N/A + 理由`。

## 两个轴都必须显式声明：技术栈 + 设计语言

```json
{ "stack": "mygo", "stackSkills": ["mygo-usage", "mygo-components"], "baseline": "none" }
```

- **`stack` = 用什么框架写**，不是默认值。登记表在 `~/.config/alma/STACKS.md`：`mygo` / `compose` / `swiftui` / `web` / `mkdocs` / `none`。以后换 `nsgo` 只改契约与 `stackSkills`，流程不动。
- 选 `mygo` 时**优先用官方 skill**（`~/.agents/skills/mygo-*`，只读），我们的 skill 不复述它的 API。
- 未登记的栈：停止，等官方文档/官方 skill，或在 `docs/design/stack-<id>.md` 写项目 profile。**不许拿 MyGo/Compose 的规则套上去。**
- **`baseline` = 用什么设计语言**，默认 `none`（用项目已有 token/组件）。要 Material 语义就写 `baseline: m3`，才加载 `material-design-3-ui`；iOS 写 `hig`。没声明就不存在"偏离 M3 要写例外"。

两轴独立：`stack: mygo` + `baseline: none` 是常态，`stack: mygo` + `baseline: m3` 是"用 M3 语义、用 MyGo 表达"。

## 旧名 → 新名

| 旧 | 新 |
| -- | -- |
| `feature-breakdown` | `01-plan-breakdown` |
| `design-router` | `02-plan-route` |
| `m3-platform-adapt` | `03-plan-contract`（并入） |
| `open-artifact-design-quality` | `04-plan-canvas` |
| `design-to-code` | `05-make-implement` |
| `design-system-drift` | `06-check-parity`（并入） |
| `visual-qa` | `07-check-visual` |
| `global-taste` | `08-keep-taste` |

`material-design-3-ui`、`mygo-*`、`use-modern-go` 在 `~/.agents/skills/` 下，**不改名不改内容**，只在需要时引用。
