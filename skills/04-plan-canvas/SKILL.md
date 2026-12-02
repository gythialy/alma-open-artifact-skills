---
name: 04-plan-canvas
description: "交付链第 4 步（仅 track=ui）：把契约画成 Open Artifact 画布。颜色与尺寸从 contract.json 生成，不手写 hex；交付前只取一次 snapshot、只修一轮；画布定稿后把文件哈希回填契约。原 open-artifact-design-quality。open artifact design canvas mockup snapshot"
allowed-tools:
  - Read
  - Glob
  - Grep
  - Write
  - Edit
  - Bash
---

# 04 · Plan Canvas

画布是契约的可视化，不是第二份真源。**画布上的每个颜色和每个尺寸都必须能在 `contract.json` 里找到出处。**

## 位置

- 上游：`03-plan-contract` 的 `contract.json`（含 `canvas.url` 与 `canvas.dir`）。
- 下游：`05-make-implement`（读契约，不读画布）、`07-check-visual`（并排比对）。
- 呈现：只走 Open Artifact，走 `~/.config/alma/skills/open-artifact/scripts/oa.mjs`。

## 提示词模板（直接复制）

```text
调用 04-plan-canvas
契约: docs/design/contract.json
画布: <open-artifact url | 新建>
画板: <900×420 亮/暗 | 390×844 移动 | …>
方向: <一句能被命名的观感 + 它不是什么>
不做: <明确排除的方向>
```

## 硬规则：设计稿只走 Open Artifact

- 适用：design 画布、mockup、UI 原型、slides、page 视觉稿、数据看板、motion film。
- 不适用：代码预览、HTML/React/Mermaid/SVG 片段、Compose/AVD 截图。这些可以用内置 Preview，但不得冒充设计稿。
- 临时 HTML、聊天里渲染的画布、DOM 量测结果都只是草稿或补充证据，**不能称为 snapshot**。
- OA 没装或 CLI 失败才停下说明，不许静默降级。
- 画板目录约定：`canvas.json` 与画板必须放在 `project/` 子目录，放根目录会渲染成空画布。

## App 风格渲染边界

- 画板比例跟 `stack` 走：移动栈（`compose` / `swiftui`）固定 390×844；桌面栈（`mygo` / `nsgo` / `web`）按契约 `artboards[].size` 画窗口比例，不要套手机框。
- Android 稿用平台原生组件的 HTML/CSS 表达（`baseline: m3` 才按 M3 role 写）；iOS 稿走 HIG 语义。
- 不画假状态栏、假键盘、假 9:41。设备圆角可以，系统 chrome 只留空间。
- 原生渲染证据只来自 Compose Preview / AVD / Simulator（或该栈 profile 指定的方式），标为实现验收，不叫设计稿。

## 落笔前：五格简报

先写出来（几句就够），再动文件。只有 3 格是别人的信息时，说明你在凭空设计。

1. **主体**：谁看、什么场合、解决哪一个具体问题。
2. **方向**：一个能被命名的观感（"暖调编辑体" / "密集数据优先" / "冷峻工业"），加一句**它不是什么**。
3. **字阶**：3–5 级，写出 px 值。
4. **颜色**：从契约取；契约没有就先回 03 补，不在画布里现编。
5. **记忆点**：读者会记住的那一个东西。

## 颜色与尺寸只有一个来源

```bash
node ~/.config/alma/skills/03-plan-contract/scripts/contract.mjs emit --contract docs/design/contract.json
# 产出 docs/design/tokens.css → 拷进画布目录，画板里只写 var(--surface)
```

画板 CSS 里出现 `#rrggbb` 或裸 `px` 行高/列宽，就是漂移。生成后把 `tokens.css` 放进 `canvas.dir`，`03` 的 `verify` 会用 `canvas.hash` 盯住它。

## 何时用

- 任何 `open-artifact://type/{design|slides|page|data|motion}` 的创建或视觉改版。
- 用户说"再来一版""不好看""像 AI 生成的"。
- 用户要"出预览/设计稿/看效果"且交付物是视觉设计。

## 反 slop 清单

命中任何一条，在自评卡第 6 项记下来并说明为什么保留。

1. 标题下三张一模一样的卡，所有内容都装进卡片。
2. 奶油底 + 衬线大标题 + 陶土橙（除非 brief 本身就是餐饮/出版/手作）。
3. 每块同圆角 + 同软阴影；卡片左侧一道彩色竖条。
4. emoji 当图标或章节标记。
5. 满屏渐变、glow、mesh 网格（除非参考案例的核心就是它且用户点名）。
6. 每个标题上一行小字距大写 label；标题里某个词换个颜色。
7. 全部居中。
8. 没人问的大数字块；给非序列的东西编号。
9. 每段滚动淡入。
10. 假 UI 装饰：手机壳里的 9:41、假键盘。
11. 凑数的图表和统计。

## 硬指标（不满足是 bug，不是偏好）

- 字阶 ≤5 级；正文画布 ≥14px、手机 ≥15px。
- 行长 45–75 字符（中文 25–40）；行高 1.45–1.6。
- 正文对比度 ≥4.5:1；24px 以上大字与控件边界 ≥3:1；两套主题都算。
- 触控目标 ≥44px（手机）/ ≥40px（网页）；图标按钮给 `aria-label`。
- 溢出优先于截断；手机宽度不得横向滚动。
- 暗色是另设计一套，不是反相。

## 交付前：一次快照，只修一轮

- `check` 通过后，每块画板取**一次** snapshot：`oa.mjs` 的 `artifact call snapshot`。design 传 `width`/`height`，page 支持 `scheme`（亮暗各一张最省事）。
- 只看三件事：有没有东西被压住或被裁、首屏有没有莫名空白、颜色有没有消失。
- 发现就修**一轮**，然后停。第二次快照只在用户明确要求时取。
- 快照乱码/缺字体/缺主题变量 = "快照失败"，不是证据，也不许取第二张来凑。
- 不要读回自己写的文件当"检查"。

## 自评卡（交付前 6 行）

1. 层级：3 秒内能否看出这是什么、先看哪儿。
2. 节奏：间距是否出自同一个 step。
3. 字阶：≤5 级？有没有 13px/17px 这种"没决定"的字号。
4. 对比：最弱的文字写计算值，不写"估算"。
5. 边界：有没有溢出/截断/横向滚动；390px 还成立吗。
6. 差异：与上一版比哪个维度变了。

## 定稿：回填哈希

画布稳定后：

```bash
# 03 的 verify 会打印实际哈希；把它写回 contract.json 的 canvas.hash
node ~/.config/alma/skills/03-plan-contract/scripts/contract.mjs verify --contract docs/design/contract.json
```

每版把五格简报写成 `canvas.dir/project/DIRECTION.md`，一行标日期与版本。下一版先读它 —— 没有这份文件，跨会话就只剩默认组合。

## 审批门

1. 五格简报 + 画板清单（尺寸、主题、状态）。
2. 颜色来源：契约里哪些 token、有没有新增（新增要先回 03）。
3. 呈现路由 + 快照计划。
4. 停，等批准；然后建画板、取一次快照、回填哈希。

## 交棒

```text
next: 05-make-implement
ledger: 填 04 行（artifact 写 canvas url）
```

## 不做

- 不在画布里现编颜色/尺寸/字号。
- 不把内置预览、临时 HTML、DOM 量测叫 snapshot。
- 不取第二张快照来"证明"第一张没问题。
