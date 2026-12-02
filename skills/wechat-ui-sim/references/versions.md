# Calibrated versions

| token set | device used | OS | WeChat | captured | screens calibrated | pixel diff vs golden* |
|---|---|---|---|---|---|---|
| `ios-8.0.80` | iPhone 11 | iOS 26.7.3 | 8.0.80 | 2026-12-01 | chat-list (4 states: unread folders, pinned, both folder entries, 服务号 notice on top) | 1.7–1.9% |
| `ios-8.0.80` | iPhone 11 | iOS 26.7.3 | 8.0.80 | 2026-12-01 | chat (customer-service welcome; + link card and account reply; + template card, scrolled) | 0.7%, 1.6%, 2.2% |
| `ios-8.0.80` | iPhone 11 | iOS 26.7.3 | 8.0.80 | 2026-12-01 | service-folder (one template notice + 贴图 feed)† | 1.6% |
| `ios-8.0.80` | iPhone 11 | iOS 26.7.3 | 8.0.80 | 2026-12-01 | chat, group (system notices, sender names, own green bubble, mini-program card)‡ | 1.5% |
| `ios-8.0.80` | iPhone 11 | iOS 26.7.3 | 8.0.80 | 2026-12-01 | miniprogram (launch splash; page nav + capsule)§ | 0.1%, 0.1% |
| `ios-8.0.80` | iPhone 11 | iOS 26.7.3 | 8.0.80 | 2026-12-01 | sheets (follow red-dot ¶; capsule ··· menu) | 0.5%, 1.2% |
| `ios-8.0.80` | iPhone 11 | iOS 26.7.3 | 8.0.80 | 2026-12-01 | chat: keyword replies (image message; text with link; typing title; keyboard + AI label)†† | 2.4%, 1.7%, 2.5%, 2.5% |
| `ios-8.0.80` | iPhone 11 | iOS 26.7.3 | 8.0.80 | 2026-12-01 | service-notifications (「服务号通知」); service-folder read state; webview shell | 0.7%, 0.3%, 0.3% |
| `ios-8.0.80` | iPhone 11 | iOS 26.7.3 | 8.0.80 | 2026-12-01 | miniprogram back-nav pages (subscribe, share, poster, moments) ‡‡; share-picker; sheets: subscribe-auth off / on, privacy, share-confirm, share-image; toast | ≤0.1%; 0.6%; 0.3%, 0.4%, 1.1%, 0.2%, 0.3%; 0.1% |
| `android-8.0.79` | Xiaomi 17 Pro Max (`xiaomi17promax`) | Android 16 (HyperOS) | 8.0.79 | 2026-12-01 | chat-list (pinned + muted rows, 服务通知 / 服务号 / 客服消息 entries) ** | 2.1% |
| `android-8.0.79` | Xiaomi 17 Pro Max | Android 16 | 8.0.79 | 2026-12-01 | service-folder (one notice, bell, 「轻触可设置重要通知」 tip; feed photos masked); service-notifications (WeCom notice card) | 1.0%, 1.2% |
| `ios-8.0.80` | iPhone 11 | iOS 26.7.3 | 8.0.80 | 2026-12-01 | chat: keyword replies 主页 / 进群 / 退订 and 撤回 (two scrolled frames) §§; custom menu bar (腾讯客服, one mini-program item); oa-folder (inside 「公众号」) | 2.5%, 3.9%; 0.1%; 0.8% |
| `android-8.0.79` | Xiaomi 17 Pro Max | Android 16 | 8.0.79 | 2026-12-01 | chat (service account: two template cards; group chat: system notice, sender names, mini-program card); 「通知」 list with banner row; miniprogram page nav + capsule; capsule ··· menu with 「转发给」 | 1.5%, 0.9%; 2.1%; 0.2%; 1.3% |
| `ios-8.0.80` | iPhone 11 | iOS 26.7.3 | 8.0.80 | 2026-12-01 | chat: three-item menu with ≡ marks + welcome text with mini-program link glyph (招商银行); sub-menu popup; keyboard mode with menu toggle; miniprogram `customNav` page (活页 微信读者) and back-nav page (活页案例)‡‡ | 1.1%, 1.4%, 1.0%; 0.01%, 0.1% |
| `android-8.0.79` | Xiaomi 17 Pro Max | Android 16 | 8.0.79 | 2026-12-01 | miniprogram cold start (no splash: nav + green progress line); back-nav pages (subscribe, share, poster)‡‡; sheets: subscribe-auth, privacy, share-confirm (「发送给：」), share-image; share-picker (「最近转发」, 转到WeCom) | 0.03%; 0.1%, 0.04%, 0.1%; 0.5%, 1.0%, 0.4%, 0.7%; 1.2% |
| `android-8.0.79` | Xiaomi 17 Pro Max | Android 16 | 8.0.79 | 2026-12-01 | chat: customer-service chat (小叶同学 · 二四网络: title + 「>」 + company, failed 「!」, 「已接入智能助手」, msgmenu 「选：…」 lines, input bar flush with the bottom); kf-folder (「客服消息」) ¶¶ | 2.6%; 0.2% |
| `android-8.0.79` | Xiaomi 17 Pro Max | Android 16 | 8.0.79 | 2026-12-01 | chat: service menu bar (招商银行, three items with ≡ marks, 16sp, keyboard toggle without caret) + 「1条新消息」 bottom pill; sub-menu (square white card, 56dp rows, no arrow); keyboard mode with menu toggle. Also an Android-only 10dp top padding for a message list that doesn't fill the screen (moved kf-chat 3.3%→3.3%, no other change) | 1.9%; 2.4%; 2.2% |
| `android-8.0.79` | Xiaomi 17 Pro Max | Android 16 | 8.0.79 | 2026-12-01 | service-account pinning: profile page; ··· action sheet (置顶服务号 and 取消置顶 variants); 设置 page; chat list with a pinned service account (and with 「24小助理」 pinned); chat title with the muted bell (messages masked) | 1.0%; 0.4%, 0.2%; 1.5%; 1.9%, 2.1%; 0.4% |
| `ios-8.0.80` | iPhone 11 | iOS 26.7.3 | 8.0.80 | 2026-12-01 | service-account pinning: chat list with a pinned muted account after a new kf card (red dot, no count; 服务号 entry unchanged); profile ··· sheet (取消置顶, 投诉 before 设置; profile behind masked); 「公众号」 scrolled to the 看一看 feed (pictures and the 听 icon masked) | 2.1%; 0.3%; 1.6% |

| `ios-8.0.80` | iPhone 11 | iOS 26.7.3 | 8.0.80 | 2026-12-01 | service-account profile (followed: 「N篇原创内容」, 贴图 cards; pictures masked); ··· sheet 置顶服务号 variant; 设置 page (with the 消息免打扰 note); 「公众号」 with a 看一看 card on top; 「更多消息」 empty | 1.3%; 0.3%; 1.7%; 1.7%; 0.05% |
| `android-8.0.79` | Xiaomi 17 Pro Max | Android 16 | 8.0.79 | 2026-12-02 | chat list after a template notice to the pinned account (pinned row updated, 服务号 unchanged); the pinned chat with that notice (wrapped values, no bell) and a login text | 1.8%; 2.5% ††† |
| `android-8.0.79` (status bar only) | Xiaomi 17 Pro Max | Android 16 | **企业微信 5.0.7** | 2026-12-02 | `wecom-group`: WeCom group chat with a 群机器人 news card (cover masked) | 1.7% |
| `ios-8.0.80` | iPhone 11 | iOS 26.7.3 | 8.0.80 | 2026-12-01 | chat-list: left-swiped row (标为未读 and 标为已读 variants); a row marked unread; `recent-drawer` (「最近」, mini-program icons masked) | 1.9%, 1.9%; 1.9%; 1.0% |
| `android-8.0.79` | Xiaomi 17 Pro Max | Android 16 | 8.0.79 | 2026-12-01 | chat-list: long-press menu on a chat and on a pinned account (pressed row, `popup`); a muted row marked unread (dot) next to an unmuted one (count) | 1.9%, 2.0%; 1.8% |
| `ios-8.0.80` | iPhone 11 | iOS 26.7.3 | 8.0.80 | 2026-12-01 | chat-list: 文件传输助手 marked unread, then the same list after opening it (mark gone); oa-folder with the 「1条新通知」 pill; `oa-messages` (私信, 36氪 welcome) ‖ | 1.9%, 1.9%; 1.7%; 1.1% ‖ |
| `android-8.0.79` | Xiaomi 17 Pro Max | Android 16 | 8.0.79 | 2026-12-02 | `recent-drawer` (「最近」, two sections, icons masked); chat-list: a 1:1 chat marked unread, then after opening it (mark gone); oa-folder empty (「暂无消息」); `oa-me`; chat: long-press menu on a text message (selection + handles) and the 「已复制」 toast after 复制 (link thumbnails, my photo and HyperOS's clipboard banner masked) | 1.5%; 2.0%, 2.1%; 0.3%; 0.9%; 2.3%, 2.7% |
| `android-8.0.79` | Xiaomi 17 Pro Max | Android 16 | 8.0.79 | 2026-12-01 | chat-list: 文件传输助手 newly pinned (top of the pinned block), with the HyperOS 「已置顶」 toast, long-press 取消置顶 menu; webview (× / title over domain / ···; loading frame titled by the domain, 3dp green line) | 1.9%, 2.0%, 2.1%; 0.4%, 0.2% |
| `android-8.0.79` | Xiaomi 17 Pro Max | Android 16 | 8.0.79 | 2026-12-01 | chat-list: a customer-service message to an unpinned, unmuted account (「服务号」 up with a dot and 「[<account>通知]」, then 「[<account>等2条通知]」); service-folder with the one-line kf card over a peek of the previous one (logo and feed masked); chat: AI-labelled 小叶同学 replies (「内容由第三方AI生成」, named bubbles on the 24.5dp line too) and an image (masked); miniprogram `customNav` home after 回到首页‡‡ | 1.8%, 1.8%; 0.7%; 2.6%; 0.1% |
| `android-8.0.79` | Xiaomi 17 Pro Max | Android 16 | 8.0.79 | 2026-12-02 | chat: the pinned service account after scanning a push code (page card only) and an already-used subscribe code (one text from the account); chat-list afterwards (pinned row previews the reply, 服务号 unchanged). Account logo avatars, card thumbnail and an earlier picture masked | 1.5%; 2.5%; 1.7% |
| `ios-8.0.80` | iPhone 11 | iOS 26.7.3 | 8.0.80 | 2026-12-01 | loop 8: chat-list with 文件传输助手 pinned via 聊天详情 and unpinned (top of the unpinned rows); pinned account with 免打扰 off showing a count; chat: message long-press menu (filled glyphs) and the same chat after 复制 (no toast; URL bubbles break anywhere); `chat-info` (聊天详情, 置顶聊天 off / on / off); 「服务号通知」 with a kf one-line row; `oa-me` (浏览身份; owner block masked); group chat after the capsule ⦿ | 1.8%, 1.8%; 2.0%; 1.0%, 1.0%; 0.8–0.9%; 1.0%; 0.9%; 1.7% |
\* Share of differing pixels with status bar and photo avatars masked. Almost all of it is glyph anti-aliasing (headless Chromium vs iOS CoreText); element positions match to within 1pt.

‡ The mini-program card's cover and app icon are the mini program's own artwork and are masked; the cover box (246×196.8pt, 5:4) is compared. Positions below the 星期日 16:49 separator sit about 1pt low.

§ The page body under the nav bar is the mini program's own content, so the comparison feeds the phone's own pixels there; the number measures the WeChat chrome (status bar masked, nav, title, home button, capsule).

¶ The page behind the sheet (a service-account profile, not built) and the decorative illustration are masked.

† That golden was captured while the page was still sliding in, 1pt to the right; it is compared shifted back by 1pt.

\*\* The phone is 1200×2608 px (869.33dp); the renderer uses 869dp, so the comparison drops the golden's last pixel row. Android WeChat draws text in MiSans; on a Mac the renderer falls back to PingFang SC, so glyph shapes differ while positions match within ~1dp. Android sheets (subscribe, privacy, share-confirm, share-image) have their own measured geometry since the 2026-12-01 04:20 captures.

†† Photo avatars, the poster image and the mini-program cover are masked; the keyboard area is masked. In one reply (「我的关注」) iOS fits one more character on a line with 「」 than Chromium does, so that line wraps one character earlier.

‡‡ The page under the nav bar is the mini program's own content (fed from the phone's pixels), so these numbers measure the WeChat chrome, sheets and toast only.

§§ These two frames are long text replies with mixed Latin, 「」 and 「 · 」. Element positions match, but iOS fits slightly more on some lines: it hangs a line-end 「，」/「。」 past the text edge and squeezes adjacent punctuation. The renderer now emulates both (a line-end 「，、。」 may hang when that keeps the previous character on its line; 「」，」-style pairs are squeezed), which also improved 「我的关注」 and the typing frame; the remaining 3.9–4.1% is spacing around Latin words and 「 · 」.


¶¶ Android text bubbles: 24dp lines with 8.3dp padding, un-named bubbles 12dp apart, 9dp after a time stamp, at most 278dp wide, and no hanging of a sentence-final 「？」 (iOS hangs it). Photo avatars masked. The rest is glyph shapes (MiSans on the phone, PingFang here).
††† The top of that capture is a half-scrolled link card (masked); the text bubble below it wraps one character earlier in Chromium than in MiSans, which moves the lines under it. Wrapped template values sit on a 21dp line.
‖ The 私信 body past its first paragraph is masked: 13 lines of dense 16pt CJK where iOS fits one more character on some lines (and adds CJK–Latin spacing, emulated with `text-autospace`); unmasked the frame is 3.7%.
