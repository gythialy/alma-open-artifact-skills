---
name: open-artifact-design-quality
description: "Open Artifact 的设计门禁：做 design 画布 / slides / page / data 看板 / motion 之前定方向与字阶，避开 AI slop，交付前用一次 snapshot 自检并只修一轮。Use before creating or restyling any Open Artifact visual artifact (design canvas, mockup, UI 原型, landing page, slide deck, dashboard, animated film), and whenever an artifact looks generic, converged, or needs another iteration."
---

# Open Artifact 设计门禁

补的是内置类型缺的两步：**落笔前定方向**、**交付前看一眼**。本技能不重复格式规范（那些在各自类型的 SKILL.md 里），只补判断与自检。

## 硬规则：设计稿只走 Open Artifact

用户 2026-11-28 明确：后续所有设计稿的呈现都通过 Open Artifact 展示。

- 适用对象：design 画布、mockup、UI 原型、slides、page 视觉稿、data 看板、motion film。
- 不适用对象：代码预览、HTML/React/Mermaid/SVG/Code 片段、Compose/AVD 截图。这些可以用 Alma 内置 Preview 或真机工具，但不得冒充设计稿交付。
- 临时 HTML、聊天里直接渲染的画布、DOM 量测结果都只是草稿或补充证据。**不能称为 Open Artifact snapshot**，也不能作为设计稿的最终呈现。
- OA 已安装启用。MCP 工具列表没有 `Artifact` 不代表不能用；CLI 是有效通道：

```bash
node ~/.agents/skills/open-artifact/scripts/open-artifact.mjs artifact '{"action":"list","scope":"types"}'
node ~/.agents/skills/open-artifact/scripts/open-artifact.mjs artifact '<json>'
```

只有 CLI 也失败时才停下说明；不要因为工具列表里没有 Artifact 就静默降级。

## App 风格渲染边界

OA design 能渲染 **app 风格画板**，不是原生 app runtime。

- Android app 稿：固定 390×844 画板、M3 role/component 的 HTML/CSS 表达、可点击链接/事件、OA snapshot。
- iOS app 稿：固定 390×844 画板、HIG/SwiftUI 组件语义、可点击链接/事件、OA snapshot。
- 不要画假状态栏或假键盘；系统 chrome 只留空间，不伪造。设备圆角可以，假 9:41 不行。
- 真实原生渲染证据只来自 Compose Preview / AVD / Xcode Simulator，标注为实现验收，不叫设计稿。
- 平台风格与案例来源走 `platform-design-reference`：Android 用 M3 + 官方样例，iOS 用 HIG；参考来源放开放宽，但必须写来源和借用点。
- 参考案例含亮/暗模式时，关键屏幕必须成对交付（light/dark artboards 或可切换原型）；共用布局/组件/状态，颜色分别映射，禁止反相。每块画板仍只取一次 OA snapshot，证据按主题分开报。
- 如果一次 page snapshot 里同时含亮/暗画板，可以从**同一张 snapshot** 裁出 light/dark approved 图；source 写 `OA snapshot crop`，sha256 用裁图后的真实 hash。不要把裁图标成新 snapshot，也不要用同一个 hash 假装两套主题证据。

## 何时用

- 任何 `open-artifact://type/{design|slides|page|data|motion}` 的创建或视觉改版。
- 用户说"再来一版""不好看""像 AI 生成的""太一般"时。
- 用户要求"出预览 / 出设计稿 / 看效果"且交付物是视觉设计时。

## 一、落笔前：五格简报

先写出来（回复里，几句就够），再动文件。五格里只有 3 格是别人的信息时，说明你在凭空设计。

1. **主体**：谁看、在什么场合用、要解决哪一个具体问题。
2. **方向**：一个能被命名的观感（"暖调编辑体" / "密集数据优先" / "冷峻工业" / "玩具感"），加一句**它不是什么**。
3. **字阶**：3–5 级，写出 px 值；Display 与 Text 各用哪一族。
4. **颜色**：一个 ground + 0–2 个 accent（oklch 同 chroma 同 lightness、变 hue），或引用已装设计系统。
5. **记忆点**：读者会记住的那一个东西（一个数字、一处反差、一个版式决定）。

用户改这五行比改 HTML 便宜一个数量级，所以先给。

## 二、先取上下文，再动手

固定顺序：**用户原话 → 已装设计系统 → 仓库真实样式 → 允许的参考案例 → 上一版画布 → 最后才是自己拍**。

- 有设计系统：`open-artifact list` 查，有就装（design/slides 的"安装设计系统"是 MUST，不做的话颜色/文字样式面板是空 hex）。
- 有真实样式（`ui/*.css`、`docs/design/tokens.json` 这类）：拷过来、只写类名与 `var(--…)`，不要重画一套近似的。近似一套 = 下次还得同步。
- 做到第三版：先读上一版的 `project/canvas.json` 与 artboard，不要凭记忆重建。
- **参考来源放开放宽**：品牌截图、Dribbble 整稿、官方插画/图标、Material 官方案例、Apple HIG 图例都可以借。记录来源和借用点，把借来的结构/比例/风格 DNA 转成项目 token 与组件语义；不要把参考图当验收证据。
- 没有任何上下文时的兜底：按第一格的"主体的世界"选字体与配色（材料、术语、单位、书写习惯），而不是选"通用好看"。

## 三、反 slop 清单

命中任何一条，就在自评卡第 6 项记下来并说明为什么保留。

1. 标题下三张一模一样的卡；所有内容都装进卡片。
2. 奶油底 + 衬线大标题 + 陶土橙（除非 brief 本身是餐饮/出版/手作）。
3. 每块同圆角 + 同软阴影；卡片左侧一道彩色竖条。
4. emoji 当图标或章节标记。
5. 满屏渐变、glow 光晕、mesh 网格（除非参考案例的核心就是它，且用户点名要）。
6. 每个标题上一行小字距大写 label；标题里某个词换个颜色。
7. 全部居中。
8. 没人问的大数字块；给非序列的东西编号。
9. 每段滚动淡入。
10. 假 UI 装饰：手机壳里画 9:41 状态栏、画一个假键盘。
11. 凑数的图表和统计（data 类型尤其）。

**字体**：Inter + Space Grotesk 是"安全但不加分"的兜底，不是推荐——design-system 的规范把 Inter 列为过用字体，两处规范在此冲突，按 brief 裁决：真实品牌/仓库字体 > 有性格的 Google 字体对 > Inter 兜底。同一项目的第二版，至少换掉字体或换掉 ground 之一。

## 四、硬指标

不满足就是 bug，不是审美偏好：

- 字阶 ≤5 级；正文画布 ≥14px、手机 ≥15px、印刷正文 ≥12pt。
- 行长 45–75 字符（中文 25–40）；行高 1.45–1.6。
- 正文对比度 ≥4.5:1；24px 以上大字与控件边界 ≥3:1。**浅灰说明文字最常翻车**，两套主题都要算，不是只算亮色。
- 触控目标 ≥44px（手机）/ ≥40px（网页）；图标按钮给 `aria-label`。
- 溢出优先于截断：宁可高也不要被裁；手机宽度必须能读、不能横向滚动。
- 暗色是"另设计一套"，不是把亮色反相。

## 五、交付前：一次快照，只修一轮

内置 design/slides 写着 "NEVER VERIFY… render, screenshot"。那条规则的实质是**不要陷入无限验证循环**，不是不要看。本技能把它收紧成可执行的边界：

- `check` 通过后，对每块画板/每页/整页取**一次** Open Artifact 快照：
  `Artifact {"action":"call","url":"<url>","name":"snapshot"}`
  CLI 同样可用：`artifact '{"action":"call","url":"<url>","name":"snapshot"}'`
  design 传 `width`/`height`；page 还支持 `scheme`（亮暗各一张最省事）；motion 用它的 stills 节奏。
- 只看三件事：**有没有东西被压住或被裁、首屏有没有莫名空白、颜色有没有消失**。
- 发现就修**一轮**，然后停。第二次快照只在用户明确要求时取。
- 快照不可用（没装 Chrome/Chromium）就跳过并一句话说明，不要为它装浏览器；但不能把跳过说成"快照通过"。
- 如果快照乱码、缺字体、缺主题变量或没渲染出来，明确记为"快照失败/无效"，不要当成证据，也不要取第二张来凑。DOM 量测和脚本对比度只能作为补充数字。
- 不要读回自己写的文件来"检查"——那既不算验证也没信息量。

## 六、自评卡

交付前在回复里写 6 行，不合格的写"未解决"连同原因：

1. **层级**：3 秒内能否看出这是什么、该先看哪儿。
2. **节奏**：间距是否出自同一个 step；有没有"平均分配"的痕迹（每个间距都差不多 = 没有节奏）。
3. **字阶**：≤5 级？有没有 13px、17px 这种"没决定"的字号。
4. **对比**：最弱的文字对它背后的颜色，写计算值，不写"估算"。
5. **边界**：有没有溢出、截断、横向滚动；窄到 390px 还成立吗。
6. **差异**：与上一版相比哪个维度变了；说不出就说明还在收敛。

交付话术里必须标明证据类型：Open Artifact snapshot / 数字补充 / 无有效快照。

## 七、与其它技能的串联

- App UI / Android 观感：先 `material-design-3-ui` 拿规范映射，再走 `m3-platform-adapt` 与 `platform-design-reference`，最后回本卡做观感与自评。
- 架构图、流程图、时序图、ER 图：走 `diagram-design`，别在画布里手搓箭头和连线。
- 容器查询、暗色、表单、滚动行为这些细节：先 `modern-web-guidance`。
- 出 PDF/印刷件：读 design 类型的 `reference/print.md`。

## 八、把方向留下来

每版把第一节的五格简报写成 `DIRECTION.md` 放在 artifact 根（画布是 `project/DIRECTION.md`），一行标日期与版本。下一版先读它。

内置规则要求"NEVER converge on the same look across generations"，但 agent 没有跨会话记忆——没有这份文件，那条规则不可执行，默认组合会一直复现。

## 交付话术

一句话说画了什么 + 一句假设 + 证据类型 + 来源/借用点 + 自评卡 6 行。不贴坐标、不贴文件清单、不复述类型规范。
