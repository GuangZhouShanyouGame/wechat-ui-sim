// The simulated WeChat "world": accounts, chats, messages, notices and the
// screen stack. Everything a user sees is derived from it; taps and outside
// events change it. Pure functions only, so the same engine runs in the
// workbench (browser), the CLI and the MCP server.
//
// Every behaviour carries a source so the UI and agents can tell a rule seen
// on a real phone from one taken from docs or assumed:
//   verified  — seen on a real device (see references/wechat-facts.md)
//   doc       — from WeChat's official documentation, not yet seen on device
//   assumed   — our best guess; shown with a 「未验证」 mark
//
// A rule seen on one phone only says so per platform:
//   source: { ios: 'verified', android: 'assumed' }
// A plain string means the same source on both. A platform missing from the
// object counts as assumed. Hosts never read RULES[x].source directly: each
// log entry already carries the source for the world's platform (ruleSource),
// and rulesFor(platform) lists every rule resolved the same way.

export const PLATFORMS = ['ios', 'android'];
// 'ios-8.0.80' / 'android-8.0.79' / 'android' / a world → 'ios' | 'android'.
export const platformOf = (x) => (String(x && typeof x === 'object' ? x.version : x || '').startsWith('android') ? 'android' : 'ios');
export function ruleSource(rule, platform) {
  const s = RULES[rule]?.source;
  if (s == null) return undefined;
  return typeof s === 'string' ? s : s[platformOf(platform)] || 'assumed';
}
// Every rule with its source on that platform, plus the per-platform sources and the note.
export function rulesFor(platform) {
  const p = platformOf(platform);
  return Object.fromEntries(Object.entries(RULES).map(([k, r]) => [k, {
    source: ruleSource(k, p), sources: Object.fromEntries(PLATFORMS.map((q) => [q, ruleSource(k, q)])), note: r.note,
  }]));
}

export const RULES = {
  rowActions: { source: 'verified', note: 'Chat-row actions. Android 8.0.79: long-press opens a small white menu at the finger — 标为未读 / 置顶该聊天 / 不显示该聊天 / 删除该聊天; on a pinned service account 标为未读 / 取消置顶 / 不再关注 / 不显示该聊天 / 删除该聊天; the pressed row turns grey. iOS 8.0.80: a left swipe shows 标为未读 (blue) / 不显示 (orange) / 删除 (red), no pin action. A long-press on an iOS row gives no menu or preview: held 500 ms, 1.5 s or 3 s (the 1.5 s that opens the message menu), the row only greys while held and the chat opens on release (iOS 8.0.80, 文件传输助手, 2026-12-01/02). Once a row is unread the first action reads 标为已读 (both 2026-12-01).' },
  markUnread: { source: 'verified', note: '标为未读 puts an unread mark on the row without moving it: a red 「1」 that counts toward 微信 (N) and the tab badge on an unmuted chat, a red dot and no change to 微信 (N) on a muted one; 标为已读 removes it (iOS 8.0.80 文件传输助手, Android 8.0.79 文件传输助手 and the muted 24小助理, 2026-12-01).' },
  markUnreadOpen: { source: 'verified', note: 'Opening a chat marked unread clears the mark: 文件传输助手 marked unread (微信 (2)), opened, back — no badge, 微信 (1) (iOS 8.0.80, 2026-12-01). Inside the chat the back button already counted only the other unread chats. Same on Android 8.0.79 (2026-12-02): a 1:1 chat marked unread, WeChat(5); opened — back badge 4; back — no badge, WeChat(4).' },
  rowPin: { source: { ios: 'verified', android: 'verified' }, note: '置顶该聊天 (Android long-press menu) puts the chat at the very top of the pinned block — above pinned chats with newer messages, so pinned chats are ordered by when they were pinned — with the grey pinned background; the phone shows its own toast 「已置顶」 (WeChat icon + text). On a pinned person chat the menu reads 标为未读 / 取消置顶 / 不显示该聊天 / 删除该聊天, and 取消置顶 puts the row back by time with 「已取消置顶」 (Android 8.0.79, 文件传输助手, 2026-12-01; undone). On iOS pinning is in chat details → 置顶聊天. iOS 8.0.80 (2026-12-01, 文件传输助手): pinning is the 置顶聊天 switch in the chat\'s 聊天详情 (··· in the chat); no toast. The chat goes to the top of the pinned block, above the pinned 二四 活页 with a newer message, as on Android. Switched off, it does not go back by time: it sits at the top of the unpinned rows (above the newer 公众号 row) until a newer message arrives elsewhere, i.e. it sorts as of the unpin.' },
  rowHide: { source: { ios: 'verified', android: 'verified' }, note: '不显示（该聊天）: the row leaves the list without a toast and comes back with the next message; opening the chat from search does not bring it back. iOS 8.0.80: swipe › 不显示 turns the buttons into one orange 「不显示该聊天」, a second tap hides. Android 8.0.79: long-press › 不显示该聊天 shows, the first time only, a sheet 「不显示聊天后，聊天记录将不会被删除 / 通过搜索聊天内容，可以找回这个聊天。」 [我知道了], then the alert 「不显示该聊天?」 取消 | 不显示 (red). Both on 文件传输助手, 2026-12-02; a 「回来」 sent to it brought the row back.' },
  rowDelete: { source: { ios: 'verified', android: 'verified' }, note: '删除（该聊天）: the row and its messages go, no toast; the next message brings the row back with an empty history. Android 8.0.79 (文件传输助手, 2026-12-02): long-press › 删除该聊天 → alert 「删除后，将清空记录同时不显示聊天」 取消 | 删除 (red). iOS 8.0.80 (文件传输助手, loop 25): swipe › 删除 turns the buttons into one red 「删除并清空记录」, a second tap deletes; opening it from search showed an empty chat.' },
  mutedCountPrefix: { source: { ios: 'verified', android: 'verified' }, note: 'A muted group with more than one unread message prefixes its preview with the count: iOS 「[3条] LLLL: 测试 N条 3」 (with a space), Android 「[3条]小叶同学群发助手2: 回测 N条 3」 (no space); red dot and bell, 微信 (N) unchanged (模拟器测试群, 2026-12-02, three messages each way).' },
  groupNoticePost: { source: { ios: 'verified', android: 'verified' }, note: 'The owner posts a 群公告 from 聊天信息 › 群公告 (编辑 › 完成 › 「发布该公告会通知全部群成员」 发布). It lands in the chat as the owner\'s text 「群公告\\n<text>」 — on the owner\'s side with a blue 「设为群待办」 under it — and a white bar with an orange horn and the text sits under the nav until the notice is read; the chat-row preview is the notice text (「<owner>: <text>」 for members). 聊天信息 then shows the text under 「群公告」. No pop-up on the member\'s side (Android, 2026-12-02 模拟器测试群).' },
  recentDrawer: { source: 'verified', note: 'Pulling the chat list down opens 「最近」. iOS 8.0.80: no status bar, dark blurred backdrop, 搜索小程序, the 「听音乐可前往「发现 > 听一听」」 hint, 「最近使用的小程序」 as round icons four per row (体验版 tag on trial builds), 「刚刚看过的直播、视频、文章等将出现在这里。」, and the chat list peeking up as a 「微信 ⊕」 bar that closes it (2026-12-01); the bar carries the count, 「微信 (3)」, and once a mini program is in 我的小程序 a second section 「常用的小程序」 follows, the empty-state line moving down under it (2026-12-02). Android 8.0.79: the status bar stays, a small 「搜索」 pill sits right of the title instead of the field, no 听一听 hint, two titled sections 「最近使用的小程序」 (更多 >) and 「常用的小程序」, and the peeking bar repeats the chat-list header (WeChat(N), search, +); tapping it closes the drawer (2026-12-02).' },
  oaFolderEmpty: { source: { ios: 'assumed', android: 'verified' }, note: 'Android 8.0.79 (2026-12-02), an account that follows no subscription account: 「公众号」 still has its row (no preview) and opens to 「暂无消息」 alone under the search and person icons — no card, 更多消息 or 看一看. iOS not checked (the iOS test account follows subscription accounts).' },
  oaMe: { source: { ios: 'verified', android: 'verified' }, note: 'The person icon in 「公众号」 opens the reader\'s own page (Android 8.0.79, 2026-12-02): 设置 at the top right, then 我关注的公众号 / 赞、收藏和最近阅读 / 赞赏和付费 / 划线和留言 / 稍后听和播放历史, then 通知. 我关注的公众号 (tabs 最近更新 / 最近关注) said 「暂无关注的公众号」 although the account follows two service accounts: it lists subscription accounts only. iOS 8.0.80 (golden oa-me.png) shows the same list plus a 浏览身份 row on top (and 我的公众号 for an account owner), but the simulator draws the Android layout on iOS, and the subscription-only 我关注的公众号 was not checked there. Checked on iOS 8.0.80 (2026-12-01): the same rows with 浏览身份 (the reader\'s name and avatar) on top, and 我的公众号 with the owned account below 通知 for an account owner; 我关注的公众号 listed only the subscription account 36氪, not the three service accounts the reader follows — subscription accounts only, as on Android.' },
  msgLongPress: { source: { ios: 'verified', android: 'verified' }, note: 'Long-pressing a message (Android 8.0.79, 2026-12-02) opens a dark panel above it (below when there is no room), five actions per row, no scrim. A text message: 复制 转发 收藏 删除 多选 / 引用 提醒 连续朗读 翻译 搜一搜, with the whole text selected between two green handles. A link card: 转发 收藏 引用 删除 多选 / 提醒 连续朗读 (no 复制), the card greyed. Dismissed with back. iOS 8.0.80 (2026-12-01): a 1.5 s press on a text bubble (500 ms is too short and opens nothing) gives the same ten actions in the same order and the same #4c4c4c colour, with filled glyphs, a 305.5pt panel (radius 8, 58.1pt pitch, 73pt rows) and 14pt labels; the text is selected with two small green handles.' },
  copyToast: { source: { ios: 'verified', android: 'verified' }, note: '复制 closes the menu and shows the phone\'s own toast with WeChat\'s icon, 「已复制」, for under a second (Android 8.0.79, HyperOS, 2026-12-02). Copying a URL also made HyperOS offer 「打开浏览器」 in a banner, which is the phone, not WeChat. **iOS shows nothing**: the menu fades out in about 0.2 s and no toast appears (iOS 8.0.80, 2026-12-01, frames every 0.35 s for 3 s); the clipboard held the text.' },
  kfFolder: { source: { ios: 'assumed', android: 'verified' }, note: 'Customer-service conversations (mini programs, WeCom 微信客服) are folded into a 「客服消息」 entry; opening it lists each conversation (Android 8.0.79, 2026-12-01). iOS not captured; the simulator draws the Android 客服消息 page on iOS.' },
  kfChatShape: { source: { ios: 'assumed', android: 'verified' }, note: 'A customer-service chat shows the agent name with 「>」 and the company under it; unsent messages carry a red 「!」; 「已接入智能助手」 appears as a grey system line (Android 8.0.79). iOS not captured; drawn with the Android layout there.' },
  kfMenu: { source: { ios: 'assumed', android: 'verified' }, note: 'Tapping a msgmenu 「选：…」 line sends exactly that text as the user\'s message; 小叶同学 first says 「我看看哈，稍等～」, the grey 「已接入智能助手」 line appears, then the answer arrives (Android 8.0.79, 2026-12-01). Nothing is executed without 「确认执行」 (our code, core/space/src/kf/pipeline.ts). iOS not checked.' },
  kfMenuExpired: { source: 'doc', note: 'Our code says a stale menu id gets 「已过期，没有执行任何操作。」, but on the device (Android, 2026-12-01) a two-day-old 「选：…」 option was answered by the AI as a normal message instead. Treat 「已过期」 as unconfirmed for 「选：…」 options.' },
  scanLoginNotice: { source: { ios: 'assumed', android: 'verified' }, note: 'Scanning the web console login code with a phone that follows 二四 活页 gets 「有人正在 Mac · Chrome 上登录活页。\n是你本人？点这里确认登录\n不是你发起的就不用理会，10 分钟后自动作废。」 from the account (Android 8.0.79, 2026-12-01). iOS not checked.' },
  kfMenuResult: { source: 'assumed', note: 'What the bot actually does after 「确认执行」 is not triggered on a device (it would really change the account).' },
  servicePin: { source: 'verified', note: 'A service account is pinned from its profile: ··· → 置顶服务号 (取消置顶 once pinned); the sheet also has 推荐给朋友 / 更多信息 / 设置 / 投诉 / 不再关注 on Android 8.0.79, with 投诉 before 设置 on iOS 8.0.80 (both 2026-12-01). 取消置顶 leaves 「服务号」 as it was: what arrived while the account was pinned does not move into the entry or its 「通知」 list (Android 8.0.79, 2026-12-01 22:51 PST: after unpinning, 「服务号」 kept its 22:19 kf preview although the account\'s last message was a 22:39 text).' },
  servicePinnedRow: { source: 'verified', note: 'A pinned service account gets its own pinned row at the top (blue-grey name, muted bell, preview = its latest message of any kind without the account prefix: a template notice title, or a free-form kf link card such as 「[链接] …」 that never shows in 「服务号」); it still appears in 「服务号」 too (Android 8.0.79 and iOS 8.0.80, 2026-12-01).' },
  servicePinnedNotice: { source: 'verified', note: 'A new message to a pinned, muted service account updates its own row (preview and time) with a red dot and no count; 微信 (N) does not change, and a free-form kf message leaves the folded 「服务号」 entry untouched (iOS 8.0.80, 2026-12-01, a kf link card inside the 48h window). Android 8.0.79 (2026-12-02): a pinned, muted account\'s reply gave its row a red dot and the bell, total unchanged.' },
  servicePinnedTemplate: { source: { ios: 'assumed', android: 'verified' }, note: 'A template notice to a pinned account lands in that account\'s own chat and pinned row; the folded 「服务号」 entry does not change (Android 8.0.79, 2026-12-01: 「公文已生成通知 V4」 arrived while 「服务号」 kept showing the previous day\'s notice). iOS: a template notice to a pinned account not captured.' },
  serviceMuteMeaning: { source: 'verified', note: 'What 消息免打扰 does, in WeChat\'s own words under the switch: 「开启后，所有通知将用红点显示，不再显示未读数字」 — on = red dot, off = unread number (iOS 8.0.80 设置 page, 2026-12-01). Android has no such note under its switch; the behaviour matched there (2026-12-02: muted = dot, off = number).' },
  serviceMuteOff: { source: 'verified', note: 'Turning 消息免打扰 off makes the account show an unread number instead of a dot, and its messages count toward 微信 (N): seen on Android 8.0.79 (2026-12-01, pinned 二四 活页 row showed a red 「1」, no bell, title WeChat(1)) and stated by the iOS 8.0.80 设置 page text. Also seen on iOS 8.0.80 (2026-12-02): pinned with 免打扰 off, a red 「1」 and the total up by one.' },
  serviceSettings: { source: 'verified', note: 'The account 设置 page. Android 8.0.79: 消息免打扰 + 接收文章推送 (one note), 在聊天中使用位置信息, 添加到桌面, 清空内容, 通知消息管理, 个人信息与权限使用记录. iOS 8.0.80: 消息免打扰 (note: 红点, no number), 接收文章推送 (note), 通知消息管理 / 在聊天中使用位置信息 / 清空内容, 已获取的信息, 个人信息与权限使用记录. Neither has a pin switch (2026-12-01).' },
  listOrder: { source: 'verified', note: 'Pinned first, then by latest message time. iOS 8.0.80 and Android 8.0.79.' },
  titleCount: { source: 'verified', note: '微信 (N) counts unread messages in unmuted chats only. 微信 (N) on iOS 8.0.80, WeChat(N) on Android 8.0.79.' },
  mutedDot: { source: 'verified', note: 'Muted chats show a dot instead of a count. iOS 8.0.80 and Android 8.0.79 (muted 24小助理).' },
  serviceFolder: { source: 'verified', note: 'Service accounts have no row of their own; they live in the 「服务号」 entry. iOS 8.0.80 and Android 8.0.79 (2026-12-01).' },
  serviceNoticeLifts: { source: 'verified', note: 'A template notice moves 「服务号」 up with [N条通知] and a dot; the title count does not change. iOS 8.0.80 (2026-12-01); on Android 8.0.79 the entry carried the dot and [N条通知] that opening it cleared (serviceFolderClears).' },
  serviceFreeformSilent: { source: { ios: 'verified', android: 'verified' }, note: 'Customer-service (free-form) messages to an unpinned account. iOS 8.0.80 (2026-12-01, two kf messages at 02:28 right after following, 消息免打扰 on by default): the list did not change. Android 8.0.79 differs: the folded 「服务号」 entry always moves up by time with 「<account>: <message preview>」; with 消息免打扰 on that is all (2026-12-02 18:10, kf link card), with it off the entry also gets a red dot and a red 「[<account>通知]」 prefix, 「[<account>等N条通知]」 for several — not the template wording 「[N条通知]」 — and 微信 (N) stays the same (2026-12-01 22:19: a 小叶同学 kf text, i.e. message/custom/send with customservice.kf_account and aimsgcontext.is_ai_msg=1, then a kf image). Inside, 「N条通知」 shows a one-line card 「<account>: <preview>」 with a yellow bell over a peek of the previous one. In the 「通知」 list these kf messages are one-line rows (kfNoticeLines). Messages that arrive while the account chat is open leave the entry alone (serviceOpenChatQuiet). iOS was also seen with a dot and 「[二四 活页通知]」 once (2026-12-02 18:31, 免打扰 off) but that is not modelled on iOS. Corrected 2026-12-02 02:17 (Android, staff kf text via the ops reply tool, 二四 活页 unpinned and 消息免打扰 on): the muted case is the same as unmuted — 「服务号」 moved up with a red dot and red 「[二四 活页通知]」 + 「二四 活页: <text>」, WeChat(N) unchanged. (The 12-02 18:10 「no dot」 note came from a link card and is superseded.) Inside: 「1条通知」, a one-line card with the yellow bell and 「1分钟前」, no peek when there is only one; it stays after the message is read in the chat.' },
  serviceOpenChatQuiet: { source: { ios: 'verified', android: 'verified' }, note: 'A message that arrives while its service account\'s chat is on screen leaves the folded 「服务号」 entry alone: no move, no dot, no new preview, no 「通知」 row. Seen on Android 8.0.79 with the account unpinned and 免打扰 off (2026-12-01 22:52–22:54 PST): a push-code card and a passive subscribe reply, both into the chat a scan had just opened. The simulator applies it to customer-service messages arriving in the open chat too; that case is inferred, not seen. iOS 8.0.80 (2026-12-01 23:34 PST), account unpinned and 免打扰 off: a push-code scan opened the chat over the image page and the card arrived there; 「服务号」 stayed at its 18:31 entry with no dot, 微信 (3) unchanged, no new row in 「服务号通知」.' },
  kfNoticeLines: { source: { ios: 'verified', android: 'verified' }, note: 'In the 「通知」 list (服务号 → 通知) free-form kf messages that reached the folder show as one-line white rows — account logo, 「<account>: <preview>」, blue 「查看」 — under their time label, between the template cards; several in the same minute share one label (Android 8.0.79, 2026-12-01 22:53 PST: 18:10 link card, 22:19 text + image). Row 54dp tall, 16dp from the sides, 10dp apart, 32dp logo. Where 「查看」 goes is assumed to be the chat, like noticeOpensChat. iOS 8.0.80 (2026-12-01): the same one-line row with 查看 under its time label, in a list titled 「服务号通知」 (Android: 「通知」).' },
  serviceFolderClears: { source: 'verified', note: 'Opening 「服务号」 clears its dot and [N条通知]; the preview keeps the last notice title (iOS 8.0.80 and Android 8.0.79, 2026-12-01).' },
  mpWarmStartAndroid: { source: 'verified', note: 'On Android a mini program opens straight to the page shell without the icon splash, warm or cold (after force-stopping WeChat): just the nav bar, capsule and a green progress line until the page loads (8.0.79, 2026-12-01).' },
  mpHome: { source: { ios: 'verified', android: 'verified' }, note: 'The house button left of the title (回到首页) relaunches the mini program on its home page, which draws its own top bar (活页 LivePage → 微信读者 / the reader\'s workspace home). iOS 8.0.80 (2026-12-01); Android 8.0.79 (2026-12-01 22:21: a page opened from a group\'s mini-program card, house → home at once, no splash, no progress line).' },
  mpSubscribeDeny: { source: { ios: 'assumed', android: 'verified' }, note: 'Tapping 拒绝 in the subscribe popup returns to the page body with no message (Android 8.0.79; the 「没开提醒，下次再点也行」 toast in our code was not seen). iOS 拒绝 not captured. iOS still blocked (2026-12-02): the mini program\'s 设置 › 订阅消息 lists one template, already 接收 with the choice kept, so no sheet appears. Deleting the mini program from the 最近 drawer does not reset it (iOS 8.0.80, 2026-12-02 00:57): after the delete the privacy prompt came back, but 更新时提醒我 still showed no sheet (a spinner on the button, then straight back to the page) and 通知管理 still read 日报提醒 = 接收. The kept choice belongs to the account, not the local install; the template page offers only 接收 / 接收并提醒 / 不接收 (no "ask again"), so another account or another template is needed to see iOS 拒绝. The 体验版 (trial build) shares the kept choice (2026-12-02 02:22): 更新时提醒我 there also gave a spinner and straight back, no sheet.' },
  privacyDenySilent: { source: 'verified', note: 'Tapping 拒绝 in the privacy prompt silently does nothing: no copy, no toast (Android 8.0.79, 活页 复制链接). iOS 8.0.80 (2026-12-02 00:56, 活页 deleted from the 最近 drawer first, which withdraws the earlier 同意): 复制链接 on the share page brought the prompt back; 拒绝 closed it and the share page stayed as it was — no toast (frames at 0, 0.3, 1.1 and 2.6 s), the clipboard still empty. Same as Android.' },
  pickerRecentsAndroid: { source: 'verified', note: 'On Android 「选择聊天」 starts with a 「最近转发」 row of recent targets, closes with a ⌄ button, and the list header reads 创建聊天 | 转到WeCom (8.0.79).' },
  mpMenuRecentsAndroid: { source: 'verified', note: 'On Android the capsule ··· menu starts with a 「转发给」 row of recent chats; there is no 星标 tile (8.0.79).' },
  noticeOpensChat: { source: { ios: 'verified', android: 'verified' }, note: 'Tapping a notice card inside 「服务号」 opens that account chat. iOS 8.0.80 (2026-12-01); Android 8.0.79 (2026-12-01 22:20: the unread 「二四 活页: [图片]」 card opened the 二四 活页 chat at its newest messages; from the read 「通知」 list, tapping a card\'s account header opens the chat scrolled to that notice).' },
  followSheet: { source: { ios: 'verified', android: 'assumed' }, note: 'Following shows 「公众号消息将用小红点提醒」. Seen on iOS 8.0.80 (2026-12-01, 二四 活页). Android not captured; the simulator shows the iOS sheet there. Android 2026-12-02: following a subscription account (36氪) shows no sheet (oaFollowNoSheet); a service-account follow on Android is still not captured.' },
  kfWindow: { source: 'doc', note: 'Customer-service messages: a user message opens 48 h for 5 messages; follow, scan or a click/scan menu tap opens 1 min for 3. Menu taps never open the 48 h window.' },
  subscribeOnce: { source: 'doc', note: 'One-time subscription: each user authorisation allows exactly one message, no expiry.' },
  subscriptionWhere: { source: 'doc', note: 'Subscription notices go into the account for followers, into 「服务通知」 for non-followers.' },
  mpSubscribeKeep: { source: 'doc', note: 'With 「总是保持以上选择」 ticked, later requests for the same templates no longer show the sheet and reuse the last choice (wx.requestSubscribeMessage docs).' },
  templateToMp: { source: 'doc', note: 'A template message may carry a miniprogram (appid + pagepath); 查看详情 then opens the mini program instead of the url (template message API docs).' },
  h5OpenTag: { source: 'doc', note: 'A web page inside WeChat opens a mini program or an app only through the JS-SDK open tags wx-open-launch-weapp / wx-open-launch-app (certified service account, bound domain); outside WeChat it uses URL Scheme / URL Link.' },
  mpSubscribe: { source: 'doc', note: 'Mini-program subscribe messages land in 「服务通知」; 查看详情 opens the mini program.' },
  templateAllowed: { source: 'doc', note: 'Template messages: certified service accounts only, user-triggered service notices only; no marketing, promotion, red packets or coupons.' },
  serviceNotificationsCount: { source: { ios: 'assumed', android: 'verified' }, note: '「服务通知」 shows a red count and adds to 微信 (N) (Android 8.0.79, 2026-12-01). iOS not checked.' },
  mpCardOpens: { source: 'verified', note: 'Tapping a mini-program card in a chat shows the launch splash (icon + name + capsule), then the page with the capsule (··· and ⦿) and a home button (iOS 8.0.80). Android 8.0.79 opens without the splash: see mpWarmStartAndroid.' },
  mpCapsuleClose: { source: { ios: 'verified', android: 'verified' }, note: 'The capsule ⦿ closes the mini program and returns to the chat it was opened from. Seen on Android 8.0.79 (back to the group chat, 2026-12-01). iOS 8.0.80 (2026-12-01): ⦿ on the 水果英语 page closed it straight back to the 小叶同学 · 测试班 group chat.' },
  newMsgPillTop: { source: { ios: 'verified', android: 'verified' }, note: 'Opening a chat with many unread messages shows 「N条新消息」 with an up chevron at the top right (iOS 8.0.80, 15 unread). The threshold used here (10) is assumed. Android 8.0.79 (2026-12-02, a group with 12 unread from one member): 「⌃ 12条新消息」 at the top right, green on a near-white pill with a grey hairline. After leaving and coming back the pill counts only the unread still above the screen (3). Tapping it jumps to the first unread under a 「以下为新消息」 line (newMsgDivider).' },
  newMsgPillBottom: { source: 'verified', note: 'On Android 8.0.79 a message arriving in the open chat shows 「N条新消息」 with a down chevron at the bottom right; on iOS 8.0.80 replies arriving in an open service chat showed no pill. iOS 8.0.80 (2026-12-02 02:11): when the chat is scrolled up away from the newest message, a reply arriving does show 「≫ 1条新消息」 at the right edge (white, above the input bar, also with the keyboard up); tapping it scrolls to the reply under a 「以下为新消息」 line. The earlier no-pill observation was with the chat at the bottom. The engine has no scroll state, so it still raises the pill on Android only.' },
  newMsgDivider: { source: { ios: 'verified', android: 'verified' }, note: 'Tapping the 「N条新消息」 pill scrolls to the first unread message under a 「以下为新消息」 line: #a5a5a5 text between two #d5d5d5 hairlines (iOS 8.0.80 service chat, Android 8.0.79 group, 2026-12-02). Drawn as message type divider; the engine does not insert it.' },
  desktopBar: { source: { ios: 'verified', android: 'verified' }, note: 'While the account is logged in on a computer, the chat list carries a 48pt strip 「已登录Mac，手机通知已关闭」 with a monitor glyph above the rows (below the search strip on iOS, under the nav on Android); 2026-12-02 on both test accounts. Scene field desktopBar; the engine does not model desktop logins.' },
  mpSettings: { source: { ios: 'verified', android: 'assumed' }, note: 'Capsule ··· › 设置 opens the mini program\'s own 设置: a grey header 「允许"<小程序>"使用」 over 订阅消息, then 个人信息与权限使用记录. 订阅消息 opens 「通知管理」: 接收通知 (switch) and, under 「允许"<小程序>"发送以下通知」, one row per subscribe-message template with its state (接收 / 拒收). iOS 8.0.80, 活页 LivePage, 2026-12-02: one template, 日报提醒 = 接收, the one the test account had answered with 总是保持以上选择 ticked; no other template shows, so the list is the templates with a kept choice (inferred). Android: drawn like iOS, not seen.' },
  mpNotifyManage: { source: 'assumed', note: 'In 通知管理, turning 接收通知 off hides the template list and stops the mini program\'s subscribe messages; a template row opens a 接收 / 拒收 choice. Neither was tried on a device (iOS 8.0.80, 2026-12-02: the page was only viewed).' },
  recentDrawerHold: { source: { ios: 'verified', android: 'assumed' }, note: 'Long-pressing a mini program in 「最近」 lifts it: the icon grows to ~71pt at about half opacity and loses its name, and the peeking chat list gives way to two drop zones while the finger stays down — 「拖动到此处添加为我的小程序」 (dark grey, left) and 「拖动到此处删除小程序」 (red, right). Letting go elsewhere puts it back. iOS 8.0.80, 2026-12-02 (活页); seen only while held, no drop was made.' },
  mpAddMine: { source: 'assumed', note: 'Capsule ··· › 添加到我的小程序 puts the mini program into 我的小程序, which the 「最近」 drawer shows as 「常用的小程序」 (iOS 8.0.80 shows 活页 there after an earlier add; the add itself was not watched).' },
  recentDrawerDelete: { source: { ios: 'verified', android: 'assumed' }, note: 'Dropping a held mini program on 「拖动到此处删除小程序」 removes it from 「最近使用的小程序」 at once (no confirmation) and the others close up; its 「常用的小程序」 entry stays. The mini program then starts as on a first visit and its privacy consent is gone (the first clipboard use asks again), but a kept subscribe choice survives (通知管理 still lists it, the subscribe button still shows no sheet). iOS 8.0.80, 2026-12-02 (活页, XCUITest press-then-drag).' },
  recentDrawerAddMine: { source: 'assumed', note: 'Dropping a held mini program on 「拖动到此处添加为我的小程序」 adds it to 我的小程序 (「常用的小程序」). Not done on a device.' },
  mpCapsuleMenu: { source: 'verified', note: 'The capsule ··· opens a sheet: mini program name and company, 转发给朋友 / 分享到朋友圈 / 星标 / 收藏 / 添加到我的小程序 / 添加到桌面 / 浮窗 / 设置 / 反馈与投诉 / 重新进入小程序 / 复制链接 / 翻译, 取消. iOS 8.0.80; Android has its own menu (mpMenuRecentsAndroid).' },
  welcomeKf: { source: { ios: 'verified', android: 'assumed' }, note: 'After following, the account greets through a customer-service message (agent name + avatar above the bubble). Seen on iOS 8.0.80 (2026-12-01, 二四 活页). Android not captured: the Android test account followed on 2026-10-24, before 二四 活页 sent as 小叶同学 (2026-10-31), and its welcome there is the account\'s own text with no name, so it does not tell. Not reachable through a subscription account: 36氪\'s Android welcome (2026-12-02) is a 私信 (oaWelcomeDm), not a kf message.' },
  scanOpensChat: { source: { ios: 'verified', android: 'verified' }, note: 'Scanning an account parameter QR (e.g. a subscribe code) as a follower opens that account chat; replies arrive there. Seen on iOS 8.0.80 (2026-12-01). Android 8.0.79 (2026-12-02), from a picture in a chat: long-press shows the action sheet with the recognised code as a row at the bottom (account avatar, name, 「公众号二维码」, >) instead of a 识别图中二维码 item; tapping it dims the picture under a 「已扫描，正在处理...」 then 「正在加载」 toast and opens the chat (back badge = the other unread chats). An already-used subscribe code got one text from the account itself. The pinned account row then previews that text; 「服务号」 does not move. Unpinned, the same (2026-12-01 22:52–22:54 PST, Android): the scan opens the chat directly, the reply lands there, and 「服务号」 keeps its old time, preview and no dot; nothing is added to its 「通知」 list (serviceOpenChatQuiet).' },
  menuBar: { source: 'verified', note: 'A service account with a custom menu shows a keyboard toggle and 1–3 menu items instead of the input bar (iOS 8.0.80, 腾讯客服). 二四 活页 has no menu on the device. Android 8.0.79 too (招商银行, 2026-12-01).' },
  menuTap: { source: 'doc', note: 'Menu item types: view opens a web page, miniprogram opens the mini program (linked mini programs only), click sends an event that opens a 1-minute, 3-message customer-service window. At most 3 top-level items × 5 sub-items.' },
  menuKeyboard: { source: 'verified', note: 'The keyboard toggle swaps the menu for the input bar, which then starts with a menu icon to switch back (iOS 8.0.80, 招商银行). Android 8.0.79 too (招商银行, 2026-12-01).' },
  menuSub: { source: 'verified', note: 'A top-level item with ≡ opens a sub-menu card above it (one row per item, each with a link / mini-program / chat mark); tapping outside closes it (iOS 8.0.80, 招商银行). Android 8.0.79 too (招商银行, 2026-12-01).' },
  pushCode: { source: { ios: 'verified', android: 'verified' }, note: 'Scanning a LivePage push code as a follower: the account sends only the page card, from the account itself (no agent name); the extra 「你在电脑上扫码的那一页…」 text in our code was not seen on the device (iOS 8.0.80, 2026-12-01; Android 8.0.79, 2026-12-02, nothing else arrived within 10 s). With the account unpinned the card goes only to the opened chat; 「服务号」 does not move (Android, 2026-12-01 22:52 PST).' },
  keywordReplies: { source: 'verified', note: 'Keyword replies arrive in the account chat: link cards and texts from the agent, mini-program cards, image messages, texts with blue links. Reply kinds seen on iOS 8.0.80 (2026-12-01, 二四 活页); on Android 8.0.79 a reply to 「1」 arrived in the chat (2026-12-02).' },
  typingTitle: { source: { ios: 'verified', android: 'verified' }, note: 'iOS 8.0.80 (2026-12-01): while the account prepares a reply the chat title reads 「对方正在输入...」. Android 8.0.79 does not show it: two AI replies from 二四 活页 took about 8 s and 13 s, our server sends the Typing command for them (core/space/src/agent/kf.ts), and screenshots every 0.4 s showed the title unchanged throughout (2026-12-01 22:15–22:16). The simulator keeps the plain title on Android.' },
  aiLabel: { source: { ios: 'verified', android: 'verified' }, note: 'AI-written customer-service replies (aimsgcontext.is_ai_msg=1) carry a grey line under the bubble. iOS 8.0.80 (2026-12-01) reads 「内容由第三方 AI 生成」; Android 8.0.79 reads 「内容由第三方AI生成」 with no spaces, #a5a5a5, about 12sp, left-aligned with the bubble (2026-12-01, 二四 活页 小叶同学 replies).' },
  noticesRow: { source: 'verified', note: 'Once its notices are read, 「服务号」 shows a compact 「通知」 row; it opens the 「服务号通知」 list. iOS 8.0.80; Android 8.0.79 also opens 「服务号」 on a 「通知」 row (2026-12-02).' },
  detailOpensWeb: { source: 'verified', note: '查看详情 on a template notice opens the linked page in the WeChat browser (× close, title over domain, ···) (iOS 8.0.80). Android 8.0.79 (2026-12-01): the same for a 服务通知 card (企业微信 → exmail.qq.com) and a 二四 活页 notice in 「通知」; tapping anywhere on a 服务通知 card does the same as 查看详情; while loading the title is the bare domain with a 3dp green line under the nav.' },
  mpSubscribeAuth: { source: 'verified', note: 'wx.requestSubscribeMessage shows 「<小程序> 申请 · 发送一次以下消息」 with one switch per template; 允许 stays grey until a switch is on; 总是保持以上选择 is pre-ticked. iOS 8.0.80 and Android 8.0.79 (2026-12-01).' },
  mpSubscribeAllowReturns: { source: { ios: 'verified', android: 'assumed' }, note: 'After 允许, the subscribe page closes and the reader is back on the page body. Seen on iOS 8.0.80; on Android only 拒绝 was captured.' },
  privacyBeforeClipboard: { source: 'verified', note: 'The first clipboard call shows 「用户隐私保护提示」 (拒绝 / 同意); after 同意 the copy goes through and the mini program shows its toast. The prompt seen on iOS 8.0.80 and Android 8.0.79; the copy and toast after 同意 only on iOS.' },
  sharePicker: { source: 'verified', note: '发给朋友 opens 「选择聊天」 (最近聊天, 创建聊天, 转到其他应用); picking a chat opens the 「发送给」 sheet with the card, a message field and 取消 / 发送. iOS 8.0.80; Android 8.0.79 too, with the rows in pickerRecentsAndroid.' },
  shareSend: { source: 'assumed', note: '发送 puts the card into the chosen chat and returns to the mini program (not sent on the test device).' },
  shareImage: { source: 'verified', note: 'wx.showShareImageMenu: dark overlay with the image and 发送给朋友 / 分享到朋友圈 / 收藏 / 保存图片 / 转发为贴图, × to close. iOS 8.0.80 and Android 8.0.79 (2026-12-01).' },
  oaFollowNoSheet: { source: { ios: 'verified', android: 'verified' }, note: 'Following a subscription account (profile button 「关注公众号」, then grey 「已关注公众号」) shows no 「小红点提醒」 sheet, unlike a service account (iOS 8.0.80, 36氪, 2026-12-01). Android not captured (the Android test account follows no subscription account). Android 8.0.79 (2026-12-02, 36氪): no sheet either; the screen dims with a 「正在添加...」 spinner toast (~1 s), then a HyperOS 「已关注」 toast with the WeChat icon at the bottom, and the button turns grey 「已关注公众号」.' },
  oaWelcomeDm: { source: { ios: 'verified', android: 'verified' }, note: 'A subscription account\'s welcome after following is a 私信, not an article: the 「公众号」 entry takes its time and moves up with its preview unchanged; inside 「公众号」 a grey 「N条新通知 >」 pill with the account\'s round avatar sits above the article card; it opens the reader\'s 留言 / 赞 / 私信 page on 私信 (red 「+N」), and the pill is gone afterwards (iOS 8.0.80, 36氪, 2026-12-01). Whether the entry shows a red dot for it was not seen. Android 8.0.79 (2026-12-02, 36氪) differs on the list: the 「公众号」 row gets a red dot and 「[1条通知] 36氪:<welcome first line>」 (iOS keeps the article preview). Inside, the same grey 「1条新通知 >」 pill with the round logo, above 「暂无消息」 (moved 64dp down) when no article exists. It opens 留言 / 赞 / 私信 on 私信 (red 「+1」, ··· on the right, the message with 「刚刚」; Android sets the text 15dp on 21dp lines with brackets and punctuation at full width). Afterwards the pill is gone and the row keeps its time with no preview and no dot.' },
  oaMessagesTabs: { source: { ios: 'verified', android: 'verified' }, note: '「公众号」 › person icon › 通知 opens the 留言 / 赞 / 私信 page on 留言 (both platforms, 2026-12-02); the 「N条新通知」 pill opens it on 私信. An empty tab shows only the 「— · —」 end mark under the nav. 赞 lists likes on your own comments (Android: account avatar, name + verified mark, date, the comment, the article thumbnail on the right; not built, the simulator keeps 留言 and 赞 empty).' },
  oaMoreEmpty: { source: { ios: 'verified', android: 'assumed' }, note: '「更多消息」 inside 「公众号」 stayed empty right after following an account whose welcome had arrived: the welcome 私信 does not show there (iOS 8.0.80, 2026-12-01). What fills it: iOS 2026-12-02 (03:05), a day after following 36氪, the folder\'s top card was a WeChat 「快讯」 (not 36氪) and 「更多消息」 held 36氪\'s push as one card: account header, the lead article\'s cover with its headline, the next article as a row, 「余下3篇 ⌄」 unfolding the other three in place (screen oa-more `groups`; the engine does not open 更多消息). Android not captured; drawn with the iOS layout there. Android 2026-12-02: right after following 36氪 the folder has no 「更多消息」 entry at all (暂无消息 only); 36氪 had not pushed an article to that account yet.' },
  plusMenu: { source: { ios: 'verified', android: 'assumed' }, note: 'The + on the chat list opens a dark #4c4c4c menu under it with an arrow to the +: 发起群聊 / 添加朋友 / 扫一扫 / 收付款, list not dimmed (iOS 8.0.80; Android 8.0.79 2026-12-02: same items, wider 150dp panel, radius 5, closed by back; goldens chatlist-plus-menu). What each item opens is not modelled; tapping elsewhere closes it (assumed).' },
  momentsFeed: { source: { ios: 'assumed', android: 'verified' }, note: '发现 › 朋友圈 (or 我 › 朋友圈) opens the feed: the cover with the user\'s name and avatar, then posts — avatar, blue name, text, one picture (150×200 / 200×150) or a 3-column grid, or a link / music card, then the time (+ blue location) beside the ·· button, and a grey box with ♡ likes and comments. Scrolled, a grey nav 「朋友圈」 with ‹ and the camera covers the top. Android 8.0.79, 2026-12-02, scrolled only (nothing liked, commented or opened); iOS: the test account has 朋友圈 hidden from 发现, so the Android layout is used. Posts come from the world\'s `moments` list; taps inside the feed only log.' },
  articlePage: { source: { ios: 'verified', android: 'verified' }, note: 'A 公众号 article opens in its own page: only ‹ and ··· on a white nav, the article, and a bottom bar under a hairline — round logo, account name and verified mark (iOS 「+关注」 when not followed), then 赞 / 分享 / 推荐 / 留言 with counts (iOS 8.0.80 / Android 8.0.79, 2026-12-02, read only). iOS showed a one-time tip 「长按 👍 可切换互动身份」. The ··· sheet was seen (article-menu goldens) but is not built; nothing in the bar was tapped.' },
  searchPage: { source: { ios: 'verified', android: 'verified' }, note: 'The chat list\'s search (iOS strip, Android nav icon) opens 搜索 with the keyboard up: 「最近在搜」 (recent queries, two columns) and WeChat\'s AI pill; typing lists local hits by kind (群聊 / 联系人 …, the matched part green), then 「搜索网络结果」 and 搜一搜 suggestions (iOS 8.0.80 + Android 8.0.79, 2026-12-02, typed 测试班). What a web suggestion opens is not modelled; tapping a local hit opens that chat (assumed).' },
  chatInfo: { source: { ios: 'verified', android: 'verified' }, note: 'A one-to-one chat\'s ··· opens its details: the member tile, 查找聊天内容 / 置顶聊天 / 设置当前聊天背景 / 清空聊天记录. iOS titles it 聊天详情 (white members block); Android 8.0.79 (文件传输助手, 2026-12-02, looked at only) titles it 聊天信息, grey nav with a line, 56dp tile, 「查找聊天记录」 and a chevron on 清空聊天记录. The 置顶聊天 switch was only tried on iOS (rule rowPin).' },
  inAppBanner: { source: { ios: 'verified', android: 'assumed' }, note: 'A message arriving while you are elsewhere in WeChat (not on the chat list, not in that chat) drops a banner from the top: a rounded light-grey card with the chat\'s avatar, its name and a one-line preview, over whatever is open, for about 4–6 s, then it goes by itself. Seen twice on iOS 8.0.80: 2026-12-01 a keyword reply from the pinned, unmuted 二四 活页 while its link page was open in the browser; 2026-12-02 the same, timed with frames 0.27 s apart: link card tapped 0.5 s after the send, page loading (domain title, green line), banner in 2.8 s after the send, up for ~6.2 s over the nav of a passcode-gate page, gone without a tap; closing the page then showed the reply in the chat. Assumed: it does not show for muted chats or for accounts folded into 「服务号」/「公众号」, and tapping it opens the chat (the earlier half-screen chat over a webview may be what a tap gives; not caught — a third try on 2026-12-02 00:51 failed before the page opened: right after the send the 测试页 card had scrolled under the nav with the keyboard up, the script found no card and stopped, so the reply landed in the open chat and no banner came). Android not seen. Fourth try (2026-12-02 02:11) also failed: the 测试页 card was brought back by a slow drag after the send and tapped while the list was still gliding, which only stopped the scroll; the reply arrived in the open chat 4.3 s after the send. From 02:04 both test accounts showed 「已登录Mac，手机通知已关闭」 (desktopBar); whether that suppresses the banner is unknown.' },
  oaFollowing: { source: { ios: 'verified', android: 'verified' }, note: '「我关注的公众号」 (公众号 → person icon): pills 最近更新 / 最近关注, then the followed subscription accounts with their newest article and its relative time; service accounts are not listed. iOS 8.0.80: 36氪 only, though the reader follows three service accounts (2026-12-01). Android 8.0.79: 「暂无关注的公众号」 for a reader who follows two service accounts and no subscription account (2026-12-02). 最近关注 (order by follow time) was not opened.' },
  oaFolder: { source: { ios: 'verified', android: 'verified' }, note: 'Inside: the newest article as a card (source, headline, thumbnail, 查看余下N条), then 更多消息 and 看一看. Subscription-account content lives in the 「公众号」 entry, red [N条通知] prefix and dot, no count. Seen on iOS 8.0.80 (2026-12-01). On Android only the empty state was seen (oaFolderEmpty); the card, 更多消息 and 看一看 are drawn with the iOS layout there. Android 2026-12-02: following 36氪 brought only its welcome 私信, so the folder showed the pill and 「暂无消息」 — no card, 更多消息 or 看一看; Android 2026-12-02 12:57 (36氪\'s push): the folder lists each account\'s push as a card — logo, name, 「8 小时前」, cover with the headline, article rows with thumbnails, 「余下N篇 ⌄」 — the 更多消息 layout of iOS, with the end mark under it; no 更多消息 / 看一看 entries.' },
  oaSubProfile: { source: { ios: 'verified', android: 'verified' }, note: 'A subscription account\'s profile (iOS 8.0.80, 2026-12-01, the same account followed and not): nav title 公众号; under the description a link-blue 「视频号: <name>」 line, 「N篇原创内容」 and 「共获得 👍N ♡N」; 关注公众号 (green) or 已关注公众号 next to 私信 in both states; a 小店 row 「<shop> … 进店 >」; tabs 全部 / 贴图 / 文章 / 音频 / 视频号 / 服务 ≡; the feed opens with 「置顶」, collapsed to a 「N条内容 ⌄」 row once followed and the pinned article as a card before. What the shop row, 视频号 line and 置顶 row open is not modelled. Android 8.0.79 (2026-12-02, 36氪): the same blocks, with a 14dp description on ~20dp lines, the green button reading just 「关注」 (a little wider than 私信), and the pinned article staying an open card after following (iOS folds it).' },
  serviceProfileTabs: { source: { ios: 'verified', android: 'assumed' }, note: 'A service account that posts 贴图 / 视频号 (iOS 8.0.80, 2026-12-02, not followed): 「视频号: <name>」 under the description, one full-width green 关注服务号 (no 私信 before following), tabs 贴图 / 视频号 / 服务 ≡, and the 贴图 tab starts straight with a 2-column tile grid (photo, two-line title, date, 👍 count) without the 「贴图 / 全部」 header. Android not captured.' },
  webMenu: { source: { ios: 'verified', android: 'assumed' }, note: 'The ··· at the top right of WeChat\'s browser opens a sheet like the capsule menu without the app header: 「此网页由 <domain> 提供」, tiles 星标 / 搜一搜 / 用其他应用打开, then 浮窗 (NEW) / 保存为图片 / 投诉 / 刷新 / 全文翻译 / 查找页面内容, 取消 (iOS 8.0.80, a WeCom group-QR page). What each tile opens is not modelled. Android\'s browser menu not captured: the simulator does not open one there.' },
  webQrSheet: { source: { ios: 'verified', android: 'assumed' }, note: 'Long-pressing a picture with an account QR code in WeChat\'s browser opens an action sheet 转发给朋友 / 收藏 / 保存图片 / 搜一搜, then a 「前往图中包含的公众号」 block with the account\'s logo and name, then 取消 (iOS 8.0.80, two captures). Tapping the block opened that account\'s chat over the picture page, and the code\'s reply arrived there (iOS, loop 8); whether that chat was full-screen or the half-screen sheet was not recorded, so the simulator opens it full-screen. Android picture codes: see imageQrSheet.' },
  halfScreenChat: { source: { ios: 'verified', android: 'assumed' }, note: 'An account chat can sit over a web page as a half-screen sheet: page dimmed, sheet from y 224 with rounded top corners, header × / account name / two buttons (minimise to a floating window, 全屏), the chat with its input bar below (iOS 8.0.80, seen once, already open). How it was reached was not seen: the simulator opens it from a tap on the in-app banner while a web page is open (halfScreenChatEntry, assumed). Android not captured.' },
  halfScreenChatEntry: { source: 'assumed', note: 'Tapping the in-app message banner while a web page is open docks that chat over the page as a half-screen sheet instead of opening it full-screen. Three attempts to catch the tap on a device failed (iOS, loops 10–12); the half-screen look itself is verified (halfScreenChat). × closes the sheet back to the page; 全屏 opens the full chat (assumed). Loop 15 (2026-12-02) failed again (see inAppBanner).' },
  mpNotifyTemplate: { source: { ios: 'verified', android: 'assumed' }, note: 'In a mini program\'s 通知管理, a template row opens its own page titled with the template: 接收 / 接收并提醒 (note 「设置后，将通过消息横幅提醒你」) / 不接收, a green tick on the kept choice, then 「查看消息示例」 in link blue (iOS 8.0.80, 2026-12-02, viewed only). What changing the choice does is assumed (mpNotifyManage). Android not captured.' },
  imageQrSheet: { source: { ios: 'assumed', android: 'verified' }, note: 'Android 8.0.79 (2026-12-02): tapping a picture in a chat opens the black image viewer; long-pressing it opens a grey sheet — 转发给 with recent chats and a dashed more tile, tiles 发送给朋友 / 收藏 / 搜一搜 / 更多 and 保存图片 / 编辑 / 定位到聊天位置 / 图片、视频和文件 / 翻译 / 查看包含该图片的聊天, then a row with the account\'s logo, name and 「公众号二维码 >」 (no 「识别图中二维码」 item), 取消. The code row shows a spinner toast 「已扫描，正在处理...」, then 「正在加载」, then the account chat (pushCode / scanOpensChat). iOS chat pictures not captured.' },
  broadcastCard: { source: { ios: 'assumed', android: 'verified' }, note: 'A subscription-style 群发 text from a service account shows in its chat as a full-width white card with no avatar or tail, text inset ~32dp (Android 8.0.79, an older welcome in the chat history). iOS not captured.' },
  serviceFolderLocation: { source: { ios: 'assumed', android: 'verified' }, note: 'Android 8.0.79 showed a location-permission sheet over 「服务号」: white panel without a dim, ×, a pin glyph, a title and note asking to use the location, 拒绝 / 允许, 「如何管理权限」. What raised it was not recorded, so the simulator never raises it on its own; a scene can draw it (sheet kind `location`).' },
  // Loop 18 (2026-12-02, an internal test group 小叶同学 · 测试班; Ron on iOS 8.0.80, LLLL on Android 8.0.79)
  myBubble: { source: { ios: 'verified', android: 'verified' }, note: 'My own messages are green bubbles on the right with my avatar, no name over them in a group. iOS: two of mine in a row sit 17pt apart (18 for theirs). Calibrated on iOS (Ron, 测试 1–12) and Android (LLLL\'s 「欧克」).' },
  voiceMessage: { source: { ios: 'verified', android: 'verified' }, note: 'A voice message is a bubble with the seconds and a three-arc glyph (mirrored on my side), wider with length: iOS 92.5pt at 3" and 155.5pt at 10", Android 83.7dp at 3" and 146.7dp at 10" — 9 per second on both (2026-12-02). Beyond 10 s the growth is assumed. Their unplayed voice has a red dot beside it; Android also offered a 「转文字」 pill on a 3" voice but not on a 10" one. On the receiver\'s Android list an unplayed voice previews 「sender: [语音] 10"」 with 「[语音]」 red.' },
  voiceHold: { source: { ios: 'verified', android: 'verified' }, note: 'The voice icon left of the field switches the input to a white 「按住 说话」 pill and itself becomes a keyboard icon. Holding it shows the recording overlay (rule voiceRecording); releasing on the pill sends the voice (iOS, a 10" voice, 2026-12-02).' },
  voicePlay: { source: 'assumed', note: 'Tapping their voice message plays it and the red dot goes away; not tapped on a device.' },
  quoteReply: { source: { ios: 'verified', android: 'verified' }, note: '引用 in the long-press menu puts a grey box 「名字：原文」 under the input field (iOS, with an ⓧ to drop it; the bar grows 31pt). The sent message is a normal bubble with a grey quote box (#e1e1e1) under it, outside the bubble. Android draws the same box under their bubble.' },
  recallOwn: { source: { ios: 'verified', android: 'verified' }, note: 'Within 2 minutes the long-press menu on my own message has 撤回 where 删除 would be (删除 after that). iOS asks first in a sheet 「撤回该条消息?」 / 撤回 (red) / 取消; Android recalls at once. The message becomes a grey centred notice 「你撤回了一条消息 重新编辑」 (重新编辑 in link blue puts the text back into the field); the chat row reads 「你撤回了一条消息」.' },
  recallOther: { source: { ios: 'verified', android: 'verified' }, note: 'When someone else recalls, the notice is 「"名字" 撤回了一条消息」 with no link, and the chat row previews the same text (iOS 「"LLLL" 撤回了一条消息」); the recalled message no longer counts as unread (Android: Ron sent 5, one recalled, badge 4).' },
  reedit: { source: 'assumed', note: '重新编辑 puts the recalled text back into the input field; seen on the notice, not tapped.' },
  stickerMessage: { source: { ios: 'verified', android: 'verified' }, note: 'A sticker (here the 骰子 from 收藏) is sent as a bare picture with no bubble: iOS 50pt, Android 65dp; the dice lands on a random face.' },
  mentionRow: { source: { ios: 'verified', android: 'verified' }, note: 'A group message that @s me makes the chat row start with a red 「[有人@我]」 until the chat is opened, even when a later message (a recall) is the preview (Android 8.0.79); iOS 8.0.80 (2026-12-02): 「[有人@我] LLLL: @小叶同学群发助手2 测试」 with a count of 1. In the message the @name is plain text. Opened with the @ message already on screen, no 「有人@我」 jump pill appears (a pill for an @ above the screen was not seen).' },
  emojiPanel: { source: { ios: 'verified', android: 'verified' }, note: 'The smiley icon opens the 表情 panel under the bar and itself becomes a keyboard icon (the field keeps its mic). Tabs: search, 表情 (所有表情 grid), 收藏 (heart: 骰子, 石头剪刀布 and the stickers I saved), 拍摄表情 (a dashed camera tile, iOS 「拍摄表情」 / Android 「拍自己的表情」 and 「表情将会上传保存，在其他设备也可查看」). The panel reopens on the tab used last (iOS, 2026-12-02). iOS has 删除 / 发送 keys in the grid; Android only the delete key. Tapping the keyboard icon closes it.' },
  plusPanel: { source: { ios: 'verified', android: 'verified' }, note: 'The + icon opens a two-page tile panel (group chat). iOS: 照片 拍摄 语音通话 位置 / 红包 礼物 转账 收藏, page 2 群工具 接龙 直播 个人名片 / 文件 音乐. Android: 相册 拍摄 语音通话 位置 / 红包 转账 收藏 群工具, page 2 接龙 直播 个人名片 文件 / 音乐. The simulator never opens 红包 / 礼物 / 转账; the other tiles open pages that are not modelled.' },
  // Loop 19 (2026-12-02, same group and phones; looked at only, nothing toggled or sent)
  groupInfo: { source: { ios: 'verified', android: 'verified' }, note: 'The ··· at the top right of a group chat opens 「聊天信息(N)」: the members 5 a row with names (cut with …), a dashed + tile (the owner also gets −, assumed), then 群聊名称 › (the name) / 群二维码 / 群公告 (iOS 「未设置」) / 备注 · 查找聊天内容 (Android 查找聊天记录) · 消息免打扰 / 置顶聊天 / 保存到通讯录 switches · 我在本群的昵称 (Android 我在群里的昵称) / 显示群成员昵称 · 设置当前聊天背景 · 清空聊天记录 · 投诉 · 退出群聊 in red. iOS 8.0.80 and Android 8.0.79, 2026-12-02; nothing on it was tapped, so what each row opens is not modelled and the simulator never clears or leaves a group.' },
  groupInfoToggles: { source: { ios: 'verified', android: 'verified' }, note: '消息免打扰 / 置顶聊天 on 聊天信息 act on the chat row as elsewhere: muted → the row shows the bell and a dot instead of a count and drops out of the title count (mutedDot); pinned → top of the pinned block (rowPin). Muting a group (2026-12-02, 小叶同学 · 测试班 and 模拟器测试群, both platforms) adds two indented rows under the switch: 「折叠该聊天」 (switch, off) and 「以下消息仍通知」 › 「@我、@所有人和群公告」; Android also puts a bell after the 聊天信息(N) title. Pinning a group from 聊天信息 (模拟器测试群, both, loop 25): no toast, the row goes to the top of the pinned block; unpinned, Android puts it back by time and iOS at the top of the unpinned rows (as rowPin).' },
  chatFold: { source: { ios: 'verified', android: 'assumed' }, note: '折叠该聊天 (only offered while 消息免打扰 is on): the chat leaves the list and a 「折叠的聊天」 row (orange bubble with a minus) appears at the very bottom, below older rows, with no time, previewing 「<chat>: <last message>」; the switch row 「以下消息仍通知」 becomes 「关注的群成员 >」. The entry opens 「折叠的聊天」, a plain list of the folded chats (time, bell); once nothing is folded it reads 「暂无聊天」. Switching folding off puts the chat back in the list (iOS 8.0.80, 模拟器测试群, loop 25). Assumed: a dot on the entry when a folded chat has unread, and that turning 免打扰 off also unfolds. Android not switched on.' },
  f2fGroup: { source: { ios: 'verified', android: 'verified' }, note: '+ › 发起群聊 opens the picker (取消 · 发起群聊 · grey 完成; 选择一个已有的群, 创建新群聊: 面对面建群 / 选择群聊中的朋友 (Android + 选择WeCom联系人), then contacts with rings). 面对面建群: a dark page with a four-digit keypad; with the same four digits entered nearby the page shows the code in green, 「这些朋友也将进入群聊」, the members and 「进入该群」. The new group opens titled 「群聊(N)」 with the notices 「你发起了聊天，身边朋友可通过数字XXXX加入」 and 「"X"加入了群聊」 (the joiner sees 「你加入了群聊，群聊参与人还有：…」) (both, code 8264, loop 24). Assumed: how an entered digit is drawn, and that a lone person waits on the keypad page.' },
  groupNoticeEdit: { source: { ios: 'verified', android: 'assumed' }, note: 'The owner\'s 群公告 editor: 取消, undo / redo, 完成 (grey until there is text); a formatting bar over the keyboard. 完成 asks 「发布该公告会通知全部群成员」 取消 | 发布 (iOS 8.0.80, loop 24). Assumed: after 发布 the editor closes back to 聊天信息, and an existing notice opens straight in the editor (WeChat shows it first with 编辑).' },
  channelsFeed: { source: { ios: 'verified', android: 'verified' }, note: '发现 › 视频号 opens a full-screen video feed: transparent top bar (‹, float, tabs iOS 关注 / 朋友♡ / 推荐, Android 关注 / 朋友♡, search (iOS), person), caption over the video foot, a progress line, and a black bar with the author and 赞 / 转发 / 喜欢 / 评论 counts (look only, loop 24; nothing tapped).' },
  draftRow: { source: { ios: 'verified', android: 'verified' }, note: 'Text left in the field when you go back stays as a draft: the chat row previews it as a red 「[草稿]」 plus the text, and the chat opens with it in the field (iOS with the keyboard up). iOS 8.0.80: the row\'s time becomes the draft time and it sorts by it (moved above an 11:13 row at 11:47); after deleting the text the preview goes back to the last message but the time stays the draft time. Android 8.0.79: the time stays the last message\'s (11:12) and the row does not move; clearing brings the old preview back unchanged (2026-12-02, 小叶同学 · 测试班; drafts cleared afterwards).' },
  voiceRecording: { source: { ios: 'verified', android: 'verified' }, note: 'While 按住 说话 is held the whole screen dims (iOS 70%, Android 75% black), a green bubble with a waveform floats in the middle over 「松手 发语音」, and the bottom shows two curved buttons 取消 (left) and 「滑到这里 转文字」 (right) above a light arc. Release sends the voice. Sliding onto 取消 (Android 8.0.79, 2026-12-02) turns the bubble into a smaller red one over 取消, 「松手 取消」, 取消 white; releasing there sends nothing. Onto 转文字 turns it into text (not modelled). iOS cancel not done (assumed the same).' },
  groupNoticeAlert: { source: { ios: 'verified', android: 'verified' }, note: 'On 聊天信息, tapping 群公告 when the group has none and you are not the owner shows an alert instead of a page: iOS 「只有群主 <owner> 或群管理员才能修改群公告。」 / 我知道了, Android 「只有群主及管理员可以编辑群公告」 / 知道了 (2026-12-02, 小叶同学 · 测试班). With a notice set, or as the owner, the 群公告 page opens (not seen, not modelled).' },
  patNotice: { source: { ios: 'verified', android: 'verified' }, note: '拍一拍 (double-tap a member\'s avatar in a group): a centred #6b6b6b line under a time label, iOS semibold 「"LLLL" 拍了拍 "小叶同学群发助手2"」 (the patted member sees their own group nickname, not 我), Android 「我拍了拍"X"」 on the patter\'s phone. The chat row previews the same text with the pat time; no unread count, 微信 (N) unchanged (Ron\'s phone, 2026-12-02 12:51). Android shows a one-time sheet 「撤回拍一拍消息 / 2 分钟内长按拍一拍消息可以撤回」 the first time.' },
  tabSwitch: { source: { ios: 'verified', android: 'verified' }, note: 'The tab bar switches between 微信 / 通讯录 / 发现 / 我; the badges stay on the bar (2026-12-02). The entries on 发现 and 我 differ per account and setting (Ron: no 朋友圈 in 发现, 直播 / 听一听 / 看一看 / 游戏; LLLL: 朋友圈, WeChat Out).' },
  multiSelect: { source: { ios: 'verified', android: 'verified' }, note: 'Message menu 多选: the held message is ticked, every message row gets a round checkbox, nav = 取消 + 「已选择 N 条消息」, the input bar becomes 转发 / 复制 / 收藏 / 删除 / ··· (Android 邮件), and a 「↑ 选择到这里」 pill; 取消 returns to the chat (2026-12-02, both). What the bar buttons do was not tried.' },
  // Loop 22 (2026-12-02 14:01-14:11; each phone sent to its own 文件传输助手 only)
  fileMessage: { source: { ios: 'assumed', android: 'verified' }, note: 'A 文件 message is a white card (250dp): file name (two lines max) over its size in grey, the file-type tile on the right, 「微信电脑版」-free. Android 8.0.79: a 0.6 KB PDF sent to 文件传输助手; tapping it opens the file preview. iOS not captured (Ron had no file to pick): drawn the same.' },
  locationMessage: { source: { ios: 'verified', android: 'verified' }, note: 'A 位置 message is a white card: place name (one line), address in grey, then a map strip with a green pin. Sent from + › 位置 › search (a public landmark; the current location was never sent). Tapping opens the map page with the place and 「距你…」 distance (looked at only).' },
  cardMessage: { source: { ios: 'verified', android: 'verified' }, note: 'A 公众号名片 message: logo, name (+ the blue verified tick), Android also the company line; under a hairline 「公众号名片」 (a person\'s card reads 「个人名片」, assumed). Tapping opens the account profile.' },
  videoMessage: { source: { ios: 'assumed', android: 'verified' }, note: 'A video message is its cover at the album aspect with a white play ring and the duration bottom-right (Android 8.0.79, a 10" clip). iOS not sent (album picker hang risk): drawn the same with iOS type. Tapping plays it full screen.' },
  channelsMessage: { source: { ios: 'verified', android: 'verified' }, note: 'A 视频号 share is a portrait cover card (Android 200×150dp area, iOS 207×155pt) with the 视频号 mark and the author name at the bottom; the chat row reads 「[视频号] <author>的视频」.' },
  recordMessage: { source: { ios: 'verified', android: 'verified' }, note: 'A 合并转发 聊天记录 card: title (Android 「<me>与<chat>的聊天记录」, iOS from 文件传输助手 「<me>的聊天记录」), up to three grey summary lines 「<sender>: [位置] X / [公众号名片] X / [文件] X」, a hairline and 「聊天记录」. The row previews 「[聊天记录]」 (both). Tapping opens the 「聊天记录」 page: the title, the date under it, each message with avatar (only when the sender changes), name + time (Android HH:MM:SS) and the card on a light grey panel.' },
  mergeForward: { source: { ios: 'verified', android: 'verified' }, note: '多选 › 转发 opens an action sheet 逐条转发 / 合并转发 / 取消. 合并转发 → 「选择聊天」 → 「发送给」 with a small 聊天记录 card → 发送 puts the record card in that chat and returns to the chat (out of 多选). 逐条转发 not tried.' },
  xcardPreviews: { source: { ios: 'assumed', android: 'assumed' }, note: 'Chat-row previews 「[文件] name」, 「[位置] title」, 「[公众号名片] name」 (「[个人名片]」 for a person), 「[视频]」: the same tags are verified inside 聊天记录 summary lines, the rows themselves were not captured (newer messages covered them).' },
  favToast: { source: { ios: 'verified', android: 'verified' }, note: '收藏 in a message\'s long-press menu shows WeChat\'s own dark bar above the input bar for ~2 s: 「✓ 已收藏」 left, grey 「添加标签 >」 right (2026-12-02 loop 23, 文件传输助手, a PDF on Android and a 聊天记录 card on iOS). On iOS the very first 收藏 of the account showed a centred alert 「如何查看收藏」 (收藏的内容将会上传保存，在其他设备上登录微信也可以查看。/ 在「我 > 收藏」中，你可以查看收藏的内容，该内容仅自己可见。, 确定) and no bar; the next 收藏 showed the bar. iOS 名片 messages have no 收藏 item. 添加标签 not tapped.' },
  deleteMessage: { source: { ios: 'verified', android: 'verified' }, note: '删除 in the long-press menu asks first — Android: a centred dialog 「确认删除？」 取消 | 删除 (red); iOS: a bottom sheet 「是否删除该条消息?」 确定 (red) / 取消 — then the message disappears from this phone only, with no toast; the list keeps its bottom edge (2026-12-02 loop 23, 文件传输助手: a video on Android, a 名片 on iOS). Assumed: the chat row falls back to the previous message when the last one is deleted.' },
  momentsMenu: { source: { ios: 'verified', android: 'verified' }, note: 'The ·· under a 朋友圈 post opens a small dark box to its left: ♡ 赞 | ▭ 评论; a tap anywhere else closes it (Android 8.0.79, 2026-12-02 loop 23; iOS 8.0.80 loop 24, a #4b5154 180×39 box 8pt left of the ··; nothing liked or commented). Assumed, never tapped: 赞 adds your name to the likes box (and the item then reads 取消); 评论 opens the keyboard with a comment field.' },
  netBanner: { source: { ios: 'verified', android: 'verified' }, note: 'With no network the chat list shows a pink strip 「当前无法连接网络，可检查网络设置是否正常。」 with a red round ! above the rows (above 已登录Mac); it came within 4 s of airplane mode + Wi-Fi off and went ~6 s after the network was back, the title unchanged (Android 8.0.79, 2026-12-02 loop 23; airplane mode alone left Wi-Fi on and showed nothing). iOS 8.0.80 (loop 24, airplane mode ~40 s): the title reads 「微信 (未连接)」 instead of the count and a 48pt pink strip 「当前网络不可用，请检查你的网络设置」 with a red ! and a chevron sits above 已登录Mac; both went when the network came back. Engine event {type: "network", online: false|true}.' },
  mpLocationAuth: { source: { ios: 'verified', android: 'verified' }, note: 'A mini program calling wx.getLocation the first time shows a white half sheet: logo, 「<小程序> 申请」, ⓘ, 「获取你的位置信息」, the purpose text the developer declared, 拒绝 (grey, green text) | 允许 (green), and an unticked 「已阅读并接受《…小程序隐私保护指引》」 (2026-12-02 loop 23, 小程序示例 › 接口 › 位置 › 获取位置 on both phones). 拒绝 closes it silently — no toast, the page still shows 未获取. Allow and asking again after a refusal are not tried (assumed: 允许 returns the location; after 拒绝 the call fails silently until changed in 设置).' },
  articleMenu: { source: { ios: 'verified', android: 'verified' }, note: 'The ··· on a 公众号 article opens a sheet: the account logo + name ›, (Android) a 「转发给」 row of recent chats, then two rows of tiles — iOS 转发给朋友 分享到朋友圈 收藏 搜一搜 用电脑打开 用默认浏览器打开 / 听全文 稍后听 不喜欢 投诉 复制链接 赞、收藏和最近阅读; Android … 在浏览器中打开 / 浮窗 听全文 保存为图片 不喜欢 投诉 复制链接 — and 取消. Only 分享到朋友圈 was tapped (compose page, cancelled; loop 20); the other tiles are not modelled.' },
  mpPhoneAuth: { source: { ios: 'verified', android: 'verified' }, note: 'A mini-program button with open-type getPhoneNumber raises WeChat\'s half-screen (iOS 8.0.80 / Android 8.0.79, 接龙管家 个人信息 › 获取手机号, 2026-12-02): app icon + name and ⓘ, bold 「申请获取并验证你的手机号」, the developer\'s reason in grey, a white card with the masked WeChat-bound number over 「微信绑定号码」, a white 「不允许」 card and a 「使用其它号码」 link; the page behind dims 30%. 不允许 closes it with nothing else on screen (both). Tapping the number (allow) was not done: assumed to close and hand the number to the mini program. No 用户隐私保护提示 came first there (the mini program had not asked for one).' },
  mpNicknameStrip: { source: { ios: 'verified', android: 'verified' }, note: 'Focusing a nickname input (type="nickname") puts a 「用微信昵称」 card with the account\'s WeChat nickname on a grey band above the keyboard (iOS 8.0.80 / Android 8.0.79, 2026-12-02, 接龙管家 › 个人信息). Tapping it (fills the field with the nickname) was not tried: assumed.' },
  mpChooseAvatar: { source: { ios: 'verified', android: 'verified' }, note: 'An avatar button (open-type chooseAvatar) opens an action sheet: 「用微信头像」 with the current WeChat avatar as a 20pt thumbnail under it, 从相册选择, 拍照, then 取消 (iOS 8.0.80 / Android 8.0.79, 2026-12-02, 接龙管家). 取消 closes it. Choosing an item was not done (assumed: the picture goes to the mini program).' },
  mpNickname: { source: { ios: 'verified', android: 'verified' }, note: 'A nickname field (input type nickname) shows a grey strip 「用微信昵称」 over the WeChat nickname above the keyboard (2026-12-02, 接龙管家). Not tapped; dismissing the keyboard left the value unchanged (the mini program still toasted its own 「修改成功」 on iOS). The strip is not drawn by the simulator.' },
  atPicker: { source: { ios: 'verified', android: 'verified' }, note: 'Typing @ in a group slides up a sheet 「选择提醒的人」 (⌄ close, 多选 at the right, 搜索, members under index headers, an index on the right edge; yourself not listed). Android 8.0.79 (2026-12-02): pinyin initials (V / X / #), search left-aligned, no 所有人 for a non-owner. Picking a member puts 「@名字 」 into the field; the sent bubble shows it as plain text and the other side gets 「[有人@我]」 (mentionRow).' },
  plusPanelSingle: { source: { ios: 'verified', android: 'verified' }, note: 'In a one-to-one chat (文件传输助手) the + panel has one page and no dots: 照片 (Android 相册) 拍摄 位置 收藏 / 个人名片 文件 音乐 — no 语音通话, 红包, 转账 or 群工具 there (iOS 8.0.80 and Android 8.0.79, 2026-12-02). A chat with a friend adds call and payment tiles (not captured).' },
  sendButton: { source: { ios: 'verified', android: 'verified' }, note: 'Android: once the field has text, + turns into a green 「发送」 button and the field and smiley move left. iOS keeps + and sends with the keyboard\'s send key.' },
};

const H = 3600e3;

export function createWorld(seed = {}) {
  const now = Date.parse(seed.now || '2026-12-01T09:41:00+08:00');
  return {
    version: seed.version || 'ios-8.0.80',
    device: seed.device || 'iphone11',
    now,
    tzMinutes: seed.tzMinutes ?? 480, // phone clock zone, default Beijing time
    me: seed.me || { name: '我' },
    phoneNumber: seed.phoneNumber, myAvatar: seed.myAvatar, // shown by the getPhoneNumber / chooseAvatar sheets (rules mpPhoneAuth, mpChooseAvatar)
    chats: (seed.chats || []).map((c, i) => ({
      id: c.id || `c${i}`,
      kind: c.kind || 'person', // person | group | file-helper | service | subscription
      name: c.name,
      avatar: c.avatar,
      pinned: !!c.pinned,
      muted: !!c.muted, folded: !!c.folded,
      tag: c.tag,
      members: c.members, memberList: c.memberList, notice: c.notice, owner: c.owner, ownerIsMe: c.ownerIsMe, myNick: c.myNick, // group-info fields (rule groupInfo)
      company: c.company,
      agent: c.agent, agentAvatar: c.agentAvatar, welcome: c.welcome, keywords: c.keywords, codes: c.codes, menu: c.menu, profile: c.profile, muteSet: c.muteSet,
      followed: c.kind === 'service' || c.kind === 'subscription' ? c.followed !== false : undefined,
      lastUserActionAt: c.lastUserActionAt ? Date.parse(c.lastUserActionAt) : now - 1 * H,
      readAt: c.readAt ? Date.parse(c.readAt) : now,
      messages: (c.messages || []).map((m, j) => ({ id: m.id || `m${i}_${j}`, ...m, at: Date.parse(m.at || seed.now || '2026-12-01T09:00:00+08:00') })),
    })),
    notices: (seed.notices || []).map((n, i) => ({ id: n.id || `n${i}`, read: false, ...n, at: Date.parse(n.at || seed.now) })),
    moments: seed.moments || [], momentsCover: seed.momentsCover,
    f2fPeers: seed.f2fPeers, channels: seed.channels, // rules f2fGroup / channelsFeed
    oaItems: (seed.oaItems || []).map((n, i) => ({ id: n.id || `oa${i}`, read: false, ...n, at: Date.parse(n.at || seed.now) })),
    oaDms: (seed.oaDms || []).map((n, i) => ({ id: n.id || `dm${i}`, read: false, ...n, at: Date.parse(n.at || seed.now) })), // 私信 from subscription accounts (rule oaWelcomeDm)
    serviceFeedPreview: seed.serviceFeedPreview || '',
    serviceFeed: seed.serviceFeed || [
      { title: '周末去哪儿：城市漫游路线', author: '城市漫游', likes: '1.2万', image: 'mountain-mist', authorAvatar: 'hiker' },
      { title: '一杯拿铁的 5 种拉花', author: '咖啡日记', likes: '856', image: 'latte', authorAvatar: 'woman-cafe-selfie' },
      { title: '秋天的颜色', author: '小林看世界', likes: '342', image: 'maple', authorAvatar: 'photographer' },
      { title: '今晚的星空', author: '夜行者', likes: '2.1万', image: 'starry-tent', authorAvatar: 'man-mountain-back' },
    ],
    serviceNotifications: (seed.serviceNotifications || []).map((n, i) => ({ id: n.id || `sn${i}`, read: false, ...n, at: Date.parse(n.at || seed.now) })),
    pages: seed.pages || {},
    apps: seed.apps || {},
    recentApps: seed.recentApps || [], // 「最近」 drawer: [{name, icon, tag}] used before this session
    myApps: seed.myApps || [], // 我的小程序, shown as 「常用的小程序」 in the drawer: [{name, icon}] or names
    toast: null,
    banner: null, // in-app message banner, lasts one step like a toast (rule inAppBanner)
    stack: [{ screen: 'chat-list' }],
    sheet: null,
    log: [],
  };
}

const clone = (w) => structuredClone(w);
const top = (w) => w.stack[w.stack.length - 1];
const chat = (w, id) => w.chats.find((c) => c.id === id);

function unreadOf(w, c) {
  return c.messages.filter((m) => m.from !== 'me' && m.at > c.readAt && m.kind !== 'system' && m.kind !== 'recall' && m.kind !== 'pat').length; // a recalled message leaves the count (rule recallOther)
}

// Calendar fields in the phone's own time zone, whatever zone this code runs in.
function local(w, at) {
  const d = new Date(at + w.tzMinutes * 60e3);
  return { y: d.getUTCFullYear(), mo: d.getUTCMonth(), d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes(), wd: d.getUTCDay(), day: Math.floor((at + w.tzMinutes * 60e3) / 864e5) };
}

function fmtTime(w, at) {
  if (!at) return '';
  const a = local(w, at), n = local(w, w.now);
  const pad = (x) => String(x).padStart(2, '0');
  const hm = `${pad(a.h)}:${pad(a.mi)}`;
  const days = n.day - a.day;
  if (days === 0) return hm;
  if (days === 1) return `昨天 ${hm}`;
  if (days < 7) return '星期' + '日一二三四五六'[a.wd];
  return a.y === n.y ? `${a.mo + 1}/${a.d}` : `${a.y}/${a.mo + 1}/${a.d}`;
}

// rules fileMessage / locationMessage / cardMessage / videoMessage / channelsMessage / recordMessage / xcardPreviews
const XKINDS = new Set(['file', 'location', 'card', 'video', 'channels', 'record']);
const XKIND_PREVIEW = (m) => ({ file: `[文件] ${m.name || ''}`, location: `[位置] ${m.title || ''}`, card: `[${m.cardKind === 'person' ? '个人名片' : '公众号名片'}] ${m.name || ''}`,
  video: '[视频]', channels: `[视频号] ${m.author || ''}的视频`, record: '[聊天记录]' });
function previewOf(m, c) {
  const who = c.kind === 'group' && m.from && m.from !== 'me' ? `${m.from}: ` : '';
  const body = {
    text: m.text,
    kf: m.text,
    link: `[链接] ${m.title || ''}`,
    miniprogram: `[小程序] ${m.title || ''}`,
    image: '[图片]',
    template: m.title,
    voice: '[语音]',
    sticker: '[动画表情]',
    ...XKIND_PREVIEW(m),
  }[m.kind || 'text'] ?? m.text ?? '';
  if (m.kind === 'recall') return m.from === 'me' ? '你撤回了一条消息' : `"${m.from}" 撤回了一条消息`; // rules recallOwn / recallOther
  if (m.kind === 'pat') return m.text; // rule patNotice
  if (m.notice) return who + m.notice; // rule groupNoticePost
  return who + body;
}

// ---------- derived views (scene JSON for the renderer) ----------

// A group with no avatar shows its members' photos, like the real client.
function groupMembers(c) {
  const names = [...new Set(c.messages.map((m) => m.from).filter((f) => f && f !== 'me'))];
  while (names.length < Math.min(9, Math.max(4, names.length))) names.push(`${c.name}#${names.length}`);
  return names.slice(0, 9);
}

// Unread items on 「服务号」: template notices read 「[N条通知]」; customer-service messages (Android, rule
// serviceFreeformSilent) read 「[<account>通知]」 / 「[<account>等N条通知]」 with the newest account's name.
function folderNotice(w, unread) {
  if (unread.some((n) => !n.kf)) return `[${unread.length}条通知]`;
  const name = chat(w, [...unread].reverse().sort((a, b) => b.at - a.at)[0].account)?.name || '';
  return unread.length > 1 ? `[${name}等${unread.length}条通知]` : `[${name}通知]`;
}
// Service accounts default to 「公众号消息将用小红点提醒」 (muted) until the user turns 消息免打扰 off.
const svcMuted = (c) => (c.muteSet ? !!c.muted : true);
export function listScene(w) {
  const ios = !String(w.version).startsWith('android');
  const rows = [];
  let total = 0;
  for (const c of w.chats) {
    if (c.kind === 'service' || c.kind === 'subscription' || c.kind === 'kf') continue; // folded (rules serviceFolder / oaFolder / kfFolder)
    const last = c.messages[c.messages.length - 1];
    if (c.hiddenAt != null && !(last && last.at > c.hiddenAt)) continue; // rules rowHide / rowDelete (assumed)
    if (c.folded && c.muted) continue; // rule chatFold: shown under 「折叠的聊天」
    const unread = unreadOf(w, c) || (c.markedUnread ? 1 : 0); // rule markUnread
    if (!c.muted) total += unread;
    rows.push({
      id: c.id, at: Math.max(last?.at || 0, c.unpinnedAt ?? 0, ios ? c.draftAt || 0 : 0), pinned: c.pinned, pinnedAt: c.pinnedAt, // iOS: an unpinned chat sorts as of the unpin (rule rowPin), and as of a draft (rule draftRow)
      row: {
        simId: `chat:${c.id}`, name: c.name, avatar: c.avatar || (c.kind === 'group' ? { group: groupMembers(c) } : undefined), tag: c.tag, pinned: c.pinned, muted: c.muted,
        preview: c.draft ? c.draft : last ? (c.muted && c.kind === 'group' && unread > 1 ? `[${unread}条]${ios ? ' ' : ''}` : '') + previewOf(last, c) : '', draft: c.draft ? true : undefined, time: fmtTime(w, Math.max(last?.at || 0, ios ? c.draftAt || 0 : 0) || undefined),
        unread: c.muted ? undefined : unread || undefined, dot: c.muted && unread > 0,
        mention: unread > 0 && c.messages.some((m) => m.mention && m.from !== 'me' && m.at > c.readAt) ? true : undefined, // rule mentionRow
      },
    });
  }
  // Pinned service accounts also get their own pinned row (rule servicePinnedRow).
  for (const c of w.chats.filter((x) => x.kind === 'service' && x.followed && x.pinned)) {
    const ns = w.notices.filter((n) => n.account === c.id && !n.kf).reverse().sort((a, b) => b.at - a.at);
    const lastMsg = c.messages[c.messages.length - 1];
    const lastN = ns[0];
    const useNotice = lastN && (!lastMsg || lastN.at >= lastMsg.at);
    const at = useNotice ? lastN.at : lastMsg?.at || 0;
    const muted = svcMuted(c);
    const unreadN = ns.filter((n) => !n.read && !n.pinSeen && n.at > (c.readAt || 0)).length + unreadOf(w, c) || (c.markedUnread ? 1 : 0);
    if (!muted) total += unreadN;
    rows.push({ id: c.id, at, pinned: true, pinnedAt: c.pinnedAt, row: {
      simId: `chat:${c.id}`, name: c.name, nameColor: 'link', avatar: c.avatar, pinned: true, muted,
      preview: useNotice ? lastN.title : lastMsg ? previewOf(lastMsg, c) : '', time: fmtTime(w, at),
      unread: muted ? undefined : unreadN || undefined, dot: muted && unreadN > 0,
    } });
  }
  if (w.chats.some((c) => c.kind === 'service' && c.followed)) {
    // Notices sent while their account was pinned stay out of the folder (rule servicePinnedTemplate).
    const inFolder = w.notices.filter((n) => !n.pinnedAtSend);
    const unreadN = inFolder.filter((n) => !n.read && !n.folderSeen);
    const last = [...inFolder].reverse().sort((a, b) => b.at - a.at)[0]; // ties: the newest pushed wins
    rows.push({
      id: 'service-folder', at: last?.at || 0,
      row: {
        simId: 'folder:service', name: '服务号', avatar: 'service-folder',
        notice: unreadN.length ? folderNotice(w, unreadN) : undefined,
        preview: last ? `${chat(w, last.account)?.name}: ${last.title}` : w.serviceFeedPreview,
        time: fmtTime(w, last?.at), dot: unreadN.length > 0,
      },
    });
  }
  const kfs = w.chats.filter((c) => c.kind === 'kf' && c.messages.length);
  if (kfs.length) {
    const lastOf = (c) => c.messages[c.messages.length - 1];
    const latest = [...kfs].sort((a, b) => lastOf(b).at - lastOf(a).at)[0];
    const unread = kfs.reduce((n, c) => n + unreadOf(w, c), 0);
    rows.push({ id: 'kf-folder', at: lastOf(latest).at, row: {
      simId: 'folder:kf', name: '客服消息', avatar: 'kf-folder',
      preview: `${latest.name}: ${previewOf(lastOf(latest), latest)}`, time: fmtTime(w, lastOf(latest).at), unread: unread || undefined,
    } });
    total += unread;
  }
  if (w.serviceNotifications.length) {
    const unread = w.serviceNotifications.filter((n) => !n.read).length;
    const last = [...w.serviceNotifications].sort((a, b) => b.at - a.at)[0];
    rows.push({ id: 'service-notifications', at: last.at, row: {
      simId: 'folder:notifications', name: '服务通知', avatar: 'service-notice',
      preview: `${last.from}: ${last.title}`, time: fmtTime(w, last.at), unread: unread || undefined,
    } });
    total += unread; // rule serviceNotificationsCount
  }
  if (w.oaItems.length || w.oaDms.length) {
    const unreadN = w.oaItems.filter((n) => !n.read);
    const lastDm = [...w.oaDms].sort((a, b) => b.at - a.at)[0];
    // A welcome 私信 moves the entry up but leaves its preview on the last article on iOS (rule oaWelcomeDm). Android shows the
    // unread 私信 itself: red dot + 「[N条通知] <account>:<text>」; once read, the row keeps its time with no preview.
    const android = String(w.version).startsWith('android');
    const unreadDm = w.oaDms.filter((d) => !d.read).sort((a, b) => b.at - a.at);
    const last = [...w.oaItems].sort((a, b) => b.at - a.at)[0] || { source: chat(w, lastDm.account)?.name, title: lastDm.text.split('\n')[0], at: lastDm.at, dm: true };
    const dmRow = android && unreadDm.length && !unreadN.length;
    rows.push({
      id: 'oa-folder', at: Math.max(last.at, lastDm?.at || 0),
      row: {
        simId: 'folder:oa', name: '公众号', avatar: 'oa-folder',
        notice: unreadN.length ? `[${unreadN.length}条通知]` : dmRow ? `[${unreadDm.length}条通知]` : undefined,
        preview: dmRow ? `${chat(w, unreadDm[0].account)?.name}:${unreadDm[0].text.split('\n')[0]}` : android && last.dm ? '' : `${last.source}: ${last.title}`,
        time: fmtTime(w, Math.max(last.at, lastDm?.at || 0)), dot: unreadN.length > 0 || !!dmRow,
      },
    });
  }
  // Pinned rows: the most recently pinned first (rule rowPin); rows pinned in the seed keep message-time order below them.
  rows.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || (a.pinned ? (b.pinnedAt ?? -Infinity) - (a.pinnedAt ?? -Infinity) : 0) || b.at - a.at);
  const fold = foldedRows(w); // rule chatFold: one entry at the very bottom, no time
  if (fold.length) {
    const f = fold[0];
    rows.push({ id: 'folded', row: { simId: 'folder:folded', name: '折叠的聊天', avatar: 'folded-chats', preview: f.preview ? `${f.name}: ${f.preview}` : f.name, dot: fold.some((r) => r.dot) || undefined } });
  }
  const scene = {
    screen: 'chat-list', version: w.version, device: w.device,
    statusBar: { time: fmtTime(w, w.now) },
    unreadTotal: total,
    chats: rows.map((r) => r.row),
    ...(w.offline ? { netError: true } : {}), // rule netBanner
  };
  // A held / swiped row (rule rowActions): Android draws the pressed row and the long-press menu,
  // iOS the row slid left with its buttons.
  const held = top(w).rowMenu && rows.find((r) => r.id === top(w).rowMenu);
  if (held) {
    const items = rowMenuItems(w, chat(w, held.id), held.row);
    if (String(w.version).startsWith('android')) { held.row.pressed = true; scene.popup = { items, closeSimId: 'rowmenu:close' }; }
    else held.row.swipe = top(w).rowConfirm ? { confirm: top(w).rowConfirm === 'delete' ? { kind: 'delete', simId: 'rowmenu:delete' } : { kind: 'hide', simId: 'rowmenu:hide' } } : { items }; // rules rowHide / rowDelete
  }
  return scene;
}
// 发起群聊 contacts: the one-to-one chats by initial (rule f2fGroup), like 通讯录.
function contactGroups(w) {
  const people = w.chats.filter((c) => c.kind === 'person').map((c) => ({ name: c.name, avatar: c.avatar }));
  const by = {};
  for (const p of people) { const k = /^[A-Za-z]/.test(p.name) ? p.name[0].toUpperCase() : (p.initial || '#'); (by[k] = by[k] || []).push(p); }
  return Object.keys(by).sort().map((letter) => ({ letter, rows: by[letter] }));
}
// Who shows up on the 面对面建群 page once four digits are in: me, then the world's f2fPeers (rule f2fGroup).
function f2fMembers(w) {
  return [{ name: w.me?.name || '我', avatar: w.myAvatar, me: true }, ...(w.f2fPeers || [])];
}
const DEFAULT_CHANNEL = { caption: ['周末去山里露营，记录一下清晨的雾', '#露营 #山野 #周末'], duration: '01:12', progress: 0.2, author: { name: '山野小记', avatar: 'auto:scenery', sub: '1个朋友关注' }, counts: { like: 128, share: 36, fav: 52, comment: 9 } };
// The folded chats (rule chatFold), newest first, as rows of the 「折叠的聊天」 page.
function foldedRows(w) {
  return w.chats.filter((c) => c.folded && c.muted && c.kind !== 'service').map((c) => {
    const last = c.messages[c.messages.length - 1], unread = unreadOf(w, c);
    return { at: last?.at || 0, simId: `chat:${c.id}`, name: c.name, avatar: c.avatar || (c.kind === 'group' ? { group: groupMembers(c) } : undefined), muted: true,
      preview: last ? previewOf(last, c) : '', time: fmtTime(w, last?.at), dot: unread > 0 || undefined };
  }).sort((a, b) => b.at - a.at).map(({ at, ...r }) => r);
}

function chatInfoScene(w, t) {
  const c = chat(w, t.chat);
  return { screen: 'chat-info', version: w.version, device: w.device, statusBar: { time: fmtTime(w, w.now) }, members: [{ name: c.name, avatar: c.avatar }], pinned: !!c.pinned };
}

// Members of a group: the world's `memberList` ([{name, avatar}]) or everyone who has posted, plus me (rules groupInfo / atPicker).
function groupMemberList(w, c) {
  if (c.memberList) return c.memberList.map((m) => (typeof m === 'string' ? { name: m } : m));
  const names = [...new Set(c.messages.filter((m) => m.from && m.from !== 'me').map((m) => m.from))];
  return [...names.map((n) => ({ name: n })), { name: w.me?.name || '我', avatar: w.me?.avatar, me: true }];
}
function groupInfoScene(w, t) {
  const c = chat(w, t.chat);
  const members = groupMemberList(w, c).map((m) => ({ name: m.name, avatar: m.avatar || 'auto' }));
  return { screen: 'group-info', version: w.version, device: w.device, statusBar: { time: fmtTime(w, w.now) }, members, name: c.name, notice: c.notice, myNick: c.myNick || w.me?.name || '', muted: !!c.muted, folded: !!c.folded, pinned: !!c.pinned, saved: !!c.saved, showNames: c.showNames !== false, canRemove: !!(c.owner || c.ownerIsMe), owner: !!c.ownerIsMe };
}
function groupInfoTap(w, t, id, log) {
  const c = chat(w, t.chat);
  if (id === 'fold' && c.muted) { c.folded = !c.folded; log(c.folded ? `折叠该聊天：打开，「${c.name}」从会话列表移到最下面的「折叠的聊天」里；下一行变成「关注的群成员」` : `折叠该聊天：关闭，「${c.name}」回到会话列表`, 'chatFold'); return; }
  if (id === 'watch') { log('点「关注的群成员」（之后的页面没有建模）', 'chatFold'); return; }
  if (id === 'notice' && c.ownerIsMe) { w.stack.push({ screen: 'group-notice-edit', chat: c.id, text: c.notice || '' }); log(`群主点「群公告」：打开编辑页${c.notice ? '（已有公告时真机先显示公告和「编辑」，这里直接进编辑，未验证）' : ''}`, 'groupNoticeEdit'); return; }
  if (id === 'mute' && c.muted && c.folded) { c.folded = false; log('关掉免打扰时一并取消折叠（未验证）', 'chatFold'); }
  if (id === 'mute') { c.muted = !c.muted; log(c.muted ? `消息免打扰：打开，「${c.name}」的未读改成红点，标题旁的总数不再算它（群上未在真机上切过）` : '消息免打扰：关闭，又显示未读数', 'groupInfoToggles'); return; }
  if (id === 'pin') { c.pinned = !c.pinned; c.pinnedAt = c.pinned ? w.now : undefined; c.unpinnedAt = c.pinned ? undefined : w.now; log(c.pinned ? `置顶聊天：打开，「${c.name}」排到置顶区最上面` : '置顶聊天：关闭', 'groupInfoToggles'); return; }
  if (id === 'save') { c.saved = !c.saved; log(`保存到通讯录：${c.saved ? '打开（通讯录 › 群聊 里能找到，没有建模）' : '关闭'}`, 'groupInfo'); return; }
  if (id === 'shownames') { c.showNames = c.showNames === false; log(`显示群成员昵称：${c.showNames ? '打开' : '关闭'}（气泡上的名字随之显示 / 隐藏，没有建模）`, 'groupInfo'); return; }
  if (id === 'notice' && !c.notice && !c.ownerIsMe) { // rule groupNoticeAlert
    const android = String(w.version).startsWith('android');
    w.alert = { text: android ? '只有群主及管理员可以编辑群公告' : `只有群主${c.owner ? ` ${c.owner} ` : ''}或群管理员才能修改群公告。`, button: android ? '知道了' : '我知道了' };
    log(`点「群公告」：群里还没有公告、我又不是群主，弹出「${w.alert.text}」`, 'groupNoticeAlert'); return;
  }
  if (id === 'clear' || id === 'quit') throw new Error(`「${id === 'clear' ? '清空聊天记录' : '退出群聊'}」 会删掉记录 / 退群：模拟器不做`);
  const label = { name: '群聊名称', qr: '群二维码', notice: '群公告', remark: '备注', search: '查找聊天内容', nick: '我在本群的昵称', add: '+ 添加成员', remove: '− 删除成员', 'search-top': '搜索群成员' }[id] || id;
  log(`点「${label}」（之后的页面没有建模，停在本页）`, 'groupInfo');
}
// Leaving a chat keeps what is in the field as its draft (rule draftRow). iOS: the row's time becomes the draft time and stays
// after the text is deleted; Android keeps the last message's time.
function saveDraft(w, t, log) {
  const c = chat(w, t.chat); if (!c) return;
  const text = t.draft?.text || '';
  if (text === (c.draft || '')) return;
  if (text) { c.draft = text; c.draftAt = w.now; log(`带着没发的「${text}」返回：会话行显示红色「[草稿]」${String(w.version).startsWith('android') ? '，时间不变' : '，时间变成现在、行排到前面'}`, 'draftRow'); }
  else { c.draft = null; log(`草稿删光后返回：会话行回到最后一条消息的预览${String(w.version).startsWith('android') ? '' : '，时间仍是打草稿时的时间'}`, 'draftRow'); }
}

function rowMenuItems(w, c, row) {
  const unread = row.unread || row.dot;
  const first = unread ? { text: '标为已读', simId: 'rowmenu:read' } : { text: '标为未读', simId: 'rowmenu:unread' };
  if (String(w.version).startsWith('ios')) return [first, { text: '不显示', simId: 'rowmenu:hide' }, { text: '删除', simId: 'rowmenu:delete' }];
  const account = c.kind === 'service' || c.kind === 'subscription';
  return [first, c.pinned ? { text: '取消置顶', simId: 'rowmenu:unpin' } : { text: '置顶该聊天', simId: 'rowmenu:pin' },
    ...(account ? [{ text: '不再关注', simId: 'rowmenu:unfollow' }] : []),
    { text: '不显示该聊天', simId: 'rowmenu:hide' }, { text: '删除该聊天', simId: 'rowmenu:delete' }];
}

// Mini programs for the 「最近」 drawer: the ones opened in this session first, then the world's recentApps.
function recentApps(w) {
  const names = [...new Set([...(w.warmApps || []).slice().reverse(), ...(w.recentApps || []).map((a) => (typeof a === 'string' ? a : a.name))])].filter((n) => !(w.recentRemoved || []).includes(n)); // rule recentDrawerDelete
  return names.slice(0, 8).map((n, i) => { const seed = (w.recentApps || []).find((a) => a && a.name === n) || {}; const app = (w.apps || {})[n] || {}; return { name: n, icon: seed.icon || app.appIcon, tag: seed.tag, simId: `recent:${i}` }; });
}

export function serviceFolderScene(w) {
  const unread = w.notices.filter((n) => !n.read);
  const latest = [...w.notices].reverse().sort((a, b) => b.at - a.at)[0];
  return {
    screen: 'service-folder', version: w.version, device: w.device,
    statusBar: { time: fmtTime(w, w.now) },
    notices: latest ? [{
      simId: `notice:${latest.id}`, account: chat(w, latest.account)?.name, avatar: chat(w, latest.account)?.avatar,
      title: latest.title, rows: latest.fields || [], time: relTime(w, latest.at),
      ...(latest.kf ? { kf: true, peek: [...unread].filter((n) => n !== latest).reverse().sort((a, b) => b.at - a.at)[0]?.title } : {}),
    }] : [],
    noticeCount: unread.length || (latest ? 1 : 0),
    read: !!latest && unread.length === 0,
    notificationsSimId: 'notices:list',
    feed: w.serviceFeed,
  };
}

function relTime(w, at) {
  const m = Math.round((w.now - at) / 60e3);
  if (m < 1) return '刚刚';
  if (m < 60) return `${m}分钟前`;
  if (m < 1440) return `${Math.floor(m / 60)}小时前`;
  return fmtTime(w, at);
}

// 「N条新消息」 pill from the open chat's stack entry (rules newMsgPillTop / newMsgPillBottom).
function withPill(scene, t) {
  if (t.newBelow) scene.newMessages = t.newBelow;
  else if (t.newAbove) scene.newMessages = { count: t.newAbove, at: 'top' };
  return scene;
}

export function chatScene(w, id) {
  const c = chat(w, id);
  const msgs = [...c.messages];
  if (c.kind === 'service') for (const n of w.notices.filter((n) => n.account === id && !n.kf)) msgs.push({ id: n.id, kind: 'template', at: n.at, title: n.title, fields: n.fields, link: n.link });
  msgs.sort((a, b) => a.at - b.at);
  const out = [];
  let lastAt = 0;
  for (const m of msgs) {
    if (m.at - lastAt > 5 * 60e3) out.push({ type: 'time', text: fmtTime(w, m.at) });
    lastAt = m.at;
    out.push(toRendered(w, c, m));
  }
  return {
    screen: 'chat', version: w.version, device: w.device,
    statusBar: { time: fmtTime(w, w.now) },
    title: c.kind === 'group' ? `${c.name}(${c.members || new Set(c.messages.map((m) => m.from)).size + 1})` : c.name, right: c.kind === 'service' ? ['person'] : ['more'],
    input: { placeholder: '可按住 转文字', ...(top(w).draft?.text ? { text: top(w).draft.text } : {}), ...(top(w).draft?.quote ? { quote: top(w).draft.quote } : {}) },
    ...(top(w).inputMode === 'voice' ? { inputMode: 'voice' } : {}),
    ...(top(w).panel ? { panel: top(w).panel, panelTab: top(w).panelTab, panelPage: top(w).panelPage } : {}),
    chatInfo: String(w.version).startsWith('ios') && !['service', 'group', 'kf'].includes(c.kind) ? true : undefined,
    groupInfo: c.kind === 'group' ? true : undefined,
    ...(top(w).recording && top(w).chat === id ? { voiceRecording: true } : {}),
    ...(top(w).panel === 'plus' && c.kind !== 'group' ? { panelSet: 'single' } : {}),
    menu: c.menu && c.menu.length ? c.menu.map((m) => ({ title: m.title, mini: m.type === 'miniprogram', sub: m.sub ? m.sub.map((x) => ({ title: x.title, mark: x.type === 'miniprogram' ? 'mini' : x.type === 'click' ? 'chat' : 'link' })) : undefined })) : undefined,
    menuMode: c.menu && c.menu.length && c.menuKeyboard ? 'keyboard' : undefined,
    submenu: c.menu && c.menu.length && !c.menuKeyboard && c.openSub != null ? c.openSub : undefined,
    typing: !!c.pending && !String(w.version).startsWith('android'), // rule typingTitle: Android shows no 「对方正在输入...」
    pendingReplies: c.pending ? true : undefined,
    ...(c.kind === 'service' && c.muted === true ? { muted: true } : {}), // seeded or turned on in 设置
    ...(c.kind === 'kf' ? { subtitle: c.company, titleArrow: true, right: ['more'], inputFlush: String(w.version).startsWith('android') } : {}),
    messages: out,
    ...(() => { const nm = [...c.messages].reverse().find((m) => m.notice); return nm && nm.at > (c.noticeSeenAt || 0) ? { noticeBar: { text: nm.notice } } : {}; })(), // rule groupNoticePost
    ...(top(w).msgMenu ? msgMenuScene(w, c, out, top(w).msgMenu) : {}),
  };
}
// A held message (rule msgLongPress): its menu, the text selected or the card greyed. The renderer places the panel at the message.
function msgMenuScene(w, c, out, id) {
  const m = out.find((x) => x.simId === `msg:${id}`); if (!m) return {};
  if (m.type === 'text') m.selected = true; else m.pressed = true;
  const items = m.type === 'text' ? ['复制', '转发', '收藏', '删除', '多选', '引用', '提醒', '连续朗读', '翻译', '搜一搜'] : ['转发', '收藏', '引用', '删除', '多选', '提醒', '连续朗读'];
  const src = c.messages.find((x) => String(x.id) === String(id));
  if (m.from === 'me' && src && w.now - src.at < 2 * 60e3) items[items.indexOf('删除')] = '撤回'; // rule recallOwn
  return { msgMenu: { at: m.simId, items } };
}

// One stored message in the renderer's message schema (references/scene-schema.md).
function toRendered(w, c, m) {
  const simId = `msg:${m.id}`;
  if (m.kind === 'template') return { type: 'template', simId, title: m.title, rows: m.fields || [], action: '查看详情' };
  if (m.kind === 'system') return { type: 'system', text: m.text || '' };
  if (m.kind === 'pat') return { type: 'pat', simId, text: m.text }; // rule patNotice (text fixed per platform when it happened)
  if (m.kind === 'recall') return m.from === 'me' ? { type: 'recall', simId, reedit: m.text ? undefined : false } : { type: 'recall', simId, sender: m.from }; // rules recallOwn / recallOther
  const mine = m.from === 'me';
  const sender = c.kind === 'group' && !mine ? m.from : m.kind === 'kf' && c.kind !== 'kf' ? m.agent : undefined;
  const avatar = mine ? (w.me.avatar || 'auto') : m.avatar || (m.agent && c.agentAvatar) || (c.kind === 'group' ? `auto` : c.avatar);
  const base = { simId, from: mine ? 'me' : 'them', avatar: avatar === 'auto' ? undefined : avatar, sender, seed: m.from, aiLabel: m.aiLabel, links: m.links };
  if (m.kind === 'link') return { ...base, type: 'link', title: m.title, desc: m.desc, thumb: m.thumb, source: m.source };
  if (m.kind === 'miniprogram') return { ...base, type: 'miniprogram', appName: m.appName, appIcon: m.appIcon, title: m.title, cover: m.cover || { page: { tag: '页面', text: m.desc || m.title } } };
  if (m.kind === 'image') return { ...base, type: 'image', src: m.src, w: m.w, h: m.h };
  if (XKINDS.has(m.kind)) { const { id, at, kind, from, items, ...rest } = m; return { ...base, ...rest, type: kind }; } // rules fileMessage … recordMessage
  if (m.kind === 'broadcast') return { type: 'broadcast', simId, text: m.text || '' }; // rule broadcastCard
  if (m.kind === 'voice') return { ...base, type: 'voice', seconds: m.seconds || 3, played: m.played ? true : undefined }; // rule voiceMessage
  if (m.kind === 'sticker') return { ...base, type: 'sticker', sticker: m.sticker || 'dice-5', src: m.src }; // rule stickerMessage
  if (m.quote) base.quote = m.quote; // rule quoteReply
  if (m.notice) return { ...base, type: 'text', text: m.text || `群公告\n${m.notice}`, todo: mine && String(w.version).startsWith('ios') ? true : undefined }; // rule groupNoticePost
  return { ...base, type: 'text', text: m.text || '', failed: mine && m.failed ? true : undefined,
    menu: m.menu && m.menu.length ? m.menu.map((o) => ({ id: o.id, text: o.text, prefix: o.prefix, simId: `msgmenu:${m.id}.${o.id}` })) : undefined };
}

// What a mini program shows is the plan's own page; until one is given, say so.
function placeholderPage(t) {
  const esc = (x) => String(x || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  return `<div style="padding:28px 20px;font:15px -apple-system,'PingFang SC',sans-serif;color:#555;line-height:1.6"><div style="font-size:20px;font-weight:600;color:#191919;margin-bottom:10px">${esc(t.title || t.appName)}</div>这里是「${esc(t.appName)}」自己的页面。<br>把方案的页面截图或 HTML 放进 world 的 <code>pages</code>，这里就会显示它。</div>`;
}

export function view(w) {
  const t = top(w);
  const scene =
    t.screen === 'chat-list' ? listScene(w)
    : t.screen === 'service-folder' ? serviceFolderScene(w)
    : t.screen === 'chat' ? withPill(chatScene(w, t.chat), t)
    : t.screen === 'webview' ? webScene(w, t)
    : t.screen === 'miniprogram' ? mpScene(w, t)
    : t.screen === 'service-notifications' ? notificationsScene(w, t)
    : t.screen === 'share-picker' ? pickerScene(w, t)
    : t.screen === 'oa-folder' ? oaFolderScene(w)
    : t.screen === 'oa-messages' ? oaMessagesScene(w, t)
    : t.screen === 'kf-folder' ? kfFolderScene(w)
    : t.screen === 'service-profile' ? profileScene(w, t)
    : t.screen === 'service-settings' ? settingsScene(w, t)
    : t.screen === 'recent-drawer' ? drawerScene(w, t)
    : t.screen === 'mp-settings' ? mpSettingsScene(w, t)
    : t.screen === 'oa-following' ? oaFollowingScene(w)
    : t.screen === 'oa-me' ? { screen: 'oa-me', version: w.version, device: w.device, statusBar: { time: fmtTime(w, w.now) } }
    : t.screen === 'search' ? searchScene(w, t)
    : t.screen === 'article' ? articleScene(w, t)
    : t.screen === 'chat-record' ? chatRecordScene(w, t)
    : t.screen === 'moments' ? momentsScene(w, t)
    : t.screen === 'chat-info' ? chatInfoScene(w, t)
    : t.screen === 'group-info' ? groupInfoScene(w, t)
    : t.screen === 'folded-chats' ? { screen: 'folded-chats', version: w.version, device: w.device, statusBar: { time: fmtTime(w, w.now) }, chats: foldedRows(w) }
    : t.screen === 'group-create' ? { screen: 'group-create', version: w.version, device: w.device, statusBar: { time: fmtTime(w, w.now) }, contacts: contactGroups(w) }
    : t.screen === 'f2f' ? { screen: 'f2f', version: w.version, device: w.device, statusBar: { time: fmtTime(w, w.now) }, stage: t.code ? 'matched' : 'keypad', digits: t.digits || '', code: t.code, members: t.code ? f2fMembers(w) : undefined }
    : t.screen === 'group-notice-edit' ? { screen: 'group-notice-edit', version: w.version, device: w.device, statusBar: { time: fmtTime(w, w.now) }, text: t.text || '' }
    : t.screen === 'channels' ? { screen: 'channels', version: w.version, device: w.device, statusBar: { time: fmtTime(w, w.now) }, ...(w.channels || DEFAULT_CHANNEL) }
    : ['discover', 'contacts', 'me'].includes(t.screen) ? tabPageScene(w, t)
    : t.screen === 'image-viewer' ? { screen: 'image-viewer', version: w.version, device: w.device, statusBar: { time: fmtTime(w, w.now) }, image: t.image,
      ...(t.scanning ? { spinnerToast: { text: t.scanning === 1 ? '已扫描，正在处理...' : '正在加载' } } : {}) }
    : { screen: t.screen };
  if (t.screen === 'chat-list' && t.plusMenu) scene.plusMenu = true;
  if (t.screen === 'chat' && t.multi) scene.multiSelect = { selected: t.multi }; // rule multiSelect
  if (t.screen === 'webview' && t.halfChat) { const cs = chatScene(w, t.halfChat); scene.halfChat = { title: cs.title, messages: cs.messages, input: cs.input }; } // rule halfScreenChat
  if (w.sheet) scene.sheet = w.sheet;
  if (w.alert) scene.alert = w.alert;
  if (w.favToast) scene.favToast = true; // rule favToast
  if (w.toast) { scene.toast = w.toast; if (w.toastApp) scene.toastApp = w.toastApp; }
  if (w.banner) scene.msgBanner = { name: w.banner.name, avatar: w.banner.avatar, text: w.banner.text, simId: `banner:${w.banner.chat}` };
  return scene;
}

// 发现 / 通讯录 / 我 (rule tabSwitch): the chat list's badges stay on the tab bar; 通讯录 lists the one-to-one chats by initial.
function tabPageScene(w, t) {
  const ls = listScene(w);
  const base = { screen: t.screen, version: w.version, device: w.device, statusBar: { time: fmtTime(w, w.now) }, unreadTotal: ls.unreadTotal, tabBadges: ls.tabBadges, tabLabels: ls.tabLabels };
  if (t.screen === 'me') return { ...base, name: w.me?.name || '我', wxid: w.me?.wxid || 'wxid_example', avatar: w.me?.avatar };
  if (t.screen === 'contacts') {
    const people = w.chats.filter((c) => c.kind === 'person' || (!c.kind && !c.folder));
    const by = {};
    for (const c of people) { const k = /^[a-z]/i.test(c.name) ? c.name[0].toUpperCase() : '#'; (by[k] = by[k] || []).push({ name: c.name, avatar: c.avatar }); }
    return { ...base, sections: Object.keys(by).sort().map((k) => ({ title: k, rows: by[k] })) };
  }
  return base;
}

// 「最近」 (rule recentDrawer). Android keeps the status bar and repeats the chat-list title, with its count, on the peeking bar.
function myApps(w) {
  return (w.myApps || []).map((a, i) => { const x = typeof a === 'string' ? { name: a } : a; const app = (w.apps || {})[x.name] || {}; return { name: x.name, icon: x.icon || app.appIcon, simId: `myapp:${i}` }; });
}
function drawerScene(w, t = {}) {
  const apps = recentApps(w).map((a, i) => (t.held === i ? { ...a, held: true } : a)); // rule recentDrawerHold
  const mine = myApps(w);
  const n = listScene(w).unreadTotal;
  if (!String(w.version).startsWith('android')) {
    return { screen: 'recent-drawer', version: w.version, device: w.device, peekTitle: `微信${n ? ` (${n > 99 ? '99+' : n})` : ''}`,
      sections: [{ title: '最近使用的小程序', apps }, ...(mine.length ? [{ title: '常用的小程序', apps: mine }] : [])] };
  }
  return { screen: 'recent-drawer', version: w.version, device: w.device, statusBar: { time: fmtTime(w, w.now) }, peekTitle: `微信${n ? `(${n > 99 ? '99+' : n})` : ''}`, sections: [{ title: '最近使用的小程序', more: true, apps }, ...(mine.length ? [{ title: '常用的小程序', apps: mine }] : [])] };
}
// The mini program's own 设置 and 通知管理 (rule mpSettings): templates = the ones answered with 总是保持以上选择.
function mpSettingsScene(w, t) {
  const app = (w.apps || {})[t.appName] || {};
  const keep = app.subscribeKeep || {};
  return { screen: 'mp-settings', page: t.page, appName: t.label || t.appName, version: w.version, device: w.device, statusBar: { time: fmtTime(w, w.now) },
    receive: app.receiveNotices !== false, templates: Object.entries(keep).map(([title, on], i) => ({ title, value: TPL_CHOICE[choiceOf(on)], simId: `mpset:tpl:${i}` })),
    ...(t.page === 'template' ? { title: t.template, choice: choiceOf(keep[t.template]) } : {}) }; // rule mpNotifyTemplate
}
// A kept subscribe choice: true = 接收, 'remind' = 接收并提醒, false = 不接收 (the template page's own words).
const TPL_CHOICE = ['接收', '接收并提醒', '不接收'];
function choiceOf(v) { return v === 'remind' ? 1 : v === false ? 2 : 0;
}
function profileScene(w, t) {
  const c = chat(w, t.account); const p = c.profile || {};
  return { screen: 'service-profile', version: w.version, device: w.device, statusBar: { time: fmtTime(w, w.now) },
    name: c.name, avatar: c.avatar, company: p.company || '', region: p.region, renamedFrom: p.renamedFrom, desc: p.desc || '', descLines: p.descLines, stats: p.stats, feed: p.feed, feedTitle: p.feedTitle,
    channel: p.channel, likes: p.likes, shop: p.shop, grid: p.grid, // rules oaSubProfile / serviceProfileTabs
    // iOS folds 置顶 to 「N条内容」 once followed; Android keeps the pinned card (oa-sub-profile-followed.png, Android 8.0.79)
    pinned: p.pinned ? (c.followed && !String(w.version).startsWith('android') ? { count: [].concat(p.pinned).length } : { card: [].concat(p.pinned)[0] }) : undefined,
    ...(t.adding ? { dim: true, spinnerToast: { text: '正在添加...', top: 383, minH: 134.7, radius: 8 } } : {}), // rule oaFollowNoSheet (Android)
    navTitle: c.kind === 'subscription' ? '公众号' : undefined, expect: p.pinned || p.grid ? false : undefined,
    followed: !!c.followed, accountType: c.kind === 'subscription' ? 'subscription' : undefined, tabs: p.tabs || (c.kind === 'subscription' ? ['全部', '贴图', '文章', '音频', '视频号', '服务'] : ['文章', '服务']), posts: p.posts || [] };
}
function settingsScene(w, t) {
  const c = chat(w, t.account);
  return { screen: 'service-settings', version: w.version, device: w.device, statusBar: { time: fmtTime(w, w.now) }, title: '设置', muted: svcMuted(c),
    groups: String(w.version).startsWith('ios') ? [
      // iOS 8.0.80 (2026-12-01): each switch has its own note; no 添加到桌面
      { rows: [{ title: '消息免打扰', switch: svcMuted(c), simId: 'setting:mute' }], note: '开启后，所有通知将用红点显示，不再显示未读数字' },
      { rows: [{ title: '接收文章推送', switch: c.articles !== false, simId: 'setting:articles' }], note: '若关闭此开关，你将不再收到该服务号的文章消息，但其他通知类消息不受影响' },
      { rows: [{ title: '通知消息管理' }, { title: '在聊天中使用位置信息', switch: !!c.location, simId: 'setting:location' }, { title: '清空内容' }] },
      { rows: [{ title: '已获取的信息' }] }, { rows: [{ title: '个人信息与权限使用记录' }] }] : [
      { rows: [{ title: '消息免打扰', switch: svcMuted(c), simId: 'setting:mute' }, { title: '接收文章推送', switch: c.articles !== false, simId: 'setting:articles' }], note: '若关闭此开关，你将不再收到该服务号的文章信息，但其他通知类消息不受影响' },
      { rows: [{ title: '在聊天中使用位置信息', switch: !!c.location, simId: 'setting:location' }, { title: '添加到桌面' }, { title: '清空内容' }] },
      { rows: [{ title: '通知消息管理' }] }, { rows: [{ title: '个人信息与权限使用记录' }] }] };
}
// Inside 「公众号」: the newest article as a card, then 更多消息 / 看一看 (iOS 8.0.80).
function kfFolderScene(w) {
  const lastOf = (c) => c.messages[c.messages.length - 1];
  const kfs = w.chats.filter((c) => c.kind === 'kf' && c.messages.length).sort((a, b) => lastOf(b).at - lastOf(a).at);
  return {
    screen: 'kf-folder', version: w.version, device: w.device, statusBar: { time: fmtTime(w, w.now) },
    chats: kfs.map((c) => ({ simId: `chat:${c.id}`, name: c.name, avatar: c.avatar, preview: previewOf(lastOf(c), c), time: fmtTime(w, lastOf(c).at), unread: unreadOf(w, c) || undefined })),
  };
}
function oaFolderScene(w) {
  const items = [...w.oaItems].sort((a, b) => b.at - a.at);
  const dms = w.oaDms.filter((d) => !d.read).sort((a, b) => b.at - a.at);
  const n = items[0];
  return {
    screen: 'oa-folder', version: w.version, device: w.device, statusBar: { time: fmtTime(w, w.now) },
    card: n ? { simId: `oa:${n.id}`, source: n.source, sourceIcon: n.sourceIcon, title: n.title, meta: `${n.source}  ${relTime(w, n.at)}`, thumb: n.thumb, more: items.length > 1 ? `查看余下${items.length - 1}条` : '查看余下', moreSimId: 'oa:more' } : undefined,
    moreSimId: 'oa:more',
    noticePill: dms.length ? { simId: 'oa:dm', avatar: chat(w, dms[0].account)?.avatar, text: `${dms.length}条新通知` } : undefined, // rule oaWelcomeDm
    empty: !n && String(w.version).startsWith('android') ? true : undefined, // rule oaFolderEmpty (Android: the 私信 pill sits above 暂无消息)
    // rule oaFolder (Android): one push card per account, newest first; each item = one push of a single article
    groups: n && String(w.version).startsWith('android') ? items.map((it) => ({ simId: `oa:${it.id}`, account: it.source, avatar: it.sourceIcon, time: relTime(w, it.at), cover: { title: it.title, image: it.thumb, simId: `oa:${it.id}` } })) : undefined,
  };
}
// 「N条新通知」 → the reader's 留言 / 赞 / 私信 page, on 私信 (iOS 8.0.80).
function oaMessagesScene(w, t) {
  const active = t.active ?? 2; // 留言 and 赞 are not modelled: they show the empty state (rule oaMessagesTabs)
  return { screen: 'oa-messages', version: w.version, device: w.device, statusBar: { time: fmtTime(w, w.now) }, tabs: ['留言', '赞', '私信'], active,
    badges: t.newCount ? { 2: `+${t.newCount}` } : undefined,
    messages: active !== 2 ? [] : [...w.oaDms].sort((a, b) => b.at - a.at).map((d) => { const c = chat(w, d.account); return { name: c?.name, avatar: c?.avatar, time: relTime(w, d.at), text: d.text, links: d.links }; }) };
}

// 「我关注的公众号」 (rule oaFollowing): followed subscription accounts only, newest article first.
function oaFollowingScene(w) {
  const latest = (c) => [...w.oaItems].filter((n) => n.account === c.id || n.source === c.name).sort((a, b) => b.at - a.at)[0];
  const accounts = w.chats.filter((c) => c.kind === 'subscription' && c.followed)
    .map((c) => ({ c, n: latest(c) })).sort((a, b) => (b.n?.at || 0) - (a.n?.at || 0))
    .map(({ c, n }) => ({ simId: `oafollow:${c.id}`, name: c.name, avatar: c.avatar, verified: c.verified, time: n ? relTime(w, n.at) : '', preview: n?.title || '' }));
  return { screen: 'oa-following', version: w.version, device: w.device, statusBar: { time: fmtTime(w, w.now) }, accounts };
}
const domainOf = (u) => { try { return new URL(u).host; } catch { return ''; } };
// rule momentsFeed: the world's `moments` posts (fictional), `momentsCover` as the cover
function momentsScene(w, t) {
  return { screen: 'moments', version: w.version, device: w.device, statusBar: { time: fmtTime(w, w.now) }, cover: w.momentsCover,
    me: { name: w.me?.name || '我', avatar: w.me?.avatar }, posts: (w.moments || []).map((p) => ({ ...p, liked: (p.likes || []).includes(w.me?.name || '我') })), ...(t.menu != null ? { menu: t.menu } : {}) };
}
// rule articlePage: the article's own page (w.pages[url] or a placeholder) with WeChat's bottom bar
function articleScene(w, t) {
  const n = w.oaItems.find((x) => x.id === t.item) || {};
  const pg = (w.pages || {})[n.url] || {};
  const acc = w.chats.find((c) => c.name === n.source);
  return { screen: 'article', version: w.version, device: w.device, statusBar: { time: fmtTime(w, w.now) }, title: n.title,
    content: pg.content ?? placeholderPage({ title: n.title, appName: n.source || '公众号' }),
    account: { name: n.source, avatar: n.sourceIcon || acc?.avatar, verified: true, followed: acc ? acc.followed !== false : true }, counts: n.counts || ['赞', '分享', '推荐', '写留言'] };
}
function webScene(w, t) {
  const pg = (w.pages || {})[t.url] || {};
  return { screen: 'webview', version: w.version, device: w.device, statusBar: { time: fmtTime(w, w.now) },
    title: pg.title || t.title || '', domain: pg.domain || domainOf(t.url), content: pg.content ?? placeholderPage({ title: t.title, appName: domainOf(t.url) || '网页' }),
    hotspots: (pg.hotspots || []).map((h, i) => ({ ...h, target: `hot:${i}` })) };
}
function appPage(w, t) {
  const app = (w.apps || {})[t.appName];
  return app?.pages?.[t.page || app.entry] || null;
}
function mpScene(w, t) {
  const app = (w.apps || {})[t.appName] || {};
  const pg = appPage(w, t);
  return { screen: 'miniprogram', splash: !!t.splash, loading: t.loading || undefined, appName: t.appName, appIcon: t.appIcon || app.appIcon,
    title: t.loading ? '' : pg?.title || t.title || t.appName, back: !!pg?.back, customNav: pg?.customNav || undefined, content: t.loading ? undefined : pg ? pg.content : ((w.pages || {})[t.appName] ?? placeholderPage(t)),
    bodyBg: pg?.bodyBg, hotspots: t.splash || t.loading || t.nicknameStrip ? [] : (pg?.hotspots || []).map((h, i) => ({ ...h, target: `hot:${i}` })), nicknameStrip: t.nicknameStrip ? { name: w.me?.name || '我' } : undefined,
    version: w.version, device: w.device, statusBar: { time: fmtTime(w, w.now) } };
}
function notificationsScene(w, t) {
  if (t.source === 'mp') {
    return { screen: 'service-notifications', title: '服务通知', version: w.version, device: w.device, statusBar: { time: fmtTime(w, w.now) },
      items: w.serviceNotifications.flatMap((n) => [{ type: 'time', text: fmtTime(w, n.at) }, { type: 'card', simId: `sdetail:${n.id}`, appName: n.from, appIcon: n.avatar, title: n.title, rows: n.fields || [] }]) };
  }
  // kf messages are one-line rows between the cards on both platforms (rule kfNoticeLines).
  const android = String(w.version).startsWith('android');
  let lastTime = null;
  const items = [...w.notices].sort((a, b) => a.at - b.at).flatMap((n) => {
    const time = fmtTime(w, n.at); const head = time === lastTime ? [] : [{ type: 'time', text: time }]; lastTime = time;
    const acc = chat(w, n.account);
    return [...head, n.kf
      ? { type: 'line', simId: `notice:${n.id}`, avatar: acc?.avatar, text: `${acc?.name}: ${n.title}`, action: '查看' }
      : { type: 'card', simId: `detail:${n.id}`, appName: acc?.name, appIcon: acc?.avatar, title: n.title, rows: n.fields || [] }];
  });
  return { screen: 'service-notifications', title: android ? '通知' : '服务号通知', ...(android ? { right: ['menu', 'gear'] } : {}), version: w.version, device: w.device, statusBar: { time: fmtTime(w, w.now) }, items };
}
// rule searchPage: local hits = chats whose name holds the query (groups under 群聊, people under 联系人), web suggestion = the query
function searchScene(w, t) {
  const q = t.query || '';
  const base = { screen: 'search', version: w.version, device: w.device, statusBar: { time: fmtTime(w, w.now) } };
  if (!q) return { ...base, recent: w.searchRecent || [] };
  const hits = w.chats.filter((c) => !['service', 'subscription', 'kf'].includes(c.kind) && c.name.includes(q));
  const row = (c) => ({ name: c.name, avatar: c.avatar || (c.kind === 'group' ? { group: groupMembers(c) } : undefined), count: c.kind === 'group' ? (c.members || undefined) : undefined });
  const sections = [['联系人', hits.filter((c) => c.kind !== 'group')], ['群聊', hits.filter((c) => c.kind === 'group')]].filter(([, r]) => r.length).map(([title, r]) => ({ title, rows: r.map(row) }));
  return { ...base, query: q, sections, suggestions: [q] };
}
// The Android sheets' 「转发给」 row: the four most recent chats.
function recentChats(w) {
  return [...w.chats].filter((c) => !['service', 'subscription'].includes(c.kind)).sort((x, y) => (y.messages.at(-1)?.at || 0) - (x.messages.at(-1)?.at || 0)).slice(0, 4).map((c) => ({ name: c.name, avatar: c.avatar || (c.kind === 'group' ? { group: groupMembers(c) } : undefined) }));
}
const ARTICLE_TILE_LABEL = { account: '公众号', share: '转发给朋友', 'moments-c': '分享到朋友圈', fav: '收藏', search: '搜一搜', pc: '用电脑打开', browser: '用默认浏览器打开', chrome: '在浏览器中打开', dots: '浮窗', listen: '听全文', later: '稍后听', saveimg: '保存为图片', dislike: '不喜欢', warn: '投诉', link: '复制链接', history: '赞、收藏和最近阅读' };
// rule recordMessage: the 合并转发 card made from the picked messages of chat c (title per platform; summary = first three).
function recordOf(w, c, msgs) {
  const me = w.me.name || '我', android = String(w.version).startsWith('android');
  const helper = c.avatar === 'file-helper' || c.name === '文件传输助手';
  const title = c.kind === 'group' ? '群聊的聊天记录' : android ? `${me}与${c.name}的聊天记录` : helper ? `${me}的聊天记录` : `${c.name}和${me}的聊天记录`;
  const who = (m) => (m.from === 'me' ? me : m.from === 'them' || !m.from ? c.name : m.from);
  const body = (m) => (XKINDS.has(m.kind) ? XKIND_PREVIEW(m)[m.kind] : quoteText(m));
  return { type: 'record', title, lines: msgs.slice(0, 3).map((m) => `${who(m)}: ${body(m)}`),
    items: msgs.map((m) => ({ sender: who(m), avatar: m.from === 'me' ? w.me.avatar : m.avatar || (c.kind === 'group' ? undefined : c.avatar), at: m.at, message: (() => { const { id, at, from, kind, items, ...rest } = m; return { ...rest, type: kind || 'text' }; })() })) };
}
function chatRecordScene(w, t) {
  const m = chat(w, t.chat)?.messages.find((x) => x.id === t.record) || {};
  const android = String(w.version).startsWith('android'), pad = (x) => String(x).padStart(2, '0');
  const tm = (at) => { const a = local(w, at), s = Math.floor(((at + w.tzMinutes * 60e3) % 6e4) / 1e3); return `${pad(a.h)}:${pad(a.mi)}${android ? `:${pad(s)}` : ''}`; };
  const d0 = local(w, (m.items || [])[0]?.at || w.now);
  return { screen: 'chat-record', version: w.version, device: w.device, statusBar: { time: fmtTime(w, w.now) }, title: m.title, date: `${d0.y}年${d0.mo + 1}月${d0.d}日`,
    items: (m.items || []).map((x, i) => ({ sender: x.sender, avatar: x.avatar === 'auto' ? undefined : x.avatar, time: tm(x.at), message: x.message, simId: `record:${i}` })) };
}
function pickerScene(w, t) {
  const from = t.fromChat;
  const chats = w.chats.filter((c) => c.kind !== 'service' && c.kind !== 'subscription')
    .sort((a, b) => (b.messages.at(-1)?.at || 0) - (a.messages.at(-1)?.at || 0))
    .map((c) => ({ simId: `pick:${c.id}`, name: c.name, avatar: c.avatar || (c.kind === 'group' ? { group: groupMembers(c) } : undefined), tag: c.tag,
      count: c.kind === 'group' ? `${c.members || new Set(c.messages.map((m) => m.from)).size + 1}人` : undefined, current: c.id === from }));
  const recents = String(w.version).startsWith('android') ? (w.shareRecents || chats.slice(0, 2)).map((c) => ({ name: c.name, avatar: c.avatar })) : undefined;
  return { screen: 'share-picker', version: w.version, device: w.device, statusBar: { time: fmtTime(w, w.now) }, chats, recents };
}

// ---------- actions ----------
// User actions: {type:'tap', target:'chat:c1'|'folder:service'|'notice:n1'|'msg:m3'|'sheet:ok'}, {type:'back'}
// World events: {type:'receive', chat, message}, {type:'notice', account, title, fields, link},
//               {type:'kf', account, text}, {type:'follow', account}, {type:'advance', hours}

// rule deleteMessage: drop a message from this phone's copy of the chat
function deleteMessage(w, chatId, msgId) {
  const c = chat(w, chatId); if (!c) return;
  c.messages = c.messages.filter((m) => m.id !== msgId);
}

export function act(w0, a) {
  const w = clone(w0);
  const t = top(w);
  const log = (text, rule) => w.log.push({ at: w.now, text, rule, source: rule ? ruleSource(rule, w.version) : undefined }); // resolved for this world's platform
  w.toast = null; w.toastApp = null; w.banner = null; w.favToast = null; // toasts and banners last one step

  switch (a.type) {
    case 'back':
      if (w.alert) { w.alert = null; log('关掉提示', 'groupNoticeAlert'); break; }
      if (w.sheet) { w.sheet = null; log('关闭半屏'); break; }
      if (t.rowMenu) { t.rowMenu = null; log('收起会话菜单'); break; }
      if (t.msgMenu != null) { t.msgMenu = null; log('收起消息菜单', 'msgLongPress'); break; }
      if (t.screen === 'miniprogram' && t.nicknameStrip) { t.nicknameStrip = false; log('收起键盘', 'mpNicknameStrip'); break; }
      if (t.screen === 'chat' && t.recording) { t.recording = false; log('松开前滑到「取消」：这段语音不发', 'voiceRecording'); break; }
      if (w.stack.length > 1) {
        if (t.screen === 'chat') { saveDraft(w, t, log); const c = chat(w, t.chat); if (c) c.noticeSeenAt = w.now; } // rule groupNoticePost: the bar goes once read
        w.stack.pop(); log('返回');
      }
      break;

    case 'tap': {
      const [kind, id] = String(a.target).split(':');
      if (kind === 'nav' && id === 'back') return act(w0, { type: 'back' });
      if (kind === 'banner') { // rule inAppBanner: tapping it opens the chat (assumed)
        const c = chat(w, id); if (!c) throw new Error(`no chat ${id}`);
        c.readAt = w.now; c.markedUnread = false;
        if (t.screen === 'webview' && !String(w.version).startsWith('android')) { t.halfChat = c.id; log(`点横幅：「${c.name}」会话以半屏盖在网页上（入口未验证）`, 'halfScreenChatEntry'); break; }
        w.stack.push({ screen: 'chat', chat: c.id }); log(`点横幅：打开「${c.name}」会话（未验证）`, 'inAppBanner'); break;
      }
      if (w.alert?.del != null) { // rule deleteMessage (Android confirm)
        const del = w.alert.del; w.alert = null;
        if (kind === 'msgdel' && id === 'confirm') { deleteMessage(w, t.chat, del); log('点「删除」：消息从这台手机上删掉，没有提示', 'deleteMessage'); }
        else log('取消删除', 'deleteMessage');
        break;
      }
      if (w.alert?.rowHide != null || w.alert?.rowDelete != null) { // rules rowHide / rowDelete (Android confirm)
        const al = w.alert; w.alert = null; const c = chat(w, al.rowHide ?? al.rowDelete);
        if (kind === 'rowhide' && id === 'confirm') { c.hiddenAt = w.now; log(`点「不显示」：「${c.name}」从列表里拿掉，没有提示`, 'rowHide'); }
        else if (kind === 'rowdel' && id === 'confirm') { c.hiddenAt = w.now; c.messages = []; log(`点「删除」：「${c.name}」和聊天记录一起删掉，没有提示`, 'rowDelete'); }
        else log('取消', al.rowHide != null ? 'rowHide' : 'rowDelete');
        break;
      }
      if (w.alert?.fav) { w.alert = null; log('点「确定」：关掉「如何查看收藏」', 'favToast'); break; }
      if (w.alert?.noticePublish) { // rule groupNoticePost
        w.alert = null;
        if (kind === 'notice' && id === 'publish') {
          const c = chat(w, t.chat); c.notice = t.text;
          c.messages.push({ id: `gn${c.messages.length}`, from: 'me', notice: t.text, at: w.now }); c.readAt = w.now;
          w.stack.pop(); log(`点「发布」：群里出现「群公告」消息，聊天信息里显示公告内容（回到聊天信息，未验证）`, 'groupNoticePost');
        } else log('取消发布', 'groupNoticeEdit');
        break;
      }
      if (w.alert) { w.alert = null; log('点「知道了」：关掉提示', 'groupNoticeAlert'); break; }
      if (w.sheet) { sheetTap(w, t, kind, id, log); break; }
      if (t.screen === 'webview' && t.halfChat) { // rule halfScreenChat
        const c = chat(w, t.halfChat);
        if (kind === 'halfchat' && id === 'close') { t.halfChat = null; log('半屏会话 ×：收起，回到网页', 'halfScreenChatEntry'); break; }
        if (kind === 'halfchat' && id === 'full') { t.halfChat = null; w.stack.push({ screen: 'chat', chat: c.id }); log(`半屏会话「全屏」：「${c.name}」会话铺满（未验证）`, 'halfScreenChatEntry'); break; }
        if (kind === 'halfchat') { log('半屏会话右上的浮窗按钮（未建模）', 'halfScreenChat'); break; }
        if (kind === 'msg' || kind === 'msgmenu') { const keep = t.halfChat; t.halfChat = null; w.stack.push({ screen: 'chat', chat: keep }); log('（半屏里点消息：按全屏会话处理）', 'halfScreenChatEntry'); return act(w, a); }
      }
      if (kind === 'tab' && ['chat-list', 'discover', 'contacts', 'me'].includes(t.screen)) { // rule tabSwitch
        const screen = id === 'chats' ? 'chat-list' : id; w.stack = [{ screen }];
        log(`切到「${{ chats: '微信', contacts: '通讯录', discover: '发现', me: '我' }[id] || id}」`, 'tabSwitch'); break;
      }
      if (t.screen === 'chat' && t.multi) { // rule multiSelect
        if (kind === 'ms' && id === 'cancel') { t.multi = null; log('点「取消」：退出多选', 'multiSelect'); break; }
        if (kind === 'ms' && id === 'toggle') { const i = Number(String(a.target).split(':')[2]); t.multi = t.multi.includes(i) ? t.multi.filter((x) => x !== i) : [...t.multi, i]; log(`多选：已选择 ${t.multi.length} 条消息`, 'multiSelect'); break; }
        if (kind === 'ms' && id === 'forward') { // rule mergeForward
          w.sheet = { kind: 'actions', forward: true, items: [{ text: '逐条转发', simId: 'sheet:fwd-each' }, { text: '合并转发', simId: 'sheet:fwd-merge' }], simId: 'sheet:cancel', button: '取消' };
          log('点「转发」：底部弹出 逐条转发 / 合并转发', 'mergeForward'); break;
        }
        log('多选模式下的这个按钮没有建模（复制 / 收藏 / 删除 等没在真机上点过）', 'multiSelect'); break;
      }
      if (t.screen === 'chat-list' && t.rowMenu) { rowMenuTap(w, t, kind === 'rowmenu' ? id : 'close', log); break; }
      if (kind === 'hold' && t.screen === 'chat-list') {
        const c = chat(w, id); if (!c) throw new Error(`no chat ${id}`);
        t.rowMenu = id; const android = String(w.version).startsWith('android');
        log(android ? `长按「${c.name}」：弹出菜单（${c.markedUnread ? '标为已读' : '标为未读'} / ${c.pinned ? '取消置顶' : '置顶'} / 不显示 / 删除）` : `左滑「${c.name}」：露出 标为未读 / 不显示 / 删除`, 'rowActions'); break;
      }
      if (kind === 'search' && id === 'open' && ['chat-list', 'discover', 'contacts'].includes(t.screen)) { w.stack.push({ screen: 'search', query: '' }); log('点搜索：打开「搜索」页（最近在搜，键盘弹起）', 'searchPage'); break; }
      if (((t.screen === 'discover' && kind === 'discover') || (t.screen === 'me' && kind === 'me')) && id === 'moments') { w.stack.push({ screen: 'moments' }); log('打开「朋友圈」：封面、自己的名字和头像，下面是朋友的动态', 'momentsFeed'); break; }
      if (t.screen === 'moments' && kind === 'moments' && t.menu != null) { // rule momentsMenu
        const pi = t.menu; t.menu = null;
        if (id === 'like') { const p = (w.moments || [])[pi]; const me = w.me?.name || '我'; if (p) { p.likes = p.likes || []; p.liked = !p.likes.includes(me); p.likes = p.liked ? [...p.likes, me] : p.likes.filter((x) => x !== me); } log(p?.liked ? '点「赞」：我的名字加进点赞框（未在真机上点过）' : '点「取消」：取消点赞（未验证）', 'momentsMenu'); break; }
        log(id === 'comment' ? '点「评论」：评论输入框（未建模）' : '点别处：收起「赞 / 评论」', 'momentsMenu'); break;
      }
      if (t.screen === 'moments' && kind === 'moments' && id === 'more') { t.menu = Number(String(a.target).split(':')[2]); log('点 ··：左边弹出「赞 | 评论」', 'momentsMenu'); break; }
      if (t.screen === 'moments' && kind === 'moments') { log(`朋友圈里点了「${{ camera: '相机（发表）', cover: '封面', me: '自己的头像', more: '··', profile: '头像', image: '图片', link: '链接卡片' }[id.split(':')[0]] || id}」（之后未建模）`, 'momentsFeed'); break; }
      if (t.screen === 'article' && kind === 'nav' && id === 'more') { // rule articleMenu
        const n = w.oaItems.find((x) => x.id === t.item) || {}; const acc = w.chats.find((c) => c.name === n.source);
        const recents = String(w.version).startsWith('android') ? recentChats(w) : undefined;
        w.sheet = { kind: 'article-menu', account: { name: n.source, avatar: n.sourceIcon || acc?.avatar }, recents, simId: 'sheet:cancel', button: '取消' };
        log('文章右上角「···」：底部菜单（公众号名 ›、转发给朋友 / 分享到朋友圈 / 收藏 … / 复制链接）', 'articleMenu'); break;
      }
      if (t.screen === 'article' && kind === 'article') { log( `点文章底部「${{ like: '赞', share: '分享', heart: '推荐', comment: '留言', follow: '关注', profile: '公众号' }[id] || id}」（之后未建模）`, 'articlePage'); break; }
      if (t.screen === 'search' && kind === 'search') {
        const arg = String(a.target).split(':').slice(2).join(':');
        if (id === 'clear') { t.query = ''; log('清空搜索词', 'searchPage'); break; }
        if (id === 'recent') { t.query = (w.searchRecent || [])[Number(arg)] || ''; log(`点最近搜索「${t.query}」`, 'searchPage'); break; }
        if (id === 'open') { const c = w.chats.find((x) => x.name === arg); if (!c) throw new Error(`no chat ${arg}`); w.stack.pop(); w.stack.push({ screen: 'chat', chat: c.id }); c.readAt = w.now; c.markedUnread = false; log(`点搜索结果「${c.name}」：打开会话（未验证）`, 'searchPage'); break; }
        if (id === 'web') { log('点「搜一搜」建议（之后的页面未建模）', 'searchPage'); break; }
        if (id === 'field') break;
      }
      if (t.screen === 'chat-list' && t.plusMenu) { // rule plusMenu: an item or anywhere else closes the menu
        t.plusMenu = false;
        const item = { group: '发起群聊', add: '添加朋友', scan: '扫一扫', pay: '收付款' }[kind === 'plus' ? id : ''];
        if (kind === 'plus' && id === 'group') { w.stack.push({ screen: 'group-create' }); log('点「发起群聊」：选择一个已有的群 / 面对面建群 / 选择群聊中的朋友，下面是通讯录', 'f2fGroup'); break; }
        log(item ? `点「${item}」（之后的页面未建模）` : '收起 + 菜单', 'plusMenu'); break;
      }
      if (kind === 'plus' && id === 'open' && t.screen === 'chat-list') {
        t.plusMenu = true; log('点右上角 +：发起群聊 / 添加朋友 / 扫一扫 / 收付款', 'plusMenu'); break;
      }
      if (kind === 'drawer' && id === 'open' && t.screen === 'chat-list') { w.stack.push({ screen: 'recent-drawer' }); log('下拉会话列表：打开「最近」（最近使用的小程序）', 'recentDrawer'); break; }
      if (t.screen === 'recent-drawer' && t.held != null) { // rules recentDrawerHold / recentDrawerDelete / recentDrawerAddMine
        const a = recentApps(w)[t.held]; t.held = null;
        if (kind === 'drop' && id === 'delete') { w.recentRemoved = [...new Set([...(w.recentRemoved || []), a.name])]; const app = (w.apps || {})[a.name]; if (app) { app.privacyAgreed = false; } log(`把「${a.name}」拖到「删除」：从最近使用里移除（常用的小程序里的还在）；再打开时隐私授权要重新同意，已保持的订阅选择不变`, 'recentDrawerDelete'); break; }
        if (kind === 'drop' && id === 'mine') { if (!myApps(w).some((x) => x.name === a.name)) w.myApps = [...(w.myApps || []), { name: a.name, icon: a.icon }]; log(`把「${a.name}」拖到「添加为我的小程序」：出现在「常用的小程序」（未验证）`, 'recentDrawerAddMine'); break; }
        log(`松手：「${a.name}」回到原位，底部恢复会话列表`, 'recentDrawerHold'); break;
      }
      if (t.screen === 'recent-drawer') {
        if (kind === 'drawer' && id === 'close') { w.stack.pop(); log('点底部「微信」：收起「最近」', 'recentDrawer'); break; }
        if (kind === 'recenthold') {
          const a = recentApps(w)[Number(id)]; if (!a) throw new Error(`no recent app ${id}`);
          t.held = Number(id); log(`长按「${a.name}」：图标放大变淡，底部换成「添加为我的小程序」/「删除」两块拖放区`, 'recentDrawerHold'); break;
        }
        if (kind === 'myapp') {
          const a = myApps(w)[Number(id)]; if (!a) throw new Error(`no app ${id}`);
          const app = (w.apps || {})[a.name] || {}; const android = String(w.version).startsWith('android');
          w.stack.pop(); w.stack.push({ screen: 'miniprogram', splash: !android, loading: android, appName: a.name, appIcon: a.icon || app.appIcon, page: app.entry, company: app.company });
          w.warmApps = [...new Set([...(w.warmApps || []), a.name])];
          log(`从「常用的小程序」打开「${a.name}」`, 'mpCardOpens'); break;
        }
        if (kind === 'recent') {
          const a = recentApps(w)[Number(id)]; if (!a) throw new Error(`no recent app ${id}`);
          const app = (w.apps || {})[a.name] || {}; const android = String(w.version).startsWith('android');
          w.stack.pop(); w.stack.push({ screen: 'miniprogram', splash: !android, loading: android, appName: a.name, appIcon: a.icon || app.appIcon, page: app.entry, company: app.company });
          w.warmApps = [...new Set([...(w.warmApps || []), a.name])];
          log(`从「最近」打开小程序「${a.name}」`, 'mpCardOpens'); break;
        }
      }
      if (t.screen === 'mp-settings' && kind === 'mpset') { // rule mpSettings
        const app = ((w.apps ||= {})[t.appName] ||= {});
        if (id === 'subscribe') { w.stack.push({ screen: 'mp-settings', page: 'notify', appName: t.appName, label: t.label }); log('点「订阅消息」：打开「通知管理」', 'mpSettings'); break; }
        if (id === 'receive') { app.receiveNotices = app.receiveNotices === false; log(`${app.receiveNotices ? '打开' : '关闭'}「接收通知」（关闭后的样子未验证）`, 'mpNotifyManage'); break; }
        if (id === 'tpl') {
          const title = Object.keys(app.subscribeKeep || {})[Number(a.target.split(':')[2])]; if (title == null) throw new Error(`no template ${a.target}`);
          w.stack.push({ screen: 'mp-settings', page: 'template', appName: t.appName, label: t.label, template: title }); log(`点「${title}」：打开它自己的页面（接收 / 接收并提醒 / 不接收）`, 'mpNotifyTemplate'); break;
        }
        if (id === 'choice' && t.page === 'template') {
          const i = Number(a.target.split(':')[2]); if (!(i in TPL_CHOICE)) throw new Error(`no choice ${a.target}`);
          (app.subscribeKeep ||= {})[t.template] = [true, 'remind', false][i]; log(`选「${TPL_CHOICE[i]}」：勾移到这一行；之后这个模板${i === 2 ? '不再发来' : i === 1 ? '照常发来，还会弹消息横幅' : '照常发来'}（效果未验证）`, 'mpNotifyManage'); break;
        }
      }
      if (kind === 'nav' && id === 'person' && t.screen === 'chat' && chat(w, t.chat)?.kind === 'service') {
        w.stack.push({ screen: 'service-profile', account: t.chat }); log(`打开「${chat(w, t.chat).name}」的资料页`); break;
      }
      if (kind === 'nav' && id === 'more' && t.screen === 'chat' && !['group', 'kf'].includes(chat(w, t.chat)?.kind)) {
        w.stack.push({ screen: 'chat-info', chat: t.chat }); log(String(w.version).startsWith('android') ? '会话右上角「···」：聊天信息' : '会话右上角「···」：聊天详情', 'chatInfo'); break;
      }
      if (kind === 'nav' && id === 'more' && t.screen === 'chat' && chat(w, t.chat)?.kind === 'group') {
        w.stack.push({ screen: 'group-info', chat: t.chat }); log('群聊右上角「···」：聊天信息（成员、群名称、群公告、免打扰、置顶……）', 'groupInfo'); break;
      }
      if (kind === 'gi' && t.screen === 'group-info') { groupInfoTap(w, t, id, log); break; }
      if (kind === 'gcreate' && t.screen === 'group-create') { // rule f2fGroup
        if (id === 'f2f') { w.stack.push({ screen: 'f2f', digits: '' }); log('点「面对面建群」：和身边的朋友输入同样的四个数字', 'f2fGroup'); break; }
        log('（这一项之后的页面没有建模）', 'f2fGroup'); break;
      }
      if (kind === 'f2f' && t.screen === 'f2f') { // rule f2fGroup
        if (id === 'enter' && t.code) {
          const peers = f2fMembers(w).filter((m) => !m.me);
          const c = { id: `f2f${w.chats.length}`, kind: 'group', name: '群聊', ownerIsMe: true, memberList: peers.map((m) => ({ name: m.name, avatar: m.avatar })), readAt: w.now, lastUserActionAt: w.now,
            messages: [{ id: 'f0', type: 'system', text: `你发起了聊天，身边朋友可通过数字${t.code}加入`, at: w.now }, ...peers.map((m, i) => ({ id: `f${i + 1}`, type: 'system', text: `"${m.name}"加入了群聊`, at: w.now }))] };
          w.chats.push(c); w.stack = [w.stack[0], { screen: 'chat', chat: c.id }];
          log(`点「进入该群」：新群「群聊(${peers.length + 1})」打开，灰字「你发起了聊天，身边朋友可通过数字${t.code}加入」和入群提示`, 'f2fGroup'); break;
        }
        if (t.code) break;
        if (id === 'del') { t.digits = (t.digits || '').slice(0, -1); log('删掉一位', 'f2fGroup'); break; }
        if (/^\d$/.test(id)) {
          t.digits = `${t.digits || ''}${id}`.slice(0, 4);
          if (t.digits.length === 4) { t.code = t.digits; log(`输入 ${t.code}：身边用同样数字的朋友出现在下面，按钮「进入该群」（world 的 f2fPeers；没有就只有自己）`, 'f2fGroup'); }
          else log(`输入一位：${t.digits}`, 'f2fGroup');
          break;
        }
      }
      if (kind === 'notice' && t.screen === 'group-notice-edit') { // rules groupNoticeEdit / groupNoticePost
        if (id === 'cancel') { w.stack.pop(); log('取消：不发布', 'groupNoticeEdit'); break; }
        if (id === 'done') { if (!t.text) { log('还没有内容：「完成」是灰的', 'groupNoticeEdit'); break; } w.alert = { noticePublish: true, text: '发布该公告会通知全部群成员', top: 368, bodyH: 104, buttons: [{ text: '取消', color: '#191919', simId: 'alert:cancel' }, { text: '发布', color: '#576b95', simId: 'notice:publish' }] }; log('点「完成」：弹出「发布该公告会通知全部群成员」', 'groupNoticeEdit'); break; }
        if (id === 'text' || id === 'undo') break;
      }
      if (kind === 'folder' && id === 'folded' && t.screen === 'chat-list') { w.stack.push({ screen: 'folded-chats' }); log('打开「折叠的聊天」：列出折叠的会话', 'chatFold'); break; }
      if (t.screen === 'discover' && kind === 'discover' && id === 'channels') { w.stack.push({ screen: 'channels' }); log('打开「视频号」：全屏视频，上面 关注 / 朋友 / 推荐，下面作者和 赞 / 转发 / 喜欢 / 评论', 'channelsFeed'); break; }
      if (t.screen === 'channels' && kind === 'channels') { log('视频号里的点击没有建模（只看）', 'channelsFeed'); break; }
      if (kind === 'chatinfo' && id === 'pin' && t.screen === 'chat-info') {
        const c = chat(w, t.chat); c.pinned = !c.pinned; c.pinnedAt = c.pinned ? w.now : undefined; c.unpinnedAt = c.pinned ? undefined : w.now;
        log(c.pinned ? `置顶聊天：打开，「${c.name}」排到置顶区最上面（没有提示）` : `置顶聊天：关闭，「${c.name}」排到非置顶的最上面，直到有更新的消息（没有提示）`, 'rowPin'); break;
      }
      if (kind === 'nav' && id === 'profile' && t.screen === 'chat') { log('点会话标题：客服资料页（没有建模，停在原处）'); break; }
      if (kind === 'nav' && id === 'more' && t.screen === 'service-profile') {
        const c = chat(w, t.account);
        w.sheet = { kind: 'actions', simId: 'sheet:cancel', button: '取消', items: [
          { text: c.pinned ? '取消置顶' : '置顶服务号', simId: c.pinned ? 'sheet:unpin' : 'sheet:pin' }, { text: '推荐给朋友', simId: 'sheet:recommend' }, { text: '更多信息', simId: 'sheet:info' },
          ...(String(w.version).startsWith('ios') ? [{ text: '投诉', simId: 'sheet:complain' }, { text: '设置', simId: 'sheet:settings' }] : [{ text: '设置', simId: 'sheet:settings' }, { text: '投诉', simId: 'sheet:complain' }]),
          { text: '不再关注', red: true, simId: 'sheet:unfollow' }] };
        log('资料页「···」：弹出操作菜单', 'servicePin'); break;
      }
      if (kind === 'profile' && t.screen === 'service-profile') {
        if (id === 'chat') { const prev = w.stack[w.stack.length - 2]; if (prev && prev.screen === 'chat' && prev.chat === t.account) w.stack.pop(); else w.stack.push({ screen: 'chat', chat: t.account }); log('点「私信」：进入服务号会话'); break; }
        if (id === 'follow' && String(w.version).startsWith('android') && chat(w, t.account)?.kind === 'subscription') { t.adding = true; log('点「关注」：页面变暗，转圈提示「正在添加...」', 'oaFollowNoSheet'); break; }
        if (id === 'follow') return act(w0, { type: 'follow', account: t.account });
        if (id === 'continue' && t.adding) { t.adding = false; return act(w, { type: 'follow', account: t.account }); }
        if (['shop', 'channel', 'pinned'].includes(id)) { log(`点「${{ shop: '进店', channel: '视频号', pinned: '置顶' }[id]}」（之后的页面未建模）`, chat(w, t.account)?.kind === 'subscription' ? 'oaSubProfile' : 'serviceProfileTabs'); break; }
      }
      if (kind === 'setting' && t.screen === 'service-settings') {
        const c = chat(w, t.account);
        if (id === 'mute') { c.muted = !svcMuted(c); c.muteSet = true; log(`消息免打扰：${c.muted ? '打开' : '关闭'}${c.pinned ? (c.muted ? '，置顶行显示免打扰铃铛' : '，置顶行改为显示未读数') : ''}`, c.muted ? 'serviceSettings' : 'serviceMuteOff'); break; }
        if (id === 'articles') { c.articles = c.articles === false; log(`接收文章推送：${c.articles === false ? '关闭（通知类消息不受影响）' : '打开'}`, 'serviceSettings'); break; }
        if (id === 'location') { c.location = !c.location; log(`在聊天中使用位置信息：${c.location ? '打开' : '关闭'}`, 'serviceSettings'); break; }
      }
      if (t.screen === 'chat' && t.msgMenu == null && kind === 'input' && id === 'send' && t.draft?.text) { const text = t.draft.text; t.draft = { ...t.draft, text: '' }; log('点「发送」', 'sendButton'); return act(w, { type: 'user-message', chat: t.chat, text }); }
      if (t.screen === 'chat' && t.msgMenu == null && (kind === 'input' || kind === 'panel' || kind === 'reedit')) { inputTap(w, t, kind, id, log); break; }
      if (kind === 'msghold' && t.screen === 'chat') {
        const m = chat(w, t.chat).messages.find((x) => String(x.id) === id); if (!m) throw new Error(`no message ${id}`);
        t.msgMenu = m.id; log(`长按消息：弹出菜单${m.kind === 'link' ? '（链接没有「复制」）' : '，整段文字选中'}`, 'msgLongPress'); break;
      }
      if (t.screen === 'chat' && t.msgMenu != null) {
        const held = chat(w, t.chat).messages.find((x) => x.id === t.msgMenu); t.msgMenu = null;
        if (kind === 'msgact' && id === 'multi' && held) { // rule multiSelect
          const i = chatScene(w, t.chat).messages.findIndex((x) => x.simId === `msg:${held.id}`);
          t.multi = [i]; log('点「多选」：每条消息前出现勾选框，长按的那条已勾上，底部换成 转发 / 复制 / 收藏 / 删除 栏', 'multiSelect'); break;
        }
        if (kind === 'msgact' && id === 'recall' && held && held.from === 'me') { // rule recallOwn
          if (String(w.version).startsWith('android')) { recallMessage(held); log('点「撤回」：消息变成「你撤回了一条消息 重新编辑」（安卓不再确认）', 'recallOwn'); break; }
          w.sheet = { kind: 'actions', title: '撤回该条消息?', items: [{ text: '撤回', red: true, simId: 'sheet:recall' }], simId: 'sheet:cancel', button: '取消', recall: held.id };
          log('点「撤回」：底部弹出「撤回该条消息?」', 'recallOwn'); break;
        }
        if (kind === 'msgact' && id === 'fav' && held) { // rule favToast
          w.favorites = [...(w.favorites || []), held.id];
          if (!String(w.version).startsWith('android') && !w.favSeen) { w.favSeen = true; w.alert = { fav: true, title: '如何查看收藏', text: '收藏的内容将会上传保存，在其他设\n备上登录微信也可以查看。\n\n在「我 > 收藏」中，你可以查看收藏\n的内容，该内容仅自己可见。', buttons: [{ text: '确定', simId: 'alert:ok' }] }; log('点「收藏」：第一次收藏，弹出「如何查看收藏」', 'favToast'); break; }
          w.favSeen = true; w.favToast = true; log('点「收藏」：输入栏上方出现「✓ 已收藏  添加标签 >」', 'favToast'); break;
        }
        if (kind === 'msgact' && id === 'delete' && held) { // rule deleteMessage
          if (String(w.version).startsWith('android')) { w.alert = { del: held.id, text: '确认删除？', buttons: [{ text: '取消', color: '#191919', simId: 'msgdel:cancel' }, { text: '删除', color: '#eb5048', simId: 'msgdel:confirm' }] }; log('点「删除」：弹出「确认删除？」', 'deleteMessage'); break; }
          w.sheet = { kind: 'actions', title: '是否删除该条消息?', items: [{ text: '确定', red: true, simId: 'sheet:delete' }], simId: 'sheet:cancel', button: '取消', del: held.id };
          log('点「删除」：底部弹出「是否删除该条消息?」', 'deleteMessage'); break;
        }
        if (kind === 'msgact' && id === 'quote' && held) { // rule quoteReply
          const c = chat(w, t.chat);
          t.draft = { ...(t.draft || {}), quote: { sender: held.from === 'me' ? (w.me.name || '我') : (held.from || c.name), text: quoteText(held) } };
          t.inputMode = null; t.panel = null;
          log(`点「引用」：输入框下出现灰框「${t.draft.quote.sender}：${t.draft.quote.text}」`, 'quoteReply'); break;
        }
        if (kind === 'msgact' && id === 'copy' && held && (held.kind || 'text') === 'text') {
          w.clipboard = held.text || ''; if (String(w.version).startsWith('android')) { w.toast = '已复制'; w.toastApp = 'wechat'; }
          log(String(w.version).startsWith('android') ? '点「复制」：菜单收起，系统提示「已复制」' : '点「复制」：菜单淡出，没有任何提示（已复制到剪贴板）', 'copyToast'); break;
        }
        log(kind === 'msgact' && id !== 'close' ? `点「${id}」：菜单收起（这个操作没有建模）` : '收起消息菜单', 'msgLongPress'); break;
      }
      if (kind === 'nav' && id === 'person' && t.screen === 'oa-folder') { w.stack.push({ screen: 'oa-me' }); log('「公众号」右上角人像：打开我的公众号页', 'oaMe'); break; }
      if (kind === 'oame' && t.screen === 'oa-me') {
        if (id === 'following') { w.stack.push({ screen: 'oa-following' }); log('我关注的公众号：只列订阅号（最新文章和时间），服务号不在里面', 'oaFollowing'); break; }
        if (id === 'notify') { w.stack.push({ screen: 'oa-messages', active: 0 }); log('通知：打开 留言 / 赞 / 私信 页，停在「留言」', 'oaMessagesTabs'); break; }
        log('设置：没有建模', 'oaMe'); break;
      }
      if (kind === 'oamsg' && t.screen === 'oa-messages' && id === 'tab') {
        t.active = Number(String(a.target).split(':')[2]); log(`切到「${['留言', '赞', '私信'][t.active]}」`, 'oaMessagesTabs'); break;
      }
      if (kind === 'oafollow' && t.screen === 'oa-following') { log(id.startsWith('tab') ? `切到「${id === 'tab1' ? '最近关注' : '最近更新'}」（排序没有建模）` : '打开公众号资料页（没有建模）', 'oaFollowing'); break; }
      if (kind === 'pill' && t.screen === 'chat') {
        t.newAbove = 0; t.newBelow = 0; log('点「N条新消息」：跳到新消息，提示消失');
        break;
      }
      if (kind === 'chat') {
        const c = chat(w, id); if (!c) throw new Error(`no chat ${id}`);
        const unreadBefore = unreadOf(w, c);
        if (c.markedUnread) { c.markedUnread = false; log('打开会话：「标为未读」的标记清除', 'markUnreadOpen'); }
        c.readAt = w.now; c.lastUserActionAt = w.now;
        w.stack.push({ screen: 'chat', chat: id, newAbove: unreadBefore >= 10 ? unreadBefore : 0, ...(c.draft ? { draft: { text: c.draft } } : {}) }); log(`打开会话「${c.name}」${c.draft ? `，输入框里是草稿「${c.draft}」` : ''}`, c.draft ? 'draftRow' : undefined);
        if (unreadBefore >= 10) log(`有 ${unreadBefore} 条未读：右上角显示「${unreadBefore}条新消息」`, 'newMsgPillTop');
      } else if (kind === 'folder' && id === 'service') {
        for (const n of w.notices) n.folderSeen = true;
        w.stack.push({ screen: 'service-folder' }); log('打开「服务号」入口，红点和 [N条通知] 清除', 'serviceFolderClears');
      } else if (kind === 'folder' && id === 'oa') {
        for (const n of w.oaItems) n.read = true;
        w.stack.push({ screen: 'oa-folder' }); log('打开「公众号」入口，红点清除', 'oaFolder');
      } else if (kind === 'folder' && id === 'kf') {
        w.stack.push({ screen: 'kf-folder' }); log('打开「客服消息」：列出每个客服会话', 'kfFolder');
      } else if (kind === 'msgmenu' && t.screen === 'chat') {
        const c = chat(w, t.chat);
        const [mid, oid] = String(id).split('.');
        const m = c.messages.find((x) => x.id === mid); const o = m?.menu?.find((x) => String(x.id) === oid);
        if (!o) throw new Error(`no menu option ${id}`);
        c.messages.push({ id: `u${c.messages.length}_${w.log.length}`, from: 'me', text: o.send || o.text, at: w.now });
        c.readAt = w.now; c.lastUserActionAt = w.now; c.kfWindow = { until: w.now + 48 * H, quota: 5, left: 5 };
        log(`点「${o.prefix ?? '选：'}${o.text}」：作为你的消息发出`, 'kfMenu');
        const expired = m.menuExpired || (m.menuExpiresAt && w.now > Date.parse(m.menuExpiresAt));
        if (expired) { addReply(w, c, { agent: m.agent || m.from, text: '已过期，没有执行任何操作。', aiLabel: m.aiLabel }); log('菜单已过期：回「已过期，没有执行任何操作。」', 'kfMenuExpired'); }
        else for (const r of [].concat(o.reply || [])) { addReply(w, c, typeof r === 'string' ? { agent: m.agent || m.from, text: r, aiLabel: m.aiLabel } : r); }
        if (!expired && o.reply) log('对方按你的选择回复（执行结果未在真机触发）', 'kfMenuResult');
      } else if (kind === 'resend') {
        log('点红色「!」：重新发送（未建模）', 'kfChatShape');
      } else if (kind === 'folder' && id === 'notifications') {
        for (const n of w.serviceNotifications) n.read = true;
        w.stack.push({ screen: 'service-notifications' }); log('打开「服务通知」', 'mpSubscribe');
      } else if (kind === 'notice') {
        const n = w.notices.find((x) => x.id === id); if (!n) throw new Error(`no notice ${id}`);
        n.read = true; chat(w, n.account).lastUserActionAt = w.now;
        w.stack.push({ screen: 'chat', chat: n.account }); log('点通知卡片 → 进入服务号会话', 'noticeOpensChat');
      } else if (kind === 'msg') {
        const c = t.screen === 'chat' ? chat(w, t.chat) : null;
        const m = c?.messages.find((x) => x.id === id) || w.notices.find((x) => x.id === id);
        if (!m) throw new Error(`no message ${id}`);
        if (m.kind === 'image') { w.stack.push({ screen: 'image-viewer', image: m.src, qr: m.qr }); log('点图片：黑底大图', 'imageQrSheet'); break; }
        if (m.kind === 'record') { w.stack.push({ screen: 'chat-record', chat: c.id, record: m.id }); log(`打开「${m.title || '聊天记录'}」：逐条列出被合并的消息`, 'recordMessage'); break; }
        if (XKINDS.has(m.kind)) { log(`点${{ file: '文件：打开文件预览', location: '位置：打开地图页（地点、地址、距离）', card: '名片：打开公众号主页', video: '视频：全屏播放', channels: '视频号卡片：打开视频号播放页' }[m.kind]}（只看过，未建模）`, `${m.kind}Message`); break; }
        if (m.kind === 'voice') { const was = !m.played && m.from !== 'me'; m.played = true; log(`播放 ${m.seconds || 3}" 语音${was ? '，红点消失' : ''}（未在真机上点过）`, 'voicePlay'); break; }
        if (m.kind === 'miniprogram') { const app = (w.apps || {})[m.appName] || {}; const warm = String(w.version).startsWith('android') && (w.warmApps || []).includes(m.appName || m.title); w.warmApps = [...new Set([...(w.warmApps || []), m.appName || m.title])]; if (warm) log(`安卓：小程序还在后台，直接进入页面，没有启动页`, 'mpWarmStartAndroid'); const android = String(w.version).startsWith('android'); if (android && !warm) log('安卓：没有图标启动页，先是导航栏、胶囊和绿色进度条', 'mpWarmStartAndroid'); w.stack.push({ screen: 'miniprogram', splash: !android, loading: android && !warm, appName: m.appName || m.title, appIcon: m.appIcon || app.appIcon, title: m.title, page: m.page || app.entry, company: m.company || app.company }); log(`打开小程序「${m.appName || m.title}」${android ? '' : '：先显示启动页'}`, 'mpCardOpens'); }
        else if (m.kind === 'template' || (!m.kind && m.fields)) { w.stack.push({ screen: 'webview', url: m.link, title: m.title }); log(`点「查看详情」：在微信里打开网页`, 'detailOpensWeb'); }
        else if (m.kind === 'link' || m.link || m.url) { w.stack.push({ screen: 'webview', url: m.url || m.link, title: m.title }); log(`打开链接「${m.title || m.url}」`); }
      } else if (kind === 'oa' && t.screen === 'oa-folder') {
        if (id === 'more') { log('点「查看余下 / 更多消息」：按公众号列出全部推送（未做，停在本页）'); }
        else if (id === 'dm') { const n = w.oaDms.filter((d) => !d.read).length; for (const d of w.oaDms) d.read = true; w.stack.push({ screen: 'oa-messages', newCount: n }); log(`点「${n}条新通知」：打开「私信」，提示条随后消失`, 'oaWelcomeDm'); }
        else { const n = w.oaItems.find((x) => x.id === id); if (!n) throw new Error(`no article ${id}`); n.read = true; w.stack.push({ screen: 'article', item: n.id }); log(`打开公众号文章「${n.title}」：文章页，底部有公众号名和 赞 / 分享 / 推荐 / 留言`, 'articlePage'); }
      } else if (kind === 'menu' && t.screen === 'chat') {
        const c = chat(w, t.chat);
        if (id === 'keyboard' || id === 'toggle') { c.menuKeyboard = !c.menuKeyboard; c.openSub = null; log(c.menuKeyboard ? '切换到输入框' : '切回菜单', 'menuKeyboard'); }
        else {
          const it = (c.menu || [])[Number(id)]; if (!it) throw new Error(`no menu item ${id}`);
          if (it.sub) { c.openSub = c.openSub === Number(id) ? null : Number(id); log(c.openSub == null ? `收起「${it.title}」子菜单` : `点菜单「${it.title}」：弹出子菜单`, 'menuSub'); }
          else menuAction(w, c, it, log);
        }
      } else if (kind === 'submenu' && t.screen === 'chat') {
        const c = chat(w, t.chat);
        const parent = (c.menu || [])[c.openSub];
        if (id === 'close' || !parent) { c.openSub = null; log('点空白处，子菜单收起', 'menuSub'); }
        else { const it = parent.sub[Number(id)]; if (!it) throw new Error(`no sub-menu item ${id}`); c.openSub = null; menuAction(w, c, it, log); }
      } else if (kind === 'mp' && t.screen === 'miniprogram') {
        if (id === 'nickname' && t.nicknameStrip) { t.nicknameStrip = false; t.nickFilled = true; log(`点「用微信昵称」：昵称框填上「${w.me?.name || '我'}」，键盘收起（未在真机上点过）`, 'mpNicknameStrip'); }
        else if (id === 'continue') { t.splash = false; t.loading = false; log('加载完成，进入小程序页面', 'mpCardOpens'); }
        else if (id === 'home') { const app = (w.apps || {})[t.appName] || {}; t.splash = false; t.loading = false; if (app.home) { while (w.stack.length > 1 && top(w).screen === 'miniprogram' && w.stack[w.stack.length - 2].screen === 'miniprogram') w.stack.pop(); top(w).page = app.home; } log('点「回到首页」：回到小程序首页', 'mpHome'); }
        else if (id === 'back') { w.stack.pop(); log('返回上一页'); }
      } else if (kind === 'capsule' && t.screen === 'miniprogram') {
        if (id === 'close') { while (top(w).screen === 'miniprogram' || top(w).screen === 'share-picker') w.stack.pop(); log('点胶囊 ⦿：关闭小程序，回到原会话', 'mpCapsuleClose'); }
        else if (id === 'more') { const recents = [...w.chats].filter((c) => !['service', 'subscription'].includes(c.kind)).sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || (b.messages.at(-1)?.at || 0) - (a.messages.at(-1)?.at || 0)).slice(0, 3).map((c) => ({ name: c.name, avatar: c.avatar || 'auto' })); w.sheet = { kind: 'capsule-menu', appName: t.appName, company: t.company, appIcon: t.appIcon, recents, simId: 'sheet:cancel', button: '取消' }; log('点胶囊 ···：弹出菜单', String(w.version).startsWith('android') ? 'mpMenuRecentsAndroid' : 'mpCapsuleMenu'); }
        else throw new Error(`unknown capsule button ${id}`);
      } else if (kind === 'notices' && id === 'list') {
        w.stack.push({ screen: 'service-notifications', source: 'oa' }); log('点「通知」：打开「服务号通知」', 'noticesRow');
      } else if (kind === 'detail') {
        const n = w.notices.find((x) => x.id === id); if (!n) throw new Error(`no notice ${id}`);
        n.read = true;
        const apps = w.apps || {}, j = n.miniprogram;
        const mpName = j && (apps[j.appName] ? j.appName : Object.keys(apps).find((k) => j.appid && apps[k].appid === j.appid));
        if (j && !mpName) log(`模板带了小程序跳转，但这个世界里没有这个小程序（${j.appName || j.appid}）：改开网页`, 'templateToMp');
        if (mpName) { const mp = apps[mpName]; w.stack.push({ screen: 'miniprogram', splash: !String(w.version).startsWith('android'), appName: mpName, appIcon: mp.appIcon, page: j.page || j.pagepath || mp.entry, company: mp.company }); log(`点「查看详情」：打开小程序「${mpName}」`, 'templateToMp'); }
        else { w.stack.push({ screen: 'webview', url: n.link, title: n.title }); log('点「查看详情」：在微信里打开网页', 'detailOpensWeb'); }
      } else if (kind === 'sdetail') {
        const n = w.serviceNotifications.find((x) => x.id === id); if (!n) throw new Error(`no notification ${id}`);
        if (n.appName && (w.apps || {})[n.appName]) { const app = w.apps[n.appName]; w.stack.push({ screen: 'miniprogram', splash: !String(w.version).startsWith('android'), appName: n.appName, appIcon: app.appIcon, page: n.page || app.entry, company: app.company }); log(`点「查看详情」：打开小程序「${n.appName}」`, 'mpSubscribe'); }
        else { w.stack.push({ screen: 'webview', url: n.link, title: n.title }); log('点卡片或「查看详情」：在微信里打开网页', 'detailOpensWeb'); }
      } else if (kind === 'web') {
        if (id === 'close') { w.stack.pop(); log('关闭网页'); }
        else if (id === 'more' && !String(w.version).startsWith('android')) { w.sheet = { kind: 'web-menu', domain: webScene(w, t).domain, simId: 'sheet:cancel', button: '取消' }; log('网页右上角「···」：此网页由 … 提供，下面两排功能', 'webMenu'); }
        else log('网页右上角菜单（安卓没有建模）', 'webMenu');
      } else if (kind === 'image' && t.screen === 'image-viewer') { // rule imageQrSheet
        if (id === 'close') { w.stack.pop(); log('关闭图片'); }
        else if (id === 'longpress' && String(w.version).startsWith('android')) {
          const recents = [...w.chats].filter((c) => !['service', 'subscription'].includes(c.kind)).sort((x, y) => (y.messages.at(-1)?.at || 0) - (x.messages.at(-1)?.at || 0)).slice(0, 4).map((c) => ({ name: c.name, avatar: c.avatar || (c.kind === 'group' ? { group: groupMembers(c) } : undefined) }));
          const acc = t.qr && chat(w, t.qr.account);
          w.sheet = { kind: 'image-actions', recents, code: acc ? { avatar: acc.avatar, name: acc.name, sub: '公众号二维码' } : undefined, simId: 'sheet:cancel', button: '取消' };
          log(`长按图片：转发给 / 功能格子${acc ? `，最下面一行「${acc.name} · 公众号二维码 >」` : ''}`, 'imageQrSheet');
        } else if (id === 'longpress') log('长按图片（iOS 没有建模）', 'imageQrSheet');
        else if (id === 'continue' && t.scanning) {
          if (t.scanning === 1) { t.scanning = 2; log('「正在加载」', 'imageQrSheet'); }
          else { const qr = t.qr; w.stack.pop(); t.scanning = 0; return act(w, { type: 'scan', account: qr.account, code: qr.code }); }
        }
      } else if (kind === 'record' && t.screen === 'chat-record') { // rule recordMessage
        log('在「聊天记录」页点一条：打开它自己的页面（未建模）', 'recordMessage');
      } else if (kind === 'picker' && id === 'close') {
        w.stack.pop(); log('关闭「选择聊天」');
      } else if (kind === 'pick') {
        const c = chat(w, id); if (!c) throw new Error(`no chat ${id}`);
        w.sheet = { kind: 'share-confirm', to: c.name, toAvatar: c.avatar || (c.kind === 'group' ? { group: groupMembers(c) } : undefined), toChat: c.id, card: t.card, simId: 'sheet:cancel', button: '取消' };
        log(`选择「${c.name}」：弹出「发送给」`, 'sharePicker');
      } else if (kind === 'wait' && id === 'replies') {
        deliverPending(w, t.chat, log);
      } else if (kind === 'hot') {
        const scene = view(w0);
        const h = (t.screen === 'miniprogram' ? appPage(w, t)?.hotspots : t.screen === 'webview' ? (w.pages || {})[t.url]?.hotspots : null)?.[Number(id)];
        if (!h) throw new Error(`no hotspot ${id} on ${scene.screen}`);
        doHotspot(w, t, h, log);
      } else throw new Error(`unknown target ${a.target}`);
      break;
    }

    case 'network': { // rule netBanner: {type: 'network', online: false|true}
      w.offline = a.online === false;
      log(w.offline ? '手机断网：会话列表顶上出现「当前无法连接网络，可检查网络设置是否正常。」' : '网络恢复：几秒后提示条消失', 'netBanner'); break;
    }
    case 'receive': {
      const c = chat(w, a.chat); if (!c) throw new Error(`no chat ${a.chat}`);
      const m = { id: a.message.id || `m${Date.now()}${c.messages.length}`, from: a.message.from || c.name, ...a.message, at: w.now };
      c.messages.push(m);
      if (top(w).screen === 'chat' && top(w).chat === c.id) {
        c.readAt = w.now;
        if (String(w.version).startsWith('android')) { top(w).newBelow = (top(w).newBelow || 0) + 1; log(`会话里右下角出现「${top(w).newBelow}条新消息」`, 'newMsgPillBottom'); }
      }
      log(`「${c.name}」收到消息：${previewOf(m, c)}`, 'listOrder');
      maybeBanner(w, c, m, log);
      break;
    }

    case 'notice': {
      const acc = chat(w, a.account); if (!acc || acc.kind !== 'service') throw new Error(`${a.account} is not a service account`);
      if (!acc.followed) { log('未关注，收不到模板消息'); break; }
      if (a.purpose === 'marketing') { log('模板消息不允许营销、推广、红包或券类内容', 'templateAllowed'); break; }
      w.notices.push({ id: a.id || `n${w.notices.length}`, account: a.account, title: a.title, fields: a.fields || [], link: a.link, at: w.now, read: false, pinnedAtSend: !!acc.pinned });
      if (acc.pinned) log(`「${acc.name}」已置顶：模板消息「${a.title}」进它自己的置顶行和会话${svcMuted(acc) ? '（免打扰，只有红点）' : '，显示未读数'}，「服务号」入口不变`, 'servicePinnedTemplate');
      else log(`「${acc.name}」推送模板消息「${a.title}」：「服务号」入口上浮，标 [N条通知] 和红点，不计入未读数`, 'serviceNoticeLifts');
      break;
    }

    case 'kf': {
      const acc = chat(w, a.account); if (!acc) throw new Error(`no account ${a.account}`);
      const win = acc.kfWindow;
      if (!win || w.now > win.until || win.left <= 0) {
        log(win && win.left <= 0 ? `客服消息发送失败：本窗口的 ${win.quota} 条已用完` : '客服消息发送失败：用户没有可用的互动窗口（用户发消息后 48 小时内 5 条；关注、扫码、点菜单后 1 分钟内 3 条）', 'kfWindow');
        break;
      }
      win.left -= 1;
      acc.messages.push({ id: `k${acc.messages.length}`, kind: a.kind || 'kf', from: a.agent || acc.name, agent: a.agent, text: a.text, title: a.title, appName: a.appName, at: w.now });
      const open = top(w).screen === 'chat' && top(w).chat === acc.id;
      if (open) acc.readAt = w.now;
      if (acc.pinned && acc.followed) log(`「${acc.name}」发来客服消息（窗口剩 ${win.left} 条）：它的置顶行换成这条和新时间${svcMuted(acc) ? '，免打扰只有红点，微信 (N) 不变' : '，显示未读数'}；「服务号」入口不变`, 'servicePinnedNotice');
      if (acc.pinned && acc.followed && !open) maybeBanner(w, acc, acc.messages.at(-1), log);
      else if (String(w.version).startsWith('android') && acc.followed && open) log(`「${acc.name}」发来客服消息（窗口剩 ${win.left} 条）：会话正开着，消息只进会话，「服务号」入口不动`, 'serviceOpenChatQuiet');
      else if (String(w.version).startsWith('android') && acc.followed) {
        // Android: the folded entry moves up with a dot and 「[<account>通知]」, muted or not (rule serviceFreeformSilent; muted
        // verified 2026-12-02 02:17 with a staff kf text).
        const m = acc.messages.at(-1);
        w.notices.push({ id: `kf${w.notices.length}`, kf: true, account: acc.id, title: previewOf(m, acc), fields: [], at: w.now, read: false, folderSeen: false });
        log(`「${acc.name}」发来客服消息（窗口剩 ${win.left} 条）：安卓「服务号」入口上浮，红点 + 「[${acc.name}通知]」${svcMuted(acc) ? '（免打扰也一样）' : ''}，微信 (N) 不变`, 'serviceFreeformSilent');
      } else log(`「${acc.name}」发来客服消息（窗口剩 ${win.left} 条）：列表不变`, 'serviceFreeformSilent');
      break;
    }

    case 'pat': { // 拍一拍 in a group (rule patNotice): {type:'pat', chat, from: member name or 'me', target: member name}
      const c = chat(w, a.chat); if (!c) throw new Error(`no chat ${a.chat}`);
      const android = String(w.version).startsWith('android');
      const mine = c.myNick || w.me?.name || '我'; // iOS names the patted member even on their own phone (Ron saw his own nickname)
      const nm = (x, tgt) => (x === 'me' ? (tgt && !android ? `"${mine}"` : '我') : `"${x}"`);
      const text = android ? `${nm(a.from || 'me')}拍了拍${nm(a.target, 1)}` : `${nm(a.from || 'me')} 拍了拍 ${nm(a.target, 1)}`;
      c.messages.push({ id: (w.seq = (w.seq || 0) + 1, `p${w.seq}`), kind: 'pat', from: a.from || 'me', target: a.target, text, at: w.now });
      log(`拍一拍：${text}（会话行显示这句，不加未读数）`, 'patNotice');
      if (android && (a.from || 'me') === 'me' && !w.patTipShown) { w.patTipShown = true; w.sheet = { kind: 'tip', title: '撤回拍一拍消息', text: '2 分钟内长按拍一拍消息可以撤回', button: '我知道了', simId: 'sheet:ok' }; log('第一次拍一拍：底部弹出「撤回拍一拍消息」提示', 'patNotice'); }
      break;
    }

    case 'recall': { // someone in the chat recalls their message (rule recallOther); from: 'me' is my own (rule recallOwn)
      const c = chat(w, a.chat); if (!c) throw new Error(`no chat ${a.chat}`);
      const m = c.messages.find((x) => String(x.id) === String(a.message)); if (!m) throw new Error(`no message ${a.message}`);
      recallMessage(m); log(m.from === 'me' ? '你撤回了一条消息' : `"${m.from}" 撤回了一条消息`, m.from === 'me' ? 'recallOwn' : 'recallOther');
      break;
    }

    case 'type': { // the user types into the open chat's field (rules draftRow, atPicker)
      if (t.screen === 'search') { t.query = a.replace ? a.text : `${t.query || ''}${a.text}`; log(`在搜索框里输入：「${t.query}」`, 'searchPage'); break; }
      if (t.screen === 'group-notice-edit') { t.text = a.replace ? a.text : `${t.text || ''}${a.text}`; log(`输入群公告：「${t.text}」，「完成」变绿`, 'groupNoticeEdit'); break; }
      if (t.screen !== 'chat' || (a.chat && a.chat !== t.chat)) throw new Error('先打开会话，再在输入框里打字');
      const c = chat(w, t.chat);
      t.draft = { ...(t.draft || {}), text: a.replace ? a.text : `${t.draft?.text || ''}${a.text}` }; t.panel = null; t.inputMode = null;
      log(`在输入框里打字：「${t.draft.text}」${t.draft.text ? '' : '（清空）'}`);
      if (c.kind === 'group' && String(a.text).endsWith('@')) {
        w.sheet = { kind: 'at-picker', members: groupMemberList(w, c).filter((m) => !m.me), simId: 'at:close' };
        log('输入 @：弹出「选择提醒的人」', 'atPicker');
      }
      break;
    }

    case 'user-message': {
      const acc = chat(w, a.chat); if (!acc) throw new Error(`no chat ${a.chat}`);
      const tt = top(w), draft = tt.screen === 'chat' && tt.chat === acc.id ? tt.draft : null;
      acc.messages.push({ id: `u${acc.messages.length}`, from: 'me', text: a.text, at: w.now, ...(draft?.quote ? { quote: draft.quote } : {}) });
      if (draft) { if (draft.quote) log(`带引用发送：气泡下方灰框「${draft.quote.sender}：${draft.quote.text}」`, 'quoteReply'); tt.draft = null; }
      acc.draft = null;
      acc.readAt = w.now; acc.lastUserActionAt = w.now;
      if (acc.kind === 'service') {
        acc.kfWindow = { until: w.now + 48 * H, quota: 5, left: 5 }; log(`用户给「${acc.name}」发消息：打开 48 小时、5 条的客服窗口`, 'kfWindow');
        const replies = (acc.keywords || {})[String(a.text).trim()];
        if (replies) { acc.pending = replies; log(String(w.version).startsWith('android') ? `「${acc.name}」正在准备回复（安卓标题不变，不显示「对方正在输入...」）` : `「${acc.name}」正在回复（标题显示「对方正在输入...」）`, 'typingTitle'); }
      } else log(`用户给「${acc.name}」发消息`);
      break;
    }

    case 'subscribe-auth': {
      const acc = chat(w, a.account); if (!acc) throw new Error(`no account ${a.account}`);
      acc.subQuota = (acc.subQuota || 0) + (a.count || 1);
      log(`用户授权「${acc.name}」一次性订阅（可发 ${acc.subQuota} 条）`, 'subscribeOnce');
      break;
    }

    case 'subscription-notice': {
      const acc = chat(w, a.account); if (!acc) throw new Error(`no account ${a.account}`);
      if (!acc.subQuota) { log(`「${acc.name}」订阅通知发送失败：用户没有可用的订阅授权`, 'subscribeOnce'); break; }
      acc.subQuota -= 1;
      if (acc.followed) {
        w.notices.push({ id: a.id || `n${w.notices.length}`, account: acc.id, title: a.title, fields: a.fields || [], link: a.link, at: w.now, read: false });
        log(`「${acc.name}」订阅通知送达号内（已关注）`, 'subscriptionWhere');
      } else {
        w.serviceNotifications.push({ id: a.id || `sn${w.serviceNotifications.length}`, from: acc.name, avatar: acc.avatar, title: a.title, fields: a.fields || [], link: a.link, at: w.now, read: false });
        log(`「${acc.name}」订阅通知送达「服务通知」（未关注）`, 'subscriptionWhere');
      }
      break;
    }

    case 'mp-subscribe-message': {
      w.serviceNotifications.push({ id: a.id || `sn${w.serviceNotifications.length}`, from: a.appName, avatar: a.avatar, title: a.title, fields: a.fields || [], appName: a.appName, page: a.page, at: w.now, read: false });
      log(`小程序「${a.appName}」订阅消息送达「服务通知」`, 'mpSubscribe');
      break;
    }

    case 'open-profile': { // reaching an account's profile from outside a chat (search, a shared card)
      const acc = chat(w, a.account); if (!acc) throw new Error(`no account ${a.account}`);
      w.stack.push({ screen: 'service-profile', account: acc.id }); log(`打开「${acc.name}」的资料页`);
      break;
    }

    case 'follow': {
      const acc = chat(w, a.account); if (!acc) throw new Error(`no account ${a.account}`);
      if (acc.kind === 'subscription') {
        acc.followed = true; acc.lastUserActionAt = w.now;
        if (String(w.version).startsWith('android')) { w.toast = '已关注'; w.toastApp = 'wechat'; }
        log(`关注公众号「${acc.name}」：按钮变灰「已关注公众号」，不弹「小红点提醒」${w.toast ? '，系统提示「已关注」' : ''}`, 'oaFollowNoSheet');
        for (const m of acc.welcome || []) w.oaDms.push({ id: `dm${w.oaDms.length}`, account: acc.id, text: typeof m === 'string' ? m : m.text, links: m.links, at: w.now, read: false });
        if ((acc.welcome || []).length) log(`「${acc.name}」的欢迎语进了「私信」：「公众号」入口时间更新，里面出现「${acc.welcome.length}条新通知」`, 'oaWelcomeDm');
        break;
      }
      acc.followed = true; acc.lastUserActionAt = w.now; acc.kfWindow = { until: w.now + 60e3, quota: 3, left: 3 };
      w.sheet = { kind: 'follow-reddot', title: '公众号消息将用小红点提醒', text: '可在对应公众号「设置 > 消息免打扰」中进行调整', button: '我知道了', appIcon: acc.avatar, simId: 'sheet:ok' };
      log(`关注「${acc.name}」`, 'followSheet');
      for (const m of acc.welcome || []) addReply(w, acc, m);
      if ((acc.welcome || []).length) log(`「${acc.name}」用客服消息发来欢迎语`, 'welcomeKf');
      break;
    }

    case 'scan': {
      const acc = chat(w, a.account); if (!acc) throw new Error(`no account ${a.account}`);
      const code = (acc.codes || {})[a.code];
      if (!code) throw new Error(`no code ${a.code} for ${a.account}`);
      if (!acc.followed) { acc.followed = true; log(`扫码同时关注「${acc.name}」`, 'scanOpensChat'); }
      acc.kfWindow = { until: w.now + 60e3, quota: 3, left: 3 };
      while (w.stack.length > 1) w.stack.pop();
      w.stack.push({ screen: 'chat', chat: acc.id }); acc.readAt = w.now;
      for (const m of code.replies || []) addReply(w, acc, m);
      log(code.type === 'push' ? `扫「${code.label || a.code}」：进入「${acc.name}」会话，只收到这一页的卡片` : `扫「${code.label || a.code}」：进入「${acc.name}」会话，收到回复`, code.type === 'push' ? 'pushCode' : 'scanOpensChat');
      if ((code.replies || []).length) log(acc.pinned ? `回复进了置顶的「${acc.name}」会话；「服务号」入口不动` : `回复直接进了打开着的会话：「服务号」入口不上浮、没有红点，「通知」里也不加一行`, 'serviceOpenChatQuiet');
      break;
    }

    case 'advance':
      w.now += (a.hours || 0) * H + (a.minutes || 0) * 60e3;
      log(`时间前进 ${a.hours || 0} 小时 ${a.minutes || 0} 分钟`);
      // replies still being prepared arrive meanwhile; one for a chat the reader has left can raise a banner (rule inAppBanner)
      for (const c of w.chats.filter((x) => x.pending)) {
        const open = top(w).screen === 'chat' && top(w).chat === c.id;
        for (const m of c.pending) addReply(w, c, m);
        c.pending = null; if (open) c.readAt = w.now;
        log(`「${c.name}」的回复到了${open ? '' : '（会话没开着）'}`, 'keywordReplies');
        if (!open) maybeBanner(w, c, c.messages.at(-1), log);
      }
      break;

    default:
      throw new Error(`unknown action ${a.type}`);
  }
  return w;
}

// ---------- account replies, sheets and mini-program hotspots ----------
function menuAction(w, c, it, log) {
  c.lastUserActionAt = w.now;
  if (it.type === 'miniprogram') { const app = (w.apps || {})[it.appName] || {}; w.stack.push({ screen: 'miniprogram', splash: !String(w.version).startsWith('android'), appName: it.appName, appIcon: it.appIcon || app.appIcon, title: it.pageTitle || it.title, page: it.page || app.entry, company: app.company }); log(`点菜单「${it.title}」：打开小程序「${it.appName}」`, 'menuTap'); }
  else if (it.type === 'view') { w.stack.push({ screen: 'webview', url: it.url, title: it.pageTitle || it.title }); log(`点菜单「${it.title}」：打开网页`, 'menuTap'); }
  else { c.kfWindow = { until: w.now + 60e3, quota: 3, left: 3 }; for (const m of it.replies || []) addReply(w, c, m); log(`点菜单「${it.title}」：服务号收到点击事件，可在 1 分钟内回 3 条`, 'menuTap'); }
}
// rule inAppBanner: a message for a chat that is not open, while the reader is somewhere other than the chat list.
function maybeBanner(w, c, m, log) {
  const t = top(w);
  if (t.screen === 'chat-list' || (t.screen === 'chat' && t.chat === c.id)) return;
  if (c.kind === 'subscription' || (c.kind === 'service' && (!c.pinned || svcMuted(c))) || (c.kind !== 'service' && c.muted)) return;
  w.banner = { chat: c.id, name: c.name, avatar: c.avatar, text: previewOf(m, c) };
  log(`顶部横幅：「${c.name}」${previewOf(m, c)}（约 4–6 秒后自己消失）`, 'inAppBanner');
}
function addReply(w, acc, m) {
  acc.messages.push({ id: `r${acc.messages.length}_${w.log.length}`, from: m.agent || acc.name, ...m, kind: m.kind || (m.agent ? 'kf' : 'text'), at: w.now });
}
function deliverPending(w, chatId, log) {
  const acc = chat(w, chatId); if (!acc?.pending) return;
  for (const m of acc.pending) addReply(w, acc, m);
  acc.pending = null; acc.readAt = w.now;
  log(`「${acc.name}」的回复到了`, 'keywordReplies');
}
function originChat(w) {
  for (let i = w.stack.length - 1; i >= 0; i--) if (w.stack[i].screen === 'chat') return w.stack[i].chat;
  return null;
}
function doHotspot(w, t, h, log) {
  const d = h.do || {};
  const app = (w.apps || {})[t.appName] || {};
  if (d.page) { w.stack.push({ screen: 'miniprogram', appName: t.appName, appIcon: t.appIcon, page: d.page, company: t.company }); log(`${h.label || '点按'} → 「${app.pages?.[d.page]?.title || d.page}」`, d.rule); }
  else if (d.back) { w.stack.pop(); log(h.label || '返回'); }
  else if (d.subscribe && app.subscribeKeep && d.subscribe.every((x) => x.title in app.subscribeKeep)) {
    app.subscribed = (app.subscribed || 0) + (d.subscribe.some((x) => app.subscribeKeep[x.title]) ? 1 : 0);
    if (d.returnOnAllow) w.stack.pop();
    log(`${h.label || '点按'}：之前勾了「总是保持以上选择」，不再弹窗，按上次的选择处理`, 'mpSubscribeKeep');
  }
  else if (d.subscribe) { w.sheet = { kind: 'subscribe-auth', appName: t.appName, appIcon: t.appIcon || app.appIcon, items: d.subscribe.map((x) => ({ ...x })), keep: true, returnOnAllow: !!d.returnOnAllow, simId: 'sheet:deny', button: '拒绝' }; log(`${h.label || '点按'}：微信弹出订阅消息授权`, 'mpSubscribeAuth'); }
  else if (d.copy) {
    if (!app.privacyAgreed) { w.sheet = { kind: 'privacy', appName: t.appName, guide: app.privacyGuide, pendingToast: d.copy, simId: 'sheet:deny', button: '拒绝' }; log(`${h.label || '复制'}：第一次用剪贴板，先弹「用户隐私保护提示」`, 'privacyBeforeClipboard'); }
    else { w.toast = d.copy; log(`${h.label || '复制'}：${d.copy}`); }
  }
  else if (d.toast) { w.toast = d.toast; log(`${h.label || '点按'}：${d.toast}`, d.rule); }
  else if (d.phone) { // rule mpPhoneAuth
    w.sheet = { kind: 'phone-auth', appName: t.appName, appIcon: t.appIcon || app.appIcon, reason: d.phone.reason || '', number: w.phoneNumber || '138****0000', simId: 'sheet:deny' };
    log(`${h.label || '获取手机号'}：微信弹出「申请获取并验证你的手机号」半屏`, 'mpPhoneAuth');
  }
  else if (d.location) { // rule mpLocationAuth
    if (app.location === 'denied') log(`${h.label || '获取位置'}：之前拒绝过，不再弹窗，调用直接失败（未验证）`, 'mpLocationAuth');
    else if (app.location === 'allowed') log(`${h.label || '获取位置'}：已允许，直接拿到位置（未验证）`, 'mpLocationAuth');
    else { w.sheet = { kind: 'mp-location', appName: t.appName, appIcon: t.appIcon || app.appIcon, text: d.location.reason || '', simId: 'sheet:deny' }; log(`${h.label || '获取位置'}：微信弹出「获取你的位置信息」半屏`, 'mpLocationAuth'); }
  }
  else if (d.nickname) { t.nicknameStrip = true; log(`${h.label || '昵称'}：输入框获得焦点，键盘上方出现「用微信昵称 ${w.me?.name || '我'}」`, 'mpNicknameStrip'); }
  else if (d.avatar) { // rule mpChooseAvatar
    w.sheet = { kind: 'actions', rowH: String(w.version).startsWith('android') ? 55 : 54.5, gap: 8, cancelH: String(w.version).startsWith('android') ? 70 : 89, chooseAvatar: true,
      items: [{ text: '用微信头像', avatar: w.myAvatar || 'auto', h: String(w.version).startsWith('android') ? 79.3 : 79, simId: 'sheet:wxavatar' }, { text: '从相册选择', simId: 'sheet:album' }, { text: '拍照', simId: 'sheet:camera' }], simId: 'sheet:cancel', button: '取消' };
    log(`${h.label || '头像'}：微信弹出「用微信头像 / 从相册选择 / 拍照」`, 'mpChooseAvatar');
  }
  else if (d.picker) { w.stack.push({ screen: 'share-picker', fromChat: originChat(w), card: d.card || { appName: t.appName, appIcon: t.appIcon || app.appIcon, title: d.title || t.title } }); log(`${h.label || '发给朋友'}：打开「选择聊天」`, 'sharePicker'); }
  else if (d.shareImage) { w.sheet = { kind: 'share-image', image: d.shareImage, simId: 'sheet:cancel', button: '关闭' }; log(`${h.label || '分享图片'}：微信的分享图片菜单`, 'shareImage'); }
  else if (d.close) { while (top(w).screen === 'miniprogram') w.stack.pop(); log('关闭小程序', 'mpCapsuleClose'); }
  else if (d.qr && t.screen === 'webview') { // rule webQrSheet: a hotspot over a picture with an account code, held
    const acc = chat(w, d.qr.account); t.qr = d.qr;
    w.sheet = { kind: 'actions', items: [{ text: '转发给朋友', simId: 'sheet:share' }, { text: '收藏', simId: 'sheet:fav' }, { text: '保存图片', simId: 'sheet:save' }, { text: '搜一搜', simId: 'sheet:search' }],
      section: acc ? { label: '前往图中包含的公众号', avatar: acc.avatar, name: acc.name, simId: 'sheet:code' } : undefined, simId: 'sheet:cancel', button: '取消' };
    log(`${h.label || '长按图片'}：操作菜单${acc ? `，下面「前往图中包含的公众号」${acc.name}` : ''}`, 'webQrSheet');
  }
  else log(h.label || '点按（没有建模的动作）');
}
function rowMenuTap(w, t, id, log) {
  const c = chat(w, t.rowMenu); t.rowMenu = null;
  const confirming = t.rowConfirm; t.rowConfirm = null;
  const muted = c.kind === 'service' ? svcMuted(c) : c.muted;
  if (id === 'unread') { c.markedUnread = true; log(`标为未读：「${c.name}」${muted ? '显示红点，微信 (N) 不变' : '显示红色「1」，计入微信 (N) 和底部角标'}，位置不变`, 'markUnread'); return; }
  if (id === 'read') { c.markedUnread = false; c.readAt = w.now; for (const n of w.notices.filter((x) => x.account === c.id)) n.pinSeen = true; log(`标为已读：「${c.name}」的未读标记清除`, 'markUnread'); return; }
  if (id === 'pin' || id === 'unpin') {
    c.pinned = id === 'pin'; c.pinnedAt = c.pinned ? w.now : undefined; c.unpinnedAt = undefined;
    if (String(w.version).startsWith('android')) { w.toast = c.pinned ? '已置顶' : '已取消置顶'; w.toastApp = 'wechat'; }
    log(`${c.pinned ? '置顶：「' + c.name + '」排到置顶区最上面（按置顶先后，不按消息时间）' : '取消置顶：「' + c.name + '」回到按时间的位置'}${String(w.version).startsWith('android') ? `，系统提示「${w.toast}」` : ''}`, 'rowPin'); return;
  }
  if (id === 'hide' && !String(w.version).startsWith('android') && confirming !== 'hide') { t.rowMenu = c.id; t.rowConfirm = 'hide'; log('点「不显示」：按钮变成一个橙色的「不显示该聊天」', 'rowHide'); return; }
  if (id === 'hide' && String(w.version).startsWith('android')) {
    if (!w.hideTipSeen) { w.hideTipSeen = true; w.sheet = { kind: 'tip', title: '不显示聊天后，聊天记录将不会被删除', text: '通过搜索聊天内容，可以找回这个聊天。', button: '我知道了', simId: 'sheet:ok', then: { hide: c.id } }; log('点「不显示该聊天」：第一次，底部先弹出说明「不显示聊天后，聊天记录将不会被删除」', 'rowHide'); return; }
    w.alert = { rowHide: c.id, text: '不显示该聊天?', buttons: [{ text: '取消', color: '#191919', simId: 'alert:cancel' }, { text: '不显示', color: '#eb5048', simId: 'rowhide:confirm' }] }; log('点「不显示该聊天」：弹出「不显示该聊天?」', 'rowHide'); return;
  }
  if (id === 'hide') { c.hiddenAt = w.now; log(`不显示该聊天：「${c.name}」从列表里拿掉，没有提示，有新消息时再出现`, 'rowHide'); return; }
  if (id === 'delete' && String(w.version).startsWith('android')) { w.alert = { rowDelete: c.id, text: '删除后，将清空记录同时不显示聊天', buttons: [{ text: '取消', color: '#191919', simId: 'alert:cancel' }, { text: '删除', color: '#eb5048', simId: 'rowdel:confirm' }] }; log('点「删除该聊天」：弹出「删除后，将清空记录同时不显示聊天」', 'rowDelete'); return; }
  if (id === 'delete' && !confirming) { t.rowMenu = c.id; t.rowConfirm = 'delete'; log('点「删除」：按钮变成一个红色的「删除并清空记录」', 'rowDelete'); return; }
  if (id === 'delete') { c.hiddenAt = w.now; c.messages = []; log(`删除并清空记录：「${c.name}」和它的聊天记录一起删掉，没有提示`, 'rowDelete'); return; }
  if (id === 'unfollow') { log('「不再关注」：未建模（会真的取消关注）'); return; }
  log(String(w.version).startsWith('android') ? '点菜单外：收起菜单' : '点别处：行滑回原位');
}

function sheetTap(w, t, kind, id, log) {
  const sh = w.sheet;
  if (sh.kind === 'tip' && sh.then?.hide) { w.sheet = null; w.alert = { rowHide: sh.then.hide, text: '不显示该聊天?', buttons: [{ text: '取消', color: '#191919', simId: 'alert:cancel' }, { text: '不显示', color: '#eb5048', simId: 'rowhide:confirm' }] }; log('点「我知道了」：接着弹出「不显示该聊天?」', 'rowHide'); return; }
  if (sh.kind === 'tip') { w.sheet = null; log(`点「${sh.button || '我知道了'}」：提示收起`, 'patNotice'); return; }
  if (sh.kind === 'phone-auth') { // rule mpPhoneAuth
    w.sheet = null;
    if (id === 'allow') { log('点手机号（允许）：半屏收起，小程序拿到手机号（未在真机上点过）', 'mpPhoneAuth'); return; }
    if (id === 'other') { log('「使用其它号码」：之后的页面未建模', 'mpPhoneAuth'); return; }
    log('点「不允许」：半屏收起，页面不变，没有提示', 'mpPhoneAuth'); return;
  }
  if (sh.chooseAvatar) { // rule mpChooseAvatar
    w.sheet = null;
    log(id === 'cancel' ? '取消：收起' : `「${{ wxavatar: '用微信头像', album: '从相册选择', camera: '拍照' }[id] || id}」：图片交给小程序（未在真机上点过，之后的页面未建模）`, 'mpChooseAvatar'); return;
  }
  if (sh.kind === 'at-picker') { // rule atPicker
    w.sheet = null;
    if (kind === 'at' && /^\d+$/.test(id)) {
      const m = sh.members[Number(id)]; if (!m) throw new Error(`no member ${id}`);
      const txt = (t.draft?.text || '').replace(/@$/, '');
      t.draft = { ...(t.draft || {}), text: `${txt}@${m.name} ` }; log(`选「${m.name}」：输入框里变成「${t.draft.text}」`, 'atPicker');
    } else log('收起「选择提醒的人」：输入框里留着 @', 'atPicker');
    return;
  }
  if (sh.forward) { // rule mergeForward
    w.sheet = null;
    if (kind === 'sheet' && id === 'fwd-merge') {
      const c = chat(w, t.chat); const sel = (t.multi || []).slice().sort((x, y) => x - y);
      const shown = chatScene(w, t.chat).messages; const ids = sel.map((i) => shown[i]?.simId?.slice(4)).filter(Boolean);
      const picked = c.messages.filter((m) => ids.includes(String(m.id)));
      t.multi = null;
      w.stack.push({ screen: 'share-picker', fromChat: c.id, card: recordOf(w, c, picked) });
      log(`合并转发 ${picked.length} 条：打开「选择聊天」`, 'mergeForward'); return;
    }
    log(kind === 'sheet' && id === 'fwd-each' ? '逐条转发（未在真机上点过，未建模）' : '取消：留在多选', 'mergeForward'); return;
  }
  if (sh.kind === 'article-menu') { // rule articleMenu
    w.sheet = null;
    log(kind === 'sheet' ? '取消：收起菜单' : `点「${ARTICLE_TILE_LABEL[id] || id}」（之后的页面未建模）`, 'articleMenu'); return;
  }
  if (sh.del != null) { // rule deleteMessage (iOS confirm)
    w.sheet = null;
    if (kind === 'sheet' && id === 'delete') { deleteMessage(w, t.chat, sh.del); log('点「确定」：消息从这台手机上删掉，没有提示', 'deleteMessage'); }
    else log('取消删除', 'deleteMessage');
    return;
  }
  if (sh.kind === 'mp-location') { // rule mpLocationAuth
    w.sheet = null;
    const app = (w.apps || {})[sh.appName]; if (app) app.location = id === 'allow' ? 'allowed' : id === 'deny' ? 'denied' : app.location;
    log(id === 'allow' ? '点「允许」：小程序拿到位置（未在真机上点过）' : id === 'deny' ? '点「拒绝」：半屏收起，没有任何提示，页面不变' : `点「${id}」（未建模）`, 'mpLocationAuth'); return;
  }
  if (sh.recall != null) { // rule recallOwn (iOS confirm)
    w.sheet = null;
    const m = chat(w, t.chat)?.messages.find((x) => x.id === sh.recall);
    if (kind === 'sheet' && id === 'recall' && m) { recallMessage(m); log('确认撤回：消息变成「你撤回了一条消息 重新编辑」', 'recallOwn'); }
    else log('取消撤回', 'recallOwn');
    return;
  }
  if (sh.kind === 'web-menu') { // rule webMenu
    w.sheet = null;
    log(kind === 'web' ? `点「${WEB_TILE_LABEL[id] || id}」（之后的页面未建模）` : '取消', 'webMenu'); return;
  }
  if (sh.kind === 'image-actions') { // rule imageQrSheet
    w.sheet = null;
    if (kind === 'image' && id === 'code' && t.qr) { t.scanning = 1; log('点「公众号二维码」：转圈提示「已扫描，正在处理...」', 'imageQrSheet'); return; }
    log(kind === 'sheet' ? '取消' : `点「${id}」（之后的页面未建模）`, 'imageQrSheet'); return;
  }
  if (sh.kind === 'actions' && sh.section && t.screen === 'webview') { // rule webQrSheet
    w.sheet = null;
    if (kind === 'sheet' && id === 'code' && t.qr) {
      const acc = chat(w, t.qr.account); if (!acc) throw new Error(`no account ${t.qr.account}`);
      const code = (acc.codes || {})[t.qr.code] || {};
      if (!acc.followed) { acc.followed = true; log(`扫码同时关注「${acc.name}」`, 'scanOpensChat'); }
      acc.kfWindow = { until: w.now + 60e3, quota: 3, left: 3 };
      w.stack.push({ screen: 'chat', chat: acc.id }); acc.readAt = w.now;
      for (const m of code.replies || []) addReply(w, acc, m);
      log(`点「前往图中包含的公众号」：「${acc.name}」会话盖在图片页上${(code.replies || []).length ? '，回复进了这个会话' : ''}`, 'webQrSheet'); return;
    }
    log(kind === 'sheet' && id === 'cancel' ? '取消' : `点「${id}」（之后的页面未建模）`, 'webQrSheet'); return;
  }
  if (sh.kind === 'subscribe-auth') {
    if (kind === 'switch') { const it = sh.items[Number(id)]; if (it) { it.on = !it.on; log(`${it.on ? '打开' : '关闭'}「${it.title}」`, 'mpSubscribeAuth'); } return; }
    if (kind === 'sheet' && id === 'keep') { sh.keep = !sh.keep; log(`${sh.keep ? '勾选' : '取消'}「总是保持以上选择」`); return; }
    if (kind === 'sheet' && id === 'allow') {
      const on = sh.items.filter((x) => x.on);
      if (!on.length) { log('「允许」是灰的：先打开至少一个开关', 'mpSubscribeAuth'); return; }
      w.sheet = null; const app = (w.apps || {})[sh.appName]; if (app) { app.subscribed = (app.subscribed || 0) + 1; if (sh.keep) app.subscribeKeep = Object.fromEntries(sh.items.map((x) => [x.title, !!x.on])); }
      if (sh.returnOnAllow && top(w).screen === 'miniprogram') w.stack.pop();
      log(`允许：订阅 ${on.map((x) => `「${x.title}」`).join('')} 一次，回到正文`, 'mpSubscribeAllowReturns'); return;
    }
    if (kind === 'sheet' && id === 'deny') { w.sheet = null; log('拒绝订阅：回到正文，没有提示', 'mpSubscribeDeny'); return; }
  }
  if (sh.kind === 'privacy') {
    if (kind === 'sheet' && id === 'allow') { w.sheet = null; const app = (w.apps || {})[sh.appName]; if (app) app.privacyAgreed = true; if (sh.pendingToast) w.toast = sh.pendingToast; log(`同意隐私保护指引${sh.pendingToast ? `，然后：${sh.pendingToast}` : ''}`, 'privacyBeforeClipboard'); return; }
    if (kind === 'sheet' && id === 'deny') { w.sheet = null; log('拒绝隐私保护指引：什么都没发生，没有复制也没有提示', 'privacyDenySilent'); return; }
  }
  if (sh.kind === 'share-confirm') {
    if (kind === 'sheet' && id === 'send') {
      const c = chat(w, sh.toChat); w.sheet = null;
      if (c && sh.card?.type === 'record') { // rule mergeForward
        const { type, ...rec } = sh.card; c.messages.push({ id: `s${c.messages.length}_${w.log.length}`, from: 'me', kind: 'record', ...rec, at: w.now });
        while (top(w).screen === 'share-picker') w.stack.pop();
        log(`发送：「${rec.title}」发到「${sh.to}」，回到会话`, 'mergeForward'); return;
      }
      if (c) c.messages.push({ id: `s${c.messages.length}_${w.log.length}`, from: 'me', kind: 'miniprogram', appName: sh.card?.appName, appIcon: sh.card?.appIcon, title: sh.card?.title, cover: sh.card?.cover, at: w.now });
      if (top(w).screen === 'share-picker') w.stack.pop();
      log(`发送：卡片发到「${sh.to}」，回到小程序`, 'shareSend'); return;
    }
    if (kind === 'sheet' && id === 'cancel') { w.sheet = null; log('取消发送'); return; }
  }
  if (sh.kind === 'actions' && t.screen === 'service-profile') {
    const c = chat(w, t.account); w.sheet = null;
    if (id === 'pin') { c.pinned = true; c.pinnedAt = w.now; log(`置顶服务号：「${c.name}」在会话列表顶部单独一行（蓝灰名字、免打扰铃铛），「服务号」入口里也还在`, 'servicePinnedRow'); return; }
    if (id === 'unpin') { c.pinned = false; log(`取消置顶：「${c.name}」回到只在「服务号」入口里`, 'servicePin'); return; }
    if (id === 'settings') { w.stack.push({ screen: 'service-settings', account: c.id }); log('打开服务号「设置」', 'serviceSettings'); return; }
    if (id === 'unfollow') { log('「不再关注」：未建模（会真的取消关注）'); return; }
    if (id === 'cancel') { log('关闭菜单'); return; }
    log(`「${{ recommend: '推荐给朋友', info: '更多信息', complain: '投诉' }[id] || id}」：未建模`); return;
  }
  if (sh.kind === 'capsule-menu' && kind === 'mpmenu') {
    w.sheet = null;
    if (id === 'settings') { w.stack.push({ screen: 'mp-settings', page: 'settings', appName: t.appName || sh.appName, label: sh.appName }); log('点「设置」：打开小程序自己的设置页（订阅消息、个人信息与权限使用记录）', 'mpSettings'); return; }
    if (id === 'mine') { const name = t.appName || sh.appName; if (!(w.myApps || []).some((x) => (x.name || x) === name)) w.myApps = [...(w.myApps || []), { name, icon: sh.appIcon }]; log(`添加到我的小程序：「${name}」出现在「最近」的「常用的小程序」（未验证）`, 'mpAddMine'); return; }
    log(`「${MP_TILE_LABEL[id] || id}」：之后的页面未建模`, 'mpCapsuleMenu'); return;
  }
  if (sh.kind === 'share-image' && kind === 'share-image') { log('分享图片菜单里的选项（未继续建模）', 'shareImage'); return; }
  if (kind === 'sheet') { w.sheet = null; log('关闭半屏'); }
}

const WEB_TILE_LABEL = { star: '星标', search: '搜一搜', openwith: '用其他应用打开', float: '浮窗', saveimg: '保存为图片', warn: '投诉', reload: '刷新', translate: '全文翻译', find: '查找页面内容' };
const MP_TILE_LABEL = { share: '转发给朋友', moments: '分享到朋友圈', star: '星标', fav: '收藏', mine: '添加到我的小程序', desktop: '添加到桌面', float: '浮窗', settings: '设置', warn: '反馈与投诉', reload: '重新进入小程序', link: '复制链接', translate: '翻译' };
// What can be tapped on the current screen, as stable ids an agent can use.
// ---------- input area (rules voiceHold / emojiPanel / plusPanel / stickerMessage / reedit) ----------
const PANEL_TILES = {
  ios: [['photo', 'camera', 'voip', 'location', 'redpacket', 'gift', 'transfer', 'fav'], ['grouptools', 'solitaire', 'live', 'card', 'file', 'music']],
  android: [['album', 'camera', 'voip', 'location', 'redpacket', 'transfer', 'fav', 'grouptools'], ['solitaire', 'live', 'card', 'file', 'music']],
};
const PANEL_TILE_LABEL = { photo: '照片', album: '相册', camera: '拍摄', voip: '语音通话', location: '位置', redpacket: '红包', gift: '礼物', transfer: '转账', fav: '收藏', grouptools: '群工具', solitaire: '接龙', live: '直播', card: '个人名片', file: '文件', music: '音乐' };
const PAYMENT_TILES = new Set(['redpacket', 'gift', 'transfer']);
const PANEL_SINGLE = { ios: ['photo', 'camera', 'location', 'fav', 'card', 'file', 'music'], android: ['album', 'camera', 'location', 'fav', 'card', 'file', 'music'] }; // rule plusPanelSingle (文件传输助手)
const EMOJI_TAB_LABEL = { search: '搜索表情', emoji: '所有表情', fav: '收藏的表情', capture: '拍摄表情' };
function quoteText(m) {
  return { voice: `[语音] ${m.seconds || 3}"`, sticker: '[动画表情]', image: '[图片]', link: `[链接] ${m.title || ''}`, miniprogram: `[小程序] ${m.title || ''}`, ...XKIND_PREVIEW(m) }[m.kind] ?? (m.text || '');
}
function recallMessage(m) {
  if (m.kind === 'recall') return;
  m.recalled = { kind: m.kind, text: m.text }; m.kind = 'recall';
}
function inputTap(w, t, kind, id, log) {
  const c = chat(w, t.chat);
  const android = String(w.version).startsWith('android');
  if (kind === 'reedit') {
    const m = c.messages.find((x) => String(x.id) === id); if (!m) throw new Error(`no message ${id}`);
    t.draft = { ...(t.draft || {}), text: m.recalled?.text || m.text || '' }; t.inputMode = null; t.panel = null;
    log(`点「重新编辑」：「${t.draft.text}」回到输入框（未在真机上点过）`, 'reedit'); return;
  }
  if (kind === 'input') {
    if (id === 'voice') { t.inputMode = 'voice'; t.panel = null; log('点语音图标：输入框换成「按住 说话」，图标变成键盘', 'voiceHold'); return; }
    if (id === 'keyboard') { const rule = t.panel === 'emoji' ? 'emojiPanel' : t.panel === 'plus' ? 'plusPanel' : 'voiceHold'; t.inputMode = null; t.panel = null; log('点键盘图标：收起，回到输入框', rule); return; }
    if (id === 'emoji') { t.inputMode = null; t.panel = 'emoji'; t.panelTab = w.emojiTab || 'emoji'; t.panelPage = undefined; log(`点表情图标：下方打开表情面板（${EMOJI_TAB_LABEL[t.panelTab]}，上次用的那一页），图标变成键盘`, 'emojiPanel'); return; }
    if (id === 'plus') { const single = c.kind !== 'group'; t.inputMode = null; t.panel = 'plus'; t.panelPage = 1; t.panelTab = undefined; log(`点 +：下方打开功能面板（${(single ? PANEL_SINGLE[android ? 'android' : 'ios'] : PANEL_TILES[android ? 'android' : 'ios'][0]).map((k) => PANEL_TILE_LABEL[k]).join(' ')}${single ? '，只有一页' : ''}）`, single ? 'plusPanelSingle' : 'plusPanel'); return; }
    if (id === 'hold' && !t.recording) { t.recording = true; log('按住「按住 说话」：屏幕变暗，绿色气泡里是声波，「松手 发语音」，下方「取消」和「滑到这里 转文字」', 'voiceRecording'); return; }
    if (id === 'cancel') { t.recording = false; log(`滑到「取消」再松手：这段语音不发${android ? '（滑上去时气泡变红，「松手 取消」）' : ''}`, 'voiceRecording'); return; }
    if (id === 'totext') { t.recording = false; log('滑到「转文字」：转成文字（没有建模，这里当作取消）', 'voiceRecording'); return; }
    if (id === 'hold' || id === 'release') {
      t.recording = false;
      const secs = 3;
      c.messages.push({ id: `u${c.messages.length}`, from: 'me', kind: 'voice', seconds: secs, at: w.now });
      c.readAt = w.now; c.lastUserActionAt = w.now;
      log(`按住说话再松手：发出一条 ${secs}" 语音（按住时屏幕变暗，绿色气泡显示声波，「松手 发语音」）`, 'voiceHold'); return;
    }
    if (id === 'quote-close') { if (t.draft) t.draft.quote = null; log('点 ⓧ：去掉引用', 'quoteReply'); return; }
    if (id === 'send') {
      const text = t.draft?.text; if (!text) { log('输入框是空的：没有「发送」', 'sendButton'); return; }
      return; // handled in act(): it becomes a user-message
    }
    if (id === 'field') { t.panel = null; t.inputMode = null; log('点输入框：弹出键盘（键盘没有建模）'); return; }
    if (id === 'at') { t.draft = { ...(t.draft || {}), text: `${t.draft?.text || ''}@` }; w.sheet = { kind: 'at-picker', members: groupMemberList(w, c).filter((m) => !m.me), simId: 'at:close' }; log('输入 @：弹出「选择提醒的人」', 'atPicker'); return; }
  }
  if (kind === 'panel') {
    if (id === 'page1' || id === 'page2') { t.panelPage = Number(id.slice(4)); log(`功能面板翻到第 ${t.panelPage} 页`, 'plusPanel'); return; }
    if (id.startsWith('tab-')) {
      const tab = id.slice(4);
      if (tab === 'emoji' || tab === 'fav' || tab === 'capture') { t.panelTab = tab; w.emojiTab = tab; log(`表情面板：切到「${EMOJI_TAB_LABEL[tab]}」`, 'emojiPanel'); return; }
      log(`表情面板：「${EMOJI_TAB_LABEL[tab] || tab}」（没有建模）`, 'emojiPanel'); return;
    }
    if (id === 'sticker-dice') {
      c.messages.push({ id: `u${c.messages.length}`, from: 'me', kind: 'sticker', sticker: 'dice-5', at: w.now });
      c.readAt = w.now; c.lastUserActionAt = w.now;
      log('点收藏里的骰子：直接发出，没有气泡（点数随机，这里画的是 5 点）', 'stickerMessage'); return;
    }
    if (PAYMENT_TILES.has(id)) throw new Error(`「${PANEL_TILE_LABEL[id]}」 is a payment tile: the simulator never opens it`);
    log(`点「${PANEL_TILE_LABEL[id] || id}」（之后的页面没有建模）`, 'plusPanel'); return;
  }
  log(`点 ${kind}:${id}（没有建模）`);
}
function inputTargets(w, s) {
  if (s.menu && s.menuMode !== 'keyboard') return [];
  const android = String(w.version).startsWith('android');
  const out = [];
  if (s.voiceRecording) return [{ id: 'input:release', label: '松手 发语音' }, { id: 'input:cancel', label: '滑到「取消」' }, { id: 'input:totext', label: '滑到「转文字」' }];
  out.push(s.inputMode === 'voice' ? { id: 'input:keyboard', label: '键盘图标（回到输入框）' } : { id: 'input:voice', label: '语音图标（按住说话）' });
  if (s.inputMode === 'voice') out.push({ id: 'input:hold', label: '按住 说话（松手发出语音）' });
  out.push(s.panel === 'emoji' ? { id: 'input:keyboard', label: '键盘图标（收起表情面板）' } : { id: 'input:emoji', label: '表情图标' });
  if (android && s.input?.text) out.push({ id: 'input:send', label: '发送' });
  else out.push(s.panel === 'plus' ? { id: 'input:keyboard', label: '收起功能面板' } : { id: 'input:plus', label: '+（功能面板）' });
  if (s.input?.quote) out.push({ id: 'input:quote-close', label: '去掉引用 ⓧ' });
  if (s.panel === 'plus') {
    const page = s.panelPage === 2 ? 2 : 1;
    if (s.panelSet === 'single') out.push(...PANEL_SINGLE[android ? 'android' : 'ios'].map((k) => ({ id: `panel:${k}`, label: PANEL_TILE_LABEL[k] })));
    else out.push(...PANEL_TILES[android ? 'android' : 'ios'][page - 1].filter((k) => !PAYMENT_TILES.has(k)).map((k) => ({ id: `panel:${k}`, label: PANEL_TILE_LABEL[k] })), { id: `panel:page${page === 1 ? 2 : 1}`, label: `翻到第 ${page === 1 ? 2 : 1} 页` });
  }
  if (s.panel === 'emoji') {
    out.push(...['search', 'emoji', 'fav', 'capture'].map((k) => ({ id: `panel:tab-${k}`, label: EMOJI_TAB_LABEL[k] })));
    if (s.panelTab === 'fav' && !android) out.push({ id: 'panel:sticker-dice', label: '发送骰子' });
  }
  if (!android && s.groupInfo && !s.panel && s.inputMode !== 'voice') out.push({ id: 'input:at', label: '输入 @（选择提醒的人）' });
  return out;
}

export function targets(w) {
  const s = view(w);
  const hot = (s.hotspots || []).map((h) => ({ id: h.target, label: h.label || h.target }));
  if (s.sheet) {
    const sh = s.sheet;
    if (sh.kind === 'subscribe-auth') return [...sh.items.map((x, i) => ({ id: `switch:${i}`, label: `${x.on ? '关闭' : '打开'}「${x.title}」` })), { id: 'sheet:keep', label: '总是保持以上选择' }, { id: 'sheet:deny', label: '拒绝' }, { id: 'sheet:allow', label: sh.items.some((x) => x.on) ? '允许' : '允许（灰）' }];
    if (sh.kind === 'privacy') return [{ id: 'sheet:deny', label: '拒绝' }, { id: 'sheet:allow', label: '同意' }];
    if (sh.kind === 'mp-location') return [{ id: 'sheet:deny', label: '拒绝' }, { id: 'sheet:allow', label: '允许' }];
    if (sh.kind === 'share-confirm') return [{ id: 'sheet:cancel', label: '取消' }, { id: 'sheet:send', label: '发送' }];
    if (sh.kind === 'share-image') return [{ id: 'sheet:cancel', label: '关闭' }];
    if (sh.kind === 'at-picker') return [...sh.members.map((m, i) => ({ id: `at:${i}`, label: `提醒 ${m.name}` })), { id: 'at:close', label: '收起' }];
    if (sh.kind === 'web-menu') return [...Object.entries(WEB_TILE_LABEL).map(([k, l]) => ({ id: `web:${k}`, label: l })), { id: 'sheet:cancel', label: '取消' }];
    if (sh.kind === 'image-actions') return [...['send', 'fav', 'search', 'save'].map((k) => ({ id: `image:${k}`, label: { send: '发送给朋友', fav: '收藏', search: '搜一搜', save: '保存图片' }[k] })), ...(sh.code ? [{ id: 'image:code', label: `${sh.code.name} · 公众号二维码` }] : []), { id: 'sheet:cancel', label: '取消' }];
    if (sh.kind === 'actions' && sh.section) return [...sh.items.map((x) => ({ id: x.simId, label: x.text })), { id: sh.section.simId, label: `${sh.section.label}：${sh.section.name}` }, { id: 'sheet:cancel', label: '取消' }];
    if (sh.kind === 'actions') return [...sh.items.map((x) => ({ id: x.simId, label: x.text })), { id: 'sheet:cancel', label: '取消' }];
    if (sh.kind === 'article-menu') return [{ id: 'artmenu:account', label: `公众号「${sh.account?.name || ''}」` }, ...Object.entries(ARTICLE_TILE_LABEL).filter(([k]) => k !== 'account' && (String(w.version).startsWith('android') ? !['browser', 'later', 'history'].includes(k) : !['chrome', 'dots', 'saveimg'].includes(k))).map(([k, l]) => ({ id: `artmenu:${k}`, label: l })), { id: 'sheet:cancel', label: '取消' }];
    if (sh.kind === 'capsule-menu') return [...['settings', 'mine', 'share', 'fav', 'link'].map((k) => ({ id: `mpmenu:${k}`, label: MP_TILE_LABEL[k] })), { id: sh.simId || 'sheet:cancel', label: '取消' }];
    return [{ id: sh.simId, label: sh.button }];
  }
  if (s.alert) return (s.alert.buttons || [{ text: s.alert.button || '知道了', simId: 'alert:ok' }]).map((b, i) => ({ id: b.simId || `alert:${i}`, label: b.text }));
  const ban = s.msgBanner ? [{ id: s.msgBanner.simId, label: `点顶部横幅「${s.msgBanner.name}」` }] : [];
  if (ban.length) return [...ban, ...targetsNoBanner(w, s, hot)];
  return targetsNoBanner(w, s, hot);
}
function targetsNoBanner(w, s, hot) {
  if (s.screen === 'webview' && s.halfChat) return [{ id: 'halfchat:close', label: '半屏会话 ×' }, { id: 'halfchat:full', label: '全屏' }];
  if (s.screen === 'webview') return [{ id: 'web:close', label: '关闭网页' }, ...(String(w.version).startsWith('android') ? [] : [{ id: 'web:more', label: '···' }]), ...hot];
  if (s.screen === 'image-viewer') return s.spinnerToast ? [{ id: 'image:continue', label: '等待' }] : [{ id: 'image:close', label: '关闭图片' }, ...(String(w.version).startsWith('android') ? [{ id: 'image:longpress', label: '长按图片' }] : [])];
  if (s.screen === 'service-profile' && s.spinnerToast) return [{ id: 'profile:continue', label: '等待' }];
  if (s.screen === 'service-profile') return [{ id: 'nav:back', label: '返回' }, { id: 'nav:more', label: '···' }, ...(s.followed ? [] : [{ id: 'profile:follow', label: s.accountType === 'subscription' ? '关注公众号' : '关注服务号' }]),
    ...(s.followed || s.accountType === 'subscription' ? [{ id: 'profile:chat', label: '私信' }] : []), ...(s.shop ? [{ id: 'profile:shop', label: `${s.shop.name || '小店'} 进店` }] : []), ...(s.channel ? [{ id: 'profile:channel', label: `视频号: ${s.channel}` }] : []), ...(s.pinned ? [{ id: 'profile:pinned', label: '置顶' }] : [])];
  if (s.screen === 'service-settings') return [{ id: 'nav:back', label: '返回' }, ...s.groups.flatMap((g) => g.rows.filter((r) => r.simId).map((r) => ({ id: r.simId, label: `${r.switch ? '关闭' : '打开'}「${r.title}」` })))];
  if (s.screen === 'folded-chats') return [{ id: 'nav:back', label: '返回' }, ...s.chats.map((c) => ({ id: c.simId, label: c.name }))];
  if (s.screen === 'group-create') return [{ id: 'nav:back', label: '取消' }, { id: 'gcreate:f2f', label: '面对面建群' }, { id: 'gcreate:existing', label: '选择一个已有的群' }];
  if (s.screen === 'f2f') return s.stage === 'matched' ? [{ id: 'nav:back', label: '关闭' }, { id: 'f2f:enter', label: '进入该群' }] : [{ id: 'nav:back', label: '关闭' }, ...'1234567890'.split('').map((d) => ({ id: `f2f:${d}`, label: d })), { id: 'f2f:del', label: '删除' }];
  if (s.screen === 'group-notice-edit') return [{ id: 'notice:cancel', label: '取消' }, { id: 'notice:done', label: '完成' }];
  if (s.screen === 'channels') return [{ id: 'nav:back', label: '返回' }];
  if (s.screen === 'group-info') return [{ id: 'nav:back', label: '返回' }, { id: 'gi:mute', label: `${s.muted ? '关闭' : '打开'}「消息免打扰」` }, ...(s.muted ? [{ id: 'gi:fold', label: `${s.folded ? '关闭' : '打开'}「折叠该聊天」` }] : []), { id: 'gi:pin', label: `${s.pinned ? '关闭' : '打开'}「置顶聊天」` }, { id: 'gi:save', label: `${s.saved ? '关闭' : '打开'}「保存到通讯录」` }, { id: 'gi:shownames', label: `${s.showNames === false ? '打开' : '关闭'}「显示群成员昵称」` }, { id: 'gi:name', label: '群聊名称' }, { id: 'gi:notice', label: '群公告' }, { id: 'gi:add', label: '+ 添加成员' }];
  if (s.screen === 'article') return [{ id: 'nav:back', label: '返回' }, { id: 'nav:more', label: '···' }, ...[['like', '赞'], ['share', '分享'], ['heart', '推荐'], ['comment', '留言']].map(([k, l]) => ({ id: `article:${k}`, label: l }))];
  if (s.screen === 'moments' && s.menu != null) return [{ id: `moments:like:${s.menu}`, label: s.posts[s.menu]?.liked ? '取消' : '赞' }, { id: `moments:comment:${s.menu}`, label: '评论' }, { id: 'moments:menu:close', label: '点别处收起' }];
  if (s.screen === 'moments') return [{ id: 'nav:back', label: '返回' }, { id: 'moments:camera', label: '相机' }, ...s.posts.map((p, i) => ({ id: `moments:more:${i}`, label: `「${p.name}」的 ··` }))];
  if (s.screen === 'search') return [{ id: 'nav:back', label: '返回' }, ...(s.query ? [{ id: 'search:clear', label: '清空' }, ...s.sections.flatMap((sec) => sec.rows.map((r) => ({ id: `search:open:${r.name}`, label: `${sec.title}：${r.name}` }))), { id: 'search:web:0', label: `搜一搜「${s.query}」` }] : (s.recent || []).map((r, i) => ({ id: `search:recent:${i}`, label: `最近在搜：${r}` })))];
  if (s.screen === 'chat-record') return [{ id: 'nav:back', label: '返回' }, ...s.items.map((x, i) => ({ id: x.simId, label: `${x.sender} 的第 ${i + 1} 条` }))];
  if (s.screen === 'share-picker') return [{ id: 'picker:close', label: '关闭' }, ...s.chats.map((c) => ({ id: c.simId, label: c.name }))];
  if (s.screen === 'service-notifications') return [{ id: 'nav:back', label: '返回' }, ...s.items.filter((x) => x.simId).map((x) => ({ id: x.simId, label: x.type === 'line' ? `查看：${x.text}` : `查看详情：${x.title}` }))];
  if (s.screen === 'chat-list') {
    const held = s.chats.find((c) => c.pressed || c.swipe);
    if (s.plusMenu) return [['group', '发起群聊'], ['add', '添加朋友'], ['scan', '扫一扫'], ['pay', '收付款']].map(([k, l]) => ({ id: `plus:${k}`, label: l })).concat([{ id: 'plus:close', label: '收起' }]);
    if (held) return [...(s.popup?.items || held.swipe?.items || (held.swipe?.confirm ? [held.swipe.confirm] : [])).map((x) => ({ id: x.simId, label: x.text })), { id: 'rowmenu:close', label: '收起' }];
    const holdable = new Set(w.chats.filter((c) => !['service', 'subscription', 'kf'].includes(c.kind) || c.pinned).map((c) => `chat:${c.id}`));
    return [...s.chats.map((c) => ({ id: c.simId, label: c.name })),
      ...s.chats.filter((c) => holdable.has(c.simId)).map((c) => ({ id: `hold:${c.simId.slice(5)}`, label: `${String(w.version).startsWith('android') ? '长按' : '左滑'}「${c.name}」` })),
      { id: 'drawer:open', label: '下拉：「最近」' }, { id: 'search:open', label: '搜索' }, { id: 'plus:open', label: '右上角 +' }, ...[['chats', '微信'], ['contacts', '通讯录'], ['discover', '发现'], ['me', '我']].filter(([k]) => (k === 'chats' ? 'chat-list' : k) !== s.screen).map(([k, l]) => ({ id: `tab:${k}`, label: `底部「${l}」` }))];
  }
  if (['discover', 'contacts', 'me'].includes(s.screen)) return [...(s.screen === 'contacts' ? [] : [{ id: `${s.screen}:moments`, label: '朋友圈' }]), ...(s.screen === 'discover' ? [{ id: 'discover:channels', label: '视频号' }] : []), ...[['chats', '微信'], ['contacts', '通讯录'], ['discover', '发现'], ['me', '我']].filter(([k]) => (k === 'chats' ? 'chat-list' : k) !== s.screen).map(([k, l]) => ({ id: `tab:${k}`, label: `底部「${l}」` }))]; // rule tabSwitch
  if (s.screen === 'recent-drawer') {
    const all = s.apps || (s.sections || []).flatMap((x) => x.apps || []);
    const held = all.find((a) => a.held);
    if (held) return [{ id: 'drop:mine', label: `把「${held.name}」拖到「添加为我的小程序」` }, { id: 'drop:delete', label: `把「${held.name}」拖到「删除」` }, { id: 'drop:cancel', label: '松手放回' }];
    return [{ id: 'drawer:close', label: '收起（点底部「微信」）' }, ...all.map((a) => ({ id: a.simId, label: `打开「${a.name}」` })),
      ...all.filter((a) => a.simId?.startsWith('recent:')).map((a) => ({ id: `recenthold:${a.simId.slice(7)}`, label: `长按「${a.name}」` }))];
  }
  if (s.screen === 'mp-settings' && s.page === 'template') return [{ id: 'nav:back', label: '返回' }, ...TPL_CHOICE.map((l, i) => ({ id: `mpset:choice:${i}`, label: `${l}${s.choice === i ? '（已选）' : ''}` }))];
  if (s.screen === 'mp-settings') return [{ id: 'nav:back', label: '返回' }, ...(s.page === 'notify' ? [{ id: 'mpset:receive', label: `${s.receive ? '关闭' : '打开'}「接收通知」` }, ...(s.receive ? s.templates.map((x) => ({ id: x.simId, label: `「${x.title}」${x.value}` })) : [])] : [{ id: 'mpset:subscribe', label: '订阅消息' }])];
  if (s.screen === 'oa-folder') return [{ id: 'nav:back', label: '返回' }, { id: 'nav:person', label: '我的公众号页' }, ...(s.noticePill ? [{ id: 'oa:dm', label: s.noticePill.text }] : []), ...(s.groups ? s.groups.map((g) => ({ id: g.simId, label: g.cover.title })) : s.card ? [{ id: s.card.simId, label: s.card.title }] : [])];
  if (s.screen === 'oa-messages') return [{ id: 'nav:back', label: '返回' }, ...s.tabs.map((x, i) => ({ id: `oamsg:tab:${i}`, label: x })).filter((_, i) => i !== s.active)];
  if (s.screen === 'oa-me') return [{ id: 'nav:back', label: '返回' }, { id: 'oame:following', label: '我关注的公众号' }, { id: 'oame:notify', label: '通知' }];
  if (s.screen === 'oa-following') return [{ id: 'nav:back', label: '返回' }, { id: 'oafollow:tab0', label: '最近更新' }, { id: 'oafollow:tab1', label: '最近关注' }, ...s.accounts.map((x) => ({ id: x.simId, label: x.name }))];
  if (s.screen === 'chat-info') return [{ id: 'nav:back', label: '返回' }, { id: 'chatinfo:pin', label: s.pinned ? '置顶聊天：关' : '置顶聊天：开' }];
  if (s.screen === 'kf-folder') return [{ id: 'nav:back', label: '返回' }, ...s.chats.map((c) => ({ id: c.simId, label: c.name }))];
  if (s.screen === 'service-folder') return [{ id: 'nav:back', label: '返回' }, ...(s.read ? [{ id: 'notices:list', label: '通知' }] : s.notices.map((n) => ({ id: n.simId, label: `${n.account}: ${n.title}` })))];
  if (s.screen === 'miniprogram' && s.nicknameStrip) return [{ id: 'mp:nickname', label: `用微信昵称「${s.nicknameStrip.name}」` }, { id: 'nav:back', label: '收起键盘' }];
  if (s.screen === 'miniprogram') return s.splash || s.loading ? [{ id: 'mp:continue', label: '等待加载完成' }, { id: 'capsule:close', label: '关闭' }] : [...(s.back ? [{ id: 'mp:back', label: '返回' }] : !s.customNav ? [{ id: 'mp:home', label: '回到首页' }] : []), ...hot, { id: 'capsule:more', label: '···' }, { id: 'capsule:close', label: '关闭' }];
  if (s.screen === 'chat' && s.msgMenu) return [...s.msgMenu.items.map((x) => ({ id: `msgact:${MSG_ACT[x] || x}`, label: x })), { id: 'msgact:close', label: '收起' }];
  if (s.screen === 'chat' && s.multiSelect) return [{ id: 'ms:cancel', label: '取消' }, ...(s.multiSelect.selected.length ? [{ id: 'ms:forward', label: '转发' }] : []), ...s.messages.map((m, i) => (m.simId ? { id: `ms:toggle:${i}`, label: `勾选 / 取消勾选第 ${i + 1} 行` } : null)).filter(Boolean)]; // rule multiSelect
  if (s.screen === 'chat') return [...chatTargets(s), ...inputTargets(w, s),
    ...s.messages.filter((m) => m.type === 'voice' && m.simId).map((m) => ({ id: m.simId, label: `播放 ${m.seconds}" 语音` })),
    ...s.messages.filter((m) => m.type === 'recall' && !m.sender && m.reedit !== false && m.simId).map((m) => ({ id: `reedit:${m.simId.slice(4)}`, label: '重新编辑' })),
    ...s.messages.filter((m) => ['text', 'link', 'voice', 'sticker', ...XKINDS].includes(m.type) && m.simId).map((m) => ({ id: `msghold:${m.simId.slice(4)}`, label: `长按「${(m.type === 'voice' ? `${m.seconds}" 语音` : m.type === 'sticker' ? '表情' : XKINDS.has(m.type) ? XKIND_PREVIEW(m)[m.type] : m.title || m.text || '').slice(0, 12)}」` }))];
  return [];
}
const MSG_ACT = { 复制: 'copy', 转发: 'forward', 收藏: 'fav', 删除: 'delete', 撤回: 'recall', 多选: 'multi', 引用: 'quote', 提醒: 'remind', 连续朗读: 'read', 翻译: 'translate', 搜一搜: 'search' };
function chatTargets(s) {
  return [{ id: 'nav:back', label: '返回' }, ...((s.right || []).includes('person') ? [{ id: 'nav:person', label: '资料页' }] : []), ...(s.chatInfo ? [{ id: 'nav:more', label: '···（聊天详情）' }] : []), ...(s.groupInfo ? [{ id: 'nav:more', label: '···（聊天信息）' }] : []), ...(s.newMessages ? [{ id: 'pill:new-messages', label: '点「N条新消息」' }] : []), ...(s.typing || s.pendingReplies ? [{ id: 'wait:replies', label: '等对方回复' }] : []), ...(s.submenu != null ? [...s.menu[s.submenu].sub.map((m, i) => ({ id: `submenu:${i}`, label: `子菜单「${m.title}」` })), { id: 'submenu:close', label: '收起子菜单' }] : s.menu && s.menuMode !== 'keyboard' ? [...s.menu.map((m, i) => ({ id: `menu:${i}`, label: `菜单「${m.title}」` })), { id: 'menu:keyboard', label: '切换到输入框' }] : s.menu ? [{ id: 'menu:toggle', label: '切回菜单' }] : []), ...s.messages.filter((m) => ['link', 'miniprogram', 'template', 'image', ...XKINDS].includes(m.type)).map((m) => ({ id: m.simId, label: m.title || m.text || XKIND_PREVIEW(m)[m.type] || '图片' })), ...s.messages.flatMap((m) => (m.menu || []).map((o) => ({ id: o.simId, label: `${o.prefix ?? '选：'}${o.text}` })))];
}
