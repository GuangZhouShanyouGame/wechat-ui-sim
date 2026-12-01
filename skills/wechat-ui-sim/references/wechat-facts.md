# WeChat behaviour: what is verified and what is not

Use this when a mockup or UX argument depends on how WeChat behaves. Each item says where it comes from. "Verified" means seen on a real device on that version; anything else is a lead to check, not a fact to state.

## Chat list (iOS)

| behaviour | status |
|---|---|
| Service accounts (服务号) and subscription accounts (订阅号) share **one folded entry named 「公众号」** with a blue icon. It is placed by its latest message time like any chat. | Verified, iOS WeChat 8.0.80, 2026-12-01 |
| Unread notifications on that entry show as a red `[N条通知]` prefix in the preview plus a red dot on the icon, not a count badge. Opening the entry clears both. | Verified, 8.0.80, 2026-12-01 |
| Inside 「公众号」 the newest item is shown as a card (source account, headline, thumbnail, 「查看余下N条」), then 「更多消息」 and a 「看一看」 feed. The person icon top right carries the notification count. | Verified, 8.0.80, 2026-12-01 (one account, few followed accounts) |
| Pinned chats sit on top with background `#efefef`. Pinning is in chat details → 置顶聊天. | Verified, 8.0.80, 2026-12-01 |
| Group chats that are WeCom (企业微信) groups show a blue bubble mark after the name. | Verified, 8.0.80, 2026-12-01 |
| The nav title shows the total unread count `微信 (N)`; the 微信 tab shows the same number. | Verified, 8.0.80, 2026-12-01 |
| A service account the user has pinned stays out of the fold and shows as its own row. | **Unverified.** Reported in 2023–2024 articles about the fold rollout; check on a device before relying on it. |
| Folded-entry layout on Android | **Not captured yet.** |

## Layout constants (iOS, iPhone 11, 8.0.80)

From the accessibility tree and pixels of the golden screenshots: status bar 48pt; nav bar 44pt; search strip 52pt with a 36pt field inset 8pt, radius 6pt; chat row 72pt, avatar 48pt at x=16 with radius 6pt, text at x=76, title 17pt `#191919`, preview 14pt `#b2b2b2`, time 12pt `#cccccc`; divider 0.5pt `#e5e5e5` from x=76; badge red `#fa5151`; WeChat green `#07c160`; tab bar 56pt + 34pt home area, background `#f7f7f7`, top line `#dedede`.
