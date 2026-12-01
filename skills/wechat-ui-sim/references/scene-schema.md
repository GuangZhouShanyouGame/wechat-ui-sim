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
| `draft` | false | red `[草稿]` prefix |
| `nameColor` | | `link` (the blue-grey #576b95 seen on some contacts) or any CSS colour for the name |
| `tag` | | `wecom` draws the WeCom (企业微信) group mark; any other string is drawn as small blue text |

## `chat` — service-account or 1:1 chat page

| field | | |
|---|---|---|
| `title` | | nav title (the account or contact name) |
| `right` | `["person"]` | nav icons on the right: `person`, `search`, `more` |
| `backBadge` | | number in the grey pill next to the back arrow |
| `navDivider` | false | hairline under the nav bar (WeChat shows it once messages scroll under it) |
| `input` | | `{"placeholder": "可按住 转文字"}` or `{"text": "…"}` for the input bar |
| `messages` | [] | top to bottom; when they overflow, the page sticks to the bottom like the phone |

Message kinds (`type`):

| type | fields | notes |
|---|---|---|
| `time` | `text` | centred time separator, e.g. `02:28`, `昨天 20:15` |
| `text` | `from` (`them` \| `me`), `avatar`, `sender`, `text` | `sender` draws the grey name above the bubble (customer-service messages); the account's own replies have no name. `\n` breaks lines. `from: "me"` (green, right side) is not calibrated yet |
| `link` | `from`, `avatar`, `sender`, `title`, `desc`, `thumb` (any avatar value), `source` | article / page card in a bubble, 258×122pt |
| `template` | `title`, `rows` (`[[label, value], …]`), `action` (default `查看详情`) | full-width template-message card with bell and ··· icons |
| `system` | `text`, `links` (substrings drawn in link blue) | grey centred notice, 14pt, e.g. 「"阿杰"邀请你加入了群聊…」 or the safety notice |
| `miniprogram` | `from`, `avatar`, `sender`, `appName`, `appIcon` (any avatar value), `title`, `cover` (any avatar/image value, or `{page:{tag,text,footer}}` for a dark page card) | mini-program card, 258pt wide, cover 246×196.8 (5:4), footer 「小程序」 |

Group chats: set `title` to `名称(人数)`, `right: ["more"]`, and give others' messages a `sender` — it draws the grey name above the bubble. Every message may carry `simId`; it is written as `data-sim` on the tappable element (cards, bubbles, notices) for the interactive simulator.

Text wraps like iOS: 17pt body tracking, compressed 「」, and a paragraph-final 。！？ may hang past the line end.

## `service-folder` — inside the 「服务号」 entry

| field | | |
|---|---|---|
| `notices` | [] | each `{account, avatar, title, time, rows: [[label, value], …]}`; shown under 「N条通知」 |
| `noticeCount` | `notices.length` | the N in 「N条通知」 |
| `feed` | [] | 贴图 tiles, first four drawn: `{title, author, likes, image, authorAvatar}`; without `image` the tile shows the grey loading placeholder seen on the phone |
| `feedTab` | `recommend` | `following` underlines 关注 instead of 推荐 |
| `tip` | | Android only: `true` shows the 「轻触可设置重要通知」 bubble with × (or pass your own text) |

## `service-notifications` — the 「服务通知」 page

Mini-program subscribe messages, WeCom notices and subscription notices to non-followers land here. Calibrated on Android 8.0.79; on iOS the same layout is used uncalibrated.

| field | | |
|---|---|---|
| `title` | `服务通知` | nav title (right: search and ≡) |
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

## `sheet` — half-screen overlay on any screen

Add `"sheet": {…}` to any scene; the screen underneath is dimmed.

| kind | fields | |
|---|---|---|
| `follow-reddot` | `title`, `text`, `button`, `appIcon` | shown right after following an account: 「公众号消息将用小红点提醒」; button `data-sim="sheet:ok"` |
| `capsule-menu` | `appName`, `company`, `appIcon` | the capsule ··· menu: header, 12 tiles (转发给朋友 … 翻译; 当前页面不可分享 greyed, NEW on 浮窗), 取消 (`data-sim="sheet:cancel"`) |
