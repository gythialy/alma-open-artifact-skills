---
name: 05-make-implement
description: "交付链第 5 步：按 contract.json 落实现。UI 读生成的主题与 token，CLI 读命令/退出码契约，lib 读导出面。不重新决定任何设计值，不发明平行色板。原 design-to-code。implement tokens compose mygo css cli api"
allowed-tools:
  - Read
  - Glob
  - Grep
  - Edit
  - Write
  - Bash
  - Skill
---

# 05 · Make Implement

只做翻译，不做决定。**所有值来自契约；契约里没有的，回去补契约，不要在代码里临场发挥。**

## 位置

- 上游：`03-plan-contract`（契约）、`04-plan-canvas`（仅 ui，用来对照观感，不抄值）。
- 下游：`06-check-parity`（必须跑）、`07-check-visual`（仅 ui）。
- 技术栈规则：按契约的 `stackSkills` 加载官方 skill（MyGo → `mygo-usage` / `mygo-components`；Go 代码改动看 `use-modern-go`）。

## 提示词模板（直接复制）

```text
调用 05-make-implement
契约: docs/design/contract.json
stack: <契约里已声明，例如 mygo；不要替换成别的>
范围: <这一片要做完的 F-ID 或屏幕/命令>
不做: <明确排除的部分>
门禁: <make check / ./tools/ci/gates.sh / go test ./...>
```

`stack` 与契约不一致就停下：换栈是 `03` 改契约的事，不是实现期顺手换。

## 范围：先切再写

一次只吃一个可独立验收的切片：主题/导航、主界面/连接、设置/诊断、自适应+无障碍+测试。收到"把所有屏幕都实现了"就停下要切片。

## 唯一真源与读取顺序

1. `docs/design/contract.json`（含 `stack` / `stackSkills` / `baseline`）
2. 生成物：`docs/design/tokens.css`、`ui/contract_gen_test.go`（或该栈 `emit.custom` 的产物）
3. 项目现有 token 文件（`ui/theme.go`、`ui/theme/*.css`、`Color.kt`…）
4. `stackSkills` 指向的官方 skill（MyGo 必读）
5. `baseline` 声明的规范（只有 `m3`/`hig` 才有这一层）

两处来源冲突时停下问。**不许发明第三个值。**

## 写法按 stack 派发

先读契约的 `stack` 与 `stackSkills`。**登记过的栈先加载它的官方 skill**，下面只写"契约怎么落到这个栈"，不复制官方 API。

### mygo

- 先加载 `mygo-usage`、`mygo-components`，动效加载 `mygo-motion`；控件选型与布局按官方 skill 写。
- 本 skill 只负责三件事：主题值从契约的 `go` 符号读；新增 role 先改契约再 `emit`；组件里不许出现裸 hex / 裸 px / 裸 duration。
- 与官方 skill 冲突时以官方为准；确实要偏离的写进 `docs/design/` 例外。
- 桌面与窄窗分别看；键盘可达、焦点顺序要有。

### compose

- 颜色进 `Color.kt`，字阶进 `Type.kt`，圆角进 `Shapes.kt`，在 `Theme.kt` 里接 `colorScheme` / `typography` / `shapes`。
- 组件只读 `MaterialTheme.colorScheme` 等，不写裸 `Color(0xFF…)` 或未登记的 `sp`/`dp`。
- 只用稳定 API；`baseline: m3` 且你批准才用 Expressive，最多 2–3 处；动态色只在 API≥31 且用户开启时。
- 亮暗两套分别查对比度，跑 `:spotlessCheck` 或项目等价门禁。

### swiftui / 未登记栈（`nsgo` 等）

- 先看 `STACKS.md`：有没有官方 skill、有没有 `docs/design/stack-<id>.md` profile。两者都没有就**停下要**，不许把 MyGo/Compose 的写法套上去。
- 该栈的生成器走契约的 `emit.custom`（幂等脚本，读 `contract.json` 产出主题/断言文件），不要手写一份平行实现。
- 渲染证据方式也由 profile 定（截图工具、尺寸、主题切换），不要假定 `ui.NewTester` 存在。

### Go + 静态前端

- 用生成的 `tokens.css` 里的 `var(--…)`；组件里出现字面量 hex 就是 bug。
- 原生控件 + `:focus-visible`、`:disabled`、`aria-*`、`prefers-color-scheme`、`prefers-reduced-motion`、`forced-colors`。
- 触控 ≥44px（手机）/ ≥40px（web）；中文正文 25–40 字/行。

### CLI

- `usage`、flag 名、退出码**逐字**按契约；改一个字符就要先改契约并更新 golden。
- `--json` 输出按 `json.schema`；新增字段先改 schema 与样例。
- 帮助文本是 golden 文件，不是随手写的字符串。

### lib

- 契约里的 `symbols` 与 `errors` 是承诺：不删、不改签名、不改 sentinel 语义，除非契约先改并说明 semver。
- 新增导出项要同时进契约，否则 `06` 会红。

### MkDocs

- 复用 Material for MkDocs 变量，只加必要覆盖；`mkdocs build --strict` 用 CI 钉的 Python 版本。

## 实现态规格只能写代码真正拥有的东西

减少动效只删了一个自绘指示器，就只写那一个；不要写"所有动画都会到达终态"。每条边界都要有测试或渲染捕获能验。

## 验收

1. 项目自己的 format / lint / test（`make check` 或 CI 脚本）。
2. 契约生成物没被手改：`contract.mjs verify`。
3. `06-check-parity` 全绿：按 stack 跑 L0（语义）与 L1（几何）断言，见 06 的验证阶梯。
4. ui 只有在 L0/L1 判不了时才进 `07`：观感、栅格化、没有查询面的绘制。

## 审批门

1. 契约路径 + 这一片覆盖的 F-ID。
2. 会改的文件清单和为什么。
3. 例外：契约没覆盖但必须偏离的点，先提出来加进契约/例外表。
4. 门禁命令。
5. 停，等批准；改完先给 diff，不自行 commit。

## 交棒

```text
next: 06-check-parity
ledger: 填 05 行（artifact 写主要文件/PR）
```

## 不做

- 不重新决定颜色、字号、间距、组件、动效。
- 不手改生成文件。
- 不 commit / push / 建 PR（等 review）。
