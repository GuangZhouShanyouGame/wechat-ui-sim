# Using the simulator interactively

The simulator keeps a **world**: chats, followed accounts, notices, the clock and the screen stack. Every screen is drawn from it. A user's taps and outside events change it under rules that each carry a source: `verified` (seen on a device), `doc` (WeChat's official docs, see `wechat-rules-docs.md`) or `assumed` (not checked yet). Nothing is invented silently: a refused send says which rule refused it.

Three ways in, one engine (`sim/world.js`):

| who | how |
|---|---|
| People | 微信试玩 page: https://guangzhoushanyougame.github.io/wechat-ui-sim/workbench/play.html — tap the phone, fire outside events, undo, copy the run as a replay script |
| Agents (MCP) | `claude mcp add wechat-sim -- node skills/wechat-ui-sim/scripts/mcp-server.mjs`; tools `wechat_reset`, `wechat_screen`, `wechat_tap`, `wechat_back`, `wechat_event`, `wechat_compare`, `wechat_log`, `wechat_rules`; `screenshot: true` returns a PNG |
| Agents (shell) | `scripts/sim.mjs new|screen|tap|back|event|log` (state in a session file), `scripts/compare-plans.mjs plans.json [--png dir]` |

## World file

`sim/worlds/*.json`: `now` (ISO time, phone clock is Beijing time unless `tzMinutes` says otherwise), `chats[]` with `id`, `kind` (`person` · `group` · `file-helper` · `service` · `subscription`), `name`, `avatar`, `pinned`, `muted`, `tag`, `readAt`, `lastUserActionAt`, `messages[]` (`from`, `kind`: text · kf · link · miniprogram · image, `text`/`title`/`appName`/`appIcon`, `at`). Optional `serviceFeed`, `serviceFeedPreview`, `notices`, `serviceNotifications`, `oaItems`.

## Targets (what can be tapped)

`chat:<id>` · `folder:service` · `folder:notifications` · `folder:oa` · `notice:<id>` · `msg:<id>` · `nav:back` · `capsule:more` · `capsule:close` · `sheet:ok` / `sheet:cancel`. `wechat_screen` lists the ones on screen now.

## Events

`notice {account,title,fields,link,purpose}` · `kf {account,text,agent}` · `user-message {chat,text}` · `receive {chat,message}` · `follow {account}` · `subscribe-auth {account,count}` · `subscription-notice {account,title,fields}` · `mp-subscribe-message {appName,title,fields}` · `advance {hours,minutes}`.

## Comparing plans

A plan is `{name, channel, send:[events], watch:<row id>, open:[taps]}`; all plans start from the same world. The report gives, per plan: delivered or not (and the rule that refused it), what the chat list shows (count, red dot + [N条通知], or nothing), the row's position, whether the 微信 (N) count changes, taps to the content (「没有入口」 when there is no way in from the list), and which rules involved are not verified on a device. Example: `sim/plans/points-reminder.json`.

## Known limits

- Inside 「公众号」 and the content of mini programs / web pages are placeholders: the plan's own pages go there.
- How a service account's free-form messages are reached from the list on 8.0.80 is still open; the engine reports 「没有入口」 rather than guessing.
