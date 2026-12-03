---
name: wechat-ui-sim
description: Render WeChat native screens (chat list with pinned chats, folded 公众号/服务号 entry, unread badges, muted chats) as pixel-accurate mockup PNGs or standalone HTML, calibrated against real iOS WeChat screenshots. Use when a proposal, UX review or design needs to show what a user sees inside WeChat itself — 会话列表、服务号折叠/置顶、订阅号消息、红点角标 — instead of taking real-device screenshots, or when comparing reach paths (服务号 vs 小程序订阅消息 vs 群) for a UX decision.
---

# WeChat UI simulator

Native WeChat screens have no web source, so mockups usually mean taking a real phone screenshot and editing it. This skill renders them from a small JSON scene instead. Values come from measured real-device screenshots (see `references/versions.md`), so the output matches what users actually see on that WeChat version.

## When to use it

- A proposal or plan has to show where a message lands in WeChat: does it show in the chat list, inside the folded 「公众号」 entry, with a red dot or a count.
- A UX review compares reach paths and needs the screens side by side.
- A design needs a realistic WeChat frame around our content.

Before claiming how WeChat behaves, read `references/wechat-facts.md`. It separates what was verified on a real device (with version and date) from what is reported but unverified. Do not present an unverified behaviour as fact.

## Render

```sh
npm install            # once, in the repo root: playwright + chromium
npx playwright install chromium
node skills/wechat-ui-sim/scripts/render.mjs scene.json -o out.png
node skills/wechat-ui-sim/scripts/render.mjs scene.json --html out.html   # self-contained, embeddable
```

PNG is rendered at the device's real scale (iPhone 11 → 828×1792). The HTML has inline CSS and SVG and no external requests, so it can be embedded in a page or deck.

## Transcript: a conversation without the phone

To show a conversation inside a page (a support console, a report), render `chat` with `"transcript": true`: only the message column, as wide as the device and as tall as the messages, with the same spacing as the calibrated chat screen (no status bar, nav, input bar or home bar).

```sh
node skills/wechat-ui-sim/scripts/render.mjs transcript.json -o out.png   # PNG height follows the messages
```

In a Node server or a browser, with no file system or Playwright, use `renderer/browser.js`:

```js
import { renderTranscript } from './skills/wechat-ui-sim/renderer/browser.js';
const html = renderTranscript({
  watermark: false,                                   // internal tools only; keep the mark on anything shared
  messages: [
    { type: 'time', text: '09:30' },
    { type: 'text', from: 'me', avatar: 'https://cdn.example.com/u.jpg', text: '我的关注' },
    { type: 'text', from: 'them', avatar: 'data:image/png;base64,…', sender: '小叶同学', aiLabel: true, text: '你在订 1 页' },
  ],
});
iframe.srcdoc = html;   // the page posts {type: 'wechat-ui-sim:height', height} to its parent
```

Pictures (avatars, card thumbs, image messages) are the URLs or data URIs you put in the scene. Library avatar ids (`photographer`, `auto`) need `renderTranscript(scene, {avatarBase: '<where renderer/avatars/ is served>/'})`; without it they become lettered tiles. WeChat's own artwork comes from an `official(key, platform)` hook (same contract as `workbench/official.js`); without it our own drawings are used. Android: `version: "android-8.0.79", device: "xiaomi17promax"`. The canvas is the device width (414pt iPhone 11, 400dp Xiaomi); scale the iframe with CSS to fit a narrower column. `renderHTML(scene)` from the same module renders any full screen.

## Try-it page for people

https://guangzhoushanyougame.github.io/wechat-ui-sim/workbench/ runs the same engine and renderer in a browser: a person taps the phone and sees the matching `wechat_*` calls and rule sources. It loads a world with `?world=<url>` (and `&platform=android`), so to let a person click through a world you wrote, host the JSON and send that link. Its 「复制回放脚本」 and 「复制场景 JSON」 give you back exactly what they did or saw.

## Scene format

```json
{
  "screen": "chat-list",
  "device": "iphone11",
  "version": "ios-8.0.80",
  "statusBar": { "time": "9:41", "battery": 80 },
  "chats": [
    { "name": "小林咖啡", "avatar": "brand-coffee", "preview": "你的周报已更新", "time": "09:30", "unread": 2, "pinned": true },
    { "name": "公众号", "avatar": "oa-folder", "notice": "[3条通知]", "preview": "小林咖啡: 你的积分即将到期", "time": "09:12", "dot": true },
    { "name": "服务号", "avatar": "service-folder", "preview": "小林咖啡: [贴图] 新品上市", "time": "08:40", "dot": true },
    { "name": "项目群", "avatar": { "group": ["王", "李", "张", "陈"] }, "preview": "王总: 收到", "time": "昨天", "unread": 5, "muted": true }
  ]
}
```

Full field list: `references/scene-schema.md`. Ready-made examples: `scenes/`.

WeChat's own emoji go in text the way WeChat writes them, `[捂嘴笑]` (WeChat's own image where `renderer/official` has it, else a Unicode look-alike; see the schema).

Avatars: rows without an `avatar` get a realistic photo from the built-in library (48 AI-generated fictional people, pets, scenery, cartoons and shop logos), picked by name so it stays stable. Name one explicitly (`"avatar": "shiba"`, `"brand-coffee"`) or a category (`"auto:pet"`). Browse them in `references/avatars.md`. Use lettered tiles only when asked.

Rules the renderer applies for you, matching the client:
- Pinned chats are drawn first, on the grey pinned background.
- The title shows the total unread count, `微信 (23)`, counting unmuted chats only (override with `unreadTotal`).
- Muted chats show a red dot instead of a count, plus the muted bell.
- The 微信 tab carries the same count; pass `tabBadges` for other tabs (`{"discover": "dot"}`).

## Screens

| screen | status |
|---|---|
| `chat-list` | calibrated: iOS · WeChat 8.0.80 (4 states); Android · WeChat 8.0.79 (Xiaomi 17 Pro Max); `scrollY` (scrolled list) on both; `tag: "ai"` (the 「AI」 chip after 微信 ClawBot, iOS) |
| `chat` — service-account, 1:1 or group chat: time separators, grey system notices (邀请入群 / 安全提示), customer-service text with agent name, group sender names, your own green bubbles, link card, mini-program card, image message, blue inline links, 「内容由第三方 AI 生成」, full-width template-message card, full-width 群发 text card (`type: "broadcast"`, Android), 「对方正在输入...」 title (`typing`), keyboard (`keyboard`), input bar | calibrated: iOS · WeChat 8.0.80 (service chat, keyword replies, group chat, custom menu bar `menu` with one item and with three items + sub-menu popup `submenu`, keyboard mode `menuMode: "keyboard"`, welcome text with mini-program link glyphs); Android · 8.0.79 (template cards, group chat + mini-program card, input bar, three-item menu bar + sub-menu + keyboard mode, 「N条新消息」 pill `newMessages`). Also calibrated on both (loop 18): my own green bubbles (iOS also in a service chat with kf replies, AI labels and a kf image, 2026-12-02, 0.5–1.7%), voice messages (`voice`), stickers (`sticker`), 引用 (`quote`), 撤回 notices (`recall`), @ in a bubble. iOS also: a service account's own images sized from their pixel size (`pw`/`ph`) and voices up to 15" with the unplayed dot (2026-12-02, 1.4%). Not calibrated: voice length beyond 15"; the pill's iOS bottom and Android top variants. Android 群发 card 2.2% with its emoji-heavy lines masked |
| `service-folder` — inside the 「服务号」 entry: 「N条通知」 card(s), 全部通知, 贴图 feed; on Android also the bell and the 「轻触可设置重要通知」 tip (`tip: true`) | calibrated for one notice on iOS and Android. Not calibrated: how several notices stack |
| `service-notifications` — the 「服务号通知」 / 「服务通知」 page: time separators and notice cards (app icon + name, title + bell, key/value rows, 查看详情); Android 「通知」 list with a top `banner` row (「二四 活页: [链接]  查看」), service-account cards (`divider: true, bell: true`), one-line kf rows (`{type: "line", avatar, text, action}`) and `scrollY` | calibrated: iOS · 8.0.80 (「服务号通知」, one template card); Android · 8.0.79 (WeCom card; service-account list with banner; kf rows 1.4%) |
| `service-folder` with `read: true` — the compact 「通知」 row shown once notices are read | calibrated: iOS · 8.0.80; Android · 8.0.79 (0.2%) |
| `kf-folder` — inside the 「客服消息」 entry: one row per customer-service conversation; the chat itself is `chat` with `subtitle`, `titleArrow`, `failed` and `menu` (msgmenu choice lines) | calibrated: Android · 8.0.79 (folder 0.2%, chat 3.3%); iOS drawn the same, not calibrated |
| `oa-folder` — inside the 「公众号」 entry: the newest article as a card (source, headline, thumbnail, 查看余下N条), 更多消息, 看一看; `noticePill` (「N条新通知」 after a followed account's 私信); `empty` (Android: only 「暂无消息」) | calibrated: iOS · 8.0.80 (pill 1.7%); Android empty state 0.3% |
| `oa-messages` — the reader's 留言 / 赞 / 私信 page the pill opens on 私信 (a subscription account's welcome) and 「公众号」 › person › 通知 opens on 留言; an empty tab is the end mark alone | calibrated: iOS · 8.0.80 (1.1% with the body past the first paragraph masked; 3.7% unmasked, CJK wrap; empty 留言 / 赞 0.1%); Android · 8.0.79 (2.8%, line breaks pinned; empty 留言 0.2%). A 赞 list with entries is not built |
| `webview` — WeChat's in-app browser around your page: × close, title over domain, ···; `loading` draws the green line; `sheet: {kind: "web-menu", domain}` (the ··· sheet, iOS); `sheet: {kind: "actions", section}` (picture long-press with 「前往图中包含的公众号」, iOS); `halfChat` (an account chat docked over the page, iOS) | calibrated: iOS · 8.0.80; Android · 8.0.79 (0.4%, loading frame titled by the domain 0.2%) (shell only; the page is yours). iOS ··· sheet 0.6%, QR long-press sheet 0.8%, half-screen chat 2.2% (seen once; how it is reached is not known) |
| `image-viewer` — a chat picture full-screen on black (`image`, `imageW/H/Top`; iOS: no status bar, WeChat's toolbar bottom right, `toolbar: false` hides it); `sheet: {kind: "image-actions"}` (iOS: two tile rows, `code` adds 识别图中二维码; Android long-press: 转发给 `recents`, two tile rows, the code row `code`); `spinnerToast` (WeChat's spinner toast, 「已扫描，正在处理...」 / 「正在加载」) | calibrated: Android · 8.0.79 (sheet 0.8%, toasts 0.3% / 0.5%, picture masked); iOS · 8.0.80 (0.1%, sheet from WeChat's art) |
| `share-picker` — 「选择聊天」 opened by 发给朋友 | calibrated: iOS · 8.0.80; Android · 8.0.79 (⌄ close, 「最近转发」 `recents`, 创建聊天 \| 转到WeCom) |
| `miniprogram` — launch splash, or a page: home button, title, the capsule ··· ⦿; everything below the nav bar is your own image or HTML | calibrated: iOS (splash, light nav + capsule); Android · 8.0.79 (page nav + capsule at x294.7 y56 96×32dp; no icon splash even on a cold start — `loading: true` draws the green progress line; back-nav pages); `customNav: true` pages (own top bar, capsule only). `capsuleLabel: {icon, text}` (the grey label left of the capsule while a page loads, iOS). Not calibrated: dark nav / dark capsule |
| `sheet` overlay on any screen: `follow-reddot` (「公众号消息将用小红点提醒」), `capsule-menu` (capsule ···), `subscribe-auth` (wx.requestSubscribeMessage: switches, 总是保持以上选择, 拒绝 / 允许 grey until a switch is on), `privacy` (「用户隐私保护提示」), `share-confirm` (「发送给」 with card and message field), `share-image` (wx.showShareImageMenu), `location` (Android location-permission sheet: ×, pin, 拒绝 / 允许) | calibrated: iOS · WeChat 8.0.80; on Android · 8.0.79 `capsule-menu` (adds a 「转发给」 row of `recents`, no 星标), `subscribe-auth`, `privacy`, `share-confirm` (「发送给：」), `share-image`, `location` (1.6%) |
| `service-profile` — a service account's profile (avatar, company + verified mark, region, rename note, description, 已关注服务号 / 私信, tabs, 期待更新, posts; for a subscription account `navTitle: "公众号"`, `channel` (视频号 line), `likes`, `shop`, `pinned` (置顶); `grid` for a headerless 2-column 贴图 grid) with `sheet: {kind: "actions"}` for its ··· menu (置顶服务号 / 取消置顶 …); `service-settings` — its 设置 page (消息免打扰, 接收文章推送 …); chat-list rows for pinned service accounts (`nameColor: "link"`, `muted`), `muted` bell after a chat title | calibrated: Android · 8.0.79 (profile 1.2%, ··· sheet 0.4%, settings 1.9%, pinned list 2.5% / 2.8%, muted chat title 0.5%); iOS · 8.0.80 (profile with 「N篇原创内容」 and 贴图 cards 1.4%, ··· sheet both variants 0.3%, settings with the 消息免打扰 note 1.7%; subscription-account profile followed 1.9% / unfollowed 2.6%; service profile with tabs, unfollowed 2.1%; photos masked); Android subscription profile 1.8% both states, follow spinner (`dim` + `spinnerToast`) 1.6%, 「已关注」 toast 1.8% |
| `toast` on any screen (`toast: "…"`) — the mini program's dark centred toast; with `toastApp: "wechat"` the phone's own toast (app icon + text, e.g. 「已置顶」) | calibrated: iOS · 8.0.80; system toast: Android · 8.0.79 (HyperOS, 2.0%) |
| `hotspots` on any screen — tappable rectangles over your own content images (used by the interactive mode) | — |
| `oa-more` — 「更多消息」 inside 「公众号」: empty, or one card per account push (`groups`: cover + headline, article rows, 「余下N篇」 folded) | calibrated: iOS · 8.0.80 (empty; 36氪 push folded 0.5%, unfolded 1.8%). Android not seen |
| `oa-following` — 「我关注的公众号」 (公众号 › person icon › 我关注的公众号): pills 最近更新 / 最近关注, subscription accounts only | calibrated: iOS · 8.0.80 (0.5%); Android · 8.0.79 empty state (0.1%) |
| `msgBanner` on any screen — WeChat's in-app message banner (a reply arriving while a page is open) | calibrated: iOS · 8.0.80 (over a webview, 0.3%). Android not seen |
| chat-list row actions — iOS left swipe (`swipe`: 标为未读/标为已读 · 不显示 · 删除), Android long-press menu (`pressed` row + list `popup`, 取消置顶 on a pinned chat), rows marked unread, a newly pinned chat | calibrated: iOS · 8.0.80 (1.9%); Android · 8.0.79 (1.8–2.1%) |
| `recent-drawer` — 「最近」 pulled down from the chat list: 搜索小程序, recently used mini programs, empty state, `sections` (最近使用的 / 常用的小程序), the chat-list header on the peeking bar; iOS also a held icon with the 添加为我的小程序 / 删除 drop zones (`held`) and a further pull (`pullY`) | calibrated: iOS · 8.0.80 (1.0%; sections, held, pulled 1.0–1.5%); Android · 8.0.79 (1.5%) |
| `mp-settings` — a mini program's own 设置 (capsule ··· › 设置) and 订阅消息 › 通知管理 (`page: "notify"`: 接收通知, one row per subscribe template with its kept choice) and a template's own page (`page: "template"`, `title`, `choice`: 接收 / 接收并提醒 / 不接收) | calibrated: iOS · 8.0.80 (0.4% each; template page 0.5%). Android drawn the same, not seen |
| chat input area — 按住 说话 (`inputMode: "voice"`), 表情 panel (`panel: "emoji"`, iOS 收藏 tab `panelTab: "fav"`), + panel (`panel: "plus"`, `panelPage: 2`), 引用 draft (`input.quote`), Android 「发送」 button (`input.text`); taps `input:*` / `panel:*` work in the engine and try-it page (payment tiles have no target) | calibrated: iOS · 8.0.80 (0.6–1.0%); Android · 8.0.79 (1.2–2.2%) |
| message long-press (`chat` with `msgMenu`) — the dark action panel on a message, the text selected (`selected`) or the card greyed (`pressed`); 复制 → the phone's 「已复制」 toast | calibrated: Android · 8.0.79 (2.3%, toast 2.7%); iOS · 8.0.80 (1.0%, no toast after 复制) |
| `oa-me` — the reader's own 公众号 page (the person icon in 「公众号」) | calibrated: Android · 8.0.79 (0.9%); iOS · 8.0.80 (0.9%, with 浏览身份) |
| `group-info` — 聊天信息 of a group: members grid, 群聊名称 / 群公告 / 免打扰 / 置顶 … 退出群聊 | calibrated: iOS · 8.0.80 (1.6%), Android · 8.0.79 (1.4%) |
| `chat-info` — 聊天详情 of a one-to-one chat with the 置顶聊天 switch (Android: 「聊天信息」, 查找聊天记录) | calibrated: iOS · 8.0.80 (0.8%, 文件传输助手), Android · 8.0.79 (0.7%) |
| `wecom-group` — **企业微信 5.0.7**, not WeChat: a WeCom group chat with a 群机器人 (webhook) news card | calibrated: Android 16 · 企业微信 5.0.7 (2.0%, cover masked). iOS WeCom and other robot message types not built |
| mini-program 获取手机号 half-screen (`sheet: {kind: "phone-auth"}`) and the chooseAvatar sheet (`actions` with an `avatar` item) | calibrated: iOS · 8.0.80, Android · 8.0.79 (0.4–1.3%) |
| WeChat's centred `alert` (e.g. 群公告 for a non-owner) | calibrated: iOS · 8.0.80, Android · 8.0.79 |
| `discover` / `contacts` / `me` — the other three tabs (发现 rows with value / thumbnail / red dot; 通讯录 entries, sections, A–Z index; 我 profile block + rows); taps on the tab bar switch tabs in the engine | calibrated: iOS · 8.0.80 (0.7–0.9%), Android · 8.0.79 (0.6–1.9%) |
| 拍一拍 notice in a chat (`type: "pat"`) and its chat-row preview | calibrated: iOS · 8.0.80, Android · 8.0.79 (1.8–2.0%) |
| 多选 mode on `chat` (`multiSelect: {selected}`, `selectTo`) — checkboxes, 取消 / 「已选择 N 条消息」, 转发 / 复制 / 收藏 / 删除 bar | calibrated: iOS · 8.0.80 (1.8%), Android · 8.0.79 (2.3%) |
| `moments-compose` — 分享到朋友圈 compose page for a shared link | calibrated: iOS · 8.0.80 (0.7%), Android · 8.0.79 (1.4%) |
| `search` — 搜索 page from the chat-list search: 最近在搜, or results per kind (联系人 / 群聊) with the query in green, 搜索网络结果 and suggestions | calibrated: iOS · 8.0.80 (0.5–1.3%), Android · 8.0.79 (0.4–0.6%) |
| `article` — a 公众号 article page with WeChat's bottom bar (account, 赞 / 分享 / 推荐 / 留言 counts) | calibrated: iOS · 8.0.80 (0.5%), Android · 8.0.79 (0.9%) |
| `moments` — 朋友圈 feed: cover, posts with text, one picture or a grid, link / music card, time + location, ··, likes and comments | calibrated: Android · 8.0.79 (0.5–1.5%), iOS · 8.0.80 (2.0–2.7%; likes / comments boxes still drawn with the Android layout) |
| `nicknameStrip` — the 「用微信昵称」 strip above the keyboard in a mini program's nickname field | calibrated: iOS · 8.0.80 (0.1%), Android · 8.0.79 (0.2%) |
| `plusMenu` on Android, `oa-folder` push cards (`groups`) on Android, Android first-拍一拍 tip (`sheet: {kind: "tip"}`) | calibrated: Android · 8.0.79 (0.2–1.8%) |
| `location` / `card` / `file` / `video` / `channels` / `record` messages, their chat-row previews, the `chat-record` page, 多选 › 转发 sheet, and the article ··· menu (`sheet: {kind: "article-menu"}`) | calibrated: iOS · 8.0.80 (0.6–2.1%; file and video drawn like Android, not captured), Android · 8.0.79 (0.9–2.0%) |
| mini-program location sheet (`sheet: {kind: "mp-location"}`), 收藏 bar (`favToast`), titled `alert` (iOS first 收藏), 删除 confirm (Android `alert` with two buttons, iOS `actions` sheet), the 朋友圈 ·· menu (`moments` `menu`), the no-network strip (`chat-list` `netError`) | calibrated: iOS · 8.0.80 (0.8–1.1%), Android · 8.0.79 (1.3–2.1%); iOS 朋友圈 menu and no-network strip captured in loop 24 |
| iOS 朋友圈 feed (`moments`, own iOS metrics, `full`), iOS no-network title + strip, iOS hide confirm (`swipe.confirm`), Android hide tip / confirm and 删除该聊天 confirm, muted 「[N条]」 rows, 群公告 bar + message (`noticeBar`, `todo`), 聊天信息 with notice / 群管理 / muted sub-rows, iOS 发现 with 朋友圈 | calibrated: iOS · 8.0.80 (1.0–2.7%), Android · 8.0.79 (1.3–2.3%) |
| `group-create` (+ › 发起群聊), `f2f` (面对面建群 keypad / matched), the new group's first notices (`chat` system lines), `group-notice-edit` (the owner's 群公告 editor + publish confirm, iOS), `channels` (视频号 feed), `folded-chats` and the 「折叠的聊天」 row, `group-info` `folded`, iOS 「发表文字」 (`moments-compose` without `link`), iOS 「删除并清空记录」 swipe confirm | calibrated: iOS · 8.0.80 (0.1–2.1%), Android · 8.0.79 (0.7–2.2%); folding seen on iOS only |
| 逐条转发 | not built |


For Android, put `"version": "android-8.0.79", "device": "xiaomi17promax"` in the scene; the default stays iOS.

A typical mini-program path: `chat` (a `miniprogram` card in a group) → `miniprogram` with `splash: true` (iOS) or `loading: true` (Android) → `miniprogram` page; the capsule ⦿ returns to the chat, ··· opens `sheet: {kind: "capsule-menu"}`.

A typical reach path takes three screens: `chat-list` (the 「服务号」 entry lifts with `[1条通知]`), `service-folder` (the notice card), `chat` (the full template card in the account's chat). `references/wechat-facts.md` says which of these transitions are verified.

The renderer core is `renderer/core.js` (no file system; the Node host is `renderer/components.js`, the file-system-free entry is `renderer/browser.js` with icons in the generated `renderer/assets.js` (`scripts/build-assets.mjs`), the try-it page's host is `workbench/sim.js`). `npm test` runs `calibration/transcript-test.mjs`.

If asked for a screen that is not built yet, say so and offer the closest built one rather than improvising a lookalike.

## Use it like a phone (interactive)

For UX evaluation, don't stop at stills: walk the flow. The simulator keeps a world (chats, followed accounts, notices, clock, screen stack); taps and outside events change it under rules marked `verified` (seen on a device), `doc` (official docs, `references/wechat-rules-docs.md`) or `assumed`.

- People: https://guangzhoushanyougame.github.io/wechat-ui-sim/workbench/
- Agents: MCP server `scripts/mcp-server.mjs` (`wechat_reset/screen/tap/back/event/compare/log/rules`, PNG on request) or the shell `scripts/sim.mjs`.
- Comparing channels for one message (template notice vs customer-service vs subscribe message vs group card): `scripts/compare-plans.mjs plans.json --png dir` or `wechat_compare`. Report the 「未验证」 rules it lists alongside any conclusion.

Details and the world/plan formats: `references/interactive.md`.

## Responsible use

Output carries a small 「效果图 · mockup」 mark by default. Keep it on anything that leaves the team. Set `"watermark": false` only for internal pixel comparison. Never use this to fabricate chat records, payment screens or notifications presented as real.

## Keeping it current

`calibration/RUNBOOK.md` explains how to capture goldens from real phones and diff the renderer against them (`calibration/compare.mjs`). Each WeChat version gets its own token set in `renderer/tokens.js`, so older mockups keep rendering as they looked.
