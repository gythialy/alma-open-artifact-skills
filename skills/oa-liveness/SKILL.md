---
name: oa-liveness
description: "Open Artifact 的 agent 在线排查与修复手册：页面显示「agent 不在线」、『发送给 agent』没有收件人、换线程/Alma 重启/睡眠之后、或改过 oa.mjs 与 hooks.json 要自检时用。只读诊断 + 幂等修复，不碰 upstream skill。open artifact agent offline attach bridge hook liveness"
allowed-tools:
  - Read
  - Glob
  - Grep
  - Bash
---

# OA Liveness

页面上的「在线」是 **daemon 的活动 WebSocket 连接**（`live` / `conn`），不是 `sessions.json` 里的登记，也不是 `.ready` 文件。排查时认准这一点，能省掉一半误判。

## 何时用

- 页面显示「agent 不在线」，或「发送给 agent」没有收件人。
- 换到新线程、Alma 重启、机器睡眠很久之后。
- 改过 `oa.mjs` / `ensure-attach.mjs` / `bridge.mjs` / `hooks.json`，要自检。

## 一条命令先看状态

```bash
node ~/.config/alma/skills/open-artifact/scripts/oa.mjs status
```

`oa.mjs status` **会先 attach 再报告**（2026-12-02 起），所以正常情况它自己就把问题修了：

```json
{ "session": "mx…", "attached": true, "ready": true, "pidFile": "~/…/run/mx….pid" }
```

`attached: false` 时它会 exit 1。此时再看：

```bash
ps -axo pid,etime,command | grep bridge.mjs | grep -v grep
tail -20 ~/.config/alma/open-artifact/bridge.log
```

## 修复阶梯（从便宜到贵，前一步不行再下一步）

1. **`oa.mjs status`** —— 幂等 attach。失败会打印提示，去看 `bridge.log`。
2. **直接跑 `ensure-attach.mjs`** —— 绕过包装层，错误更直白：
   ```bash
   OPEN_ARTIFACT_SESSION="$ALMA_THREAD_ID" \
     node ~/.config/alma/skills/open-artifact/scripts/ensure-attach.mjs
   ```
   看到 `attached to …` 或 `already attached` 即成功；`attach already in progress` 表示另一个调用者正在建桥，等 1 秒再看。
3. **检查 `~/.config/alma/hooks.json`** —— 必须是合法 JSON，事件名只能取 Alma 实际会发的那些：
   `app.ready`、`app.willQuit`、`chat.message.willReceive` 之外还有 `chat.message.willSend`、`chat.message.didReceive`、`chat.subagent.didComplete`、`thread.activated`、`thread.created`、`thread.deleted`、`tool.didExecute`、`tool.onError`。
   文件是热加载的，不用重启 Alma；**写错语法会被静默忽略**，所以改完一定跑一次第 1 步确认。
4. **桥在跑但页面仍离线 → 看 owner** —— 页面只给 owner 的线程发消息：
   ```bash
   node ~/.config/alma/skills/open-artifact/scripts/oa.mjs artifact \
     '{"action":"read","url":"open-artifact://artifact/art_xxx"}'
   # owner 应是 alma:<当前 thread id>；否则
   node ~/.config/alma/skills/open-artifact/scripts/oa.mjs artifact \
     '{"action":"adopt","url":"open-artifact://artifact/art_xxx"}'
   ```
5. **重来一遍** —— 停掉这个线程的桥并清掉本地状态，再跑第 1 步：
   ```bash
   T="$ALMA_THREAD_ID"; R=~/.config/alma/open-artifact/run
   kill "$(cat $R/$T.pid)" 2>/dev/null
   rm -f "$R/$T.pid" "$R/$T.ready" "$R/$T.lock"
   node ~/.config/alma/skills/open-artifact/scripts/oa.mjs status
   ```

## 已经装好的机制（别重复实现）

| 机制 | 位置 | 作用 |
| ---- | ---- | ---- |
| 每个子命令先 attach | `oa.mjs` | `status` 也不会只报不连 |
| 线程激活即 attach | `hooks.json` → `hook-attach.mjs` | 新线程不用等第一次 OA 调用 |
| 每线程锁 | `ensure-attach.mjs`（`run/<thread>.lock`，15s 过期） | hook 与命令同时触发只起一个桥 |
| 退出自清理 | `bridge.mjs` | 删自己的 `.pid`、`.ready`、`sessions.json` 条目 |
| 线程删除自退出 | `bridge.mjs` 心跳 | 404 后 detach 并退出 |

## 已知窗口（不是 bug，是取舍）

- Alma 不可达连续 **40 次心跳（约 6.7 分钟）** 后 bridge 主动退出；之后靠下一次 OA 调用或线程切换重连。睡眠一夜 = 早上第一个 OA 操作前离线。
- 页面的在线判定看活动连接，所以 `sessions.json` 里过期的条目不会假装在线；但反过来说，**登记存在 ≠ 在线**。
- 没装 LaunchAgent，没有常驻守护。要"永远在线"只能加 supervisor，代价见 README。

## 改了脚本后的自检（必须跑）

```bash
S="$ALMA_THREAD_ID"; R=~/.config/alma/open-artifact/run

# 1. status 自愈：杀掉桥，status 应把它拉回来
kill -9 "$(cat $R/$S.pid)"; sleep 1
node ~/.config/alma/skills/open-artifact/scripts/oa.mjs status   # attached: true

# 2. hook：投一个 payload，应新建桥
kill -9 "$(cat $R/$S.pid)"; sleep 1
printf '{"hook":"thread.activated","input":{"threadId":"%s"},"matcher":""}' "$S" \
  | node ~/.config/alma/skills/open-artifact/scripts/hook-attach.mjs
sleep 2 && ps -p "$(cat $R/$S.pid)" -o pid=                      # 有 pid

# 3. 锁：并发两次只起一个桥
kill -9 "$(cat $R/$S.pid)"; sleep 1
( OPEN_ARTIFACT_SESSION=$S node ~/.config/alma/skills/open-artifact/scripts/ensure-attach.mjs &
  OPEN_ARTIFACT_SESSION=$S node ~/.config/alma/skills/open-artifact/scripts/ensure-attach.mjs & wait )
# 期望一行 attached、一行 already in progress；之后没有 *.lock 残留

# 4. 生命周期：建线程 → 自动 attach；删线程 → 自清理
NEW=$(curl -s -X POST http://127.0.0.1:23001/api/threads \
  -H 'Content-Type: application/json' -d '{"title":"hook-selftest"}' \
  | python3 -c "import json,sys;print(json.load(sys.stdin)['id'])")
sleep 3 && ls $R | grep "$NEW"                                  # .pid 与 .ready
curl -s -X DELETE "http://127.0.0.1:23001/api/threads/$NEW" -o /dev/null
sleep 12 && ls $R | grep "$NEW" || echo cleaned                 # 三个文件都没了
```

## 不做

- 不改 `~/.agents/skills/open-artifact/`（upstream，会被覆盖）。
- 不直接调 upstream CLI 代替 `oa.mjs`：那样不注册 session，正是「不在线」的成因。
- 不默认装 LaunchAgent / 守护进程；要改这个取舍，先问。
- 不把 `sessions.json` 的条目当作在线证据。
