# Scene schema

A scene is one JSON object describing one screen.

## Top level

| field | type | default | meaning |
|---|---|---|---|
| `screen` | string | `chat-list` | which screen to draw |
| `device` | string | `iphone11` | `iphone11` (414×896 @2x, calibrated), `iphone15pro` (393×852 @3x), `iphone-se` (375×667 @2x) |
| `version` | string | `ios-8.0.80` | token set, see `versions.md` |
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
| `avatar` | `auto`: a library photo picked by name | a library id (`shiba`, `woman-cafe-selfie`, … see `avatars.md`); `auto` / `auto:<category>`; a built-in drawing (`oa-folder` = 「公众号」 entry, `service-folder` = 「服务号」 entry, `file-helper`, `service-notice`); an image URL or data URI; `{"text","color"}` for a lettered tile; `{"group": [...]}` for a 1–9 tile group avatar |
| `preview` | | second line |
| `time` | | right-aligned, e.g. `09:30`, `昨天 23:36`, `星期日` |
| `unread` | | number → red count badge (99+ cap) |
| `dot` | false | red dot instead of a count |
| `pinned` | false | grey background, sorted to the top |
| `muted` | false | bell icon; unread shows as a dot |
| `notice` | | red prefix in the preview, e.g. `[13条通知]` on the 公众号 entry |
| `mention` | | red `[有人@我]` prefix (`true`) or custom text |
| `draft` | false | red `[草稿]` prefix |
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

Text wraps like iOS: 17pt body tracking, compressed 「」, and a paragraph-final 。！？ may hang past the line end.

## `service-folder` — inside the 「服务号」 entry

| field | | |
|---|---|---|
| `notices` | [] | each `{account, avatar, title, time, rows: [[label, value], …]}`; shown under 「N条通知」 |
| `noticeCount` | `notices.length` | the N in 「N条通知」 |
| `feed` | [] | 贴图 tiles, first four drawn: `{title, author, likes, image, authorAvatar}`; without `image` the tile shows the grey loading placeholder seen on the phone |
| `feedTab` | `recommend` | `following` underlines 关注 instead of 推荐 |
