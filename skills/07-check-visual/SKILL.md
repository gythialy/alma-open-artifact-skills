---
name: 07-check-visual
description: "交付链第 7 步（仅 track=ui）：只读视觉验收。看真实渲染帧与画布并排比对，查层级、间距节奏、字阶、对比度、中文行长、点按区、溢出、暗色，给带数字和证据级别的结论。不改代码。原 visual-qa。screenshot contrast mobile layout review visual qa"
allowed-tools:
  - Read
  - Glob
  - Grep
  - Bash
---

# 07 · Check Visual

看实际渲染出来的东西，不看源码怎么写的。本步只读：产出报告，不产出补丁。

## 位置

- 上游：`05` 的实现 + `04` 的画布 + `06` 的机器结论。
- 下游：`verify`（OA 台账）或回 `05` 修。
- 只有 `06` 全绿才进来；机器能查的不要在人的环节里再查一遍。
- 命名、目标尺寸、越界、重叠、行顺序、状态可达性由 `06` 按 stack 断言（L0/L1）；本步只补 `06` 覆盖不到的：观感、栅格化、没有查询面的绘制。
- **截图是兜底，不是默认手段。** 进入本步前先回答一句：为什么这件事 L0/L1 判不了？答不出来就回 `06`。

## 提示词模板（直接复制）

```text
调用 07-check-visual
契约: docs/design/contract.json
渲染帧: <build/visual/<artboard>-<theme>.png | AVD 截图 | 浏览器截图>
画布: <open-artifact url 或 canvas.dir>
主题: <light + dark>
最窄宽度: <900×420 | 390×844>
基线: <none | m3 | hig>
```

## 截图兜底（只在 L0/L1 覆盖不了时）

三种值得用图的情况：绘制没有查询面（canvas / WebGL / 自绘控件 / 图表）、字体与栅格化本身就是观感、一次性人工判断或跨进程取证。

对每个要看的画板：

1. 用契约里的 `artboards[].size` + `theme` 渲染一帧。
   - 渲染方式按契约的 `stackSkills` / `stackProfile` 定，不要假定某个 API 存在。MyGo 用 `ui.NewTester` 按同一尺寸与主题出 PNG。
   - Compose：AVD / Compose Preview 截图，标注 px、density、fontScale、theme、state。
   - web：`chrome-headless-shell` 按 artboard 尺寸截图。
2. 从画布或 `canvas.dir` 取同宽的裁图。
3. 左右拼成一张对比图，落 `docs/design/evidence/<date>/<artboard>.png`。
4. 亮/暗分别出图，分别下结论。

用图做证据必须写清生成命令、尺寸、字体、缩放与主题；失败帧也叫 `*.got.png`，与 `06` 的 L2 用同一套约定。整页截图**永不作为门禁**。

**不做像素 diff。** 实现与画布的字体、栅格化、渲染器都不同（macOS 与 Linux 的字体度量差已经咬过一次），像素比对只会产生假红。像素证明不了的东西，用下面的检查项和数字来说。

## 检查项

| 检查 | 通过条件 |
| ---- | -------- |
| 层级 | 3 秒内能指出主体和下一步动作 |
| 节奏 | 间距出自同一个 step，不是每个间隙都相等 |
| 字阶 | ≤5 级；没有 13px/17px 这种"没决定"的值 |
| 对比度 | 正文 ≥4.5:1；≥24px 大字与控件边界 ≥3:1；亮暗各算 |
| 中文行长 | 25–40 字/行；没有单字成行 |
| 点按区 | 手机 ≥44px、web ≥40dp/px、Compose ≥48dp；图标按钮有标签 |
| 边界 | 无裁切、无横向滚动、首屏不空 |
| 暗色 | 独立设计，不是反相 |
| 主题对等 | 亮暗保持同一层级/组件/状态；surface/outline/error role 分别映射 |
| 每主题证据 | 每条结论标 light / dark / both，快照与对比度按主题分开报 |
| 状态 | default/pressed/focus/hover/selected/disabled/loading/error/empty/success 可区分，不只靠颜色 |
| 自适应 | 在支持窗口尺寸下成立；宽屏加信息而不是拉长内容 |
| 动效 | 减少动效后没有位移或淡入 |
| 平台语言 | MyGo 读起来像 MyGo 原生，Compose 像 M3，iOS 像 HIG；不是套了手机框的网页 |
| 参考来源 | 用了参考就记来源与借用点；参考图不是验收证据 |
| 设置页对齐 | 子标签与父标签同左边缘；相邻分组只有一条分隔线（跨项目硬规则） |
| 基线偏离 | 只有声明了 `baseline` 才要求"偏离须在 `docs/design/` 记例外"；`baseline: none` 时按项目既有规范判 |

## 证据分级

| 证据 | 用途 |
| ---- | ---- |
| Open Artifact snapshot | 设计稿呈现与设计侧视觉验证，唯一有效的设计稿快照 |
| 实现帧（MyGo tester / AVD / Simulator / 浏览器） | 实现验收；不是设计稿的替代物 |
| Alma 内置 HTML/React 预览 | 代码预览，不能叫设计稿 |
| DOM 量测 / 对比度脚本 | 数字补充，不是视觉证明 |
| 失败或乱码的快照 | 不是证据。记录失败，不许改写成通过 |

设计稿没走 OA 就明说，不要把临时 HTML 叫 snapshot。窄窗或大字号是支持目标时，至少要有一张真实渲染帧；没取就写 `notVerified` + 原因。

## 对比度

```bash
python3 ~/.config/alma/skills/07-check-visual/scripts/contrast.py '#7C8A80' '#FFFFFF'
python3 ~/.config/alma/skills/07-check-visual/scripts/contrast.py '#B8C4BC' '#121A16' --large
```

"估算"算猜测，报告里写计算值。

## 报告格式

- 每条：`位置 → 主题 → 实际值 → 要求值 → 建议修法 → 证据级别`。
- 按严重度分组：挡发布 / 应修 / 打磨。
- 结尾列跑不了的检查（读屏、200% 缩放、真机 GPU），以及用过的命令。

## 交棒到 verify

作为实现验收门时，报告之后发一张 OA `verify` 页：

- 每个主题一对 `approved` / `actual`，带 source 与 sha256。
- 每条结论一个 claim，附实际命令与逐字原始输出。
- 跑不了的进 `notVerified`，写具体原因。
- `result` 由证据决定，`verdict` 留给你点 Pass / Reject / Waive。

## 审批门

1. 用哪些帧、哪些尺寸、哪些主题，对应哪些画板。
2. 已知的机器结论（`06` 输出摘要）。
3. 停，等交付物就位再开始；不要拿源码或 CSS 推断视觉质量。

## 不做

- 不改代码、不提 commit。
- 不把语义测试当渲染证据。
- 不用第二张快照覆盖第一张的问题。
