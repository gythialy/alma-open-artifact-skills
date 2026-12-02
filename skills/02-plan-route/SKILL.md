---
name: 02-plan-route
description: "交付链第 2 步（仅 track=ui）：给一个 UI/视觉请求选 owner、定平台与呈现路由、定亮暗成对策略，然后停下等批。M3 不是默认基线，只有 01/03 显式写 baseline: m3 才加载 material-design-3-ui。不写代码、不改文件。原 design-router。redesign ui screen component layout typography icon design system router"
allowed-tools:
  - Read
  - Glob
  - Grep
  - Skill
---

# 02 · Plan Route

只做一件事：**决定谁来干、按什么基线干、怎么呈现**，然后停。不改文件、不写记忆、不调设置。

## 位置

- 上游：`01-plan-breakdown` 的 §3（屏幕/流程 + 状态），或用户直接提的 UI 请求。
- 下游：`03-plan-contract`（出契约）→ `04-plan-canvas`（出画布）。
- track 不是 `ui` 就退出本步，回 `03-plan-contract`。

## 提示词模板（直接复制）

```text
调用 02-plan-route
请求: <改版 / 新界面 / 评审 / 配色 / 组件 / 图标 …>
stack: <mygo | compose | swiftui | web | mkdocs | <未登记 id>>   # 必填
stackSkills: <该栈的官方 skill，例如 mygo-usage,mygo-components>
baseline: <none | m3 | hig | 设计系统 id>                        # 必填，默认 none
现有资产: <已有画布 url / 已有 token 文件 / 无>
约束: <窗口尺寸 / 必须复用的组件 / 不做的事>
```

## 两个轴：栈和设计语言都不是默认值

- **`stack`（技术框架）必须显式**。`mygo` 只是登记过的一种，不是默认；以后可能是 `nsgo`。登记表与未登记栈的处理见 `~/.config/alma/STACKS.md`。
- 选了 `mygo` → **先加载官方 skill**（`mygo-usage`、`mygo-components`、`mygo-motion`…），它们的规则优先；我们的 skill 只补流程与契约，不复述 API。
- 未登记的栈（如 `nsgo`）→ 停：要么装官方 skill，要么在 `docs/design/stack-<id>.md` 写项目 profile。**不许把 MyGo/Compose 的写法套上去。**
- **`baseline`（设计语言）默认 `none`**：用项目已有 token 与组件，没有就按该栈的原生表达。
- 写 `baseline: m3` 才加载 `material-design-3-ui`，它拥有语义系统：IA、role、组件、状态、无障碍、动效。
- 写 `baseline: hig` 走 `platform-design-reference` 的 Apple HIG。
- 只有声明了基线之后，"偏离基线"才需要 `docs/design/` 里的例外记录。

`emil-design-eng` 已停用（`~/.agents/skills-disabled/`），`apple-design` 只在用户点名或基线无解时启用。

## 呈现契约：只走 Open Artifact

- 设计稿（画布、mockup、原型、slides、看板、motion film）只通过 OA 呈现，owner 是 `04-plan-canvas`。
- Alma 内置 HTML/React/Mermaid/SVG 只是代码预览，不得冒充 OA snapshot；临时 HTML、聊天里渲染的画布、DOM 量测都只是草稿。
- Compose/AVD/Simulator 截图是实现验收证据，不是设计稿。
- Android/iOS 稿是 OA 里的 app 风格画板，不是原生渲染。

## 亮暗成对

参考或产出含亮/暗两套时：同一 IA/组件/状态，颜色分别映射，禁止反相。每套各自一份 snapshot 与对比度证据，分开报。

## 路由表

| 请求 | owner | 备注 |
| ---- | ----- | ---- |
| 已批准方向 → 落成 token/几何/状态契约 | `03-plan-contract` | **本步之后一律先到这儿** |
| 画布 / mockup / 原型 / slides / 看板 / motion film | `04-plan-canvas` | 必须 OA 呈现，颜色尺寸从契约取 |
| 平台原生风格参考（M3 官方案例、HIG 图例） | `platform-design-reference` | 记来源与借用点；亮暗成对分析 |
| Material 3 / Material You / Compose 主题 | `material-design-3-ui` | 仅在 `baseline: m3` 时 |
| 大范围"看着不好看"、整站 UI/UX 审计 | `ui-ux-audit-and-redesign` | 重流程，先确认范围 |
| 单个屏幕/组件打磨、交互细节 | 本步 + `05-make-implement` | 不再单独路由到已停用的 `emil-design-eng` |
| Apple 手势/弹簧/半透明/字体 | `apple-design` | 只做 web 转译；原生 iOS 走 `platform-design-reference` |
| 截图评审、对比度、触控目标 | `07-check-visual` | 只读，给数字和证据级别 |
| 实现验收 + 证据台账 | `verify`（OA 类型） | 要有构建产物；verdict 由你点 |
| 动效/错峰/手势/"动太多了" | `motion-audit` | 四个子命令 |
| 应用图标/品牌标记 | `app-icon-concepts` | |
| 契约 ↔ 代码漂移 | `06-check-parity` | 只读 |
| 用户纠正了设计选择，要留规则 | `08-keep-taste` | 先提作用域，批准才写 |

## 审批门

1. track / **stack** / owner / 为什么是它；栈是否已登记，要加载哪些官方 skill。
2. 基线：`none`（项目既有或栈原生）还是显式 `m3` / `hig`，以及要应用的例外。
3. 呈现路由与亮暗策略。
4. 会碰哪些文件、跑什么验证。
5. 停，等明确批准。

只要意见或只读批评时，把问题交给 owner 的只读模式，不开实现通道。

## 交棒

```text
next: 03-plan-contract
ledger: 填 02 行（artifact 写路由结论一句话）
```

## 不做

- 不写代码、不改文件、不写记忆。
- 不替用户选 M3；没声明就按项目/平台原生。
- 路由表里没有的行，直接说"没有合适 owner"，问清平台和目标，不要拿 web/React skill 顶 Compose、MyGo 或文档站。
