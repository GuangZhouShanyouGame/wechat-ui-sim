# wechat-ui-sim · 微信界面模拟器

Render WeChat's own screens (the ones with no web source) as mockups: the chat list with pinned chats, the folded 「公众号」 entry with `[N条通知]`, unread badges, muted chats, WeCom groups. Values are measured from real-device screenshots, so the result matches what users see on that WeChat version.

渲染微信客户端原生界面效果图：会话列表、置顶、「公众号」折叠入口、红点角标、免打扰、企业微信群。数值来自真机截图实测，按微信版本校准，免去真机截图再修图。

![example](skills/wechat-ui-sim/scenes/chat-list-brand.png)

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
| Inside 「公众号」, chat page, service-account menu, mini program page, auth half-screens | planned |
| Android | planned |

Fonts: rendering on macOS uses PingFang SC and SF like iOS. Elsewhere the browser falls back to whatever CJK font is installed, which changes glyph shapes but not layout.

## Calibration

See [`calibration/RUNBOOK.md`](calibration/RUNBOOK.md). Every WeChat version gets its own token set, so older mockups keep rendering the way they looked.

## Responsible use

Output carries a 「效果图 · mockup」 mark by default. Don't use this to fake chat records, payments or notifications.

Icons in `renderer/icons` are from [WeUI icon](https://github.com/weui/weui-icon) (MIT). Avatars in `renderer/avatars` were generated for this project with an image model; all people, pets and brands are fictional. Other drawings are our own. WeChat is a trademark of Tencent; this project is not affiliated with Tencent.

## License

MIT
