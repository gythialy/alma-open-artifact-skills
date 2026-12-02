# 技术栈注册表

`contract.json` 里的 `stack` 只能取这里登记过的 id；这里没有的走"未登记栈"流程，**不许套用别的栈的规则**。

技术栈和设计语言是**两个独立轴**：

```json
{
  "stack": "mygo",                 // 用什么框架写：mygo / nsgo / compose / swiftui / web / mkdocs / none
  "stackSkills": ["mygo-usage", "mygo-components", "mygo-motion"],
  "baseline": "none"               // 用什么设计语言：none / m3 / hig / <design-system id>
}
```

`stack: mygo` + `baseline: none` 是最常见的组合；`stack: mygo` + `baseline: m3` 表示"用 M3 语义，用 MyGo 表达"。两者互不替代。

## 已登记

| stack | 官方 skills（优先，按需加载） | 备注 |
| ----- | ----------------------------- | ---- |
| `mygo` | `mygo-usage`、`mygo-components`、`mygo-desktop`、`mygo-web`、`mygo-motion`、`mygo-drawing`、`mygo-native-modules`、`mygo-maintenance`、`mygo-automation` | 官方 skill 在 `~/.agents/skills/`，**只读不改**；我们的 skill 只写契约/流程，不复述它的 API |
| `compose` | `android-cli`、`android-profiler`、`agp-9-upgrade`（`material-design-3-ui` 仅 `baseline: m3` 时） | |
| `swiftui` | 无官方 skill → 需要项目内 profile | HIG 走 `platform-design-reference` |
| `web` | `modern-web-guidance`；选库看 `pick-ui-library`（`disable-model-invocation`，直接读 SKILL.md） | |
| `mkdocs` | 复用 Material for MkDocs 主题变量 | |
| `none` | 无（纯 CLI/lib/docs 或还没定） | |

## 每个栈的验证路径

门禁只认 L0（语义/结构）与 L1（几何/布局）；L2 仅当栅格化本身是契约；L3 截图是兜底与交付证据，不做门禁。细则在 `06-check-parity` 的"UI 验证阶梯"。

| stack | L0 | L1 | L2（已有才用） | L3 |
| ----- | -- | -- | -------------- | -- |
| `mygo` | `tt.AccessAll` / `AccessByRole` | `Bounds` / `Find` / `tt.Click` 的 error | `golden.Match` 局部 | 人工帧 |
| `compose` | Compose 语义查询 / Robolectric | `assert*` 几何断言 | Paparazzi / Roborazzi | AVD 截图 |
| `swiftui` | XCUITest + accessibility identifier | `accessibilityFrame` | swift-snapshot-testing | Simulator 截图（**模板待补**：用得少，真要用时再写） |
| `web` | Playwright `getByRole` + axe | `boundingBox` + `getComputedStyle` | `toHaveScreenshot` 局部 | 整页截图 |
| `mkdocs` | `build --strict` + 链接检查 | —（不做页面几何断言） | — | — |

模板：`06-check-parity/templates/{ui,web,compose}/`。`swiftui` 还没有模板，用到时按同一套 L0/L1 补一个。

## 未登记栈（如 `nsgo` 或以后的新框架）

1. `03-plan-contract` 在契约里写 `"stack": "<id>"`、`"stackProfile": "unresolved"`。
2. **停**，给两个选项，不要自己挑：
   - 用户提供官方文档 / 安装官方 skill → 装好后把 skill 名写进 `stackSkills`，`stackProfile` 改成 `"official"`；
   - 没有官方 skill → 在 `docs/design/stack-<id>.md` 写项目级 profile：组件清单、主题接入点（token 怎么落地）、渲染证据怎么取。`stackProfile` 写 `"project:docs/design/stack-<id>.md"`。
3. 在 profile 存在之前，`05-make-implement` 不写这个栈的 UI 代码。

## 判定栈（01 只提议，不代替你决定）

读仓库里的证据再提议，写进 `feature-breakdown.md` §0：

| 证据 | 提议 |
| ---- | ---- |
| `go.mod` 有 `tool github.com/egoist/mygo/cmd/mygo`、`ui/` 下有 MyGo 组件 | `mygo` |
| `build.gradle*` + `androidx.compose` | `compose` |
| `Package.swift` + `import SwiftUI` | `swiftui` |
| 只有 `cmd/` + flag/cobra，无 `ui/` | `none`（track=cli） |
| 无 main、导出包 | `none`（track=lib） |

提议不是决定：契约里必须由你确认后写死。栈换了（MyGo → nsgo）只改契约与 `stackSkills`，`01`–`08` 的流程不变。
