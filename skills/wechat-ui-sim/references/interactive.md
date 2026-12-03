# Using the simulator interactively

The simulator keeps a **world**: chats, followed accounts, notices, the clock and the screen stack. Every screen is drawn from it. A user's taps and outside events change it under rules that each carry a source: `verified` (seen on a device), `doc` (WeChat's official docs, see `wechat-rules-docs.md`) or `assumed` (not checked yet). Nothing is invented silently: a refused send says which rule refused it.

### Sources are per platform

A behaviour seen on one phone is not verified on the other. A rule's `source` in `sim/world.js` is either one value for both platforms or one per platform:

```js
oaWelcomeDm: { source: { ios: 'verified', android: 'verified' }, note: '… (iOS 8.0.80, 36氪, 2026-12-01) … Android 8.0.79 (2026-12-02, 36氪) differs on the list …' }
listOrder:   { source: 'verified', note: '… iOS 8.0.80 and Android 8.0.79.' }
```

A platform left out of the object counts as `assumed`. The world's platform comes from its `version` (`ios-…` or `android-…`). Every log entry's `source` is already resolved for that platform, so the try-it page, `wechat_log`, `sim.mjs log` and `wechat_compare` (whose result also names its `platform`) show 「推测」 on Android for a rule seen only on iOS. `wechat_rules` returns `{ platform, rules }`, each rule with `source` for the current world's platform, `sources: {ios, android}` and the note; pass `platform` to read the other one (`sim.mjs rules --platform android` does the same). In code use `ruleSource(rule, versionOrPlatform)` or `rulesFor(platform)` rather than reading `RULES[x].source`. A rule's note says which device and version it was seen on, and when an Android screen is drawn with the iOS layout (or the other way round) because that platform has no capture. Rules that only ever fire on one platform (`mpWarmStartAndroid`, `pickerRecentsAndroid`, `mpMenuRecentsAndroid`) keep a single value.

Three ways in, one engine (`sim/world.js`):

| who | how |
|---|---|
| People | Try-it page: https://guangzhoushanyougame.github.io/wechat-ui-sim/workbench/ — tap the phone, fire outside events (push, scan a code), undo, see each step as the matching `wechat_*` call, copy the run as a replay script; `?world=<url>` loads your own world |
| Agents (MCP) | `claude mcp add wechat-sim -- node skills/wechat-ui-sim/scripts/mcp-server.mjs`; tools `wechat_reset`, `wechat_screen`, `wechat_tap`, `wechat_back`, `wechat_event`, `wechat_compare`, `wechat_log`, `wechat_rules`; `screenshot: true` returns a PNG |
| Agents (shell) | `scripts/sim.mjs new|screen|tap|back|event|log|rules` (state in a session file; `new <world> --platform android` picks the phone), `scripts/compare-plans.mjs plans.json [--png dir]` |

## World file

`sim/worlds/*.json`: `now` (ISO time, phone clock is Beijing time unless `tzMinutes` says otherwise), `chats[]` with `id`, `kind` (`person` · `group` · `file-helper` · `service` · `subscription`), `name`, `avatar`, `pinned`, `muted`, `tag`, `readAt`, `lastUserActionAt`, `messages[]` (`from`, `kind`: text · kf · link · miniprogram · image, `text`/`title`/`appName`/`appIcon`, `at`). Optional `serviceFeed`, `serviceFeedPreview`, `notices`, `serviceNotifications`, `oaItems`.

### Account behaviour (service accounts)

`agent`, `agentAvatar` (the customer-service persona), `welcome: [messages]` (sent after `follow`), `codes: {id: {label, replies: [messages]}}` (used by the `scan` event), `keywords: {"1": [messages], …}` (exact-match replies to a `user-message`; while they are pending the chat title reads 「对方正在输入...」 and the target `wait:replies` delivers them — the play page does that after 1.5 s). A reply message with `agent` is a customer-service message (name + avatar); without it, it comes from the account. Message kinds: text (`links`, `aiLabel`), `link` (`url`), `miniprogram` (`appName`, `appIcon`, `title`, `cover`, `page`), `image` (`src`, `w`, `h`).

### Pages and mini programs

`pages: {url: {title, domain, content, hotspots}}` — what a link or 查看详情 opens in the WeChat browser. `apps: {appName: {appIcon, company, entry, privacyGuide, pages: {id: {title, back, content, hotspots}}}}` — a mini program as a page graph. Each hotspot is `{x, y, w, h, label, do}` in screen points; `do` is one of `{page: id}`, `{back: true}`, `{subscribe: [{title}], returnOnAllow: true}`, `{copy: "toast text"}` (shows 「用户隐私保护提示」 the first time), `{toast: "…"}`, `{picker: true, card}` (发给朋友), `{shareImage: image}`, `{close: true}`. Content can be HTML or an image; relative image paths resolve against the world file when it is loaded with `workbench/?world=<url>`.

`noticeTemplate: {title, fields, link}` makes the play page's 「推模板消息」 send that notice.

## Targets (what can be tapped)

`chat:<id>` · `folder:service` · `folder:notifications` · `folder:oa` · `folder:kf` · `msgmenu:<msgId>.<optionId>` · `oa:<article id>` · `oa:dm` (「N条新通知」 → 私信) · `menu:<i>` · `menu:keyboard` · `notice:<id>` · `notices:list` · `detail:<id>` · `msg:<id>` · `wait:replies` · `nav:back` · `web:close` · `mp:back` · `mp:continue` · `hot:<i>` · `capsule:more` · `capsule:close` · `picker:close` · `pick:<chatId>` · `switch:<i>` · `sheet:keep|allow|deny|ok|cancel|send` · `nav:person` (service chat → profile) · `nav:more` (profile → ··· sheet) · `sheet:pin|unpin|settings|recommend|info|complain|unfollow` · `profile:chat|follow` · `setting:mute|articles|location` · `hold:<chatId>` (long-press on Android, left swipe on iOS) · `rowmenu:unread|read|pin|unpin|unfollow|hide|delete|close` · `drawer:open` / `drawer:close` (「最近」) · `recent:<i>` · `msghold:<msgId>` (long-press a message) · `msgact:<copy|forward|…|close>` · `oame:following` (公众号 → person icon → 我关注的公众号) · `chatinfo:pin` (iOS 聊天详情 → 置顶聊天) · `oafollow:tab0|tab1|<accountId>` (我关注的公众号) · `banner:<chatId>` (the in-app banner, while it shows: opens the chat; rule inAppBanner, tap assumed) · `plus:open` / `plus:group|add|scan|pay|close` (iOS chat-list + menu; items are not modelled further, rule plusMenu). `wechat_screen` lists the ones on screen now.

## Events

`notice {account,title,fields,link,purpose}` · `kf {account,text,agent}` (an unpinned, followed account on Android also lifts 「服务号」: with 消息免打扰 off it adds a dot and 「[<account>通知]」, and the 「通知」 list gets a one-line row whose `notice:<id>` 查看 opens the chat; not while that account's chat is open, rule `serviceOpenChatQuiet`; on iOS the list stays as it is) · `user-message {chat,text}` (triggers keyword replies; until `wait:replies` the chat shows 「对方正在输入...」 on iOS and its plain title on Android) · `scan {account,code}` (opens the account chat; its replies land there and 「服务号」 does not move, pinned or not) · `receive {chat,message}` · `follow {account}` (a `subscription` account: no sheet, its `welcome` goes to 私信) · `open-profile {account}` (an account's profile from outside a chat, e.g. search) · `subscribe-auth {account,count}` · `subscription-notice {account,title,fields}` · `mp-subscribe-message {appName,title,fields}` · `advance {hours,minutes}` (replies still being prepared arrive; one for a chat you have left raises the in-app banner). A `receive`, `kf` or reply for a chat that is not open, while you are anywhere but the chat list, shows WeChat's in-app banner for one step (`msgBanner` in the scene; rule `inAppBanner`: verified on iOS over a webview; not for muted chats or accounts folded into 「服务号」/「公众号」, assumed).

Open chats can show the 「N条新消息」 pill: opening a chat with 10+ unread shows it at the top (iOS golden: 15; the threshold is assumed), and on Android a message arriving in the open chat shows it at the bottom. `pill:new-messages` taps it away.

## Comparing plans

A plan is `{name, channel, send:[events], watch:<row id>, open:[taps]}`; all plans start from the same world. The report gives, per plan: delivered or not (and the rule that refused it), what the chat list shows (count, red dot + [N条通知], or nothing), the row's position, whether the 微信 (N) count changes, taps to the content (「没有入口」 when there is no way in from the list), and which rules involved are not verified on a device. Example: `sim/plans/points-reminder.json`.

## Menus, push codes and platform differences

- Menus: `menu:<i>` on an item with a sub-menu opens it (`submenu:<j>` picks an entry, `submenu:close` closes); `menu:keyboard` / `menu:toggle` switch between the menu and the input bar (verified, iOS 8.0.80).
- A world account's `codes` entry with `"type": "push"` behaves like a LivePage push code: only the page card arrives (verified).
- When the world's `version` is `android-8.0.79`, mini programs open without the icon splash (`loading` first, then the page), 「选择聊天」 shows a 「最近转发」 row (`shareRecents` in the world, else the two most recent chats), and declining the subscribe popup or the privacy prompt silently returns (verified on the Xiaomi).
- App pages can set `customNav: true` (own top bar) and apps can set `home: "<page>"` for the house button (回到首页).

## Known limits

- Inside 「公众号」 and the content of mini programs / web pages are placeholders: the plan's own pages go there.
- How a service account's free-form messages are reached from the list on 8.0.80 is still open; the engine reports 「没有入口」 rather than guessing.

## Bundled worlds

- `xiaolin-full-flow.json` — a fictional brand (小林学习) with every flow shape: follow → welcome; scan a subscribe code → link card + 回1/回2/退订; keywords 1 / 小程序 / 海报 / 我的关注; template notice → 「服务号」 → card → chat, or 「通知」 → 「服务号通知」 → 查看详情 → passcode page; group mini-program card → splash → page → 🔔 → subscribe page → popup (allow/deny) → back; 转发 → coach mark → 分享 → 发给朋友 → 「选择聊天」 → 「发送给」 (cancel / send: the card lands in that chat) / 生成海报 → 分享图片 / 复制链接 → privacy sheet → toast / 朋友圈.
- `service-notice.json`, `group-miniprogram.json` — the two smaller worlds.

## Custom menus and 「公众号」 articles

An account in a world may carry `menu: [{title, type: "miniprogram" | "view" | "click", appName, url, pageTitle, replies}]`. Tapping an item follows WeChat's documented menu types (`doc`): a mini-program item opens it (splash, or on Android straight to the page when it is still warm), a view item opens the web page, a click item opens a 1-minute, 3-message customer-service window and delivers its `replies`. The keyboard toggle swaps the menu for the input bar (`assumed`). Worlds may also carry `oaItems: [{id, source, sourceIcon, title, thumb, url, at}]`; `folder:oa` opens the 「公众号」 page and `oa:<id>` opens the article. A `kind: "subscription"` account with `welcome` and `followed: false` can be followed (`open-profile`, then `profile:follow`): no sheet, the welcome lands in 私信 (`oaDms`), the 「公众号」 entry takes its time, and a 「N条新通知」 pill (`oa:dm`) opens 留言 / 赞 / 私信 (verified on iOS; on Android these rules are `assumed` and the screens use the iOS layout, since the Android test account follows no subscription account).

## Customer-service chats and msgmenu

A chat with `kind: "kf"` (and `company`) is a customer-service conversation: it does not get its own row but is folded under 「客服消息」 (`folder:kf`, verified on Android), and its chat shows the agent name with 「>」 and the company. Messages may carry `failed: true` and `menu: [{id, text, prefix, reply, send}]`; tapping `msgmenu:<msgId>.<optionId>` sends the option as your message (opens the 48 h window) and delivers `reply` (string or messages). A message with `menuExpired: true` (or `menuExpiresAt` in the past) answers 「已过期，没有执行任何操作。」 instead. The reply after 「确认执行」 is marked `assumed`: we have not triggered a real action on a device.

## Row actions and the 「最近」 drawer

`hold:<chatId>` opens a row's actions: on Android the long-press menu (标为未读 / 置顶该聊天 / 不显示该聊天 / 删除该聊天; a pinned account adds 不再关注 and reads 取消置顶), on iOS the swiped row (标为未读 / 不显示 / 删除). `rowmenu:unread` marks the chat unread (a 「1」 counted in 微信 (N), or a dot when muted; verified), `rowmenu:read` clears it; opening the chat also clears it (verified). `rowmenu:pin` puts the chat at the top of the pinned block (pinned chats are ordered by when they were pinned) and on Android shows the phone's 「已置顶」 toast; `rowmenu:unpin` puts it back by time (「已取消置顶」) (verified, Android). On iOS a one-to-one chat is pinned from its ··· (`nav:more`) → `chat-info` → `chatinfo:pin` (the 置顶聊天 switch, no toast); switched off, the chat stays at the top of the unpinned rows until a newer message arrives elsewhere (verified, iOS). `rowmenu:hide` and `rowmenu:delete` take the row away until the next message (assumed: not triggered on a device); `rowmenu:unfollow` is not modelled. `drawer:open` pulls down 「最近」 (iOS, and Android with its own layout and the chat-list title on the peeking bar; both verified): mini programs opened in this session first, then the world's `recentApps: [{name, icon, tag}]`; `recent:<i>` opens one. `recenthold:<i>` long-presses one (icon lifted, the drop zones replace the bottom bar; verified iOS): `drop:delete` removes it from 最近使用 (verified iOS: its 常用 entry stays, its privacy consent is gone, a kept subscribe choice is not), `drop:mine` adds it to 我的小程序 (assumed), `drop:cancel` puts it back. The world's `myApps` (names or `{name, icon}`) are 「常用的小程序」 (`myapp:<i>` opens one).

In a mini program, capsule ··· (`capsule:more`) → `mpmenu:settings` opens its own 设置 (`mp-settings`; verified iOS) → `mpset:subscribe` → 通知管理: the templates the user answered with 总是保持以上选择 (the app's `subscribeKeep`), each with its kept choice. `mpset:tpl:<i>` opens that template's own page (verified iOS look, rule mpNotifyTemplate): `mpset:choice:<i>` picks 接收 / 接收并提醒 / 不接收 (what that changes is assumed). `mpset:receive` and the choice's effect are assumed (not tried on a device). `mpmenu:mine` (添加到我的小程序) adds it to `myApps` (assumed); the other tiles only close the menu.

`msghold:<msgId>` long-presses a text or link message in the open chat (verified, Android and iOS): the menu opens on it, the text is selected or the card greyed. `msgact:copy` on a text message closes the menu and shows the phone's 「已复制」 toast on Android and nothing at all on iOS (both verified); the other actions only close the menu (not modelled), as does `nav:back`. In 「公众号」 the person icon (`nav:person`) opens the reader's own page `oa-me`; on Android a 「公众号」 with nothing in it shows only 「暂无消息」 (verified).

## Pinning a service account

Chat → person icon (`nav:person`) → profile → ··· (`nav:more`) → 置顶服务号 (`sheet:pin`). The account then also gets its own pinned row at the top of the list: blue-grey name, latest notice title, muted bell (verified on Android 8.0.79 and iOS 8.0.80). 设置 (`sheet:settings`) → 消息免打扰 (`setting:mute`): WeChat's own note under the switch says on = red dot, no number, so off makes that row show a count (meaning verified from the iOS 设置 text; the count on the pinned row seen on Android 8.0.79 and iOS 8.0.80). A template notice to a pinned account updates the row and leaves 「服务号」 alone (verified, Android 8.0.79). On iOS the 设置 page has the iOS layout (each switch with its own note). Compare with `sim/plans/pinned-vs-folded.json`.

## Profiles, browser menus and pictures (loop 13)

- A subscription account's profile (screen `service-profile` on a `kind: "subscription"` chat) has 私信 also before following, plus `profile:shop`, `profile:channel` and `profile:pinned`, which only log (rule oaSubProfile, iOS verified). Give the account `profile: {channel, likes: {up, heart}, shop: {name}, pinned: [{title, meta, image}]}`; the engine draws 置顶 as a collapsed row once followed and as the article card before (Android keeps the card). On Android `profile:follow` on a subscription account first dims the page under 「正在添加...」 (target `profile:continue`, 等待), then follows and shows the HyperOS 「已关注」 toast for one step (rule oaFollowNoSheet, Android verified). A service account's `profile.grid` draws the headerless 贴图 grid (serviceProfileTabs).
- In WeChat's browser, `web:more` opens the ··· sheet (iOS; rule webMenu); its tiles `web:<icon>` only log. A page hotspot with `do: {qr: {account, code}}` stands for long-pressing a picture that holds that account's code: the action sheet with 「前往图中包含的公众号」 opens, and `sheet:code` opens the account chat over the page and delivers the code's `replies` (rule webQrSheet, iOS verified; full-screen vs half-screen not recorded).
- A tap on the in-app banner while a web page is open docks that chat over the page as a half-screen sheet (`halfchat:close` back to the page, `halfchat:full` to the full chat). The look is verified on iOS; the entry is assumed (halfScreenChatEntry). Android opens the chat full-screen as before.
- `msg:<id>` on an image message opens the picture (`image-viewer`). On Android `image:longpress` opens the picture sheet; an image message with `qr: {account, code}` adds the code row, and `image:code` → 「已扫描，正在处理...」 → `image:continue` → 「正在加载」 → `image:continue` → the account chat with the code's replies (rule imageQrSheet, Android verified).
- A message with `kind: "broadcast"` renders as the Android 群发 full-width card (rule broadcastCard).


## Loop 23 additions

- `msgact:fav` shows the 「✓ 已收藏 添加标签 >」 bar for one step (rule favToast); on iOS the world's first 收藏 shows the 「如何查看收藏」 alert instead (`alert:ok`). Both verified.
- `msgact:delete` asks first — Android: centred 「确认删除？」 (`msgdel:confirm` / `msgdel:cancel`); iOS: the 「是否删除该条消息?」 sheet (`sheet:delete` / `sheet:cancel`) — then drops the message from the chat, no toast (rule deleteMessage, verified both).
- 朋友圈: `moments:more:<i>` opens the 赞 | 评论 box (rule momentsMenu, Android verified); `moments:like:<i>` adds or removes your name in the likes (assumed, never tapped on a device), `moments:comment:<i>` only logs, `moments:menu:close` closes.
- Event `{type: "network", online: false}` puts the 「当前无法连接网络…」 strip on the chat list until `{type: "network", online: true}` (rule netBanner, Android verified).
- A mini-program page hotspot with `do: {location: {reason}}` stands for a wx.getLocation call: the first time it opens the 「获取你的位置信息」 sheet; `sheet:deny` closes it with no toast (verified both), `sheet:allow` is assumed; after either choice the sheet does not come back (assumed).

## Loop 24 additions

- iOS `rowmenu:hide` first turns the row's buttons into one orange 「不显示该聊天」; tapping it again hides the row. Android `rowmenu:hide` shows a one-time tip sheet (`sheet:ok`), then 「不显示该聊天?」 (`rowhide:confirm` / `alert:cancel`); Android `rowmenu:delete` asks 「删除后，将清空记录同时不显示聊天」 (`rowdel:confirm`). Hidden rows return with the next message (rules rowHide, rowDelete; verified on 文件传输助手). Since loop 25 iOS `rowmenu:delete` also asks first: the buttons become one red 「删除并清空记录」, a second `rowmenu:delete` deletes.
- A muted group with more than one unread message gets 「[N条]」 before its preview (rule mutedCountPrefix, verified both).
- A message with `notice: "<text>"` is a 群公告: it shows as 「群公告\n<text>」 (the sender's own iOS copy with 「设为群待办」), the chat shows the notice bar until you leave the chat once, and the row preview is the notice text (rule groupNoticePost, verified both).
- Rules now verified on iOS too: netBanner (「微信 (未连接)」 + iOS strip), momentsMenu, groupInfoToggles (the muted sub-rows).

## Loop 25 additions

- `plus:group` opens 发起群聊 (`group-create`); `gcreate:f2f` opens 面对面建群 (`f2f`). Tap `f2f:0`…`f2f:9` (and `f2f:del`); after four digits the page shows the code, you and the world's `f2fPeers` (`[{name, avatar}]`), and `f2f:enter` creates and opens the group 「群聊(N)」 with its first system notices; you are its owner (rule f2fGroup, verified both).
- In 聊天信息 of a group you own (`ownerIsMe`, or one made by 面对面建群), `gi:notice` opens the 群公告 editor: `{type: "type", text}` writes, `notice:done` asks 「发布该公告会通知全部群成员」, `notice:publish` posts it as your 群公告 message and returns to 聊天信息 (rules groupNoticeEdit, groupNoticePost; the return is assumed).
- With 消息免打扰 on, `gi:fold` folds the group (rule chatFold, iOS verified): it leaves the list for the 「折叠的聊天」 row at the bottom (`folder:folded` opens its page); `gi:fold` again unfolds. A chat seeded with `folded: true` (and `muted: true`) starts folded.
- 发现 › `discover:channels` opens the 视频号 feed (`channels`, look only; the world's `channels` object or a built-in fictional video).
