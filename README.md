# wechat-ui-sim · 微信界面模拟器

Render WeChat's own screens (the ones with no web source) as mockups: the chat list with pinned chats, the folded 「公众号」 entry with `[N条通知]`, unread badges, muted chats, WeCom groups. Values are measured from real-device screenshots, so the result matches what users see on that WeChat version.

渲染微信客户端原生界面效果图：会话列表、置顶、「公众号」折叠入口、红点角标、免打扰、企业微信群。数值来自真机截图实测，按微信版本校准，免去真机截图再修图。

![example](skills/wechat-ui-sim/scenes/chat-list-brand.png)

## 在线试玩 · Try it

**https://guangzhoushanyougame.github.io/wechat-ui-sim/workbench/**

这是一个给 Agent 用的 SKILL。上面的页面演示它在 Agent 手里的样子：选一个场景（服务号推送、群里的小程序、关注到分享全流程、关注订阅号、置顶和标为未读），手机可以直接点，右边实时显示 Agent 对应的调用（`wechat_tap` / `wechat_event` …）和每一步用到的规则，以及这条规则在真机上验证过没有。可切 iOS / 安卓，可导出 PNG、复制场景 JSON 或回放脚本交给 Agent。

A skill for agents. The page shows it in an agent's hands: tap the phone, and the matching MCP calls and the rules they hit (verified on a device, from docs, or assumed) appear alongside.

## Use as an agent skill

Claude Code:

```
/plugin marketplace add GuangZhouShanyouGame/wechat-ui-sim
/plugin install wechat-ui-sim@wechat-ui-sim
```

Other agents: point them at `skills/wechat-ui-sim/SKILL.md`.

## Use from the command line

```sh
npm install && npx playwright install chromium
node skills/wechat-ui-sim/scripts/render.mjs skills/wechat-ui-sim/scenes/chat-list-brand.json -o out.png
node skills/wechat-ui-sim/scripts/render.mjs scene.json --html out.html   # self-contained HTML
```

Scene format: [`references/scene-schema.md`](skills/wechat-ui-sim/references/scene-schema.md). What WeChat does, and how sure we are: [`references/wechat-facts.md`](skills/wechat-ui-sim/references/wechat-facts.md).

## Status

Calibrated against iPhone 11 · WeChat 8.0.80 and Xiaomi 17 Pro Max · WeChat 8.0.79 (2026-12), 340 screenshot cases, every one within 3% pixel difference. Per-screen detail: [`SKILL.md`](skills/wechat-ui-sim/SKILL.md#screens).

| | iOS 8.0.80 | Android 8.0.79 |
|---|---|---|
| Chat list: pinned, unread, muted, scrolled, [草稿] rows, row actions (swipe / long-press menu, 标为未读, 置顶), 「最近」 drawer, + menu | calibrated | calibrated (no + menu) |
| Chats: service account, 1:1, group; kf, link, template and mini-program cards; menu bar; message long-press; 「N条新消息」 pills | calibrated | calibrated |
| Group chat messages and input: own bubbles, voice, stickers, 引用, 撤回 (iOS confirm sheet), @ and the iOS 选择提醒的人 picker; 按住 说话 (iOS recording overlay), 表情 panel (收藏 / 拍摄 tabs) and + panels, one-page + panel in 1:1 chats (payment tiles never open) | calibrated | calibrated (no recording overlay or @ picker seen) |
| 群聊信息 page: members, 群聊名称, 群公告, 免打扰, 置顶 … 退出群聊 | calibrated | calibrated |
| 「服务号」 folder, 服务号通知 / 通知 list | calibrated | calibrated |
| 「公众号」 folder (new-notice pill), 更多消息, 留言 / 赞 / 私信 page, 我关注的公众号, own 公众号 page | calibrated | calibrated (empty folder; no 更多消息 seen) |
| Account profiles (service and subscription), ··· sheet, 设置 page; following (iOS red-dot sheet, Android spinner and 「已关注」 toast) | calibrated | calibrated (no service-account follow sheet) |
| Mini program: splash / loading, capsule menu, 设置 › 通知管理; sheets (subscribe, privacy, share, location) | calibrated | calibrated (no 设置 page seen) |
| In-app browser, ··· sheet, picture QR sheet, half-screen chat, message banner | calibrated (half-screen seen once) | browser shell only |
| Try-it page | live: six scenarios, iOS / Android, PNG, scene JSON and replay export | |

Not built or not calibrated yet: Android 「公众号」 with articles; 留言 / 赞 lists with entries; 不显示 / 删除 effects; iOS 「客服消息」; mini-program location authorisation and the nickname keyboard strip; 拍一拍; search and 发现 pages; dark mode. Rules the simulator applies without device evidence are marked 「推测」 (`assumed`) wherever they show.

Fonts: rendering on macOS uses PingFang SC and SF like iOS. Elsewhere the browser falls back to whatever CJK font is installed, which changes glyph shapes but not layout.

## Calibration

See [`calibration/RUNBOOK.md`](calibration/RUNBOOK.md). Every WeChat version gets its own token set, so older mockups keep rendering the way they looked.

## Responsible use

Output carries a 「效果图 · mockup」 mark by default. Don't use this to fake chat records, payments or notifications.

Icons in `renderer/icons` are from [WeUI icon](https://github.com/weui/weui-icon) (MIT). Avatars in `renderer/avatars` were generated for this project with an image model; all people, pets and brands are fictional. WeChat's own artwork in `renderer/official` (entry icons, logos, menu marks, sheet tiles, emoji, one Tencent account avatar) was cropped from screenshots of the real app so simulated screens match it; that artwork is © Tencent and is not covered by this repo's MIT license. Ask and we will remove any of it. Other drawings are our own, and are used when `WECHAT_SIM_ASSETS=off` (see [`scene-schema.md`](skills/wechat-ui-sim/references/scene-schema.md)). WeChat is a trademark of Tencent; this project is not affiliated with Tencent.

## License

MIT
