---
name: 06-check-parity
description: "交付链第 6 步：契约 ↔ 画布 ↔ 代码 三方一致检查。跑生成物幂等、token 值、几何、对比度、画布哈希、裸值扫描；CLI 跑 golden help、退出码矩阵、--json schema；lib 跑 go doc 导出面 diff 与 sentinel error。原 design-system-drift。parity drift token golden exit code api diff"
allowed-tools:
  - Read
  - Glob
  - Grep
  - Bash
---

# 06 · Check Parity

只报告，不改代码。这是"实现和设计稿不一致"唯一被机器挡住的地方。

## 位置

- 上游：`03-plan-contract`（契约）、`05-make-implement`（实现）。
- 下游：`07-check-visual`（ui 的人眼层）、`verify`（OA 台账）。
- 退出码非 0 就是漂移，不许口头解释成"可以接受"。

## 提示词模板（直接复制）

```text
调用 06-check-parity
契约: docs/design/contract.json
范围: <全部 | 只 token | 只 cli>
基线: <本次改动前的 commit，可选>
```

## 跑什么

```bash
# 1. 生成物幂等 + 对比度 + 画布哈希（03 的脚本）
node ~/.config/alma/skills/03-plan-contract/scripts/contract.mjs verify \
  --contract docs/design/contract.json

# 2. 本步的检查（裸值扫描 / CLI / lib / docs）
node ~/.config/alma/skills/06-check-parity/scripts/parity.mjs \
  --contract docs/design/contract.json
```

`06` 不重复 `03` 已经做的 token 值与对比度计算，只做**代码侧**和**契约侧对不上**的部分。

契约里写了 `emit.custom`（未登记栈，例如 `nsgo`）时，先跑它再 verify；它的幂等性这样验：

```bash
node 03-plan-contract/scripts/contract.mjs emit   # 跑一次 custom
git add -A -- docs/design ui 2>/dev/null; git diff --cached --exit-code   # 第二次不该有差异
```

不过就说明生成器不幂等，链条其余部分都会跟着抖。

## 检查矩阵

| track | 检查 | 失败含义 |
| ----- | ---- | -------- |
| ui | 生成物与契约逐字节一致 | 有人手改了生成文件，或改了契约没 `emit` |
| ui | 控件有名字 / 目标够大 / 不越界 / 不重叠 / 行顺序（`tt.AccessAll`） | 读屏念不出、点不中、被裁切、热区压在一起 |
| ui | `scan.include` 命中的文件里没有裸 hex / 裸 duration（`scan.allow` 除外） | 组件绕过了 token 层 |
| ui | 画布目录哈希等于 `canvas.hash` | 画了第二版没回填，或画布被手改 |
| ui | 对比度（亮暗各算）≥ `contrast.pairs` 的下限 | 配色不可读 |
| cli | `--help` 与 golden 逐字一致 | usage 漂移，或改了没更新 golden |
| cli | 探针退出码等于 `exit.*` | 错误处理契约被改 |
| cli | `--json` 样例符合 `json.schema` | 机器面结构变了 |
| cli | 每个 `commands[].help`/`json.*` 文件存在 | 契约指向不存在的证据 |
| lib | `go doc -all` 与 `api.golden` 一致 | 导出面变了（可能是破坏性） |
| lib | 契约里的 `symbols` 出现在 golden 里 | 承诺的 API 没实现 |
| lib | 每个 `errors` 可被 `errors.Is` 命中 | sentinel 语义丢失 |
| docs | `nav` 里的文件都存在 | 导航指向不存在的页 |

## 裸值扫描

契约里声明扫哪些文件，避免"我自己决定扫哪儿"：

```json
"scan": {
  "include": ["^ui/.*\\.go$"],
  "allow": ["^ui/theme\\.go$", "^ui/contract_gen_test\\.go$"]
}
```

命中 `#rrggbb` 或 `\b\d+ms\b` 就报 `文件:行:值`。例外要写进 `allow` 并说明原因，不要逐个口头放过。

## UI 验证阶梯（按 stack 走不同路径）

先问"这个 stack 能查什么"，再决定要不要截图。四级，**只有 L0/L1 是门禁**：

| 级 | 判什么 | 门禁 |
| -- | ------ | ---- |
| **L0 语义/结构** | 控件找得到、有名字、有角色、状态到得了辅助技术（checked / disabled / busy / invalid） | 是 |
| **L1 几何/布局** | 位置、尺寸、间距、顺序、不越界、不重叠、可点 | 是 |
| **L2 像素** | 只有栅格化本身（图标、圆角、阴影、图表、自绘） | 仅当它是契约 |
| **L3 截图** | 观感判断、交付证据、人工复核 | 否 |

### 每个 stack 的路径

| stack | L0 | L1 | L2（项目已有才用） | L3 只用于 |
| ----- | -- | -- | ------------------ | --------- |
| `mygo` | `tt.AccessAll()` / `AccessByRole` | `Bounds` / `Find` / `tt.Click` 返回 error | `golden.Match` 局部 + 容差 | 人工看观感、交付帧 |
| `compose` | Compose UI test 语义查询（`onNodeWithText`、`hasClickAction`）、Robolectric | `assertWidthIsEqualTo` / `assertPositionInRootIsEqualTo` / bounds 断言 | Paparazzi / Roborazzi | AVD / Preview 截图 |
| `swiftui` | XCUITest 查询（accessibility identifier、`isHittable`） | `accessibilityFrame` | swift-snapshot-testing | Simulator 截图 |
| `web` | Playwright `getByRole` + axe-core | `boundingBox()` + `getComputedStyle` | `toHaveScreenshot` 局部 + mask/maxDiffPixels | 整页截图（只给人看） |
| `mkdocs` / `docs` | `mkdocs build --strict` + 链接检查 | 不需要 | 不需要 | 不需要 |

栈不在表里：先按 `STACKS.md` 停一次，确认它的查询面；确认不了就记 `notVerified` + 原因，**不许静默降级成截图放行**。

L0/L1 的断言是**项目里的测试**（`go test` / `npx playwright test` / `./gradlew test`），由项目自己的门禁跑；`parity.mjs` 不代跑它们，只保证契约与生成物一致。这样断言跟着代码走，不跟着 agent 走。

### 什么时候才允许截图

只有三种情况值得用图：

1. 没有查询面的绘制：canvas / WebGL / 自绘控件 / 图表。
2. 字体与栅格化本身就是观感（标题、数字排版）。
3. 一次性人工判断，或跨进程取证。

拿截图当门禁必须先满足四条，否则它只是参考图：

- 裁到最小区域，不整页；
- 给容差（逐通道或 maxDiffPixels），不给零容差；
- 固定环境：字体、缩放、主题、窗口尺寸都写进命令；
- 记录生成命令与失败时的 `*.got.png` 位置。

### mygo 的具体断言（L0 + L1）

| 断言 | 读哪里 | 失败含义 |
| ---- | ------ | -------- |
| 控件有名字 | `tt.AccessAll()` 的 `Name` | 读屏念不出来（滚动外的控件也要有名字） |
| 目标够大 | `Bounds.W/H` vs `minTarget` | 点不中 |
| 不越界 | `Bounds` 对窗口尺寸 | 被裁切 |
| 不重叠 | 两两 `Bounds` 相交（排除包含关系） | 热区压在一起 |
| 行顺序 | 已知行标题 / 树项的 `Y` 单调递增 | 行被挪动 |
| 对齐 | 同组元素的 `X` 相等 | 标签列漂移 |
| 状态可读 | `AccessByRole(role, name)` 的 `Checked/Busy/Disabled/Invalid` | 状态只画了颜色 |
| 点得着 | `tt.Click(name)` 返回 error | 被遮住或没有可见面积 |

换开关重跑同一批断言，替代"亮暗两张图 + 窄窗一张图"：`tt.SetDark(true)`、`tt.SetSize(w,h)`、`tt.SetScale(2)`、`tt.SetPreferences(reducedMotion)`、`tt.SetDirection(rtl)`。动效与异步用 `tt.Advance` 的虚拟时钟，不 sleep。

两个实测坑：

- `u.SearchField` 的 `Bounds` 是**文本行**（约 15px 高），不是 34–40px 的外框；文本框只校验宽度，否则会假红。
- `Bounds` 为 0×0 的元素是滚到视口外的，跳过尺寸与重叠检查，但**名字仍要查**。

### 模板

- `templates/ui/layout_test.go.tpl` — mygo 的 L0+L1，落地过 iecscope 设置页（21 个控件）与 bid-forensics 五视图（0.11s）。
- `templates/web/verify.spec.ts` — Playwright 的角色查询 + `boundingBox` 断言 + axe。
- `templates/compose/VerifyTest.kt` — Compose 语义查询与几何断言的骨架。
- `swiftui` 暂无模板：用得少，真要用时按 XCUITest（identifier + `accessibilityFrame`）补一个，别临时改 L3。

截图是否符合上面的准入条件（裁小、容差、固定环境、记录命令）**没有脚本检查，靠 review**。所以用图时必须在报告里写清四条，让人一眼能判。

## CLI 探针

```json
"commands": [{
  "name": "replay",
  "usage": "iecscope replay <capture> [--speed 1x]",
  "exit": { "ok": 0, "failure": 1, "usage": 2 },
  "help": "testdata/help/replay.txt",
  "probes": [
    { "argv": [], "exit": 2, "why": "缺参数走 usage" },
    { "argv": ["--nope"], "exit": 2, "why": "未知 flag 走 usage" }
  ]
}]
```

探针只跑退出码，不跑真实业务；需要真实输入的放项目自己的集成测试。

## lib 的导出面

```bash
go doc -all . > /tmp/api.now.txt
diff -u testdata/api.golden.txt /tmp/api.now.txt
```

- golden 入库，变化必须人工确认后重生成；`go doc` 输出随 Go 版本变化，所以 `contract.json` 可写 `"goVersion": "1.27"`，版本不符时只警告不失败。
- 输出示例（golden）：

```text
func Connect(ctx context.Context, p Params) error
type Master struct { … }
```

## 报告格式

```text
spec/contract → code location → 契约值 → 实际值 → severity
```

`severity`：`breaks contract` / `visual mismatch` / `housekeeping`。结尾列出跑不了的检查和实际命令。

## 接进 CI

- 把两条命令塞进现有 lint job 的同一个 step；`make check` 里也可以加一个 `parity` 目标。
- 只在 `breaks contract` 失败时非 0；`visual mismatch` 交给 `07`。
- 新增检查必须先跑一遍全绿再加门禁，避免第一天就红。

## 审批门

1. 契约路径 + 本次要跑的检查子集。
2. 会不会生成/改写任何文件（默认只读；`go doc` 输出写 `/tmp`）。
3. 失败怎么定级、谁来修。
4. 停，等批准。

## 交棒

```text
next(track=ui):            07-check-visual
next(track=cli|lib|docs):  verify（OA 台账）或直接交付
ledger: 填 06 行（artifact 写报告路径/结论）
```

## 不做

- 不修代码。发现问题交回 `05`，另开一轮。
- 不把"跑不了"写成"通过"。
- 不用全文本模糊 diff 代替按名字比对。
