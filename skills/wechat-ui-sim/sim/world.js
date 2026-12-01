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
  serviceFolderClears: { source: 'assumed', note: 'Opening 「服务号」 clears its dot and [N条通知] (verified for 「公众号」, not yet for 「服务号」).' },
  noticeOpensChat: { source: 'verified', note: 'Tapping a notice card inside 「服务号」 opens that account chat.' },
  followSheet: { source: 'verified', note: 'Following shows 「公众号消息将用小红点提醒」.' },
  kfWindow: { source: 'doc', note: 'Customer-service messages can only be sent within 48 hours of the user’s last interaction.' },
  subscribeOnce: { source: 'doc', note: 'A one-time subscription message needs one user authorisation per message.' },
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
      followed: c.kind === 'service' || c.kind === 'subscription' ? c.followed !== false : undefined,
      lastUserActionAt: c.lastUserActionAt ? Date.parse(c.lastUserActionAt) : now - 1 * H,
      readAt: c.readAt ? Date.parse(c.readAt) : now,
      messages: (c.messages || []).map((m, j) => ({ id: m.id || `m${i}_${j}`, ...m, at: Date.parse(m.at || seed.now || '2026-12-01T09:00:00+08:00') })),
    })),
    notices: (seed.notices || []).map((n, i) => ({ id: n.id || `n${i}`, read: false, ...n, at: Date.parse(n.at || seed.now) })),
    oaItems: (seed.oaItems || []).map((n, i) => ({ id: n.id || `oa${i}`, read: false, ...n, at: Date.parse(n.at || seed.now) })),
    serviceFeedPreview: seed.serviceFeedPreview || '',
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
      title: latest.title, fields: latest.fields || [], time: relTime(w, latest.at),
    }] : [],
    noticeCount: unread.length || (latest ? 1 : 0),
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
  if (c.kind === 'service') for (const n of w.notices.filter((n) => n.account === id)) msgs.push({ id: n.id, kind: 'template', at: n.at, title: n.title, fields: n.fields, link: n.link, from: c.name });
  msgs.sort((a, b) => a.at - b.at);
  const out = [];
  let lastAt = 0;
  for (const m of msgs) {
    if (m.at - lastAt > 5 * 60e3) out.push({ kind: 'time', text: fmtTime(w, m.at) });
    lastAt = m.at;
    out.push({ ...m, simId: `msg:${m.id}`, mine: m.from === 'me' });
  }
  return {
    screen: 'chat', version: w.version, device: w.device,
    statusBar: { time: fmtTime(w, w.now) },
    title: c.kind === 'group' ? `${c.name}` : c.name, chatKind: c.kind, avatar: c.avatar, messages: out,
  };
}

export function view(w) {
  const t = top(w);
  const scene =
    t.screen === 'chat-list' ? listScene(w)
    : t.screen === 'service-folder' ? serviceFolderScene(w)
    : t.screen === 'chat' ? chatScene(w, t.chat)
    : t.screen === 'webview' ? { screen: 'webview', url: t.url, title: t.title, version: w.version, device: w.device }
    : t.screen === 'miniprogram' ? { screen: 'miniprogram', appName: t.appName, page: t.page, version: w.version, device: w.device }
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
      } else if (kind === 'notice') {
        const n = w.notices.find((x) => x.id === id); if (!n) throw new Error(`no notice ${id}`);
        n.read = true; chat(w, n.account).lastUserActionAt = w.now;
        w.stack.push({ screen: 'chat', chat: n.account }); log('点通知卡片 → 进入服务号会话', 'noticeOpensChat');
      } else if (kind === 'msg') {
        const c = t.screen === 'chat' ? chat(w, t.chat) : null;
        const m = c?.messages.find((x) => x.id === id) || w.notices.find((x) => x.id === id);
        if (!m) throw new Error(`no message ${id}`);
        if (m.kind === 'miniprogram') { w.stack.push({ screen: 'miniprogram', appName: m.appName || m.title, page: m.page }); log(`打开小程序「${m.appName || m.title}」`, null); }
        else if (m.kind === 'link' || m.link || m.kind === 'template' || m.title) { w.stack.push({ screen: 'webview', url: m.link || m.url, title: m.title }); log(`打开链接「${m.title || m.url}」`); }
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
      w.notices.push({ id: a.id || `n${w.notices.length}`, account: a.account, title: a.title, fields: a.fields || [], link: a.link, at: w.now, read: false });
      log(`「${acc.name}」推送模板消息「${a.title}」：「服务号」入口上浮，标 [N条通知] 和红点，不计入未读数`, 'serviceNoticeLifts');
      break;
    }

    case 'kf': {
      const acc = chat(w, a.account); if (!acc) throw new Error(`no account ${a.account}`);
      if (w.now - acc.lastUserActionAt > 48 * H) { log(`客服消息发送失败：距用户上次互动已超过 48 小时`, 'kfWindow'); break; }
      acc.messages.push({ id: `k${acc.messages.length}`, kind: 'kf', from: a.agent || acc.name, agent: a.agent, text: a.text, at: w.now });
      log(`「${acc.name}」发来客服消息：列表不变`, 'serviceFreeformSilent');
      break;
    }

    case 'follow': {
      const acc = chat(w, a.account); if (!acc) throw new Error(`no account ${a.account}`);
      acc.followed = true; acc.lastUserActionAt = w.now;
      w.sheet = { kind: 'follow-reddot', title: '公众号消息将用小红点提醒', text: '可在对应公众号「设置 > 消息免打扰」中进行调整', button: '我知道了', simId: 'sheet:ok' };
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
  if (s.screen === 'service-folder') return s.notices.map((n) => ({ id: n.simId, label: `${n.account}: ${n.title}` }));
  if (s.screen === 'chat') return s.messages.filter((m) => ['link', 'miniprogram', 'template'].includes(m.kind)).map((m) => ({ id: m.simId, label: m.title || m.text }));
  return [];
}
