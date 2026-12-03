// Design tokens per platform × WeChat version.
// Every value here was measured from a real-device golden screenshot; the
// `source` field says which one. When WeChat changes, add a new entry and keep
// the old one so older mockups still render the way they looked.

export const TOKENS = {
  'ios-8.0.80': {
    source: 'iPhone 11 · iOS 26.7.3 · WeChat 8.0.80 · captured 2026-12-01',
    font: '-apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", sans-serif',
    color: {
      green: '#07c160',
      red: '#fa5151',
      blue: '#1485ee', // 公众号 folder icon
      serviceBlue: '#10aeff', // 服务号 folder icon
      bg: '#ededed', // nav bar + search strip
      surface: '#ffffff',
      pinned: '#efefef',
      divider: '#e5e5e5',
      pinnedDivider: '#d7d7d7',
      tabbarBg: '#f7f7f7',
      tabbarLine: '#dedede',
      text: '#191919', // rgba(0,0,0,.9)
      navText: '#181818',
      textSecondary: '#b2b2b2', // rgba(0,0,0,.3)
      textTime: '#cccccc', // rgba(0,0,0,.2)
      placeholder: '#b2b2b2',
      link: '#576b95',
    },
    // all sizes in pt (CSS px at deviceScaleFactor = device scale)
    statusBar: { height: 48 },
    nav: { height: 44, titleSize: 17, titleWeight: 500 },
    search: { stripHeight: 52, fieldHeight: 36, inset: 8, radius: 6, textSize: 17 },
    chatRow: {
      height: 72,
      avatar: 48,
      avatarRadius: 6,
      padX: 16,
      textX: 76,
      titleSize: 17,
      previewSize: 14,
      timeSize: 12,
      titleTop: 12,
      previewTop: 38,
    },
    badge: { height: 18, minWidth: 18, fontSize: 12, dot: 10 },
    tabbar: { height: 56, homeIndicator: 34, iconSize: 28, labelSize: 10 },
    // Chat page (service account / 1:1), measured from the 二四 活页 service chat.
    chat: {
      bg: '#ededed', bubble: '#ffffff', meBubble: '#95ec69',
      avatar: 40, avatarRadius: 4, side: 12, gap: 13, maxBubble: 288,
      textSize: 17, lineHeight: 21, padV: 10, padH: 12, bubbleRadius: 4,
      nameSize: 12, nameColor: '#7f7f7f', timeSize: 14, timeColor: '#b2b2b2',
      timeBlock: 44, msgGap: 18, switchGap: 17, afterTime: 5, beforeTime: 12, cardGap: 12, bottomPad: 12,
      sysSize: 14, sysLine: 23, sysColor: '#a5a5a5', sysLink: '#576b95', sysPadX: 32, sysGap: 9.5, sysAfterTime: -1,
      // 「内容由第三方 AI 生成」: 11.3pt, 2.5pt more room below it (service-chat-kw-resub.png).
      aiGap: 5, aiSize: 11.3, aiAfter: 2.5, aiBeforeMsg: 1, aiColor: '#a5a5a5', minBubble: 45, shortAlign: 'flex-start',
      // two of my own bubbles in a row sit 17pt apart, not 18 (group-chat-mine-loop18.png, 2026-12-02)
      meGap: 17,
      // Latin letters and digits carry no tracking (service-chat-me-bubbles.png, 2026-12-02)
      latinTracking: 0,
      // voice / sticker / 引用 / 撤回 (loop 18, group-chat-*-loop18 goldens, 2026-12-02). Voice: 3 s = 92.5pt wide, 10 s = 155.5pt (group-chat-voice-10s.png, loop 19) → 9pt per second up to 10 s; beyond 10 s assumed.
      // image messages sized from their pixel size (pw/ph): ~155pt-square area, long side ≤ 207 (OA images, 2026-12-02)
      image: { side: 155, maxLong: 207 },
      voice: { w3: 92.5, perSec: 9, perTen: 1.1, maxW: 222, h: 41, pad: 18, gap: 9, size: 15.5, dot: 8, dotGap: 12, transcribe: false, pillGap: 8, pillH: 20, pillPad: 8, pillSize: 12 },
      sticker: { size: 50, namedTop: 13 },
      quote: { gap: 4, h: 33, padX: 12, size: 14, bg: '#e1e1e1', color: '#666666', radius: 4 },
      recall: { linkGap: 6, before: 10, gap: 11 },
    },
    // Half-screen sheets (oa-follow-reddot-sheet.png, miniprogram-capsule-menu.png); sheet-relative pt.
    sheets: {
      auth: { top: 535, radius: 12, headTop: 570, icon: 23.5, iconMR: 0, headWeight: 500, titleTop: 615, rowTop: 653, rowH: 56, swW: 40, swH: 24, keepGap: 16, btnGap: 73 },
      privacy: { top: 556.5, radius: 12, titleTop: 594, bodyTop: 632, btnTop: 750 },
      confirm: { top: 349.5, radius: 12, headTop: 372, toTop: 407, cardX: 117, cardTop: 463, inTop: 682, btnTop: 750 },
      shareImage: { imgX: 57, imgY: 189, imgW: 300, imgH: 407, tileTop: 682, tileX: 22, pitch: 78.5, closeTop: 806 },
      radius: 12,
      follow: { top: 452, titleTop: 39, subTop: 68, titleSize: 16.5, subSize: 14.5, illTop: 125, illLeft: 107.5, btnTop: 301, btnLeft: 121, btnW: 171.5, btnH: 44.5 },
      menu: { top: 505.5, headH: 72, iconTop: 24, nameTop: 19, companyTop: 40.5, gridH: 228, tileX: 12, tilePitch: 68, rowTop: 20, rowPitch: 104, labelGap: 8, cancelTop: 300, cancelPad: 14 },
    },
    // Mini-program page chrome (miniprogram-page.png, miniprogram-launch-1.png).
    miniProgram: { capX: 321, capY: 54, capW: 87, capH: 32, homeX: 18, titleWeight: 600, ring: 64.5, splashIcon: 48, splashCenter: 330.5, nameGap: 15, nameSize: 17 },
    // Mini-program card in a chat (group-chat-miniprogram-card.png).
    mpCard: { width: 258, padX: 6, headPadX: 10, headTop: 10, icon: 20, appNameSize: 13, appNameColor: '#7f7f7f', titleSize: 17, cover: 246, coverH: 196.8, footer: 32, footerSize: 12, footerColor: '#7f7f7f' },
    inputBar: { height: 56, bg: '#f6f6f6', line: '#dddddd', fieldTop: 7, fieldHeight: 39, fieldLeft: 48.5, fieldRight: 89, iconSize: 32, keyboard: 301, kbMic: 19.5, micRight: 11.2, caret: { x: 9.5, h: 21 },
      // Input-area states (chat-voice-mode / chat-emoji-panel / chat-plus-panel / chat-quote-input .png, 2026-12-02):
      // 按住 说话 is a white pill 46.5pt in from the left, 86.5pt from the right, 1.5pt lower than the text field; the
      // 表情 / + panels sit right under the 56pt bar (heights from the panel art); a 引用 draft adds a grey box under
      // the field and makes the bar 31pt taller.
      hold: { left: 46.5, right: 86.5, dy: 1.5, h: 39, size: 16, weight: 600, color: '#1a1a1a' },
      panels: { emoji: 386, plus: 274 },
      quoteBox: { extra: 31, gap: 4, h: 29, padX: 12, size: 14, bg: '#eaeaea', color: '#6a6a6a', close: 12.5, closeRight: 15, closeColor: '#a3a3a3' } },
    // Full-width template-message card inside a service chat.
    templateCard: { x: 14, radius: 5, padTop: 22, padX: 19, titleSize: 17, rowSize: 15, rowHeight: 30, valueX: 99.5, valueGap: 24.5, valueTracking: -0.55, valueLatinTracking: 0.5, labelColor: '#888888', iconColor: '#b2b2b2', actionHeight: 44, actionSize: 14 },
    // Link card (article / page) in a chat bubble.
    linkCard: { width: 258, height: 122, padX: 10, titleSize: 17, descSize: 14, descColor: '#737373', thumb: 56, sourceSize: 12 },
    // 「服务通知」 card (Android service-notifications.png; iOS not compared yet).
    notifCard: { navRightPad: 12, timeBlock: 58, timeShift: 2, timeSize: 13, timeColor: '#a5a5a5', x: 16, gap: 16, radius: 8, appH: 58, appShift: 1, iconX: 19, icon: 19, iconGap: 10.5, appSize: 16, more: '#b2b2b2', moreRight: 16, padX: 17, textX: 17, titleTop: 26, titleSize: 17, titleLine: 24, rowsTop: 16.7, rowsBottom: 18, rowH: 32, rowSize: 15.5, valueX: 83, label: '#888888', actH: 40.4, actSize: 16, chevron: '#b2b2b2', saChevron: '#e5e5e5', chevRight: 12.3, chevSize: 24, actInsetR: 16 },
    notifCardIOS: { timeBlock: 44, timeSize: 14, timeColor: '#a5a5a5', x: 14, gap: 12, /* gap: 11.75 card → next time label (loop8) */ radius: 6, appH: 56, iconX: 19, icon: 24, iconGap: 8, appSize: 14.8, more: '#b2b2b2', moreRight: 19, titleTop: 22, titleSize: 17, titleColor: '#1a1a1a', bellRight: 16, textX: 20, rowsTop: 17.5, rowsBottom: 17, rowH: 30, rowSize: 15.4, valueX: 98, label: '#888888', actH: 44, actLeft: 19, actRight: 19, actSize: 13.7, chevron: '#b2b2b2' },
    webview: { bg: '#ededed', titleX: 56, titleTop: 4.5, titleOnlyTop: 11, titleSize: 17, titleWeight: 400, domTop: 24, domSize: 10.5, domColor: '#6b6b6b' },
    picker: { listTop: 147, searchH: 55, searchPad: 4, secPadT: 10, secColor: '#1a1a1a', secWeight: 600, radius: 12, secH: 37, rowH: 64, avatar: 40, textX: 68 },
    toast: { maxW: 189, padV: 11.8, padH: 18, size: 14, line: 16.7 },
    // Inside the 「服务号」 entry.
    serviceFolder: { bg: '#f7f7f7', cardX: 8, cardRadius: 8, headerSize: 15, noticeSize: 15, rowHeight: 29, timeColor: '#8c8c8c', moreColor: '#b2b2b2', tile: 195, tileGap: 8, tileImage: 259.5, tileHeight: 342, tileRadius: 6 },
  },
};

// Android WeChat 8.0.79 on a Xiaomi 17 Pro Max (HyperOS, Android 16), 400×869dp @3x.
// Only what differs from iOS is overridden; screens not measured on Android fall
// back to the iOS values and are marked uncalibrated in SCREEN_STATUS.
const IOS = TOKENS['ios-8.0.80'];
TOKENS['android-8.0.79'] = {
  ...IOS,
  oaMsg: { tabX: 106.2, tabDX: 89, tabSize: 14.5, tabTrack: 0, ulBottom: 6, ulW: 38, textSize: 15, textLine: 21, textTrack: 0, plain: true, endTop: 42 },
  platform: 'android',
  source: 'Xiaomi 17 Pro Max · Android 16 · WeChat 8.0.79 · captured 2026-12-01',
  font: 'MiSans, Roboto, "Noto Sans SC", -apple-system, "PingFang SC", sans-serif',
  color: {
    ...IOS.color,
    red: '#e75e58',
    bg: '#ededed',
    pinned: '#ededed',
    pinnedDivider: '#d5d5d5',
    headerLine: '#dbdbdb',
    divider: '#e5e5e5',
    tabbarBg: '#f7f7f7',
    tabbarLine: '#d2d2d2',
    textTime: '#a5a5a5',
    gestureBar: '#666666',
    fileHelper: '#5ac372',
    serviceBlue: '#50abf8',
    noticeOrange: '#eda150',
    kfBlue: '#3e83e6',
    tabActive: '#58be6a',
    tabIcon: '#000000',
  },
  nav: { height: 48, titleSize: 16.5, titleWeight: 500 },
  chatRow: { ...IOS.chatRow, avatarRadius: 4.5, textX: 76.5, titleTop: 13, previewTop: 37.5, titleSize: 16.5, previewSize: 13.5, previewTracking: -0.9, timeSize: 12, previewRight: 10.5 },
  badge: { height: 18, minWidth: 18, fontSize: 12, dot: 9.7, right: -5, top: -4, dotRight: -4 },
  tabbar: { height: 56, homeIndicator: 16, iconSize: 28, labelSize: 12, top: 5.4, labelGap: -0.6, badgeX: 20, badgeY: -0.5, dotStyle: 'right:-3px;top:1px;width:8px;height:8px' },
  // Chat page, measured from service-chat-template-cards.png (Android golden).
  // kf-chat.png: un-named bubbles 12dp apart, 24dp text lines with 8.3dp padding, 9dp after a time stamp.
  // group-chat-new-msg-pill-top.png (2026-12-02): consecutive named text bubbles in a group are 72.7dp apart → namedGap 15.3 (msgGap 18).
  // service-chat-ai-label-history.png: a one-character bubble is 31dp wide (minBubble; iOS 45), and a switch next to a named
  // bubble is 13.7dp (AI label → my bubble 34dp bubble-to-bubble, my bubble → named reply 30dp; iOS keeps 17).
  // A time stamp sits 2.3dp further below a template card and 2dp closer above one (service-chat-template-cards.png, service-chat-scan-subscribed.png).
  chat: { ...IOS.chat, latinTracking: null, aiBeforeMsg: null, pat: { afterTime: 16.7, after: 5.3 }, shortAlign: 'center', meBubble: '#a9ea7a', wxEmojiShift: -0.3, linkMark: { size: 21.5, ml: 9.7, mr: 9, shift: -2.5 }, beforeTime: 15, afterTime: 14, timeSize: 11.6, timeColor: '#a5a5a5', cardAfterTime: 4, cardGap: 6, beforeTimeAfterCard: 17.33, afterCard: 14.4, afterSystem: 12.5, sysBefore: 13, namedTop: 16, plainGap: 12, plainAfterTime: 10.3, gap: 11, maxBubble: 275, tracking: -0.7, wordSpacing: -1, plainLine: 24.5, plainPadV: 8.3, bookMarkLine: 0.25, aiSize: 12, aiAfter: 0, minBubble: 31, switchGap: 13.7, namedGap: 15.3, meGap: null,
    // 3 s = 83.7dp, 10 s = 146.7dp (group-chat-voice-10s.png, loop 19): 9dp per second up to 10 s; beyond 10 s assumed.
    voice: { w3: 83.7, perSec: 9, perTen: 1.5, maxW: 210, h: 40, pad: 8.7, gap: 8.5, size: 14.3, dot: 10, dotGap: 8, transcribe: true, pillGap: 8, pillH: 20, pillPad: 9.7, pillSize: 12 },
    sticker: { size: 65, namedTop: 15 },
    quote: { gap: 4, h: 28.7, padX: 8.7, size: 13.6, bg: '#e1e1e1', color: '#666666', radius: 4 },
    recall: { linkGap: 8, gap: 15 }, failed: '#e66b66', failedSize: 21.7, failedGap: 8.3, menuColor: '#576b95' },
  // 按住 说话 takes the field's own box; typing turns + into a green 发送 button (chat-typed-send-button.png) and
  // pulls the field and the emoji icon left. The panels are 362.7dp (表情) and 318.7dp (+) tall.
  inputBar: { ...IOS.inputBar, keyboard: 321, height: 56.3, bg: '#f7f7f7', line: '#d2d2d2', fieldTop: 9, fieldHeight: 39, fieldLeft: 48.7, fieldRight: 88.7, iconSize: 32, voiceX: 24, emojiX: 336, plusX: 376, mic: 20, micRight: 12,
    hold: { left: 48.67, right: 88.67, dy: 0, h: 38.67, size: 16.3, weight: 600, color: '#1a1a1a' },
    panels: { emoji: 362.67, plus: 318.67 },
    textPad: 13.2,
    send: { left: 340, top: 12.3, w: 49.7, h: 31.7, radius: 5, bg: '#58be6a', size: 16, fieldRight: 110.67, emojiX: 313.8 } },
  sheets: { ...IOS.sheets,
    // mp-subscribe-auth-popup.png / mp-privacy-sheet.png (Android): sheets sit higher, 24dp side padding, buttons 117dp / 132dp.
    auth: { ...IOS.sheets.auth, top: 509.3, x: 24, headTop: 533.5, icon: 24, iconML: 0, iconMR: 1.7, nameTracking: -0.55, reqML: 3.5, headWeight: 400, headSize: 16.2, titleTop: 595.2, rowTop: 633.3, rowH: 57, keepGap: 25, ck: 13, btnGap: 83, btnW: 117.4, denyX: 72.3, allowX: 210.3, green: '#58be6a', denyColor: '#474747', btnWeight: 400 },
    // mp-share-image-sheet.png (Android): image 51–349 × 188.3–551.7, tiles every 75dp from 22dp.
    shareImage: { ...IOS.sheets.shareImage, imgX: 51, imgY: 188.3, imgW: 298, imgH: 363.4, tileTop: 675, tileX: 22, pitch: 75, closeTop: 797.8, closeX: 183.8 },
    // mp-share-confirm.png (Android): 「发送给：」, 40dp avatar, 174.6×208.3 card, 312dp field, 119.7dp buttons.
    confirm: { ...IOS.sheets.confirm, top: 330.3, headTop: 355, toTop: 396.3, cardX: 112.7, cardTop: 452.7, inTop: 673.3, btnTop: 741.3 },
    privacy: { ...IOS.sheets.privacy, top: 546, x: 24, titleTop: 585.5, bodyTop: 624.2, btnTop: 742, btnW: 131, denyX: 60.3, okX: 208.7, green: '#58be6a', denyBg: '#f3f3f3' },
    menu: { ...IOS.sheets.menu, top: 335.7, headH: 73.6, iconTop: 23.6, iconLeft: 12, nameLeft: 48.7, nameTop: 20.3, companyTop: 41.8, nameSize: 15, nameWeight: 600, companySize: 11.8, recentsLabelX: 16, recentsLabelSize: 12.3, recentsLabelTop: 14, recentsTileTop: 42.7, recentsNameGap: 8, recentsDivider: 136.7, rowTop: 161.4, rowPitch: 110, gridH: 387.4, cancelTop: 461, cancelPad: 18.6, tileX: 12, tilePitch: 68, labelGap: 7.6, labelSize: 11, labelLine: 14 } },
  // group-chat-miniprogram-card.png (Android): a hairline 12dp under the cover, then a violet 「S」 and a smaller 「小程序」.
  mpCard: { ...IOS.mpCard, footer: 33.3, footerPadT: 12.3, footerSize: 10.5, footerIcon: '#7a8bdc', footerIconW: 9.6, footerGap: 3.7, footerPadL: 6.7, footerLine: { inset: 6.3, top: 12 } },
  serviceFolder: { ...IOS.serviceFolder, tile: 187.3, tileGap: 8.3, tileImage: 250, tileHeight: 331 },
  miniProgram: { ...IOS.miniProgram, capX: 294.7, capY: 56, capW: 96, capH: 32, homeX: 14, backX: 16, titleWeight: 500 },
  // webview-notice-detail.png / webview-loading-domain.png (Android): × 13.3dp glyph centred at x20, 16.7sp title, 11.5sp domain; loading line 3dp #58be6a.
  webview: { ...IOS.webview, xLeft: 9.1, xSize: 21.8, titleSize: 16.7, titleTop: 5, titleOnlyTop: 13, domTop: 26, domSize: 11.5, domColor: '#6b6b6b', barH: 3, barColor: '#58be6a' },
  templateCard: { ...IOS.templateCard, valueGap: null, valueTracking: null, valueLatinTracking: null, x: 16, radius: 8, padTop: 15.7, padX: 16.7, titleSize: 16.5, rowSize: 15, rowHeight: 31, valueX: 87.3, tracking: -0.6, wrapLine: 21, moreRight: 16.5, chevColor: '#e3e3e3', actionHeight: 44.3, rowsTop: 18.5, rowsBottom: 20.5, actionSize: 15 },
};


// Service-account profile / settings / bottom action sheet. Measured on Android 8.0.79
// (service-profile-followed.png, service-settings.png, service-profile-more-*.png); the iOS
// values are the same numbers, not yet checked against an iPhone.
const PROFILE = { avTop: 104, av: 80, textX: 108.7, nameTop: 113, nameSize: 21, nameLine: 24, coTop: 139.5, coSize: 15, vSize: 16, vGap: 3, vColor: '#3e83e6', regionTop: 157.5, regionSize: 14.5, renameShift: 20, descTop: 199, descSize: 16, descLine: 22, btnTop: 238.7, btnH: 40, btnGap: 8.6, btnBg: '#f2f2f2', btnRadius: 6, btnSize: 14.3, btnWeight: 500, followBg: '#58be6a', tabTop: 302, tabSize: 13.7, tabGap: 18.3, ulTop: 21.5, ulH: 1.7, groundTop: 326.7, fade: 58, groundPad: 10.6, cardX: 8, cardRadius: 8, expH: 48, expPadL: 14.7, expPadR: 16, expSize: 13.7, postImgH: 164.7, postTitleGap: 15, postPadB: 16.6, expectColor: '#5b6a92', postGap: 16, navRightPad: 8 };
// iOS 8.0.80 (service-profile-followed.png / service-settings.png, iPhone 11, 2026-12-01).
const IOS_PROFILE = { followBg: '#07c160', avTop: 100, nameTop: 109, nameSize: 19, nameLine: 24, coTop: 133.5, coSize: 14, regionTop: 152.5, regionSize: 14, descTop: 195, descSize: 14.5, descLine: 20.5, descTracking: -0.35, statsGap: 0.5, statsLine: 20, statsSize: 14, statsColor: '#7f7f7f', btnTop: 234.5, btnH: 40, btnGap: 8, btnSize: 14, tabTop: 297, tabSize: 14, tabGap: 22, ulTop: 23, ulH: 1.5, groundTop: 322.5, fade: 42, groundPad: 11.5, cardX: 8, cardRadius: 8, expH: 48, expPadL: 16, expPadR: 15, expSize: 13.7, postGap: 20, postImgGap: 11.5, allColor: '#002666', expectColor: '#002666', feedHeadH: 50, feedHeadPadT: 9.5, feedHeadPadL: 12, feedHeadPadR: 13, feedHeadSize: 15, feedHeadWeight: 500, tileGap: 8, tileH: 339, tileImgH: 263,
  // loop 13 (oa-sub-profile-followed/-unfollowed.png, service-profile-with-tabs-unfollowed.png, iPhone 11 8.0.80)
  channelLine: 21, likesLine: 20.5, channelColor: '#002666', likesColor: '#737373', shopGap: 8.5, shopH: 48, shopBlock: 57, shopBg: '#fafafa', shopPadL: 17, shopPadR: 18.5, shopIconGap: 4, shopSize: 15.5, shopActSize: 14.5, shopActColor: '#717171',
  pinHeadH: 41.5, pinHeadPadT: 10.5, pinRowH: 44, pinRowPadR: 22, pinImgH: 169, pinTitlePadT: 14.75, pinCardPadB: 14, pinPostGap: 12,
  gridTop: 10, gridTileH: 333, gridImgH: 253.5, gridTitlePadT: 8 };
// Android subscription-account profile (oa-sub-profile-*.png, Android 8.0.79, 2026-12-02): the description is 14dp on
// ~19.85dp lines; 「视频号」 and 「共获得」 lines 24 / 22dp apart; unfollowed the green button reads just 「关注」 and is a
// little wider than 私信 (180 vs 172dp).
const ANDROID_SUB_PROFILE = { descTop: 200, descSize: 14, descLine: 19.85, statsGap: 1.4, channelLine: 28, likesLine: 18.7, tabTop: 300.6, pinHeadPadT: 3.8, pinHeadH: 30.5, pinImgH: 164.7, pinCardPadB: 19, pinPostGap: 19, descTracking: -0.33, followText: '关注', followGrow: 1.0465 };
const IOS_SETTINGS = { topGap: 15, navLine: false, rowH: 55, padL: 16, padR: 16, notePadT: 3, notePadB: 16, noteSize: 13, lineW: 0.5, rowGap: 1, noteLine: 18, noteColor: '#737373', swW: 51, swH: 31, green: '#07c160', offBg: '#e9e9eb', chevR: 2 };
const SETTINGS = { rowH: 56, padL: 16.7, padR: 16.3, size: 17, lineColor: '#e5e5e5', lineW: 0.34, offBg: '#e5e5e5', divL: 16, chevR: 2.3, notePadT: 10.6, notePadB: 12.8, noteSize: 13.5, noteLine: 20, noteColor: '#a5a5a5', gap: 8, swW: 50.7, swH: 30.7, green: '#58be6a', navLine: true };
const ACTIONS = { bottom: 869, rowH: 56.67, gap: 8, gapBg: '#f7f7f7', cancelH: 71.7, size: 17, red: '#ea3323', radius: 12, dim: 0.6 };
for (const k of Object.keys(TOKENS)) {
  TOKENS[k].profile = { ...PROFILE, channelLine: 21, likesLine: 20.5, channelColor: '#576b95', likesColor: '#7f7f7f', shopGap: 8.5, shopH: 48, shopBlock: 57, shopBg: '#fafafa', shopPadL: 17, shopPadR: 18.5, shopIconGap: 4, shopSize: 15.5, shopActSize: 14.5, shopActColor: '#7f7f7f', pinHeadH: 41.5, pinHeadPadT: 10.5, pinRowH: 44, pinRowPadR: 22, pinImgH: 169, pinTitlePadT: 14.75, pinCardPadB: 14, pinPostGap: 12, gridTop: 10, gridTileH: 333, gridImgH: 253.5, gridTitlePadT: 8, statsLine: 0, statsGap: 0, statsSize: 14, statsColor: '#7f7f7f', feedHeadH: 51, feedHeadPadL: 12, feedHeadPadR: 13, feedHeadSize: 15, feedHeadWeight: 500, tileGap: 8, tileH: 339, tileImgH: 263, ...(k.startsWith('ios') ? IOS_PROFILE : {}), ...(TOKENS[k].profile || {}) };
  if (!k.startsWith('ios')) TOKENS[k].profile.sub = { ...ANDROID_SUB_PROFILE, ...(TOKENS[k].profile.sub || {}) };
  TOKENS[k].settings = { ...SETTINGS, ...(k.startsWith('ios') ? IOS_SETTINGS : {}), ...(TOKENS[k].settings || {}) };
  TOKENS[k].sheets = { ...TOKENS[k].sheets, actions: { ...ACTIONS, ...((TOKENS[k].sheets || {}).actions || {}), ...(k.startsWith('ios') ? { bottom: 896, cancelH: 90, rowH: 53.6, gap: 6.4, red: '#e64340' } : {}) } };
}
export const DEVICES = {
  iphone11: { width: 414, height: 896, scale: 2, statusBar: 48, homeIndicator: 34, notch: true },
  'iphone15pro': { width: 393, height: 852, scale: 3, statusBar: 54, homeIndicator: 34, notch: true },
  'iphone-se': { width: 375, height: 667, scale: 2, statusBar: 20, homeIndicator: 0, notch: false },
  // 1200×2608 px on the phone; 869dp here renders 2607 px (calibration drops the last row).
  xiaomi17promax: { width: 400, height: 869, scale: 3, statusBar: 48, homeIndicator: 16, notch: false, android: true },
};

export const DEFAULT_VERSION = 'ios-8.0.80';
export const DEFAULT_DEVICE = 'iphone11';
