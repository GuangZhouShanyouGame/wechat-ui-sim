// Environment-neutral renderer core: scene -> one self-contained HTML string.
// No file system, no DOM. The host (Node in components.js, the browser in the
// designer workbench) hands in the icon SVG text and a way to turn an avatar id
// into an image source, so every host renders the exact same markup.
import { TOKENS, DEVICES, DEFAULT_VERSION, DEFAULT_DEVICE } from './tokens.js';

// Every icon the templates use; hosts load exactly these from renderer/icons/<name>.svg.
export const ICON_NAMES = [
  'add-outlined', 'search-outlined', 'bellring-off-outlined',
  'contacts-filled', 'contacts-outlined', 'discover-filled', 'discover-outlined',
  'me-filled', 'me-outlined', 'comment-filled', 'comment-outlined',
];

export function createRenderer({ icons = {}, avatars = [], avatarSrc = () => '' } = {}) {
function icon(name, size, color = 'currentColor') {
  return (icons[name] || '')
    .replace(/width="1em" height="1em"/, `width="${size}" height="${size}"`)
    .replace('<svg ', `<svg style="color:${color};display:block" `);
}

const esc = (s = '') =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// ---------- built-in avatars (drawn, not copied from WeChat assets) ----------
const BUILTIN_AVATARS = {
  'oa-folder': (t) => `<svg viewBox="0 0 48 48" width="100%" height="100%"><rect width="48" height="48" fill="${t.color.blue}"/>
    <path d="M13.5 15.5c5.6.4 9.3 3.4 9.3 8.6V33c-5.6-.6-9.3-4.4-9.3-10.2z" fill="#fff"/>
    <path d="M34.5 15.5c-5.6.4-9.3 3.4-9.3 8.6V33c5.6-.6 9.3-4.4 9.3-10.2z" fill="#fff"/></svg>`,
  'service-folder': (t) => `<svg viewBox="0 0 48 48" width="100%" height="100%"><rect width="48" height="48" fill="${t.color.serviceBlue}"/>
    <path d="M17.6 14.6c.3-.4.9-.4 1.2 0l5.2 8.8c.3.4.3 1 0 1.4l-5.2 8.8c-.3.4-.9.4-1.2 0l-5.2-8.8c-.3-.4-.3-1 0-1.4z" fill="#fff"/>
    <path d="M30.4 14.6c.3-.4.9-.4 1.2 0l5.2 8.8c.3.4.3 1 0 1.4l-5.2 8.8c-.3.4-.9.4-1.2 0l-5.2-8.8c-.3-.4-.3-1 0-1.4z" fill="#fff"/></svg>`,
  'file-helper': (t) => `<svg viewBox="0 0 48 48" width="100%" height="100%"><rect width="48" height="48" fill="${t.color.green}"/>
    <path d="M11 16.5a2 2 0 0 1 2-2h7l2.5 2.5H35a2 2 0 0 1 2 2V32a2 2 0 0 1-2 2H13a2 2 0 0 1-2-2z" fill="#fff"/>
    <path d="M18 25.5h9.5m0 0-3.2-3.2m3.2 3.2-3.2 3.2" stroke="${t.color.green}" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  'service-notice': (t) => `<svg viewBox="0 0 48 48" width="100%" height="100%"><rect width="48" height="48" fill="#fa9d3b"/>
    <path d="M24 13a8 8 0 0 0-8 8v6l-2.5 4h21L32 27v-6a8 8 0 0 0-8-8zm-3 20a3 3 0 0 0 6 0" fill="#fff"/></svg>`,
};

const PALETTE = ['#7aa5d2', '#f2a65a', '#8cc084', '#d98cb3', '#9a8cd9', '#e07a5f', '#5fb3b3', '#c9a227'];
function hash(s = '') {
  let h = 0;
  for (const ch of String(s)) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return h;
}
const hashColor = (s) => PALETTE[hash(s) % PALETTE.length];

// Avatar library: AI-generated, fictional people/pets/scenery/cartoons/brands.
const AVATARS = avatars;
const avatarIds = new Set(AVATARS.map((a) => a.id));
const libUri = (id) => avatarSrc(id);
// Pick a library avatar deterministically from a seed (usually the chat name).
// category: person | pet | scenery | cartoon | brand | any (any = everything but brand)
function pickAvatar(seed, category = 'any') {
  const pool = AVATARS.filter((a) => (category === 'any' ? a.category !== 'brand' : a.category === category));
  return pool.length ? pool[hash(seed) % pool.length].id : null;
}
// Resolve the many ways a scene can name an avatar to a library id, or null.
function resolveLib(a, seed) {
  if (typeof a !== 'string') return null;
  const id = a.startsWith('lib:') ? a.slice(4) : a;
  if (avatarIds.has(id)) return id;
  if (a.startsWith('auto')) return pickAvatar(seed, a.split(':')[1] || 'any');
  return null;
}
const img = (src) => `<img src="${esc(src)}" style="width:100%;height:100%;object-fit:cover;display:block">`;

function avatarInner(a, name, t) {
  if (a == null) a = 'auto';
  if (typeof a === 'string') {
    if (BUILTIN_AVATARS[a]) return BUILTIN_AVATARS[a](t);
    const id = resolveLib(a, name);
    if (id) return img(libUri(id));
    return img(a); // URL or data URI
  }
  if (a.builtin && BUILTIN_AVATARS[a.builtin]) return BUILTIN_AVATARS[a.builtin](t);
  if (a.group) {
    // WeChat group avatar: grey tile with up to 9 member photos
    const m = a.group.slice(0, 9);
    const cols = m.length <= 1 ? 1 : m.length <= 4 ? 2 : 3;
    const gap = 1.5, pad = 2;
    const cell = (48 - pad * 2 - gap * (cols - 1)) / cols;
    const rows = Math.ceil(m.length / cols);
    const top = (48 - (rows * cell + (rows - 1) * gap)) / 2;
    const tiles = m
      .map((mm, i) => {
        const r = Math.floor(i / cols), c = i % cols;
        const inRow = r === rows - 1 ? m.length - r * cols : cols;
        const left = (48 - (inRow * cell + (inRow - 1) * gap)) / 2;
        const x = left + c * (cell + gap), y = top + r * (cell + gap);
        const box = `position:absolute;left:${x}px;top:${y}px;width:${cell}px;height:${cell}px;overflow:hidden`;
        if (typeof mm === 'object' && mm.text != null)
          return `<div style="${box};background:${mm.color || hashColor(mm.text)};color:#fff;font-size:${cell * 0.55}px;line-height:${cell}px;text-align:center">${esc(mm.text.slice(0, 1))}</div>`;
        const s = typeof mm === 'string' ? mm : mm.avatar || '';
        const id = resolveLib(s, s + i) || pickAvatar(`${name}#${s}#${i}`, 'any');
        return `<div style="${box}">${id ? img(libUri(id)) : ''}</div>`;
      })
      .join('');
    return `<div style="position:relative;width:48px;height:48px;background:#dddddd">${tiles}</div>`;
  }
  const color = a.color || hashColor(name);
  return `<div style="width:100%;height:100%;background:${color};color:#fff;display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:500">${esc(a.text || (name || '?').trim().slice(0, 1))}</div>`;
}

// ---------- pieces ----------
function statusBar(s = {}, dev, t) {
  const time = s.time || '9:41';
  const dark = s.dark ? '#fff' : '#000';
  const battery = s.battery ?? 100;
  const charging = s.charging;
  const bfill = charging ? '#34c759' : dark;
  return `<div class="sb" style="height:${dev.statusBar}px">
    <div class="sb-time" style="color:${dark}">${esc(time)}</div>
    <div class="sb-right">
      <svg width="18" height="12" viewBox="0 0 18 12"><g fill="${dark}"><rect x="0" y="8" width="3" height="4" rx=".8"/><rect x="5" y="5.5" width="3" height="6.5" rx=".8"/><rect x="10" y="3" width="3" height="9" rx=".8"/><rect x="15" y="0" width="3" height="12" rx=".8" opacity="${(s.signal ?? 4) >= 4 ? 1 : 0.3}"/></g></svg>
      <svg width="16" height="12" viewBox="0 0 16 12"><path fill="${dark}" d="M8 2.2c2.3 0 4.4.9 6 2.4l1.2-1.2A10.2 10.2 0 0 0 8 .5 10.2 10.2 0 0 0 .8 3.4L2 4.6a8.5 8.5 0 0 1 6-2.4zm0 3.4c1.4 0 2.6.5 3.6 1.4l1.2-1.2A6.8 6.8 0 0 0 8 3.9a6.8 6.8 0 0 0-4.8 1.9L4.4 7c1-.9 2.2-1.4 3.6-1.4zM8 9l2.4-1.2A3.4 3.4 0 0 0 8 7.1c-.9 0-1.8.3-2.4.7z"/></svg>
      <div class="sb-batt" style="border-color:${dark}55"><div style="width:${battery}%;background:${bfill}"></div><span style="color:${charging || battery > 40 ? '#fff' : dark}">${s.batteryPercent ? battery : ''}</span></div>
    </div></div>`;
}

function badge(b, t, style = '') {
  if (b == null || b === false || b === 0) return '';
  if (b === 'dot' || b === true)
    return `<span class="dot" style="${style}"></span>`;
  const txt = typeof b === 'number' && b > 99 ? '99+' : String(b);
  return `<span class="badge" style="${style}">${esc(txt)}</span>`;
}

function chatRow(c, t, isLast) {
  const r = t.chatRow;
  const mutedIcon = c.muted ? `<span class="muted">${icon('bellring-off-outlined', 16, '#c5c5c5')}</span>` : '';
  // muted chats show a dot instead of a count
  const avBadge = c.muted && c.unread ? badge('dot', t) : badge(c.unread ?? (c.dot ? 'dot' : null), t, '');
  const notice = c.notice ? `<span style="color:${t.color.red}">${esc(c.notice)}</span> ` : '';
  const draft = c.draft ? `<span style="color:${t.color.red}">[草稿]</span> ` : '';
  const at = c.mention ? `<span style="color:${t.color.red}">${esc(c.mention === true ? '[有人@我]' : c.mention)}</span> ` : '';
  const nameTag = c.tag === 'wecom'
    ? `<span class="tag-wecom"><svg width="18" height="15" viewBox="0 0 18 15"><path d="M8 1C4.1 1 1 3.6 1 6.8c0 1.8 1 3.4 2.6 4.5L3 13.5l2.7-1.4c.7.2 1.5.3 2.3.3 3.9 0 7-2.6 7-5.8S11.9 1 8 1z" fill="none" stroke="#1677ff" stroke-width="1.6"/><circle cx="14.5" cy="11" r="1.6" fill="#fa9d3b"/><circle cx="12.3" cy="13" r="1.3" fill="#07c160"/><circle cx="16.4" cy="13.4" r="1.2" fill="#f25643"/></svg></span>`
    : c.tag ? `<span class="tag">${esc(c.tag)}</span>` : '';
  return `<div class="row${c.pinned ? ' pinned' : ''}">
    <div class="av-wrap"><div class="av">${avatarInner(c.avatar, c.name, t)}</div>${avBadge}</div>
    <div class="row-main">
      <div class="row-top"><span class="name">${esc(c.name)}</span>${nameTag}<span class="time">${esc(c.time || '')}</span></div>
      <div class="row-bottom"><span class="preview">${at}${draft}${notice}${esc(c.preview || '')}</span>${mutedIcon}</div>
    </div>
    ${isLast && !c.pinned ? '' : ''}<div class="divider"></div>
  </div>`;
}

function chatTabIcon(on, col, size) {
  const d = 'M14 4.5C7.4 4.5 2.5 8.6 2.5 13.6c0 2.9 1.6 5.4 4.2 7.1l-1 3.3 3.9-2c1.4.4 2.9.7 4.4.7 6.6 0 11.5-4.1 11.5-9.1S20.6 4.5 14 4.5z';
  return `<svg width="${size}" height="${size}" viewBox="0 0 28 28" style="display:block"><path d="${d}" fill="${on ? col : 'none'}" stroke="${col}" stroke-width="${on ? 0 : 1.6}" stroke-linejoin="round"/></svg>`;
}
const TABS = [
  { key: 'chats', label: '微信', on: 'comment-filled', off: 'comment-outlined' },
  { key: 'contacts', label: '通讯录', on: 'contacts-filled', off: 'contacts-outlined' },
  { key: 'discover', label: '发现', on: 'discover-filled', off: 'discover-outlined' },
  { key: 'me', label: '我', on: 'me-filled', off: 'me-outlined' },
];
function tabbar(tb = {}, dev, t) {
  const active = tb.active || 'chats';
  const badges = tb.badges || {};
  const items = TABS.map((x) => {
    const on = x.key === active;
    const col = on ? t.color.green : t.color.text;
    const ic = x.key === 'chats' ? chatTabIcon(on, col, t.tabbar.iconSize) : icon(on ? x.on : x.off, t.tabbar.iconSize, col);
    return `<div class="tab"><div class="tab-ic">${ic}${badge(badges[x.key], t, badges[x.key] === 'dot' ? 'right:-3px;top:-1px' : 'left:20px;top:-6px;right:auto')}</div><div class="tab-l" style="color:${col}">${x.label}</div></div>`;
  }).join('');
  return `<div class="tabbar" style="height:${t.tabbar.height + dev.homeIndicator}px">${items}</div>`;
}

function css(t, dev) {
  const c = t.color, r = t.chatRow;
  return `
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{width:${dev.width}px;height:${dev.height}px;overflow:hidden}
  body{font-family:${t.font};-webkit-font-smoothing:antialiased;background:${c.surface};color:${c.text};position:relative}
  .sb{position:relative;display:flex;align-items:center;justify-content:space-between;padding:0 ${dev.notch ? '26px 0 30px' : '6px'}}
  .sb-time{font-size:17px;font-weight:600;letter-spacing:-.3px;width:56px;text-align:center;margin-top:${dev.notch ? '-4px' : '0'}}
  .sb-right{display:flex;gap:5px;align-items:center;margin-top:${dev.notch ? '-4px' : '0'}}
  .sb-batt{position:relative;width:25px;height:12px;border:1px solid;border-radius:4px;padding:1px}
  .sb-batt>div{height:100%;border-radius:2px}
  .sb-batt>span{position:absolute;inset:0;font-size:9px;font-weight:700;text-align:center;line-height:10px}
  .sb-batt::after{content:"";position:absolute;right:-3px;top:3.5px;width:1.5px;height:4px;background:currentColor;border-radius:0 1px 1px 0;opacity:.4}
  .top{background:${c.bg}}
  .nav{height:${t.nav.height}px;display:flex;align-items:center;justify-content:center;position:relative}
  .nav-title{font-size:${t.nav.titleSize}px;font-weight:${t.nav.titleWeight};color:${c.navText}}
  .nav-right{position:absolute;right:16px;top:0;height:100%;display:flex;align-items:center}
  .plus{width:20px;height:20px;border:1.3px solid ${c.navText};border-radius:50%;display:flex;align-items:center;justify-content:center}
  .search{height:${t.search.stripHeight}px;padding:${(t.search.stripHeight - t.search.fieldHeight) / 2}px ${t.search.inset}px}
  .search-f{height:${t.search.fieldHeight}px;background:${c.surface};border-radius:${t.search.radius}px;display:flex;align-items:center;justify-content:center;gap:6px;color:${c.placeholder};font-size:${t.search.textSize}px}
  .list{background:${c.surface}}
  .row{position:relative;height:${r.height}px;display:flex;background:${c.surface}}
  .row.pinned{background:${c.pinned}}
  .av-wrap{position:absolute;left:${r.padX}px;top:${(r.height - r.avatar) / 2}px;width:${r.avatar}px;height:${r.avatar}px}
  .av{width:100%;height:100%;border-radius:${r.avatarRadius}px;overflow:hidden;background:#eee}
  .badge{position:absolute;right:-5px;top:-7px;min-width:${t.badge.minWidth}px;height:${t.badge.height}px;padding:0 6px;border-radius:9px;background:${c.red};color:#fff;font-size:${t.badge.fontSize}px;line-height:${t.badge.height}px;text-align:center;font-weight:500}
  .dot{position:absolute;right:-3px;top:-3px;width:${t.badge.dot}px;height:${t.badge.dot}px;border-radius:50%;background:${c.red}}
  .row-main{position:absolute;left:${r.textX}px;right:16px;top:0;height:100%}
  .row-top{position:absolute;left:0;right:0;top:${r.titleTop}px;height:25px;display:flex;align-items:center}
  .name{font-size:${r.titleSize}px;color:${c.text};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
  .tag,.tag-wecom{flex:none;margin-left:4px;font-size:12px;color:#4a82c9}
  .time{margin-left:auto;padding-left:8px;flex:none;font-size:${r.timeSize}px;color:${c.textTime};align-self:flex-start;margin-top:2px}
  .row-bottom{position:absolute;left:0;right:0;top:${r.previewTop}px;height:22px;display:flex;align-items:center}
  .preview{margin-right:12px;font-size:${r.previewSize}px;color:${c.textSecondary};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;min-width:0}
  .muted{flex:none;margin-left:6px}
  .divider{position:absolute;left:${r.textX}px;right:0;bottom:0;height:.5px;background:${c.divider}}
  .tabbar{position:absolute;left:0;right:0;bottom:0;background:${c.tabbarBg};border-top:.5px solid ${c.tabbarLine};display:flex;align-items:flex-start;padding-top:7px}
  .tab{flex:1;display:flex;flex-direction:column;align-items:center}
  .tab-ic{position:relative;height:${t.tabbar.iconSize}px}
  .tab-l{font-size:${t.tabbar.labelSize}px;margin-top:1px}
  .home-ind{position:absolute;left:50%;bottom:8px;width:134px;height:5px;margin-left:-67px;border-radius:3px;background:#000}
  .wm{position:absolute;right:8px;bottom:${dev.homeIndicator + t.tabbar.height + 8}px;font-size:10px;color:rgba(0,0,0,.25);border:1px solid rgba(0,0,0,.12);border-radius:3px;padding:1px 4px;background:rgba(255,255,255,.6)}
  `;
}

// ---------- screens ----------
function chatList(scene, t, dev) {
  const chats = scene.chats || [];
  const pinned = chats.filter((c) => c.pinned);
  const rest = chats.filter((c) => !c.pinned);
  const ordered = [...pinned, ...rest];
  const total = scene.unreadTotal ?? chats.reduce((n, c) => n + (c.muted ? 0 : Number(c.unread) || 0), 0);
  const title = (scene.title || '微信') + (total ? ` (${total > 99 ? '99+' : total})` : '');
  return `
    <div class="top">${statusBar(scene.statusBar, dev, t)}
      <div class="nav"><div class="nav-title">${esc(title)}</div>
        <div class="nav-right"><div class="plus">${icon('add-outlined', 14, t.color.navText)}</div></div></div>
      <div class="search"><div class="search-f">${icon('search-outlined', 22, t.color.placeholder)}<span>搜索</span></div></div>
    </div>
    <div class="list">${ordered.map((c, i) => chatRow(c, t, i === ordered.length - 1)).join('')}</div>
    ${tabbar({ active: 'chats', badges: { chats: total || null, ...(scene.tabBadges || {}) } }, dev, t)}`;
}

const SCREENS = { 'chat-list': chatList };

function renderHTML(scene) {
  const t = TOKENS[scene.version || DEFAULT_VERSION];
  if (!t) throw new Error(`unknown version ${scene.version}; known: ${Object.keys(TOKENS).join(', ')}`);
  const dev = DEVICES[scene.device || DEFAULT_DEVICE];
  if (!dev) throw new Error(`unknown device ${scene.device}; known: ${Object.keys(DEVICES).join(', ')}`);
  const screen = SCREENS[scene.screen || 'chat-list'];
  if (!screen) throw new Error(`unknown screen ${scene.screen}; known: ${Object.keys(SCREENS).join(', ')}`);
  const wm = scene.watermark === false ? '' : `<div class="wm">${esc(scene.watermark || '效果图 · mockup')}</div>`;
  const homeInd = dev.homeIndicator && scene.homeIndicator ? '<div class="home-ind"></div>' : '';
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=${dev.width}">
<title>${esc(scene.name || 'WeChat mockup')}</title><style>${css(t, dev)}</style></head>
<body>${screen(scene, t, dev)}${wm}${homeInd}</body></html>`;
}

// One avatar's inner markup (48pt box), for editor thumbnails.
function avatarHTML(a, name, version) {
  return avatarInner(a, name, TOKENS[version || DEFAULT_VERSION]);
}
return { renderHTML, avatarHTML, AVATARS, BUILTIN_AVATAR_NAMES: Object.keys(BUILTIN_AVATARS) };
}

// Which screens exist and what each is calibrated against (shown to designers).
export const SCREEN_STATUS = {
  'chat-list': { calibrated: true, against: 'iPhone 11 · iOS 26.7.3 · 微信 8.0.80 · 2026-12-01' },
};

export { TOKENS, DEVICES, DEFAULT_VERSION, DEFAULT_DEVICE };
