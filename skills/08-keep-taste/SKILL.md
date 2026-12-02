---
name: 08-keep-taste
description: "交付链第 8 步：把一次设计纠正定级成项目规则或跨项目规则，然后写进 MEMORY.md 或仓库 docs/design/。M3 不是默认基线，只有声明了 baseline: m3 的项目才存在“偏离 M3 要写例外”。先提方案，批准才写。原 global-taste。design correction rule scope taste"
allowed-tools:
  - Read
  - Glob
  - Grep
  - Skill
---

# 08 · Keep Taste

设计纠正很便宜，丢掉很贵。但项目级的偏好写成全局规则，会毁掉下一个项目。

## 位置

- 触发：用户纠正了一个设计选择（"不要再这样"），或要重新界定一条设计记忆的作用域。
- 下游：`MEMORY.md`（全局）或仓库 `docs/design/`（项目）。
- 本步只提议，批准后才写；写的是最小改动。

## 提示词模板（直接复制）

```text
调用 08-keep-taste
原话: "<用户逐字说法>"
上下文: <哪个项目/平台/页面>
现状: <之前是怎么做的>
候选作用域: <全局 | 项目>
```

## 定级测试

一条偏好**同时**满足下面全部才是全局：

1. 用户没点项目或平台，或明说"跨项目"。
2. 换到别的栈（Compose、静态前端、MyGo、文档站）也不矛盾。
3. 不与 `~/.config/alma/MEMORY.md`、`USER.md`、现有项目规格冲突。
4. 若声明了 `baseline: m3` 且这条偏离 M3，它是**项目级例外并写了理由** —— 除非用户明说跨项目适用。

`baseline: none` 的项目没有"偏离 M3"这个概念，不要拿 M3 去判它。

## 来源

- `~/.config/alma/MEMORY.md` 是长期规则的权威。向量记忆与它冲突时，以 MEMORY.md 为准。
- `alma memory list` / `alma memory search` 看向量条目；`alma memory delete` 清过期项。条目还带有效来源锚点时优先原地修正。
- `learn-taste` 设了 `disable-model-invocation: true`，不要用 Skill 调它；需要时直接读它的 `SKILL.md`。

## 审批门

1. 每条候选给出：用户逐字原话、建议作用域（全局/项目）、目标文件、一行理由。
2. 停，等你批准。
3. 批准后做最小改动，展示 diff。
4. 全局规则才进 `MEMORY.md`；项目规则进 `docs/design/`，能机器检查的顺手提一个 lint/test（先提，不直接加）。

## 交棒

```text
next: 无（本步是链尾；规则生效后回到 01/03 继续下一个功能）
ledger: 填 08 行（artifact 写规则落点）
```

## 不做

- 不把项目级偏好升成全局。
- 不未经批准就写 `MEMORY.md` 或改仓库文档。
- 不因为"这次看着更好"就立规则 —— 要有可复述的判据。
