# WeChat behaviour: what is verified and what is not

Use this when a mockup or UX argument depends on how WeChat behaves. Each item says where it comes from. "Verified" means seen on a real device on that version; anything else is a lead to check, not a fact to state.

## Chat list (iOS)

| behaviour | status |
|---|---|
| The chat list has **two separate folded entries**: 「公众号」 (blue `#1485ee` icon, white open-book shape) for subscription-account content, and 「服务号」 (light blue `#10aeff` icon, two white diamonds) for service accounts. A followed service account does not get its own row. | Verified, iOS WeChat 8.0.80, 2026-12-01 (「服务号」 appeared the moment the test account followed its first service account) |
| Right after following, the 「服务号」 entry sat at the bottom of the list with no time, then showed `<author>: [贴图] <title>` from the folder's recommended feed as its preview. | Verified, 8.0.80, 2026-12-01 (one observation) |
| Inside 「服务号」: a 「通知」 section, then a 「贴图」 feed with 推荐 / 关注 tabs. The followed account's welcome message was not visible there. | Verified, 8.0.80, 2026-12-01 |
| Following an account shows a half-screen sheet: 「公众号消息将用小红点提醒 · 可在对应公众号「设置 > 消息免打扰」中进行调整」. So by default these messages only raise a red dot, never a count. | Verified, 8.0.80, 2026-12-01 |
| Unread items on the 「公众号」 entry show as a red `[N条通知]` prefix in the preview plus a red dot on the icon, not a count badge. Opening the entry clears both. | Verified, 8.0.80, 2026-12-01 |
| Inside 「公众号」 the newest item is a card (source account, headline, thumbnail, 「查看余下N条」), then 「更多消息」 and a 「看一看」 feed. | Verified, 8.0.80, 2026-12-01 (few followed accounts) |
| A service account's chat page with no custom menu shows the normal input bar (voice, text, emoji, +). Customer-service messages show the agent's name and avatar above the bubble (e.g. 「小叶同学」). | Verified, 8.0.80, 2026-12-01 |
| After 「服务号」 has been opened, its red dot and `[N条通知]` are gone; the preview keeps `<account>: <last notice title>`. | Verified, 8.0.80, 2026-12-01 |
| Once its notices have been read, 「服务号」 shows a compact 「通知 … <账号> : <标题> >」 row; tapping it opens the 「服务号通知」 list (account header, divider, title + bell, fields, 查看详情). Tapping an unread notice card instead opens the account chat. | Verified, 8.0.80, 2026-12-01 |
| 查看详情 on a template notice opens the linked page in WeChat's browser (× close, page title over the domain, ···). Our passcode gate rendered in English there because the test phone's system language is English. | Verified, 8.0.80, 2026-12-01 |
| Keyword replies from a service account arrive in its chat: mini-program cards and link cards from the customer-service agent (name + avatar), images and texts from the account itself (no name); text may carry blue links; while the reply is being prepared the title reads 「对方正在输入...」. | Verified, 8.0.80, 2026-12-01 (二四 活页: 1, 小程序, 海报, 我的关注) |
| AI-written customer-service replies show 「内容由第三方 AI 生成」 in grey under the bubble. | Verified, 8.0.80, 2026-12-01 |
| wx.requestSubscribeMessage popup: 「<小程序> 申请 · 发送一次以下消息」, one switch per template (off), 「总是保持以上选择」 pre-ticked, 拒绝 / 允许 with 允许 grey until a switch is on. After 允许 our subscribe page closes back to the body. | Verified, 8.0.80, 2026-12-01 |
| The first clipboard use in a mini program shows 「用户隐私保护提示」 (拒绝 / 同意); after 同意 the copy goes through and the mini program's toast shows. | Verified, 8.0.80, 2026-12-01 |
| A `button open-type="share"` (发给朋友) opens 「选择聊天」 (关闭 / 多选, 搜索, 最近聊天, 创建聊天, 转到其他应用, 「当前聊天」 tag); picking a chat opens 「发送给」 with the card, a 发消息 field and 取消 / 发送. | Verified, 8.0.80, 2026-12-01 (cancelled, nothing sent) |
| wx.showShareImageMenu: dark overlay, the image, 发送给朋友 / 分享到朋友圈 / 收藏 / 保存图片 / 转发为贴图, × to close. | Verified, 8.0.80, 2026-12-01 |
| Android service menu bar: three items at 16sp with a light ≡ after items that open a sub-menu; the keyboard toggle is a plain circle (no caret). The sub-menu is a square white card with 56dp rows and #e5e5e5 lines, sitting on the bar 11dp from the edge, with no arrow. Keyboard mode shows a list-in-circle toggle on the left. | Verified, Android 8.0.79 (Xiaomi), 2026-12-01 (招商银行) |
| 「N条新消息」 pill at the right edge, green on white: on Android a message arriving in the open chat shows 「1条新消息」 with a down chevron 44dp above the bar; on iOS opening a group with 15 unread showed 「15 条新消息」 with an up chevron under the nav bar. Replies arriving in an open iOS service chat showed no pill. | Verified, Android 8.0.79 / iOS 8.0.80, 2026-12-01 (iOS threshold for showing it not measured) |
| Pinned chats sit on top with background `#efefef`. Pinning is in chat details → 置顶聊天. | Verified, 8.0.80, 2026-12-01 |
| Group chats that are WeCom (企业微信) groups show a blue bubble mark after the name. | Verified, 8.0.80, 2026-12-01 |
| The nav title shows the total unread count `微信 (N)`; the 微信 tab shows the same number. | Verified, 8.0.80, 2026-12-01 |
| A pinned service account shows as its **own pinned row** at the top of the chat list: blue-grey name, the latest template title as preview (no `账号名:` prefix), and the muted bell (the default 「公众号消息将用小红点提醒」 is the muted state). It still appears inside 「服务号」 as well. | Verified, Android 8.0.79, 2026-12-01 (「二四 活页」 pinned from its profile; 「24小助理」 already pinned). iOS: **unverified** (the test iPhone was locked). |
| Pinning lives in the account profile: ··· → bottom sheet 「置顶服务号」 (「取消置顶」 once pinned), 推荐给朋友, 更多信息, 设置, 投诉, red 不再关注, 取消. There is no pin switch in the account's 设置 page. | Verified, Android 8.0.79, 2026-12-01 |
| The account 设置 page: 消息免打扰 (on by default after following), 接收文章推送 (note: notices still arrive when it's off), 在聊天中使用位置信息, 添加到桌面, 清空内容, 通知消息管理, 个人信息与权限使用记录. An account whose 消息免打扰 is on shows the muted bell next to its chat title and on its pinned row. | Verified, Android 8.0.79, 2026-12-01 |
| The profile of a renamed account says 「关注时账号名为"<old name>"」 under the region. | Verified, Android 8.0.79, 2026-12-01 |
| A new template notice to a pinned account updates its pinned row (title, time, red dot while muted; a count once 免打扰 is off). | **Assumed**, not yet observed on a device. |
| Customer-service and other free-form messages from a service account (welcome text, link cards) do **not** move the 「服务号」 entry or add an unread mark. | Verified, 8.0.80, 2026-12-01 (two messages at 02:28 left the list unchanged) |
| A template message moves the 「服务号」 entry to the top by time, with a red `[N条通知]` prefix, `<account>: <template title>` as preview and a red dot. The total unread count in `微信 (N)` does not change. | Verified, 8.0.80, 2026-12-01 |
| Inside 「服务号」 a template message shows under 「N条通知」 as a compact card: account avatar + `<account>: <template title>`, relative time (「1分钟前」), the key/value rows, then 「全部通知 >」. Tapping it opens that account's chat. | Verified, 8.0.80, 2026-12-01 |
| In the account's chat a template message is a full-width white card: title, bell and ··· icons, grey labels with black values, a divider and 「查看详情 >」. Free-form messages show the customer-service agent's name and avatar above the bubble; the account's own replies show the account avatar without a name. | Verified, 8.0.80, 2026-12-01 |
| Scanning a service-account parameter QR as an existing follower opens that account's chat directly. | Verified, 8.0.80, 2026-12-01 |
| Keyword replies from 二四 活页 (seen 03:50): 「主页」 without an account → explains workspaces have a home page and links 「接入方法」; 「进群」 → group invite text with 「👉 点这里进群」 link; 「退订」 → numbered list of subscribed pages and 「回「退订 1」就停掉第 1 页」; 「撤回」 when nothing was cancelled → 小叶同学 (AI label) explains there is nothing to undo. Account replies show the account avatar without a name; agent replies show 小叶同学's name. | Verified, 8.0.80, 2026-12-01 |
| A service account with a custom menu (腾讯客服) shows, instead of the input bar, a keyboard toggle (left, with a vertical divider) and its menu items; a mini-program item carries a small grey link mark. 二四 活页 has no menu. | Verified, 8.0.80, 2026-12-01 |
| Inside 「公众号」: the newest article as a card (source with icon, two-line headline, grey source + 「7小时前」, 64pt thumbnail, 「查看余下」), then 「更多消息 >」 and 「看一看」; the person icon carries the notification count. | Verified, 8.0.80, 2026-12-01 |
| Android: opening 「服务号」 also clears its dot and [N条通知]. | Verified, Android 8.0.79, 2026-12-01 |
| Android 「通知」 list (from a notice): a top row 「二四 活页: [链接]  查看」, then per notice a card with the account header (avatar, name, ···), hairline, title + bell, rows, 查看详情. | Verified, Android 8.0.79, 2026-12-01 |
| Android mini program: a warm start opens straight to the page (no splash); the capsule sits at x294.7 y56, 96×32dp; ⦿ returns to the group chat; the ··· menu starts with 「转发给」 recent chats and has no 星标 tile. | Verified, Android 8.0.79, 2026-12-01 |
| Android service chat: template cards are 16dp from the edges (iOS 14pt), rows 31dp apart; the input bar has a mic inside the field. | Verified, Android 8.0.79, 2026-12-01 |
| A service account with three menu items (招商银行) shows a ≡ after each item that has a sub-menu; tapping it opens a #f7f7f7 card above the item with one row per entry, each followed by a grey mark (link, chat bubble); tapping elsewhere closes it. | Verified, 8.0.80, 2026-12-01 |
| With a menu, the keyboard toggle shows the normal input bar, which then starts with a list-in-circle icon (and a divider) that switches back to the menu. | Verified, 8.0.80, 2026-12-01 |
| Welcome texts may contain mini-program text links: blue text with a grey-circled chain glyph in front. | Verified, 8.0.80, 2026-12-01 (招商银行) |
| Scanning a LivePage push code as a follower: 二四 活页 sends only the page's link card (from the account, no agent name). | Verified, 8.0.80, 2026-12-01 |
| Mini-program pages may draw their own top bar (custom navigation: 活页 「微信读者」, 小叶助手); WeChat then keeps only the capsule. The house button (回到首页) relaunches the mini program on its home page. | Verified, 8.0.80, 2026-12-01 |
| Android: no icon splash even on a cold start (WeChat force-stopped): the page shell appears with an empty nav bar, the capsule and a green (#58be6a) progress line under the nav. | Verified, Android 8.0.79, 2026-12-01 |
| Android subscribe popup: same content as iOS, sheet at 509dp, 24dp padding, 拒绝 / 允许 117dp wide; 拒绝 returns to the page with no message. | Verified, Android 8.0.79, 2026-12-01 |
| Android privacy prompt: 拒绝 does nothing at all (no copy, no message). | Verified, Android 8.0.79, 2026-12-01 |
| Customer-service conversations (mini programs, WeCom 微信客服 such as 小叶同学) are folded under a 「客服消息」 entry (blue bubble icon); opening it lists one row per conversation, with search on the right. | Verified, Android 8.0.79, 2026-12-01 |
| A customer-service chat's title is the agent name followed by 「>」 with the company (e.g. 「二四网络」) under it; there are no sender names over the bubbles; messages that failed to send carry a red round 「!」 left of the bubble; 「已接入智能助手」 is a grey centred system line; the input bar sits on the bottom edge. | Verified, Android 8.0.79, 2026-12-01 |
| msgmenu choices appear as blue lines inside the bot's bubble, e.g. 「选：Probe 海报」「选：每日作业」. Tapping one sends it as your message (our code; not tapped on the device). After expiry the bot answers 「已过期，没有执行任何操作。」 (our code: core/space/src/kf/pipeline.ts). The result of 「确认执行」 was not triggered on a device. | Visual verified, Android 8.0.79; behaviour doc / assumed |
| Android 「选择聊天」: ⌄ close button, a 「最近转发」 row of recent targets above the list, header links 创建聊天 \| 转到WeCom; 「发送给：」 sheet with a 40dp avatar. | Verified, Android 8.0.79, 2026-12-01 |

## Layout constants (iOS, iPhone 11, 8.0.80)

From the accessibility tree and pixels of the golden screenshots: status bar 48pt; nav bar 44pt; search strip 52pt with a 36pt field inset 8pt, radius 6pt; chat row 72pt, avatar 48pt at x=16 with radius 6pt, text at x=76, title 17pt `#191919`, preview 14pt `#b2b2b2`, time 12pt `#cccccc`; divider 0.5pt `#e5e5e5` from x=76; badge red `#fa5151`; WeChat green `#07c160`; tab bar 56pt + 34pt home area, background `#f7f7f7`, top line `#dedede`.
