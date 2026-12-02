---
name: 01-plan-breakdown
description: "交付链第 1 步：把口述需求拆成可验收的原子清单（F-ID + given/when/then），并判定 track（ui/cli/lib/docs）与技术栈（mygo/nsgo/compose/web…）。产物是 docs/product/feature-breakdown.md 和 docs/product/flow.md 台账。用于开工前定范围、问 MVP 包含什么。不做设计、不替用户定栈、不写代码。原 feature-breakdown。product feature breakdown MVP scope track acceptance criteria"
allowed-tools:
  - Read
  - Glob
  - Grep
  - Write
  - Edit
---

# 01 · Plan Breakdown

链路入口。把"想做点什么"变成两份东西：一份能验收的功能清单，一份能看出走到第几步的台账。

## 位置

- 上游：用户口述、README、`docs/functional-baseline.md`、已有 `docs/design/`。
- 下游：`02-plan-route`（仅 ui）、`03-plan-contract`（全部 track）。
- 全局约定（门、台账、基线）见 `~/.config/alma/FLOW.md`，这里只写本步独有的。

## 提示词模板（直接复制）

```text
调用 01-plan-breakdown
目标: <一句话说清要做什么>
stack: <mygo | compose | swiftui | web | mkdocs | none>   # 技术框架，不确定写 unknown
stackSkills: <该栈要用的官方 skill，可留空由 03 补>
baseline: <none | m3 | hig | 设计系统 id>                  # 设计语言，默认 none
已有资料: <README / 设计稿 / issue / 无>
范围: <本次要做的 | 全部 MVP>
```

栈和设计语言**都要显式**，而且不要替用户选：`mygo` 不是默认，M3 也不是默认。判定依据看 `~/.config/alma/STACKS.md` 的"判定栈"表。

## 输入纪律

先读工作区已有的 brief、README、`docs/design/`、`docs/product/`。没有就只按用户描述拆。未知的写 `TBD`，不要替用户编行为、数据或平台。

## 拆解规则

- **原子功能** = 能独立演示、独立验收的一个行为。编号 `F1`、`F1.1`、`F2`…，ID 稳定不复用。
- 用户 brief 里每一句都要落到至少一个 F-ID；落不下的放 **Open questions**，不许静默丢弃。
- 每条写全：触发/输入 → 行为 → 输出或状态 → `given/when/then` 验收 → 优先级（`MVP`/`P1`/`P2`）→ 依赖。
- 用户可见能力与实现机制分开。存储、库、部署属于代码交接，不是功能。
- 每条覆盖非happy path：empty / loading / error / permission / boundary，确实无关的写 `N/A`。
- 粒度：要几块屏幕或几条独立测试才能演示的，拆；两条只能一起演示的，合。
- 优先级是切片不是愿望单：MVP 必须端到端可演示。

## track 判定（本步最关键的一个决定）

| 判据 | track |
| ---- | ----- |
| 有界面且本次要改界面（任一 UI 栈：mygo / nsgo / compose / swiftui / web） | `ui` |
| 有可执行入口 + 命令解析，产物是二进制 | `cli` |
| 没有可执行入口，产物是被 import 的包 | `lib` |
| 产物是站点/文档 | `docs` |
| 既有界面又有 CLI（常见） | 拆成多条记录，各自一份契约，不混一个 |

判定结果写进台账和输出契约的 §0。判定依据写一行（"有 `ui/` + `go tool mygo`"），别只写结论。

**栈要单独判定，不能从 track 推**：`track=ui` 只说明"有界面"，不代表用 MyGo。栈的候选与证据见 `~/.config/alma/STACKS.md`；判不出来就写 `unresolved`，留给 `03` 停一次问，不要默认 MyGo。

## 输出契约

批准后写 `docs/product/feature-breakdown.md`：

```markdown
# <Product> feature breakdown

## 0. Flow ledger
track: ui | cli | lib | docs
stack: mygo | compose | swiftui | web | mkdocs | none | unresolved
stackSkills: <官方 skill 名，逗号分隔>
baseline: none | m3 | hig | <id>

| stage | status | artifact | approved |
| ----- | ------ | -------- | -------- |
| 01 | done | feature-breakdown.md | <date> |
| 02 | pending | — | — |
…

## 1. Core scenarios
| Role | Job to be done | Success criterion |

## 2. Atomic features
### F1 <name> [MVP]
- Input/trigger:
- Behavior:
- Output/state:
- Acceptance: given … when … then …
- Depends on: F…
- Non-happy paths: empty / loading / error / permission / boundary (or N/A)

## 3. UI handoff → 02-plan-route
| Screen/flow | Feature IDs | States to cover |

## 4. Code handoff → 05-make-implement / plan-weave / gh stack
| Module/entity | Feature IDs | Interface boundary | Acceptance source | Priority |

## 5. Traceability
| F-ID | Screen | Component | Test | PR/task |
| ---- | ------ | --------- | ---- | ------- |

## Open questions
- …
```

§3 只列屏幕/流程与要覆盖的状态，**不选颜色、组件、动效** —— 那是 02/03 的事。§4 只写模块/实体边界和每条验收测试覆盖哪些 F-ID，不写任务。§5 保持 `TBD` 直到设计和任务存在，不许编 ID 凑表。

台账 `docs/product/flow.md` 单独一份时，内容就是 §0 那张表；已有 feature-breakdown 文件就放 §0，不新建。

## 审批门

1. **Gate 1（拆完，未落盘）**：把完整拆解贴回复里，含 track 判定与依据。
2. **Gate 2（批准后）**：只写 §0 + 功能清单 + 台账，然后停。
3. 平台只在"推不出来且会改变 §3"时才问。

## 交棒

```text
next(track=ui):      02-plan-route
next(track=cli|lib|docs): 03-plan-contract
ledger: 填 01 行，把 02/03 置 pending 或 N/A
```

## 不做

- 不做设计、不选组件、不写 token、不选技术栈。
- 不写代码、不提交、不建 PR。
- 不因为"有一块屏幕"就宣称功能覆盖 —— 用 F-ID 追到验收。
