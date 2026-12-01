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

export const RULES = {
  listOrder: { source: 'verified', note: 'Pinned first, then by latest message time.' },
  titleCount: { source: 'verified', note: '微信 (N) counts unread messages in unmuted chats only.' },
  mutedDot: { source: 'verified', note: 'Muted chats show a dot instead of a count.' },
  serviceFolder: { source: 'verified', note: 'Service accounts have no row of their own; they live in the 「服务号」 entry.' },
  serviceNoticeLifts: { source: 'verified', note: 'A template notice moves 「服务号」 up with [N条通知] and a dot; the title count does not change.' },
  serviceFreeformSilent: { source: 'verified', note: 'Customer-service / free-form messages from a service account do not change the list.' },
  serviceFolderClears: { source: 'verified', note: 'Opening 「服务号」 clears its dot and [N条通知]; the preview keeps the last notice title (iOS 8.0.80, 2026-12-01).' },
  noticeOpensChat: { source: 'verified', note: 'Tapping a notice card inside 「服务号」 opens that account chat.' },
  followSheet: { source: 'verified', note: 'Following shows 「公众号消息将用小红点提醒」.' },
  kfWindow: { source: 'doc', note: 'Customer-service messages: a user message opens 48 h for 5 messages; follow, scan or a click/scan menu tap opens 1 min for 3. Menu taps never open the 48 h window.' },
  subscribeOnce: { source: 'doc', note: 'One-time subscription: each user authorisation allows exactly one message, no expiry.' },
  subscriptionWhere: { source: 'doc', note: 'Subscription notices go into the account for followers, into 「服务通知」 for non-followers.' },
  mpSubscribe: { source: 'doc', note: 'Mini-program subscribe messages land in 「服务通知」; 查看详情 opens the mini program.' },
  templateAllowed: { source: 'doc', note: 'Template messages: certified service accounts only, user-triggered service notices only; no marketing, promotion, red packets or coupons.' },
  serviceNotificationsCount: { source: 'verified', note: '「服务通知」 shows a red count and adds to 微信 (N) (Android 8.0.79, 2026-12-01).' },
  mpCardOpens: { source: 'verified', note: 'Tapping a mini-program card in a chat shows the launch splash (icon + name + capsule), then the page with the capsule (··· and ⦿) and a home button (iOS 8.0.80).' },
  mpCapsuleClose: { source: 'verified', note: 'The capsule ⦿ closes the mini program and returns to the chat it was opened from.' },
  mpCapsuleMenu: { source: 'verified', note: 'The capsule ··· opens a sheet: mini program name and company, 转发给朋友 / 分享到朋友圈 / 星标 / 收藏 / 添加到我的小程序 / 添加到桌面 / 浮窗 / 设置 / 反馈与投诉 / 重新进入小程序 / 复制链接 / 翻译, 取消.' },
  oaFolder: { source: 'verified', note: 'Subscription-account content lives in the 「公众号」 entry, red [N条通知] prefix and dot, no count.' },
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
    chats: (seed.chats || []).map((c, i) => ({
      id: c.id || `c${i}`,
      kind: c.kind || 'person', // person | group | file-helper | service | subscription
      name: c.name,
      avatar: c.avatar,
      pinned: !!c.pinned,
      muted: !!c.muted,
      tag: c.tag,
      members: c.members,
      followed: c.kind === 'service' || c.kind === 'subscription' ? c.followed !== false : undefined,
      lastUserActionAt: c.lastUserActionAt ? Date.parse(c.lastUserActionAt) : now - 1 * H,
      readAt: c.readAt ? Date.parse(c.readAt) : now,
      messages: (c.messages || []).map((m, j) => ({ id: m.id || `m${i}_${j}`, ...m, at: Date.parse(m.at || seed.now || '2026-12-01T09:00:00+08:00') })),
    })),
    notices: (seed.notices || []).map((n, i) => ({ id: n.id || `n${i}`, read: false, ...n, at: Date.parse(n.at || seed.now) })),
    oaItems: (seed.oaItems || []).map((n, i) => ({ id: n.id || `oa${i}`, read: false, ...n, at: Date.parse(n.at || seed.now) })),
    serviceFeedPreview: seed.serviceFeedPreview || '',
    serviceFeed: seed.serviceFeed || [
      { title: '周末去哪儿：城市漫游路线', author: '城市漫游', likes: '1.2万', image: 'mountain-mist', authorAvatar: 'hiker' },
      { title: '一杯拿铁的 5 种拉花', author: '咖啡日记', likes: '856', image: 'latte', authorAvatar: 'woman-cafe-selfie' },
      { title: '秋天的颜色', author: '小林看世界', likes: '342', image: 'maple', authorAvatar: 'photographer' },
      { title: '今晚的星空', author: '夜行者', likes: '2.1万', image: 'starry-tent', authorAvatar: 'man-mountain-back' },
    ],
    serviceNotifications: (seed.serviceNotifications || []).map((n, i) => ({ id: n.id || `sn${i}`, read: false, ...n, at: Date.parse(n.at || seed.now) })),
    pages: seed.pages || {},
    stack: [{ screen: 'chat-list' }],
    sheet: null,
    log: [],
  };
}

const clone = (w) => structuredClone(w);
const top = (w) => w.stack[w.stack.length - 1];
const chat = (w, id) => w.chats.find((c) => c.id === id);

function unreadOf(w, c) {
  return c.messages.filter((m) => m.from !== 'me' && m.at > c.readAt && m.kind !== 'system').length;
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

function previewOf(m, c) {
  const who = c.kind === 'group' && m.from && m.from !== 'me' ? `${m.from}: ` : '';
  const body = {
    text: m.text,
    kf: m.text,
    link: `[链接] ${m.title || ''}`,
    miniprogram: `[小程序] ${m.title || ''}`,
    image: '[图片]',
    template: m.title,
  }[m.kind || 'text'] ?? m.text ?? '';
  return who + body;
}

// ---------- derived views (scene JSON for the renderer) ----------

// A group with no avatar shows its members' photos, like the real client.
function groupMembers(c) {
  const names = [...new Set(c.messages.map((m) => m.from).filter((f) => f && f !== 'me'))];
  while (names.length < Math.min(9, Math.max(4, names.length))) names.push(`${c.name}#${names.length}`);
  return names.slice(0, 9);
}

export function listScene(w) {
  const rows = [];
  let total = 0;
  for (const c of w.chats) {
    if (c.kind === 'service' || c.kind === 'subscription') continue; // folded (rule serviceFolder / oaFolder)
    const last = c.messages[c.messages.length - 1];
    const unread = unreadOf(w, c);
    if (!c.muted) total += unread;
    rows.push({
      id: c.id, at: last?.at || 0, pinned: c.pinned,
      row: {
        simId: `chat:${c.id}`, name: c.name, avatar: c.avatar || (c.kind === 'group' ? { group: groupMembers(c) } : undefined), tag: c.tag, pinned: c.pinned, muted: c.muted,
        preview: last ? previewOf(last, c) : '', time: fmtTime(w, last?.at),
        unread: c.muted ? undefined : unread || undefined, dot: c.muted && unread > 0,
        mention: last?.mention && unread > 0 ? true : undefined,
      },
    });
  }
  if (w.chats.some((c) => c.kind === 'service' && c.followed)) {
    const unreadN = w.notices.filter((n) => !n.read && !n.folderSeen);
    const last = [...w.notices].sort((a, b) => b.at - a.at)[0];
    rows.push({
      id: 'service-folder', at: last?.at || 0,
      row: {
        simId: 'folder:service', name: '服务号', avatar: 'service-folder',
        notice: unreadN.length ? `[${unreadN.length}条通知]` : undefined,
        preview: last ? `${chat(w, last.account)?.name}: ${last.title}` : w.serviceFeedPreview,
        time: fmtTime(w, last?.at), dot: unreadN.length > 0,
      },
    });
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
  if (w.oaItems.length) {
    const unreadN = w.oaItems.filter((n) => !n.read);
    const last = [...w.oaItems].sort((a, b) => b.at - a.at)[0];
    rows.push({
      id: 'oa-folder', at: last.at,
      row: {
        simId: 'folder:oa', name: '公众号', avatar: 'oa-folder',
        notice: unreadN.length ? `[${unreadN.length}条通知]` : undefined,
        preview: `${last.source}: ${last.title}`, time: fmtTime(w, last.at), dot: unreadN.length > 0,
      },
    });
  }
  rows.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.at - a.at);
  return {
    screen: 'chat-list', version: w.version, device: w.device,
    statusBar: { time: fmtTime(w, w.now) },
    unreadTotal: total,
    chats: rows.map((r) => r.row),
  };
}

export function serviceFolderScene(w) {
  const unread = w.notices.filter((n) => !n.read);
  const latest = [...w.notices].sort((a, b) => b.at - a.at)[0];
  return {
    screen: 'service-folder', version: w.version, device: w.device,
    statusBar: { time: fmtTime(w, w.now) },
    notices: latest ? [{
      simId: `notice:${latest.id}`, account: chat(w, latest.account)?.name, avatar: chat(w, latest.account)?.avatar,
      title: latest.title, rows: latest.fields || [], time: relTime(w, latest.at),
    }] : [],
    noticeCount: unread.length || (latest ? 1 : 0),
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

export function chatScene(w, id) {
  const c = chat(w, id);
  const msgs = [...c.messages];
  if (c.kind === 'service') for (const n of w.notices.filter((n) => n.account === id)) msgs.push({ id: n.id, kind: 'template', at: n.at, title: n.title, fields: n.fields, link: n.link });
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
    input: { placeholder: '可按住 转文字' },
    messages: out,
  };
}

// One stored message in the renderer's message schema (references/scene-schema.md).
function toRendered(w, c, m) {
  const simId = `msg:${m.id}`;
  if (m.kind === 'template') return { type: 'template', simId, title: m.title, rows: m.fields || [], action: '查看详情' };
  const mine = m.from === 'me';
  const sender = c.kind === 'group' && !mine ? m.from : m.kind === 'kf' ? m.agent : undefined;
  const avatar = mine ? (w.me.avatar || 'auto') : m.avatar || (c.kind === 'group' ? `auto` : c.avatar);
  const base = { simId, from: mine ? 'me' : 'them', avatar: avatar === 'auto' ? undefined : avatar, sender, seed: m.from };
  if (m.kind === 'link') return { ...base, type: 'link', title: m.title, desc: m.desc, thumb: m.thumb, source: m.source };
  if (m.kind === 'miniprogram') return { ...base, type: 'miniprogram', appName: m.appName, appIcon: m.appIcon, title: m.title, cover: m.cover || { page: { tag: '页面', text: m.desc || m.title } } };
  if (m.kind === 'image') return { ...base, type: 'text', text: '[图片]' };
  return { ...base, type: 'text', text: m.text || '' };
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
    : t.screen === 'chat' ? chatScene(w, t.chat)
    : t.screen === 'webview' ? { screen: 'webview', url: t.url, title: t.title, version: w.version, device: w.device }
    : t.screen === 'miniprogram' ? { screen: 'miniprogram', splash: !!t.splash, appName: t.appName, appIcon: t.appIcon, title: t.title || t.appName, content: (w.pages || {})[t.appName] ?? placeholderPage(t), version: w.version, device: w.device, statusBar: { time: fmtTime(w, w.now) } }
    : { screen: t.screen };
  if (w.sheet) scene.sheet = w.sheet;
  return scene;
}

// ---------- actions ----------
// User actions: {type:'tap', target:'chat:c1'|'folder:service'|'notice:n1'|'msg:m3'|'sheet:ok'}, {type:'back'}
// World events: {type:'receive', chat, message}, {type:'notice', account, title, fields, link},
//               {type:'kf', account, text}, {type:'follow', account}, {type:'advance', hours}

export function act(w0, a) {
  const w = clone(w0);
  const t = top(w);
  const log = (text, rule) => w.log.push({ at: w.now, text, rule, source: rule ? RULES[rule].source : undefined });

  switch (a.type) {
    case 'back':
      if (w.sheet) { w.sheet = null; log('关闭半屏'); break; }
      if (w.stack.length > 1) { w.stack.pop(); log('返回'); }
      break;

    case 'tap': {
      const [kind, id] = String(a.target).split(':');
      if (kind === 'nav' && id === 'back') return act(w0, { type: 'back' });
      if (w.sheet) { if (kind === 'sheet') { w.sheet = null; log('关闭半屏'); } break; }
      if (kind === 'chat') {
        const c = chat(w, id); if (!c) throw new Error(`no chat ${id}`);
        c.readAt = w.now; c.lastUserActionAt = w.now;
        w.stack.push({ screen: 'chat', chat: id }); log(`打开会话「${c.name}」`);
      } else if (kind === 'folder' && id === 'service') {
        for (const n of w.notices) n.folderSeen = true;
        w.stack.push({ screen: 'service-folder' }); log('打开「服务号」入口，红点和 [N条通知] 清除', 'serviceFolderClears');
      } else if (kind === 'folder' && id === 'oa') {
        for (const n of w.oaItems) n.read = true;
        w.stack.push({ screen: 'oa-folder' }); log('打开「公众号」入口，红点清除', 'oaFolder');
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
        if (m.kind === 'miniprogram') { w.stack.push({ screen: 'miniprogram', splash: true, appName: m.appName || m.title, appIcon: m.appIcon, title: m.title, page: m.page, company: m.company }); log(`打开小程序「${m.appName || m.title}」：先显示启动页`, 'mpCardOpens'); }
        else if (m.kind === 'link' || m.link || m.kind === 'template' || m.title) { w.stack.push({ screen: 'webview', url: m.link || m.url, title: m.title }); log(`打开链接「${m.title || m.url}」`); }
      } else if (kind === 'mp' && t.screen === 'miniprogram') {
        if (id === 'continue') { t.splash = false; log('启动页结束，进入小程序页面', 'mpCardOpens'); }
        else if (id === 'home') { t.splash = false; log('点「回到首页」'); }
      } else if (kind === 'capsule' && t.screen === 'miniprogram') {
        if (id === 'close') { w.stack.pop(); log('点胶囊 ⦿：关闭小程序，回到原会话', 'mpCapsuleClose'); }
        else if (id === 'more') { w.sheet = { kind: 'capsule-menu', appName: t.appName, company: t.company, appIcon: t.appIcon, simId: 'sheet:cancel', button: '取消' }; log('点胶囊 ···：弹出菜单', 'mpCapsuleMenu'); }
        else throw new Error(`unknown capsule button ${id}`);
      } else throw new Error(`unknown target ${a.target}`);
      break;
    }

    case 'receive': {
      const c = chat(w, a.chat); if (!c) throw new Error(`no chat ${a.chat}`);
      const m = { id: a.message.id || `m${Date.now()}${c.messages.length}`, from: a.message.from || c.name, ...a.message, at: w.now };
      c.messages.push(m);
      if (top(w).screen === 'chat' && top(w).chat === c.id) c.readAt = w.now;
      log(`「${c.name}」收到消息：${previewOf(m, c)}`, 'listOrder');
      break;
    }

    case 'notice': {
      const acc = chat(w, a.account); if (!acc || acc.kind !== 'service') throw new Error(`${a.account} is not a service account`);
      if (!acc.followed) { log('未关注，收不到模板消息'); break; }
      if (a.purpose === 'marketing') { log('模板消息不允许营销、推广、红包或券类内容', 'templateAllowed'); break; }
      w.notices.push({ id: a.id || `n${w.notices.length}`, account: a.account, title: a.title, fields: a.fields || [], link: a.link, at: w.now, read: false });
      log(`「${acc.name}」推送模板消息「${a.title}」：「服务号」入口上浮，标 [N条通知] 和红点，不计入未读数`, 'serviceNoticeLifts');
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
      log(`「${acc.name}」发来客服消息（窗口剩 ${win.left} 条）：列表不变`, 'serviceFreeformSilent');
      break;
    }

    case 'user-message': {
      const acc = chat(w, a.chat); if (!acc) throw new Error(`no chat ${a.chat}`);
      acc.messages.push({ id: `u${acc.messages.length}`, from: 'me', text: a.text, at: w.now });
      acc.readAt = w.now; acc.lastUserActionAt = w.now;
      if (acc.kind === 'service') { acc.kfWindow = { until: w.now + 48 * H, quota: 5, left: 5 }; log(`用户给「${acc.name}」发消息：打开 48 小时、5 条的客服窗口`, 'kfWindow'); }
      else log(`用户给「${acc.name}」发消息`);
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

    case 'follow': {
      const acc = chat(w, a.account); if (!acc) throw new Error(`no account ${a.account}`);
      acc.followed = true; acc.lastUserActionAt = w.now; acc.kfWindow = { until: w.now + 60e3, quota: 3, left: 3 };
      w.sheet = { kind: 'follow-reddot', title: '公众号消息将用小红点提醒', text: '可在对应公众号「设置 > 消息免打扰」中进行调整', button: '我知道了', appIcon: acc.avatar, simId: 'sheet:ok' };
      log(`关注「${acc.name}」`, 'followSheet');
      break;
    }

    case 'advance':
      w.now += (a.hours || 0) * H + (a.minutes || 0) * 60e3;
      log(`时间前进 ${a.hours || 0} 小时 ${a.minutes || 0} 分钟`);
      break;

    default:
      throw new Error(`unknown action ${a.type}`);
  }
  return w;
}

// What can be tapped on the current screen, as stable ids an agent can use.
export function targets(w) {
  const s = view(w);
  if (s.sheet) return [{ id: s.sheet.simId, label: s.sheet.button }];
  if (s.screen === 'chat-list') return s.chats.map((c) => ({ id: c.simId, label: c.name }));
  if (s.screen === 'service-folder') return [{ id: 'nav:back', label: '返回' }, ...s.notices.map((n) => ({ id: n.simId, label: `${n.account}: ${n.title}` }))];
  if (s.screen === 'miniprogram') return s.splash ? [{ id: 'mp:continue', label: '等待加载完成' }, { id: 'capsule:close', label: '关闭' }] : [{ id: 'capsule:more', label: '···' }, { id: 'capsule:close', label: '关闭' }];
  if (s.screen === 'chat') return [{ id: 'nav:back', label: '返回' }, ...s.messages.filter((m) => ['link', 'miniprogram', 'template'].includes(m.type)).map((m) => ({ id: m.simId, label: m.title || m.text }))];
  return [];
}
