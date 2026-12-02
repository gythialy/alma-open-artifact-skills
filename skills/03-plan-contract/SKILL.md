---
name: 03-plan-contract
description: "交付链第 3 步：把已批准的方向落成机器可校验的 contract.json —— UI 的 token/几何/状态、CLI 的命令/退出码/JSON、lib 的导出面。契约是唯一真源，画布和代码都从它生成；技术栈与设计语言都在这里显式记录。原 m3-platform-adapt。contract token mapping design system cli exit code api surface"
allowed-tools:
  - Read
  - Glob
  - Grep
  - Write
  - Edit
  - Bash
---

# 03 · Plan Contract

一步只做一件事：**把设计/接口变成文件**。之后的实现和验收只读这个文件，不再读对话、不再读画布、不再靠眼睛对齐。

## 位置

- 上游：`01` 的 §3/§4，或 `02` 的路由结论。
- 下游：`04-plan-canvas`（ui）、`05-make-implement`（全部）、`06-check-parity`（全部）。
- 契约位置：`docs/design/contract.json`；同仓库多 track 时用 `contract.<track>.json`。

## 提示词模板（直接复制）

```text
调用 03-plan-contract
track: ui | cli | lib | docs
stack: mygo | compose | swiftui | web | mkdocs | none | <未登记 id>
stackSkills: <该栈的官方 skill，例如 mygo-usage,mygo-components>
baseline: none | m3 | hig | <design-system id>
canvas: <open-artifact url | none>
approved: <已批准的方向 / 01 的 §3、§4 / 现有 token 文件>
exceptions: <已记录的例外 ID | 无>
```

`stack` 和 `baseline` 都必填。未登记的 `stack` 不猜：要么你给官方 skill，要么写 `stackProfile`；见 `~/.config/alma/STACKS.md`。

## 为什么是 JSON 不是 YAML

`scripts/contract.mjs` 要零依赖跑在任何仓库里（Node 没有内置 YAML 解析）。代价是没有注释，所以每个 token 组带一个 `why` 字段；`schema` 字段留版本号。

## 契约结构

### ui

```json
{
  "schema": 1,
  "track": "ui",
  "stack": "mygo",
  "stackSkills": ["mygo-usage", "mygo-components"],
  "baseline": "none",
  "canvas": { "url": "open-artifact://artifact/art_xxx", "dir": "~/artifacts/<name>", "hash": "sha256:<04 回填>" },
  "emit": { "css": "docs/design/tokens.css", "goTest": "ui/contract_gen_test.go", "goPackage": "ui" },
  "artboards": [{ "id": "panel-light", "size": [900, 420], "theme": "light" }],
  "tokens": {
    "surface":   { "light": "#f7f7f7", "dark": "#121212", "go": ["SurfaceLight", "SurfaceDark"] },
    "onSurface": { "light": "#1b1b1b", "dark": "#e6e6e6", "go": ["OnSurfaceLight", "OnSurfaceDark"] }
  },
  "geometry": { "rowHeight": { "value": 30, "go": "RowHeight" } },
  "typography": { "body": { "size": 13, "weight": 400, "lineHeight": 18 } },
  "states": ["off", "listening", "attached"],
  "contrast": { "pairs": [["onSurface", "surface", 4.5]] },
  "exceptions": ["E-9"]
}
```

规则：

- `stack` 必填，取 `STACKS.md` 登记过的 id；`stackSkills` 填该栈要加载的官方 skill（MyGo 必填 `mygo-usage` 等）。
- `emit` 三种产物，按栈选：`css`（任何能读 CSS 变量的栈）、`goTest`（Go 栈，读 `tokens[].go` 符号）、`custom`（别的栈自己写幂等生成命令，`06` 会在 verify 前跑它）。
- `tokens` 的每个 role **必须**同时有 `light` 和 `dark`。暗色是另设计一套，不是反相。
- `go` 是生成测试要读的实现符号；不填就只做 CSS，不做 Go 断言。
- `geometry` 只收整数（生成的 Go 断言按 `int` 比较）。
- `contrast.pairs` 写 `[前景 role, 背景 role, 最低比值]`，脚本按两套主题各算一次。
- 例外只写 ID，正文在 `docs/design/` 的例外表里，两边对不上就是漂移。

### cli

```json
{
  "schema": 1,
  "track": "cli",
  "stack": "none",
  "binary": "iecscope",
  "build": "go build -o build/iecscope .",
  "globalFlags": ["--help", "--version"],
  "commands": [
    {
      "name": "replay",
      "usage": "iecscope replay <capture> [--speed 1x]",
      "exit": { "ok": 0, "failure": 1, "usage": 2 },
      "help": "testdata/help/replay.txt",
      "json": { "schema": "testdata/schema/replay.json", "sample": "testdata/json/replay.json" },
      "stability": "stable"
    }
  ]
}
```

- `help` 是 golden 文本，`06` 跑 `--help` 与之逐字比。
- `exit` 是退出码矩阵，`06` 用无参/错参/正常三种调用各验一次。
- `json.schema` 是 `--json` 输出的结构契约，`06` 用内置子集校验器（type/required/properties/items/enum，无 `$ref`）。
- `stability` ∈ `stable` / `experimental`；改 `stable` 的 usage 或退出码 = 破坏性变更。

### lib

```json
{
  "schema": 1,
  "track": "lib",
  "stack": "none",
  "module": "github.com/gythialy/g60870",
  "packages": ["."],
  "apiGolden": "testdata/api.golden.txt",
  "symbols": [{ "name": "Connect", "kind": "func", "stability": "stable" }],
  "errors": ["ErrFileRefused"],
  "semver": "minor"
}
```

- `apiGolden` 由 `go doc -all <pkg>` 产出并入库，`06` 重新生成后 diff；任何导出面变化都要人确认。
- `symbols` 里的每个名字必须出现在 golden 里。
- `errors` 里的每个 sentinel 必须有对应变量且可被 `errors.Is` 命中。
- `semver` 写本次改动对版本号的影响：`none` / `patch` / `minor` / `major`。

### docs

```json
{ "schema": 1, "track": "docs", "stack": "mkdocs", "site": "mkdocs.yml", "nav": ["index.md"], "glossary": [] }
```

## 栈 → 写法

`stack` 决定技术写法，`baseline` 只决定语义层。**登记过的栈优先用它的官方 skill**；下表只写"契约怎么落到这个栈"，不复制官方 API。

| stack | 先加载 | 契约落点 | 硬规则 |
| ----- | ------ | -------- | ------ |
| `mygo` | `mygo-usage`、`mygo-components`、`mygo-motion`（按需） | `tokens[].go` 指向项目主题符号；`emit.goTest` 生成断言 | 不发明 MyGo 没有的控件名；与官方 skill 冲突时以官方为准；桌面与窄窗分别验；键盘可达 |
| `compose` | `android-cli`；`baseline: m3` 时加 `material-design-3-ui` | `Color.kt` / `Type.kt` / `Shapes.kt`，组件读 `MaterialTheme.*` | 只用稳定 API；Expressive 需批准，最多 2–3 处；动态色只在 API≥31 且用户开启时 |
| `swiftui` | 项目 profile（无官方 skill） | HIG 语义 + 项目 token | 先写 `docs/design/stack-swiftui.md` 再动代码 |
| `web` | `modern-web-guidance` | `emit.css` 直接消费 | 原生控件 + `:focus-visible` / `aria-*` / `prefers-color-scheme` / `prefers-reduced-motion` / `forced-colors` |
| `mkdocs` | Material for MkDocs 主题变量 | `emit.css` 进 extra CSS | 先读 `mkdocs.yml` 找路径 |
| 未登记（`nsgo`…） | 停 | `emit.custom` 或 `stackProfile` | **不许套用别的栈的规则**；见 `STACKS.md` |

`emit.custom` 是未登记栈的出口：写一个幂等脚本（读 `contract.json` → 生成该栈的主题/断言文件），命令填进契约，`06` 在 verify 前跑它。幂等是硬要求 —— 跑两遍结果必须一样。

组件里出现裸 hex、裸 `px`/`dp`/`sp`、裸 duration，就是漂移，不是"临时写法"。

## 双主题 token 契约

| Role | Light | Dark |
| ---- | ----- | ---- |
| `primary` | `…LightScheme.primary` | `…DarkScheme.primary` |
| `surface` | `…LightScheme.surface` | `…DarkScheme.surface` |
| `outline` | `…LightScheme.outline` | `…DarkScheme.outline` |
| `errorContainer` | `…LightScheme.errorContainer` | `…DarkScheme.errorContainer` |

## 表单与分组对齐（跨平台，无条件）

- 子标签和说明文字与父标签共用左边缘，除非平台规范明确要求层级缩进。
- 相邻分组只画一条分隔线：上一项底边框与下一组顶边框不得同时出现。
- 重复列表最后一项在下一组已有顶边框时不画底边框。
- 亮/暗两套、最小支持窗口宽度各验一次。

## 生成物：emit 幂等，verify 就是再 emit 一次再 diff

```bash
node ~/.config/alma/skills/03-plan-contract/scripts/contract.mjs emit   --contract docs/design/contract.json
node ~/.config/alma/skills/03-plan-contract/scripts/contract.mjs verify --contract docs/design/contract.json
```

- `emit` 写 `emit.css` 与 `emit.goTest`。**生成文件不许手改**，改值只改契约。
- `verify` 重新生成到内存，与磁盘逐字节比；不一致就列出第一个差异块并以 1 退出。
- 因此"画布和实现不一致"在 CI 就红，不需要谁去看。

## 审批门

1. track / **stack（登记过没有、加载哪些官方 skill）** / 基线（含"为什么不是 M3"）。
2. 契约路径 + 会生成的产物 + 会读它的实现符号。
3. 例外清单与理由；`baseline: none` 时说明沿用了哪套项目既有 token。
4. `06` 会跑的检查清单。
5. 停，等批准；批准后只写契约与生成物，不碰实现代码。

## 交棒

```text
next(track=ui):           04-plan-canvas
next(track=cli|lib|docs): 05-make-implement
ledger: 填 03 行（artifact 写契约路径）
```

## 不做

- 不写实现代码、不改组件、不提交。
- 不在契约里塞只有实现知道的细节（临时开关、调试常量）。
- 两处来源冲突时停下问，不许发明第三个值。
- 不替用户选栈，也不把 MyGo 当默认；未登记的栈不猜写法。
