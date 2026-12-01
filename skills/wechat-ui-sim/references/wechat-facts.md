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
| Pinned chats sit on top with background `#efefef`. Pinning is in chat details → 置顶聊天. | Verified, 8.0.80, 2026-12-01 |
| Group chats that are WeCom (企业微信) groups show a blue bubble mark after the name. | Verified, 8.0.80, 2026-12-01 |
| The nav title shows the total unread count `微信 (N)`; the 微信 tab shows the same number. | Verified, 8.0.80, 2026-12-01 |
| A service account the user has pinned stays out of the fold and shows as its own row. | **Unverified.** Reported in 2023–2024 articles; check on a device before relying on it. |
| Customer-service and other free-form messages from a service account (welcome text, link cards) do **not** move the 「服务号」 entry or add an unread mark. | Verified, 8.0.80, 2026-12-01 (two messages at 02:28 left the list unchanged) |
| A template message moves the 「服务号」 entry to the top by time, with a red `[N条通知]` prefix, `<account>: <template title>` as preview and a red dot. The total unread count in `微信 (N)` does not change. | Verified, 8.0.80, 2026-12-01 |
| Inside 「服务号」 a template message shows under 「N条通知」 as a compact card: account avatar + `<account>: <template title>`, relative time (「1分钟前」), the key/value rows, then 「全部通知 >」. Tapping it opens that account's chat. | Verified, 8.0.80, 2026-12-01 |
| In the account's chat a template message is a full-width white card: title, bell and ··· icons, grey labels with black values, a divider and 「查看详情 >」. Free-form messages show the customer-service agent's name and avatar above the bubble; the account's own replies show the account avatar without a name. | Verified, 8.0.80, 2026-12-01 |
| Scanning a service-account parameter QR as an existing follower opens that account's chat directly. | Verified, 8.0.80, 2026-12-01 |
| Folded-entry layout on Android | **Not captured yet.** |

## Layout constants (iOS, iPhone 11, 8.0.80)

From the accessibility tree and pixels of the golden screenshots: status bar 48pt; nav bar 44pt; search strip 52pt with a 36pt field inset 8pt, radius 6pt; chat row 72pt, avatar 48pt at x=16 with radius 6pt, text at x=76, title 17pt `#191919`, preview 14pt `#b2b2b2`, time 12pt `#cccccc`; divider 0.5pt `#e5e5e5` from x=76; badge red `#fa5151`; WeChat green `#07c160`; tab bar 56pt + 34pt home area, background `#f7f7f7`, top line `#dedede`.
