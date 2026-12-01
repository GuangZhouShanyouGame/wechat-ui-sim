# Calibration runbook

The renderer is only as good as its last comparison with a real phone. Run this when WeChat ships a version that changes the UI, or at least once a month.

## 1. Notice a new version

```sh
curl -s 'https://itunes.apple.com/cn/lookup?id=414478124' | python3 -c 'import sys,json;print(json.load(sys.stdin)["results"][0]["version"])'
adb shell dumpsys package com.tencent.mm | grep versionName     # Android test phone
```

Compare with `skills/wechat-ui-sim/references/versions.md`.

## 2. Capture goldens

Use a dedicated test WeChat account whose state you control: a few pinned chats, followed service and subscription accounts, a group. Only take screenshots and navigate; never send messages or add friends from automation (WeChat restricts accounts for that).

- **iPhone** (Mac with Xcode, phone paired and in Developer Mode):
  `xcrun devicectl device capture screenshot --device <UDID> --destination shot.png`
  For a layout dump with exact frames in points, any XCUITest-based agent works (we use mobilecli's `dump ui`).
- **Android**: `adb exec-out 'screencap -p 2>/dev/null' > shot.png` (dropping stderr inside the device shell keeps warnings out of the PNG).

Goldens of a real account contain other people's names and avatars. **Keep them out of this repository.** Store them privately and commit only what you measured from them: tokens, layout constants, facts.

## 3. Compare

Write a scene that reproduces the golden's content, render it with `"watermark": false`, then:

```sh
node calibration/compare.mjs golden.png rendered.png --mask 0,0,414,48 --mask 16,156,48,48 --out diff.png
```

Mask the status bar and photo avatars. Text anti-aliasing alone accounts for about 4% (headless Chromium vs iOS CoreText), so the default limit is 5%. Look at `diff.png`: misplaced elements show as solid shapes or doubled text, anti-aliasing as faint outlines.

## 4. Record

- New look: add a token set `ios-<version>` / `android-<version>` in `renderer/tokens.js`; keep the old one.
- New behaviour: add a row to `references/wechat-facts.md` with version and date.
- Update `references/versions.md`.
