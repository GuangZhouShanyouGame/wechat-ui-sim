# wechat-ui-sim · 微信界面模拟器

Render WeChat's own screens (the ones with no web source) as mockups: the chat list with pinned chats, the folded 「公众号」 entry with `[N条通知]`, unread badges, muted chats, WeCom groups. Values are measured from real-device screenshots, so the result matches what users see on that WeChat version.

渲染微信客户端原生界面效果图：会话列表、置顶、「公众号」折叠入口、红点角标、免打扰、企业微信群。数值来自真机截图实测，按微信版本校准，免去真机截图再修图。

![example](skills/wechat-ui-sim/scenes/chat-list-brand.png)

## 在线试玩 · Try it

**https://guangzhoushanyougame.github.io/wechat-ui-sim/workbench/**

这是一个给 Agent 用的 SKILL。上面的页面演示它在 Agent 手里的样子：选一个场景（服务号推送、群里的小程序、关注到分享全流程），手机可以直接点，右边实时显示 Agent 对应的调用（`wechat_tap` / `wechat_event` …）和每一步用到的规则，以及这条规则在真机上验证过没有。可切 iOS / 安卓，可导出 PNG、复制场景 JSON 或回放脚本交给 Agent。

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

| | |
|---|---|
| Chat list, iOS, WeChat 8.0.80 | calibrated (iPhone 11, 2026-12-01) |
| Service-account chat page: customer-service messages, link card, template-message card, input bar | calibrated (iPhone 11, 2026-12-01) |
| Inside 「服务号」: notice card + 贴图 feed | calibrated for one notice |
| Group chat: system notices, sender names, your own green bubbles, mini-program card | calibrated (iPhone 11, 2026-12-01) |
| Mini program: launch splash, page nav bar + capsule; capsule ··· menu; follow red-dot sheet | calibrated (iPhone 11, 2026-12-01) |
| Android (WeChat 8.0.79): chat list, inside 「服务号」, 「服务通知」 page | calibrated (Xiaomi 17 Pro Max, 2026-12-01) |
| Try-it page (browser) | live: three scenarios, iOS / Android, PNG and scene JSON export |
| Inside 「公众号」, service-account menu bar, authorisation half-screens | planned |

Fonts: rendering on macOS uses PingFang SC and SF like iOS. Elsewhere the browser falls back to whatever CJK font is installed, which changes glyph shapes but not layout.

## Calibration

See [`calibration/RUNBOOK.md`](calibration/RUNBOOK.md). Every WeChat version gets its own token set, so older mockups keep rendering the way they looked.

## Responsible use

Output carries a 「效果图 · mockup」 mark by default. Don't use this to fake chat records, payments or notifications.

Icons in `renderer/icons` are from [WeUI icon](https://github.com/weui/weui-icon) (MIT). Avatars in `renderer/avatars` were generated for this project with an image model; all people, pets and brands are fictional. WeChat's own artwork in `renderer/official` (entry icons, logos, menu marks, sheet tiles, emoji, one Tencent account avatar) was cropped from screenshots of the real app so simulated screens match it; that artwork is © Tencent and is not covered by this repo's MIT license. Ask and we will remove any of it. Other drawings are our own, and are used when `WECHAT_SIM_ASSETS=off` (see [`scene-schema.md`](skills/wechat-ui-sim/references/scene-schema.md)). WeChat is a trademark of Tencent; this project is not affiliated with Tencent.

## License

MIT
