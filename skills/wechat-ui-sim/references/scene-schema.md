# Scene schema

A scene is one JSON object describing one screen.

## Top level

| field | type | default | meaning |
|---|---|---|---|
| `screen` | string | `chat-list` | which screen to draw |
| `device` | string | `iphone11` | `iphone11` (414×896 @2x, calibrated), `iphone15pro` (393×852 @3x), `iphone-se` (375×667 @2x), `xiaomi17promax` (Android, 400×869 @3x, calibrated; use with `version: android-8.0.79`) |
| `version` | string | `ios-8.0.80` | token set, see `versions.md`: `ios-8.0.80` or `android-8.0.79` |
| `name` | string | | HTML `<title>` |
| `watermark` | string \| false | `效果图 · mockup` | text of the corner mark; `false` removes it |
| `homeIndicator` | bool | false | draw the iOS home bar (WeChat's own tabs do not show it) |
| `statusBar` | object | | see below |

### statusBar

| field | default | |
|---|---|---|
| `time` | `9:41` | |
| `battery` | 100 | 0–100 |
| `charging` | false | green battery |
| `batteryPercent` | false | number inside the battery |
| `signal` | 4 | bars, 0–4 |
| `dark` | false | white icons |

## `chat-list`

Android (`version: android-8.0.79`): the title has no space before the count (`微信(1)`; the test phone showed `WeChat(1)`, so `title: "WeChat"` reproduces it), search and + sit in the nav bar and there is no search strip, pinned rows share the header grey, and the gesture bar is drawn under the tab bar. `tabLabels: {"chats": "WeChat"}` renames a tab label.

| field | | |
|---|---|---|
| `title` | `微信` | nav title before the count |
| `unreadTotal` | sum of unmuted `unread` | number in `微信 (N)` and on the tab; 0 hides it |
| `tabBadges` | | extra tab badges, e.g. `{"discover": "dot", "contacts": 1}` |
| `chats` | [] | rows, in display order; pinned rows are moved to the top |
| `scrollY` | 0 | the list scrolled up by this many points under a fixed header. iOS: the search strip scrolls away with the rows and a hairline appears under the nav; past the strip (scrollY > 52) a search icon joins the + (`navSearch` forces it on or off). Android: rows slide under the header. Calibrated: iOS 8.0.80 (58pt 2.2%, 52pt 2.0%), Android 8.0.79 (379dp, the end of a 15-row list, 1.6–1.8%) |
| `desktopBar` | | `true` or a text: the 「已登录Mac，手机通知已关闭」 strip (monitor glyph, 48pt) above the rows while the account is logged in on a computer; under the search strip on iOS, under the nav on Android. Calibrated 2.1% iOS, 1.5–1.9% Android |

### chat row

| field | | |
|---|---|---|
| `name` | | title |
| `avatar` | `auto`: a library photo picked by name | a library id (`shiba`, `woman-cafe-selfie`, … see `avatars.md`); `auto` / `auto:<category>`; a built-in drawing (`oa-folder` = 「公众号」 entry, `service-folder` = 「服务号」 entry, `file-helper`, `service-notice` = 「服务通知」 (megaphone on Android), `kf-folder` = 「客服消息」); an image URL or data URI; `{"text","color"}` for a lettered tile; `{"group": [...]}` for a 1–9 tile group avatar |
| `preview` | | second line |
| `time` | | right-aligned, e.g. `09:30`, `昨天 23:36`, `星期日` |
| `unread` | | number → red count badge (99+ cap) |
| `dot` | false | red dot instead of a count |
| `pinned` | false | grey background, sorted to the top |
| `muted` | false | bell icon; unread shows as a dot |
| `notice` | | red prefix in the preview, e.g. `[13条通知]` on the 公众号 entry |
| `mention` | | red `[有人@我]` prefix (`true`) or custom text |
| `redText` | | a substring of `preview` drawn red, e.g. `"[语音]"` in Android's 「Ron: [语音] 10"」 row for an unplayed voice (1.9%) |
| `draft` | false | red `[草稿]` prefix before `preview` (text typed in the chat and left unsent). iOS sets the row time to when the draft was left and moves the row up; Android keeps the last message's time. Calibrated on both (1.9–2.1%) |
| `nameColor` | | `link` (the blue-grey #576b95 seen on some contacts) or any CSS colour for the name |
| `tag` | | `wecom` draws the WeCom (企业微信) group mark; `ai` the grey 「AI」 chip after an AI bot's name (微信 ClawBot; iOS 8.0.80, drawn and calibrated in the chat-list cases); any other string is drawn as small blue text |
| `pressed` | false | the row under a finger: #e7e7e7 (#d5d5d5 when pinned); pair with the list's `popup` (Android long-press) |
| `swipe` | | iOS left swipe: `true` draws 标为未读 (标为已读 when the row has `unread`/`dot`) / 不显示 / 删除 on the right and slides the row's text 59.5pt left; `{items: [{text, simId, w, bg}]}` overrides the buttons |

`popup` on the chat list (Android long-press menu): `{items: ["标为未读", …] or [{text, simId}], x, y, closeSimId}`. `x`/`y` are the finger (default x 200, y the middle of the `pressed` row); the 146dp menu starts 10.7dp left of it and opens 21.7dp below, or ends 22.4dp above when the tab bar is in the way. Calibrated on Android 8.0.79.

## `chat` — service-account or 1:1 chat page

Customer-service chats (微信客服 / 小程序客服, kf-chat.png on Android) add: `subtitle` (the company under the title), `titleArrow: true` (「>」 after the name, `data-sim="nav:profile"`), and on Android `inputFlush: true` (the input bar sits on the bottom edge). On a text message, `failed: true` draws the red round 「!」 left of my bubble (`data-sim="resend…"`), and `menu: [{id, text, prefix?, simId?}]` adds one blue line per choice under the text — prefix defaults to 「选：」, use `"prefix": ""` for 「确认执行」 / 「取消」 — each with `data-sim="msgmenu:<id>"` (or its `simId`). Calibrated on Android 8.0.79; on iOS these are drawn the same way but not calibrated.

| field | | |
|---|---|---|
| `title` | | nav title (the account or contact name) |
| `right` | `["person"]` | nav icons on the right: `person` (`data-sim="nav:person"`), `search`, `more` (`nav:more`) |
| `muted` | false | muted bell after the title (an account or chat with 消息免打扰 on) |
| `backBadge` | | number in the grey pill next to the back arrow |
| `transcript` | false | message column only, for embedding a conversation in a page: no status bar, nav, input bar, menu bar, home bar or overlays (sheets, toasts, `msgMenu`, `newMessages`). The canvas is the device's width and as tall as the messages; spacing is the full chat's, pixel for pixel (`calibration/transcript-test.mjs`). Margins: a leading time stamp sits flush at the top as it does under the nav (Android keeps its 10dp), any other first message gets `beforeTime` (12pt) above it; the bottom keeps WeChat's 12pt gap above the input bar. `{top, bottom}` (points) overrides them. The page reports its height to a parent frame (`postMessage({type: "wechat-ui-sim:height", height})`) and sets `data-height` on `<html>`. File-system-free entry: `renderer/browser.js` `renderTranscript(scene, {avatarBase?, avatarSrc?, official?})` |
| `msgsTop` | | offset of the first message from the top of the message area (points): pins the list there instead of anchoring it to the bottom, to reproduce a chat scrolled into its history |
| `msgMenu` | | long-press menu on a message (Android 8.0.79; iOS 8.0.80 has its own geometry and filled glyphs): `{at, items, left, top, arrowX, below}`. `at` = the held message's `simId`; without `top` the menu is placed on it (above, or below when there is no room). `items` default to the text-message set 复制 转发 收藏 删除 多选 / 引用 提醒 连续朗读 翻译 搜一搜; a link card has no 复制. Each action is `data-sim="msgact:<copy|forward|fav|delete|recall|multi|quote|remind|read|translate|search>"` (a message of mine under 2 minutes old has 撤回 in place of 删除; iOS draws the panel 337.5pt wide over my own message); the backdrop is `msgact:close`. On the held message set `selected: true` (text: highlighted with two green handles) or `pressed: true` (link card: greyed) |
| `navDivider` | false | hairline under the nav bar (WeChat shows it once messages scroll under it) |
| `input` | | `{"placeholder": "可按住 转文字"}` or `{"text": "…"}` for the input bar. `caret: true` draws the green caret after the text (always with `keyboard`). `quote: {sender, text}` is a 引用 draft: a grey 「sender：text」 box with ⓧ (`input:quote-close`) under the field, the bar 31pt taller (iOS). The mic leaves the field once there is text. Android with `text`: + becomes a green 「发送」 (`input:send`) and the field and smiley move left |
| `voiceRecording` | false | iOS 「按住 说话」 held down: 70% black over the page, a green bubble with a waveform, 「松手 发语音」, the curved bottom with 取消 (`input:cancel`) and 滑到这里 转文字 (`input:totext`); lifting the finger anywhere else is `input:release`. Calibrated on iOS 8.0.80 (0.5%). Android: 75% black, the green bubble at the top third, 「松手 发语音」, and the dark bottom with 取消 / 转文字 (0.8%). `"cancel"` is the finger slid onto 取消: on Android the bubble turns red and the label reads 「松手 取消」 (1.2%) |
| `keyboard` | | `true` draws the full keyboard; a number sets its height in points (the iOS short layout seen after @ is 227) |
| `inputMode` | | `"voice"`: the field becomes the white 「按住 说话」 pill (`input:hold`) and the voice icon a keyboard icon (`input:keyboard`) |
| `panel` | | `"emoji"` or `"plus"`: the 表情 / + panel under the input bar (WeChat's own art; iOS 386 / 274pt, Android 362.7 / 318.7dp tall). With `emoji` the smiley becomes a keyboard icon. `panelTab: "fav"` shows the 收藏 tab (骰子 at `panel:sticker-dice`; Android calibrated too), `"capture"` the 拍摄 tab (「拍自己的表情」); `panelSet: "single"` is the one-page + panel of a one-to-one chat or 文件传输助手 (照片/相册 拍摄 位置 收藏 个人名片 文件 音乐, no page dots); `panelPage: 2` the + panel's second page. Hotspots: `panel:tab-<search\|emoji\|fav\|capture>`, `panel:<tile>` (照片/相册 `photo`/`album`, `camera`, `voip`, `location`, `fav`, `grouptools`, `solitaire`, `live`, `card`, `file`, `music`), `panel:page1` / `panel:page2`. 红包 / 礼物 / 转账 are drawn but have no hotspot |
| `messages` | [] | top to bottom; when they overflow, the page sticks to the bottom like the phone |
| `menu` | | service-account custom menu instead of the input bar: `[{"title": "在线咨询", "mini": true}]`, 1–3 items; `mini` draws the mini-program mark, `mark: "chat"` a small speech bubble (Android); `sub: [{title, mark}]` (≤5) draws ≡ after the title and makes the item open a sub-menu (`mark`: `link` default, `mini`, `chat`, `none`). Keyboard toggle is `data-sim="menu:keyboard"`, items `menu:<i>`. Calibrated with one item (腾讯客服) and three items with sub-menus (招商银行), iOS 8.0.80 |
| `submenu` | | index of the item whose sub-menu is open: a #f7f7f7 card above the item, kept 8.5pt from the edge, rows `submenu:<i>`, tapping outside is `submenu:close` |
| `menuMode` | | `"keyboard"`: the account's menu is hidden behind the normal input bar, which then starts with a menu icon (`menu:toggle`) |
| `newMessages` | | the green 「N条新消息」 pill at the right edge: a number = bottom pill with a down chevron (a message arrived while the chat is open; calibrated on Android), `{"count": 15, "at": "top"}` = top pill with an up chevron (unread above when the chat opens; measured on iOS). Tapping it is `pill:new-messages`. With `keyboard` the bottom pill sits above the keyboard. Top pill calibrated on Android too (1.4%) |

On Android (`android-8.0.79`) the same `menu` / `submenu` / `menuMode` fields draw the Android variant: 16sp items, toggles without the caret, and a square white sub-menu with 56dp rows sitting on the bar, 11dp from the edge, no arrow.

Text bubbles wrap like iOS: a line-end 「，、。」 may hang past the text edge when that keeps the previous character on the line, and a closing bracket followed by 「，、；：」 squeezes the second mark (both done by a small script in the page, so keep JavaScript on when screenshotting).

Message kinds (`type`):

| type | fields | notes |
|---|---|---|
| `time` | `text` | centred time separator, e.g. `02:28`, `昨天 20:15` |
| `divider` | `text` (default 「以下为新消息」), `gapTop` | the line where the unread start after tapping a top 「N条新消息」 pill: grey text between two fixed hairlines (iOS 8.0.80, Android 8.0.79) |
| `text` | `from` (`them` \| `me`), `avatar`, `sender`, `text`, `failed`, `menu` | `sender` draws the grey name above the bubble (customer-service messages); the account's own replies have no name. `\n` breaks lines. `from: "me"` is my own green bubble on the right, calibrated in group chats (loop 18) and in a service-account chat (iOS 8.0.80, 2026-12-02: one character to four lines, 1.7%). On iOS, Latin letters and digits in a bubble are set without the CJK text's -0.41pt tracking (`chat.latinTracking`) |
| `link` | `from`, `avatar`, `sender`, `title`, `desc`, `thumb` (any avatar value), `source` | article / page card in a bubble, 258×122pt |
| `image` | `from`, `avatar`, `sender`, `src` (any avatar/image value), `pw`/`ph` or `w`/`h` | picture message, no bubble, 4pt corners. Give the picture's own pixel size as `pw`/`ph` and it is sized the way WeChat does: about the area of a 155pt square whatever the shape, the long side at most 207pt (iOS 8.0.80, a service account's images 2026-12-02: 200×200 → 155×155, 1920×1080 → 207×115, 1080×1920 → 114×207; the model gives 116 for the short side). Panoramas and long screenshots not seen; Android uses the same rule unverified. `w`/`h` (points) override; neither: 128×205 |
| `voice` | `from`, `avatar`, `sender`, `seconds`, `played`, `transcribe` | voice message: the seconds and a three-arc glyph (mirrored on my side), wider with length (iOS 92.5pt / Android 83.7dp at 3", then 9 per second: 155.5pt / 146.7dp at 10"; measured on both, 3–10 s; iOS 15" = 161pt, so 1.1pt per second past 10 s, longer not seen). iOS: the unplayed dot is 8pt, 12pt right of the bubble; a service account's 3" voice showed 「转文字」 and the 15" one right after it did not (pass `transcribe: true` per message). Their unplayed voice gets a red dot; Android also the 「转文字」 pill (`transcribe: false` hides it, `played: true` drops both) |
| `sticker` | `from`, `avatar`, `sender`, `sticker` (official key after `sticker-`, e.g. `dice-5`), `src` (any image value), `size` | big emoji / sticker with no bubble: iOS 50pt, Android 65dp |
| `location` | `from`, `avatar`, `sender`, `title`, `address`, `map` (any image value; default a drawn map), `pin` | 位置: white card (iOS 258pt / Android 250dp), place name, grey address, a map strip with a green pin |
| `card` | `from`, `avatar`, `sender`, `name`, `cardAvatar`, `company` (Android only), `verified`, `cardKind` (`"oa"` default / `"person"`), `label` | 名片: logo + name (Android: company line + blue tick), hairline, 「公众号名片」 / 「个人名片」 |
| `file` | `from`, `avatar`, `sender`, `name`, `size`, `ext` | 文件: name (2 lines max), grey size, file-type tile on the right (iOS assumed = Android) |
| `video` | `from`, `avatar`, `sender`, `cover`, `duration`, `w`, `h` | 视频: the cover at its aspect (default 109.7×200), white play ring, duration bottom-right (iOS assumed) |
| `channels` | `from`, `avatar`, `sender`, `cover`, `author`, `w`, `h` | 视频号 share: cover (Android 200×150dp, iOS 207×155pt), play ring, 视频号 mark + author at the bottom |
| `record` | `from`, `avatar`, `sender`, `title`, `lines` (≤3 shown), `label` | 合并转发 聊天记录 card: title, grey summary lines 「X: [位置] …」, hairline, 「聊天记录」 |
| `recall` | `sender`, `reedit`, `simId` | 撤回 notice: without `sender` 「你撤回了一条消息 重新编辑」 (重新编辑 in link blue, `data-sim="reedit:<id>"`; `reedit: false` drops it), with `sender` 「"sender" 撤回了一条消息」 |
| `broadcast` | `text` | Android: an account's 群发 text as a full-width white card, no avatar or tail, text inset ~32dp; `\n` pins the line breaks (Android 8.0.79, service-chat-welcome-history.png) |

Any `text` message also takes `quote: {sender, text}` (引用: a grey 「sender：text」 box under the bubble, on the bubble's own side, cut with … when long), `links: ["点这里进群"]` (those substrings are drawn in link blue; an item can be `{text, mark: true, simId}` to put the grey-circled mini-program link glyph in front, as in welcome texts) and `aiLabel: true` (adds 「内容由第三方 AI 生成」 under the bubble; Android writes 「内容由第三方AI生成」, no spaces). Short texts get a 45pt minimum bubble with the text centred.

WeChat's own emoji are written the way WeChat stores them: `"text": "收到[捂嘴笑]"`. A known name (微笑, 撇嘴, 色, 发呆, 流泪, 害羞, 呲牙, 偷笑, 捂嘴笑, 捂脸, 奸笑, 机智, 皱眉, 耶, 强, 握手, 抱拳, OK, 玫瑰, 爱心, 旺柴, 庆祝, 红包) draws WeChat's image when the official-asset directory has it (key `emoji-<pinyin>`, see below; 捂嘴笑 ships), otherwise the closest Unicode emoji (`[捂嘴笑]` → 🤭). Unknown names stay as bracket text, as WeChat shows them. Plain Unicode emoji (👋 ✅) are drawn by the system emoji font, as on the phone.

Official artwork. The Node host draws WeChat's logos, entry icons, menu marks, sheet tiles and emoji from `renderer/official/` (cropped from real screens; `manifest.json` lists what each platform has). `WECHAT_SIM_ASSETS=off` uses our own stand-in drawings instead; `WECHAT_SIM_ASSETS=<dir>` uses another directory of the same shape: `<dir>/<ios|android>/<key>.png` at native device pixels (iOS @2x, Android @3x; `<dir>/manifest.json` may set `{"scale": {"ios": 2, "android": 3}}`). Keys: `oa-folder`, `service-folder`, `file-helper`, `kf-folder`, `service-notice`, `mp-glyph`, `mp-link-mark`, `menu-mini-mark`, `menu-chat-mark`, `submenu-link-mark`, `submenu-mini-mark`, `submenu-chat-mark`, `wecom-tag`, `verified-badge`, `wecom-robot`, `tile-<name>` (capsule ··· menu), `shareimg-<name>` (wx.showShareImageMenu), `emoji-<pinyin>`. A key missing for a platform falls back to the drawing. The Tencent News avatar ships as `ios/avatar-tencent-news.png`; use it in a scene with a data URI or your host's image hook.

Chat-level extras: `typing: true` replaces the title with 「对方正在输入...」 (iOS only: Android 8.0.79 keeps the plain title while a reply is prepared, so the engine never sets it there and sets `pendingReplies: true` instead); `keyboard: true` lifts the input bar above a 301pt keyboard placeholder.
| `template` | `title`, `rows` (`[[label, value], …]`), `action` (default `查看详情`), `bell` (false hides the bell), `wrap` (true lets long values wrap instead of fading), `valueX` (label column width; on iOS it defaults to the longest label + 24.5pt, so 99.5 for 「公文发布人」 and 84.5 for 4-character labels; on Android WeChat widens it for 5-character labels, e.g. 110 for 「公文发布人」). A one-time subscribe notice (bizsend) has no bell: `"bell": false`; its chat-list row is `notice: "[服务通知]"` with the template title as `preview` | full-width template-message card with bell and ··· icons |
| `system` | `text`, `links` (substrings drawn in link blue), `gapTop` | grey centred notice, 14pt, e.g. 「"阿杰"邀请你加入了群聊…」 or the safety notice; a `\n` in `text` pins the line breaks (no other wrapping); `gapTop` overrides the space above it (Android rename notices sit a little lower than the model gives) |
| `miniprogram` | `from`, `avatar`, `sender`, `appName`, `appIcon` (any avatar value), `title`, `cover` (any avatar/image value, or `{page:{tag,text,footer}}` for a dark page card) | mini-program card, 258pt wide, cover 246×196.8 (5:4), footer 「小程序」 |

Group chats: set `title` to `名称(人数)`, `right: ["more"]`, and give others' messages a `sender` — it draws the grey name above the bubble. Every message may carry `simId`; it is written as `data-sim` on the tappable element (cards, bubbles, notices) for the interactive simulator.

Text wraps like iOS: 17pt body tracking, compressed 「」, and a paragraph-final 。！？ may hang past the line end.

## `service-folder` — inside the 「服务号」 entry

| field | | |
|---|---|---|
| `notices` | [] | each `{account, avatar, title, time, rows: [[label, value], …]}`; shown under 「N条通知」. A customer-service message is `{account, avatar, title, time, kf: true, peek}`: a one-line card 「<account>: <title>」 with a filled yellow bell and no rows, with `peek` (the previous unread item's text) showing underneath with a ⌄ (Android 8.0.79) |
| `noticeCount` | `notices.length` | the N in 「N条通知」 |
| `feed` | [] | 贴图 tiles, first four drawn: `{title, author, likes, image, authorAvatar}`; without `image` the tile shows the grey loading placeholder seen on the phone; a loaded tile (with `image`) puts a thumbs-up before `likes` |
| `feedTab` | `recommend` | `following` underlines 关注 instead of 推荐 |
| `tip` | | Android only: `true` shows the 「轻触可设置重要通知」 bubble with × (or pass your own text) |

## `service-notifications` — the 「服务通知」 page

Mini-program subscribe messages, WeCom notices and subscription notices to non-followers land here. Calibrated on Android 8.0.79; on iOS the same layout is used uncalibrated.

| field | | |
|---|---|---|
| `title` | `服务通知` | nav title (right: search and ≡) |
| `backBadge` | | number in the grey pill next to the back arrow (unread chats elsewhere) |
| `items` | [] | top to bottom: `{type: "time", text}` separators and `{type: "card", appName, appIcon, title, rows: [[label, value], …], actions: ["查看详情", "拒收该企业通知"], simId}`. Labels keep their own colon, e.g. `"企业："`. The first action row carries `simId` |

## `miniprogram` — a mini program's own screen

| field | | |
|---|---|---|
| `splash` | false | the launch screen: centred icon in a ring with the green loading dot, name below, capsule only |
| `appName`, `appIcon` | | splash name and icon (any avatar value) |
| `title` | | nav title (page) |
| `home` | true | the 回到首页 house icon left of the title (`data-sim="mp:home"`) |
| `navStyle` | `light` | `dark` draws white title/icons and a dark capsule (not calibrated) |
| `navBg`, `bodyBg` | white | nav bar and page background |
| `content` | | what the mini program shows under the 44pt nav bar: an HTML string (starts with `<`) or any image value (data URI, URL, library id), top-aligned |

The capsule sits at x 321, y 54, 87×32pt on every page: ··· (`data-sim="capsule:more"`) and ⦿ (`data-sim="capsule:close"`).

### Android 「通知」 list (service account)

`banner: {avatar, text, action}` adds the top white row (「二四 活页: [链接]  查看」). Cards with `divider: true` get the header hairline and the tighter service-account spacing; `bell: true` puts the bell at the end of the title row. Calibrated on Android 8.0.79.

## `service-notifications` on iOS — 「服务号通知」

Same `items` as above (`{type:"time"}` and `{type:"card", appName, appIcon, title, rows, actions, simId, bell}`); on iOS cards have the account header with a divider, a bell next to the title and 查看详情 >. `{type:"line", avatar, text, action, simId}` is a customer-service message as a one-line white row (24pt logo, 15pt text, blue 「查看」), as on Android. `title` defaults to 「服务号通知」; nav icons ≡ and ⚙.

## `service-folder` read state

`read: true` with one entry in `notices` draws the compact 「通知 … 账号 : 标题 >」 row instead of the cards (`notificationsSimId` makes it tappable).

## `kf-folder` — inside the 「客服消息」 entry

| field | | |
|---|---|---|
| `title` | `客服消息` | nav title (with search on the right) |
| `chats` | [] | ordinary chat rows (same fields as chat-list rows), one per customer-service conversation |

Calibrated on Android 8.0.79 (0.18%).

## `oa-folder` — inside the 「公众号」 entry

| field | | |
|---|---|---|
| `card` | | `{source, sourceIcon, title, meta, thumb, more}` — the newest article: source line, two-line headline, grey meta (`来源  7小时前`), 64pt thumbnail, `查看余下N条` row |
| `personBadge` | | red count on the person icon (the notification count) |
| `moreLabel`, `feedTitle` | `更多消息`, `看一看` | |
| `feed` | | 看一看 articles below the header, each `{title, image, imageHeight, source, simId}`: white rounded card, title (up to two lines), a 366pt-wide picture (`imageHeight`, default 155), grey source name. Calibrated on iOS 8.0.80. |
| `videos` | | up to two 看一看 video tiles `{image, simId}` side by side under the feed (260pt tall, play button) |
| `scrollY` | `0` | scrolls the content up by this many points (to show the feed) |
| `empty` | | `true` (or a text) = nothing but 「暂无消息」 under the nav: Android 8.0.79, an account that follows no subscription account |

## `oa-me` — the reader's own 公众号 page (the person icon in 「公众号」)

Grey page, back and a 「设置」 text button (`rightText`), then white rounded cards: `groups: [[{title, simId}], …]`, default 我关注的公众号 / 赞、收藏和最近阅读 / 赞赏和付费 / 划线和留言 / 稍后听和播放历史, then 通知. On iOS a 「浏览身份」 row comes first: `reader: {name, avatar}` (grey name, 32pt avatar). Calibrated on Android 8.0.79 (0.9%) and iOS 8.0.80 (0.9%, the owner-only 我的公众号 block is not drawn).

## `group-info` — 聊天信息 of a group (··· on a group chat)

`title` (default 「聊天信息 (N)」 / Android 「聊天信息(N)」), `members: [{name, avatar}]` (5 per row, `member:<i>`), `canAdd` (default true, `gi:add`), `canRemove` (the − tile, owner only), `name`, `notice` (iOS shows 「未设置」 when empty), `remark`, `myNick`, `muted`, `pinned`, `saved`, `showNames` (default true), `scrollY` to scroll down to 清空聊天记录 / 投诉 / 退出群聊. Rows: 群聊名称 `gi:name`, 群二维码 `gi:qr`, 群公告 `gi:notice`, 备注 `gi:remark`, 查找聊天内容 (Android 查找聊天记录) `gi:search`, the switches 消息免打扰 `gi:mute` / 置顶聊天 `gi:pin` / 保存到通讯录 `gi:save`, 我在本群的昵称 (Android 我在群里的昵称) `gi:nick`, 显示群成员昵称 `gi:shownames`, 清空聊天记录 `gi:clear`, 退出群聊 `gi:quit` (red). `groups` replaces the row groups. Platform differences: iOS white nav, Android grey nav and 背景 / 清空 / 投诉 in one card. Calibrated on iOS 8.0.80 and Android 8.0.79, top and bottom (1.3–1.6%, avatars masked).

## `sheet: {kind: "at-picker"}` — 选择提醒的人

Typing @ in a group: on iOS a sheet from 160pt over a 50% dim; on Android from 201.3dp with a left-aligned grey search field and 56dp rows (0.7%); ⌄ (`at:close`), 「选择提醒的人」, 多选, a search box, then the members grouped by initial (`members: [{name, avatar, initial}]`; `initial` defaults to the first Latin letter, else #) with the index on the right. Rows are `at:<i>`. Calibrated on iOS 8.0.80 (0.5%).

## `chat-info` — 聊天详情 of a one-to-one chat

`members: [{name, avatar}]` (the 48pt member tile), `pinned` (the 置顶聊天 switch, `data-sim="chatinfo:pin"`), `rows` to replace the default 查找聊天内容 › / 置顶聊天 / 设置当前聊天背景 › / 清空聊天记录 (each `{title, chevron, toggle, simId}`). Calibrated on iOS 8.0.80 with 文件传输助手 (0.8%). Android draws 「聊天信息」 on a grey nav with a hairline, 查找聊天记录 and a chevron on 清空聊天记录 (0.7%). A person's or a group's page has more rows and is not built.

## `webview` — WeChat's in-app browser

| field | | |
|---|---|---|
| `title`, `domain` | | the two-line title (fades out when too long) |
| `content` | | your page: HTML string or image value, from y = 92pt |
| `loading` | | 0–1, draws the green progress bar |
| `bodyBg` | `#fff` | page background |

× is `data-sim="web:close"`, ··· is `web:more`.

Over a webview (iOS 8.0.80):

- `sheet: {kind: "web-menu", domain, tiles?}` — the ··· sheet: grey 「此网页由 <domain> 提供」, two tile rows (星标 / 搜一搜 / 用其他应用打开, then 浮窗 NEW / 保存为图片 / 投诉 / 刷新 / 全文翻译 / 查找页面内容; tiles `web:<icon>`), 取消. `tiles` replaces the rows: `[[[label, icon, disabled, badge], …], …]`.
- `sheet: {kind: "actions", items, section}` — the picture long-press sheet: `section: {label, avatar, name, simId}` adds the 「前往图中包含的公众号」 block (83.5pt: grey label, 24pt logo and the account name) between the rows and 取消 (default `simId` `sheet:code`).
- `halfChat: {title, messages, input, top}` — an account chat docked over the page: 50% dim, sheet from `top` (224pt) with 12pt corners, a 64.5pt #ededed header (× `halfchat:close`, title, the floating-window button `halfchat:float`, 全屏 `halfchat:full`), then the chat (`messages` / `input` as for `chat`). Seen once; how it is reached is not known.

## `image-viewer` — a picture full-screen (Android)

| field | | |
|---|---|---|
| `image` | | any avatar/image value |
| `imageW`, `imageH`, `imageTop` | screen width, = width, centred | the picture's box |
| `spinnerToast` | | `{text, top, minH, padT, padB, radius}`: WeChat's blocking spinner toast, 132dp wide #4c4c4c, 40dp ring over 17sp white text (「已扫描，正在处理...」, 「正在加载」; the follow toast 「正在添加...」 is `minH: 134.7, radius: 8`). Works on any screen; add `dim: true` (or an alpha) to darken the whole page under it |

Black page, dark status bar, grey gesture bar. The picture is `data-sim="image:longpress"`. `sheet: {kind: "image-actions", recents, code}` is the Android long-press sheet: 「转发给」 with up to four `recents: [{name, avatar}]` and a dashed more tile, two rows of WeChat's tiles (`image:send` … `image:chats`), then the code it found, `code: {avatar, name, sub}` (default sub 「公众号二维码」, `image:code`), and 取消. Calibrated on Android 8.0.79 (0.3–0.8%, the picture masked); iOS not seen.

## `share-picker` — 「选择聊天」

`chats: [{name, avatar, count, tag, current, folder, pinned, simId}]` — `count` draws 「(198人)」, `current` draws 「当前聊天」, `tag: "wecom"` the WeCom mark, `folder` a chevron (Android 「客服消息」), `pinned` the grey pinned-row background (Android). 关闭 is `data-sim="picker:close"`. On Android (`android-8.0.79`) the screen has a ⌄ close button, `recents: [{name, avatar}]` draws the grey 「最近转发」 strip (plus an empty dashed tile), and the list header reads 创建聊天 | 转到WeCom; the 「发送给：」 sheet and the subscribe / privacy / share-image sheets use Android geometry.

## `miniprogram` extras

`back: true` puts a back arrow (`mp:back`) where the home button is, for pages below the first. `customNav: true` is a page that draws its own top bar (navigationStyle custom): WeChat keeps only the status bar and the capsule, and `content` starts right under the status bar. `loading: true` (or a width in pt) draws the green progress line under an empty nav bar — Android shows this instead of the icon splash. On iOS the line is 80pt of #00bf12. `capsuleLabel: {icon, text}` draws the grey label WeChat puts left of the capsule while a page loads (iOS 8.0.80: the mini program's icon and 「<小程序>小程序提供服务」, seen on a first-visit loading page).

## `plusMenu` — the chat list's + menu (iOS)

`plusMenu: true` on a `chat-list` scene opens the menu under the +: a #4c4c4c panel at x 270–402, y 97–309 (radius 3) with an arrow up to the +, four 53pt rows 发起群聊 / 添加朋友 / 扫一扫 / 收付款 (glyphs cropped from the phone, white 17pt labels), the list behind not dimmed. Targets `plus:open` (the + itself), `plus:group|add|scan|pay`, `plus:close`. iOS 8.0.80, chatlist-plus-menu.png 2.0%. Android: a 150dp-wide panel at the right (top 102.7, radius 5) with 56.7dp rows, same targets (1.8%).

## `msgBanner` — in-app message banner (any screen)

`msgBanner: {name, avatar, text, simId}` drops WeChat's own message banner over the top of the screen: a #f1f1f1 card 16pt from the sides at y 56–112 (radius 14, soft shadow), 40pt avatar, the chat name (15pt semibold) over a one-line preview. Seen when a reply arrived while a link page was open (iOS 8.0.80, webview-msg-banner.png 0.3%, webview-msg-banner-gate.png 0.3%); it goes away by itself after 4–6 s. Android not seen.

## `oa-following` — 「我关注的公众号」

| field | | |
|---|---|---|
| `tabs` / `active` | `["最近更新", "最近关注"]` / 0 | the two grey pills (`oafollow:tab0`, `oafollow:tab1`) |
| `accounts` | [] | followed **subscription** accounts only: `{name, avatar, verified (default true: the blue mark), time, preview, simId}`; 72pt rows with a round 48pt avatar on white, then a 「— • —」 end mark |
| `emptyText` | `暂无关注的公众号` | shown on the grey page when `accounts` is empty |

Calibrated: iOS 8.0.80 (one account, 0.5%), Android 8.0.79 (empty, 0.1%).

## `toast` and `hotspots`

`toast: "已复制 · …"` (and optional `toastTop`) draws the dark centred toast. On Android, `toastApp: "wechat"` draws the phone's own toast instead: a #f5f5f5 pill with WeChat's app icon and the text (「已置顶」 / 「已取消置顶」 after the row menu), centred at 725.7dp (HyperOS, Android 8.0.79). `hotspots: [{x, y, w, h, target, label}]` adds tappable rectangles (in points) over any screen, so an image of your own page can be clicked through in the interactive mode.

## `sheet` — half-screen overlay on any screen

Add `"sheet": {…}` to any scene; the screen underneath is dimmed.

| kind | fields | |
|---|---|---|
| `follow-reddot` | `title`, `text`, `button`, `appIcon` | shown right after following an account: 「公众号消息将用小红点提醒」; button `data-sim="sheet:ok"` |
| `capsule-menu` | `appName`, `company`, `appIcon` | the capsule ··· menu: header, 12 tiles (转发给朋友 … 翻译; 当前页面不可分享 greyed, NEW on 浮窗), 取消 (`data-sim="sheet:cancel"`) |
| `subscribe-auth` | `appName`, `appIcon`, `items: [{title, on}]`, `keep` | wx.requestSubscribeMessage popup; switches `switch:<i>`, `sheet:keep`, `sheet:deny`, `sheet:allow` (grey until a switch is on) |
| `privacy` | `appName`, `guide` | 「用户隐私保护提示」 with 拒绝 (`sheet:deny`) / 同意 (`sheet:allow`) |
| `share-confirm` | `to`, `toAvatar`, `card: {appName, appIcon, title, cover}`, `message` | 「发送给」 sheet over the picker: 取消 (`sheet:cancel`) / 发送 (`sheet:send`) |
| `share-image` | `image` | dark wx.showShareImageMenu with the image and five tiles (`share-image:<i>`), × (`sheet:cancel`) |
| `phone-auth` | `appName`, `appIcon`, `reason`, `number`, `numberLabel`, `deny`, `other` | wx getPhoneNumber: 30% dim, a #f7f7f7 sheet with the app, 「申请获取并验证你的手机号」, `reason`, the bound number as a white card with a green tick (`numberLabel` default 「微信绑定号码」), 不允许 (`sheet:deny`), 「使用其它号码」 (`sheet:other`); the number card is `sheet:allow`. Calibrated on iOS 8.0.80 (1.3%) and Android 8.0.79 (1.1%) |
| `tip` | `title`, `text`, `button` | Android one-time tip after your first 拍一拍 (「撤回拍一拍消息」): 60% dim, white sheet from 595.7dp, grey button (`sheet:ok`) |
| `article-menu` | `account: {name, avatar}`, `recents` (Android), `tiles` | a 公众号 article's ··· menu: logo + name ›, (Android) 「转发给」 recent chats, two rows of tiles, 取消. Tiles `artmenu:<key>`, name `artmenu:account` |
| `location` | | Android location-permission sheet (seen over 「服务号」): white panel from 483dp with no dim, × , a pin, title and note, 拒绝 (#f2f2f2) / 允许 (green), 「如何管理权限」 |

## `service-profile` — a service account's profile page

Measured on Android 8.0.79 and iOS 8.0.80 (service-profile-followed.png on each phone).

| field | | |
|---|---|---|
| `name`, `avatar` | | 80dp round avatar, name 21px |
| `company` | | with the blue verified mark (`verified: false` hides it) |
| `region` | | grey line, e.g. 美国 |
| `renamedFrom` | | adds 「关注时账号名为"…"」 |
| `desc`, `descLines` | | description; lines are estimated when not given |
| `followed` | true | 已关注服务号 + 私信 (`data-sim="profile:chat"`), or a green 关注服务号 (`profile:follow`) |
| `tabs`, `tab` | `["文章","服务"]`, 0 | tabs under the buttons; 服务 gets ≡ |
| `expect`, `expectText` | true | the 「作者近期没有发表内容 · 期待更新」 card |
| `stats` | | grey line under the description, e.g. 「20篇原创内容」 (iOS) |
| `feed`, `feedTitle` | [], `贴图` | 贴图 section: header 「贴图 … 全部」 and up to two cards `{image, title, date, likes}` side by side (iOS 8.0.80) |
| `posts` | [] | `{date, title, image, meta}` cards below |
| `pager` | false | the 「— • —」 page indicator under the posts (Android) |
| `accountType`, `navTitle` | | `"subscription"`: 关注公众号 / 已关注公众号, and 私信 also before following (`chatUnfollowed` overrides); `navTitle: "公众号"` for the nav |
| `channel` | | link-blue 「视频号: <name>」 line under the description (before `stats`) |
| `likes` | | `{up, heart}`: grey 「共获得 👍up ♡heart」 line under `stats` |
| `shop` | | `{name, action}`: a #fafafa 48pt row under the buttons, 小店 glyph + name, grey 「进店 >」 (`profile:shop`) |
| `pinned` | | the 「置顶」 section first in the feed: `{count}` = a collapsed 「N条内容 ⌄」 row (followed), `{card: {image, title, meta}}` = the pinned article card (not followed); `profile:pinned` |
| `grid` | | `[{image, title, date, likes}]`: the 贴图 tab as a 2-column tile grid with no header (service account with tabs) |

Subscription-account profile and the tabbed service profile: iOS 8.0.80 (oa-sub-profile-followed / -unfollowed, service-profile-with-tabs-unfollowed; 1.9–2.6%, photos masked). Android 8.0.79 (36氪, 1.8%): a subscription account uses the `profile.sub` tokens (14dp description, short 「关注」 on a wider green button, tighter 置顶 block); Android keeps `pinned.card` after following. Set `expect: false` when `pinned` or `grid` is given (the engine does).

Nav: back, search, ··· (`nav:more`). Combine with `sheet: {kind: "actions", items: [...]}` for the ··· menu.

## `service-settings` — a service account's 设置 page

`groups: [{header?, rows: [{title, switch?: bool, value?, simId?}], note?}]`; rows without `switch` get a chevron, with `value` as grey text before it. `header` is a grey line above the group (`headerPadT`, `headerPadB`, `headerColor` tune it); `topGap` on the scene overrides the space under the nav. `muted: true` puts the muted bell after the title. Measured on Android 8.0.79 and iOS 8.0.80 (service-settings.png). On iOS each switch sits in its own group with its own note; 消息免打扰's note reads 「开启后，所有通知将用红点显示，不再显示未读数字」.

## `mp-settings` — a mini program's own 设置 and 通知管理 (capsule ··· › 设置)

`page: "settings"` (default): grey header 「允许"<appName>"使用」 over 订阅消息 ›, then 个人信息与权限使用记录 ›. `page: "notify"` (订阅消息 opens it, titled 通知管理): 接收通知 (`receive`, default on), then, under 「允许"<appName>"发送以下通知」, one row per `templates: [{title, value}]` (`value` the kept choice: 接收 / 接收并提醒 / 不接收; or `on: false`). `page: "template"` is one template's own page (`title`, `choice` 0–2): 接收 / 接收并提醒 (with 「设置后，将通过消息横幅提醒你」) / 不接收 (`mpset:choice:<i>`), a green tick on `choice`, then 「查看消息示例」 (iOS 8.0.80, 0.5%). With `receive: false` the template list is not drawn (assumed). Calibrated on iOS 8.0.80 (0.4% each, 活页 LivePage with one template). Android is drawn with the Android settings tokens, not seen.

## `sheet: {kind: "actions"}` — bottom action sheet

`items: [{text, red?, simId?, avatar?, h?}]`, then a gap and 取消 (`sheet:cancel`). `rowH`, `gap` and `cancelH` override the row, gap and 取消 heights; an item's `avatar` draws a 20pt thumbnail under its text (the mini program's chooseAvatar sheet: 用微信头像 / 从相册选择 / 拍照, iOS 0.4%, Android 0.4%) and `h` sets that row's height. `title` adds a grey question above the rows (iOS 撤回: 「撤回该条消息?」, 64.5pt). Dims the page at 60%. Measured on Android 8.0.79 (service-profile-more-*.png).

## `alert` — centred dialog on any screen

`alert: {text, button?, buttons?}` draws WeChat's own centred alert over a dim: `text` (`\n` for line breaks), one button (default 「知道了」, `alert:ok`) or `buttons: [text, …]` (`alert:<i>`). Seen when a member who is not the owner taps an empty 群公告: iOS 「只有群主或群管理员才能修改群公告。」, Android 「只有群主及管理员可以编辑群公告」 (1.8% / 1.5%).

## `oa-folder` extras

`noticePill: {avatar, text, simId}` puts the grey 「N条新通知 >」 pill (round account avatar, 15pt text) above the article card; the card then starts 20pt below it. WeChat shows it after a followed account sends a 私信 such as its welcome; it opens `oa-messages`. Calibrated on iOS 8.0.80.

## `oa-messages` — 留言 / 赞 / 私信

| field | | |
|---|---|---|
| `tabs`, `active` | 留言 / 赞 / 私信, 2 | three tabs in the nav bar, the active one black with a short underline |
| `badges` | | `{"2": "+1"}`: red 「+N」 after a tab label |
| `messages` | [] | `{name, avatar, time, text, links: [...]}`: 40pt round avatar, name + grey time, then the text (16pt, `\n` for line breaks, `links` drawn blue) |
| `end` | true | the 「— · —」 mark under the last message; with no `messages` it is the empty tab (the mark alone, 27.3 under the nav) |

Calibrated on iOS 8.0.80 (a subscription account's welcome 私信; empty 留言 and 赞 tabs 0.1%). Long CJK text may wrap one character earlier than on the phone. Android 8.0.79 (`t.oaMsg`): 15dp text on 21dp lines, no bracket squeeze or CJK/Latin spacing, tabs 89dp apart (2.8% with the phone's line breaks written as `\n`; links may contain `\n`; empty 留言 tab 0.2%). 「公众号」 › person icon › 通知 opens this page on 留言. The 赞 list with entries is not built.

## `oa-more` — 「更多消息」 inside 「公众号」

`title` (default `更多消息`). With neither `groups` nor `chats` it is the empty page WeChat shows (nav bar only).

`groups`: one white card per account push, `{account, avatar, time, cover: {title, image}, articles: [{title, thumb}], folded}`: header (28pt avatar, account name in link blue, grey time), the lead article's 169pt cover with its headline over it, one row per further article (two lines at most, 64pt thumbnail), and `folded: N` adds the 「余下N篇 ⌄」 footer (leave it out once unfolded). `chats` (ordinary chat rows) is the older fallback.

Calibrated on iOS 8.0.80: empty state; a 36氪 push folded 0.5% and unfolded 1.8% (cover and thumbnails masked). Android not seen.

## `recent-drawer` — 「最近」, pulled down from the chat list

| field | | |
|---|---|---|
| `apps` | [] | up to 8 recently used mini programs, four per row: `{name, icon (any avatar value), tag (true = 体验版, or text), simId}` |
| `title`, `searchPlaceholder`, `hint`, `sectionTitle`, `emptyText`, `peekTitle` | 最近, 搜索小程序, 听音乐可前往「发现 > 听一听」, 最近使用的小程序, 刚刚看过的直播、视频、文章等将出现在这里。, 微信 | `hint: false` hides the hint |

No status bar; the bottom 「微信 ⊕」 bar is `data-sim="drawer:close"`; `peekTitle` carries the count as on the phone, 「微信 (3)」. Calibrated on iOS 8.0.80 (1.0%, icons masked).

iOS also takes `sections: [{title, apps}]` (each title 34pt above its icons, the next title 112pt under the last row; the empty-state line moves down under the last section), as WeChat shows once something is in 我的小程序: 「最近使用的小程序」 then 「常用的小程序」. An app with `held: true` is the long-pressed one: 71pt, at half opacity, no name; the bottom bar then becomes the two drop zones 「拖动到此处添加为我的小程序」 (#515151, `drop:mine`) | 「拖动到此处删除小程序」 (#dc4946, `drop:delete`), glyphs from `official/ios/drawer-*`. `pullY` moves everything under 「最近」 down, as when the drawer is dragged further. Calibrated on iOS 8.0.80 (1.0–1.5%, other mini programs' icons masked; 活页's own logo drawn).

Android (`version: "android-8.0.79"`) keeps the status bar (`statusBar`), puts a small 「搜索」 pill (`searchLabel`) right of the title, has no hint, and takes titled sections instead of one grid: `sections: [{title, more, apps}]` (`more: true` = 「更多 >」; up to 8 apps each, 4 per row). `peekTitle` is the chat-list title with its count (`WeChat(4)` on an English phone); the bar also repeats the search and + icons. `apps` alone still works (one 「最近使用的小程序」 section). Calibrated on Android 8.0.79 (1.5%, icons masked).

## `wecom-group` — 企业微信 5.0.7 group chat with a group-robot news card

Not WeChat: this is the WeCom app (企业微信 5.0.7, Android), for checking what a 群机器人 webhook `msgtype: news` message looks like in a WeCom group. Use `version: "android-8.0.79"`, `device: "xiaomi17promax"` for the status bar.

| field | | |
|---|---|---|
| `title` | | nav title, e.g. 「项目群(3)」 |
| `messages` | [] | `{type: "time", text}`; `{type: "system", text, links: [...]}` (grey centred lines, `links` drawn blue); `{type: "news", sender, avatar?, title, desc, image}` — robot avatar (default blue robot icon), sender name, 256dp-wide white card: cover cropped to 256×156, title up to two lines, grey description up to four lines |

Calibrated against one Android 16 · WeCom 5.0.7 capture (2.0%, cover masked). iOS WeCom, multi-article news, markdown / text / template_card robot messages are not built.

## `discover`, `contacts`, `me` (the other tabs)

Shared: `statusBar`, `unreadTotal` (the 微信 tab count), `tabBadges`, `tabLabels`. Each tab is tappable (`tab:chats|contacts|discover|me`).

- `discover`: `groups` — array of groups, each an array of rows `{key, title, value, dot, thumb}`. `key` picks WeChat's glyph (iOS: channels live scan listen kankan search nearby game miniprogram; Android: moments channels scan search nearby miniprogram wechatout); `value` is grey text left of the chevron (`\n` for two lines), `dot` a red dot after it, `thumb` an avatar-style image (36pt) with the dot on its corner. Default rows follow the captured account per platform.
- `me`: `name`, `wxid`, `avatar`, `groups` (keys iOS: service fav moments works sticker settings; Android: pay fav moments shop sticker settings).
- `contacts`: `entries` (default: 新的朋友 群聊 标签 公众号 服务号; Android adds 仅聊天的朋友), `sections: [{title, rows: [{name, avatar, tile}]}]` (`tile: "wecom"` for the enterprise entry), `index` (the letters on the right).

## `moments-compose`

分享到朋友圈 for a link: `link: {title, thumb}`, `text` (empty shows 「这一刻的想法...」), `visibility` (default 公开). 发表 is drawn, never modelled.

## `search` — 搜索

Opened from the chat-list search (`search:open`). `query` ('' = empty page), `recent` (最近在搜, two columns, up to six; `recentMore` adds Android's 「展开」), `sections: [{title: '群聊', rows: [{name, avatar, count}]}]` (hits; the query part green), `suggestions` (搜一搜 rows; default `[query]`), `keyboard` (false, or a height), `aiPill` (false hides WeChat's AI pill on the empty page). Targets `search:field`, `search:clear`, `search:recent:<i>`, `search:open:<name>`, `search:web:<i>`, `nav:back`. In the engine, typing sets the query and hits are chats whose name contains it.

## `article` — a 公众号 article

`content` (an image or HTML for the article itself), `account: {name, avatar, verified, followed}` (iOS shows 「+关注」 when `followed: false`), `counts: [赞, 分享, 推荐, 留言]`. Targets `nav:back`, `nav:more`, `article:like|share|heart|comment|follow|profile`. The engine opens it from 公众号 cards.

## `moments` — 朋友圈

- `cover` (image), `me: {name, avatar}`: the top of the feed; first post at 422dp. Or `top` (dp, may be negative): a scrolled feed under a grey 「朋友圈」 nav, the first post's hairline at `top`.
- `posts: [{name, avatar, text, images, orient, link: {title, thumb}, time, location, likes: [names], comments: [{name, to, text}]}]`: one image is 150×200 (`orient: "landscape"`: 200×150); 2–9 make a 99dp grid (4 → 2×2); `link` is the grey link / music card. A name with an emoji makes its line taller, as on the phone.
- Targets `nav:back`, `moments:camera`, `moments:more:<i>` (the ·· button; `menu` below opens its box). Both platforms calibrated; iOS has its own metrics (378pt cover reading 「轻触设置相册封面」 when empty, 43pt avatars, 86pt grid, single image 180pt on its long side). `full: true` on a post adds the blue 「全文」 under a folded text (`moments:full:<i>`).

## `nicknameStrip` — 「用微信昵称」

`nicknameStrip: {name}` on a `miniprogram` scene: the grey band with the WeChat nickname card (`mp:nickname`) above the keyboard, shown when a page's nickname input (type="nickname") is focused.

## Chat additions (loop 20)

- message `{type: "pat", actor, target, suffix}` — 拍一拍; `actor` / `target` a name or `"me"` (→ 我); or `text` verbatim. iOS semibold with spaces, Android regular without.
- `multiSelect: {selected: [message index]}` on a `chat` scene — 多选 mode; `selectTo: true` adds 「↑ 选择到这里」.
- `image-viewer` on iOS: `toolbar: false`; `sheet: {kind: "image-actions", code: {}}` for the iOS long-press sheet with 识别图中二维码.

## Loop 22 additions

- Message types `location`, `card`, `file`, `video`, `channels`, `record` (table above). Row previews: `[位置] X`, `[公众号名片] X`, `[文件] X`, `[视频]`, `[视频号] X的视频`, `[聊天记录]`.
- `chat-record` — the page a 聊天记录 card opens: `title`, `date` (nav subtitle), `items: [{sender, avatar, time, message, simId}]`; the avatar only where the sender changes, each card on #f7f7f7, a hairline from x64. Android times read HH:MM:SS, iOS HH:MM. Calibrated both (0.8–0.9%).
- `sheet: {kind: "share-confirm", card: {type: "record", title, lines}}` — 「发送给」 after 合并转发: a small 聊天记录 card, the sheet starts lower (drawn from the goldens, not calibrated).
- `sheet: {kind: "actions", items: [逐条转发, 合并转发]}` is the 多选 › 转发 sheet (calibrated both, 0.6–1.1%). In 多选 mode the bar's 转发 is `data-sim="ms:forward"`.

## Loop 23 additions

- `sheet: {kind: "mp-location", appName, appIcon, title, text, guide}` — a mini program asking for the location (wx.getLocation): white sheet (iOS from 576pt, Android from 553.3dp), logo + 「<app> 申请」 + ⓘ, `title` (default 「获取你的位置信息」), the developer's purpose `text`, 拒绝 (`sheet:deny`, grey with green text) | 允许 (`sheet:allow`), unticked 「已阅读并接受《<app>小程序隐私保护指引》」 (`sheet:guide`). Calibrated both (0.8% / 1.3%).
- `favToast: true` (or `{text, action}`) on any screen — the dark bar 「✓ 已收藏 … 添加标签 >」 16 above the input bar after 收藏 (`fav:tags`). Calibrated both (1.1% / 1.4%).
- `alert` takes `title` (bold line above `text`; a blank line in `text` is a paragraph gap) — iOS 「如何查看收藏」 after the first 收藏 (1.0%). Buttons now get a hairline between them, and `color` per button: Android 删除 confirm 「确认删除？」 取消 | 删除 (`#eb5048`) (1.3%).
- iOS 删除 confirm is `sheet: {kind: "actions", title: "是否删除该条消息?", items: [{text: "确定", red: true}]}` (1.0%).
- `chat-list` `netError: true` (or a text) — the pink 「当前无法连接网络，可检查网络设置是否正常。」 strip with a red ! above the rows (and above `desktopBar`). Android 2.1%; iOS drawn the same, not captured.
- `moments` `menu: <post index>` — the ·· popup: a #4c4c4c box left of the ··, ♡ 赞 | ▭ 评论 (`moments:like:<i>`, `moments:comment:<i>`; a post with `liked: true` reads 取消), the rest of the page closes it (`moments:menu:close`). Android 1.7%.

## Loop 24 additions

- `chat-list` `netError` on iOS: the title reads 「微信 (未连接)」 and the strip is iOS's own — 48pt, #feeded, 「当前网络不可用，请检查你的网络设置」, a chevron at the right (2.1%). Android unchanged.
- Chat row `swipe: {confirm: "不显示该聊天"}` (or `{text, bg, simId}`) — iOS: after 不显示 the buttons become one orange 252pt confirm (`rowhide:confirm` by default) (2.0%).
- Android hide / delete a chat: `sheet: {kind: "tip", title: "不显示聊天后，聊天记录将不会被删除", text: "通过搜索聊天内容，可以找回这个聊天。", button: "我知道了"}` (first time only), then `alert` 「不显示该聊天?」 取消 | 不显示 (#eb5048); 删除该聊天 → `alert` 「删除后，将清空记录同时不显示聊天」 取消 | 删除 (1.3–2.3%).
- A muted group with several unread shows `preview: "[3条] LLLL: …"` (iOS, space) / `"[3条]X: …"` (Android, no space) — just preview text; the engine writes it (rule mutedCountPrefix).
- `chat` `noticeBar: {text, simId}` — the white 群公告 bar with an orange horn under the nav (iOS from 100pt, Android 96.3dp with a hairline under it); pair it with `msgsTop` so the first message clears it. Text message `todo: true` adds the blue 「设为群待办」 under the bubble (the owner's own notice, iOS). The notice itself is a text message 「群公告\n<text>」. iOS 1.8%, Android 1.9%.
- `group-info`: `notice` (text) shows under 「群公告」 in a taller row; `owner: true` adds 「群管理」; `muted: true` adds the indented 「折叠该聊天」 (`folded`) and 「以下消息仍通知」 › 「@我、@所有人和群公告」 rows (Android also a bell after the title); `canRemove: true` the − tile. iOS 2.2%, Android 2.1–2.2%.
- `discover` on iOS now lists 「朋友圈」 first by default (as with 朋友圈 shown in 发现页管理); a row takes `thumb` + `dot` for the newest poster (1.0%).

## Loop 25 additions

- `group-create` — + › 发起群聊: `contacts: [{letter, rows: [{name, avatar, checked}]}]`; 完成 turns green 「完成(N)」 once a row is `checked`. iOS 0.8%, Android 1.3%.
- `f2f` — 面对面建群: `stage: "keypad"` (`digits`: what is typed so far, each replacing a dot — assumed look) or `stage: "matched"` (`code`, `members: [{name, avatar}]`, 「进入该群」). iOS 0.5–0.6%, Android 0.7–0.9%.
- `group-notice-edit` — the owner's 群公告 editor (iOS): `text`, `keyboard: false`; add `alert: {text: "发布该公告会通知全部群成员", top: 368, bodyH: 104, buttons: [{text: "取消"}, {text: "发布", color: "#576b95"}]}` for the confirm. `alert.bodyH` sets the text area height of any alert. 0.3–0.7%.
- `channels` — 视频号 feed: `tabs`, `active`, `video` (image) or `text` (centred lines on black), `caption` (lines), `duration` (iOS), `friendLike: {thumb, text}` (Android), `progress`, `author: {name, avatar, verified, sub}`, `counts: {like, share, fav, comment}`. iOS 0.3% (photo masked), Android 0.7%.
- `folded-chats` — the 「折叠的聊天」 page: `chats` (rows as in `chat-list`, muted by default), `backBadge`; with no chats it shows 「暂无聊天」. 0.1–0.2%. In `chat-list` the entry itself is a row `{name: "折叠的聊天", avatar: "folded-chats", preview: "<chat>: <text>"}` with no `time`, placed last (2.1%).
- `group-info` `folded: true` (with `muted`) replaces 「以下消息仍通知」 by 「关注的群成员 >」 (2.1%).
- `moments-compose` without `link` is the iOS 「发表文字」 page (`title: "发表文字"`): no card, rows 61pt higher, 发表 grey until `text`, keyboard block (0.5%).
- iOS swipe `confirm: "delete"` (or `{kind: "delete"}`) draws the red 「删除并清空记录」 strip; `confirm: "hide"` the orange 「不显示该聊天」 (2.0%). The swipe buttons are now sRGB #1485ee / #fa9d3b / #fa5151.
