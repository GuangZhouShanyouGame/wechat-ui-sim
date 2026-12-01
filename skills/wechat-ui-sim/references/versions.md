# Calibrated versions

| token set | device used | OS | WeChat | captured | screens calibrated | pixel diff vs golden* |
|---|---|---|---|---|---|---|
| `ios-8.0.80` | iPhone 11 | iOS 26.7.3 | 8.0.80 | 2026-12-01 | chat-list (3 states: unread folders, pinned, both folder entries) | 1.7–1.9% |

\* Share of differing pixels with status bar and photo avatars masked. Almost all of it is glyph anti-aliasing (headless Chromium vs iOS CoreText); element positions match to within 1pt.

Android: the test phone ran WeChat 8.0.79 on 2026-12-01; not calibrated yet.
