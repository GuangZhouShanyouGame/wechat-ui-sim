# Calibrated versions

| token set | device used | OS | WeChat | captured | screens calibrated | pixel diff vs golden* |
|---|---|---|---|---|---|---|
| `ios-8.0.80` | iPhone 11 | iOS 26.7.3 | 8.0.80 | 2026-12-01 | chat-list (4 states: unread folders, pinned, both folder entries, 服务号 notice on top) | 1.7–1.9% |
| `ios-8.0.80` | iPhone 11 | iOS 26.7.3 | 8.0.80 | 2026-12-01 | chat (customer-service welcome; + link card and account reply; + template card, scrolled) | 0.7%, 1.6%, 2.2% |
| `ios-8.0.80` | iPhone 11 | iOS 26.7.3 | 8.0.80 | 2026-12-01 | service-folder (one template notice + 贴图 feed)† | 1.6% |
| `ios-8.0.80` | iPhone 11 | iOS 26.7.3 | 8.0.80 | 2026-12-01 | chat, group (system notices, sender names, own green bubble, mini-program card)‡ | 1.5% |
| `ios-8.0.80` | iPhone 11 | iOS 26.7.3 | 8.0.80 | 2026-12-01 | miniprogram (launch splash; page nav + capsule)§ | 0.1%, 0.1% |
| `ios-8.0.80` | iPhone 11 | iOS 26.7.3 | 8.0.80 | 2026-12-01 | sheets (follow red-dot ¶; capsule ··· menu) | 0.5%, 1.2% |

\* Share of differing pixels with status bar and photo avatars masked. Almost all of it is glyph anti-aliasing (headless Chromium vs iOS CoreText); element positions match to within 1pt.

‡ The mini-program card's cover and app icon are the mini program's own artwork and are masked; the cover box (246×196.8pt, 5:4) is compared. Positions below the 星期日 16:49 separator sit about 1pt low.

§ The page body under the nav bar is the mini program's own content, so the comparison feeds the phone's own pixels there; the number measures the WeChat chrome (status bar masked, nav, title, home button, capsule).

¶ The page behind the sheet (a service-account profile, not built) and the decorative illustration are masked.

† That golden was captured while the page was still sliding in, 1pt to the right; it is compared shifted back by 1pt.

Android: the test phone ran WeChat 8.0.79 on 2026-12-01; not calibrated yet.
