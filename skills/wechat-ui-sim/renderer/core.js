// Environment-neutral renderer core: scene -> one self-contained HTML string.
// No file system, no DOM. The host (Node in components.js, the browser in the
// designer workbench) hands in the icon SVG text and a way to turn an avatar id
// into an image source, so every host renders the exact same markup.
import { TOKENS, DEVICES, DEFAULT_VERSION, DEFAULT_DEVICE } from './tokens.js';

// Every icon the templates use; hosts load exactly these from renderer/icons/<name>.svg.
export const ICON_NAMES = [
  'add-outlined', 'like-outlined', 'search-outlined', 'bellring-off-outlined',
  'contacts-filled', 'contacts-outlined', 'discover-filled', 'discover-outlined',
  'me-filled', 'me-outlined', 'comment-filled', 'comment-outlined',
  'back-outlined', 'voice-outlined', 'sticker-outlined', 'add2-outlined',
  'bellring-on-outlined', 'more-outlined', 'arrow-outlined',
  'setting-outlined', 'close-outlined', 'mike-outlined', 'keyboard-outlined',
];

export function createRenderer({ icons = {}, avatars = [], avatarSrc = () => '', official = () => null } = {}) {
// Optional official artwork. A host may hand in official(key, 'ios'|'android') ->
// {src, w, h} (w/h in pt); keys it has no image for return null and we draw our own.
// This repo ships no such images: every key below falls back to our drawing.
function offArt(key, t, w, h, style = '') {
  const a = official(key, t && t.platform === 'android' ? 'android' : 'ios');
  if (!a || !a.src) return null;
  // w/h: a size in pt (or CSS length), a function of the art's own size, or omitted for its own size.
  const W = typeof w === 'function' ? w(a) : w ?? a.w, H = typeof h === 'function' ? h(a) : h ?? a.h;
  return `<img src="${esc(a.src)}" alt="" style="display:block;flex:none;width:${typeof W === 'number' ? W + 'px' : W};height:${typeof H === 'number' ? H + 'px' : H};${style}">`;
}
function icon(name, size, color = 'currentColor') {
  // Icons are 1em square, or 0.5em wide for chevrons; keep their aspect ratio.
  return (icons[name] || '')
    .replace(/width="1em" height="1em"/, `width="${size}" height="${size}"`)
    .replace(/width="0\.5em" height="1em"/, `width="${size / 2}" height="${size}"`)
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
  'file-helper': (t) => `<svg viewBox="0 0 48 48" width="100%" height="100%"><rect width="48" height="48" fill="${t.color.fileHelper || t.color.green}"/>
    <path d="M11 16.5a2 2 0 0 1 2-2h7l2.5 2.5H35a2 2 0 0 1 2 2V32a2 2 0 0 1-2 2H13a2 2 0 0 1-2-2z" fill="#fff"/>
    <path d="M18 25.5h9.5m0 0-3.2-3.2m3.2 3.2-3.2 3.2" stroke="${t.color.fileHelper || t.color.green}" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  // 「客服消息」 entry (seen on Android 8.0.79): white speech bubble on blue.
  'kf-folder': (t) => `<svg viewBox="0 0 48 48" width="100%" height="100%"><rect width="48" height="48" fill="${t.color.kfBlue || '#3e83e6'}"/>
    <path d="M24 13.5c-7.2 0-13 4.6-13 10.3 0 3.2 1.9 6.1 4.8 8l-.9 3.9 4.3-2.4c1.5.5 3.1.7 4.8.7 7.2 0 13-4.6 13-10.2S31.2 13.5 24 13.5z" fill="#fff"/></svg>`,
  'service-notice': (t) => t.platform === 'android' ? `<svg viewBox="0 0 48 48" width="100%" height="100%"><rect width="48" height="48" fill="${t.color.noticeOrange}"/>
    <rect x="11" y="20" width="3.4" height="9" rx="1" fill="#fff"/><path d="M16 20.5 35 13.5v22l-19-6z" fill="#fff"/></svg>` : `<svg viewBox="0 0 48 48" width="100%" height="100%"><rect width="48" height="48" fill="#fa9d3b"/>
    <path d="M24 13a8 8 0 0 0-8 8v6l-2.5 4h21L32 27v-6a8 8 0 0 0-8-8zm-3 20a3 3 0 0 0 6 0" fill="#fff"/></svg>`,
  // 「折叠的聊天」 entry (chatlist-folded-entry.png, iOS 8.0.80, loop 25): orange bubble with a minus badge on a #f7f7f7 tile.
  'folded-chats': () => `<svg viewBox="0 0 48 48" width="100%" height="100%"><rect width="48" height="48" fill="#f7f7f7"/>
    <path d="M22 14c-6.6 0-12 4.3-12 9.6 0 3 1.7 5.6 4.4 7.4l-.8 3.6 4-2.2c1.4.4 2.8.6 4.4.6 6.6 0 12-4.3 12-9.4S28.6 14 22 14z" fill="#fa9d3b"/>
    <circle cx="33" cy="32" r="6.2" fill="#fa9d3b" stroke="#f7f7f7" stroke-width="1.6"/><path d="M30 32h6" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg>`,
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
const builtinAvatar = (k, t) => offArt(k, t, '100%', '100%') || BUILTIN_AVATARS[k](t);
const img = (src) => `<img src="${esc(src)}" style="width:100%;height:100%;object-fit:cover;display:block">`;

function avatarInner(a, name, t) {
  if (a == null) a = 'auto';
  if (typeof a === 'string') {
    if (BUILTIN_AVATARS[a]) return builtinAvatar(a, t);
    const id = resolveLib(a, name);
    if (id && libUri(id)) return img(libUri(id));
    // A host without the photo library (renderer/browser.js with no avatarBase) draws a lettered tile instead.
    if (id || /^(auto|lib:)/.test(a)) return avatarInner({}, name, t);
    return img(a); // URL or data URI
  }
  if (a.builtin && BUILTIN_AVATARS[a.builtin]) return builtinAvatar(a.builtin, t);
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
  return `<div style="width:100%;height:100%;background:${color};color:#fff;display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:500">${esc(a.text ?? (name || '?').trim().slice(0, 1))}</div>`;
}

// ---------- pieces ----------
function androidStatusBar(s = {}, dev) {
  const fg = s.dark ? '#fff' : '#1a1a1a';
  const battery = s.battery ?? 100;
  return `<div class="sb asb" style="height:${dev.statusBar}px;color:${fg}">
    <div class="asb-time">${esc(s.time || '9:41')}</div>
    <div class="asb-right">
      <svg width="15" height="12" viewBox="0 0 15 12"><g fill="${fg}"><rect x="0" y="8" width="3" height="4" rx=".6"/><rect x="4" y="5.5" width="3" height="6.5" rx=".6"/><rect x="8" y="3" width="3" height="9" rx=".6"/><rect x="12" y="0" width="3" height="12" rx=".6"/></g></svg>
      <svg width="16" height="12" viewBox="0 0 16 12"><path fill="${fg}" d="M8 2.2c2.3 0 4.4.9 6 2.4l1.2-1.2A10.2 10.2 0 0 0 8 .5 10.2 10.2 0 0 0 .8 3.4L2 4.6a8.5 8.5 0 0 1 6-2.4zm0 3.4c1.4 0 2.6.5 3.6 1.4l1.2-1.2A6.8 6.8 0 0 0 8 3.9a6.8 6.8 0 0 0-4.8 1.9L4.4 7c1-.9 2.2-1.4 3.6-1.4zM8 9l2.4-1.2A3.4 3.4 0 0 0 8 7.1c-.9 0-1.8.3-2.4.7z"/></svg>
      <span class="asb-batt" style="background:${s.charging ? '#34c759' : fg};color:${s.dark ? '#000' : '#fff'}">${battery}</span>
    </div></div>`;
}
function statusBar(s = {}, dev, t) {
  if (t.platform === 'android') return androidStatusBar(s, dev);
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
  return `<span class="badge${txt.length === 1 ? ' one' : ''}" style="${style}">${esc(txt)}</span>`;
}

// 企业微信 mark after a WeCom group's name (chat list, share picker).
const wecomMark = (t) => offArt('wecom-tag', t, 18, 15) || '<svg width="18" height="15" viewBox="0 0 18 15"><path d="M8 1C4.1 1 1 3.6 1 6.8c0 1.8 1 3.4 2.6 4.5L3 13.5l2.7-1.4c.7.2 1.5.3 2.3.3 3.9 0 7-2.6 7-5.8S11.9 1 8 1z" fill="none" stroke="#1677ff" stroke-width="1.6"/><circle cx="14.5" cy="11" r="1.6" fill="#fa9d3b"/><circle cx="12.3" cy="13" r="1.3" fill="#07c160"/><circle cx="16.4" cy="13.4" r="1.2" fill="#f25643"/></svg>';
const sim = (o) => (o && o.simId ? ` data-sim="${esc(o.simId)}"` : '');
// `redText`: a part of the preview drawn red — an unplayed voice reads 「sender: [语音] 10"」 with 「[语音]」 red on Android
// (chatlist-voice-unplayed.png, 8.0.79, loop 19); once played, or on the sender's own phone, it is grey.
function previewHTML(c, t) {
  const p = esc(c.preview || '');
  if (!c.redText) return p;
  const r = esc(c.redText), i = p.indexOf(r);
  return i < 0 ? p : `${p.slice(0, i)}<span style="color:${t.color.red}">${r}</span>${p.slice(i + r.length)}`;
}
function chatRow(c, t, isLast) {
  const r = t.chatRow;
  const mutedIcon = c.muted ? `<span class="muted">${icon('bellring-off-outlined', 16, '#c5c5c5')}</span>` : '';
  // muted chats show a dot instead of a count
  const avBadge = c.muted && c.unread ? badge('dot', t) : badge(c.unread ?? (c.dot ? 'dot' : null), t, '');
  const notice = c.notice ? `<span style="color:${t.color.red}">${esc(c.notice)}</span> ` : '';
  const draft = c.draft ? `<span style="color:${t.color.red}">[草稿]</span> ` : '';
  const at = c.mention ? `<span style="color:${t.color.red}">${esc(c.mention === true ? '[有人@我]' : c.mention)}</span> ` : '';
  // tag 'ai': the grey 「AI」 chip after an AI bot's name (微信 ClawBot, iOS 8.0.80 chatlist-marked-unread.png)
  const nameTag = c.tag === 'wecom'
    ? `<span class="tag-wecom">${wecomMark(t)}</span>`
    : c.tag === 'ai' ? '<span class="tag-ai">AI</span>'
    : c.tag ? `<span class="tag">${esc(c.tag)}</span>` : '';
  const main = `<div class="row-main">
      <div class="row-top"><span class="name"${c.nameColor ? ` style="color:${c.nameColor === 'link' ? t.color.link : esc(c.nameColor)}"` : ''}>${esc(c.name)}</span>${nameTag}<span class="time">${esc(c.time || '')}</span></div>
      <div class="row-bottom"><span class="preview">${at}${draft}${notice}${previewHTML(c, t)}</span>${mutedIcon}</div>
    </div>`;
  if (c.swipe) return swipedRow(c, t, main);
  return `<div class="row${c.pinned ? ' pinned' : ''}${c.pressed ? ' pressed' : ''}"${sim(c)}>
    <div class="av-wrap"><div class="av">${avatarInner(c.avatar, c.name, t)}</div>${avBadge}</div>
    ${main}
    ${isLast && !c.pinned ? '' : ''}<div class="divider"></div>
  </div>`;
}

// iOS left swipe on a chat row (chatlist-swipe-actions.png, iOS 8.0.80): the row's text slides 59.5pt left,
// the title greyed to the preview colour, cut off where the buttons start; avatar and badge are gone. Buttons from the right edge:
// 删除 red 80pt, 不显示 orange 80pt, 标为未读 / 标为已读 blue 92pt, white 15pt labels.
// Colours are sRGB #1485ee / #fa9d3b / #fa5151 (loop 25: the untagged captures read these; the two early goldens tagged
// Display P3 read #3d83e6 / #eda150 / #e75d58 raw, the same colours in P3 numbers).
const SWIPE_ACTS = [
  { key: 'unread', w: 92, bg: '#1485ee' },
  { key: 'hide', text: '不显示', w: 80, bg: '#fa9d3b' },
  { key: 'delete', text: '删除', w: 80, bg: '#fa5151' },
];
// iOS confirm strips (chatlist-hide-confirm / chatlist-delete-confirm.png): 不显示 → orange 「不显示该聊天」, 删除 → red 「删除并清空记录」.
const SWIPE_CONFIRM = { hide: { text: '不显示该聊天', bg: '#fa9d3b', simId: 'rowhide:confirm' }, delete: { text: '删除并清空记录', bg: '#fa5151', simId: 'rowdelete:confirm' } };
function swipedRow(c, t, main) {
  const sw = typeof c.swipe === 'object' ? c.swipe : {};
  // iOS 8.0.80: tapping 不显示 turns the whole action strip into one orange 「不显示该聊天」 confirm,
  // 252pt wide (chatlist-hide-confirm.png).
  const cf0 = typeof sw.confirm === 'string' ? (SWIPE_CONFIRM[sw.confirm] || { text: sw.confirm }) : sw.confirm;
  const cf = cf0 && { ...(SWIPE_CONFIRM[cf0.kind] || SWIPE_CONFIRM.hide), ...cf0 };
  const items = cf ? [{ text: cf.text, w: cf.w || 252, bg: cf.bg, simId: cf.simId }] : (sw.items || SWIPE_ACTS.map((a) => ({ ...a, text: a.text || (c.unread || c.dot ? '标为已读' : '标为未读') }))).map((it, i) => (typeof it === 'string' ? { ...SWIPE_ACTS[i], text: it } : { ...SWIPE_ACTS[i], ...it }));
  const total = items.reduce((n, it) => n + (it.w || 80), 0);
  const acts = items.map((it) => `<div class="sw-act"${it.simId ? ` data-sim="${esc(it.simId)}"` : ''} style="width:${it.w || 80}px;background:${it.bg || '#888'}">${esc(it.text)}</div>`).join('');
  return `<div class="row swiped"${sim(c)}>
    <div class="sw-clip" style="width:calc(100% - ${total}px)"><div class="sw-in">${main}</div></div>
    <div class="sw-acts">${acts}</div>
  </div>`;
}

// Android long-press menu on a chat row (chatlist-longpress-menu.png, Android 8.0.79): a square white
// card 146dp wide with 56dp rows of 17sp text, its left edge 10.7dp left of the finger; it opens 21.7dp
// below the finger, or ends 22.4dp above it when there is no room above the tab bar. The pressed row
// turns #e7e7e7 (#d5d5d5 when pinned).
function rowPopup(p, ordered, t, dev) {
  const items = (p.items || []).map((it) => (typeof it === 'string' ? { text: it } : it));
  const idx = Math.max(0, ordered.findIndex((c) => c.pressed));
  const head = t.platform === 'android' ? 96 : dev.statusBar + t.nav.height + t.search.stripHeight;
  const tx = p.x ?? 200, ty = p.y ?? head + t.chatRow.height * idx + t.chatRow.height / 2;
  const w = 146, h = items.length * 56;
  const tabTop = dev.height - t.tabbar.height - dev.homeIndicator;
  const top = ty + 21.7 + h <= tabTop ? ty + 21.7 : ty - 22.4 - h;
  const left = Math.min(tx - 10.7, dev.width - w - 8);
  return `<div class="rpop" style="left:${left}px;top:${top}px;width:${w}px">${items.map((it) => `<div class="rpop-i"${it.simId ? ` data-sim="${esc(it.simId)}"` : ''}>${esc(it.text)}</div>`).join('')}</div>${p.closeSimId ? `<div class="rpop-x" data-sim="${esc(p.closeSimId)}"></div>` : ''}`;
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
    const col = on ? t.color.tabActive || t.color.green : t.color.text;
    const icCol = on ? col : t.color.tabIcon || col;
    const ic = x.key === 'chats' ? chatTabIcon(on, icCol, t.tabbar.iconSize) : icon(on ? x.on : x.off, t.tabbar.iconSize, icCol);
    const label = (tb.labels || {})[x.key] || x.label;
    return `<div class="tab" data-sim="tab:${x.key}"><div class="tab-ic">${ic}${badge(badges[x.key], t, badges[x.key] === 'dot' ? (t.tabbar.dotStyle || 'right:0;top:0;width:8px;height:8px') : `left:${t.tabbar.badgeX ?? 16}px;top:${t.tabbar.badgeY ?? -4}px;right:auto`)}</div><div class="tab-l" style="color:${col}">${esc(label)}</div></div>`;
  }).join('');
  const gesture = t.platform === 'android' ? '<div class="gesture"></div>' : '';
  return `<div class="tabbar" style="height:${t.tabbar.height + dev.homeIndicator}px">${items}${gesture}</div>`;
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
  .nav-title .nt-mute{display:inline-flex;vertical-align:-2px;margin-left:5px}
  .nav-right{position:absolute;right:16px;top:0;height:100%;display:flex;align-items:center}
  .nav-srch{display:flex;margin-right:20px}
  .plus{width:20px;height:20px;border:1.3px solid ${c.navText};border-radius:50%;display:flex;align-items:center;justify-content:center}
  .search{height:${t.search.stripHeight}px;padding:${(t.search.stripHeight - t.search.fieldHeight) / 2}px ${t.search.inset}px}
  .search-f{height:${t.search.fieldHeight}px;background:${c.surface};border-radius:${t.search.radius}px;display:flex;align-items:center;justify-content:center;gap:6px;color:${c.placeholder};font-size:${t.search.textSize}px}
  .list{background:${c.surface}}
  .dbar{position:relative;height:48px;background:${c.bg};display:flex;align-items:center;font-size:14px;color:#6b6b6b}
  .dbar::after{content:"";position:absolute;left:0;right:0;bottom:0;height:1px;transform:scaleY(.5);transform-origin:bottom;background:#d5d5d5}
  .dbar-ic{position:absolute;left:30px;top:15.5px}
  .dbar-t{position:absolute;left:77px}
  .nbar{height:47.67px;background:#fbeeed}.nbar::after{background:#e1d5d5}.nbar-i{height:48px;background:#feeded}
  .row{position:relative;height:${r.height}px;display:flex;background:${c.surface}}
  .row.pinned{background:${c.pinned}}
  .row.pressed{background:${t.platform === 'android' ? '#e7e7e7' : '#e5e5e5'}}.row.pinned.pressed{background:#d5d5d5} /* iOS: a row held down is #e5e5e5 (chatlist-row-longpress-held.png) */
  .row.swiped{overflow:hidden}
  .sw-clip{position:absolute;left:0;top:0;bottom:0;overflow:hidden}
  .sw-in{position:absolute;left:-59.5px;top:0;width:100vw;height:100%}.sw-in .name{color:#afafaf}
  .sw-acts{position:absolute;right:0;top:0;bottom:0;display:flex}
  .sw-act{height:100%;display:flex;align-items:center;justify-content:center;color:#fff;font-size:15px}
  .rpop-x{position:absolute;inset:0;z-index:8}
  .rpop{position:absolute;z-index:9;background:#fff;box-shadow:0 0 7px rgba(0,0,0,.1)}
  .rpop-i{height:56px;display:flex;align-items:center;padding-left:17px;font-size:17px;color:#1a1a1a}
  .av-wrap{position:absolute;left:${r.padX}px;top:${(r.height - r.avatar) / 2}px;width:${r.avatar}px;height:${r.avatar}px}
  .av{width:100%;height:100%;border-radius:${r.avatarRadius}px;overflow:hidden;background:#eee}
  .badge{position:absolute;right:${t.badge.right ?? -7}px;top:${t.badge.top ?? -7}px;min-width:${t.badge.minWidth}px;height:${t.badge.height}px;padding:0 ${t.badge.padX ?? 7}px;border-radius:9px;background:${c.red};color:#fff;font-size:${t.badge.fontSize}px;line-height:${t.badge.height}px;text-align:center;font-weight:500}
  .badge.one{width:${t.badge.height}px;padding:0}
  .dot{position:absolute;right:${t.badge.dotRight ?? -3}px;top:-3px;width:${t.badge.dot}px;height:${t.badge.dot}px;border-radius:50%;background:${c.red}}
  .row-main{position:absolute;left:${r.textX}px;right:16px;top:0;height:100%}
  .row-top{position:absolute;left:0;right:0;top:${r.titleTop}px;height:25px;display:flex;align-items:center}
  .name{font-size:${r.titleSize}px;color:${c.text};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
  .tag,.tag-wecom{flex:none;margin-left:4px;font-size:12px;color:#4a82c9}
  .tag-ai{flex:none;margin-left:${r.aiTagGap ?? 6.5}px;width:18.5px;height:14px;border-radius:3.5px;background:#ccc;color:#fff;font-size:11px;line-height:14px;text-align:center;font-weight:500;letter-spacing:.3px}
  .time{margin-left:auto;padding-left:8px;flex:none;font-size:${r.timeSize}px;color:${c.textTime};align-self:flex-start;margin-top:2px}
  .row-bottom{position:absolute;left:0;right:0;top:${r.previewTop}px;height:22px;display:flex;align-items:center}
  .preview{margin-right:12px;font-size:${r.previewSize}px;color:${c.textSecondary};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;min-width:0}
  .muted{flex:none;margin-left:6px}
  .divider{position:absolute;z-index:1;left:${r.textX}px;right:0;bottom:0;height:1px;transform:scaleY(.5);transform-origin:bottom;background:${c.divider}}
  .row.pinned .divider{background:${c.pinnedDivider || c.divider}}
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
  // scrollY (pt): the list scrolled up under a fixed header (chatlist-scrolled-end.png iOS, chatlist-scrolled.png Android).
  // iOS: the search strip scrolls away with the rows, a hairline appears under the nav, and once the list has moved past
  // the strip (scrollY > 52) a search icon joins the + (scrolled 58pt: shown; 52pt, strip just hidden: not shown).
  const sy = Number(scene.scrollY) || 0;
  const rowsHTML = ordered.map((c, i) => chatRow(c, t, i === ordered.length - 1)).join('');
  // desktopBar: the 「已登录Mac，手机通知已关闭」 strip above the rows while the account is logged in on a computer
  // (chatlist-mac-login-bar-loop15.png iOS, chatlist-after-oa-follow.png Android, 2026-12-02): 48pt, header grey,
  // #6b6b6b 14px text at x 77, a monitor glyph at x 30, hairline below. `desktopBar: true` or the text.
  const dbar = scene.desktopBar ? `<div class="dbar" data-sim="desktop:bar"><span class="dbar-ic"><svg width="20" height="17" viewBox="0 0 20 17" style="display:block"><rect x=".7" y=".7" width="18.6" height="12.1" rx="1" fill="none" stroke="${t.platform === 'android' ? '#808080' : '#6b6b6b'}" stroke-width="1.3"/><path d="M6.5 16.3h7" stroke="${t.platform === 'android' ? '#808080' : '#6b6b6b'}" stroke-width="1.3"/></svg></span><span class="dbar-t">${esc(scene.desktopBar === true ? '已登录Mac，手机通知已关闭' : scene.desktopBar)}</span></div>` : '';
  // netError: WeChat's 「当前无法连接网络…」 strip above the rows while the phone is offline (chatlist-net-error.png, Android
  // 8.0.79, loop 23: airplane mode + Wi-Fi off; gone ~6 s after the network came back). 47.7dp, #fbeeed, red round 「!」 at x 30,
  // 14dp text at x 77, hairline below. iOS (chatlist-net-error.png, 8.0.80, loop 24: airplane mode ~40 s): 48pt #feeded,
  // #fa5151 「!」 at (30, 14), 「当前网络不可用，请检查你的网络设置」, a grey chevron at the right, and the nav title reads
  // 「微信 (未连接)」 instead of the count (the tab badge keeps it). `netError: true` or the text.
  const iosNet = t.platform !== 'android';
  const nbar = scene.netError ? `<div class="dbar nbar${iosNet ? ' nbar-i' : ''}" data-sim="net:bar"><span class="dbar-ic" style="left:30px;top:14px"><svg width="${iosNet ? 20 : 19.7}" height="${iosNet ? 20 : 19.7}" viewBox="0 0 20 20" style="display:block"><circle cx="10" cy="10" r="10" fill="${iosNet ? '#fa5151' : '#e45a54'}"/><path d="M10 4.6v6.8" stroke="#fff" stroke-width="2" stroke-linecap="round"/><circle cx="10" cy="14.8" r="1.2" fill="#fff"/></svg></span><span class="dbar-t">${esc(scene.netError === true ? (iosNet ? '当前网络不可用，请检查你的网络设置' : '当前无法连接网络，可检查网络设置是否正常。') : scene.netError)}</span>${iosNet ? '<span style="position:absolute;right:18px;top:18.5px"><svg width="6.5" height="11.5" viewBox="0 0 8 14" style="display:block"><path d="M1.2 1.2 6.8 7l-5.6 5.8" fill="none" stroke="#736b6b" stroke-width="1.6"/></svg></span>' : ''}</div>` : '';
  const listBody = sy ? `<div class="list" style="position:absolute;left:0;right:0;top:${96 - sy}px">${nbar}${dbar}${rowsHTML}</div>` : `<div class="list">${nbar}${dbar}${rowsHTML}</div>`;
  const searchStrip = `<div class="search" data-sim="search:open"><div class="search-f">${icon('search-outlined', 22, t.color.placeholder)}<span>搜索</span></div></div>`;
  const navSearch = scene.navSearch ?? sy > t.search.stripHeight;
  if (t.platform === 'android') {
    // Android: no space before the count, search and + in the nav, no search strip.
    const atitle = (scene.title || '微信') + (total ? `(${total > 99 ? '99+' : total})` : '');
    return `
    <div class="top atop"${sy ? ' style="position:relative;z-index:3"' : ''}>${statusBar(scene.statusBar, dev, t)}
      <div class="nav anav"><div class="nav-title">${esc(atitle)}</div>
        <div class="anav-right"><span class="anav-ic" data-sim="search:open">${icon('search-outlined', 24, t.color.navText)}</span><span class="plus" data-sim="plus:open">${icon('add-outlined', 15, t.color.navText)}</span></div></div>
    </div>
    ${listBody}
    ${tabbar({ active: 'chats', labels: scene.tabLabels, badges: { chats: total || null, ...(scene.tabBadges || {}) } }, dev, t)}${scene.popup ? rowPopup(scene.popup, ordered, t, dev) : ''}`;
  }
  const title = (scene.title || '微信') + (scene.netError ? ' (未连接)' : total ? ` (${total > 99 ? '99+' : total})` : '');
  return `
    <div class="top"${sy ? ` style="position:relative;z-index:3;box-shadow:0 .5px 0 ${t.color.navLine || '#d5d5d5'}"` : ''}>${statusBar(scene.statusBar, dev, t)}
      <div class="nav"><div class="nav-title">${esc(title)}</div>
        <div class="nav-right">${navSearch ? `<span class="nav-srch" data-sim="search:open">${icon('search-outlined', 24, t.color.navText)}</span>` : ''}<div class="plus" data-sim="plus:open">${icon('add-outlined', 14, t.color.navText)}</div></div></div>
      ${sy ? '' : searchStrip}
    </div>
    ${sy ? `<div class="list" style="position:absolute;left:0;right:0;top:${dev.statusBar + t.nav.height - sy}px">${searchStrip}${nbar}${dbar}${rowsHTML}</div>` : `<div class="list">${nbar}${dbar}${rowsHTML}</div>`}
    ${tabbar({ active: 'chats', badges: { chats: total || null, ...(scene.tabBadges || {}) } }, dev, t)}${scene.popup ? rowPopup(scene.popup, ordered, t, dev) : ''}`;
}

// ---------- shared nav for inner pages ----------
// slots: per-icon slot widths ({search: 56}) and padR: right padding, where a screen spaces its nav icons differently.
function innerNav({ title = '', backBadge, right = [], bg, divider, sb, personBadge, subtitle, titleArrow, muted, slots = {}, padR }, t, dev) {
  const rightIcons = right
    .map((r) => {
      if (slots[r] != null) return innerNav.icon(r, t, personBadge).replace(/style="width:\d+px/, `style="width:${slots[r]}px`);
      return innerNav.icon(r, t, personBadge);
    })
    .join('');
  return innerNav.wrap({ title, backBadge, bg, divider, sb, subtitle, titleArrow, muted, padR }, rightIcons, t, dev);
}
innerNav.icon = (r, t, personBadge) => {
  if (r === 'person') return `<span class="ni" data-sim="nav:person" style="width:40px;position:relative">${icon('me-outlined', 24, t.color.navText)}${personBadge ? `<span class="badge" style="right:-2px;top:-8px">${esc(personBadge)}</span>` : ''}</span>`;
  if (r === 'search') return `<span class="ni" style="width:40px">${icon('search-outlined', 24, t.color.navText)}</span>`;
  if (r === 'more') return `<span class="ni" data-sim="nav:more" style="width:40px">${icon('more-outlined', 24, t.color.navText)}</span>`;
  // 「听」 (iOS 公众号 folder): headphones, red dot when there is something new (oa-folder-kankan.png)
  if (r === 'listen' || r === 'listen-dot') return `<span class="ni" style="width:40px"><svg width="24" height="24" viewBox="0 0 24 24" style="display:block;overflow:visible"><path d="M4.4 15.5V11.6a7.6 7.6 0 0 1 15.2 0v3.9" fill="none" stroke="${t.color.navText}" stroke-width="1.3"/><rect x="4.6" y="12.4" width="3.7" height="7.2" rx="1.85" fill="none" stroke="${t.color.navText}" stroke-width="1.2" transform="rotate(-8 6.45 16)"/><rect x="15.7" y="12.4" width="3.7" height="7.2" rx="1.85" fill="none" stroke="${t.color.navText}" stroke-width="1.2" transform="rotate(8 17.55 16)"/>${r === 'listen-dot' ? `<circle cx="23.9" cy="1.9" r="4" fill="${t.color.red}"/>` : ''}</svg></span>`;
  if (r === 'gear') return `<span class="ni" style="width:32px">${icon('setting-outlined', 24, t.color.navText)}</span>`;
  if (r === 'menu') return t.platform === 'android'
    ? `<span class="ni" style="width:40px"><svg width="16.7" height="14" viewBox="0 0 16.7 14" style="display:block"><path d="M0 1.2h16.7M0 7h16.7M0 12.8h16.7" stroke="${t.color.navText}" stroke-width="1.4"/></svg></span>`
    : `<span class="ni" style="width:40px"><svg width="18" height="14" viewBox="0 0 18 14" style="display:block"><path d="M1 1.5h16M1 7h16M1 12.5h16" stroke="${t.color.navText}" stroke-width="1.6" stroke-linecap="round"/></svg></span>`;
  return '';
};
innerNav.wrap = ({ title, backBadge, bg, divider, sb, subtitle, titleArrow, muted, padR }, rightIcons, t, dev) => {
  const bb = backBadge ? `<span class="nb">${esc(backBadge)}</span>` : '';
  return `<div class="top" style="background:${bg}">${statusBar(sb || {}, dev, t)}
    <div class="nav inner${divider ? ' div' : ''}"><span class="back" data-sim="nav:back">${icon('back-outlined', 24, t.color.navText)}${bb}</span>
      ${subtitle != null || titleArrow ? `<div class="nav-title nt2"${titleArrow ? ' data-sim="nav:profile"' : ''}><span class="nt2-t">${esc(title)}${titleArrow ? `<span class="nt2-a">${icon('arrow-outlined', 22, t.color.navText)}</span>` : ''}</span>${subtitle != null ? `<span class="nt2-s">${esc(subtitle)}</span>` : ''}</div>` : `<div class="nav-title">${esc(title)}${muted ? `<span class="nt-mute">${icon('bellring-off-outlined', t.nav.muteSize || 16, t.nav.muteColor || '#b2b2b2')}</span>` : ''}</div>`}<div class="nav-right2"${padR != null ? ` style="padding-right:${padR}px"` : ''}>${rightIcons}</div></div></div>`;
};

// ---------- chat page ----------
// iOS CoreText compresses CJK brackets and lets a paragraph-final full stop hang
// past the line end; Chrome does neither, so emulate both to wrap like the phone.
// WeChat's own emoji are written the way WeChat stores them, 「[捂嘴笑]」. Known names draw
// the official image when the host has one (key emoji-<pinyin>), else a close Unicode
// emoji; unknown names stay as the bracket text, as WeChat shows them.
const WX_EMOJI = {
  微笑: ['weixiao', '🙂'], 撇嘴: ['piezui', '😕'], 色: ['se', '😍'], 发呆: ['fadai', '😳'], 流泪: ['liulei', '😭'],
  害羞: ['haixiu', '😊'], 呲牙: ['ciya', '😁'], 偷笑: ['touxiao', '🤭'], 捂嘴笑: ['wuzuixiao', '🤭'], 捂脸: ['wulian', '🤦'],
  奸笑: ['jianxiao', '😏'], 机智: ['jizhi', '🤓'], 皱眉: ['zhoumei', '😟'], 耶: ['ye', '✌️'], 强: ['qiang', '👍'],
  握手: ['woshou', '🤝'], 抱拳: ['baoquan', '🙏'], OK: ['ok', '👌'], 玫瑰: ['meigui', '🌹'], 爱心: ['aixin', '❤️'],
  旺柴: ['wangchai', '🐶'], 庆祝: ['qingzhu', '🎉'], 红包: ['hongbao', '🧧'],
};
function wxEmoji(html, t) {
  return html.replace(/\[([^\[\]<>]{1,4})\]/g, (all, name) => {
    const e = WX_EMOJI[name];
    if (!e) return all;
    const art = offArt(`emoji-${e[0]}`, t);
    return art ? `<span class="wxe" title="[${name}]">${art}</span>` : `<span class="emo" title="[${name}]">${e[1]}</span>`;
  });
}
// iOS sets Latin letters and digits in a bubble without the CJK text's -0.41pt tracking (service-chat-me-bubbles.png,
// 2026-12-02: 「OK，明天 9:30 再看 v2 版本」 is 6pt wider than with uniform tracking). Runs of Latin / digits (with the
// spaces and : . / + - inside them) get their own span when the version sets chat.latinTracking.
function latin(h, t) {
  if (t.chat?.latinTracking == null) return h;
  return h.replace(/(?<![&\u0001\w])[A-Za-z0-9]+(?:[ :.\/+\-]+[A-Za-z0-9]+)*/g, (w) => `<span class="lt">${w}</span>`);
}
function cjkText(raw, t) {
  return raw
    .split('\n')
    .map((para) =>
      latin(esc(para), t)
        .replace(/^ +/, (sp) => '&nbsp;'.repeat(sp.length))
        .replace(/[「『（【]/g, (ch) => `<span class="po">${ch}</span>`)
        .replace(/[」』）】]/g, (ch) => `<span class="pc">${ch}</span>`)
        .replace(/[《》]/g, (ch) => `<span class="pb">${ch}</span>`)
        .replace(/([^>])([。！？])$/, '<span class="nw">$1<span class="ph">$2</span></span>')
        // Mid-paragraph closing punctuation may be squeezed to half width at a line end
        // (iOS CoreText does this; Chrome cannot): marked here, fitted by FIT_PUNCT.
        .replace(/([，、。；：！？])(?!<\/span>)/g, '<span class="cp">$1</span>')
        // Two punctuation marks in a row: iOS sets the second one half width (」， ）： ）。).
        .replace(/(<span class="pc">[」』）】]<\/span>)<span class="cp">([，、；：])<\/span>/g, '$1<span class="cp adj">$2</span>')
        // Emoji draw about 1.2× the text size in WeChat bubbles (iOS: a 👋 in 17pt text is 19pt tall).
        .replace(/\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}|[\u{1F3FB}-\u{1F3FF}])*/gu, (e) => `<span class="emo">${e}</span>`),
    )
    .map((h) => wxEmoji(h, t))
    .join('<br>');
}
// Mini-program card cover: any avatar/image value, or {page:{tag,text,footer}} for a
// dark "page" card like LivePage shares (5:4, drawn by the mini program, not WeChat).
function mpCover(cv, seed, t) {
  if (cv && cv.page) {
    const p = cv.page;
    return `<div class="mpc-page"><div class="mpc-pg-glow"></div>${p.tag ? `<span class="mpc-pg-tag">${esc(p.tag)}</span>` : ''}
      <div class="mpc-pg-t">${esc(p.text || '')}</div>${p.footer ? `<div class="mpc-pg-f"><span class="mpc-pg-dot"></span>${esc(p.footer)}</div>` : ''}</div>`;
  }
  return avatarInner(cv ?? 'auto:scenery', seed, t);
}
// The mini-program 「S」 alone (card footers, share card): width w, ink edge to ink edge.
function mpGlyph(color, w, t) {
  return offArt('mp-glyph', t, w, +(w * 10.6 / 11.3).toFixed(2)) || `<svg width="${w}" height="${(w * 10.6 / 11.3).toFixed(2)}" viewBox="3.35 3.75 11.3 10.6" style="display:block;flex:none"><path d="M12.3 9.15A2.2 2.2 0 1 0 9 7.25V10.85A2.2 2.2 0 1 1 5.7 8.95" fill="none" stroke="${color}" stroke-width="1.3" stroke-linecap="round"/></svg>`;
}
function linkIcon(color, size = 12) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 12 12" style="display:block"><path d="M5 7l2-2M4.2 5.6 3 6.8a1.8 1.8 0 0 0 2.5 2.5l1.2-1.2M7.8 6.4 9 5.2a1.8 1.8 0 0 0-2.5-2.5L5.3 3.9" stroke="${color}" stroke-width="1.1" fill="none" stroke-linecap="round"/></svg>`;
}
// ---------- more message kinds (loop 22, 2026-12-02: sent to 文件传输助手 from both phones) ----------
// 位置 (location), 名片 (card), 文件 (file), 视频 (video), 视频号 (channels) and 聊天记录 (record, a 合并转发). Cards are white with
// a white tail on either side; video and 视频号 have no bubble. Measured on filehelper-messages / -merged / -channels.png
// (Android 8.0.79) and filehelper-loc-card / -merged / -channels.png (iOS 8.0.80). iOS 文件 and 视频 were not sent (no file in
// the test account's chats; the album picker hangs the iPhone driver): drawn with the iOS card metrics, not seen.
const XCARD_TYPES = new Set(['location', 'card', 'file', 'video', 'channels', 'record']);
const PLAY_RING = (d) => `<svg width="${d}" height="${d}" viewBox="0 0 40 40" style="display:block"><circle cx="20" cy="20" r="18.9" fill="rgba(0,0,0,.12)" stroke="#fff" stroke-width="1.9"/><path d="M16 12.6v14.8a.6.6 0 0 0 .9.5l11.3-7.4a.6.6 0 0 0 0-1L16.9 12.1a.6.6 0 0 0-.9.5z" fill="#fff"/></svg>`;
// The 视频号 mark (two crossed loops), white.
const CHANNELS_MARK = (w) => `<svg width="${w}" height="${(w * 15) / 18}" viewBox="0 0 18 15" style="display:block"><path d="M1.6 2.2c1.6-.6 3.3.6 4.6 3.2L9 11.2l2.8-5.8c1.3-2.6 3-3.8 4.6-3.2 1.5.6 1.6 2.9.4 6.1-1.2 3.1-3.4 5.6-5.1 5.6S7.8 12.4 6.6 9.9L5.4 7.4M1.6 2.2C.1 2.8 0 5.1 1.2 8.3c1.2 3.1 3.4 5.6 5.1 5.6 1.2 0 2.2-1 3-2.4" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
// File-type tile: a page with a folded corner, the extension on it (PDF red; Word blue; Excel green; PPT orange; zip / others grey).
const FILE_COLORS = { pdf: '#d65553', doc: '#4b7cdc', docx: '#4b7cdc', xls: '#3fa45f', xlsx: '#3fa45f', csv: '#3fa45f', ppt: '#e2703a', pptx: '#e2703a', zip: '#8b8b8b', txt: '#8b8b8b' };
function fileTile(ext, w, h, t) {
  const e = String(ext || 'file').toLowerCase(), col = FILE_COLORS[e] || '#8b8b8b';
  const art = offArt('file-' + e, t, w, h);
  if (art) return art;
  const f = (w * 0.3).toFixed(2);
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display:block"><path d="M3 0H${w - f}L${w} ${f}V${h - 3}a3 3 0 0 1-3 3H3a3 3 0 0 1-3-3V3a3 3 0 0 1 3-3z" fill="${col}"/><path d="M${w - f} 0V${f}H${w}z" fill="#000" fill-opacity=".18"/><text x="${w / 2}" y="${h * 0.66}" text-anchor="middle" font-size="${(w * 0.33).toFixed(1)}" font-weight="700" fill="#fff" font-family="-apple-system,'PingFang SC',sans-serif">${esc(e.toUpperCase().slice(0, 4))}</text></svg>`;
}
// A drawn map tile when the scene gives none: pale land, a road and water, and WeChat's green pin in the middle.
function mapTile(m, t) {
  const pin = `<svg width="25" height="40" viewBox="0 0 25 40" style="position:absolute;left:50%;top:50%;margin:-27px 0 0 -12.5px"><path d="M12.5 22v15" stroke="#58be6a" stroke-width="3" stroke-linecap="round"/><circle cx="12.5" cy="12.5" r="12.5" fill="#58be6a"/><circle cx="12.5" cy="12.5" r="5" fill="#fff"/></svg>`;
  const bg = m.map != null ? avatarInner(m.map, m.title || 'map', t) : `<svg width="100%" height="100%" viewBox="0 0 240 96" preserveAspectRatio="none" style="display:block"><rect width="240" height="96" fill="#eaf1ea"/><path d="M180 0h60v96h-80c10-30 30-40 20-96z" fill="#a8d4f5"/><path d="M-5 20C60 30 100 60 130 100" stroke="#c9ccd8" stroke-width="9" fill="none"/><path d="M30 0c10 40 0 70-10 96M60 40h120" stroke="#fff" stroke-width="2.5" fill="none"/></svg>`;
  return `<div class="xl-map">${bg}${m.pin === false ? '' : pin}</div>`;
}
function xcard(m, t, name, me) {
  const n = name ? ' named' : '';
  const sm = sim(m);
  if (m.type === 'video') {
    const w = m.w || 109.7, h = m.h || 200;
    return `<div class="xv${n}"${sm} style="width:${w}px;height:${h}px">${avatarInner(m.cover ?? m.src ?? 'auto:scenery', m.title || 'video', t)}<span class="xv-p">${PLAY_RING(t.platform === 'android' ? 40 : 40)}</span>${m.duration ? `<span class="xv-d">${esc(m.duration)}</span>` : ''}${m.progress != null ? `<span class="xv-up"></span>` : ''}</div>`;
  }
  if (m.type === 'channels') {
    const X = t.platform === 'android' ? { w: 200, h: 150 } : { w: 207, h: 155 };
    const w = m.w || X.w, h = m.h || X.h;
    return `<div class="xch${n}"${sm} style="width:${w}px;height:${h}px">${avatarInner(m.cover ?? 'auto:scenery', m.author || 'channels', t)}<span class="xv-p">${PLAY_RING(40)}</span><span class="xch-a">${offArt('channels-mark', t) || CHANNELS_MARK(18)}<span>${esc(m.author || '')}</span></span></div>`;
  }
  let inner = '';
  if (m.type === 'location') {
    inner = `<div class="xl-t">${esc(m.title || '')}</div><div class="xl-s">${esc(m.address || '')}</div>${mapTile(m, t)}`;
  } else if (m.type === 'card') {
    const android = t.platform === 'android';
    const oa = (m.kind || m.cardKind || 'oa') === 'oa';
    const sub = android && (m.company || m.sub) ? `<div class="xk-c"><span>${esc(m.company || m.sub)}</span>${m.verified ? `<span class="xk-v">${offArt('card-verified', t) || VERIFIED}</span>` : ''}</div>` : '';
    inner = `<div class="xk-h${sub ? ' two' : ''}"><span class="xk-av${oa ? ' round' : ''}">${avatarInner(m.cardAvatar ?? m.cardIcon, m.name, t)}</span><div class="xk-tx"><div class="xk-n">${esc(m.name || '')}</div>${sub}</div></div><div class="xk-l">${esc(m.label || (oa ? '公众号名片' : '个人名片'))}</div>`;
  } else if (m.type === 'file') {
    const ext = m.ext || String(m.name || '').split('.').pop();
    inner = `<div class="xf-tx"><div class="xf-n">${esc(m.name || '')}</div><div class="xf-s">${esc(m.size || '')}</div></div><span class="xf-i">${fileTile(ext, 38, 48, t)}</span>`;
  } else if (m.type === 'record') {
    inner = `<div class="xr-t">${esc(m.title || '聊天记录')}</div><div class="xr-ls">${(m.lines || []).map((l) => esc(l)).join('<br>')}</div><div class="xr-lb">${esc(m.label || '聊天记录')}</div>`;
  }
  return `<div class="bubble xc x-${m.type}${n}"${sm}>${inner}${m.pressed ? '<i class="m-pressed"></i>' : ''}</div>`;
}
function xcardCss(t) {
  const A = t.platform === 'android';
  const common = `
  .bubble.xc{background:#fff;overflow:visible}
  .msg.me .bubble.xc::before{border-left-color:#fff}
  .bubble.xc::before{border-right-color:#fff}
  .xl-t,.xf-n,.xk-n,.xr-t{color:${t.color.text};white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .xl-map{position:relative;overflow:hidden}
  .xk-h{display:flex;align-items:center}.xk-av{flex:none;overflow:hidden}.xk-av.round{border-radius:50%}.xk-tx{min-width:0;flex:1}
  .xk-c{display:flex;align-items:center;min-width:0}.xk-c>span:first-child{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.xk-v{flex:none}
  .x-file{display:flex;align-items:flex-start}.xf-tx{flex:1;min-width:0}.xf-i{flex:none}
  .xr-t{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
  .xr-ls{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;color:#737373}
  .xv,.xch{position:relative;overflow:hidden;background:#000}
  .xv>:first-child,.xch>:first-child{width:100%;height:100%}
  .xv-p{position:absolute;left:50%;top:50%;margin:-20px 0 0 -20px}
  .xv-d{position:absolute;color:#fff;text-shadow:0 0 2px rgba(0,0,0,.4)}
  .xch-a{position:absolute;display:flex;align-items:center;color:#fff;white-space:nowrap;text-shadow:0 0 2px rgba(0,0,0,.3)}`;
  return common + (A ? `
  .bubble.xc{width:250px;border-radius:4px}
  .x-location{padding:9.9px 6px 6px}
  .xl-t{padding:0 12px 0 4.7px;font-size:17px;line-height:24px}
  .xl-s{padding:0 20px 0 4.7px;margin-top:2.4px;font-size:14px;line-height:20px;color:#737373;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .xl-map{height:96px;margin-top:7.7px}
  .x-card{height:89px;padding:10px 11px 0 10px}
  .xk-av{width:44px;height:44px;margin-right:10px}
  .xk-n{font-size:17px;line-height:22px;margin-top:1px}
  .xk-c{margin-top:0}
  .xk-c{font-size:14px;line-height:20px;color:#737373;margin-top:1px}.xk-v{margin-left:4px}
  .xk-l{margin-top:9px;font-size:13px;line-height:18px;color:#737373}
  .x-file{height:68.7px;padding:10.3px 15px 0 10.7px}
  .xf-n{font-size:17px;line-height:24px;margin-top:1px}
  .xf-s{font-size:14px;line-height:20px;color:#737373;margin-top:4px}
  .xf-i{margin-left:12px}
  .x-record{padding:9.2px 12px 7.7px 11px}
  .xr-t{font-size:17px;line-height:25.6px}
  .xr-ls{margin-top:1.3px;font-size:14px;line-height:20.7px;max-height:62.1px}
  .xr-lb{margin-top:5.6px;font-size:13px;line-height:18px;color:#737373}
  .xv,.xch{border-radius:4px}
  .xv-d{right:7.5px;bottom:6.5px;font-size:15px;line-height:20px}
  .xch-a{left:12.3px;bottom:6.3px;gap:6px;font-size:15px}
  .xch{margin-right:-1px}` : `
  .bubble.xc{width:258px;border-radius:4px;letter-spacing:-0.41px}
  .x-location{padding:8.5px 0 0}
  .x-location .xl-map{border-radius:0 0 4px 4px}
  .xl-t{padding:0 12px 0 13px;font-size:17px;line-height:24px}
  .xl-s{padding:0 20px 0 13px;margin-top:.5px;font-size:12px;line-height:17px;color:#b2b2b2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .xl-map{height:95.5px;margin-top:3.5px}
  .x-card{height:82px;padding:10px 12px 0 10px}
  .xk-av{width:40px;height:40px;margin-right:9px}
  .xk-n{font-size:17px;line-height:24px}
  .xk-c{font-size:13px;line-height:18px;color:#737373}.xk-v{margin-left:4px}
  .xk-l{margin-top:8px;font-size:12px;line-height:17px;color:#737373}
  .x-file{height:68px;padding:11px 14px 0 13px}
  .xf-n{font-size:17px;line-height:24px}
  .xf-s{font-size:12px;line-height:17px;color:#b2b2b2;margin-top:3px}
  .xf-i{margin-left:12px}
  .x-record{padding:8px 12px 7px 10px}
  .xr-t{font-size:17px;line-height:24px}
  .xr-ls{margin-top:1.2px;font-size:14px;line-height:20.5px;max-height:61.5px}
  .xr-lb{margin-top:6.3px;font-size:12px;line-height:17px;color:#737373}
  .xv,.xch{border-radius:4px}
  .xv-d{right:7px;bottom:6px;font-size:13px;line-height:18px}
  .xch-a{left:12px;bottom:9px;gap:6px;font-size:14px}`);
}
function message(m, t, prev) {
  const c = t.chat;
  // 「以下为新消息」 line where the unread start, after tapping the top 「N条新消息」 pill (group-chat-new-msg-divider.png Android,
  // service-chat-new-msg-divider-loop15.png iOS, 2026-12-02): #a5a5a5 13px text between two #d5d5d5 hairlines of fixed length.
  if (m.type === 'divider') { const a = t.platform === 'android'; const ln = `<i style="display:block;width:${a ? 66.7 : 106.5}px;height:1px;background:#d5d5d5;transform:scaleY(${a ? 0.34 : 0.5})"></i>`; return `<div class="m-div" style="margin-top:${m.gapTop ?? (prev ? c.beforeTime : 0)}px;gap:${a ? 8.3 : 15.5}px${a ? ';font-size:12px;margin-bottom:8px' : ''}">${ln}<span>${esc(m.text || '以下为新消息')}</span>${ln}</div>`; }
  if (m.type === 'time') return `<div class="m-time" style="margin-top:${prev ? (prev.type === 'template' && c.beforeTimeAfterCard != null ? c.beforeTimeAfterCard : c.beforeTime) : 0}px">${esc(m.text)}</div>`;
  // 撤回 notice (group-chat-self-recall.png / group-chat-other-recall.png iOS, group-chat-self-recall.png Android, 2026-12-02): my own
  // recall reads 「你撤回了一条消息」 + the blue 「重新编辑」 (text messages only, for a few minutes); someone else's
  // 「"X" 撤回了一条消息」 with straight quotes. Set like the grey system notices.
  if (m.type === 'recall') {
    const v = c.recall || {};
    const mine = !m.sender || m.from === 'me';
    const txt = mine ? `你撤回了一条消息${m.reedit === false ? '' : `<span class="m-sys-l" data-sim="${esc(m.simId ? m.simId.replace(/^msg:/, 'reedit:') : 'reedit')}" style="margin-left:${v.linkGap ?? 6}px">重新编辑</span>`}` : `"${esc(m.sender)}" 撤回了一条消息`;
    const top = m.gapTop ?? (prev ? (prev.type === 'time' ? c.sysAfterTime : prev.type === 'recall' ? (v.gap ?? c.sysGap) : prev.type === 'system' ? c.sysGap : (v.before ?? c.sysBefore ?? c.beforeTime)) : 0);
    return `<div class="m-sys m-rc"${sim(m)} style="margin-top:${top}px">${txt}</div>`;
  }
  // 拍一拍 notice (group-chat-pat.png iOS + Android, 2026-12-02 12:51: LLLL double-tapped Ron's avatar once in the internal
  // group). Same 14px centred line as the grey notices but darker (#6b6b6b on both); iOS sets it semibold with spaces around
  // 「拍了拍」 and shows the patted member's group nickname even on that member's own phone; Android regular, no spaces,
  // 「我拍了拍"X"」 on the patter's phone. `actor` / `target`: a name, or "me" (→ 我); `suffix`: the patted member's own
  // 拍一拍 suffix text, when they set one.
  if (m.type === 'pat') {
    const a = t.platform === 'android', P = c.pat || {};
    const nm = (x) => (x === 'me' ? '我' : `"${esc(x)}"`);
    const sp = a ? '' : ' ';
    const txt = m.text ? esc(m.text) : `${nm(m.actor || 'me')}${sp}拍了拍${sp}${nm(m.target || '')}${m.suffix ? esc(m.suffix) : ''}`;
    const top = m.gapTop ?? (prev ? (prev.type === 'time' ? (P.afterTime ?? c.sysAfterTime) : prev.type === 'pat' || prev.type === 'system' || prev.type === 'recall' ? c.sysGap : (P.before ?? c.sysBefore ?? c.beforeTime)) : 0);
    return `<div class="m-sys m-pat"${sim(m)} style="margin-top:${top}px;margin-bottom:${P.after || 0}px;color:#6b6b6b${a ? "" : ";font-weight:600"}">${txt}</div>`;
  }
  if (m.type === 'system') {
    // Grey centred notice (邀请入群 / 安全提示); names in `links` are drawn in link blue.
    let txt = esc(m.text || '');
    for (const l of m.links || []) txt = txt.split(esc(l)).join(`<span class="m-sys-l">${esc(l)}</span>`);
    txt = txt.replace(/\n/g, '<br>'); // a phone line break pinned in the scene
    // `gapTop`: a measured margin for a notice whose spacing is not modelled yet (the Android rename notice sits 12.7dp
    // lower under its time stamp than the group-invite notices do, service-chat-welcome-history.png)
    const top = m.gapTop ?? (prev ? (prev.type === 'system' ? c.sysGap : prev.type === 'time' ? c.sysAfterTime : (c.sysBefore ?? c.beforeTime)) : 0);
    return `<div class="m-sys"${sim(m)} style="margin-top:${top}px${/\n/.test(m.text || '') ? ';white-space:nowrap' : ''}">${txt}</div>`;
  }
  if (m.type === 'broadcast') {
    // A subscription account's 群发 text (Android 8.0.79, service-chat-welcome-history.png): no avatar or bubble, a full-width
    // white card like the template card, the text set at chat size on 24.5dp lines with 32dp side padding.
    const top = prev ? (prev.type === 'time' ? (c.cardAfterTime ?? c.afterTime) : c.cardGap) : 0;
    return `<div class="tc bc"${sim(m)} style="margin-top:${top}px"><div class="tx bc-tx"><span class="tx-in">${cjkText(m.text || '', t)}</span></div></div>`;
  }
  if (m.type === 'template') {
    const tc = t.templateCard;
    // iOS sizes the label column to the longest label: values start valueGap after it (99.5pt with 5-character
    // labels, 84.5pt with 4; service-chat-template-card / service-chat-bizsend-card, 8.0.80).
    const longest = Math.max(0, ...(m.rows || []).map(([k]) => [...String(k)].length));
    const vx = m.valueX ?? (tc.valueGap != null && longest ? longest * tc.rowSize + tc.valueGap : null);
    const rows = (m.rows || [])
      .map(([k, v]) => `<div class="tc-row${m.wrap ? ' wrap' : ''}"><span class="tc-k"${vx != null ? ` style="width:${vx}px"` : ''}>${esc(k)}</span><span class="tc-v">${latin(esc(v), t)}</span></div>`)
      .join('');
    const top = prev ? (prev.type === 'time' ? (c.cardAfterTime ?? c.afterTime) : c.cardGap) : 0;
    return `<div class="tc"${sim(m)} style="margin-top:${top}px">
      <div class="tc-head"><span class="tc-title">${esc(m.title || '')}</span>
        ${m.bell === false ? '' : `<span class="tc-ic" style="right:55px">${icon('bellring-on-outlined', 18, tc.iconColor)}</span>`}
        <span class="tc-ic" style="right:${tc.moreRight ?? 19}px">${icon('more-outlined', 24, tc.iconColor)}</span></div>
      <div class="tc-rows">${rows}</div>
      <div class="tc-act"><span>${esc(m.action || '查看详情')}</span><span class="tc-chev">${icon('arrow-outlined', 24, tc.chevColor || '#b2b2b2')}</span></div>
    </div>`;
  }
  const me = m.from === 'me';
  const name = m.sender && !me ? `<div class="m-name">${esc(m.sender)}</div>` : '';
  // Un-named bubbles in a 1:1 chat sit closer on Android (kf-chat.png): plainGap / plainAfterTime.
  const plain = !name && c.plainGap != null && prev && !['time', 'system', 'template'].includes(prev.type) && !(prev.sender && prev.from !== 'me');
  const top = prev ? (prev.type === 'time' ? (!name && c.plainAfterTime != null ? c.plainAfterTime : c.afterTime) : prev.type === 'system' && c.afterSystem != null ? c.afterSystem : prev.type === 'template' && c.afterCard != null ? c.afterCard : plain ? c.plainGap : c.switchGap != null && !['time', 'system', 'template'].includes(prev.type) && (prev.from === 'me') !== (m.from === 'me') ? c.switchGap : name && c.namedGap != null && prev.sender && prev.from !== 'me' && ['text', 'voice', 'sticker'].includes(prev.type) && ['text', 'voice', 'sticker'].includes(m.type) ? c.namedGap : me && c.meGap != null && prev.from === 'me' && !['time', 'system', 'template'].includes(prev.type) ? c.meGap : c.msgGap) : c.msgGap;
  let body;
  if (m.type === 'miniprogram') {
    const mp = t.mpCard;
    body = `<div class="bubble mpc${name ? ' named' : ''}"${sim(m)}>
      <div class="mpc-h"><span class="mpc-ic">${avatarInner(m.appIcon ?? { text: (m.appName || '?').slice(0, 1), color: '#07c160' }, m.appName, t)}</span><span class="mpc-an">${esc(m.appName || '')}</span></div>
      <div class="mpc-t">${esc(m.title || '')}</div>
      <div class="mpc-cv">${mpCover(m.cover, m.title, t)}</div>
      <div class="mpc-f">${mpGlyph(mp.footerIcon || '#7f7f7f', mp.footerIconW || 12.7, t)}<span>小程序</span></div></div>`;
  } else if (m.type === 'link') {
    body = `<div class="bubble lc${name ? ' named' : ''}"${sim(m)}>
      <div class="lc-title">${esc(m.title || '')}</div>
      <div class="lc-mid"><div class="lc-desc">${esc(m.desc || '')}</div><div class="lc-thumb">${avatarInner(m.thumb ?? 'auto:scenery', m.title, t)}</div></div>
      <div class="lc-src">${linkIcon('#737373')}<span>${esc(m.source || '')}</span></div>${m.pressed ? '<i class="m-pressed"></i>' : ''}</div>`;
  } else if (m.type === 'voice') {
    // Voice message (group-chat-mine-sticker-voice.png iOS mine, group-chat-voice-quote-recall.png Android theirs, 2026-12-02):
    // the bubble is sized by the length, 「3"」 and the sound glyph (a wedge + two arcs) facing the sender's side; theirs
    // unplayed carries a red dot after the bubble, and Android also a grey 「转文字」 pill (seen on a 3" voice, not on a 10" one:
    // `transcribe: false`). Width: 9pt / 9dp per second from 3 to 10 s (measured on both, loop 19); beyond 10 s assumed.
    const v = c.voice, sec = Math.max(1, Math.round(m.seconds || m.duration || 1));
    const w = Math.min(v.maxW, v.w3 + v.perSec * (Math.min(sec, 10) - 3) + v.perTen * Math.max(0, Math.min(sec, 60) - 10));
    const gl = `<span class="vc-g"${me ? ' style="transform:scaleX(-1)"' : ''}>${VOICE_GLYPH}</span>`;
    const secs = `<span class="vc-s">${sec}"</span>`;
    body = `<div class="bubble vc${me ? ' me' : ''}${name ? ' named' : ''}"${sim(m)} style="width:${w}px">${me ? secs + gl : gl + secs}</div>`;
    const extra = !me && m.unplayed !== false && !m.played ? `<span class="vc-dot"></span>${(m.transcribe ?? v.transcribe) ? '<span class="vc-tt" data-sim="voice:transcribe">转文字</span>' : ''}` : '';
    if (extra) body = `<div class="m-row vc-row${name ? ' named' : ''}">${body}${extra}</div>`;
  } else if (m.type === 'sticker') {
    // 表情 / sticker (group-chat-mine-sticker-voice.png iOS, group-chat-voice-quote-recall.png Android): no bubble, the art on the
    // chat ground. \`src\` = an image or avatar-library id; \`sticker: "dice-5"\` uses WeChat's own dice art (renderer/official).
    const sz = m.size ?? c.sticker.size;
    const art = m.sticker ? offArt('sticker-' + m.sticker, t, sz, sz) : null;
    body = `<div class="m-stk${name ? ' named' : ''}"${sim(m)} style="width:${sz}px;height:${sz}px">${art || avatarInner(m.src ?? 'auto:cartoon', m.title || 'sticker', t)}</div>`;
  } else if (m.type === 'image') {
    // Picture messages have no bubble: the image itself, rounded, at its own aspect.
    // `pw`/`ph` (the picture's own pixel size) size it like WeChat does (iOS 8.0.80, service-chat-oa-media-unplayed.png,
    // 2026-12-02: 200×200 → 155pt square, 1920×1080 → 207×115, 1080×1920 → 114×207): about the same area whatever the
    // shape (≈155pt square), the long side at most chat.image.maxLong. Extreme shapes (panoramas, long screenshots) not seen.
    const ci = t.chat.image || {};
    let w = m.w, h = m.h;
    if ((!w || !h) && m.pw && m.ph && ci.side) {
      const r = m.pw / m.ph;
      w = ci.side * Math.sqrt(r); h = ci.side / Math.sqrt(r);
      const k = Math.min(1, ci.maxLong / Math.max(w, h));
      w = Math.round(w * k * 2) / 2; h = Math.round(h * k * 2) / 2;
    }
    w = w || 128; h = h || Math.round(w * 1.6);
    body = `<div class="m-img${name ? ' named' : ''}"${sim(m)} style="width:${w}px;height:${h}px">${avatarInner(m.src ?? 'auto:scenery', m.title || 'img', t)}</div>`;
  } else if (XCARD_TYPES.has(m.type)) {
    body = xcard(m, t, name, me);
  } else {
    // Inline links (keyword replies like 「点这里进群」) are drawn in WeChat link blue. They are
    // swapped for placeholders first so punctuation handling cannot split them.
    const links = (m.links || []).map((l0) => (typeof l0 === 'string' ? { text: l0, mark: m.linkMark, simId: m.linkSimId } : { mark: false, simId: m.linkSimId, ...l0 }));
    let raw = m.text || '';
    links.forEach((l, i) => { raw = raw.split(l.text).join(`\u0001${i}\u0002`); });
    let text = cjkText(raw, t);
    links.forEach((l, i) => {
      text = text.split(`\u0001${i}\u0002`).join(`<span class="m-link"${sim({ simId: l.simId })}>${l.mark ? `<span class="m-lmk">${offArt('mp-link-mark', t, t.chat.linkMark?.size ?? 17.2, t.chat.linkMark?.size ?? 17.2) || MP_LINK_MARK(t.chat.linkMark?.size ?? 17.2)}</span>` : ''}${/^https?:\/\//.test(l.text) ? (t.platform === 'android' ? esc(l.text).replace(/\//g, '/<wbr>') : `<span class="m-url">${esc(l.text)}</span>`) : esc(l.text)}</span>`); // a URL wraps after a 「/」 on Android (chat-copy-toast.png); on iOS it wraps at any character and is set without the bubble's tracking (chat-copy-no-toast.png, 2026-12-01)
    });
    // msgmenu (WeChat customer-service choice links, kf-chat.png): one blue line per choice under the text.
    const choices = m.menu || m.choices || [];
    const menu = choices.length ? `<span class="tx-menu">${choices.map((o) => `<span class="tx-opt"${sim({ simId: o.simId || (o.id != null ? `msgmenu:${o.id}` : undefined) })}>${esc(o.prefix ?? '选：')}${esc(o.text || '')}</span>`).join('')}</span>` : '';
    // selected: the text after a long-press, highlighted with the two green drag handles (chat-msg-menu-text.png)
    if (m.selected) text = `<span class="tx-hl"><i class="tx-hd l"></i>${text}<i class="tx-hd r"></i></span>`;
    body = `<div class="bubble tx${me ? ' me' : ''}${name ? ' named' : ''}${menu ? ' has-menu' : ''}"${sim(m)}><span class="tx-in">${text}${menu}</span></div>`;
  }
  // 引用: the quoted message in a grey box under the bubble, aligned to the bubble's own side (group-chat-quote-sent.png iOS,
  // group-chat-voice-quote-recall.png Android, 2026-12-02): 「sender：text」 on one line, cut with … when long.
  const quote = m.quote ? `<div class="m-qt"${sim({ simId: m.quote.simId })}><span>${esc(m.quote.sender ? m.quote.sender + '：' : '')}${esc(m.quote.text || '')}</span></div>` : '';
  // Android writes the label without spaces (rule aiLabel, Android 8.0.79).
  const ai = m.aiLabel ? `<div class="m-ai">${esc(m.aiLabel === true ? (t.platform === 'android' ? '内容由第三方AI生成' : '内容由第三方 AI 生成') : m.aiLabel)}</div>` : '';
  // `todo: true` (or a text): the link-blue 「设为群待办」 under the owner's own 群公告 message (iOS 8.0.80, group-notice-message.png)
  const todo = m.todo ? `<div class="m-todo" data-sim="${esc(m.todoSimId || 'notice:todo')}" style="margin-top:8px;font-size:13px;line-height:16px;color:${t.color.link};white-space:nowrap">${esc(m.todo === true ? '设为群待办' : m.todo)}</div>` : '';
  // A message that could not be sent: red round「!」 left of my bubble (kf-chat.png).
  const failed = m.failed && me ? `<span class="m-fail" data-sim="${esc(m.simId ? m.simId.replace(/^msg:/, 'resend:') : 'resend')}"><svg viewBox="0 0 22 22" width="${c.failedSize || 21}" height="${c.failedSize || 21}" style="display:block"><circle cx="11" cy="11" r="11" fill="${c.failed || '#fa5151'}"/><rect x="9.9" y="5" width="2.2" height="8.5" rx="1.1" fill="#fff"/><circle cx="11" cy="16.4" r="1.3" fill="#fff"/></svg></span>` : '';
  if (failed) body = `<div class="m-row">${failed}${body}</div>`;
  // After a 「内容由第三方 AI 生成」 label the next message sits 1pt closer than aiAfter leaves before a time stamp
  // (service-chat-me-bubbles.png, iOS 8.0.80, 2026-12-02: kf → kf and kf → my bubble).
  const topAdj = prev && prev.aiLabel && c.aiBeforeMsg ? -c.aiBeforeMsg : 0;
  return `<div class="msg${me ? ' me' : ''}" style="margin-top:${top + topAdj}px">
    <div class="m-av">${avatarInner(m.avatar, m.sender || m.from || 'them', t)}</div>
    <div class="m-body${quote ? ' has-qt' : ''}">${name}${body}${quote}${ai}${todo}</div></div>`;
}
const VOICE_GLYPH = `<svg width="11.5" height="16" viewBox="0 0 11.5 16" style="display:block"><path d="M.3 8 3.6 5.2a3.7 3.7 0 0 1 0 5.6z" fill="currentColor"/><path d="M5.1 3.4a6.4 6.4 0 0 1 0 9.2M7.9.9a10 10 0 0 1 0 14.2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`;
// Keyboard-mode bar of an account with a menu (service-chat-menu-keyboard.png):
// a list-in-circle icon with a small caret switches back to the menu.
// Mini-program text link glyph (service-chat-menu-3.png, iOS and Android): the blue-violet
// mini-program 「S」 (two open loops on one stem) in a pale grey circle.
const MP_LINK_MARK = (size) => `<svg width="${size}" height="${size}" viewBox="0 0 18 18" style="display:block"><circle cx="9" cy="9" r="9" fill="#f2f2f2"/><path d="M12.3 9.15A2.2 2.2 0 1 0 9 7.25V10.85A2.2 2.2 0 1 1 5.7 8.95" fill="none" stroke="#7a8bdc" stroke-width="1.3" stroke-linecap="round"/></svg>`;
// Android 8.0.79 (service-chat-menu-3 / -keyboard.png, Xiaomi): same toggles in a 26.3dp
// circle without the caret, keys and list measured from the phone.
const ANDROID_KBD = `<svg width="26.3" height="26.3" viewBox="0 0 26.3 26.3" style="display:block"><circle cx="13.15" cy="13.15" r="12.45" fill="none" stroke="#191919" stroke-width="1.33"/><g fill="#191919"><rect x="6" y="7.9" width="2.6" height="2.5"/><rect x="10" y="7.9" width="2.6" height="2.5"/><rect x="14" y="7.9" width="2.6" height="2.5"/><rect x="18" y="7.9" width="2.6" height="2.5"/><rect x="6" y="11.9" width="2.6" height="2.5"/><rect x="10" y="11.9" width="2.6" height="2.5"/><rect x="14" y="11.9" width="2.6" height="2.5"/><rect x="18" y="11.9" width="2.6" height="2.5"/><rect x="9.3" y="17.2" width="8" height="2.6"/></g></svg>`;
const ANDROID_MENU_TOGGLE = `<svg width="26.3" height="26.3" viewBox="0 0 26.3 26.3" style="display:block"><circle cx="13.15" cy="13.15" r="12.45" fill="none" stroke="#191919" stroke-width="1.33"/><g fill="#191919"><rect x="6.5" y="7.6" width="2.2" height="2.2"/><rect x="6.5" y="12" width="2.2" height="2.2"/><rect x="6.5" y="16.3" width="2.2" height="2.2"/><rect x="10.2" y="7.7" width="9.8" height="2"/><rect x="10.2" y="12.1" width="9.8" height="2"/><rect x="10.2" y="16.4" width="9.8" height="2"/></g></svg>`;
const MENU_TOGGLE = `<svg width="23" height="26.5" viewBox="0 0 23 26.5" style="display:block"><circle cx="11.5" cy="11.5" r="10.8" fill="none" stroke="#191919" stroke-width="1.4"/><g fill="#191919"><circle cx="7.2" cy="7.9" r=".95"/><circle cx="7.2" cy="11.5" r=".95"/><circle cx="7.2" cy="15.1" r=".95"/></g><path d="M9.6 7.9h6.8M9.6 11.5h6.8M9.6 15.1h6.8" stroke="#191919" stroke-width="1.4" stroke-linecap="round"/><path d="M9.8 24h3.4l-1.7 2.2z" fill="#191919"/></svg>`;
// 「N条新消息」 pill at the screen's right edge. Bottom (new arrivals below, double
// chevron down): Android golden service-chat-menu-3.png. Top (unread above, chevron
// up): iOS golden chat-group.png. `newMessages: N` = bottom; `{count, at:'top'}`.
function newMessagesPill(v, t, dev, kbd) {
  const o = typeof v === 'object' ? v : { count: v };
  const top = o.at === 'top';
  const android = t.platform === 'android';
  const col = android ? '#58be6a' : t.color.green;
  const chev = top
    ? `<svg width="8.5" height="10" viewBox="0 0 8.5 10" style="display:block"><path d="M.8 4.6 4.25 1.4 7.7 4.6M.8 8.6 4.25 5.4 7.7 8.6" fill="none" stroke="${col}" stroke-width="1.15"/></svg>`
    : `<svg width="7" height="10" viewBox="0 0 7 10" style="display:block"><path d="M.6 1 3.5 3.9 6.4 1M.6 5.4 3.5 8.3 6.4 5.4" fill="none" stroke="${col}" stroke-width="1.1"/></svg>`;
  const pos = top ? `top:${dev.statusBar + t.nav.height + 15}px` : `bottom:${t.inputBar.height + (kbd ? t.inputBar.keyboard : dev.homeIndicator) + (android ? 44.3 : 44)}px`;
  return `<div class="nmp${android ? ' nmp-a' : ''}" style="${pos}" data-sim="pill:new-messages"><span class="nmp-c">${chev}</span><span class="nmp-t"><span class="nmp-n">${esc(String(o.count))}</span>条新消息</span></div>`;
}
// Long-press on a message (Android 8.0.79, chat-msg-menu-text.png / chat-msg-menu-link.png, 2026-12-02): a #4c4c4c
// panel (radius 4) 5 actions wide on a 55.9dp pitch, rows 72dp with a #5e5e5e line inset 16dp between them,
// white 24dp glyphs over 13sp labels, and a small arrow pointing at the message. No scrim. Text messages get
// 复制 转发 收藏 删除 多选 / 引用 提醒 连续朗读 翻译 搜一搜 with the whole text selected; a link card has no 复制
// (转发 收藏 引用 删除 多选 / 提醒 连续朗读) and is greyed while pressed. 复制 shows the phone's toast 「已复制」.
const MSG_MENU_KEYS = { 复制: 'copy', 转发: 'forward', 收藏: 'fav', 删除: 'delete', 撤回: 'recall', 多选: 'multi', 引用: 'quote', 提醒: 'remind', 连续朗读: 'read', 翻译: 'translate', 搜一搜: 'search' };
function msgMenu(mm, t) {
  const items = mm.items || ['复制', '转发', '收藏', '删除', '多选', '引用', '提醒', '连续朗读', '翻译', '搜一搜'];
  // iOS 8.0.80 (chat-msg-menu-text.png, 2026-12-01): the same items and colours, a wider panel (305.5pt, radius 8)
  // on a 58.1pt pitch with 73pt rows, filled glyphs, 14pt labels and a smaller arrow.
  const ios = t.platform !== 'android';
  // iOS draws the panel wider over my own message (chat-msg-menu-mine.png / -recallable.png, 2026-12-02): 337.5pt on a
  // 66.1pt pitch. Android keeps 288dp either way. A fresh message of mine (under 2 minutes) has 撤回 in place of 删除.
  const G = ios ? (mm.mine ? { w: 337.5, x0: 3.75, pitch: 66.1, rowH: 73, divH: 73, hAdd: -0.5 } : { w: 305.5, x0: 7.45, pitch: 58.1, rowH: 73, divH: 73, hAdd: -0.5 }) : { w: 288, x0: 4.25, pitch: 55.9, rowH: 72.7, divH: 72.3, hAdd: 0.3 };
  const left = mm.left ?? 70, top = mm.top ?? 210, w = mm.width ?? G.w, rows = Math.ceil(items.length / 5), h = rows * (ios ? 73 : 72) + G.hAdd;
  const glyph = (k) => offArt('msgmenu-' + MSG_MENU_KEYS[k], t, 22, 22) || `<svg width="22" height="22" viewBox="0 0 22 22" style="display:block"><circle cx="11" cy="11" r="8" fill="none" stroke="#fff" stroke-width="1.6"/></svg>`;
  const cells = items.map((k, i) => `<div class="mm-i" data-sim="msgact:${esc(MSG_MENU_KEYS[k] || k)}" style="width:${G.pitch}px;left:${G.x0 + (i % 5) * G.pitch}px;top:${Math.floor(i / 5) * G.rowH}px"><span class="mm-g">${glyph(k)}</span><span class="mm-l">${esc(k)}</span></div>`).join('');
  const lines = Array.from({ length: rows - 1 }, (_, r) => `<i class="mm-div" style="top:${(r + 1) * G.divH}px"></i>`).join('');
  const ax = (mm.arrowX ?? left + w / 2) - left;
  const aw = ios ? 4.75 : 6;
  const arrow = mm.below ? `<i class="mm-ar up" style="left:${ax - aw}px"></i>` : `<i class="mm-ar" style="left:${ax - aw}px"></i>`;
  // at: the held message's simId. Without an explicit top the panel is placed by script: centred on the message
  // (clamped 12dp from the edges), 9.7dp above it including the arrow, or below it when that would cover the status bar.
  const place = mm.at && mm.top == null ? `<script>(function(){var b=document.querySelector('.msg [data-sim="${esc(mm.at)}"]'),p=document.querySelector('.mm');if(!b||!p)return;
    var r=b.getBoundingClientRect(),W=${w},H=${h},cx=(r.left+r.right)/2,L=Math.min(Math.max(cx+2.3-W/2,12),innerWidth-12-W),T=r.top-9.7-H,up=T<48;if(up)T=r.bottom+9.7;
    p.style.left=L+'px';p.style.top=T+'px';var a=p.querySelector('.mm-ar');a.style.left=(cx+2-L-6)+'px';if(up)a.classList.add('up')})()</script>` : '';
  return `<div class="mm-x" data-sim="msgact:close"></div><div class="mm" style="left:${left}px;top:${top}px;width:${w}px;height:${h}px">${cells}${lines}${arrow}</div>${place}`;
}
// Tiles of the + panel (group chat, 2026-12-02): centres in pt from the panel's top. 红包 / 礼物 / 转账 are drawn but
// carry no tap target: the simulator never fakes a payment.
const PANEL_TILES = {
  ios: { x: [56, 156, 257, 358], y: [47, 144], size: 64, dots: 223, pages: [['photo', 'camera', 'voip', 'location', 'redpacket', 'gift', 'transfer', 'fav'], ['grouptools', 'solitaire', 'live', 'card', 'file', 'music']], tabs: { y: 26, x: [30, 82, 134, 185] }, favSticker: { x: 127, y: 148 } },
  android: { x: [61.6, 153.6, 245.6, 337.6], y: [67.7, 174.9], size: 60, dots: 282, pages: [['album', 'camera', 'voip', 'location', 'redpacket', 'transfer', 'fav', 'grouptools'], ['solitaire', 'live', 'card', 'file', 'music']], tabs: { y: 30.3, x: [29.6, 81.7, 133.9, 186.1] }, favSticker: { x: 277, y: 157 } },
};
// A one-to-one chat's + panel has one page (filehelper-plus-panel.png, both phones, 2026-12-02): no call, payment or 群工具 tiles.
const PANEL_SINGLE = { ios: ['photo', 'camera', 'location', 'fav', 'card', 'file', 'music'], android: ['album', 'camera', 'location', 'fav', 'card', 'file', 'music'] };
const PANEL_TILE_LABEL = { photo: '照片', album: '相册', camera: '拍摄', voip: '语音通话', location: '位置', redpacket: '红包', gift: '礼物', transfer: '转账', fav: '收藏', grouptools: '群工具', solitaire: '接龙', live: '直播', card: '个人名片', file: '文件', music: '音乐' };
const PAYMENT_TILES = new Set(['redpacket', 'gift', 'transfer']);
const EMOJI_TABS = ['search', 'emoji', 'fav', 'capture'];
function inputPanel(scene, t, h, W) {
  const plat = t.platform === 'android' ? 'android' : 'ios', P = PANEL_TILES[plat];
  const fav = scene.panel === 'emoji' && scene.panelTab === 'fav';
  const capture = scene.panel === 'emoji' && scene.panelTab === 'capture';
  const single = scene.panel === 'plus' && scene.panelSet === 'single';
  const page = scene.panelPage === 2 && !single ? 2 : 1;
  const key = scene.panel === 'emoji' ? (fav ? 'panel-emoji-fav' : capture ? 'panel-emoji-capture' : 'panel-emoji') : single ? 'panel-plus-single' : `panel-plus-${page}`;
  const art = offArt(key, t, '100%', h) || '';
  const spot = (id, x, y, s, label) => `<div class="pn-h" data-sim="${esc(id)}" title="${esc(label || '')}" style="left:${x - s / 2}px;top:${y - s / 2}px;width:${s}px;height:${s}px"></div>`;
  let spots = '';
  if (single) {
    spots = PANEL_SINGLE[plat].map((k, i) => spot(`panel:${k}`, P.x[i % 4], P.y[Math.floor(i / 4)], P.size, PANEL_TILE_LABEL[k])).join('');
  } else if (scene.panel === 'plus') {
    spots = P.pages[page - 1].map((k, i) => PAYMENT_TILES.has(k) ? '' : spot(`panel:${k}`, P.x[i % 4], P.y[Math.floor(i / 4)], P.size, PANEL_TILE_LABEL[k])).join('')
      + spot(`panel:page${page === 1 ? 2 : 1}`, W / 2, P.dots, 40);
  } else {
    spots = EMOJI_TABS.map((k, i) => spot(`panel:tab-${k}`, P.tabs.x[i], P.tabs.y, 40)).join('')
      + (fav && P.favSticker ? spot('panel:sticker-dice', P.favSticker.x, P.favSticker.y, 60, '骰子') : '');
  }
  return `<div class="pn" style="height:${h}px">${art}${spots}</div>`;
}
function chatPage(scene, t, dev) {
  const ib = t.inputBar;
  const kbH = typeof scene.keyboard === 'number' ? scene.keyboard : ib.keyboard; // keyboard: true, or its height (iOS without the globe row: 218.5)
  const msgs = scene.messages || [];
  // 多选 (group-chat-multiselect.png iOS + Android, 2026-12-02 12:54; long-press › 多选, then 取消): `multiSelect: {selected:
  // [message index …]}`. A 24pt round checkbox at x 9 (Android 8) beside every message row (official ms-on / ms-off), other
  // people's rows pushed right 27pt (Android 28dp), mine unchanged; nav = 取消 + 「已选择 N 条消息」 (iOS keeps the search
  // strip under it, Android a search icon); the input bar becomes WeChat's 转发 / 复制 / 收藏 / 删除 / ··· (Android 邮件) bar;
  // `selectTo: true` adds the 「↑ 选择到这里」 pill.
  const ms = scene.multiSelect;
  const msSel = new Set((ms && ms.selected) || []);
  const html = msgs.map((m, i) => {
    const h = message(m, t, msgs[i - 1]);
    if (!ms || !h.startsWith('<div class="msg')) return h;
    const cb = `<span class="ms-cb" data-sim="ms:toggle:${i}">${offArt(msSel.has(i) ? 'ms-on' : 'ms-off', t) || ''}</span>`;
    return h.replace(/^(<div class="msg[^>]*>)/, `$1${cb}`);
  }).join('');
  // Transcript mode (`transcript: true` or `{top, bottom}`): the message column alone, no status bar, nav, input bar or home
  // bar, for embedding a conversation in a page. Same markup and spacing as the full chat, so it matches the calibrated
  // screens pixel for pixel; the canvas is the device's width and as tall as the messages. Default margins: a time stamp
  // first sits flush at the top like it does under the nav (Android keeps its 10dp), anything else gets beforeTime above
  // it; the bottom keeps the gap WeChat leaves above the input bar (bottomPad).
  if (scene.transcript) {
    const o = typeof scene.transcript === 'object' ? scene.transcript : {};
    const c = t.chat, first = msgs[0];
    const base = t.platform === 'android' ? 10 : 0;
    const top = o.top ?? base + (!first || first.type === 'time' || first.type === 'divider' ? 0 : c.beforeTime);
    const bottom = o.bottom ?? c.bottomPad;
    return `<div class="msgs tr"><div class="msgs-in" style="padding-top:${top}px;padding-bottom:${bottom}px">${html}</div></div>${html.includes('class="cp"') ? FIT_PUNCT : ''}${html.includes('<wbr>') || html.includes('m-url') ? FIT_URL : ''}`;
  }
  if (ms) return multiSelectPage(scene, t, dev, html, msSel.size);
  const panel = scene.panel === 'emoji' || scene.panel === 'plus' ? scene.panel : null;
  const panelArt = panel && official(panel === 'emoji' ? 'panel-emoji' : 'panel-plus-1', t.platform === 'android' ? 'android' : 'ios');
  const panelH = panel ? (panelArt?.h ?? ib.panels?.[panel] ?? 300) : 0;
  const voice = scene.inputMode === 'voice' && !panel;
  const quote = !voice && scene.input?.quote;
  const extra = quote ? ib.quoteBox.extra : 0;
  const send = !voice && ib.send && scene.input?.text ? ib.send : null; // Android: typing turns + into 发送
  const below = scene.keyboard ? kbH : panel ? panelH : (scene.inputFlush ? 0 : dev.homeIndicator);
  const field = scene.input?.text
    ? `<span class="ib-text">${esc(scene.input.text)}${(scene.keyboard || scene.input.caret) && ib.caret ? '<i class="ib-caret-i"></i>' : ''}</span>`
    : scene.input?.placeholder ? `<span class="ib-ph">${esc(scene.input.placeholder)}</span>` : '';
  const showMic = !scene.input?.text && (ib.mic || ((scene.keyboard || panel) && ib.kbMic)); // the mic goes once there is text
  const hold = ib.hold || {};
  const fieldHtml = voice
    ? `<div class="ib-hold" data-sim="input:hold" style="left:${hold.left}px;right:${hold.right}px;top:${ib.fieldTop + (hold.dy || 0)}px;height:${hold.h}px;border-radius:${hold.h / 2}px">按住 说话</div>`
    : `<div class="ib-f" data-sim="input:field"${send ? ` style="right:${send.fieldRight}px"` : ''}>${field}${scene.keyboard && !scene.input?.text && ib.caret ? '<span class="ib-caret"></span>' : ''}${showMic ? `<span class="ib-mic">${icon('mike-outlined', ib.mic || ib.kbMic, '#737373')}</span>` : ''}</div>`;
  const qb = ib.quoteBox || {};
  const quoteHtml = quote ? `<div class="ib-qt" style="left:${ib.fieldLeft}px;right:${ib.fieldRight}px;top:${ib.fieldTop + ib.fieldHeight + qb.gap}px;height:${qb.h}px"><span>${esc(quote.sender ? `${quote.sender}：${quote.text || ''}` : quote.text || '')}</span><i class="ib-qx" data-sim="input:quote-close" style="right:${qb.closeRight}px"><svg width="${qb.close}" height="${qb.close}" viewBox="0 0 12 12" style="display:block"><circle cx="6" cy="6" r="6" fill="${qb.closeColor}"/><path d="M4 4l4 4M8 4l-4 4" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/></svg></i></div>` : '';
  const emojiX = send ? send.emojiX : (ib.emojiX ?? 350);
  const ibHtml = `<div class="ib${scene.menu && scene.menu.length ? ' ib-menu' : ''}" style="height:${ib.height + extra + (scene.keyboard || panel ? 0 : (scene.inputFlush ? 0 : dev.homeIndicator))}px;bottom:${scene.keyboard ? kbH : panel ? panelH : 0}px">
      ${scene.menu && scene.menu.length ? (t.platform === 'android' ? `<span class="ib-ic ib-mt" data-sim="menu:toggle" style="left:10.7px;top:14.7px">${ANDROID_MENU_TOGGLE}</span><span class="ib-mdiv"></span>` : `<span class="ib-ic ib-mt" data-sim="menu:toggle" style="left:12.5px;top:15px">${MENU_TOGGLE}</span><span class="ib-mdiv"></span>`) : ''}<span class="ib-ic" data-sim="${voice ? 'input:keyboard' : 'input:voice'}" style="left:${(scene.menu && scene.menu.length ? 72 : (ib.voiceX ?? 24)) - ib.iconSize / 2}px">${icon(voice ? 'keyboard-outlined' : 'voice-outlined', ib.iconSize, t.color.navText)}</span>
      ${fieldHtml}${quoteHtml}
      <span class="ib-ic" data-sim="${panel === 'emoji' ? 'input:keyboard' : 'input:emoji'}" style="left:${emojiX - ib.iconSize / 2}px">${icon(panel === 'emoji' ? 'keyboard-outlined' : 'sticker-outlined', ib.iconSize, t.color.navText)}</span>
      ${send ? `<span class="ib-send" data-sim="input:send" style="left:${send.left}px;top:${send.top}px;width:${send.w}px;height:${send.h}px;border-radius:${send.radius}px;background:${send.bg};font-size:${send.size}px">发送</span>` : `<span class="ib-ic" data-sim="${panel === 'plus' ? 'input:keyboard' : 'input:plus'}" style="left:${(ib.plusX ?? 390) - ib.iconSize / 2}px">${icon('add2-outlined', ib.iconSize, t.color.navText)}</span>`}
    </div>`;
  return `${innerNav({ title: scene.typing ? '对方正在输入...' : scene.title, subtitle: scene.typing ? undefined : scene.subtitle, titleArrow: !scene.typing && scene.titleArrow, backBadge: scene.backBadge, right: scene.right || ['person'], bg: t.chat.bg, divider: scene.navDivider, sb: scene.statusBar, muted: scene.muted }, t, dev)}
    <div class="msgs" style="top:${dev.statusBar + t.nav.height}px;bottom:${ib.height + extra + below}px${scene.msgsTop != null ? ';justify-content:flex-start' : ''}"><div class="msgs-in"${scene.msgsTop != null ? ` style="margin-top:${scene.msgsTop}px"` : ''}>${html}</div></div>${scene.noticeBar ? noticeBar(scene.noticeBar, t, dev) : ''}
    ${scene.keyboard ? `<div class="kb" style="height:${kbH}px"></div>` : ''}${panel ? inputPanel(scene, t, panelH, dev.width) : ''}
    ${scene.menu && scene.menu.length && scene.menuMode !== 'keyboard' ? menuBar(scene.menu, ib, dev, scene.submenu, t) : ibHtml}${scene.newMessages ? newMessagesPill(scene.newMessages, t, dev, scene.keyboard) : ''}${scene.msgMenu ? msgMenu({ mine: msgs.some((m) => m.simId && m.simId === scene.msgMenu.at && m.from === 'me'), ...scene.msgMenu }, t) : ''}${t.platform === 'android' && !panel ? '<div class="gesture"></div>' : ''}${scene.voiceRecording ? voiceRecording(t, dev, scene.voiceRecording) : ''}${html.includes('class="cp"') ? FIT_PUNCT : ''}${html.includes('<wbr>') || html.includes('m-url') ? FIT_URL : ''}`;
}

// 群公告 bar pinned under the nav of a group chat while its newest 群公告 is unread (group-notice-message.png, iOS 8.0.80 owner
// right after publishing, Android 8.0.79 member with the chat open; loop 24). A white rounded card with WeChat's orange horn
// and the notice's first line, a chevron at the right. iOS: x 8–406, 8pt under the nav, 45pt tall; Android: x 8–392 from the
// nav's edge, 43.7dp, and a hairline across the page at 148dp. On Android it is gone once the chat is reopened (seen).
// `noticeBar: {text, simId}` (default target `group:notice`).
function noticeBar(nb, t, dev) {
  const a = t.platform === 'android', o = typeof nb === 'object' ? nb : { text: nb };
  const top = dev.statusBar + t.nav.height + (a ? 0.33 : 8), h = a ? 43.67 : 45, right = a ? 8 : 8;
  const horn = `<svg width="20.5" height="17" viewBox="0 0 20.5 17" style="display:block"><path d="M1 5.2h3.6L10.6 1v15L4.6 11.8H1z" fill="#f7b23b"/><path d="M13.6 4.2l3.4-2M14.2 8.5h4.6M13.6 12.8l3.4 2" stroke="#f7b23b" stroke-width="1.7" stroke-linecap="round"/></svg>`;
  return `<div data-sim="${esc(o.simId || 'group:notice')}" style="position:absolute;z-index:3;left:8px;right:${right}px;top:${top}px;height:${h}px;border-radius:8px;background:#fff">
    <span style="position:absolute;left:18px;top:${h / 2 - 8.5}px">${horn}</span>
    <span style="position:absolute;left:${a ? 52.67 : 52.5}px;right:40px;top:0;line-height:${h}px;font-size:${a ? 15 : 14.5}px;color:${t.color.text};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(o.text || '')}</span>
    <span style="position:absolute;right:${a ? 18 : 18}px;top:${h / 2 - 5.5}px"><svg width="6" height="11" viewBox="0 0 8 14" style="display:block"><path d="M1.2 1.2 6.8 7l-5.6 5.8" fill="none" stroke="#a3a3a3" stroke-width="1.6"/></svg></span></div>${a ? `<i style="position:absolute;z-index:3;left:0;right:0;top:148px;height:.33px;background:#d5d5d5"></i>` : ''}`;
}

function multiSelectPage(scene, t, dev, html, n) {
  const a = t.platform === 'android', c = t.chat;
  const shift = a ? 28 : 27, barH = a ? 72 : 90;
  const strip = a ? '' : `<div class="search"><div class="search-f" style="background:#fff">${icon('search-outlined', 22, t.color.placeholder)}<span>搜索</span></div></div>`;
  const top = dev.statusBar + t.nav.height + (a ? 0 : t.search.stripHeight);
  const pill = scene.selectTo ? `<div data-sim="ms:select-to" style="position:absolute;z-index:4;left:6px;bottom:${barH + 12}px;height:34px;padding:0 14px 0 12px;border-radius:17px;background:#fff;box-shadow:0 1px 6px rgba(0,0,0,.12);display:flex;align-items:center;font-size:15px;color:#3e5c8c">↑ 选择到这里</div>` : '';
  return `<style>.ms-cb{position:absolute;left:${a ? 7 : 8}px;top:${a ? 4 : 7}px;z-index:2}.msg:not(.me){padding-left:${c.side + shift}px}.ms-cancel{position:absolute;left:16.5px;font-size:17px;color:${t.color.text}}</style>
    <div class="top"${a ? ' style="position:relative;z-index:3"' : ''}>${statusBar(scene.statusBar, dev, t)}<div class="nav${a ? ' anav' : ''}"><span class="ms-cancel" data-sim="ms:cancel">取消</span><div class="nav-title">已选择 ${n} 条消息</div>${a ? `<span style="position:absolute;right:15px" data-sim="ms:search">${icon("search-outlined", 24, t.color.navText)}</span>` : ""}</div>${strip}</div>
    <div class="msgs" style="top:${top}px;bottom:${barH}px"><div class="msgs-in">${html}</div></div>${pill}
    <div style="position:absolute;left:0;bottom:0" data-sim="ms:bar">${offArt('ms-bar', t) || ''}</div><span data-sim="ms:forward" style="position:absolute;left:0;bottom:${a ? 0 : 34}px;width:${dev.width / 5}px;height:${a ? barH : barH - 34}px;z-index:3"></span>`;
}

// 按住 说话 held (chat-voice-recording.png, iOS 8.0.80, 2026-12-02): the whole screen under a 70% black scrim, a green
// bubble (168.5×80pt, radius 19, tail down) with the waveform, 「松手 发语音」 under it, and at the bottom the curved 取消 /
// 「滑到这里 转文字」 buttons over a light arc (cropped art). Android's overlay was not captured; the same drawing is used.
function voiceRecording(t, dev, mode) {
  if (t.platform === 'android') return voiceRecordingAndroid(t, dev, mode === 'cancel');
  const bottom = offArt('voice-rec-bottom', t, dev.width, 226) || `<div style="position:absolute;left:-10%;right:-10%;bottom:-120px;height:300px;border-radius:50%;background:#bdbdbd"></div>`;
  const wave = offArt('voice-rec-wave', t, 82, 18) || `<svg width="74" height="12" viewBox="0 0 74 12"><path d="M0 6h74" stroke="#2f7d1a" stroke-width="10" stroke-dasharray="1.2 1.3"/></svg>`;
  return `<div class="vr" data-sim="input:release"><div class="vr-s"></div><div class="vr-b"><span class="vr-w">${wave}</span><i class="vr-t"></i></div><div class="vr-l">松手 发语音</div>
    <div class="vr-bt">${bottom}<span class="vr-c" data-sim="input:cancel"></span><span class="vr-x" data-sim="input:totext"></span></div></div>
  <style>.vr{position:absolute;inset:0;z-index:30}.vr-s{position:absolute;inset:0;background:rgba(0,0,0,.7)}
  .vr-b{position:absolute;left:122.5px;top:404px;width:168.5px;height:80px;border-radius:19px;background:#95ec69}
  .vr-w{position:absolute;left:43.5px;top:31px}.vr-t{position:absolute;left:78px;top:79px;border:6.5px solid transparent;border-top:8px solid #95ec69;border-bottom:0}
  .vr-l{position:absolute;left:0;right:0;top:503px;text-align:center;font-size:16px;line-height:22px;letter-spacing:.5px;color:#7f7f7f}
  .vr-bt{position:absolute;left:0;bottom:0;width:${dev.width}px;height:226px}.vr-c{position:absolute;left:0;top:0;width:190px;height:80px}.vr-x{position:absolute;right:0;top:0;width:190px;height:80px}</style>`;
}

// Android 按住 说话 held (8.0.79, chat-voice-recording(-cancel).png, loop 19): the whole screen (status bar too) under a 75% black
// scrim; a #a9ea7a bubble (178×80dp, radius ~19, tail down) with the waveform and 「松手 发语音」 (16.5dp #9d9d9d) centred under it;
// at the bottom the two curved buttons 取消 / 「滑到这里 转文字」 over a light arc (cropped art). Slid onto 取消
// (`voiceRecording: "cancel"`): a smaller red bubble over the 取消 button, 「松手 取消」, 取消 turns white.
function voiceRecordingAndroid(t, dev, cancel) {
  const bubble = offArt(cancel ? 'voice-rec-bubble-cancel' : 'voice-rec-bubble', t) || `<div style="width:${cancel ? 80 : 178}px;height:80px;border-radius:19px;background:${cancel ? '#e75e58' : '#a9ea7a'}"></div>`;
  const bottom = offArt(cancel ? 'voice-rec-bottom-cancel' : 'voice-rec-bottom', t, dev.width, dev.height - 690) || `<div style="position:absolute;left:-10%;right:-10%;bottom:-120px;height:300px;border-radius:50%;background:#bdbdbd"></div>`;
  return `<div class="vr" data-sim="input:release"><div class="vr-s"></div><span style="position:absolute;left:${cancel ? 31 : 106}px;top:436px">${bubble}</span>
    <div style="position:absolute;left:${cancel ? 74.3 - 100 : 0}px;width:${cancel ? 200 : dev.width}px;top:541px;text-align:center;font-size:16.5px;line-height:24px;color:#9d9d9d;white-space:nowrap">${cancel ? '松手 取消' : '松手 发语音'}</div>
    <div style="position:absolute;left:0;top:690px;width:${dev.width}px;height:${dev.height - 690}px">${bottom}<span data-sim="input:cancel" style="position:absolute;left:0;top:0;width:190px;height:90px"></span><span data-sim="input:totext" style="position:absolute;right:0;top:0;width:190px;height:90px"></span></div></div>
  <style>.vr{position:absolute;inset:0;z-index:30}.vr-s{position:absolute;inset:0;background:rgba(0,0,0,.747)}</style>`;
}

// Service-account custom menu (1–3 items) instead of the input bar: keyboard
// toggle on the left, items share the rest. Calibrated on iOS 8.0.80 (腾讯客服).
// Small speech bubble after a menu item that opens a customer-service chat (Android service-chat-pinned-muted.png).
const CHAT_MARK = '<svg width="10" height="9" viewBox="0 0 10 9" style="display:block"><path d="M5 .45C2.5.45.45 1.95.45 3.85c0 1.1.7 2.05 1.75 2.65L1.9 8.4 3.9 7.15c.35.07.73.1 1.1.1 2.5 0 4.55-1.5 4.55-3.4S7.5.45 5 .45z" fill="none" stroke="#b2b2b2" stroke-width=".8" stroke-linejoin="round"/></svg>';
function menuBar(items, ib, dev, sub, t) {
  const android = t && t.platform === 'android';
  const kbd = android ? ANDROID_KBD : `<svg width="26" height="26" viewBox="0 0 26 26" style="display:block"><circle cx="13" cy="14" r="11" fill="none" stroke="#191919" stroke-width="1.4"/><path d="M11.4 2.6 13 1l1.6 1.6z" fill="#191919"/><g fill="#191919"><rect x="7" y="9.6" width="2.3" height="2" rx=".3"/><rect x="10.3" y="9.6" width="2.3" height="2" rx=".3"/><rect x="13.6" y="9.6" width="2.3" height="2" rx=".3"/><rect x="16.9" y="9.6" width="2.3" height="2" rx=".3"/><rect x="7" y="12.8" width="2.3" height="2" rx=".3"/><rect x="10.3" y="12.8" width="2.3" height="2" rx=".3"/><rect x="13.6" y="12.8" width="2.3" height="2" rx=".3"/><rect x="16.9" y="12.8" width="2.3" height="2" rx=".3"/><rect x="9" y="16.6" width="8.2" height="2" rx=".3"/></g></svg>`;
  const mark = `<svg width="11" height="11" viewBox="0 0 11 11" style="display:block"><circle cx="5.5" cy="5.5" r="4.9" fill="none" stroke="#b2b2b2" stroke-width=".9"/><path d="M4.6 6.4 6.4 4.6M4 5.4 3.4 6a1.1 1.1 0 0 0 1.6 1.6l.6-.6M7 5.6l.6-.6A1.1 1.1 0 0 0 6 3.4l-.6.6" stroke="#b2b2b2" stroke-width=".8" fill="none" stroke-linecap="round"/></svg>`;
  // ≡ after a title that opens a sub-menu (service-chat-menu-3.png, 招商银行).
  const lines = android
    ? `<svg width="5.8" height="6" viewBox="0 0 5.8 6" style="display:block"><path d="M0 .35h5.8M0 3h5.8M0 5.65h5.8" stroke="#acacac" stroke-width=".67"/></svg>`
    : `<svg width="6" height="8" viewBox="0 0 6 8" style="display:block"><path d="M0 1h6M0 4h6M0 7h6" stroke="#b2b2b2" stroke-width=".9"/></svg>`;
  const shown = items.slice(0, 3);
  const cells = shown.map((it, i) =>
    `<div class="mb-it${it.sub ? ' has-sub' : ''}" data-sim="menu:${i}">${i ? '<span class="mb-div"></span>' : ''}<span class="mb-t">${esc(it.title)}</span>${it.mini ? `<span class="mb-mk">${offArt('menu-mini-mark', t, 11, 11) || mark}</span>` : ''}${it.mark === 'chat' ? `<span class="mb-mk mb-chat">${offArt('menu-chat-mark', t, 10, 9) || CHAT_MARK}</span>` : ''}${it.sub ? `<span class="mb-sub">${lines}</span>` : ''}</div>`).join('');
  return `<div class="mb" style="height:${56 + dev.homeIndicator}px"><span class="mb-kb" data-sim="menu:keyboard">${kbd}</span><span class="mb-div0"></span><div class="mb-items">${cells}</div></div>${sub != null && shown[sub]?.sub ? subMenu(shown[sub].sub, sub, shown.length, dev, android, t) : ''}`;
}

// Sub-menu popup above its parent item (service-chat-submenu.png): #f7f7f7 card,
// rows 43.5pt with hairlines, a grey mark after each title (link / mini program /
// chat), a small arrow pointing at the parent, kept 8.5pt from the screen edge.
function subMenu(items, parent, count, dev, android, t) {
  const itemW = (dev.width - 48.5) / count;
  const center = 48.5 + itemW * (parent + 0.5);
  const marks = {
    link: `<svg width="11" height="11" viewBox="0 0 11 11" style="display:block"><path d="M4.6 6.4 6.4 4.6M3.9 5.3 2.9 6.3a1.6 1.6 0 0 0 2.3 2.3l1-1M7.1 5.7l1-1A1.6 1.6 0 0 0 5.8 2.4l-1 1" stroke="#b2b2b2" stroke-width="1" fill="none" stroke-linecap="round"/></svg>`,
    mini: `<svg width="11" height="11" viewBox="0 0 11 11" style="display:block"><circle cx="5.5" cy="5.5" r="4.9" fill="none" stroke="#b2b2b2" stroke-width=".9"/><path d="M4.6 6.4 6.4 4.6M4 5.4 3.4 6a1.1 1.1 0 0 0 1.6 1.6l.6-.6M7 5.6l.6-.6A1.1 1.1 0 0 0 6 3.4l-.6.6" stroke="#b2b2b2" stroke-width=".8" fill="none" stroke-linecap="round"/></svg>`,
    chat: `<svg width="12" height="11" viewBox="0 0 12 11" style="display:block"><path d="M6 1.2C3 1.2.8 3 .8 5.2c0 1.2.7 2.3 1.8 3L2.2 9.8l2-1c.6.2 1.2.3 1.8.3 3 0 5.2-1.8 5.2-4S9 1.2 6 1.2z" fill="none" stroke="#b2b2b2" stroke-width=".9"/></svg>`,
  };
  const rows = items.map((it, i) => `<div class="sm-r" data-sim="submenu:${i}">${i ? '<span class="sm-l"></span>' : ''}<span class="sm-t">${esc(it.title)}</span>${it.mark !== 'none' ? `<span class="sm-m sm-${it.mark || 'link'}">${offArt(`submenu-${it.mark || 'link'}-mark`, t, it.mark === 'chat' ? 12 : 11, 11) || marks[it.mark || 'link'] || ''}</span>` : ''}</div>`).join('');
  // Android: square white card sitting on the menu bar, no arrow, 11dp from the edge.
  if (android) return `<div class="sm-shade" data-sim="submenu:close"></div><div class="sm sm-a" data-center="${center}" style="bottom:${56 + dev.homeIndicator}px">${rows}</div>
  <script>(function(){var m=document.querySelector('.sm'),c=+m.dataset.center,w=m.offsetWidth,W=${dev.width};var l=Math.min(Math.max(c-w/2,11),W-11-w);m.style.left=l+'px'})();</script>`;
  return `<div class="sm-shade" data-sim="submenu:close"></div><div class="sm" data-center="${center}" style="bottom:${dev.height - 794}px">${rows}<span class="sm-ar" style="left:0"></span></div>
  <script>(function(){var m=document.querySelector('.sm'),c=+m.dataset.center,w=m.offsetWidth,W=${dev.width};var l=Math.min(Math.max(c-w/2,8.5),W-8.5-w);m.style.left=l+'px';m.querySelector('.sm-ar').style.left=(c-l-5.5)+'px'})();</script>`;
}

// iOS lets a full-width comma / stop at the end of a line hang past the text
// edge so the character before it can stay on that line (CSS "allow-end" /
// hanging punctuation; Chrome has neither). After layout, for each marked
// punctuation whose preceding character was pushed to a new line, let it hang
// (zero-width inline box) and keep that only if the character comes back up
// and the punctuation stays on the same line.
// A URL that wrapped at a 「/」 leaves slack at the line end; WeChat sizes the bubble to its longest line
// (chat-copy-toast.png: a URL split after its last 「/」 into two lines, the bubble 249dp wide), CSS keeps the full width.
const FIT_URL = `<script>(function(){var R=document.createRange();document.querySelectorAll('.bubble.tx').forEach(function(b){if(!b.querySelector('wbr,.m-url'))return;
  var cs=getComputedStyle(b),l=b.getBoundingClientRect().left+parseFloat(cs.paddingLeft),m=0;R.selectNodeContents(b.querySelector('.tx-in'));
  var rs=R.getClientRects();if(rs.length<2)return;for(var i=0;i<rs.length;i++)m=Math.max(m,rs[i].right);
  b.style.width=(Math.ceil((m-l)*3)/3+0.4+parseFloat(cs.paddingLeft)+parseFloat(cs.paddingRight))+'px';b.style.flex='none'})})()</script>`;
const FIT_PUNCT = `<script>(function(){
  var R=document.createRange();
  function top(n,i){R.setStart(n,i);R.setEnd(n,i+1);var b=R.getClientRects();return b.length?b[b.length-1].top:null}
  function chars(el){var w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),out=[],t;while(t=w.nextNode())for(var i=0;i<t.length;i++)out.push([t,i]);return out}
  var bubbles=document.querySelectorAll('.tx');
  // A paragraph-final 。！？ only hangs when it has to: if it fits inside the bubble's
  // max width without moving the character before it, iOS sets it normally (the
  // bubble then grows by its width).
  function fitPh(){var phs=document.querySelectorAll('.tx .ph');
  for(var m=0;m<phs.length;m++){var ph=phs[m],pv=ph.previousSibling;if(!pv||pv.nodeType!==3||!pv.length)continue;
    // Measured from the bubble's own top: a bottom-anchored (scrolled) list moves the bubble when it grows.
    var bx=ph.closest('.tx');function rt(n,i){return top(n,i)-bx.getBoundingClientRect().top}
    // If it does not fit it hangs into the right padding, and the bubble keeps its full
    // width (it was sized with the stop), so the stop sits about 1pt from the edge.
    ph.classList.remove('fit');var b0=rt(pv,pv.length-1);ph.classList.add('fit');
    if(Math.abs(rt(pv,pv.length-1)-b0)>=2||Math.abs(rt(ph.firstChild,0)-b0)>=2){ph.classList.remove('fit');
      var mb=bx.closest('.m-body');if(mb){mb.style.width=getComputedStyle(mb).maxWidth;bx.style.justifyContent='flex-start'}}}}
  // Like the phone, size a wrapped bubble to its longest line rather than the max width.
  function shrink(){var tx=document.querySelectorAll('.tx');for(var i=0;i<tx.length;i++){var bx=tx[i],mb=bx.closest('.m-body');
    if(!mb||(mb.style.width&&mb.dataset.sw!=='1'))continue;mb.style.width='';bx.style.justifyContent='';
    var w=document.createTreeWalker(bx,NodeFilter.SHOW_TEXT),n,r=-1e9,tops={},R2=document.createRange();
    while(n=w.nextNode()){if(!n.length)continue;R2.selectNodeContents(n);var rs=R2.getClientRects();for(var q=0;q<rs.length;q++)if(rs[q].width>0){r=Math.max(r,rs[q].right);tops[Math.round(rs[q].top)]=1}}
    if(Object.keys(tops).length<2)continue;var mr=mb.getBoundingClientRect(),pr=parseFloat(getComputedStyle(bx).paddingRight);
    var nw=Math.ceil((r-mr.left+pr)*2)/2;if(nw<mr.width-0.5){mb.style.width=nw+'px';mb.dataset.sw='1';bx.style.justifyContent='flex-start'}}}
  function run(){fitPh();shrink()}
  run();if(document.fonts)document.fonts.ready.then(run);
  for(var k=0;k<bubbles.length;k++){var cps=bubbles[k].querySelectorAll('.cp');
    for(var j=0;j<cps.length;j++){var cp=cps[j],cs=chars(bubbles[k]),idx=-1;
      for(var q=0;q<cs.length;q++)if(cs[q][0].parentNode===cp){idx=q;break}
      if(idx<2||'，、。'.indexOf(cp.textContent)<0)continue;var p1=cs[idx-1],p2=cs[idx-2];
      var t1=top(p1[0],p1[1]),t2=top(p2[0],p2[1]);if(t1===null||t2===null||Math.abs(t1-t2)<2)continue;
      cp.className='cp hang';var n1=top(p1[0],p1[1]),n2=top(p2[0],p2[1]),own=top(cp.firstChild,0);
      if(Math.abs(n1-n2)>=2||Math.abs(own-n1)>=2)cp.className='cp'}}
})();</script>`;

// Android system navigation strip: about 15.7dp of #f7f7f7 behind the gesture bar, drawn above
// half-screen sheets and on 服务通知 (mp-privacy-sheet.png, service-notifications.png).
const ANDROID_NAV_BAND = '<div style="position:absolute;left:0;right:0;bottom:0;height:15.7px;background:#f7f7f7;z-index:40"></div><div class="gesture" style="z-index:41"></div>';

// ---------- mini program ----------
// The capsule (··· and ⦿) is drawn by WeChat on every mini-program page at a
// fixed place; everything under the 44pt nav bar belongs to the mini program.
function capsule(dark) {
  const fg = dark ? '#ffffff' : '#1a1a1a';
  const line = dark ? 'rgba(255,255,255,.25)' : '#e5e5e5';
  return `<div class="cap${dark ? ' dark' : ''}">
    <span class="cap-b" data-sim="capsule:more"><svg width="24" height="12" viewBox="0 0 24 12"><circle cx="3.75" cy="6" r="1.75" fill="${fg}"/><circle cx="11" cy="6" r="3" fill="${fg}"/><circle cx="18.25" cy="6" r="1.75" fill="${fg}"/></svg></span>
    <span class="cap-d" style="background:${line}"></span>
    <span class="cap-b" data-sim="capsule:close"><svg width="18" height="18" viewBox="0 0 18 18"><circle cx="9" cy="9" r="7.4" fill="none" stroke="${fg}" stroke-width="1.7"/><circle cx="9" cy="9" r="2.8" fill="${fg}"/></svg></span></div>`;
}
function homeIcon(color) {
  // Roof with eaves that turn in to the walls, a short solid door (miniprogram-page.png, iOS and Android).
  return `<svg width="20" height="20" viewBox="0 0 20 20" style="display:block"><path d="M10 1.1 0.9 10.3H4.6V18.8H15.4V10.3H19.1Z" fill="none" stroke="${color}" stroke-width="1.2" stroke-linejoin="round"/><rect x="9" y="15.4" width="2" height="3.4" fill="${color}"/></svg>`;
}
// While a mini program's first page loads (iOS, mp-loading-after-delete.png) the capsule's ··· half gives way to a
// label: the app icon and 「<app>小程序提供服务」, right-aligned to the capsule divider.
function capsuleLabel(l, t, dev) {
  const mp = t.miniProgram;
  return `<div class="cap-l" style="right:${dev.width - mp.capX - mp.capW / 2 + 0.5}px;top:${mp.capY}px;height:${mp.capH}px"><span class="cap-li">${avatarInner(l.icon ?? { text: (l.text || '?').slice(0, 1), color: '#07c160' }, l.text, t)}</span><span class="cap-lt">${esc(l.text || '')}</span></div>`;
}
function miniProgram(scene, t, dev) {
  const mp = t.miniProgram;
  const top = dev.statusBar;
  if (scene.splash) {
    return `${statusBar(scene.statusBar || {}, dev, t)}${capsule(false)}
      <div class="mps" style="top:${mp.splashCenter - mp.ring / 2}px">
        <div class="mps-ring"><span class="mps-dot"></span><div class="mps-ic">${avatarInner(scene.appIcon ?? { text: (scene.appName || '?').slice(0, 1), color: '#07c160' }, scene.appName, t)}</div></div>
        <div class="mps-name">${esc(scene.appName || '')}</div></div>`;
  }
  const dark = scene.navStyle === 'dark';
  const fg = dark ? '#ffffff' : t.color.navText;
  let content = '';
  const c = scene.content;
  if (typeof c === 'string' && /^\s*</.test(c)) content = c; // mini-program HTML supplied by the designer
  else if (c) content = `<div class="mp-img">${avatarInner(c, scene.title, t)}</div>`;
  // Custom navigation (navigationStyle: custom): the page draws its own top bar; WeChat keeps only the capsule.
  if (scene.customNav) {
    return `<div class="mp-top" style="background:${scene.navBg || 'transparent'};z-index:3">${statusBar({ ...(scene.statusBar || {}), dark }, dev, t)}</div>
    ${capsule(dark)}
    <div class="mp-body" style="top:${top}px;background:${scene.bodyBg || '#fff'}">${content}</div>${t.platform === 'android' ? '<div class="gesture" style="z-index:12"></div>' : ''}`;
  }
  return `<div class="mp-top" style="background:${scene.navBg || (dark ? '#000' : '#fff')}">${statusBar({ ...(scene.statusBar || {}), dark }, dev, t)}
      <div class="nav mp-nav">${scene.back ? `<span class="mp-home" data-sim="mp:back" style="left:${t.miniProgram.backX ?? t.miniProgram.homeX}px">${icon('back-outlined', 24, fg)}</span>` : scene.home === false ? '' : `<span class="mp-home" data-sim="mp:home">${homeIcon(fg)}</span>`}
        <div class="nav-title" style="color:${fg};font-weight:${mp.titleWeight}">${esc(scene.title || '')}</div></div></div>
    ${capsule(dark)}${scene.capsuleLabel ? capsuleLabel(scene.capsuleLabel, t, dev) : ''}
    <div class="mp-body" style="top:${top + t.nav.height}px;background:${scene.bodyBg || '#fff'}">${content}</div>${scene.loading ? `<div style="position:absolute;left:0;top:${top + t.nav.height}px;height:3px;width:${scene.loading === true ? (t.platform === 'android' ? 83 : 80) : scene.loading}px;background:${t.platform === 'android' ? '#58be6a' : '#00bf12'};z-index:6"></div>` : ''}${t.platform === 'android' ? (scene.content ? '<div class="gesture" style="z-index:12"></div>' : '<div style="position:absolute;left:0;right:0;bottom:0;height:15px;background:#f7f7f7;z-index:11"></div><div class="gesture" style="z-index:12;background:#949494"></div>') : ''}`;
}

// 「用微信昵称」 strip (mp-nickname-keyboard.png, iOS 8.0.80 + Android 8.0.79, 2026-12-02, 接龙管家 › 个人信息 › 昵称 pencil:
// an <input type="nickname"> focused; not tapped). WeChat puts a #e5e5e5 band over the keyboard with a #f2f2f2 card: grey
// 「用微信昵称」 over the account's nickname. iOS band 62pt (card x 8–406, 46pt, radius 8), keyboard 301; Android band 61.67dp
// (card x 6.67–393.33, 46dp, radius 10), keyboard 318.67. `nicknameStrip: {name}`; the keyboard is a plain block.
function nicknameStrip(ns, t, dev) {
  const a = t.platform === 'android';
  const L = a ? { kb: 318.67, band: 61.67, cardTop: 8.33, cardX: 6.67, cardH: 46, r: 10, labelY: 14.3, labelSize: 12.5, nameY: 32, nameSize: 13.3, kbBg: '#e3e5ea' }
    : { kb: 301, band: 62, cardTop: 8, cardX: 8, cardH: 46, r: 8, labelY: 14.5, labelSize: 12, nameY: 32.3, nameSize: 12.5, kbBg: '#d1d4d9' };
  const H = dev.height;
  return `<div style="position:absolute;left:0;right:0;top:${H - L.kb - L.band}px;height:${L.band}px;background:#e5e5e5;z-index:14">
    <div data-sim="mp:nickname" style="position:absolute;left:${L.cardX}px;right:${L.cardX}px;top:${L.cardTop}px;height:${L.cardH}px;border-radius:${L.r}px;background:#f2f2f2">
      <span style="position:absolute;left:0;right:0;top:${L.labelY}px;transform:translateY(-50%);text-align:center;font-size:${L.labelSize}px;line-height:1.2;color:#7f7f7f">用微信昵称</span>
      <span style="position:absolute;left:0;right:0;top:${L.nameY}px;transform:translateY(-50%);text-align:center;font-size:${L.nameSize}px;line-height:1.2;color:${t.color.text}">${esc(ns.name || '')}</span></div></div>
    <div style="position:absolute;left:0;right:0;bottom:0;height:${L.kb}px;background:${L.kbBg};z-index:14"></div>${a ? '<div class="gesture" style="z-index:15"></div>' : ''}`;
}
// ---------- inside the 「公众号」 entry ----------
// The newest item as a card (source, headline, thumbnail, 查看余下), then
// 「更多消息」 and the 「看一看」 header. Calibrated on iOS 8.0.80.
function oaFolder(scene, t, dev) {
  const c = scene.card;
  const card = c ? `<div class="of-card"${sim(c)}>
      <div class="of-src"><span class="of-si">${avatarInner(c.sourceIcon ?? { text: (c.source || '?').slice(0, 1), color: '#fa5151' }, c.source, t)}</span><span class="of-sn">${esc(c.source || '')}</span><span class="of-x"><svg width="20" height="14" viewBox="0 0 20 14" style="display:block"><rect x=".5" y=".5" width="19" height="13" rx="6.5" fill="none" stroke="#d5d5d5"/><path d="M7.6 4.6l4.8 4.8M12.4 4.6 7.6 9.4" stroke="#b2b2b2" stroke-width="1"/></svg></span></div>
      <div class="of-body"><div class="of-txt"><div class="of-h">${esc(c.title || '')}</div><div class="of-m">${esc(c.meta || '')}</div></div><div class="of-th">${c.thumb ? avatarInner(c.thumb, c.title, t) : ''}</div></div>
      <div class="of-more"${sim({ simId: c.moreSimId })}><span>${esc(c.more || '查看余下')}</span>${icon('arrow-outlined', 24, '#b2b2b2')}</div></div>` : '';
  // Android lists the pushes as cards (`groups`, as oa-more) with the end mark under them (oa-folder-article.png)
  if (scene.groups) return `${innerNav({ title: scene.title || '公众号', right: scene.right || ['search', 'person'], bg: '#ededed', sb: scene.statusBar, personBadge: scene.personBadge }, t, dev)}
    <div class="om3-list" style="top:${dev.statusBar + t.nav.height}px">${notePill(scene.noticePill, t)}${pushCards(scene.groups, t)}<div class="om-end"><i></i><b></b><i></i></div></div>${t.platform === 'android' ? '<div class="gesture"></div>' : ''}`;
  return `${innerNav({ title: scene.title || '公众号', right: scene.right || ['search', 'person'], bg: '#ededed', sb: scene.statusBar, personBadge: scene.personBadge }, t, dev)}
    ${scene.empty ? `<div class="of-empty" style="top:${dev.statusBar + t.nav.height + 107 + (scene.noticePill ? 64 : 0)}px">${esc(scene.empty === true ? '暂无消息' : scene.empty)}</div>` : ''}<div class="of" style="top:${dev.statusBar + t.nav.height}px">${scene.empty ? notePill(scene.noticePill, t) : `<div style="transform:translateY(${-(scene.scrollY || 0)}px)">${notePill(scene.noticePill, t)}${card}
      <div class="of-ms"${sim({ simId: scene.moreSimId })}>${esc(scene.moreLabel || '更多消息')} ${icon('arrow-outlined', 18, '#9a9a9a')}</div>
      <div class="of-feed">${esc(scene.feedTitle || '看一看')}</div>${(scene.feed || []).map((f) => `<div class="of-k"${sim(f)}>
        ${f.title ? `<div class="of-kh">${esc(f.title)}</div>` : ''}<div class="of-ki" style="height:${f.imageHeight || 155}px">${f.image ? avatarInner(f.image, f.title, t) : ''}</div>
        <div class="of-ks">${esc(f.source || '')}</div></div>`).join('')}${scene.videos ? `<div class="of-vids">${scene.videos.slice(0, 2).map((v) => `<div class="of-v"${sim(v)}>${v.image ? avatarInner(v.image, '', t) : ''}<span class="of-play"><svg width="30" height="30" viewBox="0 0 30 30"><circle cx="15" cy="15" r="14" fill="rgba(0,0,0,.3)" stroke="#fff" stroke-width="1.5"/><path d="M12 9.8v10.4l8.4-5.2z" fill="#fff"/></svg></span></div>`).join('')}</div>` : ''}</div>`}</div>`;
}

// 「N条新通知」 pill on top of 「公众号」 when a followed account sent something that is not an article
// (Android 8.0.79, oa-folder-new-notice-pill.png, 2026-12-02: the same pill above 「暂无消息」, which moves down 64dp)
// (oa-folder-new-notice-pill.png, iOS 8.0.80: a welcome 私信 right after following 36氪). Opens 「私信」.
function notePill(p, t) {
  if (!p) return '';
  return `<div class="of-pill"${sim(p)}><span class="of-pa">${avatarInner(p.avatar ?? { text: '公', color: '#1485ee' }, '', t)}</span><span class="of-pt">${esc(p.text || '1条新通知')}</span>${icon('arrow-outlined', 20, '#1a1a1a')}</div>`;
}

// ---------- inside the 「服务号」 entry ----------
const KF_BELL = '<svg width="11.4" height="14.4" viewBox="0 0 11.4 14.4" style="display:block"><circle cx="5.7" cy="1.3" r="1.25" fill="#f6c543"/><path d="M5.7 1C3.1 1 1.9 3 1.9 5.6V10L.2 12.4H11.2L9.5 10V5.6C9.5 3 8.3 1 5.7 1Z" fill="#f6c543"/><path d="M4.6 12.4H6.8L5.7 14.2Z" fill="#f6c543"/></svg>';
function serviceFolder(scene, t, dev) {
  const sf = t.serviceFolder;
  const notices = scene.notices || [];
  const count = scene.noticeCount ?? notices.length;
  const cards = notices
    .map((n) => {
      const rows = (n.rows || []).map(([k, v]) => `<div class="sf-row"><span class="sf-k">${esc(k)}</span><span class="sf-v">${esc(v)}</span></div>`).join('');
      // A customer-service message (n.kf, Android) is a one-line card with a filled yellow bell; an older unread
      // one peeks out underneath with a ⌄ (rule serviceFreeformSilent, Android 8.0.79).
      const bell = n.kf ? `<span class="sf-bell kf">${KF_BELL}</span>` : t.platform === 'android' ? `<span class="sf-bell">${icon('bellring-on-outlined', 18, scene.tip ? '#888888' : sf.moreColor)}</span>` : '';
      const peek = n.kf && n.peek ? `<div class="sf-peek"><span class="sf-pt">${esc(n.peek)}</span><span class="sf-pc"><svg width="9" height="5" viewBox="0 0 9 5"><path d="M.5.5 4.5 4.3 8.5.5" fill="none" stroke="#b0b0b0" stroke-width="1"/></svg></span></div>` : '';
      return `<div class="sf-card${n.kf ? ' kf' : ''}"${sim(n)}><div class="sf-head"><span class="sf-av">${avatarInner(n.avatar ?? { text: (n.account || '?').slice(0, 1), color: '#c9c9c9' }, n.account, t)}</span>
        <span class="sf-title">${esc(n.account || '')}: ${esc(n.title || '')}</span><span class="sf-time">${esc(n.time || '')}</span>${bell}</div>${n.kf ? '' : rows}</div>${peek}`;
    })
    .join('');
  const feed = (scene.feed || [])
    .slice(0, 4)
    .map((f, i) => {
      const x = i % 2 ? sf.tileGap + sf.tile + sf.tileGap : sf.tileGap;
      const y = Math.floor(i / 2) * (sf.tileHeight + sf.tileGap);
      const pic = f.image ? avatarInner(f.image, f.title, t) : '';
      return `<div class="sf-tile" style="left:${x}px;top:${y}px"><div class="sf-pic">${pic}</div>
        <div class="sf-tt">${esc(f.title || '')}</div>
        <div class="sf-au"><span class="sf-aav">${f.authorAvatar ? avatarInner(f.authorAvatar, f.author, t) : ''}</span><span class="sf-an">${esc(f.author || '')}</span><span class="sf-lk">${f.image && f.likes ? icon('like-outlined', 14, sf.timeColor) : ''}${esc(f.likes ?? '')}</span></div></div>`;
    })
    .join('');
  const tab = scene.feedTab === 'following' ? 1 : 0;
  return `${innerNav({ title: scene.title || '服务号', right: ['search', 'person'], bg: sf.bg, sb: scene.statusBar, slots: t.platform === 'android' ? {} : { search: 56 } }, t, dev)}
    <div class="sf" style="top:${dev.statusBar + t.nav.height}px">
      ${t.platform === 'android' && scene.tip ? `<div class="sf-tip">${esc(scene.tip === true ? '轻触可设置重要通知' : scene.tip)}<span class="sf-tipx"><svg width="10" height="10" viewBox="0 0 10 10"><path d="M.5.5l9 9M9.5.5l-9 9" stroke="#b2b2b2" stroke-width="1"/></svg></span></div>` : ''}${scene.read && notices[0] ? `<div class="sf-c"${scene.notificationsSimId ? sim({ simId: scene.notificationsSimId }) : ''}><span class="sf-cl">通知</span><span class="sf-cr">${esc(notices[0].account || '')} : ${esc(notices[0].title || '')}</span><span class="sf-cc">${icon('arrow-outlined', 18, sf.moreColor)}</span></div>` : count ? `<div class="sf-h">${esc(count)}条通知</div>${cards}<div class="sf-more">全部通知 ${icon('arrow-outlined', 18, sf.moreColor)}</div>` : ''}
      <div class="sf-feedh${scene.read ? ' c' : ''}"><span class="sf-h2">贴图</span><span class="sf-tabs"><span class="${tab === 0 ? 'on' : ''}">推荐</span><span class="${tab === 1 ? 'on' : ''}">关注</span></span></div>
      <div class="sf-feed">${feed}</div>
    </div>`;
}

const SCREEN_CSS = {
  chat: (t, dev) => {
    const c = t.chat, ib = t.inputBar, tc = t.templateCard, lc = t.linkCard, mp = t.mpCard;
    return `
  body{background:${c.bg}}
  .nav.inner{justify-content:center}
  ${xcardCss(t)}
  .nav.inner.div{border-bottom:.5px solid #d6d6d6}
  .back{position:absolute;left:16px;top:0;height:100%;display:flex;align-items:center;gap:8px}
  .emo{font-size:${t.chat.emojiScale ?? 1.2}em;line-height:0;vertical-align:${t.chat.emojiShift ?? -0.08}em}
  .wxe{display:inline-block;line-height:0;vertical-align:${t.chat.wxEmojiShift ?? -0.22}em}
  .nb{min-width:24px;height:24px;margin-left:-4px;padding:0 7px;border-radius:12px;background:#d6d6d6;font-size:14px;line-height:24px;text-align:center;color:${t.color.navText}}
  .nav-right2{position:absolute;right:0;top:0;height:100%;display:flex;align-items:center;padding-right:8px}
  .ni{display:flex;justify-content:center}
  .msgs{position:absolute;left:0;right:0;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end}
  .msgs-in{margin-bottom:auto;padding-bottom:${c.bottomPad}px}
  .m-div{height:22px;display:flex;align-items:center;justify-content:center;font-size:13px;color:#a5a5a5}
  .m-time{height:${c.timeBlock}px;line-height:${c.timeBlock}px;text-align:center;font-size:${c.timeSize}px;color:${c.timeColor}}
  .msg{position:relative;display:flex;padding:0 ${c.side}px;min-height:${c.avatar}px}
  .msg.me{flex-direction:row-reverse}
  .m-av{flex:none;width:${c.avatar}px;height:${c.avatar}px;border-radius:${c.avatarRadius}px;overflow:hidden;background:#ddd}
  .m-body{position:relative;margin:0 ${c.gap}px;max-width:${c.maxBubble}px;min-width:0}
  .m-name{position:absolute;left:0;top:-3px;height:13px;line-height:13px;font-size:${c.nameSize}px;color:${c.nameColor};white-space:nowrap}
  .bubble{position:relative;background:${c.bubble};border-radius:${c.bubbleRadius}px}
  .bubble.named{margin-top:${c.namedTop ?? 13}px}
  .bubble::before{content:"";position:absolute;left:-5px;top:14.5px;border:5px solid transparent;border-left:0;border-right-color:${c.bubble}}
  .bubble.me{background:${c.meBubble}}
  .msg.me .bubble::before{left:auto;right:-5px;border:5px solid transparent;border-right:0;border-left-color:${c.meBubble}}
  .tx{padding:${c.padV + 1}px ${c.padH}px ${c.padV - 1}px ${c.padH}px;letter-spacing:-0.41px;font-size:${c.textSize}px;line-height:${c.lineHeight}px;color:${t.color.text};word-break:break-word}
  .tx{display:flex;justify-content:${c.shortAlign || 'center'};min-width:${c.minBubble}px}.tx-in{min-width:0}
  .tc.bc{padding:0}.bc-tx.tx{letter-spacing:0}.bc-tx{display:block;min-width:0;padding:27.75px 32px 28px 32.7px;line-height:${c.plainLine || c.lineHeight}px}
  .po{margin-left:-4.5px}.pc{margin-right:-4.5px}.cp.hang{display:inline-block;width:0;white-space:nowrap}.cp.adj{margin-right:-4.5px}.nw{white-space:nowrap}.ph{display:inline-block;width:0;white-space:nowrap}.ph.fit{width:auto}
  .lc{width:${lc.width}px;height:auto;min-height:${lc.height}px;padding:0 ${lc.padX}px 30px} /* a 3-line desc makes the card 124pt (service-chat-push-code.png); 1 line keeps 122 */
  .lc-title{padding-top:9px;letter-spacing:-0.41px;font-size:${lc.titleSize}px;line-height:24px;color:${t.color.text};white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .lc-mid{display:flex;gap:10px;margin-top:1px}
  .lc-desc{flex:1;min-width:0;letter-spacing:-0.5px;font-size:${lc.descSize}px;line-height:20px;color:${lc.descColor};overflow:hidden;max-height:60px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical}
  .lc-thumb{flex:none;width:${lc.thumb}px;height:${lc.thumb}px;margin-top:1px;margin-right:1px;overflow:hidden}
  .lc-src{position:absolute;left:${lc.padX}px;right:${lc.padX}px;bottom:8px;height:14px;display:flex;align-items:center;gap:3px;margin-left:0.5px;font-size:${lc.sourceSize}px;color:${lc.descColor}}
  .m-sys{padding:0 ${c.sysPadX}px;text-align:center;font-size:${c.sysSize}px;line-height:${c.sysLine}px;color:${c.sysColor};letter-spacing:-0.3px;line-break:strict}
  .m-sys-l{color:${c.sysLink}}
  .m-link{color:${c.sysLink}}
  .m-url{letter-spacing:0;word-break:break-all}
  .mm-x{position:absolute;inset:0;z-index:18}
  .mm{position:absolute;z-index:19;background:#4c4c4c;border-radius:8px}
  .mm-i{position:absolute;width:58.1px;height:73px}
  .mm-g{position:absolute;left:50%;top:14.75px;margin-left:-11px;width:22px;height:22px;display:flex;align-items:center;justify-content:center}
  .mm-l{position:absolute;left:-8px;right:-8px;top:39.5px;text-align:center;font-size:14px;line-height:18px;color:#fff;white-space:nowrap;letter-spacing:0}
  .mm-div{position:absolute;left:16px;right:16px;height:1px;transform:scaleY(.5);background:#5e5e5e;transform-origin:top}
  .mm-ar{position:absolute;top:100%;width:0;height:0;border:4.75px solid transparent;border-top:4.5px solid #4c4c4c;border-bottom:0}
  .mm-ar.up{top:auto;bottom:100%;border-top:0;border-bottom:4.5px solid #4c4c4c}
  .tx-hl{background:#89dc75;position:relative}
  .tx-hd{position:absolute;width:10px;height:10px;background:#57be6a;border-radius:50%}
  .tx-hd.l{left:-5px;top:-9px}
  .tx-hd.r{right:-5px;bottom:-9px}
  .m-img{border-radius:4px;overflow:hidden;background:#f2f2f2}
  .m-img.named{margin-top:13px}
  .bubble.vc{display:flex;align-items:center;height:${c.voice.h}px;gap:${c.voice.gap}px;padding:0 ${c.voice.pad}px;color:${t.color.text};font-size:${c.voice.size}px;letter-spacing:0}
  .msg.me .bubble.vc{justify-content:flex-end}.vc-g{display:flex;flex:none}.vc-s{line-height:1}
  .m-row.vc-row{gap:0}.vc-row.named{margin-top:${c.namedTop ?? 13}px}.vc-row.named>.bubble.named{margin-top:0}.vc-dot{flex:none;width:${c.voice.dot}px;height:${c.voice.dot}px;border-radius:50%;background:${t.color.red};margin-left:${c.voice.dotGap}px}
  .vc-tt{flex:none;margin-left:${c.voice.pillGap}px;height:${c.voice.pillH}px;line-height:${c.voice.pillH}px;padding:0 ${c.voice.pillPad}px;border-radius:${c.voice.pillH / 2}px;background:#e1e1e1;color:#4c4c4c;font-size:${c.voice.pillSize}px}
  .m-stk{flex:none}.m-stk.named{margin-top:${c.sticker.namedTop}px}.msg.me .m-stk{margin-left:auto}
  .m-body.has-qt{display:flex;flex-direction:column;align-items:flex-start}.msg.me .m-body.has-qt{align-items:flex-end}
  .m-qt{display:flex;margin-top:${c.quote.gap}px;max-width:100%}.msg.me .m-qt{justify-content:flex-end}
  .m-qt>span{display:block;height:${c.quote.h}px;line-height:${c.quote.h}px;padding:0 ${c.quote.padX}px;border-radius:${c.quote.radius}px;background:${c.quote.bg};color:${c.quote.color};font-size:${c.quote.size}px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;letter-spacing:${c.quote.tracking ?? 0}px}
  .m-img>img,.m-img>div,.m-img>svg{width:100%!important;height:100%!important}
  .nt2{display:flex;flex-direction:column;align-items:center;margin-top:-3px}.nt2-t{display:flex;align-items:center;line-height:22px}.nt2-a{display:flex;margin-left:1px;margin-right:-6px}.nt2-s{font-size:14px;line-height:18px;color:#6b6b6b;font-weight:400}
  .m-row{display:flex;align-items:center;gap:${c.failedGap || 8}px}.msg.me .m-row{flex-direction:row}.m-fail{flex:none}
  .tx-menu{display:block}.tx-opt{display:block;color:${c.menuColor || '#576b95'}}
    ${c.latinTracking != null ? `.lt{letter-spacing:${c.latinTracking}px}` : ''}
    .m-ai{margin-top:${c.aiGap}px;margin-bottom:${c.aiAfter ?? 0}px;padding-left:1px;font-size:${c.aiSize}px;line-height:16px;color:${c.aiColor};white-space:nowrap}
  .mpc{width:${mp.width}px;padding:${mp.headTop}px ${mp.padX}px 0}
  .mpc-h{display:flex;align-items:center;gap:4px;height:${mp.icon}px;padding:0 ${mp.headPadX - mp.padX}px}
  .mpc-ic{flex:none;width:${mp.icon}px;height:${mp.icon}px;border-radius:50%;overflow:hidden;background:#f2f3ee}
  .mpc-an{font-size:${mp.appNameSize}px;color:${mp.appNameColor};white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .mpc-t{padding:0 ${mp.headPadX - mp.padX}px;margin-top:7.5px;font-size:${mp.titleSize}px;line-height:24px;letter-spacing:-0.41px;color:${t.color.text};white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .mpc-cv{width:${mp.cover}px;height:${mp.coverH}px;margin-top:5px;overflow:hidden;border-radius:2px;background:#f2f2f2}
  .mpc-cv>img,.mpc-cv>div,.mpc-cv>svg{width:100%!important;height:100%!important}
  .mpc-page{position:relative;background:#18201b;color:#e8ebe8;overflow:hidden}
  .mpc-pg-glow{position:absolute;left:-60px;top:-75px;width:125px;height:125px;border-radius:50%;background:rgba(255,255,255,.05)}
  .mpc-pg-tag{position:absolute;left:20.5px;top:19.5px;height:15px;line-height:13px;padding:0 6px;border:1px solid rgba(232,235,232,.6);border-radius:8px;font-size:9px}
  .mpc-pg-t{position:absolute;left:21px;right:40px;top:47px;font-size:15px;line-height:28px;font-weight:600}
  .mpc-pg-f{position:absolute;left:21px;bottom:19px;display:flex;align-items:center;gap:5px;font-size:7.5px;color:rgba(232,235,232,.55)}
  .mpc-pg-dot{width:12px;height:12px;border-radius:50%;background:rgba(232,235,232,.25)}
  .mpc-f{position:relative;height:${mp.footer}px;display:flex;align-items:center;gap:${mp.footerGap ?? 5.7}px;padding:${mp.footerPadT ?? 0}px ${mp.headPadX - mp.padX}px 0 ${mp.footerPadL ?? mp.headPadX - mp.padX}px;font-size:${mp.footerSize}px;color:${mp.footerColor}}
  ${mp.footerLine ? `.mpc-f::before{content:"";position:absolute;left:${mp.footerLine.inset}px;right:${mp.footerLine.inset}px;top:${mp.footerLine.top}px;height:1px;transform:scaleY(.34);background:#e5e5e5}` : ''}
  .tc{margin-left:${tc.x}px;margin-right:${tc.x}px;background:#fff;border-radius:${tc.radius}px;padding-top:${tc.padTop}px}
  .tc-head{position:relative;height:24px;padding:0 ${tc.padX}px}
  .tc-title{letter-spacing:-0.41px;font-size:${tc.titleSize}px;line-height:24px;color:${t.color.text}}
  .tc-ic{position:absolute;top:50%;transform:translateY(-50%)}
  .tc-rows{padding:${tc.rowsTop ?? 17.5}px ${tc.padX}px ${tc.rowsBottom ?? 17.5}px}
  .tc-row{display:flex;height:${tc.rowHeight}px;align-items:center;font-size:${tc.rowSize}px;letter-spacing:${tc.tracking ?? -0.24}px}
  .tc-k{flex:none;width:${tc.valueX}px;color:${tc.labelColor}}
  .tc-v{flex:1;min-width:0;color:#000;${tc.valueTracking != null ? `letter-spacing:${tc.valueTracking}px;` : ''}white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .tc-act{position:relative;margin:0 19px;height:${tc.actionHeight}px;border-top:.5px solid #e5e5e5;display:flex;align-items:center;justify-content:space-between;padding-left:0;padding-bottom:1px;font-size:${tc.actionSize}px;letter-spacing:-0.15px;color:#000}
  .tc-chev{margin-right:0}
  .tc-row.wrap{height:auto;min-height:${tc.rowHeight}px;align-items:flex-start;padding:${(tc.rowHeight - (tc.wrapLine || 24)) / 2}px 0}
  ${tc.valueLatinTracking != null ? `.tc-v .lt{letter-spacing:${tc.valueLatinTracking}px}` : ''}
  .tc-row.wrap .tc-v{white-space:normal;line-height:${tc.wrapLine || 24}px}
  .tc-row.wrap .tc-k{line-height:${tc.wrapLine || 24}px}
  .kb{position:absolute;left:0;right:0;bottom:0;background:#d1d4d9}
  .ib{position:absolute;left:0;right:0;bottom:0;background:${ib.bg};border-top:.5px solid ${ib.line}}
  .mb{position:absolute;left:0;right:0;bottom:0;background:${ib.bg};border-top:.5px solid ${ib.line}}
  .mb-kb{position:absolute;left:10.75px;top:15.25px}
  .mb-div0{position:absolute;left:48px;top:8px;width:.5px;height:40px;background:#dedede}
  .mb-items{position:absolute;left:48.5px;right:0;top:0;height:56px;display:flex}
  .mb-it{position:relative;flex:1;display:flex;align-items:center;justify-content:center;gap:6px;font-size:14px;letter-spacing:-0.4px;color:#191919}
  .mb-div{position:absolute;left:0;top:8px;width:.5px;height:40px;background:#dedede}
  .mb-mk{display:flex;margin-top:1px}
  .mb-sub{display:flex;margin-left:-1px;margin-top:-0.5px}
  .sm-shade{position:absolute;inset:0;z-index:8}
  .sm{position:absolute;z-index:9;background:#f7f7f7;border-radius:8px;padding:2.5px 0 3px;box-shadow:0 0 0 .5px rgba(0,0,0,.02)}
  .sm-r{position:relative;height:43.5px;display:flex;align-items:center;padding:0 12px;white-space:nowrap;font-size:15px;letter-spacing:-0.2px;color:#191919}
  .sm-l{position:absolute;left:12px;right:12px;top:0;height:.5px;background:#dedede}
  .sm-m{display:flex;margin-left:6px;margin-top:1px}
  .sm-ar{position:absolute;bottom:-5px;width:0;height:0;border-left:5.5px solid transparent;border-right:5.5px solid transparent;border-top:5px solid #f7f7f7}
  .ib-menu .ib-f{left:96px!important}
  .nmp{position:absolute;right:0;z-index:7;height:40px;display:flex;align-items:center;padding:0 18.5px 0 15.5px;gap:7px;background:#fff;border-radius:20px 0 0 20px;box-shadow:0 0 6px rgba(0,0,0,.08);font-size:14px;color:${t.color.green}}
  .nmp-c{display:flex}
  .nmp-n{margin-right:3px}
  ${t.platform === 'android' ? `
  .nmp-a{height:39.7px;padding:0 15px 0 20px;gap:9px;background:#fcfcfc;box-shadow:none;border:.34px solid #cdcdcd;border-right:0;color:#58be6a;font-size:13.6px;letter-spacing:-0.3px}
  .nmp-a .nmp-n{margin-right:0}
  .mb .mb-kb{left:10.7px;top:14.7px}
  .mb .mb-div0,.mb .mb-div{top:12px;height:31.7px;width:.67px}
  .mb .mb-it{font-size:16.5px;letter-spacing:-0.1px;gap:0}
  .mb .mb-chat{margin-left:6px}
  .mb .mb-sub{margin-left:9.7px;margin-top:0}
  .sm.sm-a{background:#fff;border-radius:0;padding:0;box-shadow:0 0 7px rgba(0,0,0,.13)}
  .sm-a .sm-r{height:56.2px;padding:0 17px 0 17px;font-size:17px;letter-spacing:-0.3px}
  .sm-a .sm-l{left:0;right:0;height:.33px;background:#e5e5e5}
  .sm-a .sm-m{margin-left:8.7px;transform:scale(.8);transform-origin:left center}
  .sm-a .sm-link{margin-left:3.6px;transform:scale(1.3)}.sm-a .sm-chat{margin-left:7.7px;transform:scale(.89)}
  .msgs-in{padding-top:10px}` : ''}
  .ib-mdiv{position:absolute;left:48px;top:8px;width:.5px;height:40px;background:#dedede}
  .m-lmk{display:inline-block;vertical-align:${c.linkMark?.shift ?? -2.6}px;margin:0 ${c.linkMark?.mr ?? 1.6}px 0 ${c.linkMark?.ml ?? 6.5}px}
  .ib-ic{position:absolute;top:${ib.fieldTop + ib.fieldHeight / 2 - ib.iconSize / 2}px}
  .ib-mic{position:absolute;right:${ib.micRight ?? 14}px;top:50%;transform:translateY(-50%);display:flex}
  .ib-caret{position:absolute;left:${(ib.caret || {}).x}px;top:50%;width:2px;height:${(ib.caret || {}).h}px;margin-top:${-((ib.caret || {}).h || 0) / 2}px;border-radius:1px;background:${t.color.green}}
  .ib-f{position:absolute;left:${ib.fieldLeft}px;right:${ib.fieldRight}px;top:${ib.fieldTop}px;height:${ib.fieldHeight}px;background:#fff;border-radius:4px;display:flex;align-items:center;justify-content:center;font-size:15px;letter-spacing:-0.24px}
  .ib-ph{color:#b2b2b2}.ib-text{color:${t.color.text};align-self:center;margin-right:auto;padding-left:${ib.textPad ?? 10}px}
  .ib-hold{position:absolute;background:#fff;display:flex;align-items:center;justify-content:center;font-size:${(ib.hold || {}).size}px;font-weight:${(ib.hold || {}).weight};color:${(ib.hold || {}).color};letter-spacing:.2px;white-space:pre}
  .ib-qt{position:absolute;background:${(ib.quoteBox || {}).bg};border-radius:4px;display:flex;align-items:center;padding:0 ${(ib.quoteBox || {}).padX}px;font-size:${(ib.quoteBox || {}).size}px;color:${(ib.quoteBox || {}).color};box-sizing:border-box}
  .ib-qt>span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:calc(100% - 30px)}.ib-qx{position:absolute;top:50%;transform:translateY(-50%);display:flex}
  .ib-caret-i{display:inline-block;vertical-align:middle;width:2px;height:${(ib.caret || {}).h}px;margin:-2px 0 0 1px;border-radius:1px;background:${t.color.green}}
  .ib-send{position:absolute;display:flex;align-items:center;justify-content:center;color:#fff}
  .pn{position:absolute;left:0;right:0;bottom:0;overflow:hidden;background:${ib.bg}}.pn>img{position:absolute;left:0;top:0}.pn-h{position:absolute}
  `;
  },
  'image-viewer': () => 'body{background:#000}',
  miniprogram: (t, dev) => {
    const mp = t.miniProgram;
    return `
  body{background:#fff}
  .mp-top{position:relative;z-index:2}
  .mp-nav{justify-content:center}
  .mp-home{position:absolute;left:${mp.homeX}px;top:0;height:100%;display:flex;align-items:center}
  .cap{position:absolute;z-index:3;left:${mp.capX}px;top:${mp.capY}px;width:${mp.capW}px;height:${mp.capH}px;border-radius:${mp.capH / 2}px;border:1px solid #f4f4f4;background:rgba(255,255,255,.6);display:flex;align-items:center;box-sizing:border-box}
  .cap.dark{border-color:rgba(255,255,255,.2);background:rgba(0,0,0,.15)}
  .cap-b{flex:1;height:100%;display:flex;align-items:center;justify-content:center}
  .cap-d{flex:none;width:.5px;height:20px}
  .cap-l{position:absolute;z-index:4;display:flex;align-items:center;padding:0 7px 0 6px;box-sizing:border-box;border:1px solid #f4f4f4;border-right:0;border-radius:${mp.capH / 2}px 0 0 ${mp.capH / 2}px;background:#fff}
  .cap-li{flex:none;width:20px;height:20px;border-radius:50%;overflow:hidden;margin-right:4px}
  .cap-lt{font-size:14.6px;color:#1a1a1a;white-space:nowrap;letter-spacing:-0.3px}
  .mp-body{position:absolute;left:0;right:0;bottom:0;overflow:hidden}
  .mp-img{width:100%;height:100%}
  .mp-img>img{object-position:top}
  .mps{position:absolute;left:0;right:0;display:flex;flex-direction:column;align-items:center}
  .mps-ring{position:relative;width:${mp.ring}px;height:${mp.ring}px;border-radius:50%;border:1px solid #e8e8e8;box-sizing:border-box;display:flex;align-items:center;justify-content:center}
  .mps-ic{width:${mp.splashIcon}px;height:${mp.splashIcon}px;border-radius:50%;overflow:hidden}
  .mps-dot{position:absolute;right:1px;top:21px;width:3.5px;height:3.5px;border-radius:50%;background:${t.color.green}}
  .mps-name{margin-top:${mp.nameGap}px;font-size:${mp.nameSize}px;font-weight:600;color:${t.color.text};letter-spacing:-0.3px}
  `;
  },
  'oa-folder': (t, dev) => `${OM3_CSS(t)}
  .of-empty{position:absolute;left:0;right:0;text-align:center;font-size:13px;color:#7f7f7f;z-index:1} /* Android, nothing followed (oa-folder-empty.png) */
  body{background:#ededed}
  .back{position:absolute;left:16px;top:0;height:100%;display:flex;align-items:center}
  .nav-right2{position:absolute;right:0;top:0;height:100%;display:flex;align-items:center;padding-right:8px}
  .ni{display:flex;justify-content:center}
  .of{position:absolute;left:0;right:0;bottom:0;overflow:hidden}
  .of-card{position:relative;margin:12px 8px 0;background:#fff;border-radius:8px;height:187px}
  .of-pill{margin:16px auto 0;width:max-content;height:40px;border-radius:20px;background:#e6e6e6;display:flex;align-items:center;padding:0 9px 0 12px}
  .of-pill+.of-card{margin-top:20px}
  .of-pa{width:24px;height:24px;border-radius:50%;overflow:hidden;flex:none}
  .of-pa>*{width:100%;height:100%}
  .of-pt{margin:0 6px 0 7px;font-size:15px;letter-spacing:-0.2px;color:#171717}
  .of-src{position:absolute;left:16px;right:16px;top:16px;height:16px;display:flex;align-items:center;gap:7px}
  .of-si{width:16px;height:16px;border-radius:50%;overflow:hidden;flex:none}
  .of-sn{font-size:15px;font-weight:600;color:#576b95;letter-spacing:-0.24px}
  .of-x{margin-left:auto}
  .of-body{position:absolute;left:16px;right:16px;top:50.5px;display:flex;gap:20px}
  .of-txt{flex:1;min-width:0}
  .of-h{font-size:17px;line-height:25.5px;letter-spacing:-0.41px;color:#1a1a1a;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .of-m{margin-top:2px;font-size:14px;letter-spacing:-0.24px;color:#b2b2b2}
  .of-th{flex:none;width:64px;height:64px;background:#f2f2f2;overflow:hidden;margin-top:2.5px;border-radius:2px}
  .of-more{position:absolute;left:16px;right:16px;top:139px;height:48px;border-top:.5px solid #e5e5e5;display:flex;align-items:center;justify-content:space-between;font-size:14px;letter-spacing:-0.24px;color:#576b95}
  .of-more>svg{margin-right:3.5px}
  .of-ms{height:82px;display:flex;align-items:center;justify-content:center;gap:2px;font-size:14px;letter-spacing:-0.24px;color:#9a9a9a}
  .of-feed{padding:0 16px;font-size:17px;font-weight:600;letter-spacing:-0.41px;color:#1a1a1a;line-height:24px}
  .of-feed+.of-k{margin-top:19px}
  .of-k{margin:12px 8px 0;background:#fff;border-radius:8px;padding:14px 16px 10.5px}
  .of-kh{font-size:17px;line-height:24.5px;color:#1a1a1a;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .of-ki{margin-top:10.25px;border-radius:6px;overflow:hidden;background:#f2f2f2}
  .of-ki>*{width:100%;height:100%;object-fit:cover;display:block}
  .of-ks{margin-top:7.5px;font-size:15px;line-height:24px;color:#b2b2b2}
  .of-vids{display:flex;gap:8px;margin:12px 8px 0}.of-v{position:relative;flex:1;height:260px;border-radius:8px;overflow:hidden;background:#f2f2f2}.of-v>img,.of-v>div{width:100%;height:100%;object-fit:cover;display:block}
  .of-play{position:absolute;left:50%;top:50%;margin:-15px 0 0 -15px;display:flex}
  `,
  'service-folder': (t, dev) => {
    const sf = t.serviceFolder;
    return `
  body{background:${sf.bg}}
  .back{position:absolute;left:16px;top:0;height:100%;display:flex;align-items:center}
  .nav-right2{position:absolute;right:0;top:0;height:100%;display:flex;align-items:center;padding-right:8px}
  .ni{display:flex;justify-content:center}
  .sf{position:absolute;left:0;right:0;bottom:0;overflow:hidden}
  .sf-h{height:${138 - 92}px;padding:${116.5 - 92 - 10.5}px 0 0 20px;font-size:${sf.headerSize}px;line-height:21px;font-weight:600;color:${t.color.text}}
  .sf-card{position:relative;margin:0 ${sf.cardX}px;background:#fff;border-radius:${sf.cardRadius}px;padding:17px 0 12px}
  .sf-card+.sf-card{margin-top:${sf.cardX}px}
  .sf-head{position:relative;height:21px;display:flex;align-items:center;padding:0 11.5px 0 12px;margin-bottom:9px}
  .sf-av{flex:none;width:20px;height:20px;border-radius:50%;overflow:hidden;margin-right:9px}
  .sf-title{letter-spacing:-0.24px;font-size:${sf.noticeSize}px;font-weight:600;color:${t.color.text};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;min-width:0}
  .sf-time{flex:none;margin-left:8px;font-size:${sf.noticeSize}px;color:${sf.timeColor}}
  .sf-row{display:flex;height:${sf.rowHeight}px;align-items:center;padding:0 11.5px 0 41px;letter-spacing:-0.24px;font-size:${sf.noticeSize}px;color:${t.color.text}}
  .sf-k{flex:none;width:90.5px}.sf-v{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .sf-more{height:48px;display:flex;align-items:center;justify-content:center;gap:2px;padding-top:7px;font-size:${sf.noticeSize}px;color:${sf.moreColor}}
  
  .sf-feedh{position:relative;height:${428 - 332}px}
  .sf-h2{position:absolute;left:20px;top:${359 - 332 - 10.5}px;line-height:21px;font-size:${sf.headerSize}px;font-weight:600;color:${t.color.text}}
  .sf-tabs{position:absolute;right:20px;letter-spacing:-0.24px;top:${358 - 332 - 10.5}px;display:flex;gap:13.5px;font-size:${sf.headerSize}px;line-height:21px;color:#7f7f7f}
  .sf-tabs .on{color:${t.color.text};font-weight:600;position:relative}
  .sf-tabs .on::after{content:"";position:absolute;left:1.5px;right:1.5px;bottom:-${373.5 - 358 - 10.5 + 0}px;height:2px;background:${t.color.text}}
  .sf-c{position:relative;height:58px;margin:0 20px;border-bottom:.5px solid #e0e0e0;display:flex;align-items:center;font-size:${sf.headerSize}px;letter-spacing:-0.24px}
  .sf-cl{font-weight:600;color:${t.color.text}}
  .sf-cr{margin-left:auto;color:#b2b2b2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:280px}
  .sf-cc{display:flex;margin-right:-1px}
  .sf-feedh.c{height:61.5px}
  .sf-feedh.c .sf-h2{top:26px}
  .sf-feedh.c .sf-tabs{top:25px}
  .sf-feed{position:relative}
  .sf-tile{position:absolute;width:${sf.tile}px;height:${sf.tileHeight}px;background:#fff;border-radius:${sf.tileRadius}px;overflow:hidden}
  .sf-pic{height:${sf.tileImage}px;background:#f2f2f2}
  .sf-tt{padding:8px 8px 0 6px;letter-spacing:-0.24px;font-size:15px;line-height:21px;color:${t.color.text};display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;height:50px}
  .sf-au{position:absolute;left:6px;right:6px;bottom:8px;height:20px;display:flex;align-items:center;gap:5px;font-size:13px;color:${sf.timeColor}}
  .sf-aav{flex:none;width:16px;height:16px;border-radius:50%;overflow:hidden;background:#e5e5e5}
  .sf-an{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sf-lk{flex:none;display:flex;align-items:center;gap:3px}
  `;
  },
};

// ---------- half-screen sheets (over any screen) ----------
// Tile ids for the interactive mode (data-sim="mpmenu:<id>"): the icon key, with the gear as 「settings」.
const tileSim = (ic) => `mpmenu:${ic === 'gear' ? 'settings' : ic === 'dots' ? 'float' : ic}`;
const MENU_TILES = [
  ['转发给朋友', 'share'], ['当前页面不\n可分享', 'moments', true], ['星标', 'star'], ['收藏', 'fav'], ['添加到\n我的小程序', 'mine'], ['添加到桌面', 'desktop'],
  ['浮窗', 'float', false, 'NEW'], ['设置', 'gear'], ['反馈与投诉', 'warn'], ['重新进入\n小程序', 'reload'], ['复制链接', 'link'], ['翻译', 'translate'],
];
// Android 8.0.79 (miniprogram-capsule-menu.png, Xiaomi): no 星标, 浮窗 without NEW,
// rows of 5 and 6, and a 「转发给」 row of recent chats above them.
const MENU_TILES_ANDROID = [
  [['转发给朋友', 'share'], ['分享到朋友圈', 'moments', true], ['收藏', 'fav'], ['添加到\n我的小程序', 'mine'], ['添加到桌面', 'desktop']],
  [['浮窗', 'dots'], ['设置', 'gear'], ['反馈与投诉', 'warn'], ['重新进入\n小程序', 'reload'], ['复制链接', 'link'], ['翻译', 'translate']],
];
// 分享到朋友圈 aperture: eight coloured shutter blades around a dark hole (mp-share-image-sheet.png).
// The capsule menu's disabled 朋友圈 tile is the same aperture in grey on white.
const aperture = (C, gap) => {
  const R = 13, r = 4.6, f = (v) => v.toFixed(2);
  const pt = (rad, a) => [14 + rad * Math.cos(a), 14 + rad * Math.sin(a)];
  let d = '';
  for (let i = 0; i < 8; i++) {
    const a0 = -Math.PI / 2 + (i * Math.PI) / 4, a1 = a0 + Math.PI / 4;
    const [x0, y0] = pt(R, a0), [x1, y1] = pt(R, a1);
    d += `<path d="M14 14L${f(x0)} ${f(y0)}A${R} ${R} 0 0 1 ${f(x1)} ${f(y1)}Z" fill="${C[i]}"/>`;
  }
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 4;
    const [x0, y0] = pt(r, a), len = Math.sqrt(R * R - r * r);
    d += `<path d="M${f(x0)} ${f(y0)}l${f(len * Math.cos(a + Math.PI / 2))} ${f(len * Math.sin(a + Math.PI / 2))}" stroke="${gap}" stroke-width="1.4"/>`;
  }
  return `<svg width="28" height="28" viewBox="0 0 28 28" style="transform:scale(.97)">${d}<circle cx="14" cy="14" r="${r}" fill="${gap}"/></svg>`;
};
const APERTURE = aperture(['#fa5151', '#7d5bf5', '#2f8bf5', '#10aeff', '#07c160', '#91d300', '#ffc300', '#fa9d3b'], '#2c2c2c');
const APERTURE_OFF = aperture(Array(8).fill('#cfcfcf'), '#fff');
// wx.showShareImageMenu tiles draw their glyphs larger than the capsule-menu tiles.
const SHARE_IMAGE_SCALE = { share: 1.07, 'moments-c': 1, fav: 1.2, save: 1.16, sticker: 1.6 };
function tileIcon(k, t) {
  const off = t && offArt(`tile-${k}`, t); // own size, centred in the tile
  if (off) return off;
  const s = (d) => `<svg width="28" height="28" viewBox="0 0 28 28">${d}</svg>`;
  const line = 'fill="none" stroke="#1a1a1a" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"';
  switch (k) {
    case 'share': return s('<path d="M15 5.5v5C8 11 4.5 15 3.5 22.5 6.5 18 10 16.5 15 16.5v5l9.5-8z" fill="#07c160"/>');
    case 'moments': return APERTURE_OFF;
    case 'star': return s('<path d="M14 3.5l3.2 6.6 7.2 1-5.2 5 1.3 7.2L14 19.9l-6.5 3.4 1.3-7.2-5.2-5 7.2-1z" fill="none" stroke="#2aaeff" stroke-width="2" stroke-linejoin="round"/>');
    case 'fav': return s('<path d="M14 3 24 8.5 14 14 4 8.5z" fill="#2f8bf5"/><path d="M4 8.5 14 14v11L4 19.5z" fill="#ffc300"/><path d="M24 8.5 14 14v11l10-5.5z" fill="#fa5151"/>');
    case 'mine': return s('<circle cx="8" cy="8" r="4.5" fill="#ffc300"/><circle cx="19" cy="8" r="4.5" fill="#ffc300"/><circle cx="8" cy="19" r="4.5" fill="#ffc300"/><path d="M17 17l7 7M17 17h5M17 17v5" stroke="#ffc300" stroke-width="2" stroke-linecap="round"/>');
    case 'desktop': return s('<rect x="7" y="2" width="14" height="24" rx="1.5" fill="#91d300"/><circle cx="14" cy="22" r="1" fill="#fff"/>');
    case 'dots': return s('<circle cx="9.5" cy="14" r="2" fill="#1a1a1a"/><circle cx="18.5" cy="14" r="2" fill="#1a1a1a"/>');
    case 'float': return s(`<rect x="5" y="5" width="13" height="18" rx="2" ${line}/><path d="M22 7v14" ${line}/>`);
    case 'gear': return s(`<circle cx="14" cy="14" r="4" ${line}/><path d="M12 3h4l.7 3 2.6 1.5 3-1 2 3.4-2.3 2.1v3l2.3 2.1-2 3.4-3-1-2.6 1.5-.7 3h-4l-.7-3-2.6-1.5-3 1-2-3.4 2.3-2.1v-3L3.7 10l2-3.4 3 1 2.6-1.5z" ${line}/>`);
    case 'warn': return s(`<path d="M14 4 25 23H3z" ${line}/><path d="M14 11v6M14 20v.5" ${line}/>`);
    case 'reload': return s(`<path d="M21.5 9A9 9 0 1 0 23 14" ${line}/><path d="M17 3.5l3.5 2.5-2.5 3.5" ${line}/>`);
    case 'link': return s(`<path d="M12 16l4-4M10 13l-3 3a3.5 3.5 0 0 0 5 5l3-3M18 15l3-3a3.5 3.5 0 0 0-5-5l-3 3" ${line}/>`);
    case 'moments-c': return s('<circle cx="14" cy="14" r="9" fill="none" stroke="#f5a623" stroke-width="0"/><path d="M14 5a9 9 0 0 1 8.5 6H14z" fill="#f25643"/><path d="M22.5 11A9 9 0 0 1 20 21L14 14z" fill="#ffc300"/><path d="M20 21a9 9 0 0 1-10 1.8L14 14z" fill="#91d300"/><path d="M10 22.8A9 9 0 0 1 5 15.5L14 14z" fill="#2aaeff"/><path d="M5 15.5A9 9 0 0 1 9 6.2L14 14z" fill="#9f6cf7"/><path d="M9 6.2A9 9 0 0 1 14 5v9z" fill="#ff7a45"/><circle cx="14" cy="14" r="3.5" fill="#2c2c2c"/>');
    case 'save': return s('<rect x="5" y="6" width="18" height="17" rx="2" fill="#2aaeff"/><path d="M14 3v12M9.5 10.5 14 15l4.5-4.5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>');
    case 'sticker': return s('<path d="M9.2 7.5c.3-.5 1-.5 1.3 0l4 7c.3.5.3 1 0 1.5l-4 7c-.3.5-1 .5-1.3 0l-4-7c-.3-.5-.3-1 0-1.5z" fill="#2aaeff"/><path d="M18.8 7.5c.3-.5 1-.5 1.3 0l4 7c.3.5.3 1 0 1.5l-4 7c-.3.5-1 .5-1.3 0l-4-7c-.3-.5-.3-1 0-1.5z" fill="#2aaeff"/>');
    case 'translate': return s(`<rect x="13" y="3" width="11" height="11" ${line}/><rect x="4" y="13" width="11" height="11" fill="#fff" stroke="#1a1a1a" stroke-width="1.6"/><path d="M16 11.5l2.5-6 2.5 6M17 9.5h3M6.5 16h6M9.5 15v1.5M7 22c2.5-1 4-3 4.5-5.5M8 18.5c1 2 2.5 3.5 4.5 4" fill="none" stroke="#1a1a1a" stroke-width="1.2"/>`);
  }
  return '';
}
// 「选择提醒的人」 (typing @ in a group, iOS 8.0.80, chat-at-picker.png, 2026-12-02): the chat under a 50% scrim, a white
// sheet from y 160 (radius 12): ⌄ in a grey 24pt circle, centred title, 多选; a 36pt grey search field; then one 100pt section
// per member under its index letter (`initial`; Latin names use their first letter, otherwise #), 40pt avatar and the name,
// a hairline from x16; the A–Z index on the right edge with the first letter in a green dot. Yourself is not listed.
function atPicker(sh, t, dev) {
  if (t.platform === 'android') return atPickerAndroid(sh, t, dev);
  const members = (sh.members || []).map((m, i) => ({ ...m, i, ini: m.initial || (/^[A-Za-z]/.test(m.name) ? m.name[0].toUpperCase() : '#') }));
  const order = (c) => (c === '#' ? 'ZZ' : c);
  members.sort((a, b) => order(a.ini).localeCompare(order(b.ini)) || a.i - b.i);
  const letters = [...new Set(members.map((m) => m.ini))];
  let y = 278.5, prev = null; const rows = [];
  for (const m of members) {
    const head = m.ini !== prev; prev = m.ini;
    if (head) { rows.push(`<div class="atp-h" style="top:${y + 13}px">${esc(m.ini)}</div>`); y += 40; } else y -= 0;
    rows.push(`<div class="atp-r" data-sim="at:${m.i}" style="top:${y}px"><span class="atp-av">${avatarInner(m.avatar, m.name, t)}</span><span class="atp-n">${esc(m.name)}</span><i class="atp-l"></i></div>`);
    y += 60;
  }
  const idx = ['🔍', ...letters].map((l, i) => `<span class="atp-ix${i === 1 ? ' on' : ''}" style="top:${562 - letters.length * 8 + i * 16}px">${l === '🔍' ? '<svg width="9" height="9" viewBox="0 0 9 9" style="display:block"><circle cx="3.8" cy="3.8" r="3.1" fill="none" stroke="#191919" stroke-width="1"/><path d="M6.1 6.1 8.4 8.4" stroke="#191919" stroke-width="1"/></svg>' : esc(l)}</span>`).join('');
  return `<div class="atp-dim" data-sim="${esc(sh.simId || 'at:close')}"></div><div class="atp">
    <span class="atp-x" data-sim="${esc(sh.simId || 'at:close')}"><svg width="12" height="7" viewBox="0 0 12 7" style="display:block"><path d="M1 1l5 5 5-5" fill="none" stroke="#191919" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
    <div class="atp-t">选择提醒的人</div><div class="atp-m">多选</div>
    <div class="atp-s">${icon('search-outlined', 20, '#a5a5a5')}<span>搜索</span></div>${rows.join('')}${idx}</div>
  <style>.atp-dim{position:absolute;inset:0;z-index:30;background:rgba(0,0,0,.5)}
  .atp{position:absolute;z-index:31;left:0;right:0;top:160px;bottom:0;background:#fff;border-radius:12px 12px 0 0;overflow:hidden}
  .atp-x{position:absolute;left:16px;top:20px;width:24px;height:24px;border-radius:50%;background:#f7f7f7;display:flex;align-items:center;justify-content:center}
  .atp-t{position:absolute;left:0;right:0;top:20px;line-height:24px;text-align:center;font-size:15px;font-weight:500;color:${t.color.text}}
  .atp-m{position:absolute;right:16.5px;top:20px;line-height:24px;font-size:15px;color:${t.color.text}}
  .atp-s{position:absolute;left:8px;right:8px;top:68px;height:36px;border-radius:6px;background:#ededed;display:flex;align-items:center;justify-content:center;gap:5px;font-size:17px;color:#a5a5a5}
  .atp-h{position:absolute;left:16.5px;font-size:14px;line-height:17px;color:#737373}
  .atp-r{position:absolute;left:0;right:0;height:60px;margin-top:-160px}.atp-h{margin-top:-160px}
  .atp-av{position:absolute;left:16px;top:8.5px;width:40px;height:40px;border-radius:4px;overflow:hidden}.atp-av>*{width:100%!important;height:100%!important}
  .atp-n{position:absolute;left:68.5px;top:16.5px;line-height:24px;font-size:17px;color:${t.color.text};white-space:nowrap}
  .atp-l{position:absolute;left:16px;right:0;top:59.5px;height:.5px;background:#e5e5e5}
  .atp-ix{position:absolute;right:3px;width:16px;height:16px;margin-top:-160px;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:500;color:#191919;border-radius:50%}
  .atp-ix.on{background:#07c160;color:#fff}</style>`;
}
// Android 「选择提醒的人」 (8.0.79, chat-at-picker.png, loop 19): 50% scrim, white sheet from 201.3dp (radius 12), ⌄ in a 24dp
// #f8f8f8 circle at x8, centred 17dp title, 多选 (16dp) 17.3dp from the right; a 40dp #f7f7f7 search field (x16–383.7) with the
// glass and 「搜索」 left-aligned; members under pinyin index letters (`initial`, 14dp #737373; 43.7dp before the first section,
// 36dp before the others), 56dp rows (40dp avatar at x16, name 17dp at x74.3, #e5e5e5 hairline from x72 under every row); the
// index (🔍 + letters, 15dp pitch) at x≈388 with no highlight. Yourself is not listed.
function atPickerAndroid(sh, t, dev) {
  const members = (sh.members || []).map((m, i) => ({ ...m, i, ini: m.initial || (/^[A-Za-z]/.test(m.name) ? m.name[0].toUpperCase() : '#') }));
  const order = (c) => (c === '#' ? 'ZZ' : c);
  members.sort((a, b) => order(a.ini).localeCompare(order(b.ini)) || a.i - b.i);
  const letters = [...new Set(members.map((m) => m.ini))];
  let y = 297.3, prev = null; const rows = [];
  for (const m of members) {
    if (m.ini !== prev) { const h = prev === null ? 43.7 : 36; rows.push(`<div class="atp-h" style="top:${y + h - 22.7}px">${esc(m.ini)}</div>`); y += h; }
    prev = m.ini;
    rows.push(`<div class="atp-r" data-sim="at:${m.i}" style="top:${y}px"><span class="atp-av">${avatarInner(m.avatar, m.name, t)}</span><span class="atp-n">${esc(m.name)}</span><i class="atp-l"></i></div>`);
    y += 56;
  }
  const n = letters.length + 1, y0 = 549.3 - n * 7.5;
  const idx = ['🔍', ...letters].map((l, i) => `<span class="atp-ix" style="top:${y0 + i * 15}px">${l === '🔍' ? '<svg width="8" height="8" viewBox="0 0 9 9" style="display:block"><circle cx="3.8" cy="3.8" r="3.1" fill="none" stroke="#191919" stroke-width="1"/><path d="M6.1 6.1 8.4 8.4" stroke="#191919" stroke-width="1"/></svg>' : esc(l)}</span>`).join('');
  return `<div class="atp-dim" data-sim="${esc(sh.simId || 'at:close')}"></div><div class="atp">
    <span class="atp-x" data-sim="${esc(sh.simId || 'at:close')}"><svg width="11" height="6.5" viewBox="0 0 12 7" style="display:block"><path d="M1 1l5 5 5-5" fill="none" stroke="#191919" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
    <div class="atp-t">选择提醒的人</div><div class="atp-m">多选</div>
    <div class="atp-s">${icon('search-outlined', 18, '#a5a5a5')}<span>搜索</span></div>${rows.join('')}${idx}</div>
  <style>.atp-dim{position:absolute;inset:0;z-index:30;background:rgba(0,0,0,.5)}
  .atp{position:absolute;z-index:31;left:0;right:0;top:201.3px;bottom:0;background:#fff;border-radius:12px 12px 0 0;overflow:hidden}
  .atp>*{margin-top:-201.3px}
  .atp-x{position:absolute;left:8px;top:213px;width:24px;height:24px;border-radius:50%;background:#f8f8f8;display:flex;align-items:center;justify-content:center}
  .atp-t{position:absolute;left:0;right:0;top:212.7px;line-height:24px;text-align:center;font-size:17px;font-weight:500;color:${t.color.text}}
  .atp-m{position:absolute;right:17.3px;top:212.7px;line-height:24px;font-size:16px;color:${t.color.text}}
  .atp-s{position:absolute;left:16px;width:367.7px;top:257.3px;height:40px;border-radius:6px;background:#f7f7f7;display:flex;align-items:center;gap:9px;padding-left:29px;box-sizing:border-box;font-size:16.5px;color:#a5a5a5}
  .atp-h{position:absolute;left:14px;font-size:14px;line-height:18px;color:#737373}
  .atp-r{position:absolute;left:0;right:0;height:56px}
  .atp-av{position:absolute;left:16px;top:8.3px;width:40px;height:40px;border-radius:4px;overflow:hidden}.atp-av>*{width:100%!important;height:100%!important}
  .atp-n{position:absolute;left:74.3px;top:16px;line-height:24px;font-size:17px;color:${t.color.text};white-space:nowrap}
  .atp-l{position:absolute;left:72px;right:0;top:55.7px;height:.34px;background:#e5e5e5}
  .atp-ix{position:absolute;left:380px;width:16px;height:15px;display:flex;align-items:center;justify-content:center;font-size:10.5px;color:#191919}</style>`;
}
// wx getPhoneNumber (button open-type) half-screen, iOS 8.0.80 / Android 8.0.79 (mp-phone-auth.png, 接龙管家, loop 19): page under
// a 30% dim; #f7f7f7 sheet (radius 12) whose top sits 451.5pt (iOS) / 467.3dp (Android) above the bottom; 24pt app icon + name and
// a grey ⓘ; bold 17pt 「申请获取并验证你的手机号」 and the developer's grey reason; white 71pt cards (radius 8, 25pt margins): the
// WeChat-bound number (masked, 「微信绑定号码」 under it) = allow, 「不允许」 = deny; 「使用其它号码」 link. Declining closes it silently.
function phoneAuthSheet(sh, t, dev) {
  const and = t.platform === 'android', H = dev.height, top = H - (and ? 467.3 : 451.5), y = (v) => v;
  const o = and ? { name: 36.3, title: 74.3, sub: 105, c1: 140.6, c2: 224.6, link: 354.3, m: 24.7 } : { name: 36, title: 76.5, sub: 105, c1: 144.5, c2: 228.5, link: 359, m: 25 };
  const info = `<svg width="16.5" height="16.5" viewBox="0 0 17 17" style="display:block"><circle cx="8.5" cy="8.5" r="7.8" fill="none" stroke="#b2b2b2" stroke-width="1"/><circle cx="8.5" cy="5" r=".9" fill="#b2b2b2"/><path d="M8.5 7.4v5.2" stroke="#b2b2b2" stroke-width="1.1"/></svg>`;
  return `<div class="sh-dim" style="background:rgba(0,0,0,.3)" data-sim="sheet:deny"></div><div style="position:absolute;z-index:11;left:0;right:0;bottom:0;top:${top}px;background:#f7f7f7;border-radius:12px 12px 0 0">
    <span style="position:absolute;left:24px;top:32px;width:24px;height:24px;border-radius:50%;overflow:hidden">${avatarInner(sh.appIcon ?? { text: (sh.appName || '?').slice(0, 1), color: '#07c160' }, sh.appName, t)}</span>
    <span style="position:absolute;left:56.5px;top:${o.name - 4}px;line-height:22px;font-size:15px;color:#191919;white-space:nowrap">${esc(sh.appName || '')}</span>
    <span style="position:absolute;right:26px;top:35px">${info}</span>
    <div style="position:absolute;left:26px;top:${o.title - 4.5}px;line-height:24px;font-size:17px;font-weight:600;color:#000;white-space:nowrap">${esc(sh.title || '申请获取并验证你的手机号')}</div>
    <div style="position:absolute;left:24.5px;top:${o.sub - 3}px;line-height:20px;font-size:14px;color:#888;white-space:nowrap">${esc(sh.reason || '')}</div>
    <div data-sim="sheet:allow" style="position:absolute;left:${o.m}px;right:${o.m}px;top:${o.c1}px;height:71px;border-radius:8px;background:#fff;text-align:center">
      <div style="padding-top:${and ? 16.5 : 16.5}px;line-height:24px;font-size:17px;color:#191919">${esc(sh.number || '138****0000')}</div>
      <div style="line-height:16px;margin-top:${and ? -1 : 0}px;font-size:12px;color:#b2b2b2">${esc(sh.numberLabel || '微信绑定号码')}</div></div>
    <div data-sim="sheet:deny" style="position:absolute;left:${o.m}px;right:${o.m}px;top:${o.c2}px;height:71px;border-radius:8px;background:#fff;text-align:center;line-height:71px;font-size:17px;color:#191919">${esc(sh.deny || '不允许')}</div>
    <div data-sim="sheet:other" style="position:absolute;left:0;right:0;top:${o.link - 4}px;line-height:20px;text-align:center;font-size:14px;color:#576b95">${esc(sh.other || '使用其它号码')}</div></div>`;
}
// A mini program asking for a permission (wx.getLocation → 「获取你的位置信息」; mp-location-sheet.png on both phones, loop 23,
// 小程序示例 › 接口 › 位置 › 获取位置, declined). 50% dim; a white sheet (iOS from 576pt, Android from 553.3dp, radius 12): logo,
// name + bold 「申请」, ⓘ; the bold scope title; the grey purpose text the developer wrote; 拒绝 (#f2f2f2, green text) | 允许
// (green); an unticked circle 「已阅读并接受《<app>小程序隐私保护指引》」. `{kind: 'mp-location', appName, appIcon, title, text, guide}`
function mpPermissionSheet(sh, t, dev) {
  const A = t.platform === 'android', W = dev.width;
  const o = A ? { top: 553.33, icon: 22, ix: 24, nx: 58, name: 15, title: 80, tsz: 17.5, desc: 109, dsz: 14.3, dlh: 20.7, btn: 179, bw: 120, bh: 40, gap: 18, bsz: 17, chk: 250.7, cd: 16, csz: 13, info: [353.3, 26.7], green: '#58be6a' }
    : { top: 576, icon: 32, ix: 20, nx: 50, name: 15.5, title: 90, tsz: 17.5, desc: 117, dsz: 13.6, dlh: 16.5, btn: 181, bw: 119, bh: 48, gap: 17, bsz: 17, chk: 261, cd: 15, csz: 13, info: [376.5, 36.5], green: '#07c160' };
  const y = (v) => v;
  const info = `<svg width="${A ? 15.4 : 14.5}" height="${A ? 15.4 : 14.5}" viewBox="0 0 17 17" style="display:block"><circle cx="8.5" cy="8.5" r="7.8" fill="none" stroke="#b2b2b2" stroke-width="1"/><circle cx="8.5" cy="5" r=".9" fill="#b2b2b2"/><path d="M8.5 7.4v5.2" stroke="#b2b2b2" stroke-width="1.1"/></svg>`;
  const bl = (W - 2 * o.bw - o.gap) / 2;
  const btn = (x, bg, fg, id, label) => `<div data-sim="${id}" style="position:absolute;left:${x}px;top:${o.btn}px;width:${o.bw}px;height:${o.bh}px;border-radius:8px;background:${bg};color:${fg};font-size:${o.bsz}px;font-weight:500;line-height:${o.bh}px;text-align:center">${esc(label)}</div>`;
  const guide = sh.guide || `${sh.appName || ''}小程序隐私保护指引`;
  return `<div class="sh-dim" style="background:rgba(0,0,0,.5)"></div><div style="position:absolute;z-index:11;left:0;right:0;bottom:0;top:${o.top}px;background:#fff;border-radius:12px 12px 0 0">
    <span style="position:absolute;left:${o.ix}px;top:${o.icon}px;width:24px;height:24px;border-radius:50%;overflow:hidden">${avatarInner(sh.appIcon ?? { text: (sh.appName || '?').slice(0, 1), color: '#07c160' }, sh.appName, t)}</span>
    <span style="position:absolute;left:${o.nx}px;top:${o.icon}px;height:24px;line-height:24px;font-size:${o.name}px;color:#191919;white-space:nowrap">${esc(sh.appName || '')}<b style="font-weight:500;margin-left:${A ? 10 : 4}px">申请</b></span>
    <span style="position:absolute;left:${o.info[0]}px;top:${o.info[1]}px">${info}</span>
    <div style="position:absolute;left:${o.ix + (A ? 1 : 0.5)}px;top:${o.title - 13}px;height:26px;line-height:26px;font-size:${o.tsz}px;font-weight:${A ? 500 : 600};color:#191919;white-space:nowrap">${esc(sh.title || '获取你的位置信息')}</div>
    <div style="position:absolute;left:${o.ix + 0.5}px;right:${A ? 16 : 18}px;top:${o.desc - o.dlh / 2}px;line-height:${o.dlh}px;font-size:${o.dsz}px;color:#737373">${esc(sh.text || '')}</div>
    ${btn(bl, '#f2f2f2', o.green, 'sheet:deny', sh.deny || '拒绝')}${btn(bl + o.bw + o.gap, o.green, '#fff', 'sheet:allow', sh.allow || '允许')}
    <div data-sim="sheet:guide" style="position:absolute;left:0;right:0;top:${o.chk - 10}px;height:20px;display:flex;align-items:center;justify-content:center;font-size:${o.csz}px;color:#b2b2b2;white-space:nowrap;letter-spacing:${A ? 0 : -0.3}px"><span style="width:${o.cd - 3}px;height:${o.cd - 3}px;border:1.5px solid #aeaeae;border-radius:50%;margin-right:${A ? 5.5 : 8}px;flex:none"></span>已阅读并接受<span style="color:${A ? '#5b6a92' : '#576b95'}${A ? '' : ';margin-left:-3px'}">《${esc(guide)}》</span></div>
  </div>${A ? '<div style="position:absolute;left:0;right:0;bottom:0;height:15.67px;background:#f7f7f7;z-index:11"></div><div class="gesture" style="z-index:12"></div>' : ''}`;
}
// 收藏 a message: WeChat's own dark bar above the input bar, 「✓ 已收藏 … 添加标签 >」 (filehelper-fav-toast.png, both phones,
// loop 23): #4c4c4c, 16 from the sides, 48 tall, radius 10, bottom edge 16 above the input bar. On iOS the very first 收藏
// shows the 「如何查看收藏」 alert instead (fav-first-alert.png). `favToast: true` or `{text, action}`.
function favToast(ft, t, dev) {
  const A = t.platform === 'android', o = ft === true ? {} : ft;
  const bottom = A ? 88.33 : 106.5;
  return `<div data-sim="fav:tags" style="position:absolute;z-index:24;left:16px;right:16px;bottom:${bottom}px;height:48px;border-radius:10px;background:#4c4c4c;color:#fff">
    <svg width="18.5" height="13" viewBox="0 0 19 13" style="position:absolute;left:${A ? 18.7 : 19.5}px;top:17.5px"><path d="M1 6.6 6.6 12 18 1" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>
    <span style="position:absolute;left:${A ? 49.7 : 49}px;top:0;line-height:48px;font-size:${A ? 17 : 16}px">${esc(o.text || '已收藏')}</span>
    <span style="position:absolute;right:${A ? 18 : 18}px;top:0;line-height:48px;font-size:${A ? 16 : 15}px;color:#a6a6a6;display:flex;align-items:center">${esc(o.action || '添加标签')}<svg width="7.5" height="13" viewBox="0 0 8 13" style="margin-left:7px"><path d="M1 1l5.5 5.5L1 12" fill="none" stroke="#a6a6a6" stroke-width="1.4"/></svg></span></div>`;
}
// A centred alert (iOS 8.0.80 / Android 8.0.79, group-notice-alert.png, loop 19: tapping 群公告 when it is empty and you are not
// the owner — 「只有群主 X 或群管理员才能修改群公告。」 / 「只有群主及管理员可以编辑群公告」, one button). 50% dim; white box
// 320 wide, radius 12; text 17 centred; #e5e5e5 hairline; the button 17 in #576b95 (iOS) / #5b6a92 (Android).
function alertHTML(al, t, dev) {
  const and = t.platform === 'android';
  const lines = String(al.text || '').split('\n');
  const bodyH = al.bodyH ?? (and ? Math.max(87, 32 + lines.length * 23) : 37 + lines.length * 22 + 26); // group-notice-confirm.png: 104
  const boxH = bodyH + (and ? 55.3 : 56), top = al.top ?? (and ? 379 : 366.5) + (and ? 0 : 0);
  const btns = (al.buttons || [{ text: al.button || (and ? '知道了' : '我知道了'), simId: 'alert:ok' }]);
  const bw = 320 / btns.length;
  if (al.title) {
    // titled alert (fav-first-alert.png, iOS 8.0.80, loop 23: the first 收藏 ever → 「如何查看收藏」): bold 17 title, then grey 16
    // text on 24pt lines, a blank line in `text` = a 5pt paragraph gap; buttons as above. Android not seen (drawn the same).
    const paras = String(al.text || '').split('\n\n').map((p) => p.split('\n'));
    const nLines = paras.reduce((n, p) => n + p.length, 0);
    const bH = 69 + nLines * 24 + (paras.length - 1) * 5 + 34, bx = bH + 56, tp = al.top ?? (dev.height - bx) / 2 - 0.5;
    return `<div style="position:absolute;inset:0;z-index:25;background:rgba(0,0,0,.5)"></div><div style="position:absolute;z-index:26;left:${(dev.width - 320) / 2}px;top:${tp}px;width:320px;height:${bx}px;border-radius:12px;background:#fff;overflow:hidden">
    <div style="position:absolute;left:0;right:0;top:${42 - 12}px;line-height:24px;text-align:center;font-size:17px;font-weight:600;color:#191919">${esc(al.title)}</div>
    <div style="position:absolute;left:22px;right:22px;top:${68.5}px;text-align:center;font-size:16px;line-height:24px;color:#737373">${paras.map((p) => p.map(esc).join('<br>')).join('<div style="height:5px"></div>')}</div>
    <div style="position:absolute;left:0;right:0;top:${bH}px;height:.5px;background:#e5e5e5"></div>
    ${btns.map((b, i) => `<div data-sim="${esc(b.simId || `alert:${i}`)}" style="position:absolute;left:${i * bw}px;width:${bw}px;top:${bH + 0.5}px;bottom:0;display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:500;color:${b.color || (and ? '#5b6a92' : '#576b95')}">${esc(b.text)}</div>`).join('')}</div>`;
  }
  return `<div style="position:absolute;inset:0;z-index:25;background:rgba(0,0,0,.5)"></div><div style="position:absolute;z-index:26;left:${(dev.width - 320) / 2}px;top:${top}px;width:320px;height:${boxH}px;border-radius:12px;background:#fff;overflow:hidden">
    <div style="position:absolute;left:24px;right:24px;top:0;height:${bodyH}px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:17px;line-height:${and ? 23 : 22}px;color:#191919;${and ? 'letter-spacing:-0.15px;' : ''}${and ? '' : 'padding-top:1px;'}">${lines.map(esc).join('<br>')}</div>
    <div style="position:absolute;left:0;right:0;top:${bodyH}px;height:.5px;background:#e5e5e5"></div>
    ${btns.slice(1).map((b, i) => `<div style="position:absolute;left:${(i + 1) * bw - 0.33}px;width:.67px;top:${bodyH}px;bottom:0;background:#e5e5e5"></div>`).join('')}${btns.map((b, i) => `<div data-sim="${esc(b.simId || `alert:${i}`)}" style="position:absolute;left:${i * bw}px;width:${bw}px;top:${bodyH + 0.5}px;bottom:0;display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:500;color:${b.color || (and ? '#5b6a92' : '#576b95')}">${esc(b.text)}</div>`).join('')}</div>`;
}
// One-time tip sheet (group-chat-pat-tip.png, Android 8.0.79, 2026-12-02 12:51, right after the first 拍一拍): 60% dim, a white
// sheet from y 595.7 (radius 12) with a 17dp title, a grey 15dp line and a 184×48 #f2f2f2 「我知道了」 button. `{kind: 'tip', title, text}`
function tipSheet(sh, t, dev) {
  const top = sh.top ?? 595.67;
  return `<div style="position:absolute;inset:0;z-index:25;background:rgba(0,0,0,.6)"></div><div style="position:absolute;z-index:26;left:0;right:0;top:${top}px;bottom:0;border-radius:12px 12px 0 0;background:#fff">
    <div style="position:absolute;left:0;right:0;top:${51.8}px;transform:translateY(-50%);text-align:center;font-size:17px;color:#191919">${esc(sh.title || '')}</div>
    <div style="position:absolute;left:0;right:0;top:${80.2}px;transform:translateY(-50%);text-align:center;font-size:14px;letter-spacing:.2px;color:#b2b2b2">${esc(sh.text || '')}</div>
    <div data-sim="${esc(sh.simId || 'sheet:ok')}" style="position:absolute;left:${(dev.width - 184) / 2}px;width:184px;top:${145.67}px;height:48px;border-radius:8px;background:#f2f2f2;display:flex;align-items:center;justify-content:center;font-size:17px;color:#353535">${esc(sh.button || '我知道了')}</div></div>${t.platform === 'android' ? '<div class="gesture" style="z-index:27"></div>' : ''}`;
}
// 公众号 article ··· menu (article-menu.png, iOS 8.0.80 荆楚网 / Android 8.0.79 36氪, 2026-12-02 loop-20 goldens): the capsule-menu sheet
// with the account (logo + name ›, no company line) in a shorter header, and the article's own tiles. iOS: the sheet is one
// translucent grey (#ebeae8) with hairlines under the header and above 取消; Android: a 「转发给」 row of recent chats first.
// Tiles tap as `artmenu:<key>`. Tile rows sit where the mini-program sheet puts them.
const ARTICLE_TILES = {
  ios: [[['转发给朋友', 'share'], ['分享到朋友圈', 'moments-c'], ['收藏', 'fav'], ['搜一搜', 'search'], ['用电脑打开', 'pc'], ['用默认浏览\n器打开', 'browser']],
    [['听全文', 'listen'], ['稍后听', 'later'], ['不喜欢', 'dislike'], ['投诉', 'warn'], ['复制链接', 'link'], ['赞、收藏和最\n近阅读', 'history']]],
  android: [[['转发给朋友', 'share'], ['分享到朋友圈', 'moments-c'], ['收藏', 'fav'], ['搜一搜', 'search'], ['用电脑打开', 'pc'], ['在浏览器中打\n开', 'chrome']],
    [['浮窗', 'dots'], ['听全文', 'listen'], ['保存为图片', 'saveimg'], ['不喜欢', 'dislike'], ['投诉', 'warn'], ['复制链接', 'link']]],
};
function articleMenu(sh, t, k) {
  const A = t.platform === 'android', m = k.menu;
  const acc = sh.account || {};
  const rowsTop = A ? 235 : 92, headH = A ? 58.6 : 52.5;
  const tiles = (sh.tiles || ARTICLE_TILES[A ? 'android' : 'ios']).map((row, r) => row.map(([l, ic], c) => `<div class="smt" data-sim="artmenu:${esc(ic)}" style="left:${m.tileX + c * m.tilePitch}px;top:${rowsTop + r * m.rowPitch}px"><div class="smt-i">${tileIcon(ic, t)}</div><div class="smt-l">${esc(l).replace('\n', '<br>')}</div></div>`).join('')).join('');
  const rec = A ? (sh.recents || [{ name: '文件传输助手', avatar: 'file-helper' }]).slice(0, 4) : [];
  const recents = A ? `<div class="smr-l" style="top:${headH + 15.4}px">转发给</div>${rec.map((x, i) => `<div class="smr" style="top:${102.3}px;left:${m.tileX + i * m.tilePitch}px"><div class="smr-a">${avatarInner(x.avatar, x.name, t)}</div><div class="smr-n am-rn">${esc(x.name)}</div></div>`).join('')}<div class="smr" style="top:102.3px;left:${m.tileX + rec.length * m.tilePitch}px"><div class="smr-a more"><span></span></div></div><div class="smr-d" style="top:210.3px"></div>` : '';
  const chev = `<svg width="8" height="14" viewBox="0 0 8 14" style="margin-left:${A ? 8 : 7}px"><path d="M1.5 1.5 6.5 7l-5 5.5" fill="none" stroke="#1a1a1a" stroke-width="1.5"/></svg>`;
  return `<div class="sh-dim"></div><div class="sh sm am" style="top:${m.top}px">
    <div class="am-h" style="height:${headH}px"><span class="am-ic">${avatarInner(acc.avatar ?? { text: (acc.name || '?').slice(0, 1), color: '#07c160' }, acc.name, t)}</span><span class="am-n" data-sim="artmenu:account">${esc(acc.name || '')}${chev}</span></div>
    ${recents}${tiles}<div class="sm-x" data-sim="${esc(sh.simId || 'sheet:cancel')}">取消</div></div>
  <style>.am{${A ? '' : 'background:#ebeae8'}}
  .am-h{position:relative;${A ? 'background:#fff' : ''};border-bottom:${A ? '.34px solid #dedede' : '.5px solid #d2d0cc'};margin:0 ${A ? 0 : 12}px}
  .am-ic{position:absolute;left:${A ? 12.3 : 4}px;top:${A ? 18.3 : 14}px;width:${A ? 24 : 24}px;height:${A ? 24 : 24}px;border-radius:50%;overflow:hidden}
  .am-n{position:absolute;left:${A ? 37 : 36.5}px;top:${A ? 18.7 : 14.5}px;height:24px;display:flex;align-items:center;font-size:${A ? 17 : 15.5}px;font-weight:${A ? 400 : 600};color:#1a1a1a}
  .am .smr-n{white-space:normal;line-height:14px;margin-left:-4px;margin-right:-4px}
  ${A ? '' : '.am .sm-x{background:#ebeae8;border-top-color:#d2d0cc}'}</style>`;
}
function sheetHTML(sh, t, dev) {
  if (sh.kind === 'at-picker') return atPicker(sh, t, dev);
  if (sh.kind === 'tip') return tipSheet(sh, t, dev);
  const k = t.sheets;
  if (sh.kind === 'follow-reddot') {
    const f = k.follow;
    return `<div class="sh-dim"></div><div class="sh" style="top:${f.top}px">
      <div class="shf-t" style="top:${f.titleTop}px">${esc(sh.title || '公众号消息将用小红点提醒')}</div>
      <div class="shf-s" style="top:${f.subTop}px">${esc(sh.text || '可在对应公众号「设置 > 消息免打扰」中进行调整')}</div>
      <div class="shf-ill" style="top:${f.illTop}px">${followIllustration(sh.appIcon, t)}</div>
      <div class="shf-b" data-sim="${esc(sh.simId || 'sheet:ok')}" style="top:${f.btnTop}px">${esc(sh.button || '我知道了')}</div></div>`;
  }
  if (sh.kind === 'image-actions' && t.platform !== 'android') {
    // iOS long-press on the picture (image-viewer-actions.png, 2026-12-02 12:53; looked at, 取消): 50% dim, a material sheet
    // from y 475 with two rows of white tiles (转发给朋友 AI处理 收藏 搜一搜 用其他应用打开 / 保存图片 编辑 浮窗 定位到聊天位置
    // 此聊天中的图片视频 翻译), the 「识别图中二维码 >」 row when the picture holds a code (`code`), hairline, 取消. Drawn from
    // WeChat's own art (official/ios/iv-sheet-top / -code / -bottom); without a code the sheet starts 70pt lower.
    const top = 475 + (sh.code ? 0 : 70);
    return `<div class="sh-dim" style="background:rgba(0,0,0,.5)"></div><div style="position:absolute;left:0;top:${top}px;z-index:11">${offArt('iv-sheet-top', t) || ''}${sh.code ? `<div data-sim="${esc(sh.code.simId || 'image:code')}">${offArt('iv-sheet-code', t) || ''}</div>` : ''}<div data-sim="sheet:cancel">${offArt('iv-sheet-bottom', t) || ''}</div></div>`;
  }
  if (sh.kind === 'image-actions') {
    // Long-press on a picture in the image viewer (Android 8.0.79, image-qr-longpress-sheet.png). #f7f7f7 sheet from
    // 320.7dp (radius 14) over a 20% dim: 「转发给」 + recent chats (56dp tiles on a 68dp pitch), hairline, two rows of
    // white action tiles (official/android/imgsheet-*), hairline, then the recognised code as a white row
    // (`code: {avatar, name, sub}`) and 取消. Tile labels are 11dp on 14.4dp lines.
    const top = sh.top ?? 320.7, y = (v) => v - top;
    const tile = (k, x, ty, id) => `<div data-sim="${id}" style="position:absolute;left:${x}px;top:${y(ty)}px;width:56px;height:56px;border-radius:12px;background:#fff;overflow:hidden">${offArt('imgsheet-' + k, t) || ''}</div>`;
    const lab = (l, x, ly) => `<div style="position:absolute;left:${x - 6}px;width:68px;top:${y(ly)}px;font-size:11px;line-height:14.4px;color:#6f6f6f;text-align:center;letter-spacing:-0.6px;white-space:nowrap">${esc(l).replace(/\n/g, '<br>')}</div>`;
    const rec = (sh.recents || []).slice(0, 4).map((r, i) => `<div data-sim="${esc(r.simId || `share:${i}`)}" style="position:absolute;left:${12 + 68 * i}px;top:${y(371.7)}px;width:56px;height:56px;border-radius:6px;overflow:hidden">${avatarInner(r.avatar, r.name, t)}</div>${lab(r.name, 12 + 68 * i, 435.3).replace('white-space:nowrap', 'white-space:normal')}`).join('');
    const more = `<div style="position:absolute;left:${12 + 68 * Math.min((sh.recents || []).length, 4)}px;top:${y(371.7)}px;width:56px;height:56px">${offArt('imgsheet-recent-more', t, 56, 56) || '<div style="width:52px;height:52px;margin:2px;border:1px dashed #b2b2b2;border-radius:8px"></div>'}</div>`;
    const R1 = [['send', '发送给朋友'], ['fav', '收藏'], ['search', '搜一搜'], ['more', '更多打开方式']];
    const R2 = [['save', '保存图片'], ['edit', '编辑'], ['locate', '定位到\n聊天位置'], ['media', '此聊天的全部\n图片与视频'], ['translate', '翻译'], ['chats', '查看包含该图\n片的聊天']];
    const rows = R1.map(([k, l], i) => tile(k, 12 + 68 * i, 504.3, 'image:' + k) + lab(l, 12 + 68 * i, 568)).join('')
      + R2.map(([k, l], i) => tile(k, 12 + 68 * i, 600, 'image:' + k) + lab(l, 12 + 68 * i, 664)).join('');
    const c = sh.code;
    const code = c ? `<div data-sim="${esc(c.simId || 'image:code')}" style="position:absolute;left:12px;right:12px;top:${y(724.7)}px;height:56px;border-radius:12px;background:#fff">
      <div style="position:absolute;left:12px;top:12px;width:32px;height:32px;border-radius:50%;overflow:hidden">${avatarInner(c.avatar, c.name, t)}</div>
      <div style="position:absolute;left:52.7px;top:${744.5 - 724.7 - 10}px;height:20px;line-height:20px;font-size:15.5px;color:#191919">${esc(c.name || '')}</div>
      <div style="position:absolute;left:52.7px;top:${761.6 - 724.7 - 8}px;height:16px;line-height:16px;font-size:12.5px;color:#b2b2b2">${esc(c.sub || '公众号二维码')}</div>
      <svg width="7" height="12" viewBox="0 0 7 12" style="position:absolute;left:${364 - 12}px;top:${747 - 724.7}px"><path d="M1 1l5 5-5 5" fill="none" stroke="#b2b2b2" stroke-width="1.3"/></svg></div>` : '';
    return `<div class="sh-dim" style="background:rgba(0,0,0,.2)"></div><div style="position:absolute;left:0;right:0;bottom:0;top:${top}px;background:#f7f7f7;border-radius:14px 14px 0 0;overflow:hidden;z-index:11">
      <div style="position:absolute;left:16px;top:${y(352.7) - 10}px;height:20px;line-height:20px;font-size:13.5px;font-weight:600;color:#191919">${esc(sh.title || '转发给')}</div>
      ${rec}${more}<div style="position:absolute;left:12px;right:0;top:${y(479.7)}px;height:.34px;background:#dedede"></div>
      ${rows}<div style="position:absolute;left:12px;right:0;top:${y(708)}px;height:.34px;background:#dedede"></div>
      ${code}<div style="position:absolute;left:0;right:0;top:${y(796.7)}px;height:.34px;background:#dedede"></div>
      <div data-sim="sheet:cancel" style="position:absolute;left:0;right:0;top:${y(825) - 12}px;height:24px;line-height:24px;text-align:center;font-size:15px;color:#576b95">取消</div></div>${t.platform === 'android' ? '<div class="gesture" style="z-index:12"></div>' : ''}`;
  }
  if (sh.kind === 'location') {
    // 「<who>」申请获取你当前的位置 (Android 8.0.79, service-folder-location-sheet.png: 「公众号和服务号」 asked on opening
    // 「服务号」). No dim; a white sheet from 483.3dp with ×, a pin, title + note, 拒绝 | 允许, 如何管理权限.
    const W = dev.width, top = sh.top ?? 483.3, y = (v) => v - top;
    const pin = '<svg width="30" height="38" viewBox="0 0 30 38" style="display:block"><path d="M15 1.2C7.4 1.2 1.2 7.2 1.2 14.7c0 9.6 11.4 20 13.8 22.1 2.4-2.1 13.8-12.5 13.8-22.1C28.8 7.2 22.6 1.2 15 1.2z" fill="none" stroke="#191919" stroke-width="2.3" stroke-linejoin="round"/><circle cx="15" cy="14.4" r="5" fill="none" stroke="#191919" stroke-width="2.3"/></svg>';
    const x = '<svg width="12.3" height="12.3" viewBox="0 0 12.3 12.3" style="display:block"><path d="M.6.6l11.1 11.1M11.7.6L.6 11.7" stroke="#191919" stroke-width="1.5" stroke-linecap="round"/></svg>';
    const btn = (l, w, bg, fg, id, label) => `<div data-sim="${id}" style="position:absolute;left:${l}px;top:${y(725)}px;width:${w}px;height:48px;border-radius:8px;background:${bg};color:${fg};font-size:17px;font-weight:500;line-height:48px;text-align:center">${esc(label)}</div>`;
    return `<div style="position:absolute;left:0;right:0;bottom:0;top:${top}px;background:#fff;z-index:10">
      <span data-sim="sheet:close" style="position:absolute;left:24px;top:${y(507)}px">${x}</span>
      <span style="position:absolute;left:${W / 2 - 15}px;top:${y(552.3)}px">${pin}</span>
      <div style="position:absolute;left:0;right:0;top:${y(630.7) - 13}px;height:26px;line-height:26px;text-align:center;font-size:18px;font-weight:600;color:#191919;letter-spacing:-0.6px">${esc(`「${sh.who || '公众号和服务号'}」申请获取你当前的位置`)}</div>
      <div style="position:absolute;left:0;right:0;top:${y(660) - 10}px;height:20px;line-height:20px;text-align:center;font-size:14px;color:#191919;letter-spacing:-0.2px">${esc(sh.text || '允许后，可以为你推荐与当前位置相关的文章和视频。')}</div>
      ${btn(W / 2 - 128, 120, '#f2f2f2', '#191919', 'sheet:deny', sh.deny || '拒绝')}${btn(W / 2 + 8, 120, '#58be6a', '#fff', 'sheet:allow', sh.allow || '允许')}
      <div style="position:absolute;left:0;right:0;top:${y(813) - 9}px;height:18px;line-height:18px;text-align:center;font-size:13px;color:#576b95">如何管理权限</div></div>${t.platform === 'android' ? '<div class="gesture" style="z-index:12"></div>' : ''}`;
  }
  if (sh.kind === 'actions') {
    // Bottom action sheet (service-profile-more-*.png): rows separated by hairlines, a gap,
    // then 取消. Items: [{text, red?, simId}].
    // `rowH` / `gap` / `cancelH` override the platform's metrics for one sheet: a mini program's own action sheets (the
    // chooseAvatar 「用微信头像 / 从相册选择 / 拍照」 sheet, mp-avatar-sheet.png, loop 19) use 54.5pt rows on iOS, 55dp on Android,
    // an 8pt gap and an 89pt (iOS) / 70dp (Android) 取消 block. An item may carry `avatar` (the 20pt picture under 「用微信头像」)
    // and its own `h` (79pt there).
    const a = { ...k.actions, ...(sh.rowH ? { rowH: sh.rowH } : {}), ...(sh.gap != null ? { gap: sh.gap } : {}), ...(sh.cancelH ? { cancelH: sh.cancelH } : {}) };
    const items = sh.items || [];
    // `section`: a block between the rows and 取消 — the picture long-press in WeChat's browser lists the code it found
    // under a grey label (「前往图中包含的公众号」 + avatar + name, 83.5pt; webview-qr-longpress-sheet.png, iOS).
    const sec = sh.section;
    const secH = sec ? 83.5 + a.gap : 0;
    // `title`: a grey question above the rows — 撤回 asks 「撤回该条消息?」 (chat-recall-sheet.png, iOS 8.0.80): 64.5pt, 15pt #737373.
    const titleH = sh.title ? (a.titleH ?? 64.5) : 0;
    const top = a.bottom - items.reduce((n, x) => n + (x.h || a.rowH), 0) - a.gap - a.cancelH - secH - titleH;
    const rowStyle = (x) => (x.h || sh.rowH ? ` style="height:${x.h || a.rowH}px${x.avatar ? ';flex-direction:column;justify-content:flex-start' : ''}"` : '');
    const rows = items.map((x, i) => `<div class="sx-row${x.red ? ' red' : ''}" data-sim="${esc(x.simId || `sheet:item:${i}`)}"${rowStyle(x)}>${x.avatar ? `<span style="margin-top:${t.platform === 'android' ? 17.7 : 21}px;line-height:24px">${esc(x.text)}</span><span style="margin-top:${t.platform === 'android' ? 1.3 : 5}px;width:20px;height:20px;overflow:hidden;flex:none">${avatarInner(x.avatar, x.text, t)}</span>` : esc(x.text)}</div>`).join('');
    const secHTML = sec ? `<div class="sx-gap"></div><div data-sim="${esc(sec.simId || 'sheet:code')}" style="position:relative;height:83.5px;background:#fff"><div style="position:absolute;left:0;right:0;top:${739.25 - 714 - 10}px;height:20px;line-height:20px;text-align:center;font-size:15px;color:#b2b2b2">${esc(sec.label || '前往图中包含的公众号')}</div><div style="position:absolute;left:0;right:0;top:${770 - 714 - 12}px;height:24px;display:flex;align-items:center;justify-content:center;gap:8.5px"><span style="width:24px;height:24px;border-radius:50%;overflow:hidden;flex:none">${avatarInner(sec.avatar, sec.name, t)}</span><span style="font-size:17px;color:#191919">${esc(sec.name || '')}</span></div></div>` : '';
    return `<div class="sh-dim" style="background:rgba(0,0,0,${a.dim})"></div><div class="sx" style="top:${top}px">${sh.title ? `<div class="sx-row sx-t" style="height:${titleH}px;font-size:15px;color:#737373">${esc(sh.title)}</div>` : ''}${rows}${secHTML}<div class="sx-gap"${sh.gap != null ? ` style="height:${a.gap}px"` : ''}></div><div class="sx-row sx-c" data-sim="${esc(sh.simId || 'sheet:cancel')}"${sh.rowH ? ` style="height:${a.rowH}px"` : ''}>${esc(sh.cancel || '取消')}</div></div>${t.platform === 'android' ? '<div class="gesture" style="z-index:12"></div>' : ''}`;
  }
  if (sh.kind === 'phone-auth') return phoneAuthSheet(sh, t, dev);
  if (sh.kind === 'mp-location') return mpPermissionSheet(sh, t, dev);
  if (sh.kind === 'article-menu') return articleMenu(sh, t, k);
  if (sh.kind === 'capsule-menu' && t.platform === 'android') {
    const m = k.menu;
    const tile = (label, ic, disabled, x, y) => `<div class="smt" data-sim="${tileSim(ic)}" style="left:${x}px;top:${y}px"><div class="smt-i">${tileIcon(ic, t)}</div><div class="smt-l${disabled ? ' off' : ''}">${esc(label).replace('\n', '<br>')}</div></div>`;
    const tiles = MENU_TILES_ANDROID.map((row, r) => row.map(([l, ic, off], c) => tile(l, ic, off, m.tileX + c * m.tilePitch, m.rowTop + r * m.rowPitch)).join('')).join('');
    const rec = (sh.recents || [{ name: '文件传输助手', avatar: 'file-helper' }]).slice(0, 4);
    const recents = rec.map((x, i) => `<div class="smr" style="left:${m.tileX + i * m.tilePitch}px"><div class="smr-a">${avatarInner(x.avatar, x.name, t)}</div><div class="smr-n">${esc(x.name)}</div></div>`).join('')
      + `<div class="smr" style="left:${m.tileX + rec.length * m.tilePitch}px"><div class="smr-a more"><span></span></div></div>`;
    return `<div class="sh-dim"></div><div class="sh sm" style="top:${m.top}px">
      <div class="sm-h"><span class="sm-ic">${avatarInner(sh.appIcon ?? { text: (sh.appName || '?').slice(0, 1), color: '#07c160' }, sh.appName, t)}</span>
        <span class="sm-n">${esc(sh.appName || '')}<svg width="8" height="14" viewBox="0 0 8 14" style="margin-left:7px"><path d="M1.5 1.5 6.5 7l-5 5.5" fill="none" stroke="#b2b2b2" stroke-width="1.4"/></svg></span>
        <span class="sm-c">${esc(sh.company || '')}</span></div>
      <div class="sm-g"><div class="smr-l">转发给</div>${recents}<div class="smr-d"></div>${tiles}</div>
      <div class="sm-x" data-sim="${esc(sh.simId || 'sheet:cancel')}">取消</div></div>`;
  }
  if (sh.kind === 'web-menu') {
    // ··· in WeChat's browser (iOS 8.0.80, webview-menu-wecom.png): the capsule-menu sheet without the app header — a grey
    // 「此网页由 <domain> 提供」 line, two tile rows (星标 搜一搜 用其他应用打开 / 浮窗 保存为图片 投诉 刷新 全文翻译 查找页面内容), 取消.
    // The sheet starts 52pt lower than the mini-program one; the tile rows and 取消 keep their pitch, 取消 sits at the same y.
    const m = k.menu, top = m.top + 52, gridTop = 32.5;
    const T = sh.tiles || [[['星标', 'star'], ['搜一搜', 'search'], ['用其他应\n用打开', 'openwith']], [['浮窗', 'float', false, 'NEW'], ['保存为图片', 'saveimg'], ['投诉', 'warn'], ['刷新', 'reload'], ['全文翻译', 'translate'], ['查找页面内容', 'find']]];
    const tiles = T.map((row, r) => row.map(([label, ic, disabled, badge], i) => `<div class="smt" data-sim="web:${ic}" style="left:${m.tileX + i * m.tilePitch}px;top:${gridTop + m.rowTop + r * m.rowPitch}px"><div class="smt-i">${tileIcon(ic, t)}</div>${badge ? `<span class="smt-new">${badge}</span>` : ''}<div class="smt-l${disabled ? ' off' : ''}">${esc(label).replace('\n', '<br>')}</div></div>`).join('')).join('');
    return `<div class="sh-dim"></div><div class="sh sm" style="top:${top}px;background:#eaeaea">
      <div style="position:absolute;left:0;right:0;top:${580 - top - 9}px;height:18px;line-height:18px;text-align:center;font-size:10.3px;color:#6f6f6f">${esc(`此网页由 ${sh.domain || 'mp.weixin.qq.com'} 提供`)}</div>
      ${tiles}<div class="sm-x" data-sim="${esc(sh.simId || 'sheet:cancel')}" style="top:${m.top + m.cancelTop - top}px">取消</div></div>`;
  }
  if (sh.kind === 'capsule-menu') {
    const m = k.menu;
    const tiles = MENU_TILES.map(([label, ic, disabled, badge], i) => {
      const x = m.tileX + (i % 6) * m.tilePitch, y = m.rowTop + Math.floor(i / 6) * m.rowPitch;
      return `<div class="smt" data-sim="${tileSim(ic)}" style="left:${x}px;top:${y}px"><div class="smt-i">${tileIcon(ic, t)}</div>${badge ? `<span class="smt-new">${badge}</span>` : ''}
        <div class="smt-l${disabled ? ' off' : ''}">${esc(label).replace('\n', '<br>')}</div></div>`;
    }).join('');
    return `<div class="sh-dim"></div><div class="sh sm" style="top:${m.top}px">
      <div class="sm-h"><span class="sm-ic">${avatarInner(sh.appIcon ?? { text: (sh.appName || '?').slice(0, 1), color: '#07c160' }, sh.appName, t)}</span>
        <span class="sm-n">${esc(sh.appName || '')}<svg width="8" height="14" viewBox="0 0 8 14" style="margin-left:7px"><path d="M1.5 1.5 6.5 7l-5 5.5" fill="none" stroke="#b2b2b2" stroke-width="1.4"/></svg></span>
        <span class="sm-c">${esc(sh.company || '')}</span></div>
      <div class="sm-g">${tiles}</div>
      <div class="sm-x" data-sim="${esc(sh.simId || 'sheet:cancel')}">取消</div></div>`;
  }
  if (sh.kind === 'subscribe-auth') {
    // wx.requestSubscribeMessage popup (mp-subscribe-auth-popup*.png): 允许 stays grey
    // until at least one switch is on.
    const a = k.auth;
    const items = sh.items || [{ title: '更新提醒', on: false }];
    const anyOn = items.some((x) => x.on);
    const rows = items.map((x, i) => `<div class="sa-row" data-sim="switch:${i}" style="top:${a.rowTop + i * a.rowH}px"><span>${esc(x.title)}</span><span class="sa-sw${x.on ? ' on' : ''}"><span></span></span></div>`).join('');
    const after = a.rowTop + items.length * a.rowH;
    const lift = (items.length - 1) * a.rowH;
    return `<div class="sh-dim"></div><div class="shx" style="top:${-lift}px"><div class="shx-bg sa" style="top:${a.top}px"></div>
      <div class="sa-h"><span class="sa-ic">${avatarInner(sh.appIcon ?? { text: (sh.appName || '?').slice(0, 1), color: '#07c160' }, sh.appName, t)}</span><span class="sa-an">${esc(sh.appName || '')}</span><span class="sa-req">申请</span></div>
      <div class="sa-t">${esc(sh.title || '发送一次以下消息')}</div>
      ${rows}
      <div class="sa-keep" data-sim="sheet:keep" style="top:${after + a.keepGap}px">${sh.keep === false ? '<span class="sa-ck off"></span>' : `<span class="sa-ck">${'<svg width="10" height="8" viewBox="0 0 10 8"><path d="M1 4l2.8 2.8L9 1.2" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'}</span>`}总是保持以上选择</div>
      <div class="sa-b deny" data-sim="sheet:deny" style="top:${after + a.btnGap}px">拒绝</div>
      <div class="sa-b allow${anyOn ? '' : ' off'}" data-sim="sheet:allow" style="top:${after + a.btnGap}px">允许</div></div>`;
  }
  if (sh.kind === 'privacy') {
    const p = k.privacy;
    return `<div class="sh-dim" style="background:rgba(0,0,0,.6)"></div><div class="shx"><div class="shx-bg pv" style="top:${p.top}px"></div>
      <div class="pv-t">${esc(sh.title || '用户隐私保护提示')}</div>
      <div class="pv-b">在你使用 ${esc(sh.appName || '')} 服务之前，请仔细阅读<br><span class="pv-l">《${esc(sh.guide || `${sh.appName || ''}小程序隐私保护指引`)}》</span><br>如你同意该指引，请点击“同意”开始使用本小程序。</div>
      <div class="pv-btn deny" data-sim="sheet:deny">拒绝</div><div class="pv-btn ok" data-sim="sheet:allow">同意</div></div>
      <style>.cap{z-index:12;background:#c0c0bf;border-color:#c0c0bf}</style>`;
  }
  if (sh.kind === 'share-confirm') {
    const c = k.confirm;
    // a 聊天记录 card is short: the sheet starts ~116pt lower and the card sits just above the field (merged-send-confirm.png, both)
    const rec = sh.card?.type === 'record' ? `<style>.sc-h,.sc-to,.sc-card{transform:translateY(116px)}</style>` : '';
    return `<div class="sh-dim light"></div><div class="shx">${rec}<div class="shx-bg sc" style="top:${c.top + (rec ? 116 : 0)}px"></div>
      <div class="sc-h">${t.platform === 'android' ? '发送给：' : '发送给'}</div>
      <div class="sc-to"><span class="sc-av">${avatarInner(sh.toAvatar, sh.to, t)}</span><span class="sc-n">${esc(sh.to || '')}</span><span class="sc-chev">${icon('arrow-outlined', 24, '#b2b2b2')}</span></div>
      <div class="sc-card"${sh.card?.type === 'record' ? ' style="height:auto;width:auto;background:none;overflow:visible"' : ''}>${sh.card ? (sh.card.type === 'record' ? recordMini(sh.card, t) : miniCard(sh.card, t)) : ''}</div>
      <div class="sc-in"><span class="sc-ph">${esc(sh.message || '发消息')}</span><span class="sc-mic">${icon('mike-outlined', 24, '#1a1a1a')}</span></div>
      <span class="sc-emo">${icon('sticker-outlined', 32, '#1a1a1a')}</span>
      <div class="sa-b deny sc-b" data-sim="sheet:cancel" style="top:${c.btnTop}px;color:#1a1a1a;background:#e1e1e1">取消</div>
      <div class="sa-b allow sc-b" data-sim="sheet:send" style="top:${c.btnTop}px">发送</div></div>${t.platform === 'android' ? '<div class="gesture" style="z-index:12"></div>' : ''}`;
  }
  if (sh.kind === 'share-image') {
    const g = k.shareImage;
    const tiles = [['发送给朋友', 'share'], ['分享到朋友圈', 'moments-c'], ['收藏', 'fav'], ['保存图片', 'save'], ['转发为贴图', 'sticker']]
      .map(([l, ic], i) => `<div class="si-t" data-sim="share-image:${i}" style="left:${g.tileX + i * g.pitch}px"><div class="si-i"><span style="display:flex;transform:scale(${SHARE_IMAGE_SCALE[ic] ?? 1})">${offArt(`shareimg-${ic}`, t, (a) => a.w / (SHARE_IMAGE_SCALE[ic] ?? 1), (a) => a.h / (SHARE_IMAGE_SCALE[ic] ?? 1)) || (ic === 'moments-c' ? APERTURE : tileIcon(ic))}</span></div><div class="si-l">${l}</div></div>`).join('');
    return `<div class="si-dim"></div>${sh.image ? `<div class="si-img" style="left:${g.imgX}px;top:${g.imgY}px;width:${g.imgW}px;height:${g.imgH}px">${avatarInner(sh.image, 'poster', t)}</div>` : ''}
      <div class="si-row" style="top:${g.tileTop}px">${tiles}</div>
      <div class="si-x" data-sim="sheet:cancel" style="top:${g.closeTop}px${g.closeX != null ? `;left:${g.closeX}px` : ''}"><svg width="14" height="14" viewBox="0 0 14 14"><path d="M2 2l10 10M12 2 2 12" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg></div>`;
  }
  return '';
}
// The small 聊天记录 card in 「发送给」 after 合并转发 (merged-send-confirm.png, both, 2026-12-02): white, title, grey lines, 「聊天记录」.
function recordMini(m, t) {
  const A = t.platform === 'android';
  return `<div style="width:${A ? 174 : 180}px;box-sizing:border-box;background:#fff;border-radius:2px;padding:${A ? '8px 7px 6px' : '7px 8px 6px'};text-align:left;margin:0 auto">
    <div style="font-size:${A ? 13 : 12.5}px;line-height:${A ? 18 : 17}px;color:#1a1a1a">${esc(m.title || '聊天记录')}</div>
    <div style="font-size:${A ? 10 : 10}px;line-height:${A ? 15 : 14.5}px;color:#9a9a9a;margin-top:2px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden">${(m.lines || []).map(esc).join('<br>')}</div>
    <div style="font-size:9px;line-height:12px;color:#9a9a9a;margin-top:5px">聊天记录</div></div>`;
}
// The compact mini-program card shown inside the send-confirm sheet.
function miniCard(m, t) {
  return `<div class="mcm"><div class="mcm-h"><span class="mcm-ic">${avatarInner(m.appIcon ?? { text: (m.appName || '?').slice(0, 1), color: '#07c160' }, m.appName, t)}</span><span>${esc(m.appName || '')}</span></div>
    <div class="mcm-t">${esc(m.title || '')}</div><div class="mcm-cv"><div class="mcm-sc">${mpCover(m.cover, m.title, t)}</div></div><div class="mcm-f">${mpGlyph('#7f7f7f', 8, t)}<span>小程序</span></div></div>`;
}
function followIllustration(appIcon, t) {
  const sq = (x, fill, dot) => `<rect x="${x}" y="78" width="32" height="32" rx="3" fill="${fill}"/>${dot ? `<circle cx="${x + 30}" cy="80" r="5" fill="#fa5151"/>` : ''}`;
  return `<div style="position:relative;width:198px;height:115px">
    <svg width="198" height="115" viewBox="0 0 198 115" style="position:absolute;left:0;top:0">
      ${sq(4, '#f2f2f2')}${sq(44, '#3eb535')}${sq(84, '#f7f7f7', 1)}${sq(124, '#f7f7f7', 1)}${sq(164, '#f7f7f7', 1)}
      <defs><filter id="shf" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="4" stdDeviation="7" flood-opacity=".13"/></filter></defs>
      <circle cx="53" cy="51" r="51" fill="#fff" filter="url(#shf)"/></svg>
    <div style="position:absolute;left:3px;top:42px;width:46px;height:58px;border-radius:0 0 0 46px;overflow:hidden;background:#f0f1ec"></div>
    <div style="position:absolute;left:12px;top:42px;width:44px;height:44px">${avatarInner(appIcon ?? 'brand-leaf', 'app', t)}</div>
    <span style="position:absolute;left:47px;top:35px;width:20px;height:20px;border-radius:50%;background:#fa5151"></span></div>`;
}
const SHEET_CSS = (t) => {
  const k = t.sheets, f = k.follow, m = k.menu;
  return `
  .sh-dim{position:absolute;inset:0;background:rgba(0,0,0,.5);z-index:10}
  .sx{position:absolute;left:0;right:0;bottom:0;z-index:11;background:#fff;border-radius:${k.actions.radius}px ${k.actions.radius}px 0 0;overflow:hidden}
  .sx-row{position:relative;height:${k.actions.rowH}px;display:flex;align-items:center;justify-content:center;font-size:${k.actions.size}px;color:#191919}
  .sx-row+.sx-row::before{content:"";position:absolute;left:0;right:0;top:0;height:1px;transform:scaleY(.67);transform-origin:top;background:#e5e5e5}
  .sx-row.red{color:${k.actions.red}}
  .sx-gap{height:${k.actions.gap}px;background:${k.actions.gapBg}${t.platform === 'android' ? ';border-top:.67px solid #e5e5e5' : ''}}
  .sx-gap+.sx-row::before{display:none}
  .sh{position:absolute;left:0;right:0;bottom:0;z-index:11;background:#fff;border-radius:${k.radius}px ${k.radius}px 0 0}
  .shf-t,.shf-s{position:absolute;left:0;right:0;text-align:center}
  .shf-t{font-size:${f.titleSize}px;line-height:24px;font-weight:600;color:#1a1a1a;letter-spacing:-0.3px}
  .shf-s{font-size:${f.subSize}px;line-height:22px;color:#737373;letter-spacing:-0.2px}
  .shf-ill{position:absolute;left:${f.illLeft}px}
  .shf-b{position:absolute;left:${f.btnLeft}px;width:${f.btnW}px;height:${f.btnH}px;border-radius:8px;background:#f2f2f2;color:${t.color.green};font-size:16.5px;font-weight:500;display:flex;align-items:center;justify-content:center}
  .sm{background:#f7f7f7;overflow:hidden}
  .sm-h{position:relative;height:${m.headH}px;background:#fff}
  .sm-ic{position:absolute;left:${m.iconLeft ?? 16}px;top:${m.iconTop}px;width:28px;height:28px;border-radius:50%;overflow:hidden}
  .sm-n{position:absolute;left:${m.nameLeft ?? 52}px;top:${m.nameTop}px;display:flex;align-items:center;font-size:${m.nameSize ?? 15}px;font-weight:${m.nameWeight ?? 400};line-height:20px;color:#1a1a1a;letter-spacing:-0.2px}
  .sm-c{position:absolute;left:${m.nameLeft ?? 52}px;top:${m.companyTop}px;font-size:${m.companySize ?? 11.5}px;line-height:15px;color:#b2b2b2}
  .sm-g{position:relative;height:${m.gridH}px}
  .smt{position:absolute;width:56px}
  .smt-i{width:56px;height:56px;border-radius:12px;background:#fff;display:flex;align-items:center;justify-content:center}
  .smt-new{position:absolute;left:32px;top:-7px;height:13.5px;padding:0 3px;border-radius:7px;background:#fa5151;color:#fff;font-size:11px;line-height:13.5px;font-weight:600}
  .smt-l{margin:${m.labelGap}px -8px 0;text-align:center;font-size:${m.labelSize ?? 10}px;line-height:${m.labelLine ?? 12}px;color:#6f6f6f}
  .smr-l{position:absolute;left:${m.recentsLabelX ?? m.tileX}px;top:${m.recentsLabelTop ?? 0}px;font-size:${m.recentsLabelSize ?? 14}px;line-height:20px;color:#1a1a1a}
  .smr{position:absolute;top:${m.recentsTileTop ?? 0}px;width:56px}
  .smr-a{width:56px;height:56px;border-radius:6px;overflow:hidden}
  .smr-a.more{box-sizing:border-box;border:1.3px dashed #b8b8b8;display:flex;align-items:center;justify-content:center}
  .smr-a.more span{width:16px;height:1.3px;background:#b8b8b8}
  .smr-n{margin:${m.recentsNameGap ?? 8}px -10px 0;text-align:center;font-size:${m.labelSize ?? 10}px;line-height:${m.labelLine ?? 12}px;color:#6f6f6f;white-space:nowrap}
  .smr-d{position:absolute;left:${m.tileX}px;right:0;top:${m.recentsDivider ?? 0}px;height:.5px;background:#dedede}
  .smt-l.off{color:#b3b3b3}
  .sm-x{position:absolute;left:0;right:0;top:${m.cancelTop}px;bottom:0;border-top:.5px solid #dedede;text-align:center;padding-top:${m.cancelPad}px;font-size:15px;line-height:20px;color:#576b95}
  .sh-dim.light{background:rgba(0,0,0,.45)}
    .shx{position:absolute;left:0;right:0;top:0;bottom:0;z-index:11}
  .shx-bg{position:absolute;left:0;right:0;bottom:-400px;background:#fff}
  .sa{border-radius:${k.auth.radius}px ${k.auth.radius}px 0 0}
  .sa-h{position:absolute;left:${k.auth.x ?? 20}px;top:${k.auth.headTop}px;height:18px;display:flex;align-items:center;gap:6px;font-size:${k.auth.headSize ?? 15}px;font-weight:${k.auth.headWeight ?? 400};color:#1a1a1a;letter-spacing:-0.2px}
  .sa-ic{flex:none;width:${k.auth.icon}px;height:${k.auth.icon}px;border-radius:50%;overflow:hidden;margin:0 ${k.auth.iconMR ?? 3}px 0 ${k.auth.iconML ?? 0}px}
  .sa-an{letter-spacing:${k.auth.nameTracking ?? -0.2}px}
  .sa-req{margin-left:${k.auth.reqML ?? -1}px}
  .sa-t{position:absolute;left:${k.auth.x ?? 20}px;top:${k.auth.titleTop}px;font-size:${k.auth.titleSize ?? 17}px;line-height:20px;font-weight:500;color:#1a1a1a;letter-spacing:-0.3px}
  .sa-row{position:absolute;left:${k.auth.x ?? 20}px;right:${k.auth.x ?? 20}px;height:${k.auth.rowH}px;border-top:.5px solid #e5e5e5;border-bottom:.5px solid #e5e5e5;display:flex;align-items:center;justify-content:space-between;font-size:17px;color:#1a1a1a;letter-spacing:-0.3px}
  .sa-row+.sa-row{border-top:0}
  .sa-sw{position:relative;width:${k.auth.swW}px;height:${k.auth.swH}px;border-radius:${k.auth.swH / 2}px;background:#e9e9ea}
  .sa-sw>span{position:absolute;left:2px;top:2px;width:${k.auth.swH - 4}px;height:${k.auth.swH - 4}px;border-radius:50%;background:#fff;box-shadow:0 2px 4px rgba(0,0,0,.15)}
  .sa-sw.on{background:${t.color.green}}.sa-sw.on>span{left:auto;right:2px}
  .sa-keep{position:absolute;left:${k.auth.x ?? 20}px;height:17px;display:flex;align-items:center;gap:6px;font-size:${k.auth.keepSize ?? 14}px;color:#7f7f7f}
  .sa-ck{width:${k.auth.ck ?? 16}px;height:${k.auth.ck ?? 16}px;border-radius:50%;background:${t.color.green};display:flex;align-items:center;justify-content:center}
  .sa-ck.off{background:#fff;border:1px solid #c7c7c7;box-sizing:border-box}
  .sa-b{position:absolute;width:${k.auth.btnW ?? 120}px;height:48px;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:${k.auth.btnWeight ?? 500};letter-spacing:-0.3px}
  .sa-b.deny{left:${k.auth.denyX ?? 79}px;background:#f2f2f2;color:${k.auth.denyColor ?? t.color.green}}
  .sa-b.allow{left:${k.auth.allowX ?? 215}px;background:${k.auth.green ?? t.color.green};color:#fff}
  .sa-b.allow.off{background:#f2f2f2;color:#c4c4c4}
  .pv{border-radius:${k.privacy.radius}px ${k.privacy.radius}px 0 0}
  .pv-t{position:absolute;left:${k.privacy.x ?? 24}px;top:${k.privacy.titleTop}px;font-size:17px;line-height:24px;font-weight:500;color:#1a1a1a;letter-spacing:-0.3px}
  .pv-b{position:absolute;left:${k.privacy.x ?? 24}px;right:${k.privacy.x ?? 24}px;top:${k.privacy.bodyTop}px;font-size:14px;line-height:20px;color:#7f7f7f;letter-spacing:-0.2px}
  .pv-l{color:#576b95}
  .pv-btn{position:absolute;top:${k.privacy.btnTop}px;width:${k.privacy.btnW ?? 135}px;height:48px;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:500}
  .pv-btn.deny{left:${k.privacy.denyX ?? 63.5}px;background:${k.privacy.denyBg ?? '#f2f2f2'};color:#1a1a1a}
  .pv-btn.ok{left:${k.privacy.okX ?? 215.5}px;background:${k.privacy.green ?? t.color.green};color:#fff}
  .sc{background:#ededed;border-radius:${k.confirm.radius}px ${k.confirm.radius}px 0 0}
  .sc-h{position:absolute;left:24px;top:${k.confirm.headTop}px;font-size:15px;line-height:20px;font-weight:600;color:#1a1a1a}
  .sc-to{position:absolute;left:24px;right:24px;top:${k.confirm.toTop}px;height:48px;display:flex;align-items:center}
  .sc-av{width:48px;height:48px;border-radius:4px;overflow:hidden}
  .sc-n{margin-left:12px;font-size:17px;color:#1a1a1a;letter-spacing:-0.3px}
  .sc-chev{margin-left:auto;margin-right:${t.platform === 'android' ? 11 : 10}px;display:flex}
  .sc-card{position:absolute;left:${k.confirm.cardX}px;top:${k.confirm.cardTop}px;width:180px;height:206px;background:#fff;border-radius:3px;overflow:hidden}
  .mcm{padding:7px 6px 0}
  .mcm-h{display:flex;align-items:center;gap:3px;height:12px;font-size:8px;color:#7f7f7f}
  .mcm-ic{width:11px;height:11px;border-radius:50%;overflow:hidden}
  .mcm-t{margin-top:4px;font-size:11px;line-height:16px;color:#1a1a1a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .mcm-cv{width:168px;height:137px;margin-top:3px;overflow:hidden}
  .mcm-sc{width:246px;height:196.8px;transform:scale(${168 / 246});transform-origin:0 0}
  .mcm-sc>img,.mcm-sc>div,.mcm-sc>svg{width:100%!important;height:100%!important}
  .mcm-sc .mpc-page{position:relative;background:#18201b;color:#e8ebe8;overflow:hidden}
  .mcm-sc .mpc-pg-glow{position:absolute;left:-60px;top:-75px;width:125px;height:125px;border-radius:50%;background:rgba(255,255,255,.05)}
  .mcm-sc .mpc-pg-tag{position:absolute;left:20.5px;top:19.5px;height:15px;line-height:13px;padding:0 6px;border:1px solid rgba(232,235,232,.6);border-radius:8px;font-size:9px}
  .mcm-sc .mpc-pg-t{position:absolute;left:21px;right:40px;top:47px;font-size:15px;line-height:28px;font-weight:600}
  .mcm-sc .mpc-pg-f{position:absolute;left:21px;bottom:19px;display:flex;align-items:center;gap:5px;font-size:7.5px;color:rgba(232,235,232,.55)}
  .mcm-sc .mpc-pg-dot{width:12px;height:12px;border-radius:50%;background:rgba(232,235,232,.25)}
  .mcm-f{height:22px;display:flex;align-items:center;gap:2px;font-size:7.5px;color:#7f7f7f}
  .sc-in{position:absolute;left:24px;top:${k.confirm.inTop}px;width:322px;height:44px;border-radius:8px;background:#fff;display:flex;align-items:center;padding-left:12px}
  .sc-ph{font-size:17px;color:#b2b2b2}
  .sc-mic{position:absolute;right:${t.platform === 'android' ? 6.7 : 10}px;top:10px;display:flex}
  .sc-emo{position:absolute;left:358px;top:${k.confirm.inTop + 6}px;display:flex}
  ${t.platform === 'android' ? `
  .sc-h{top:${k.confirm.headTop}px}
  .sc-to{height:40px}.sc-av{width:40px;height:40px}.sc-n{margin-left:17px;font-size:16.5px}
  .sc-card{width:174.6px;height:208.3px}
  .sc-in{width:312px;height:43.7px}
  .sc-emo{left:343px}
  .sa-b.sc-b{width:119.7px}.sa-b.deny.sc-b{left:72.3px;background:#e1e1e1}.sa-b.allow.sc-b{left:208.3px;background:#58be6a}` : ''}
  .si-dim{position:absolute;inset:0;background:rgba(0,0,0,.8);z-index:10}
  .si-img{position:absolute;z-index:11;overflow:hidden}
  .si-row{position:absolute;left:0;right:0;z-index:11;height:80px}
  .si-t{position:absolute;width:56px}
  .si-i{width:56px;height:56px;border-radius:12px;background:#2c2c2c;display:flex;align-items:center;justify-content:center}
  .si-l{margin:8px -14px 0;text-align:center;font-size:10px;line-height:15px;color:#d6d6d6}
  .si-x{position:absolute;z-index:11;left:191px;width:32px;height:32px;border-radius:50%;background:#4d4d4d;display:flex;align-items:center;justify-content:center}
  `;
};

// ---------- 「服务通知」 (mini-program / WeCom / subscription notices) ----------
// Measured on Android 8.0.79 (service-notifications.png); iOS reuses it uncalibrated.
function serviceNotifications(scene, t, dev) {
  if (t.platform !== 'android') return serviceNotificationsIOS(scene, t, dev);
  const n = t.notifCard;
  const items = (scene.items || [])
    .map((it) => {
      if (it.type === 'time') return `<div class="sn-time">${esc(it.text)}</div>`;
      // a free-form kf message in the 「通知」 list: one line, logo + 「<account>: <preview>」 + 查看 (Android 8.0.79, rule kfNoticeLines)
      if (it.type === 'line') return `<div class="sn-ban sn-line"${sim(it)}><span class="sn-bi">${avatarInner(it.avatar ?? 'auto:brand', it.text, t)}</span><span class="sn-bt">${esc(it.text || '')}</span><span class="sn-ba">${esc(it.action || '查看')}</span></div>`;
      const rows = (it.rows || []).map(([k, v]) => `<div class="sn-row"><span class="sn-k">${esc(k)}</span><span class="sn-v">${esc(v)}</span></div>`).join('');
      const acts = (it.actions || ['查看详情']).map((a, i) => `<div class="sn-act"${i === 0 && it.simId ? sim(it) : ''}><span>${esc(a)}</span>${icon('arrow-outlined', n.chevSize ?? 18, n.chevron)}</div>`).join('');
      return `<div class="sn-card${it.divider ? ' sa' : ''}"><div class="sn-app${it.divider ? ' div' : ''}"><span class="sn-ic">${avatarInner(it.appIcon ?? 'auto:brand', it.appName, t)}</span><span class="sn-an">${esc(it.appName || '')}</span><span class="sn-more">${icon('more-outlined', 20, n.more)}</span></div>
        <div class="sn-title">${esc(it.title || '')}${it.bell ? `<span class="sn-bell">${icon('bellring-on-outlined', 20, n.more)}</span>` : ''}</div><div class="sn-rows">${rows}</div>${acts}</div>`;
    })
    .join('');
  return `${innerNav({ title: scene.title || '服务通知', backBadge: scene.backBadge, right: scene.right || ['search', 'menu'], bg: t.color.bg, divider: true, sb: scene.statusBar, slots: { menu: (scene.right || [])[0] === 'menu' ? 48 : 40 }, padR: (scene.right || [])[0] === 'menu' ? undefined : t.notifCard.navRightPad - 3.5 }, t, dev)}
    <div class="sn" style="top:${dev.statusBar + t.nav.height}px">${scene.banner ? `<div class="sn-ban"${sim(scene.banner)}><span class="sn-bi">${avatarInner(scene.banner.avatar ?? 'auto:brand', scene.banner.text, t)}</span><span class="sn-bt">${esc(scene.banner.text || '')}</span><span class="sn-ba">${esc(scene.banner.action || '查看')}</span></div>` : ''}${scene.scrollY ? `<div style="transform:translateY(${-scene.scrollY}px)">${items}</div>` : items}</div>${t.platform === 'android' ? '<div class="gesture"></div>' : ''}`;
}
SCREEN_CSS['service-notifications'] = (t, dev) => {
  const n = t.notifCard;
  return `
  body{background:${t.color.bg}}
  .nav.inner{justify-content:center}
  .nav.inner.div{border-bottom:.5px solid #e5e5e5}
  .back{position:absolute;left:16px;top:0;height:100%;display:flex;align-items:center}
  .nav-right2{position:absolute;right:0;top:0;height:100%;display:flex;align-items:center;padding-right:${n.navRightPad}px}
  .ni{display:flex;justify-content:center}
  .sn{position:absolute;left:0;right:0;bottom:0;overflow:hidden}
  .sn-time{height:${n.timeBlock}px;line-height:${n.timeBlock + 2 * n.timeShift}px;text-align:center;font-size:${n.timeSize}px;color:${n.timeColor}}
  .sn-card{margin:0 ${n.x}px ${n.gap}px;background:#fff;border-radius:${n.radius}px;overflow:hidden}
  .sn-app{position:relative;height:${n.appH}px;display:flex;align-items:center;padding:0 ${n.padX}px ${2 * n.appShift}px ${n.iconX}px}
  .sn-ic{flex:none;width:${n.icon}px;height:${n.icon}px;border-radius:50%;overflow:hidden;margin-right:${n.iconGap}px}
  .sn-an{flex:1;font-size:${n.appSize}px;color:${t.color.text}}
  .sn-more{position:absolute;right:${n.moreRight}px;top:50%;transform:translateY(-50%)}
  .sn-title{padding:${n.titleTop}px ${n.padX}px 0 ${n.textX}px;font-size:${n.titleSize}px;line-height:${n.titleLine}px;color:#000;position:relative}
  .sn-bell{position:absolute;right:${n.moreRight + 2}px;bottom:2px;display:flex}
  .sn-app.div{border-bottom:.5px solid #e5e5e5}
  .sn-card.sa{margin-bottom:${n.gap - 7.5}px}
  .sn-card.sa .sn-act{height:45px}
  .sn-act>svg{margin-right:${n.chevRight - (n.actInsetR ?? 0)}px}
  .sn-card.sa .sn-title{padding-top:15.7px}
  .sn-card.sa .sn-app{height:${n.appH - 2.4}px;padding-left:16px}
  .sn-card.sa .sn-app.div{border-bottom-width:.34px}
  .sn-card.sa .sn-ic{width:24px;height:24px;margin-right:8px}
  .sn-card.sa .sn-k{width:86.6px}
  .sn-card.sa .sn-bell{right:${n.moreRight - 0.4}px;bottom:3px}
  .sn-card.sa .sn-bell>svg{width:18px;height:18px}
  .sn-card.sa .sn-rows{padding-top:${n.rowsTop + 2}px;padding-bottom:${n.rowsBottom - 1}px}
  .sn-card.sa .sn-act>svg{margin-right:${n.chevRight - (n.actInsetR ?? 0) - 0.2}px;color:${n.saChevron || n.chevron}!important}
  .sn-ban{position:relative;margin:12px ${n.x}px 8px;height:56px;background:#fff;border-radius:${n.radius}px;display:flex;align-items:center;padding:0 17px 0 16px}
  .sn-bi{flex:none;width:32px;height:32px;border-radius:50%;overflow:hidden;margin-right:8.7px}
  .sn-bt{flex:1;font-size:16px;color:${t.color.text}}
  .sn-line{margin:0 ${n.x}px 8px}.sn-time+.sn-line{margin-top:-1.2px}
  .sn-line .sn-bt{min-width:0;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-right:4px}.sn-line .sn-ba{font-size:15px}.sn-line{padding-right:15.6px}.sn-line .sn-bi{margin-right:8px}
  .sn-ba{flex:none;font-size:16px;color:#576b95}
  .sn-rows{padding:${n.rowsTop}px ${n.padX}px ${n.rowsBottom}px ${n.textX}px}
  .sn-row{display:flex;height:${n.rowH}px;align-items:center;font-size:${n.rowSize}px}
  .sn-k{flex:none;width:${n.valueX - n.textX}px;color:${n.label}}
  .sn-v{flex:1;min-width:0;color:#1a1a1a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .sn-act{position:relative;margin:0 ${n.actInsetR ?? 0}px 0 ${n.textX}px;height:${n.actH}px;border-top:.5px solid #e5e5e5;display:flex;align-items:center;justify-content:space-between;font-size:${n.actSize}px;color:#000}
  `;
};


// iOS 8.0.80 「服务号通知」 / 「服务通知」 list (service-notifications-list.png): a card per
// notice with the account header, a divider, title + bell, label/value rows, 查看详情.
function serviceNotificationsIOS(scene, t, dev) {
  const n = t.notifCardIOS;
  const items = (scene.items || [])
    .map((it) => {
      if (it.type === 'time') return `<div class="sni-time">${esc(it.text)}</div>`;
      // kf rows (rule kfNoticeLines; iOS service-notices-after-push-unpinned-ios.png): white 56pt row, 24pt logo, 15pt text, blue 查看
      if (it.type === 'line') return `<div class="sni-line"${sim(it)}><span class="sni-ic">${avatarInner(it.avatar ?? 'auto:brand', it.text, t)}</span><span class="sni-lt">${esc(it.text || '')}</span><span class="sni-la">${esc(it.action || '查看')}</span></div>`;
      const rows = (it.rows || []).map(([k, v]) => `<div class="sni-row"><span class="sni-k">${esc(k)}</span><span class="sni-v">${esc(v)}</span></div>`).join('');
      const acts = (it.actions || ['查看详情']).map((a, i) => `<div class="sni-act"${i === 0 && it.simId ? sim(it) : ''}><span>${esc(a)}</span><span class="sni-chev">${icon('arrow-outlined', 24, n.chevron)}</span></div>`).join('');
      return `<div class="sni-card"><div class="sni-app"${it.appSimId ? sim({ simId: it.appSimId }) : ''}><span class="sni-ic">${avatarInner(it.appIcon ?? 'auto:brand', it.appName, t)}</span><span class="sni-an">${esc(it.appName || '')}</span><span class="sni-more">${icon('more-outlined', 24, n.more)}</span></div>
        <div class="sni-title"><span>${esc(it.title || '')}</span>${it.bell === false ? '' : `<span class="sni-bell">${icon('bellring-on-outlined', 18, n.more)}</span>`}</div><div class="sni-rows">${rows}</div>${acts}</div>`;
    })
    .join('');
  return `${innerNav({ title: scene.title || '服务号通知', right: scene.right || ['menu', 'gear'], bg: t.color.bg, sb: scene.statusBar, slots: { menu: 32 } }, t, dev)}
    <div class="sni" style="top:${dev.statusBar + t.nav.height}px">${items}</div>`;
}
SCREEN_CSS['service-notifications-ios'] = (t) => {
  const n = t.notifCardIOS;
  return `
  .sni{position:absolute;left:0;right:0;bottom:0;overflow:hidden}
  .sni-time{height:${n.timeBlock}px;line-height:${n.timeBlock}px;text-align:center;font-size:${n.timeSize}px;color:${n.timeColor}}
  .sni-card{margin:0 ${n.x}px ${n.gap}px;background:#fff;border-radius:${n.radius}px;overflow:hidden}
  .sni-line{margin:0 ${n.x}px ${n.gap}px;height:56px;background:#fff;border-radius:${n.radius}px;display:flex;align-items:center;padding:0 20.5px 0 ${n.iconX}px}
  .sni-line .sni-ic{margin-right:${n.iconGap + 1}px}
  .sni-lt{flex:1;min-width:0;font-size:15px;color:#1a1a1a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:-0.2px}
  .sni-la{flex:none;margin-left:22px;font-size:14px;color:#576b95}
  .sni-app{position:relative;height:${n.appH}px;display:flex;align-items:center;padding-left:${n.iconX}px;border-bottom:.5px solid #e5e5e5}
  .sni-ic{flex:none;width:${n.icon}px;height:${n.icon}px;border-radius:50%;overflow:hidden;margin-right:${n.iconGap}px}
  .sni-an{font-size:${n.appSize}px;color:${t.color.text};letter-spacing:-0.3px}
  .sni-more{position:absolute;right:${n.moreRight}px;top:50%;transform:translateY(-50%);display:flex}
  .sni-title{position:relative;padding:${n.titleTop}px ${n.textX}px 0;font-size:${n.titleSize}px;line-height:24px;color:${n.titleColor};letter-spacing:-0.3px}
  .sni-bell{position:absolute;right:${n.bellRight}px;top:${n.titleTop + 3}px;display:flex}
  .sni-rows{padding:${n.rowsTop}px ${n.textX}px ${n.rowsBottom}px}
  .sni-row{display:flex;height:${n.rowH}px;align-items:center;font-size:${n.rowSize}px;letter-spacing:-0.3px}
  .sni-k{flex:none;width:${n.valueX}px;color:${n.label}}
  .sni-v{flex:1;min-width:0;color:#000;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .sni-act{position:relative;height:${n.actH}px;margin:0 ${n.actRight}px 0 ${n.actLeft}px;border-top:.5px solid #e5e5e5;display:flex;align-items:center;justify-content:space-between;font-size:${n.actSize}px;color:#000;letter-spacing:-0.3px}
  .sni-chev{display:flex;margin-right:0}
  `;
};


// ---------- WeChat in-app browser (H5 pages) ----------
// Measured on h5-passcode-gate.png: × close, title (fades out when too long) over
// the domain, ··· menu; the page itself is the plan's own content.
// A chat docked as a half-screen sheet over a webview (iOS 8.0.80, webview-halfscreen-chat.png): from 224pt, radius 12,
// a 64.5pt #ededed header (× · title · a square-with-dot button · 全屏) over a hairline, then the chat itself with its input
// bar; the page behind is dimmed 50%. `halfChat: {title, messages, input, top}` — the chat fields as for screen chat.
function halfChat(hc, t, dev) {
  const top = hc.top ?? 224, head = 64.5;
  const inner = chatPage({ ...hc, statusBar: {}, backBadge: undefined, right: [] }, t, dev);
  const glyph = (k, fb) => offArt(k, t, 24, 24) || fb;
  return `<div style="position:absolute;inset:0;background:rgba(0,0,0,.5);z-index:15"></div><div class="hc" style="position:absolute;left:0;right:0;bottom:0;top:${top}px;border-radius:12px 12px 0 0;overflow:hidden;z-index:16;background:${t.chat.bg}">
    <div style="position:absolute;left:0;right:0;bottom:0;top:${head - dev.statusBar - t.nav.height}px">${inner}</div>
    <div style="position:absolute;left:0;right:0;top:0;height:${head}px;background:${t.chat.bg};border-bottom:.5px solid #e5e5e5;z-index:30">
      <span data-sim="halfchat:close" style="position:absolute;left:16px;top:${256 - 224 - 12}px">${icon('close-outlined', 24, t.color.navText)}</span>
      <div style="position:absolute;left:0;right:0;top:${256 - 224 - 12}px;height:24px;line-height:24px;text-align:center;font-size:17px;font-weight:500;color:${t.color.navText}">${esc(hc.title || '')}</div>
      <span data-sim="halfchat:float" style="position:absolute;left:${346.5 - 12}px;top:${255.5 - 224 - 12}px">${glyph('halfchat-float', '<svg width="24" height="24" viewBox="0 0 24 24"><rect x="3" y="5" width="16" height="16" rx="3" fill="none" stroke="#191919" stroke-width="1.6"/><circle cx="19" cy="5" r="2.6" fill="#191919"/></svg>')}</span>
      <span data-sim="halfchat:full" style="position:absolute;left:${386.5 - 12}px;top:${256.5 - 224 - 12}px">${glyph('halfchat-full', '<svg width="24" height="24" viewBox="0 0 24 24"><path d="M14 3h7v7M10 21H3v-7M21 3l-7 7M3 21l7-7" fill="none" stroke="#191919" stroke-width="1.6"/></svg>')}</span></div></div>`;
}
function webview(scene, t, dev) {
  const w = t.webview;
  let content = '';
  const c = scene.content;
  if (typeof c === 'string' && /^\s*</.test(c)) content = c;
  else if (c) content = `<div class="mp-img">${avatarInner(c, scene.title, t)}</div>`;
  const bar = scene.loading ? `<div class="wv-bar" style="width:${Math.round(Math.min(1, scene.loading) * 100)}%"></div>` : '';
  return `<div class="top" style="background:${w.bg}">${statusBar(scene.statusBar || {}, dev, t)}
    <div class="nav wv-nav"><span class="wv-x" data-sim="web:close">${icon('close-outlined', w.xSize || 24, t.color.navText)}</span>
      <div class="wv-t"><div class="wv-title">${esc(scene.title || '')}</div>${scene.domain ? `<div class="wv-dom">${esc(scene.domain)}</div>` : ''}</div>
      <span class="wv-more" data-sim="web:more">${icon('more-outlined', 24, t.color.navText)}</span></div></div>
    <div class="wv-body" style="top:${dev.statusBar + t.nav.height}px;background:${scene.bodyBg || '#fff'}">${bar}${content}</div>`;
}
SCREEN_CSS.webview = (t) => {
  const w = t.webview;
  return `
  body{background:${w.bg}}
  .wv-nav{position:relative}
  .wv-x{position:absolute;left:${w.xLeft ?? 16}px;top:0;height:100%;display:flex;align-items:center}
  .wv-more{position:absolute;right:16px;top:0;height:100%;display:flex;align-items:center}
  .wv-t{position:absolute;left:${w.titleX}px;right:${w.titleX}px;top:0;height:100%}
  .wv-title{position:absolute;left:0;right:0;top:${w.titleTop}px;height:22px;line-height:22px;font-size:${w.titleSize}px;font-weight:${w.titleWeight};color:${t.color.navText};text-align:center;white-space:nowrap;overflow:hidden;letter-spacing:-0.3px;-webkit-mask-image:linear-gradient(to right,#000 88%,transparent);mask-image:linear-gradient(to right,#000 88%,transparent)}
  .wv-title:only-child{top:${w.titleOnlyTop}px}
  .wv-dom{position:absolute;left:0;right:0;top:${w.domTop}px;height:15px;line-height:15px;font-size:${w.domSize}px;color:${w.domColor};text-align:center}
  .wv-body{position:absolute;left:0;right:0;bottom:0;overflow:hidden}
  .wv-bar{position:absolute;left:0;top:0;height:${w.barH ?? 2}px;background:${w.barColor || t.color.green};z-index:2}
  .mp-img{width:100%;height:100%}
  .mp-img>img{object-position:top}
  `;
};


// ---------- 「选择聊天」 share picker (mp-share-picker.png) ----------
function sharePicker(scene, t, dev) {
  if (t.platform === 'android') return sharePickerAndroid(scene, t, dev);
  const p = t.picker;
  const rows = (scene.chats || []).map((c) => `<div class="sp-row"${sim(c)}><span class="sp-av">${avatarInner(c.avatar, c.name, t)}</span>
      <span class="sp-n">${esc(c.name || '')}</span>${c.count ? `<span class="sp-c">(${esc(c.count)})</span>` : ''}${c.tag === 'wecom' ? `<span class="sp-wc">${wecomMark(t)}</span>` : ''}${c.current ? '<span class="sp-cur">当前聊天</span>' : ''}</div>`).join('');
  return `<div class="top" style="background:${t.color.bg}">${statusBar(scene.statusBar || {}, dev, t)}
    <div class="nav sp-nav"><span class="sp-l" data-sim="picker:close">关闭</span><div class="nav-title">${esc(scene.title || '选择聊天')}</div><span class="sp-r">多选</span></div>
    <div class="sp-s"><div class="search-f">${icon('search-outlined', 22, t.color.placeholder)}<span>搜索</span></div></div></div>
    <div class="sp-list" style="top:${p.listTop}px"><div class="sp-sec"><span>最近聊天</span><span class="sp-links"><span>创建聊天</span><span class="sp-sep"></span><span>转到其他应用</span></span></div>${rows}</div>`;
}
// Android 8.0.79 「选择聊天」 (mp-share-picker.png, Xiaomi): white header with a ⌄ close
// button, a grey 「最近转发」 strip of 56dp tiles, then a rounded list sheet whose
// header links read 创建聊天 | 转到WeCom; rows are 56dp. The search glyph is 16.3dp of ink
// (WeUI search icon at 24dp), centred where the 18dp one was so the label stays put.
function sharePickerAndroid(scene, t, dev) {
  const wc = `<span class="sp-wc">${wecomMark(t)}</span>`;
  const rows = (scene.chats || []).map((c) => `<div class="apk-row${c.pinned ? ' apk-pin' : ''}"${sim(c)}><span class="apk-av">${avatarInner(c.avatar, c.name, t)}</span><span class="apk-n">${esc(c.name || '')}</span>${c.count ? `<span class="apk-c">(${esc(c.count)})</span>` : ''}${c.tag === 'wecom' ? wc : ''}${c.folder ? `<span class="apk-chev">${icon('arrow-outlined', 22, '#b2b2b2')}</span>` : ''}</div>`).join('');
  const recents = (scene.recents || []).map((r, i) => `<div class="apk-t" data-sim="recent:${i}" style="left:${16 + i * 72}px"><span class="apk-ti">${avatarInner(r.avatar, r.name, t)}</span><span class="apk-tn">${esc(r.name || '')}</span></div>`).join('');
  const more = scene.recents ? `<div class="apk-t" style="left:${16 + scene.recents.length * 72}px"><span class="apk-ti apk-more"><span></span></span></div>` : '';
  return `<div class="apk-top">${statusBar(scene.statusBar || {}, dev, t)}
    <div class="nav apk-nav"><span class="apk-x" data-sim="picker:close"><svg width="12" height="8" viewBox="0 0 12 8"><path d="M1 1.5l5 5 5-5" fill="none" stroke="#1a1a1a" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span><div class="nav-title">${esc(scene.title || '选择聊天')}</div><span class="apk-multi">多选</span></div>
    <div class="apk-s"><div class="apk-f"><span style="display:flex;margin:0 -3px">${icon('search-outlined', 24, '#b2b2b2')}</span><span>搜索</span></div></div></div>
    ${scene.recents ? `<div class="apk-rec"><div class="apk-rl">最近转发</div>${recents}${more}</div>` : ''}
    <div class="apk-list" style="top:${scene.recents ? 328.7 : 152}px"><div class="apk-sec"><span>最近聊天</span><span class="apk-links"><span>创建聊天</span><span class="apk-sep"></span><span>转到WeCom</span></span></div>${rows}</div>${'<div class="gesture"></div>'}`;
}
SCREEN_CSS['share-picker-android'] = () => `
  body{background:#ededed}
  .apk-top{position:absolute;left:0;right:0;top:0;height:152px;background:#fff}
  .apk-nav{position:relative;height:48px;display:flex;align-items:center;justify-content:center}
  .apk-nav .nav-title{font-size:17px;font-weight:500;color:#1a1a1a}
  .apk-x{position:absolute;left:8px;top:12px;width:24px;height:24px;border-radius:50%;background:#f8f8f8;display:flex;align-items:center;justify-content:center}
  .apk-multi{position:absolute;right:17px;top:0;height:100%;display:flex;align-items:center;font-size:16.5px;color:#1a1a1a}
  .apk-s{position:absolute;left:16px;right:16px;top:106px;height:36px}
  .apk-f{height:100%;border-radius:6px;background:#f7f7f7;display:flex;align-items:center;gap:8px;padding-left:15px;font-size:16px;color:#b2b2b2}
  .apk-rec{position:absolute;left:0;right:0;top:152px;height:177px;background:#ededed}
  .apk-rl{position:absolute;left:16px;top:16px;font-size:14px;line-height:20px;font-weight:500;color:#181818}
  .apk-t{position:absolute;top:50.7px;width:56px}
  .apk-ti{display:block;width:56px;height:56px;border-radius:6px;overflow:hidden}
  .apk-more{box-sizing:border-box;border:1.2px dashed #b2b2b2;display:flex;align-items:center;justify-content:center}
  .apk-more>span{width:22px;height:1.3px;background:#b2b2b2}
  .apk-tn{display:block;width:64px;margin-left:-4px;margin-top:8px;text-align:center;font-size:12px;line-height:17px;color:#6b6b6b}
  .apk-list{position:absolute;left:0;right:0;bottom:0;background:#fff;border-radius:12px 12px 0 0;overflow:hidden}
  .apk-sec{height:43.6px;background:#f7f7f7;display:flex;align-items:center;justify-content:space-between;padding:0 16px 0 16px;font-size:14px;font-weight:500;color:#181818}
  .apk-links{display:flex;align-items:center;font-weight:400;color:#5b6a92;letter-spacing:-0.43px} /* 创建聊天 from 229.3dp, 转到WeCom 306.3–383dp (mp-share-picker.png) */
  .apk-sep{width:1px;height:14px;background:#d9d9d9;margin:0 10px}
  .apk-row{position:relative;height:56px;display:flex;align-items:center;padding-left:16px}
  .apk-pin{background:#f7f7f7}
  .apk-row::after{content:"";position:absolute;left:73px;right:0;bottom:0;height:1px;transform:scaleY(.34);transform-origin:bottom;background:#e5e5e5}
  .apk-av{flex:none;width:40px;height:40px;border-radius:4px;overflow:hidden;margin-right:17px}
  .apk-n{font-size:16.5px;color:#191919;white-space:nowrap}
  .apk-c{margin-left:4px;font-size:15px;color:#acacac}
  .apk-chev{position:absolute;right:16.5px;display:flex}
  .sp-wc{margin-left:4px;display:flex}
`;
SCREEN_CSS['share-picker'] = (t) => {
  if (t.platform === 'android') return SCREEN_CSS['share-picker-android'](t);
  const p = t.picker;
  return `
  body{background:${t.color.bg}}
  .sp-nav{position:relative}
  .sp-l,.sp-r{position:absolute;top:0;height:100%;display:flex;align-items:center;font-size:17px;color:${t.color.navText}}
  .sp-l{left:16px}.sp-r{right:16px}
  .sp-s{height:${p.searchH}px;padding:${p.searchPad}px 8px 0}
  .sp-list{position:absolute;left:0;right:0;bottom:0;background:#fff;border-radius:${p.radius}px ${p.radius}px 0 0;overflow:hidden}
  .sp-sec{box-sizing:border-box;height:${p.secH}px;display:flex;align-items:center;justify-content:space-between;padding:${p.secPadT ?? 0}px 16px 0;font-size:14px;color:#7f7f7f}
  .sp-sec>span:first-child{color:${p.secColor ?? '#7f7f7f'};font-weight:${p.secWeight ?? 400}}
  .sp-links{display:flex;align-items:center;color:#576b95}
  .sp-sep{width:.5px;height:14px;background:#d9d9d9;margin:0 8px}
  .sp-row{position:relative;height:${p.rowH}px;display:flex;align-items:center;padding-left:16px}
  .sp-row::after{content:"";position:absolute;left:${p.textX}px;right:0;bottom:0;height:.5px;background:#e5e5e5}
  .sp-av{flex:none;width:${p.avatar}px;height:${p.avatar}px;border-radius:4px;overflow:hidden;margin-right:${p.textX - 16 - p.avatar}px}
  .sp-n{font-size:17px;color:${t.color.text};letter-spacing:-0.3px;white-space:nowrap}
  .sp-c{margin-left:4px;font-size:14px;color:#b2b2b2}
  .sp-wc{margin-left:4px;display:flex}
  .sp-cur{position:absolute;right:16px;font-size:14px;color:#b2b2b2}
  `;
};

// Android differences, appended after the iOS rules so iOS output never changes.
function androidCss(t, dev) {
  const c = t.color, r = t.chatRow, tb = t.tabbar;
  return `
  .asb{padding:0 0 0 37px;justify-content:space-between}
  .asb-time{font-size:15px;font-weight:600;letter-spacing:-.2px}
  .asb-right{display:flex;gap:4px;align-items:center;padding-right:38px}
  .asb-batt{display:inline-block;min-width:22px;height:12px;border-radius:3px;font-size:9.5px;font-weight:700;line-height:12px;text-align:center;padding:0 2px}
  .atop{border-bottom:1px solid ${c.headerLine}}
  .anav{height:${t.nav.height - 1}px}
  .anav-right{position:absolute;right:18px;top:0;height:100%;display:flex;align-items:center;gap:18px}
  .anav-ic{display:flex}
  .anav .plus{width:19.7px;height:19.7px;border-width:1.5px}
  .row.pinned .divider{background:${c.pinnedDivider};height:1px;transform:scaleY(.34);transform-origin:bottom}
  .divider{height:1px;transform:scaleY(.34);transform-origin:bottom}
  .muted{margin-left:4px;margin-right:-1px}
  .preview{letter-spacing:${r.previewTracking ?? 0}px}
  .preview:last-child{margin-right:${r.previewRight ?? 19}px} /* a truncated preview may run to about 373dp (服务号 18:10 row, chatlist-filehelper-pinned.png); 「…」 often ends near 365dp because the next character does not fit (chatlist.png) */
  .kf-list .preview{letter-spacing:0} /* the 「客服消息」 list (kf-folder.png) is not condensed like the chat list */
  .tabbar{padding-top:${tb.top}px}
  .tab-l{margin-top:${tb.labelGap ?? 2}px}
  .sf-h{height:50.7px;padding-top:15.5px}
  .sf-card{padding:13.8px 0 10.2px}
  .sf-head{padding:0 12.5px 0 11.7px;margin-bottom:8px}
  .sf-av{width:18px;height:18px;margin-right:11px}
  .sf-time{color:${t.serviceFolder.timeColor}}
  .sf-bell{flex:none;margin-left:14px;display:flex}.sf-bell>svg{width:15.5px;height:15.5px}
  .sf-bell.kf{margin-left:16px;margin-right:2px}.sf-bell.kf>svg{width:11.4px;height:14.4px}
  .sf-card.kf{padding:16.7px 0 16.6px}.sf-card.kf .sf-head{margin-bottom:0}
  .sf-peek{position:relative;margin:0 14px;height:36px;background:#fcfcfc;border-radius:0 0 8px 8px;display:flex;align-items:center;padding:0 0 0 8.3px;font-size:14px;color:#b0b0b0;box-shadow:inset 0 3px 3px -2px rgba(0,0,0,.03)}
  .sf-pt{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:-0.2px}.sf-pc{flex:none;display:flex;margin:0 11px 0 14px}
  .sf-row{padding:0 12px 0 12.7px}
  .sf-k{width:80.3px;color:#7f7f7f}
  .sf-more{height:50px;padding-top:11px}
  .sf-feedh{height:54.6px}
  .sf-tip{position:absolute;right:14px;top:17px;height:39.5px;padding:0 33px 0 12.5px;display:flex;align-items:center;background:#fff;border-radius:8px;font-size:13.7px;color:${t.color.text};box-shadow:0 1px 6px rgba(0,0,0,.06);z-index:2}
  .sf-tip::after{content:"";position:absolute;right:9px;bottom:-6px;border:6px solid transparent;border-bottom:0;border-top-color:#fff}
  .sf-tipx{position:absolute;right:10.5px;top:50%;transform:translateY(-50%);display:flex}
  .tx{letter-spacing:${t.chat.tracking ?? -0.41}px;word-spacing:${t.chat.wordSpacing ?? 0}px} /* MiSans sets CJK about 16.1dp apart at 17sp; its spaces are ~1dp narrower */
  .tx .po,.tx .pc{margin:0} /* Android keeps 「」 full width in bubbles (service-chat-pinned-login-notice.png) */
  .tx .pb{line-height:${(t.chat.plainLine || t.chat.lineHeight) + (t.chat.bookMarkLine ?? 0)}px} /* a line with 《》 sets a little taller: the already-subscribed text (《 and 》 on two lines) is ~1dp taller than 24.5dp lines give; kf-chat.png's one 《…》 line barely grows, so this is a compromise */
  .msg:has(.m-name) .m-av{margin-top:-3px} /* a named sender's avatar sits 3dp above the name line (group-chat-miniprogram-card.png) */
  .mb-mk:not(.mb-chat){margin-left:5.6px} /* mini-program mark ~6dp after the menu title */
  .tc-act{margin:0 16px}.tc-chev{margin-right:-3.4px} /* 查看详情 rule inset 16dp both sides, chevron 15.3dp from the card edge */
  .ph{display:inline;width:auto} /* Android does not hang a paragraph-final 。！？ past the bubble edge (kf-chat.png) */
  .bubble.tx{line-height:${t.chat.plainLine || t.chat.lineHeight}px;padding-top:${(t.chat.plainPadV ?? t.chat.padV) + 0.5}px;padding-bottom:${(t.chat.plainPadV ?? t.chat.padV) - 0.5}px}
  .gesture{position:absolute;left:50%;bottom:7.3px;width:151.6px;height:3.4px;margin-left:-75.8px;border-radius:2px;background:${c.gestureBar}}
  .mm-x{position:absolute;inset:0;z-index:18}
  .mm{position:absolute;z-index:19;background:#4c4c4c;border-radius:4px}
  .mm-i{position:absolute;width:55.9px;height:72px}
  .mm-g{position:absolute;left:50%;top:14.8px;margin-left:-11px;width:22px;height:22px;display:flex;align-items:center;justify-content:center}
  .mm-l{position:absolute;left:-6px;right:-6px;top:39.8px;text-align:center;font-size:13px;line-height:18px;color:#fff;white-space:nowrap}
  .mm-div{position:absolute;left:16px;right:16px;height:1px;transform:scaleY(.34);background:#5e5e5e;transform-origin:top}
  .mm-ar{position:absolute;top:100%;width:0;height:0;border:6px solid transparent;border-top:5px solid #4c4c4c;border-bottom:0}
  .mm-ar.up{top:auto;bottom:100%;border-top:0;border-bottom:5px solid #4c4c4c}
  .tx-hl{background:#89dc75;position:relative}
  .tx-hd{position:absolute;width:16.7px;height:16.7px;background:#57be6a;border-radius:50%}
  .tx-hd.l{left:-16.7px;top:${t.chat.plainLine || 24}px;border-top-right-radius:0}
  .tx-hd.r{right:-16.7px;bottom:-16.7px;border-top-left-radius:0}
  .m-pressed{position:absolute;inset:0;background:rgba(0,0,0,.23);border-radius:inherit}
  .bubble.lc{position:relative}
  .msg.me .bubble.lc::before{border-left-color:#fff} /* a card I sent keeps a white tail */
  /* Android link card (chat-copy-toast.png, my own cards in 文件传输助手): 249dp wide, height follows the text, title wraps to
     two lines, desc three lines at 20.65dp beside a 56.7dp thumb, source row 26dp under the last desc line */
  .lc{width:249px;height:auto;min-height:0;padding:9.3px 9px 8.1px 10.7px}
  .lc-title{padding-top:0;font-size:17px;line-height:24.7px;white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;letter-spacing:-0.7px}
  .lc-mid{margin-top:2.4px;gap:10px;min-height:62px}
  .lc-desc{font-size:14px;line-height:20.65px;max-height:62px;letter-spacing:-0.3px;white-space:pre-line}
  .lc-thumb{width:56.7px;height:56.7px;margin-top:4.4px;margin-right:0}
  .lc-src{position:relative;left:auto;right:auto;bottom:auto;margin-top:4.9px;margin-left:-1px;height:18px;gap:5px;font-size:13px}
  .lc-src svg{width:13.5px;height:13.5px}
  `;
}

// 「客服消息」 folder (kf-folder.png, Android 8.0.79): inner nav with search, then ordinary chat rows
// for each mini-program / WeCom customer-service conversation.
function kfFolder(scene, t, dev) {
  const rows = (scene.chats || []).map((c, i, a) => chatRow(c, t, i === a.length - 1)).join('');
  return `${innerNav({ title: scene.title || '客服消息', right: ['search'], bg: t.color.bg, sb: scene.statusBar }, t, dev)}
    <div class="list kf-list" style="position:absolute;left:0;right:0;top:${dev.statusBar + t.nav.height}px">${rows}</div>${t.platform === 'android' ? '<div class="gesture"></div>' : ''}`;
}
SCREEN_CSS['kf-folder'] = (t) => `
  .back{position:absolute;left:16px;top:0;height:100%;display:flex;align-items:center}
  .nav-right2{position:absolute;right:0;top:0;height:100%;display:flex;align-items:center;padding-right:8px}
  .ni{display:flex;justify-content:center}`;

// 视频号 feed (channels-feed.png, iOS 8.0.80 + Android 8.0.79, loop 24: 发现 › 视频号, look only). A full-screen video (`video`:
// your own image, or black) under a transparent top bar: ‹, the float icon, centred tabs (iOS 关注 / 朋友♡ / 推荐, Android
// 关注 / 朋友♡; the active one white semibold over a 2pt white underline, the rest 70% white), search (iOS) and person icons
// at the right. Over the video's foot: the caption (`caption`, white 15/16px lines), iOS the length + 听 / 弹 marks, Android a
// friend's like row (`friendLike: {thumb, text}`); a thin progress line (`progress` 0–1), then a black bar: the author (44pt
// round avatar, name, iOS gold verified mark, grey `sub` e.g. 「1个朋友关注」) and 赞 / 转发 / 喜欢 / 评论 with counts.
const CHANNELS = {
  ios: { tabY: 70, tabs: ['关注', '朋友', '推荐'], tabX: [142, 207, 271.5], ulY: 83.5, bar: 802, avY: 812, nameY: 827, subY: 849, iconY: 826, countY: 851.5, iconX: [240, 287.5, 336, 384], capY: [761, 785], durY: 727.5, size: 15 },
  android: { tabY: 72, tabs: ['关注', '朋友'], tabX: [163, 227.3], ulY: 88, bar: 789.3, avY: 795.3, nameY: 817.3, subY: null, iconY: 806.6, countY: 833.6, iconX: [226.5, 274.3, 322.2, 370], capY: [], durY: null, size: 16 },
};
function channelsPage(scene, t, dev) {
  const a = t.platform === 'android', K = CHANNELS[a ? 'android' : 'ios'];
  const tabs = scene.tabs || K.tabs, act = scene.active ?? tabs.length - 1;
  const W = (o) => `stroke="#fff" stroke-width="${o || 1.7}" fill="none" stroke-linejoin="round" stroke-linecap="round"`;
  const heart = (w) => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" style="display:inline-block;vertical-align:-2px"><path d="M12 20.5S3 14.8 3 8.9A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 9 1.9c0 5.9-9 11.6-9 11.6z" ${W(w > 20 ? 1.7 : 2)}/></svg>`;
  const icons = [
    `<svg width="28" height="28" viewBox="0 0 28 28"><path d="M3.5 12.5h4.5v12H3.5zM8 12.5l5-8.5c1.8 0 2.8 1.2 2.5 3l-.8 4.5h7.3c1.4 0 2.4 1.3 2.1 2.6l-1.9 8.4c-.3 1.2-1.3 2-2.5 2H8" ${W()}/></svg>`,
    `<svg width="28" height="28" viewBox="0 0 28 28"><path d="M16 4.5 25 13l-9 8.5V17C9.5 17 5.5 19.5 3 24c.5-7.5 5-12.5 13-13z" ${W()}/></svg>`,
    `<svg width="28" height="28" viewBox="0 0 24 24"><path d="M12 20.5S3 14.8 3 8.9A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 9 1.9c0 5.9-9 11.6-9 11.6z" ${W(1.5)}/></svg>`,
    `<svg width="28" height="28" viewBox="0 0 28 28"><path d="M4 5h20v14H11l-5 4v-4H4z" ${W()}/></svg>`];
  const c = scene.counts || {}, counts = [c.like, c.share, c.fav, c.comment];
  const au = scene.author || {};
  const top = `${statusBar({ ...(scene.statusBar || {}), dark: true }, dev, t)}
    <span data-sim="nav:back" style="position:absolute;left:${a ? 15 : 16}px;top:${K.tabY - 12}px">${icon('back-outlined', 24, '#fff')}</span>
    <span style="position:absolute;left:${a ? 50 : 43}px;top:${K.tabY - 11}px"><svg width="22" height="22" viewBox="0 0 22 22"><path d="M8 19H3.5a1 1 0 0 1-1-1V3.5a1 1 0 0 1 1-1H15a1 1 0 0 1 1 1V8" ${W(1.4)}/><rect x="10" y="11" width="9" height="8" rx="1.5" ${W(1.4)}/></svg></span>
    ${tabs.map((x, i) => `<span data-sim="channels:tab:${i}" style="position:absolute;left:${K.tabX[i] - 40}px;width:80px;top:${K.tabY - 12}px;text-align:center;font-size:17px;line-height:24px;${i === act ? 'font-weight:600;color:#fff' : 'color:rgba(255,255,255,.7)'}">${esc(x)}${x === '朋友' ? heart(16) : ''}</span>`).join('')}
    <i style="position:absolute;left:${K.tabX[act] - (tabs[act] === '朋友' ? 34 : 23)}px;width:${tabs[act] === '朋友' ? 68 : 46}px;top:${K.ulY}px;height:2px;border-radius:1px;background:#fff"></i>
    ${a ? '' : `<span style="position:absolute;left:342px;top:${K.tabY - 12}px">${icon('search-outlined', 24, '#fff')}</span>`}
    <span style="position:absolute;left:${a ? 362 : 372}px;top:${K.tabY - 11}px"><svg width="22" height="22" viewBox="0 0 22 22"><circle cx="11" cy="7" r="4.5" ${W(1.4)}/><path d="M2.5 20c.5-4.5 4-7 8.5-7s8 2.5 8.5 7z" ${W(1.4)}/></svg></span>`;
  const cap = (scene.caption || []).map((l, i) => `<div style="position:absolute;left:16.5px;right:16px;top:${(K.capY[i] ?? (K.bar - 60 + i * 24)) - 11}px;font-size:${K.size}px;line-height:22px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(l)}</div>`).join('');
  const dur = !a && scene.duration ? `<span style="position:absolute;left:286px;top:${K.durY - 10}px;font-size:15px;line-height:20px;color:#fff">${esc(scene.duration)}</span><span style="position:absolute;left:340px;top:${K.durY - 12}px;font-size:17px;color:#fff">听</span><span style="position:absolute;left:376px;top:${K.durY - 12}px;font-size:17px;color:#fff">弹</span>` : '';
  const fl = scene.friendLike ? `<span style="position:absolute;left:18px;top:727.3px;width:32px;height:32px;border-radius:3px;overflow:hidden">${avatarInner(scene.friendLike.thumb, scene.friendLike.text, t)}</span><span style="position:absolute;left:66px;top:732px;font-size:16px;line-height:22px;color:#fff">${esc(scene.friendLike.text)} ${heart(17)}</span>` : '';
  const pr = Math.max(0, Math.min(1, scene.progress ?? 0.15));
  const prog = `<i style="position:absolute;left:${a ? 18 : 16}px;right:${a ? 18 : 16}px;top:${K.bar - 2}px;height:${a ? 1.3 : 1.5}px;background:rgba(255,255,255,.22)"></i><i style="position:absolute;left:${a ? 18 : 16}px;width:${(dev.width - (a ? 36 : 32)) * pr}px;top:${K.bar - 2}px;height:${a ? 1.3 : 1.5}px;background:rgba(255,255,255,.6)"></i>`;
  const bar = `<div style="position:absolute;left:0;right:0;top:${K.bar}px;bottom:0;background:#000"></div>
    <span style="position:absolute;left:16px;top:${K.avY}px;width:44px;height:44px;border-radius:50%;overflow:hidden">${avatarInner(au.avatar, au.name, t)}</span>
    <span style="position:absolute;left:${a ? 70 : 68.5}px;top:${K.nameY - 12}px;font-size:${a ? 17 : 16.5}px;line-height:24px;color:#fff;white-space:nowrap">${esc(au.name || '')}${au.verified && !a ? '<svg width="14" height="14" viewBox="0 0 14 14" style="margin-left:5px;vertical-align:-1px"><path d="M7 .5l1.6 1.3 2-.2.6 1.9 1.8 1-.6 1.9.6 1.9-1.8 1-.6 1.9-2-.2L7 13.5l-1.6-1.3-2 .2-.6-1.9-1.8-1 .6-1.9-.6-1.9 1.8-1 .6-1.9 2 .2z" fill="#ffc300"/><path d="M4.4 7.1l1.8 1.7 3.4-3.5" stroke="#fff" stroke-width="1.3" fill="none"/></svg>' : ''}</span>
    ${au.sub && K.subY ? `<span style="position:absolute;left:68.5px;top:${K.subY - 9}px;font-size:13px;line-height:18px;color:#8c8c8c">${esc(au.sub)}</span>` : ''}
    ${icons.map((ic, i) => `<span data-sim="channels:${['like', 'share', 'fav', 'comment'][i]}" style="position:absolute;left:${K.iconX[i] - 14}px;top:${K.iconY - 14}px">${ic}</span>${counts[i] != null ? `<span style="position:absolute;left:${K.iconX[i] - 30}px;width:60px;top:${K.countY - 9}px;text-align:center;font-size:${a ? 14.5 : 13}px;line-height:18px;color:#cfcfcf">${esc(String(counts[i]))}</span>` : ''}`).join('')}`;
  const video = scene.video ? `<div style="position:absolute;left:0;right:0;top:0;bottom:${dev.height - K.bar}px;overflow:hidden">${img(scene.video)}</div>` : '';
  return `<div style="position:absolute;inset:0;background:#000"></div>${video}${scene.text ? `<div style="position:absolute;left:24px;right:24px;top:300px;text-align:center;color:#fff;font-size:20px;line-height:30px;white-space:pre-wrap">${esc(scene.text)}</div>` : ''}${top}${cap}${dur}${fl}${prog}${bar}${a ? '<div class="gesture" style="background:#a6a6a6"></div>' : ''}`;
}
SCREEN_CSS.channels = () => 'body{background:#000}';

// 群公告 editor for the owner (group-notice-edit(-empty).png, group-notice-confirm.png, iOS 8.0.80, loop 24: 聊天信息 › 群公告 ›
// 编辑). #ededed nav: 取消, undo / redo arrows (#181818 when usable, #adadad / #b3b3b3 not), 完成 (346–398 × 54–86; green once
// there is text, #e1e1e1 before). White page, the text at x 25.5 in 17px with a green caret; a formatting bar above the keyboard
// (#ededed 539.5–595 under a #d5d5d5 hairline: numbered list, bullets, divider, ⊕ at x 52 / 155 / 258.5 / 362); the keyboard is
// a plain block (301pt). 完成 asks 「发布该公告会通知全部群成员」 取消 | 发布 (`alert`, `dim`). Android not captured.
function groupNoticeEdit(scene, t, dev) {
  const txt = scene.text || '', on = !!txt, kb = scene.keyboard === false ? 0 : 301;
  const ic = (c) => `<svg width="20" height="20" viewBox="0 0 20 20" style="display:block" fill="none" stroke="#181818" stroke-width="1.4">${c}</svg>`;
  const tools = [ic('<path d="M8 4h10M8 10h10M8 16h10"/><path d="M2.5 3.5h1.5v3M2.5 9.5h2l-2 3h2M2.5 15h2v4h-2" stroke-width="1"/>'), ic('<path d="M8 4h10M8 10h10M8 16h10"/><circle cx="3.5" cy="4" r="1.2" fill="#181818"/><circle cx="3.5" cy="10" r="1.2" fill="#181818"/><circle cx="3.5" cy="16" r="1.2" fill="#181818"/>'),
    ic('<path d="M1 10h3M6 10h3M11 10h3M16 10h3"/><path d="M1 4h18M1 16h18" stroke-width="1"/>'), ic('<circle cx="10" cy="10" r="8.5"/><path d="M10 5.5v9M5.5 10h9"/>')];
  const arrow = (flip, col) => `<svg width="18" height="16" viewBox="0 0 18 16" style="display:block${flip ? ';transform:scaleX(-1)' : ''}"><path d="M5 1.5 1.5 5 5 8.5M1.5 5H11a5.5 5.5 0 0 1 0 11H6" fill="none" stroke="${col}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const kbTop = dev.height - kb;
  return `<div style="position:absolute;inset:0;background:#fff"></div><div style="position:absolute;left:0;right:0;top:0;height:${dev.statusBar + t.nav.height}px;background:${t.color.bg}"></div>${statusBar(scene.statusBar, dev, t)}
    <span data-sim="notice:cancel" style="position:absolute;left:16.5px;top:59.5px;font-size:17px;color:${t.color.text}">取消</span>
    <span data-sim="notice:undo" style="position:absolute;left:245px;top:62px">${arrow(false, on || scene.canUndo ? '#181818' : '#adadad')}</span><span style="position:absolute;left:280px;top:62px">${arrow(true, '#b3b3b3')}</span>
    <div data-sim="notice:done" style="position:absolute;left:346px;top:54px;width:52px;height:32px;border-radius:5px;background:${on ? '#07c160' : '#e1e1e1'};color:${on ? '#fff' : '#b2b2b2'};font-size:16px;font-weight:500;display:flex;align-items:center;justify-content:center">完成</div>
    <div data-sim="notice:text" style="position:absolute;left:25.5px;right:20px;top:110px;font-size:17px;line-height:24px;color:#1a1a1a;white-space:pre-wrap">${esc(txt)}${kb ? '<i style="display:inline-block;width:2px;height:24px;margin-left:1px;vertical-align:top;background:#07c160"></i>' : ''}</div>
    ${kb ? `<div style="position:absolute;left:0;right:0;top:${kbTop - 56}px;height:56px;background:#ededed;box-shadow:0 -.5px 0 #d5d5d5">${tools.map((x, i) => `<span style="position:absolute;left:${[52, 155, 258.5, 362][i] - 10}px;top:18px">${x}</span>`).join('')}</div><div class="kb" style="position:absolute;left:0;right:0;bottom:0;height:${kb}px;background:#d0d3d9"></div>` : ''}`;
}
SCREEN_CSS['group-notice-edit'] = () => '';

// 发起群聊 picker (group-create-picker.png, iOS 8.0.80 + Android 8.0.79, loop 24: chat-list + › 发起群聊). #ededed nav: iOS
// 取消 | 发起群聊 | grey 完成 (346–398 × 54–86, #e1e1e1, disabled until someone is ticked); Android ‹ instead of 取消, 完成 at
// 332–384 × 56–88. A white search field (iOS 8–406 × 96–132, placeholder centred; Android 16–384 × 104–144, left). White rows
// 「选择一个已有的群」, a grey band 「创建新群聊」, then 「面对面建群」, 「选择群聊中的朋友」 (Android also 「选择WeCom联系人」) — iOS
// 63.5pt rows, Android 56dp. Then the contacts by initial (`contacts: [{letter, rows: [{name, avatar, checked}]}]`): 36pt
// letter headers, rows with a 24pt grey ring (green ✓ when `checked`), 40pt avatar at x 56, name at x 109 / 112 (iOS 64pt rows,
// Android 56dp), and the A–Z index on the right (iOS only the initials present, Android ↑ ☆ A–Z #).
const GCREATE = {
  ios: { btn: [346, 54, 52, 32], field: [8, 96, 398, 36], rowsTop: 147, firstH: 63.5, bandH: 33.5, rowH: 63.5, cRowH: 64, nameX: 109, avY: 12, line: 0.5, idxX: 399.5, idxPitch: 15.8 },
  android: { btn: [332, 56, 52, 32], field: [16, 104, 368, 40], rowsTop: 152, firstH: 56, gap: 8, bandH: 31, rowH: 56, cRowH: 56, nameX: 112, avY: 8, line: 0.33, idxX: 387.8, idxPitch: 17.3, idxTop: 236 },
};
function groupCreate(scene, t, dev) {
  const a = t.platform === 'android', K = GCREATE[a ? 'android' : 'ios'];
  const chev = a ? '' : `<span style="position:absolute;right:18px;top:50%;margin-top:-6.5px">${TAB_CHEV}</span>`; // Android: no chevrons (the index runs there)
  const sel = (scene.contacts || []).flatMap((g) => g.rows || []).filter((r) => r.checked).length;
  const [bx, by, bw, bh] = K.btn;
  let y = K.rowsTop, html = '';
  const div = (yy, x = 0) => `<i style="position:absolute;left:${x}px;right:0;top:${yy}px;height:${K.line}px;background:#e5e5e5"></i>`;
  const row = (title, h, sim) => { const r = `<div data-sim="${sim}" style="position:absolute;left:0;right:0;top:${y}px;height:${h}px;background:#fff"><span style="position:absolute;left:16.5px;top:50%;transform:translateY(-50%);font-size:17px;color:${t.color.text}">${esc(title)}</span>${chev}</div>`; y += h; return r; };
  html += row('选择一个已有的群', K.firstH, 'gcreate:existing');
  if (a) y += K.gap;
  html += `${div(y)}<div style="position:absolute;left:16.7px;top:${y + K.bandH / 2 - 9.5}px;font-size:14px;line-height:19px;color:#6b6b6b">创建新群聊</div>`; y += K.bandH + (a ? 0 : 0);
  html += div(y);
  for (const [k, title] of [['f2f', '面对面建群'], ['from-group', '选择群聊中的朋友'], ...(a ? [['wecom', '选择WeCom联系人']] : [])]) { html += row(title, K.rowH, `gcreate:${k}`); html += div(y - K.line / 2); }
  const letters = [];
  for (const g of scene.contacts || []) {
    letters.push(g.letter);
    html += `<div style="position:absolute;left:0;right:0;top:${y}px;height:36px;background:#fff"><span style="position:absolute;left:17px;top:${a ? 22.8 : 22}px;transform:translateY(-50%);font-size:13px;color:#737373">${esc(g.letter)}</span></div>`; y += 36;
    (g.rows || []).forEach((r, i, arr) => {
      const ring = r.checked ? `<svg width="24" height="24" viewBox="0 0 24 24" style="display:block"><circle cx="12" cy="12" r="12" fill="#07c160"/><path d="M6.5 12.5l3.8 3.6 7.2-7.6" fill="none" stroke="#fff" stroke-width="1.8"/></svg>` : '<i style="display:block;width:24px;height:24px;box-sizing:border-box;border-radius:50%;border:1.5px solid #b2b2b2"></i>';
      html += `<div data-sim="gcreate:pick:${esc(r.name)}" style="position:absolute;left:0;right:0;top:${y}px;height:${K.cRowH}px;background:#fff"><span style="position:absolute;left:16px;top:50%;margin-top:-12px">${ring}</span>
        <span style="position:absolute;left:56px;top:${K.avY}px;width:40px;height:40px;border-radius:4px;overflow:hidden">${avatarInner(r.avatar, r.name, t)}</span>
        <span style="position:absolute;left:${K.nameX}px;top:50%;transform:translateY(-50%);font-size:17px;color:${t.color.text};white-space:nowrap">${esc(r.name)}</span></div>`;
      y += K.cRowH; html += div(y - K.line, a || i < arr.length - 1 ? K.nameX - (a ? 0 : 1) : 56);
    });
  }
  if (scene.contacts && scene.contacts.length) html += `<div style="position:absolute;left:0;right:0;top:${y}px;height:1000px;background:#fff"></div>`;
  const idx = a ? ['↑', '☆', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''), '#'] : ['🔍', ...letters];
  const idxTop = a ? K.idxTop : 487 - (idx.length * K.idxPitch) / 2;
  const index = idx.map((l, i) => `<span style="position:absolute;left:${K.idxX - 8}px;width:16px;top:${idxTop + i * K.idxPitch - 6}px;text-align:center;font-size:${a ? 10.5 : 10}px;line-height:12px;color:#4c4c4c;${l === '🔍' ? 'filter:grayscale(1);opacity:.6;font-size:8px' : ''}">${esc(l)}</span>`).join('');
  return `<div style="position:absolute;inset:0;background:${t.color.bg}"></div>${statusBar(scene.statusBar, dev, t)}
    ${a ? `<span data-sim="nav:back" style="position:absolute;left:12px;top:60px">${icon('back-outlined', 24, t.color.navText)}</span>` : `<span data-sim="nav:back" style="position:absolute;left:16.5px;top:59.5px;font-size:17px;color:${t.color.text}">取消</span>`}
    <div style="position:absolute;left:0;right:0;top:${a ? 61 : 59.5}px;text-align:center;font-size:17px;font-weight:500;color:${t.color.text}">发起群聊</div>
    <div data-sim="gcreate:done" style="position:absolute;right:${dev.width - bx - bw}px;top:${by}px;min-width:${bw}px;padding:0 ${sel ? 8 : 0}px;box-sizing:border-box;height:${bh}px;border-radius:${a ? 6 : 5}px;background:${sel ? '#07c160' : '#e1e1e1'};color:${sel ? '#fff' : '#b2b2b2'};font-size:16px;font-weight:500;display:flex;align-items:center;justify-content:center">${sel ? `完成(${sel})` : '完成'}</div>
    <div data-sim="search:open" style="position:absolute;left:${K.field[0]}px;top:${K.field[1]}px;width:${K.field[2]}px;height:${K.field[3]}px;border-radius:${a ? 8 : 6}px;background:#fff;display:flex;align-items:center;${a ? 'padding-left:16px' : 'justify-content:center'};box-sizing:border-box;color:#b2b2b2;font-size:17px;gap:6px">${icon('search-outlined', 20, '#b2b2b2')}<span>搜索</span></div>
    <div style="position:absolute;left:0;right:0;top:0;bottom:0;overflow:hidden">${html}</div>${index}${a ? '<div class="gesture"></div>' : ''}`;
}
SCREEN_CSS['group-create'] = () => '';

// 面对面建群 (f2f-keypad.png / f2f-matched.png, iOS 8.0.80 + Android 8.0.79, loop 24: + › 发起群聊 › 面对面建群, code 8264).
// A dark page (iOS: a soft radial #212629 → #1b1c20 with WeChat's faint radar art, masked; Android flat #191e1f), white-grey
// title 「面对面建群」 (iOS × at the left, Android ‹). `stage: 'keypad'`: the hint 「和身边的朋友输入同样的四个数字，/进入同一个群聊」,
// four dark dots (an entered digit replaces its dot in the green code style — assumed, not captured), and a 3×4 keypad
// (iOS: 54pt rows from y 647 with 1pt #2e2e31 lines; Android: no lines, 58.5dp pitch). `stage: 'matched'`: the code in big green
// digits, 「这些朋友也将进入群聊」, (iOS: a hairline,) the members as tiles with names (iOS 50pt / Android 64dp, Android adds an
// empty slot), and a full-width green 「进入该群」 at the bottom.
const F2F = {
  ios: { bg: 'radial-gradient(ellipse 70% 45% at 50% 52%, #222729 0%, #1e2225 55%, #1b1c20 100%)', title: '#d2d2d3', titleY: 70, hint: '#78797b', hintSize: 14, hintY: [131.75, 148.75], dotY: 207, dotD: 10, dotX: [155, 190, 225, 260], dot: '#16181b',
    padTop: 647, padH: 54, colX: [69, 207, 345], line: '#2e2e31', digit: '#626365', digitSize: 28, del: '#505153',
    code: '#2fe05a', codeSize: 40, codeY: 113, codeSpace: 12, sub: '#626365', subSize: 14.5, subY: 156.25, sep: 175, av: 50, avY: 195.5, avX: 30, avPitch: 74, nameY: 258.5, name: '#787b7d', nameSize: 11, empty: false,
    btn: '#07c160', btnX: 20, btnY: 802.5, btnH: 44.5 },
  android: { bg: '#191e1f', title: '#d1d2d2', titleY: 72, hint: '#757879', hintSize: 16, hintY: [162, 186], dotY: 248, dotD: 11.7, dotX: [132.5, 177.5, 222.5, 267.5], dot: '#0d0f0f',
    padTop: 633, padH: 58.5, colX: [66.7, 200, 333.3], line: null, digit: '#757879', digitSize: 26, del: '#505252',
    code: '#55b936', codeSize: 44, codeY: 152, codeSpace: 14, sub: '#5e6162', subSize: 16.5, subY: 198.3, sep: null, av: 64, avY: 234.3, avX: 30, avPitch: 92, nameY: 309.5, name: '#5e6162', nameSize: 13.5, empty: true,
    btn: '#58be6a', btnX: 16, btnY: 805.3, btnH: 48 },
};
function f2fPage(scene, t, dev) {
  const a = t.platform === 'android', K = F2F[a ? 'android' : 'ios'];
  const close = a ? `<span data-sim="nav:back" style="position:absolute;left:12px;top:${K.titleY - 12}px">${icon('back-outlined', 24, K.title)}</span>`
    : `<span data-sim="nav:back" style="position:absolute;left:20.5px;top:62.5px"><svg width="15" height="15" viewBox="0 0 15 15" style="display:block"><path d="M1 1l13 13M14 1 1 14" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/></svg></span>`;
  const head = `${statusBar({ ...(scene.statusBar || {}), dark: true }, dev, t)}${close}<div style="position:absolute;left:0;right:0;top:${K.titleY - 11}px;text-align:center;font-size:17px;line-height:22px;font-weight:500;color:${K.title}">面对面建群</div>`;
  const ctr = (y, size, color, html, extra = '') => `<div style="position:absolute;left:0;right:0;top:${y - size * 0.68}px;text-align:center;font-size:${size}px;line-height:${size * 1.36}px;color:${color};${extra}">${html}</div>`;
  const codeStyle = `font-weight:300;letter-spacing:${K.codeSpace}px;text-indent:${K.codeSpace}px;text-shadow:0 0 6px ${K.code}88`;
  let body;
  if ((scene.stage || 'keypad') === 'keypad') {
    const dg = String(scene.digits || '');
    const dots = K.dotX.map((x, i) => dg[i] != null
      ? `<span style="position:absolute;left:${x - 15}px;top:${K.dotY - K.codeSize * 0.5}px;width:30px;text-align:center;font-size:${K.codeSize * 0.8}px;line-height:${K.codeSize}px;font-weight:300;color:${K.code};text-shadow:0 0 6px ${K.code}88">${esc(dg[i])}</span>`
      : `<i style="position:absolute;left:${x - K.dotD / 2}px;top:${K.dotY - K.dotD / 2}px;width:${K.dotD}px;height:${K.dotD}px;border-radius:50%;background:${K.dot}"></i>`).join('');
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map((k, i) => {
      if (!k) return '';
      const cx = K.colX[i % 3], cy = K.padTop + K.padH * (Math.floor(i / 3) + 0.5);
      const inner = k === 'del' ? `<svg width="26" height="18" viewBox="0 0 26 18" style="display:block;margin:auto"><path d="M8 1h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H8L1 9z" fill="${K.del}"/><path d="M12.5 5.5l7 7M19.5 5.5l-7 7" stroke="${K.bg.startsWith('#') ? K.bg : '#1e2024'}" stroke-width="1.8" stroke-linecap="round"/></svg>`
        : `<span style="font-size:${K.digitSize}px;line-height:${K.padH}px;font-weight:300;color:${K.digit}">${k}</span>`;
      return `<div data-sim="f2f:${k}" style="position:absolute;left:${cx - 60}px;top:${cy - K.padH / 2}px;width:120px;height:${K.padH}px;display:flex;align-items:center;justify-content:center">${inner}</div>`;
    }).join('');
    const lines = K.line ? [0, 1, 2, 3].map((r) => `<i style="position:absolute;left:0;right:0;top:${K.padTop + r * K.padH}px;height:1px;background:${K.line}"></i>`).join('')
      + [138, 276].map((x) => `<i style="position:absolute;left:${x}px;top:${K.padTop}px;width:1px;height:${K.padH * 4}px;background:${K.line}"></i>`).join('') : '';
    body = `${ctr(K.hintY[0], K.hintSize, K.hint, '和身边的朋友输入同样的四个数字，')}${ctr(K.hintY[1], K.hintSize, K.hint, '进入同一个群聊')}${dots}${lines}${keys}`;
  } else {
    const mem = scene.members || [];
    const tiles = mem.map((m, i) => `<div style="position:absolute;left:${K.avX + i * K.avPitch}px;top:${K.avY}px;width:${K.av}px"><div style="width:${K.av}px;height:${K.av}px;border-radius:${a ? 3 : 4}px;overflow:hidden">${avatarInner(m.avatar, m.name, t)}</div>
      <div style="position:absolute;left:-12px;right:-12px;top:${K.nameY - K.avY - K.nameSize * 0.7}px;text-align:center;font-size:${K.nameSize}px;line-height:${K.nameSize * 1.4}px;color:${K.name};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(m.name)}</div></div>`).join('')
      + (K.empty ? `<i style="position:absolute;left:${K.avX + mem.length * K.avPitch}px;top:${K.avY}px;width:${K.av}px;height:${K.av}px;box-sizing:border-box;border:.7px solid #3a3f40"></i>` : '');
    body = `${ctr(K.codeY, K.codeSize, K.code, esc(scene.code || ''), codeStyle)}${ctr(K.subY, K.subSize, K.sub, '这些朋友也将进入群聊')}${K.sep ? `<i style="position:absolute;left:20px;right:20px;top:${K.sep}px;height:1px;background:#303134"></i>` : ''}${tiles}
      <div data-sim="f2f:enter" style="position:absolute;left:${K.btnX}px;right:${K.btnX}px;top:${K.btnY}px;height:${K.btnH}px;border-radius:8px;background:${K.btn};color:#fff;font-size:17px;font-weight:500;display:flex;align-items:center;justify-content:center">进入该群</div>`;
  }
  return `<div style="position:absolute;inset:0;background:${K.bg}"></div>${head}${body}${a ? '<div class="gesture" style="background:#e5e5e5"></div>' : ''}`;
}
SCREEN_CSS.f2f = () => 'body{background:#1b1c20}';

// 「折叠的聊天」 page (folded-list.png / folded-list-empty.png, iOS 8.0.80, loop 25): the folded chat-list entry opens a plain
// list of the folded chats — #ededed nav titled 「折叠的聊天」 with no right icon and no hairline, white page, ordinary chat rows
// (time, bell). With nothing folded: 「暂无聊天」, #b2b2b2 14px, centred on y 250. Android not seen (drawn the same).
function foldedChats(scene, t, dev) {
  const chats = scene.chats || [];
  const rows = chats.map((c, i, a) => chatRow({ muted: true, ...c }, t, i === a.length - 1)).join('');
  return `${innerNav({ title: scene.title || '折叠的聊天', backBadge: scene.backBadge, right: [], bg: t.color.bg, sb: scene.statusBar }, t, dev)}
    <div class="list" style="position:absolute;left:0;right:0;top:${dev.statusBar + t.nav.height}px">${rows}</div>${chats.length ? '' : '<div style="position:absolute;left:0;right:0;top:240.5px;text-align:center;font-size:14px;line-height:19px;color:#b2b2b2">暂无聊天</div>'}${t.platform === 'android' ? '<div class="gesture"></div>' : ''}`;
}
SCREEN_CSS['folded-chats'] = SCREEN_CSS['kf-folder'];

// Service-account profile page (service-profile-followed.png / -more-*.png, Android 8.0.79):
// avatar, name, company with the verified mark, region, optional rename note, description,
// 已关注服务号 / 私信, tabs, then the 「期待更新」 card and dated posts on a fading grey ground.
function serviceProfile(scene, t, dev) {
  // A subscription account may restyle parts of the page (`profile.sub`, Android: smaller description on tighter lines,
  // a short 「关注」 label on a slightly wider button; oa-sub-profile-*.png, Android 8.0.79).
  const p = scene.accountType === 'subscription' && t.profile.sub ? { ...t.profile, ...t.profile.sub } : t.profile;
  const verified = `<svg width="${p.vSize}" height="${p.vSize}" viewBox="0 0 16 16" style="display:block"><path d="M8 .8l1.7 1.3 2.1-.1.7 2 1.8 1.1-.6 2 .6 2-1.8 1.1-.7 2-2.1-.1L8 15.2l-1.7-1.3-2.1.1-.7-2-1.8-1.1.6-2-.6-2 1.8-1.1.7-2 2.1.1z" fill="${p.vColor}"/><path d="M5 8.2l2 2 4-4.2" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const tabs = (scene.tabs || ['文章', '服务']).map((x, i) => `<span class="pf-tab${i === (scene.tab ?? 0) ? ' on' : ''}">${esc(x)}${x === '服务' ? '<span class="pf-tm">≡</span>' : ''}</span>`).join('');
  const posts = (scene.posts || []).map((x) => `<div class="pf-post"><div class="pf-date">${esc(x.date || '')}</div>${x.image ? `<div class="pf-img">${avatarInner(x.image, x.title, t)}</div>` : ''}<div class="pf-pt">${esc(x.title || '')}</div>${x.meta ? `<div class="pf-pm">${esc(x.meta)}</div>` : ''}</div>`).join('');
  const followed = scene.followed !== false;
  // Description lines: given, or estimated (a CJK glyph is about one font size wide; Latin about half).
  const descW = [...(scene.desc || '')].reduce((n, ch) => n + (/[\u0000-\u00ff]/.test(ch) ? 0.55 : 1), 0) * p.descSize;
  scene = { ...scene, descLines: scene.descLines ?? Math.max(1, Math.ceil(descW / (dev.width - 40))) };
  // iOS adds a grey 「N篇原创内容」 line under the description (service-profile-followed.png, iOS 8.0.80).
  // Lines under the description, in order: 「视频号: …」 (link blue), 「N篇原创内容」, 「共获得 👍… ♡…」 (oa-sub-profile-*.png,
  // service-profile-with-tabs-unfollowed.png). Each sits 21pt below the previous; the button row moves down with them.
  const below = p.descTop + (scene.renamedFrom ? p.renameShift : 0) + scene.descLines * p.descLine + p.statsGap;
  const chanTop = below, statTop = below + (scene.channel ? p.channelLine : 0), likeTop = statTop + (scene.stats ? p.channelLine : 0);
  const shopH = scene.shop ? p.shopBlock : 0;
  const shift = (scene.renamedFrom ? p.renameShift : 0) + (scene.descLines > 1 ? (scene.descLines - 1) * p.descLine : 0) + (scene.stats ? p.statsLine : 0) + (scene.channel ? p.channelLine : 0) + (scene.likes ? p.likesLine : 0);
  // A subscription account offers 私信 before you follow it too (oa-sub-profile-unfollowed.png); a service account does not.
  const chat = followed || (scene.chatUnfollowed ?? scene.accountType === 'subscription');
  const thumb = `<svg width="12" height="12" viewBox="0 0 24 24" style="display:inline-block;vertical-align:-1px"><path d="M7 10v11H3V10h4zm0 0 4.5-8c1.7 0 2.8 1.3 2.4 3L13 9h6.2c1.3 0 2.2 1.2 1.9 2.4l-2 8.2c-.2.8-1 1.4-1.9 1.4H7" fill="none" stroke="${p.likesColor}" stroke-width="1.8" stroke-linejoin="round"/></svg>`;
  const heart = `<svg width="12" height="12" viewBox="0 0 24 24" style="display:inline-block;vertical-align:-1px"><path d="M12 20.5S3 15 3 8.8C3 6 5.1 4 7.6 4c1.8 0 3.4 1 4.4 2.5C13 5 14.6 4 16.4 4 18.9 4 21 6 21 8.8 21 15 12 20.5 12 20.5z" fill="none" stroke="${p.likesColor}" stroke-width="1.8" stroke-linejoin="round"/></svg>`;
  const chevR = `<svg width="7" height="12" viewBox="0 0 7 12" style="display:block"><path d="M1 1l5 5-5 5" fill="none" stroke="${p.shopActColor}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const chevD = `<svg width="13" height="7.5" viewBox="0 0 13 7.5" style="display:block"><path d="M.8.8l5.7 5.7L12.2.8" fill="none" stroke="#b2b2b2" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  // 置顶 section at the top of the feed: collapsed to 「N条内容 ⌄」 once followed, the pinned article card before (oa-sub-profile-*.png).
  const pin = scene.pinned ? `<div class="pf-pinh">置顶</div>${scene.pinned.card ? `<div class="pf-pinc" data-sim="profile:pinned"><div class="pf-pini">${scene.pinned.card.image ? avatarInner(scene.pinned.card.image, scene.pinned.card.title, t) : ''}</div><div class="pf-pint">${esc(scene.pinned.card.title || '')}</div>${scene.pinned.card.meta ? `<div class="pf-pinm">${esc(scene.pinned.card.meta)}</div>` : ''}</div>` : `<div class="pf-pinr" data-sim="profile:pinned"><span>${esc(String(scene.pinned.count ?? 1))}条内容</span>${chevD}</div>`}` : '';
  // A tabbed profile whose first tab is 贴图 starts straight with a 2-column tile grid, no 「贴图 / 全部」 header (service-profile-with-tabs-unfollowed.png).
  const grid = (scene.grid || []).map((f) => `<div class="pf-gt"><div class="pf-gi">${f.image ? avatarInner(f.image, f.title, t) : ''}</div><div class="pf-gtt">${esc(f.title || '')}</div><div class="pf-gm"><span>${esc(f.date || '')}</span><span>${f.likes != null ? `${thumb.replace(/12/g, '15').replace(p.likesColor, '#b2b2b2')}${esc(f.likes)}` : ''}</span></div></div>`).join('');
  const feed = (scene.feed || []).slice(0, 2).map((f) => `<div class="pf-tile"><div class="pf-ti">${f.image ? avatarInner(f.image, f.title, t) : ''}</div><div class="pf-tt">${esc(f.title || '')}</div><div class="pf-tm2"><span>${esc(f.date || '')}</span><span>${f.likes != null ? `${icon('like-outlined', 14, '#b2b2b2')}${esc(f.likes)}` : ''}</span></div></div>`).join('');
  return `${innerNav({ title: scene.navTitle || '服务号', right: ['search', 'more'], bg: '#fff', sb: scene.statusBar, slots: t.platform === 'android' ? {} : { search: 24 } }, t, dev)}
    <div class="pf">
      <div class="pf-av">${avatarInner(scene.avatar, scene.name, t)}</div>
      <div class="pf-n">${esc(scene.name || '')}</div>
      <div class="pf-co"><span>${esc(scene.company || '')}</span>${scene.verified === false ? '' : `<span class="pf-v">${offArt('verified-badge', t) || verified}</span>`}</div>
      ${scene.region ? `<div class="pf-r">${esc(scene.region)}</div>` : ''}
      ${scene.renamedFrom ? `<div class="pf-rn">关注时账号名为“${esc(scene.renamedFrom)}”<span class="pf-i">i</span></div>` : ''}
      <div class="pf-d" style="top:${p.descTop + (scene.renamedFrom ? p.renameShift : 0)}px${(scene.desc || '').includes('\n') ? ';white-space:pre' : ''}">${esc(scene.desc || '')}</div>
      ${scene.channel ? `<div class="pf-ch" style="top:${chanTop}px" data-sim="profile:channel">视频号: ${esc(scene.channel)}</div>` : ''}
      ${scene.stats ? `<div class="pf-st" style="top:${statTop}px">${esc(scene.stats)}</div>` : ''}
      ${scene.likes ? `<div class="pf-st pf-lk" style="top:${likeTop}px">共获得 ${thumb} ${esc(scene.likes.up || '')} ${heart} ${esc(scene.likes.heart || '')}</div>` : ''}
      <div class="pf-btns" style="top:${p.btnTop + shift}px">
        <span class="pf-b"${followed ? '' : ' data-sim="profile:follow"'}${followed ? '' : ` style="background:${p.followBg};color:#fff${p.followGrow ? `;flex-grow:${p.followGrow}` : ''}"`}>${followed ? (scene.accountType === 'subscription' ? '已关注公众号' : '已关注服务号') : (p.followText || (scene.accountType === 'subscription' ? '关注公众号' : '关注服务号'))}</span>${chat ? '<span class="pf-b" data-sim="profile:chat">私信</span>' : ''}</div>
      ${scene.shop ? `<div class="pf-shop" style="top:${p.btnTop + shift + p.btnH + p.shopGap}px" data-sim="profile:shop"><span class="pf-sn">${offArt('profile-shop', t, 16, 15) || ''}${esc(scene.shop.name || '小店')}</span><span class="pf-sa">${esc(scene.shop.action || '进店')}${chevR}</span></div>` : ''}
      <div class="pf-tabs" style="top:${p.tabTop + shift + shopH}px">${tabs}</div>
      <div class="pf-ground" style="top:${p.groundTop + shift + shopH}px">
        ${pin}${grid ? `<div class="pf-grid">${grid}</div>` : ''}
        ${scene.expect === false || scene.pinned || grid ? '' : `<div class="pf-exp"><span>${esc(scene.expectText || '作者近期没有发表内容')}</span><span class="pf-eb">${icon('bellring-on-outlined', 18, p.expectColor)}<span>期待更新</span></span></div>`}
        ${feed ? `<div class="pf-fh"><span>${esc(scene.feedTitle || '贴图')}</span><span class="pf-fa">全部</span></div><div class="pf-feed">${feed}</div>` : ''}
        ${posts}${scene.pager ? '<div class="pf-pager"><i></i><b></b><i></i></div>' : ''}
      </div>
    </div>${t.platform === 'android' ? '<div class="gesture"></div>' : ''}`;
}
SCREEN_CSS['service-profile'] = (t, dev, scene = {}) => {
  const p = scene.accountType === 'subscription' && t.profile.sub ? { ...t.profile, ...t.profile.sub } : t.profile, top = dev.statusBar + t.nav.height;
  return `
  body{background:#fff}
  .back{position:absolute;left:16px;top:0;height:100%;display:flex;align-items:center}
  .nav-right2{position:absolute;right:0;top:0;height:100%;display:flex;align-items:center;padding-right:${p.navRightPad}px}
  .ni{display:flex;justify-content:center}
  .pf{position:absolute;left:0;right:0;top:0;bottom:0}
  .pf-av{position:absolute;left:16px;top:${p.avTop}px;width:${p.av}px;height:${p.av}px;border-radius:50%;overflow:hidden}
  .pf-n{position:absolute;left:${p.textX}px;top:${p.nameTop}px;font-size:${p.nameSize}px;line-height:${p.nameLine}px;font-weight:500;color:${t.color.text};white-space:nowrap}
  .pf-co{position:absolute;left:${p.textX}px;top:${p.coTop}px;display:flex;align-items:center;gap:${p.vGap}px;font-size:${p.coSize}px;line-height:20px;color:#1a1a1a}
  .pf-v{display:flex}
  .pf-r{position:absolute;left:${p.textX}px;top:${p.regionTop}px;font-size:${p.regionSize}px;line-height:20px;color:#737373}
  .pf-rn{position:absolute;left:${p.textX}px;top:${p.regionTop + p.renameShift}px;font-size:${p.regionSize}px;line-height:20px;color:#737373;display:flex;align-items:center;gap:4px}
  .pf-i{display:inline-flex;width:13px;height:13px;border:1px solid #9a9a9a;border-radius:50%;font-size:9px;line-height:11px;justify-content:center;color:#9a9a9a}
  .pf-d{position:absolute;left:20px;right:20px;font-size:${p.descSize}px;line-height:${p.descLine}px;letter-spacing:${p.descTracking ?? 0}px;color:${t.color.text};white-space:pre-line}
  .pf-btns{position:absolute;left:20px;right:20px;height:${p.btnH}px;display:flex;gap:${p.btnGap}px}
  .pf-b{flex:1;display:flex;align-items:center;justify-content:center;background:${p.btnBg};border-radius:${p.btnRadius}px;font-size:${p.btnSize}px;font-weight:${p.btnWeight || 400};color:${t.color.text}}
  .pf-tabs{position:absolute;left:20px;display:flex;gap:${p.tabGap}px;font-size:${p.tabSize}px;line-height:20px;color:#737373}
  .pf-tab{position:relative;display:flex;align-items:center}
  .pf-tab.on{color:${t.color.text};font-weight:600}
  .pf-tab.on::after{content:"";position:absolute;left:0;right:0;top:${p.ulTop}px;height:${p.ulH}px;background:${t.color.text}}
  .pf-tm{margin-left:3px;font-weight:400;color:#b2b2b2;font-size:13px}
  .pf-ground{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(#fff 0, #ededed ${p.fade}px);padding:${p.groundPad}px ${p.cardX}px 0}
  .pf-exp{height:${p.expH}px;background:#fff;border-radius:${p.cardRadius}px;display:flex;align-items:center;justify-content:space-between;padding:0 ${p.expPadR}px 0 ${p.expPadL}px;font-size:${p.expSize}px;color:${t.color.text}}
  .pf-eb{display:flex;align-items:center;gap:6px;color:${p.expectColor}}
  .pf-post{margin-top:${p.postGap}px;background:#fff;border-radius:${p.cardRadius}px;padding:12px 14.7px ${p.postPadB ?? 14}px;min-height:240px}
  .pf-date{font-size:16px;color:#b2b2b2;line-height:22px}
  .pf-img{margin:${p.postImgGap ?? 10}px -14.7px 0;height:${p.postImgH ?? 150}px;overflow:hidden}
  .pf-pager{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:44.7px}.pf-pager i{width:24px;height:1px;background:#d5d5d5}.pf-pager b{width:4px;height:4px;border-radius:2px;background:#d5d5d5}
  .pf-pt{margin-top:${p.postTitleGap ?? 10}px;font-size:17px;line-height:24px;color:${t.color.text}}
  .pf-pm{font-size:13px;color:#b2b2b2;line-height:20px}
  .pf-st{position:absolute;left:20px;font-size:${p.statsSize}px;line-height:${p.statsLine}px;color:${p.statsColor}}
  .pf-fh{height:${p.feedHeadH}px;display:flex;align-items:center;justify-content:space-between;padding:${p.feedHeadPadT || 0}px ${p.feedHeadPadR}px 0 ${p.feedHeadPadL}px;font-size:${p.feedHeadSize}px;color:${t.color.text}}
  .pf-fh>span:first-child{font-weight:${p.feedHeadWeight || 400}}
  .pf-fa{color:${p.allColor || p.expectColor}}
  .pf-feed{display:flex;gap:${p.tileGap}px}
  .pf-tile{flex:1;height:${p.tileH}px;background:#fff;border-radius:${p.cardRadius}px;overflow:hidden;position:relative}
  .pf-ti{height:${p.tileImgH}px;background:#f2f2f2}
  .pf-tt{padding:8px 10px 0;font-size:15px;line-height:21px;color:${t.color.text};display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .pf-tm2{position:absolute;left:10px;right:10px;bottom:10px;display:flex;justify-content:space-between;align-items:center;font-size:13px;color:#b2b2b2}
  .pf-tm2 span{display:flex;align-items:center;gap:2px}
  .pf-ch{position:absolute;left:20px;font-size:${p.statsSize}px;line-height:${p.statsLine || 20}px;color:${p.channelColor}}
  .pf-lk{color:${p.likesColor}}
  .pf-shop{position:absolute;left:20px;right:20px;height:${p.shopH}px;background:${p.shopBg};border-radius:${p.btnRadius}px;display:flex;align-items:center;justify-content:space-between;padding:0 ${p.shopPadR}px 0 ${p.shopPadL}px}
  .pf-sn{display:flex;align-items:center;gap:${p.shopIconGap}px;font-size:${p.shopSize}px;font-weight:500;color:${t.color.text}}
  .pf-sa{display:flex;align-items:center;gap:8px;font-size:${p.shopActSize}px;color:${p.shopActColor}}
  .pf-pinh{height:${p.pinHeadH}px;padding:${p.pinHeadPadT}px 0 0 ${20 - p.cardX}px;font-size:15px;line-height:21px;font-weight:600;color:${t.color.text}}
  .pf-pinr{height:${p.pinRowH}px;background:#fff;border-radius:${p.cardRadius}px;display:flex;align-items:center;justify-content:space-between;padding:0 ${p.pinRowPadR}px 0 ${20 - p.cardX}px;font-size:16px;color:${t.color.text}}
  .pf-pinc{background:#fff;border-radius:${p.cardRadius}px;overflow:hidden;padding-bottom:${p.pinCardPadB}px}
  .pf-pini{height:${p.pinImgH}px;background:#f2f2f2}
  .pf-pint{padding:${p.pinTitlePadT}px 16.5px 0;font-size:17px;line-height:24.5px;color:${t.color.text};white-space:pre-line}
  .pf-pinm{padding:0 16.5px;font-size:14px;line-height:18px;color:#b2b2b2}
  .pf-pinr+.pf-post,.pf-pinc+.pf-post{margin-top:${p.pinPostGap}px}
  .pf-grid{display:flex;flex-wrap:wrap;gap:${p.tileGap}px;margin-top:${p.gridTop - p.groundPad}px}
  .pf-gt{width:calc(50% - ${p.tileGap / 2}px);height:${p.gridTileH}px;background:#fff;border-radius:${p.cardRadius}px;overflow:hidden;position:relative}
  .pf-gi{height:${p.gridImgH}px;background:#f7f7f7}
  .pf-gtt{padding:${p.gridTitlePadT}px 8.5px 0;font-size:15px;letter-spacing:-0.2px;line-height:20px;color:${t.color.text};display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .pf-gm{position:absolute;left:9px;right:9px;bottom:7.5px;display:flex;justify-content:space-between;align-items:center;font-size:16px;line-height:20px;color:#b2b2b2}
  .pf-gm span{display:flex;align-items:center;gap:2px}
  `;
};

// A service account's 设置 page (service-settings.png): white groups of 56dp rows on grey,
// switches on the right, grey notes between groups. The title can carry the muted bell.
function serviceSettings(scene, t, dev) {
  const st = t.settings;
  const sw = (on) => `<span class="ss-sw${on ? ' on' : ''}"><span></span></span>`;
  const chev = `<svg width="8" height="14" viewBox="0 0 8 14" style="display:block"><path d="M1.5 1.5 6.5 7l-5 5.5" fill="none" stroke="#b2b2b2" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const groups = scene.groups || [];
  // A group may carry a grey `header` line above it (mini-program 设置 / 通知管理) and rows a grey `value` before the chevron.
  const html = groups.map((g, gi) => {
    const rows = (g.rows || []).map((r, i) => `<div class="ss-row"${r.simId ? ` data-sim="${esc(r.simId)}"` : ''}><span>${esc(r.title)}</span>${r.switch != null ? sw(r.switch) : `<span class="ss-ch">${r.value ? `<span class="ss-val">${esc(r.value)}</span>` : ''}${chev}</span>`}${i < g.rows.length - 1 ? '<span class="ss-div"></span>' : ''}</div>`).join('');
    const head = g.header ? `<div class="ss-head" style="padding-top:${g.headerPadT ?? 0}px;padding-bottom:${g.headerPadB ?? 9}px${g.headerColor ? `;color:${esc(g.headerColor)}` : ''}">${esc(g.header)}</div>` : '';
    const after = g.note ? `<div class="ss-note">${esc(g.note)}</div>` : gi < groups.length - 1 && groups[gi + 1].header ? '' : `<div class="ss-gap"></div>`;
    return `${head}<div class="ss-g">${rows}</div>${after}`;
  }).join('');
  return `${innerNav({ title: scene.title || '设置', right: [], bg: t.color.bg, sb: scene.statusBar, muted: scene.muted }, t, dev)}
    <div class="ss" style="top:${dev.statusBar + t.nav.height}px${scene.topGap != null ? `;padding-top:${scene.topGap}px` : ''}">${html}</div>${t.platform === 'android' ? '<div class="gesture"></div>' : ''}`;
}
SCREEN_CSS['service-settings'] = (t) => {
  const st = t.settings;
  return `
  body{background:${t.color.bg}}
  .top{border-bottom:${st.navLine ? `1px solid ${st.lineColor}` : '0'}}
  .back{position:absolute;left:16px;top:0;height:100%;display:flex;align-items:center}
  .nav-right2{position:absolute;right:0;top:0}
  .ss{position:absolute;left:0;right:0;padding-top:${st.topGap || 0}px}
  .ss-g{background:#fff;${st.lineW ? `box-shadow:0 -${st.lineW}px 0 ${st.lineColor},0 ${st.lineW}px 0 ${st.lineColor};margin:${st.lineW}px 0` : `border-top:.34px solid ${st.lineColor};border-bottom:.34px solid ${st.lineColor}`}}
  .ss-row{position:relative;height:${st.rowH}px;display:flex;align-items:center;justify-content:space-between;padding:0 ${st.padR}px 0 ${st.padL}px;font-size:${st.size}px;color:${t.color.text}}
  .ss-div{position:absolute;left:${st.divL}px;right:0;bottom:0;height:1px;transform:scaleY(.34);transform-origin:bottom;background:${st.lineColor}}
  .ss-ch{display:flex;margin-right:${st.chevR}px}
  .ss-note{padding:${st.notePadT}px ${st.padL}px ${st.notePadB}px;font-size:${st.noteSize}px;line-height:${st.noteLine}px;color:${st.noteColor}}
  .ss-gap{height:${st.gap}px}
  .ss-head{padding-left:${st.padL}px;font-size:${st.noteSize}px;line-height:${st.noteLine}px;color:${st.noteColor}}
  .ss-ch{align-items:center}
  .ss-val{margin-right:${st.valueGap ?? 9}px;font-size:${st.size}px;color:${st.valueColor || '#737373'}}
  .ss-row+.ss-row{margin-top:${st.rowGap || 0}px}
  .ss-sw{position:relative;width:${st.swW}px;height:${st.swH}px;border-radius:${st.swH / 2}px;background:${st.offBg || '#fff'};border:${st.offBg ? '0' : '1.3px solid #e5e5e5'}}
  .ss-sw span{position:absolute;left:2px;top:50%;width:${st.swH - 6}px;height:${st.swH - 6}px;margin-top:${-(st.swH - 6) / 2}px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25)}
  .ss-sw.on{background:${st.green};border-color:${st.green}}
  .ss-sw.on span{left:auto;right:2px;box-shadow:none}
  `;
};
// A mini program's own 设置 (capsule ··· › 设置) and its 订阅消息 › 通知管理 page (mp-settings.png / mp-notify-settings.png,
// iOS 8.0.80, 活页 LivePage, 2026-12-02): the service-settings page with grey group headers 「允许"<小程序>"使用」 /
// 「允许"<小程序>"发送以下通知」, one row per subscribe-message template with its state (接收 / 拒收) before the chevron.
// Measured offsets: on 设置 the header sits 15pt under the nav and 9pt above its group, in #888; on 通知管理 the first
// group starts 13pt under the nav and the header line is 31.5pt under the 接收通知 group, 7.5pt above its own, in the note grey.
function mpSettings(scene, t, dev) {
  const app = scene.appName || '小程序';
  if (scene.page === 'notify') {
    const tpl = scene.templates || [];
    const groups = [{ rows: [{ title: '接收通知', switch: scene.receive !== false, simId: 'mpset:receive' }] }];
    if (scene.receive !== false && tpl.length) groups.push({ header: `允许"${app}"发送以下通知`, headerPadT: 31.5, headerPadB: 7.5, rows: tpl.map((x, i) => ({ title: x.title, value: x.value || (x.on === false ? '拒收' : '接收'), simId: x.simId || `mpset:tpl:${i}` })) });
    return serviceSettings({ ...scene, title: scene.title || '通知管理', topGap: 13, groups }, t, dev);
  }
  if (scene.page === 'template') {
    // One subscribe template's own page (通知管理 › a template row; iOS, mp-notify-template-choice.png): 接收 / 接收并提醒
    // (with its note) / 不接收, a green tick on the kept choice (`choice`: 0–2), then 「查看消息示例」 in link blue.
    const opts = [['接收'], ['接收并提醒', '设置后，将通过消息横幅提醒你'], ['不接收']];
    const tick = '<svg width="20" height="15" viewBox="0 0 20 15" style="display:block"><path d="M1 7.3l6.2 6.2L19 1.2" fill="none" stroke="#07c160" stroke-width="1.8"/></svg>';
    const rows = opts.map(([a, b], i) => `<div class="ss-row" data-sim="mpset:choice:${i}" style="height:${b ? 70.5 : 55.75}px;${b ? 'flex-direction:column;align-items:flex-start;justify-content:center' : ''}"><span${b ? ' style="line-height:22px;margin-top:-2px"' : ''}>${a}</span>${b ? `<span style="margin-top:3px;font-size:14px;line-height:20px;color:#b2b2b2">${b}</span>` : ''}${(scene.choice ?? 0) === i ? `<span style="position:absolute;right:18px;top:${(b ? 70.5 : 55.75) / 2 - 7.5}px">${tick}</span>` : ''}${i < 2 ? '<span class="ss-div"></span>' : ''}</div>`).join('');
    return `${innerNav({ title: scene.title || '订阅消息', right: [], bg: t.color.bg, sb: scene.statusBar }, t, dev)}
    <div class="ss" style="top:${dev.statusBar + t.nav.height}px;padding-top:12.5px"><div class="ss-g">${rows}</div><div style="padding:12.25px 16.5px 0;font-size:14px;line-height:20px;color:#576b95">查看消息示例</div></div>`;
  }
  const groups = [{ header: `允许"${app}"使用`, headerPadT: 0, headerPadB: 9, headerColor: '#888', rows: [{ title: '订阅消息', simId: 'mpset:subscribe' }] }, { rows: [{ title: '个人信息与权限使用记录' }] }];
  return serviceSettings({ ...scene, title: scene.title || '设置', groups }, t, dev);
}
SCREEN_CSS['mp-settings'] = (t, dev) => SCREEN_CSS['service-settings'](t, dev);
// 「更多消息」 inside 「公众号」 (oa-more-messages.png, iOS 8.0.80): the other subscription
// accounts' messages as chat rows; an account following almost none sees only the nav bar on grey.
// With pushes (oa-more-36kr-loop17.png, iOS 8.0.80, 2026-12-02): one white card per push, 8pt from the edges, radius 8:
// header 48pt (28pt round avatar at 20, account name 15pt #576b95, time 14pt #b2b2b2 on the right), the lead article's
// cover 169pt tall across the card with its headline in white over it, then one 89pt row per article (17pt text on 24pt
// lines, 64pt thumbnail 16.5pt from the right, 0.5pt #e5e5e5 line between rows from 24 to 313.5, to 390 above the footer), and while folded a 48.5pt
// 「余下N篇 ⌄」 footer (tap: the rest unfold in place). A 「— · —」 mark 27.5pt under the last card ends the page.
// One card per account push (oa-more `groups`, and Android's 「公众号」 entry, which lists pushes the same way).
function pushCards(groups, t) {
  const chev = '<svg width="12" height="7" viewBox="0 0 12 7" style="display:block"><path d="M.8.8 6 6 11.2.8" fill="none" stroke="#bababa" stroke-width="1.4"/></svg>';
  return (groups || []).map((g, gi) => {
    const arts = g.articles || [];
    const rowsH = arts.map((a, i) => `<div class="om3-row${i === 0 ? ' first' : ''}${i === arts.length - 1 && !g.folded ? ' last' : ''}"${sim({ simId: a.simId || `oamore:${gi}:${i}` })}><div class="om3-rt">${cjkText(a.title || '', t)}</div><span class="om3-th">${a.thumb ? avatarInner(a.thumb, a.title, t) : ''}</span></div>`).join('');
    return `<div class="om3"${sim(g)}><div class="om3-h"><span class="om3-av">${avatarInner(g.avatar ?? 'auto', g.account, t)}</span><span class="om3-n">${esc(g.account || '')}</span><span class="om3-t">${esc(g.time || '')}</span></div>
      ${g.cover ? `<div class="om3-cv"${sim({ simId: g.cover.simId || `oamore:${gi}:cover` })}>${g.cover.image ? avatarInner(g.cover.image, g.cover.title, t) : ''}<div class="om3-ct">${esc(g.cover.title || '')}</div></div>` : ''}
      ${rowsH}${g.folded ? `<div class="om3-more"${sim({ simId: `oamore:${gi}:unfold` })}><span>余下${esc(g.folded)}篇</span>${chev}</div>` : ''}</div>`;
  }).join('');
}
function oaMore(scene, t, dev) {
  const rows = (scene.chats || []).map((c, i, a) => chatRow(c, t, i === a.length - 1)).join('');
  const cards = pushCards(scene.groups, t);
  const body = cards ? `<div class="om3-list" style="top:${dev.statusBar + t.nav.height}px">${cards}<div class="om-end"><i></i><b></b><i></i></div></div>` : rows ? `<div class="list" style="position:absolute;left:0;right:0;top:${dev.statusBar + t.nav.height}px">${rows}</div>` : '';
  return `${innerNav({ title: scene.title || '更多消息', right: [], bg: t.color.bg, sb: scene.statusBar }, t, dev)}
    ${body}${t.platform === 'android' ? '<div class="gesture"></div>' : ''}`;
}
const OM3_CSS = (t) => `
  .om3-list{position:absolute;left:8px;right:8px;bottom:0;overflow:hidden;padding-top:12px}
  .om3{background:#fff;border-radius:8px;overflow:hidden;margin-bottom:12px}
  .om3-h{position:relative;height:48px;display:flex;align-items:center}
  .om3-av{position:absolute;left:12px;top:10px;width:28px;height:28px;border-radius:50%;overflow:hidden}.om3-av>*{width:100%;height:100%}
  .om3-n{position:absolute;left:49px;font-size:15px;color:#576b95}
  .om3-t{position:absolute;right:17.5px;font-size:14px;color:#b2b2b2}
  .om3-cv{position:relative;height:169px;background:#2e307a;overflow:hidden}.om3-cv>:not(.om3-ct){width:100%;height:100%;object-fit:cover}
  .om3-ct{position:absolute;left:16.5px;right:16.5px;bottom:10px;font-size:17px;line-height:24px;color:#fff;font-weight:500}
  .om3-row{position:relative;height:89px;display:flex;align-items:center;padding:0 84px 0 16.5px;box-sizing:border-box}
  .om3-row.first{height:96.5px;padding-top:7.5px}
  .om3-row.last{height:96.5px;padding-bottom:7.5px}
  .om3-row:not(:first-child)::before{content:"";position:absolute;left:16px;right:92.5px;top:0;height:.5px;background:#e5e5e5}
  .om3-cv+.om3-row::before{display:none}
  .om3-rt{font-size:17px;line-height:24px;color:#191919;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:break-all;text-autospace:normal;letter-spacing:-0.45px;position:relative;top:2.5px}
  .om3-rt .po{margin-left:-4.45px}.om3-rt .pc{margin-right:-4.45px}
  .om3-th{position:absolute;right:16.5px;top:50%;margin-top:-32px;width:64px;height:64px;overflow:hidden;background:#eee}.om3-th>*{width:100%;height:100%;object-fit:cover}
  .om3-row.first .om3-th{margin-top:-28.25px}.om3-row.last .om3-th{margin-top:-35.75px}
  .om3-more{position:relative;height:48.5px;display:flex;align-items:center;justify-content:space-between;padding:1px 17px 0 16.5px;font-size:15px;color:#576b95}
  .om3-more::before{content:"";position:absolute;left:16px;right:16px;top:0;height:.5px;background:#e5e5e5}
  .om-end{height:25px;margin-top:27.5px;display:flex;align-items:center;justify-content:center;gap:7px}
  .om-end i{width:36px;height:1px;background:#e5e5e5}.om-end b{width:4px;height:4px;border-radius:50%;background:#e5e5e5}
${t.platform === 'android' ? OM3_ANDROID : ''}`;
// Android 8.0.79 (oa-folder-article.png, 2026-12-02 12:57: 36氪's push inside 「公众号」): the same card, 50dp header with a 30dp
// logo, 163.3dp cover, 96.3dp article rows, 48.3dp 「余下N篇」
const OM3_ANDROID = `
  .om3-h{height:50px}.om3-av{left:12px;top:10px;width:30px;height:30px}
  .om3-n{left:50.5px;font-size:15.5px;color:#576b95}.om3-t{right:16.5px;font-size:15px;color:#b2b2b2}
  .om3-cv{height:163.33px}.om3-ct{left:16.5px;right:16.5px;bottom:10.5px;font-size:17px;line-height:23px}
  .om3-row,.om3-row.first,.om3-row.last{height:96.33px;padding:0 86px 0 16.7px}
  .om3-row .om3-th,.om3-row.first .om3-th,.om3-row.last .om3-th{right:16px;margin-top:-32px}
  .om3-rt{font-size:17px;line-height:21.7px;letter-spacing:0;top:3.5px}.om3-rt .po,.om3-rt .pc{margin:0}
  .om3-more{height:48.33px;padding:0 17px 0 16.7px;font-size:15.5px}
  .om3-more::before,.om3-row:not(:first-child)::before{height:.33px}`;
SCREEN_CSS['oa-more'] = (t) => `
  body{background:${t.color.bg}}
  ${OM3_CSS(t)}
  .back{position:absolute;left:16px;top:0;height:100%;display:flex;align-items:center}
  .nav-right2{position:absolute;right:0;top:0}`;

// WeCom (企业微信 5.0.7, Android) group chat with a group-robot (webhook) news card:
// group-chat-webhook-news-card.png, Xiaomi 17 Pro Max, 2026-12-02. Not WeChat: its own grey
// (#ebedf0) ground, ← back, ✦ and ⋮ on the right, a 38dp robot avatar and a 256dp-wide card
// with the cover on top (cropped to 256×156), a 2-line title and a 3-line grey description.
const WECOM = { bg: '#ebedf0', sys: '#9ea0a3', link: '#417ce8', titleSize: 18.5, timeSize: 13, sysSize: 12.9, sysPitch: 40.6,
  av: 38, avX: 10, avR: 6, nameSize: 12.5, nameColor: '#9ea0a3', cardX: 58, cardW: 255.7, imgH: 156.3, radius: 8,
  tSize: 15.8, tLine: 21, tColor: '#000', dSize: 12.8, dLine: 17.3, dColor: '#85888c', inputTop: 796.7 };
function wecomGroup(scene, t, dev) {
  const W = WECOM;
  // WeCom's default 群机器人 avatar: a speech bubble with two eyes and a slanted tail (group-chat-webhook-news-card.png).
  const robot = `<svg viewBox="0 0 38 38" width="38" height="38" style="display:block"><rect width="38" height="38" rx="${W.avR}" fill="#5ca8f1"/><path d="M13.5 12.8H28.3a3 3 0 0 1 3 3V27.9a3 3 0 0 1-3 3H24.3L25.5 26.3 18.1 35.3V30.9H13.5a3 3 0 0 1-3-3V15.8a3 3 0 0 1 3-3z" fill="#fff"/><circle cx="17.1" cy="21.3" r="1.9" fill="#5ca8f1"/><circle cx="24.7" cy="21.3" r="1.9" fill="#5ca8f1"/></svg>`;
  let y = dev.statusBar + 60; // first item top (time stamp line)
  const items = (scene.messages || []).map((m) => {
    if (m.type === 'time') { const h = `<div class="wc-time" style="top:${y}px">${esc(m.text)}</div>`; y += 36.7; return h; }
    if (m.type === 'system') {
      let txt = esc(m.text || '');
      for (const l of m.links || []) txt = txt.replace(esc(l), `<span class="wc-link">${esc(l)}</span>`);
      const h = `<div class="wc-sys" style="top:${y}px">${txt}</div>`; y += W.sysPitch; return h;
    }
    if (m.type === 'news') {
      const top = y - 3.5;
      const h = `<div class="wc-av" style="top:${top + 2}px">${m.avatar ? avatarInner(m.avatar, m.sender, t) : offArt('wecom-robot', t, 38, 38) || robot}</div>
        <div class="wc-name" style="top:${top}px">${esc(m.sender || '')}</div>
        <div class="wc-card"${sim(m)} style="top:${top + 19.7}px"><div class="wc-img">${m.image ? avatarInner(m.image, m.title, t) : ''}</div>
          <div class="wc-t">${esc(m.title || '')}</div><div class="wc-d">${esc(m.desc || '')}</div></div>`;
      y = top + 22 + 300; return h;
    }
    return '';
  }).join('');
  const back = `<svg width="22" height="22" viewBox="0 0 22 22" style="display:block"><path d="M19 11H4m6-6.5L3.5 11l6.5 6.5" fill="none" stroke="#1a1a1a" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const spark = `<svg width="22" height="22" viewBox="0 0 22 22" style="display:block"><path d="M11 2.5c.5 4.6 3.9 8 8.5 8.5-4.6.5-8 3.9-8.5 8.5-.5-4.6-3.9-8-8.5-8.5 4.6-.5 8-3.9 8.5-8.5z" fill="none" stroke="#1a1a1a" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
  const dots = `<svg width="6" height="22" viewBox="0 0 6 22" style="display:block"><circle cx="3" cy="4" r="2" fill="#1a1a1a"/><circle cx="3" cy="11" r="2" fill="#1a1a1a"/><circle cx="3" cy="18" r="2" fill="#1a1a1a"/></svg>`;
  return `<div class="top" style="background:${W.bg}">${statusBar(scene.statusBar || {}, dev, t)}
    <div class="wc-nav"><span class="wc-back" data-sim="nav:back">${back}</span><div class="wc-title">${esc(scene.title || '')}</div><span class="wc-spark">${spark}</span><span class="wc-dots">${dots}</span></div></div>
    ${items}
    <div class="wc-ib" style="top:${W.inputTop}px"><span class="wc-ic" style="left:${21 - 14.5}px">${icon('voice-outlined', 29, '#0e1116')}</span><div class="wc-f"></div>
      <span class="wc-ic" style="left:${337.5 - 14.5}px">${icon('sticker-outlined', 29, '#0e1116')}</span><span class="wc-ic" style="left:${375.5 - 14.5}px">${icon('add2-outlined', 29, '#0e1116')}</span></div>
    <div class="gesture"></div>`;
}
SCREEN_CSS['wecom-group'] = (t, dev) => {
  const W = WECOM;
  return `
  body{background:${W.bg}}
  .wc-nav{position:relative;height:48px}
  .wc-back{position:absolute;left:11px;top:13px}
  .wc-title{position:absolute;left:0;right:0;top:0;height:48px;line-height:48px;text-align:center;font-size:${W.titleSize}px;font-weight:500;color:#1a1a1a}
  .wc-spark{position:absolute;left:315px;top:13px}.wc-dots{position:absolute;left:370px;top:13px}
  .wc-time{position:absolute;left:0;right:0;text-align:center;font-size:${W.timeSize}px;line-height:20px;color:${W.sys}}
  .wc-sys{position:absolute;left:16px;right:16px;text-align:center;font-size:${W.sysSize}px;line-height:20px;color:${W.sys}}
  .wc-link{color:${W.link}}
  .wc-av{position:absolute;left:${W.avX}px;width:${W.av}px;height:${W.av}px;border-radius:${W.avR}px;overflow:hidden}
  .wc-name{position:absolute;left:${W.cardX + 1.5}px;font-size:${W.nameSize}px;line-height:18px;color:${W.nameColor}}
  .wc-card{position:absolute;left:${W.cardX}px;width:${W.cardW}px;background:#fff;border-radius:${W.radius}px;overflow:hidden;padding-bottom:11.7px}
  .wc-img{height:${W.imgH}px;background:#20281f;overflow:hidden}
  .wc-t{margin:10px 12px 0;font-size:${W.tSize}px;line-height:${W.tLine}px;color:${W.tColor};display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .wc-d{margin:7.5px 12px 0;font-size:${W.dSize}px;line-height:${W.dLine}px;color:${W.dColor};display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
  .wc-ib{position:absolute;left:0;right:0;bottom:0;background:#f5f6f7;border-top:.34px solid #e5e7e9}
  .wc-ic{position:absolute;top:13px}
  .wc-f{position:absolute;left:42px;right:87px;top:10.3px;height:36px;background:#fff;border-radius:6px}
  `;
};
// 「最近」 drawer: pulling the chat list down (recent-drawer.png, iOS 8.0.80). No status bar; a dark blurred backdrop,
// 「最近」, a 搜索小程序 field, the 听一听 hint, 「最近使用的小程序」 as a 4-column grid of round icons
// (体验版 tag on trial builds), an empty-state line, and the chat list peeking up from the bottom as a
// rounded sheet with 「微信」 and +, which closes the drawer.
function recentDrawer(scene, t, dev) {
  if (t.platform === 'android') return recentDrawerAndroid(scene, t, dev);
  // Sections (iOS 8.0.80, recent-drawer-loop10.png): 「最近使用的小程序」 then 「常用的小程序」 once something was added to
  // 我的小程序; each title 34pt above its first icon row, rows 89pt apart, the next title 112pt under the last row.
  // A held icon (`held: true`, recent-drawer-icon-held.png) grows to 71pt at 47% opacity and loses its name, and the
  // peeking chat list gives way to two drop zones: 拖动到此处添加为我的小程序 (#515151) | 拖动到此处删除小程序 (#dc4946).
  const secs = scene.sections || [{ title: scene.sectionTitle || '最近使用的小程序', apps: scene.apps || [] }];
  let y = 255, html = '', lastRow = 289, rows = 0, nsec = 0;
  for (const sec of secs) {
    const apps = (sec.apps || []).slice(0, 8);
    if (!apps.length) continue;
    html += `<div class="rd-sec" style="top:${y}px">${esc(sec.title || '')}</div>`;
    html += apps.map((a, i) => {
      const x = 16 + Math.round(i % 4 * 98.33), top = y + 34 + Math.floor(i / 4) * 89;
      return `<div class="rd-app${a.held ? ' held' : ''}"${a.simId ? ` data-sim="${esc(a.simId)}"` : ''} style="left:${x}px;top:${top}px">
      <div class="rd-ic">${avatarInner(a.icon, a.name, t)}</div>${a.tag && !a.held ? `<span class="rd-tag">${esc(a.tag === true ? '体验版' : a.tag)}</span>` : ''}
      ${a.held ? '' : `<div class="rd-name">${esc(a.name)}</div>`}</div>`;
    }).join('');
    lastRow = y + 34 + (Math.ceil(apps.length / 4) - 1) * 89;
    y = lastRow + 112; rows += Math.ceil(apps.length / 4); nsec += 1;
  }
  // The empty-state line, fitted to three captures (2 rows in 1 section: 636; 1+1 rows: 674; 2+1 rows: 732.5)
  const emptyTop = 481 + 58.5 * Math.max(rows, 1) + 38 * Math.max(nsec, 1);
  const held = secs.some((x) => (x.apps || []).some((a) => a.held));
  const hint = scene.hint === false ? '' : `<div class="rd-hint">${esc(scene.hint || '听音乐可前往「发现 > 听一听」')}<svg width="8" height="13" viewBox="0 0 8 13"><path d="M1.5 1.5 6.5 6.5l-5 5" fill="none" stroke="currentColor" stroke-width="1.4"/></svg></div>`;
  const drop = (k, cls, text) => `<div class="rd-drop ${cls}" data-sim="drop:${k}"><span class="rd-drop-i">${offArt(`drawer-${k}`, t, 22, 22) || (k === 'delete'
    ? '<svg width="17" height="19" viewBox="0 0 17 19"><path d="M1 4h15M6 4V2h5v2M3 4l1 14h9l1-14" fill="none" stroke="#fff" stroke-width="1.6"/><path d="M7 8v7M10 8v7" stroke="#fff" stroke-width="1.6"/></svg>'
    : '<svg width="18" height="18" viewBox="0 0 18 18"><circle cx="4.5" cy="4.5" r="3.5" fill="#fff"/><circle cx="13.5" cy="4.5" r="3.5" fill="#fff"/><circle cx="4.5" cy="13.5" r="3.5" fill="#fff"/><path d="M11 11l5 5M11 11v4M11 11h4" stroke="#fff" stroke-width="1.6" fill="none"/></svg>')}</span><span>${esc(text)}</span></div>`;
  const bottom = held
    ? `<div class="rd-drops">${drop('mine', 'rd-drop-add', '拖动到此处添加为我的小程序')}${drop('delete', 'rd-drop-del', '拖动到此处删除小程序')}</div>`
    : `<div class="rd-peek" data-sim="drawer:close"><span>${esc(scene.peekTitle || '微信')}</span><span class="rd-plus">${icon('add-outlined', 14, 'rgba(255,255,255,.5)')}</span></div>`;
  // pullY: the drawer pulled further down (recent-drawer-dragged-scroll.png): everything under 「最近」 moves with the finger
  const pull = scene.pullY ? ` style="transform:translateY(${scene.pullY}px)"` : '';
  return `<div class="rd">
    <div class="rd-title">${esc(scene.title || '最近')}</div>
    <div class="rd-body"${pull}>
    <div class="rd-search">${icon('search-outlined', 22, 'rgba(255,255,255,.55)')}<span>${esc(scene.searchPlaceholder || '搜索小程序')}</span></div>
    ${hint}
    ${html}
    <div class="rd-empty" style="top:${emptyTop}px">${esc(scene.emptyText ?? '刚刚看过的直播、视频、文章等将出现在这里。')}</div></div>
    ${bottom}
  </div>`;
}
// Android 「最近」 (recent-drawer.png, Android 8.0.79, 2026-12-02): unlike iOS the status bar stays (dark icons),
// 「最近」 sits in a normal 48dp nav with a small 「搜索」 pill at the right instead of a 搜索小程序 field, there is
// no 听一听 hint, and the apps come in titled sections (「最近使用的小程序」 with 更多 >, then 「常用的小程序」),
// 4 per row on a 90.7dp pitch. The chat list peeks up as a #797393 bar at the tab bar's height carrying the
// chat-list header (WeChat(N), search, +) at 60% white; tapping it closes the drawer.
function recentDrawerAndroid(scene, t, dev) {
  const secs = scene.sections || [{ title: scene.sectionTitle || '最近使用的小程序', more: true, apps: scene.apps || [] }];
  let y = 125.9, html = ''; // section title box; icons 37.1dp below it, rows 86.7dp apart, next title 110.2dp under the last row's icons
  for (const s of secs) {
    const apps = (s.apps || []).slice(0, 8);
    html += `<div class="rda-sec" style="top:${y}px">${esc(s.title || '')}${s.more ? `<span class="rda-more">${esc(s.more === true ? '更多' : s.more)}<svg width="9" height="14" viewBox="0 0 9 14"><path d="M1.5 1.5 7 7l-5.5 5.5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></span>` : ''}</div>`;
    html += apps.map((a, i) => `<div class="rda-app"${a.simId ? ` data-sim="${esc(a.simId)}"` : ''} style="left:${19 + i % 4 * 90.67}px;top:${y + 37.1 + Math.floor(i / 4) * 86.7}px">
      <div class="rd-ic">${avatarInner(a.icon, a.name, t)}</div>${a.tag ? `<span class="rda-tag">${esc(a.tag === true ? '体验版' : a.tag)}</span>` : ''}
      <div class="rda-name">${esc(a.name)}</div></div>`).join('');
    y += 37.1 + (Math.max(1, Math.ceil(apps.length / 4)) - 1) * 86.7 + 110.2;
  }
  const nav = `<div class="nav anav"><div class="nav-title" style="color:rgba(255,255,255,.9)">${esc(scene.title || '最近')}</div><span class="rda-search">${icon('search-outlined', 17, 'rgba(255,255,255,.6)')}<span>${esc(scene.searchLabel || '搜索')}</span></span></div>`;
  const peekCol = 'rgba(255,255,255,.6)';
  return `<div class="rd">${statusBar(scene.statusBar || {}, dev, t)}${nav}${html}
    <div class="rda-empty">${esc(scene.emptyText ?? '刚刚看过的直播、视频、文章等将出现在这里。')}</div>
    <div class="rda-peek" data-sim="drawer:close"><div class="nav anav"><div class="nav-title" style="color:${peekCol}">${esc(scene.peekTitle || '微信')}</div>
      <div class="anav-right"><span class="anav-ic">${icon('search-outlined', 24, peekCol)}</span><span class="plus" style="border-color:${peekCol}">${icon('add-outlined', 15, peekCol)}</span></div></div><div class="gesture" style="background:#d0ced9"></div></div>
  </div>`;
}
SCREEN_CSS['recent-drawer'] = (t) => t.platform === 'android' ? `
  body{background:linear-gradient(114deg,rgb(23,23,40),rgb(82,78,105))}
  .rd{position:absolute;inset:0}
  .rda-search{position:absolute;left:310px;top:12.7px;width:66px;height:22.7px;border-radius:6px;background:rgba(255,255,255,.055);display:flex;align-items:center;justify-content:center;gap:4px;font-size:14px;color:rgba(255,255,255,.6)}
  .rda-sec{position:absolute;left:32.7px;right:34px;height:22px;line-height:22px;font-size:15px;color:rgba(255,255,255,.5)}
  .rda-more{position:absolute;right:0;top:0;display:flex;align-items:center;gap:5px;font-size:15px}
  .rda-app{position:absolute;width:90px;height:73px}
  .rda-app .rd-ic{position:absolute;left:21px;top:0;width:48px;height:48px;border-radius:50%;overflow:hidden;background:#fff}
  .rda-tag{position:absolute;left:43px;top:35.3px;height:12.3px;padding:0 1.5px;border-radius:2px;background:rgba(0,0,0,.6);color:#fff;font-size:9.5px;line-height:12.3px}
  .rda-name{position:absolute;left:0;right:0;top:53px;text-align:center;font-size:15px;line-height:20px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 13px}
  .rda-empty{position:absolute;left:0;right:0;top:636px;text-align:center;font-size:12.5px;color:rgba(255,255,255,.4)}
  .rda-peek{position:absolute;left:0;right:0;top:797.3px;bottom:0;border-radius:8px 8px 0 0;background:#797393}
  .rda-peek .nav{position:absolute;left:0;right:0;top:8px}
` : `
  body{background:linear-gradient(129.2deg,rgb(13,13,25),rgb(66,61,84))}
  .rd{position:absolute;inset:0}
  .rd-title{position:absolute;left:0;right:0;top:48px;height:44px;line-height:44px;text-align:center;font-size:17px;font-weight:600;color:rgba(255,255,255,.9)}
  .rd-search{position:absolute;left:16px;top:116px;width:382px;height:40px;border-radius:8px;background:rgba(255,255,255,.06);display:flex;align-items:center;justify-content:center;gap:4px;font-size:14.5px;color:rgba(255,255,255,.55)}
  .rd-hint{position:absolute;left:0;right:0;top:196px;height:18px;display:flex;align-items:center;justify-content:center;gap:5px;font-size:11.3px;color:rgba(255,255,255,.3)}
  .rd-sec{position:absolute;left:16px;top:255px;font-size:13.5px;color:rgba(255,255,255,.5)}
  .rd-app{position:absolute;width:86px;height:73px}
  .rd-ic{position:absolute;left:19px;top:0;width:48px;height:48px;border-radius:50%;overflow:hidden;background:#fff}
  .rd-tag{position:absolute;left:43px;top:38px;height:10px;padding:0 1.5px;border-radius:2px;background:rgba(0,0,0,.45);color:#fff;font-size:7.5px;line-height:10px}
  .rd-name{position:absolute;left:0;right:0;top:55px;text-align:center;font-size:13px;color:rgba(255,255,255,.8);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .rd-empty{position:absolute;left:0;right:0;top:636px;text-align:center;font-size:11.5px;color:rgba(255,255,255,.33)}
  .rd-body{position:absolute;inset:0}
  .rd-app.held .rd-ic{transform:scale(1.48);opacity:.47}
  .rd-drops{position:absolute;left:0;right:0;top:806px;bottom:0;display:flex;border-radius:7px 7px 0 0;overflow:hidden}
  .rd-drop{position:relative;flex:1;display:flex;flex-direction:column;align-items:center;font-size:12px;line-height:16px;color:rgba(255,255,255,.95)}
  .rd-drop-add{background:#515151}.rd-drop-del{background:#dc4946}
  .rd-drop-i{display:flex;height:22px;align-items:center;margin:20.8px 0 7.7px}
  .rd-peek{position:absolute;left:0;right:0;top:806px;bottom:0;border-radius:12px 12px 0 0;background:#686577}
  .rd-peek>span:first-child{position:absolute;left:0;right:0;top:22px;text-align:center;font-size:17px;font-weight:500;color:rgba(255,255,255,.5)}
  .rd-plus{position:absolute;right:18px;top:24px;width:20px;height:20px;border:1.3px solid rgba(255,255,255,.5);border-radius:50%;display:flex;align-items:center;justify-content:center}
`;
// The phone's own toast (HyperOS on the Xiaomi), e.g. 「已置顶」 after 置顶该聊天 (chatlist-pinned-toast.png,
// Android 8.0.79): a #f5f5f5 pill 54.5dp high centred at 725.7dp, the app icon (23.3dp) then 14.5sp #313131 text; 116dp wide for 「已置顶」.
// ---------- full-screen image viewer ----------
// A picture opened from a chat (Android 8.0.79, scan-processing-toast.png): black page, the picture fitted to the width and
// centred (here 400×400dp from y 234.7), white status bar. `image` (src), `imageW`/`imageH` (dp, default square).
function imageViewer(scene, t, dev) {
  const w = scene.imageW ?? dev.width, h = scene.imageH ?? w;
  const top = scene.imageTop ?? Math.round((dev.height - h) / 2 * 3) / 3;
  // iOS (image-viewer.png, 2026-12-02 12:53, a QR picture LLLL sent Ron): no status bar, the picture centred on black, and
  // WeChat's toolbar bottom right (AI处理 pill, 转发, 下载, 网格, ···: official/ios/iv-toolbar, 32pt buttons from x 234 at
  // y 814). `toolbar: false` hides it.
  const ios = t.platform !== 'android';
  const bar = ios && scene.toolbar !== false ? `<div data-sim="image:toolbar" style="position:absolute;left:140px;top:812px">${offArt('iv-toolbar', t) || ''}</div>` : '';
  return `${ios ? bar : statusBar({ ...(scene.statusBar || {}), dark: true }, dev, t)}
    <div class="iv-img" data-sim="image:longpress" style="position:absolute;left:${(dev.width - w) / 2}px;top:${top}px;width:${w}px;height:${h}px;overflow:hidden">${scene.image ? avatarInner(scene.image, 'image', t) : ''}</div>
    ${t.platform === 'android' ? '<div class="gesture" style="z-index:12;background:#a6a6a6"></div>' : ''}`;
}
// WeChat's own blocking toast with a spinner (Android 8.0.79, scan-processing-toast / scan-loading-toast.png): 132dp wide,
// #4c4c4c, radius 4, a 40dp ring 28.5dp from the top, 15dp gap, 17dp white text on 24.3dp lines wrapping inside 92dp,
// 27.7dp below; at least 141.3dp tall. `spinnerToast: {text, top, minH, padT, padB, radius}`: the follow toast 「正在添加...」
// (oa-follow-adding-toast.png) is 134.7dp tall with radius 8. A scene `dim` (true = 0.5, or an alpha) darkens the whole
// page under it, status bar included.
function spinnerToast(st, t, dev) {
  const ring = `<svg width="40" height="40" viewBox="0 0 40 40" style="display:block;margin:0 auto"><circle cx="20" cy="20" r="18.3" fill="none" stroke="#6b6b6b" stroke-width="3"/><path d="M38.3 20A18.3 18.3 0 0 1 20 38.3" fill="none" stroke="#e6e6e6" stroke-width="3" stroke-linecap="round"/></svg>`;
  return `<div style="position:absolute;z-index:20;left:${(dev.width - 132) / 2}px;top:${st.top ?? 380}px;width:132px;min-height:${st.minH ?? 141.3}px;box-sizing:border-box;padding:${st.padT ?? 28.5}px 20px ${st.padB ?? 27.7}px;border-radius:${st.radius ?? 4}px;background:#4c4c4c">${ring}<div style="margin-top:15px;font-size:17px;line-height:24.3px;color:#fff;text-align:center;letter-spacing:-0.3px">${esc(st.text || '正在加载')}</div></div>`;
}
function systemToast(scene, t) {
  const top = scene.toastTop ?? 698.5;
  const ico = offArt('toast-wechat', t, 23.33, 23.33, 'border-radius:5.5px') || `<svg width="23.3" height="23.3" viewBox="0 0 24 24" style="display:block"><rect width="24" height="24" rx="5.5" fill="#5fd06f"/><ellipse cx="10" cy="10.6" rx="6.1" ry="5.1" fill="#fff"/><ellipse cx="15" cy="14.2" rx="5" ry="4.2" fill="#fff" stroke="#5fd06f" stroke-width="1"/></svg>`;
  return `<div style="position:absolute;z-index:20;left:50%;top:${top}px;transform:translateX(-50%);height:54px;padding:0 19.5px 0 20.6px;border-radius:18px;background:#f5f5f5;box-shadow:0 3px 14px rgba(0,0,0,.07);display:flex;align-items:center;gap:10.5px;white-space:nowrap">${ico}<span style="font-size:14.5px;color:#313131">${esc(scene.toast)}</span></div>`;
}
// 「公众号」 › 「N条新通知」 → the reader's own message centre (oa-me-dm-welcome.png, iOS 8.0.80, 2026-12-01):
// white page, back, three tabs 留言 / 赞 / 私信 (92.5pt apart, active black with a 37.5×2 underline,
// a red 「+N」 after the label), ···; each 私信 is a 40pt round avatar, name + grey time, then the text
// (16pt on 21.5pt lines, links in #576b95); a 「— · —」 mark ends the list.
// An empty tab (留言 / 赞 with nothing in them, both platforms, 2026-12-02) shows only that mark, 27.3 below the nav.
// Android 8.0.79 (oa-me-dm-welcome.png, 2026-12-02; `t.oaMsg`): tabs 89dp apart from 106.2, 14.5dp; text 15dp on 21dp lines
// with no tracking, no bracket squeeze and no CJK/Latin spacing (「8点1氪】，」 keep full widths).
const OA_MSG = { tabX: 109.5, tabDX: 92.5, tabSize: 16, tabTrack: -0.3, ulBottom: 5, ulW: 37.5, textSize: 16, textLine: 21.5, textTrack: -0.45, plain: false, endTop: 40, emptyTop: 27.3 };
function oaMessages(scene, t, dev) {
  const om = { ...OA_MSG, ...(t.oaMsg || {}) };
  const tabs = scene.tabs || ['留言', '赞', '私信'];
  const act = scene.active ?? 2;
  const top = dev.statusBar;
  const tabHtml = tabs.map((x, i) => `<span class="om-tab${i === act ? ' on' : ''}" style="left:${om.tabX + om.tabDX * i}px"${sim({ simId: `oamsg:tab:${i}` })}>${esc(x)}${(scene.badges || {})[i] ? `<sup class="om-b">${esc(scene.badges[i])}</sup>` : ''}${i === act ? '<i class="om-ul"></i>' : ''}</span>`).join('');
  // Brackets squeezed as in chat bubbles (cjkText), and CJK spaced from Latin/digits (「是 36 氪」); links cut out first.
  const linkify = (txt, links) => {
    let parts = [[txt, false]];
    for (const l of links || []) parts = parts.flatMap(([x, k]) => (k || !x.includes(l) ? [[x, k]] : x.split(l).flatMap((y, i) => (i ? [[l, true], [y, false]] : [[y, false]]))));
    const txt2 = (x) => (om.plain ? esc(x).replace(/\n/g, '<br>') : cjkText(x, t));
    return parts.filter(([x]) => x).map(([x, k]) => (k ? `<span class="om-link">${txt2(x)}</span>` : txt2(x))).join('');
  };
  const msgs = (scene.messages || []).map((m) => `<div class="om-m"${sim(m)}><span class="om-av">${avatarInner(m.avatar ?? { text: (m.name || '?').slice(0, 1), color: '#1485ee' }, m.name, t)}</span>
    <div class="om-h"><span class="om-n">${esc(m.name || '')}</span><span class="om-t">${esc(m.time || '')}</span></div><div class="om-x tx">${linkify(m.text || '', m.links)}</div></div>`).join('');
  return `<div class="top" style="background:#fff">${statusBar(scene.statusBar || {}, dev, t)}
    <div class="nav om-nav"><span class="back" data-sim="nav:back">${icon('back-outlined', 24, t.color.navText)}</span>${tabHtml}<span class="om-more" data-sim="oamsg:more">${icon('more-outlined', 24, t.color.navText)}</span></div></div>
    <div class="om" style="top:${top + t.nav.height}px">${msgs}${scene.end !== false ? `<div class="om-end"${msgs ? '' : ` style="margin-top:${om.emptyTop}px"`}><i></i><b></b><i></i></div>` : ''}</div>`;
}
SCREEN_CSS['oa-messages'] = (t) => {
  const om = { ...OA_MSG, ...(t.oaMsg || {}) };
  return `
  body{background:#fff}
  .om-nav{position:relative}
  .back{position:absolute;left:16px;top:0;height:100%;display:flex;align-items:center}
  .om-tab{position:absolute;top:0;height:100%;transform:translateX(-50%);display:flex;align-items:center;font-size:${om.tabSize}px;color:#777;letter-spacing:${om.tabTrack}px}
  .om-tab.on{color:#191919;font-weight:500}
  .om-b{position:absolute;left:100%;top:14.5px;margin-left:-1px;font-size:11.5px;line-height:12px;color:#fa5151;font-weight:400}
  .om-ul{position:absolute;left:50%;bottom:${om.ulBottom}px;width:${om.ulW}px;height:2px;margin-left:${-om.ulW / 2}px;background:#191919;border-radius:1px}
  .om-more{position:absolute;right:16px;top:0;height:100%;display:flex;align-items:center}
  .om{position:absolute;left:0;right:0;bottom:0;overflow:hidden}
  .om-m{position:relative;padding:20px 18px 0 66px;min-height:60px}
  .om-av{position:absolute;left:16px;top:20px;width:40px;height:40px;border-radius:50%;overflow:hidden}
  .om-av>*{width:100%;height:100%}
  .om-h{height:20px;display:flex;align-items:baseline;gap:9px;margin-top:-1px}
  .om-n{font-size:15px;color:#191919}
  .om-t{font-size:12.5px;color:#a5a5a5}
  .om-x{margin-top:8px;font-size:${om.textSize}px;line-height:${om.textLine}px;color:#191919;letter-spacing:${om.textTrack}px;word-break:break-all;text-autospace:${om.plain ? 'no-autospace' : 'normal'}}
  .om-link{color:#576b95}
  .po{margin-left:-4.2px}.pc{margin-right:-4.2px}.cp.hang{display:inline-block;width:0;white-space:nowrap}.cp.adj{margin-right:-4.2px}.nw{white-space:nowrap}.ph{display:inline-block;width:0;white-space:nowrap}.ph.fit{width:auto}
  .om-end{height:25px;margin-top:${om.endTop}px;display:flex;align-items:center;justify-content:center;gap:7px}
  .om-end i{width:36px;height:1px;background:#e5e5e5}.om-end b{width:4px;height:4px;border-radius:50%;background:#e5e5e5}`;
};
// 「公众号」 › person icon: the reader's own 公众号 page (oa-me.png, Android 8.0.79, 2026-12-02). Grey page, back and a
// 「设置」 text button, then white cards 12dp from the edges (radius 8, 56.7dp rows, 17sp text at 29dp, #b2b2b2
// chevron, #e5e5e5 lines from 27dp): 我关注的公众号 / 赞、收藏和最近阅读 / 赞赏和付费 / 划线和留言 / 稍后听和播放历史,
// then 通知. 我关注的公众号 lists subscription accounts only (empty for an account that follows two service accounts).
function oaMe(scene, t, dev) {
  // iOS 8.0.80 (oa-me-loop8.png, 2026-12-01) adds 「浏览身份」 on top: the reader's name in grey and a 32pt avatar.
  // An account owner also gets 「我的公众号」 below 通知 (not drawn; masked in calibration).
  const base = [[{ title: '我关注的公众号', simId: 'oame:following' }, { title: '赞、收藏和最近阅读' }, { title: '赞赏和付费' }, { title: '划线和留言' }, { title: '稍后听和播放历史' }], [{ title: '通知', simId: 'oame:notify' }]];
  const groups = scene.groups || (t.platform === 'android' ? base : [[{ title: '浏览身份', value: scene.reader?.name ?? '我', avatar: scene.reader?.avatar ?? 'auto' }], ...base]);
  const chev = `<svg width="9" height="15" viewBox="0 0 9 15" style="display:block"><path d="M1.5 1.5 7.5 7.5l-6 6" fill="none" stroke="#b2b2b2" stroke-width="1.6"/></svg>`;
  const right = (r) => r.value != null ? `<span class="om2-rv"><span class="om2-v">${esc(r.value)}</span><span class="om2-av">${avatarInner(r.avatar, r.value, t)}</span>${chev}</span>` : chev;
  const html = groups.map((g) => `<div class="om2-g">${g.map((r, i) => `<div class="om2-r"${sim(r)}><span>${esc(r.title)}</span>${right(r)}${i < g.length - 1 ? '<i></i>' : ''}</div>`).join('')}</div>`).join('');
  return `${innerNav({ title: scene.title || '', right: [], bg: t.color.bg, sb: scene.statusBar }, t, dev).replace('<div class="nav-right2">', `<div class="nav-right2"><span class="om2-set"${sim({ simId: 'oame:settings' })}>${esc(scene.rightText || '设置')}</span>`)}
    <div class="om2" style="top:${dev.statusBar + t.nav.height}px">${html}</div>${t.platform === 'android' ? '<div class="gesture"></div>' : ''}`;
}
SCREEN_CSS['oa-me'] = (t) => `
  body{background:${t.color.bg}}
  .back{position:absolute;left:16px;top:0;height:100%;display:flex;align-items:center}
  .nav-right2{position:absolute;right:0;top:0;height:100%;display:flex;align-items:center}
  .om2-set{margin-right:15.3px;font-size:17px;color:${t.color.text}}
  .om2{position:absolute;left:12px;right:12.3px;padding-top:8px}
  .om2-g{background:#fff;border-radius:8px;overflow:hidden;margin-bottom:8.3px}
  .om2-r{position:relative;height:56.7px;display:flex;align-items:center;justify-content:space-between;padding:0 18.4px 0 17px;font-size:17px;color:${t.color.text}}
  .om2-r i{position:absolute;left:15.3px;right:0;bottom:0;height:1px;transform:scaleY(.34);transform-origin:bottom;background:#e5e5e5}
  .om2-rv{display:flex;align-items:center}.om2-v{font-size:15px;color:#7f7f7f;margin-right:8px}.om2-av{width:32px;height:32px;border-radius:4px;overflow:hidden;margin-right:9px}.om2-av>*{width:100%!important;height:100%!important}
`;
// 「我关注的公众号」 (公众号 → person icon → 我关注的公众号): two grey pills 最近更新 / 最近关注 on the page grey, then the
// followed **subscription** accounts only (service accounts are not listed on either platform). iOS 8.0.80
// (oa-following-ios.png, 2026-12-01): pills 36pt tall from y 100.5, 12pt side padding, 15pt text (the active one
// semibold, the other #6f6f6f), 9pt apart; white list from y 145; 72pt rows with a 48pt round avatar, 17pt name + blue
// verified mark, relative time, 14pt preview (the account's newest article); a 「— • —」 end mark 40pt under the last row.
// Android 8.0.79 (oa-following-empty.png, 2026-12-02): pills 42dp tall from 104.3, 8dp apart; with nothing followed only
// 「暂无关注的公众号」 (14sp #a5a5a5, centred at y 373) on the grey page.
const VERIFIED = '<svg width="14" height="14" viewBox="0 0 14 14" style="display:block"><path d="M7 .3l1.6 1.2 2-.1.6 1.9 1.6 1.2-.6 1.9.6 1.9-1.6 1.2-.6 1.9-2-.1L7 13.7l-1.6-1.2-2 .1-.6-1.9L1.2 9.5l.6-1.9-.6-1.9 1.6-1.2.6-1.9 2 .1z" fill="#1485ee"/><path d="M4.3 7.1l1.9 1.8 3.6-3.6" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function oaFollowing(scene, t, dev) {
  const android = t.platform === 'android';
  const tabs = scene.tabs || ['最近更新', '最近关注'], active = scene.active ?? 0;
  const pillTop = android ? 104.3 : 100.5, pillH = android ? 42 : 36, gap = android ? 8 : 9;
  const pills = tabs.map((x, i) => `<span class="of-p${i === active ? ' on' : ''}" data-sim="oafollow:tab${i}" style="height:${pillH}px;margin-right:${gap}px">${esc(x)}</span>`).join('');
  const list = scene.accounts || [];
  const listTop = pillTop + pillH + 8.5;
  const rows = list.map((a) => `<div class="of-r"${sim(a)}><div class="of-av">${avatarInner(a.avatar, a.name, t)}</div>
    <div class="of-top"><span class="of-n">${esc(a.name)}</span>${a.verified === false ? '' : `<span class="of-v">${VERIFIED}</span>`}<span class="of-t">${esc(a.time || '')}</span></div>
    <div class="of-pv">${esc(a.preview || '')}</div></div>`).join('');
  const body = list.length
    ? `<div class="of-list" style="top:${listTop}px">${rows}<div class="of-end"><i></i><b></b><i></i></div></div>`
    : `<div class="of-empty">${esc(scene.emptyText || '暂无关注的公众号')}</div>`;
  return `${innerNav({ title: scene.title || '我关注的公众号', right: ['search'], bg: t.color.bg, sb: scene.statusBar }, t, dev)}
    <div class="of-tabs" style="top:${pillTop}px">${pills}</div>${body}${android ? '<div class="gesture"></div>' : ''}`;
}
SCREEN_CSS['oa-following'] = (t) => `
  body{background:${t.color.bg}}
  .back{position:absolute;left:16px;top:0;height:100%;display:flex;align-items:center}
  .nav-right2{position:absolute;right:${t.platform === 'android' ? 10 : 8}px;top:0;height:100%;display:flex;align-items:center}
  .of-tabs{position:absolute;left:16px;right:0;display:flex}
  .of-p{display:flex;align-items:center;padding:0 12px;border-radius:4px;background:#f7f7f7;font-size:15px;color:#6f6f6f;letter-spacing:-.2px}
  .of-p.on{color:${t.color.text};font-weight:500}
  .of-list{position:absolute;left:0;right:0;bottom:0;background:#fff}
  .of-r{position:relative;height:72px}
  .of-av{position:absolute;left:16px;top:12px;width:48px;height:48px;border-radius:50%;overflow:hidden}
  .of-av>*{width:100%!important;height:100%!important}
  .of-top{position:absolute;left:80.5px;right:16.5px;top:14px;height:24px;display:flex;align-items:center}
  .of-n{font-size:17px;color:${t.color.text};white-space:nowrap}
  .of-v{margin-left:5px;display:flex}
  .of-t{margin-left:auto;font-size:13px;color:#b2b2b2}
  .of-pv{position:absolute;left:80.5px;right:22px;top:40px;font-size:14px;line-height:22px;color:#b2b2b2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .of-end{height:80px;display:flex;align-items:center;justify-content:center;gap:12px}
  .of-end i{width:32px;height:1px;background:#e5e5e5}.of-end b{width:4px;height:4px;border-radius:50%;background:#e5e5e5}
  .of-empty{position:absolute;left:0;right:0;top:362.8px;text-align:center;font-size:14px;line-height:20px;color:#a5a5a5}
`;
// In-app message banner (webview-msg-banner.png, iOS 8.0.80, 2026-12-01): a reply from the pinned 二四 活页 arrived while
// its link page was open; for 4–6 s (6.2 s on 2026-12-02) a rounded #f1f1f1 card (16pt from the sides, y 56–112, radius 14, soft shadow)
// covered the page's nav: 40pt avatar at x 28, the chat name (15pt semibold) over a one-line 15pt preview.
function msgBanner(b, t, dev) {
  return `<div class="mbn"${b.simId ? ` data-sim="${esc(b.simId)}"` : ''} style="top:${dev.statusBar + 8}px"><div class="mbn-av">${avatarInner(b.avatar, b.name, t)}</div>
    <div class="mbn-n">${esc(b.name || '')}</div><div class="mbn-t">${esc(b.text || '')}</div></div>`;
}
// Chat-list + menu (chatlist-plus-menu.png, iOS 8.0.80): a #4c4c4c panel at x 270–402, y 97–309 (radius 3, no dimming of
// the list) with a small arrow up to the +; four 53pt rows: glyph centred at x 298, white 17pt label at x 318.5, #5e5e5e
// hairlines from x 319. Glyphs are crops from the golden (official/ios/plusmenu-*).
const PLUS_ITEMS = [['group', '发起群聊'], ['add', '添加朋友'], ['scan', '扫一扫'], ['pay', '收付款']];
function plusMenu(t, dev) {
  const rows = PLUS_ITEMS.map(([k, label], i) => `<div class="pm-r" data-sim="plus:${k}">${i ? '<i class="pm-d"></i>' : ''}<span class="pm-i">${offArt('plusmenu-' + k, t, 24, 24) || '<svg width="22" height="22" viewBox="0 0 22 22" style="display:block"><circle cx="11" cy="11" r="8" fill="none" stroke="#fff" stroke-width="1.6"/></svg>'}</span><span class="pm-l">${label}</span></div>`).join('');
  return `<div class="pm" style="top:${dev.statusBar + 49}px"><svg class="pm-a" width="12" height="6" viewBox="0 0 12 6"><path d="M0 6 6 0l6 6z" fill="#4c4c4c"/></svg>${rows}</div>`;
}
// Android 8.0.79 (chatlist-plus-menu.png, 2026-12-02 13:20, opened and closed with back): a #4c4c4c panel at x 245–395,
// y 102.67 (radius 5), four 56.67dp rows, arrow 13.3×6.7 up to the + (tip x 371.7), no dimming; glyphs centred at x 277,
// white 17dp labels at x 302, #5e5e5e 0.67dp hairlines from x 301. Glyphs: official/android/plusmenu-*.
function plusMenuAndroid(t, dev) {
  const rows = PLUS_ITEMS.map(([k, label], i) => `<div class="pma-r" data-sim="plus:${k}">${i ? '<i class="pma-d"></i>' : ''}<span class="pma-i">${offArt('plusmenu-' + k, t, 28, 28) || '<svg width="22" height="22" viewBox="0 0 22 22" style="display:block;margin:3px"><circle cx="11" cy="11" r="8" fill="none" stroke="#fff" stroke-width="1.6"/></svg>'}</span><span class="pma-l">${label}</span></div>`).join('');
  return `<div class="pma"><svg class="pma-a" width="13.4" height="6.8" viewBox="0 0 13.4 6.8"><path d="M0 6.8 5.9.5a1.1 1.1 0 0 1 1.6 0l5.9 6.3z" fill="#4c4c4c"/></svg>${rows}</div>`;
}
const PLUS_CSS_ANDROID = `.pma{position:absolute;z-index:25;left:245px;top:102.67px;width:150px;border-radius:5px;background:#4c4c4c}
  .pma-a{position:absolute;left:119.9px;top:-6.7px;display:block}
  .pma-r{position:relative;height:56.67px}
  .pma-d{position:absolute;left:56px;right:0;top:-0.67px;height:0.67px;background:#5e5e5e}
  .pma-i{position:absolute;left:18px;top:14.33px;width:28px;height:28px}
  .pma-l{position:absolute;left:56px;top:-0.7px;line-height:56px;font-size:17px;color:#fff;white-space:nowrap}`;
const PLUS_CSS = `.pm{position:absolute;z-index:25;left:270px;width:132px;border-radius:3px;background:#4c4c4c}
  .pm-a{position:absolute;right:13.5px;top:-5.5px;display:block}
  .pm-r{position:relative;height:53px;display:flex;align-items:center}
  .pm-d{position:absolute;left:49px;right:0;top:0;height:0.5px;background:#5e5e5e}
  .pm-i{position:absolute;left:16px;top:14.5px;width:24px;height:24px}
  .pm-l{position:absolute;left:48.5px;top:0;line-height:53px;font-size:17px;color:#fff;white-space:nowrap}`;
const BANNER_CSS = `.mbn{position:absolute;z-index:30;left:16px;right:16px;height:56px;border-radius:14px;background:#f1f1f1;box-shadow:0 2px 14px rgba(0,0,0,.16)}
  .mbn-av{position:absolute;left:12px;top:8px;width:40px;height:40px;border-radius:6px;overflow:hidden}.mbn-av>*{width:100%!important;height:100%!important}
  .mbn-n{position:absolute;left:60.5px;right:14px;top:7px;font-size:15px;line-height:21px;font-weight:500;color:#191919;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .mbn-t{position:absolute;left:60.5px;right:14px;top:28px;font-size:15px;line-height:21px;color:#3f3f3f;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}`;

// Chat details (聊天详情) of a one-to-one chat, from ··· in the chat (chat-info-filehelper.png, iOS 8.0.80, 文件传输助手,
// 2026-12-01). Grey page; white blocks with #e5e5e5 hairlines, 8.5pt apart: the member tile (48pt avatar, 12pt name),
// then 55pt rows — 查找聊天内容 › / 置顶聊天 (switch) / 设置当前聊天背景 › / 清空聊天记录. The 置顶聊天 switch pins the
// chat (rule rowPin, iOS). A person's chat has more rows; only the 文件传输助手 page was captured.
function chatInfo(scene, t, dev) {
  const chev = `<svg width="8" height="14" viewBox="0 0 8 14" style="display:block"><path d="M1.2 1.2 6.8 7l-5.6 5.8" fill="none" stroke="#b2b2b2" stroke-width="1.5"/></svg>`;
  const members = (scene.members || [{ name: scene.name || '', avatar: scene.avatar }]).map((m) => `<div class="ci-m"><span class="ci-av">${avatarInner(m.avatar, m.name, t)}</span><span class="ci-mn">${esc(m.name)}</span></div>`).join('');
  // Android 8.0.79 (chat-info-filehelper.png, 2026-12-02 13:20, looked at only): titled 聊天信息, grey nav with a line,
  // 56dp tile, 「查找聊天记录」, and 清空聊天记录 carries a chevron
  const A = t.platform === 'android';
  const rows = scene.rows || [{ title: A ? '查找聊天记录' : '查找聊天内容', chevron: true }, { title: '置顶聊天', toggle: !!scene.pinned, simId: 'chatinfo:pin' }, { title: '设置当前聊天背景', chevron: true }, { title: '清空聊天记录', chevron: A }];
  const sw = (on) => `<span class="ci-sw${on ? ' on' : ''}"><i></i></span>`;
  const html = rows.map((r) => `<div class="ci-g"><div class="ci-r"${sim(r)}><span>${esc(r.title)}</span>${r.toggle != null ? sw(r.toggle) : r.chevron ? chev : ''}</div></div>`).join('');
  const a = t.platform === 'android';
  return `${innerNav({ title: scene.title || (a ? '聊天信息' : '聊天详情'), right: [], bg: t.color.bg, sb: scene.statusBar, divider: a }, t, dev)}
    <div class="ci${a ? ' ci-a' : ''}" style="top:${dev.statusBar + t.nav.height}px"><div class="ci-g ci-top">${members}</div>${html}</div>`;
}
SCREEN_CSS['chat-info'] = (t) => `
  body{background:${t.color.bg}}
  .back{position:absolute;left:16px;top:0;height:100%;display:flex;align-items:center}
  .ci{position:absolute;left:0;right:0;margin-top:-.5px}
  .ci-g{position:relative;background:#fff;margin-bottom:8px;border-top:.5px solid #e5e5e5;border-bottom:.5px solid #e5e5e5}
  .ci-top{height:103px}
  .ci-m{position:absolute;left:16px;top:16.5px;width:62px;display:flex;flex-direction:column;align-items:center}
  .ci-av{width:48px;height:48px;border-radius:6px;overflow:hidden;display:block}
  .ci-av>*{width:100%!important;height:100%!important}
  .ci-mn{margin-top:8px;max-width:56px;font-size:12.5px;line-height:13px;color:#7c7c7c;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .ci-r{height:55px;display:flex;align-items:center;justify-content:space-between;padding:0 16.5px 0 16.5px;font-size:17px;color:${t.color.text}}
  .ci-sw{position:relative;width:51px;height:31px;border-radius:16px;background:#e9e9ea;margin-right:-1px}
  .ci-sw i{position:absolute;left:2px;top:2px;width:27px;height:27px;border-radius:50%;background:#fff;box-shadow:0 3px 8px rgba(0,0,0,.15),0 1px 1px rgba(0,0,0,.16)}
  .ci-sw.on{background:#07c160}.ci-sw.on i{left:22px}
  ${t.platform === 'android' ? `
  .nav.div{box-shadow:0 .33px 0 #e5e5e5}
  .ci-a{margin-top:8px}
  .ci-a .ci-g{border:0;box-shadow:0 -.33px 0 #e5e5e5,0 .33px 0 #e5e5e5;margin-bottom:8.67px}
  .ci-a .ci-top{height:106.33px;box-shadow:none;margin-bottom:8.33px}
  .ci-a .ci-m{left:14px;top:20px;width:56px}
  .ci-a .ci-av{width:56px;height:56px;border-radius:5px}
  .ci-a .ci-mn{margin-top:8.5px;font-size:13.3px;line-height:14px;color:#b2b2b2;max-width:46px}
  .ci-a .ci-r{height:55.67px;padding:0 18.67px 0 17px}
  .ci-a .ci-sw{width:50.67px;height:30.67px;border-radius:15.33px;background:#e5e5e5;margin-right:-2.33px}
  .ci-a .ci-sw i{left:2px;top:2px;width:26.67px;height:26.67px;box-shadow:none}
  .ci-a .ci-sw.on{background:#07c160}.ci-a .ci-sw.on i{left:22px}` : ''}
`;
// 群聊信息 (the group's ··· → 「聊天信息(N)」): group-info-top / -bottom.png, iOS 8.0.80 and Android 8.0.79, 小叶同学 · 测试班,
// 2026-12-02 (looked at only; nothing toggled). Members grid (5 a row) with the dashed + tile (− for the owner, assumed),
// then grouped 56pt rows: 群聊名称 / 群二维码 / 群公告 / 备注 · 查找聊天内容 · 消息免打扰 / 置顶聊天 / 保存到通讯录 ·
// 我在本群的昵称 / 显示群成员昵称 · 设置当前聊天背景 · 清空聊天记录 · 投诉 · 退出群聊 (red, centred). Platform differences
// as captured: iOS nav and member block white, 群公告 「未设置」, 「查找聊天内容」, 「我在本群的昵称」, 背景 / 清空 / 投诉 in
// separate groups; Android grey nav with a line, no hairline under the members, no 「未设置」, 「查找聊天记录」,
// 「我在群里的昵称」, 背景 / 清空 › / 投诉 in one group and 退出群聊 with no hairline above.
const GROUP_INFO = {
  ios: { navBg: '#fff', navLine: null, av: 50, avX: 22.5, avPitch: 79.75, avTop: 16.5, rowPitch: 87.5, nameGap: 7, nameSize: 12.5, nameColor: '#737373', blockPadB: 35, blockLine: true, rowH: 55, divW: 1, lineW: 0.5, gap: 8, padL: 16, size: 17, valueR: 38, chevR: 18, swR: 16.5, red: '#fa5151', srchX: 386, qr: 24, qrR: 36, addStroke: 1, plus: 20, radius: 5,
    labels: { search: '查找聊天内容', nick: '我在本群的昵称' }, noticeUnset: '未设置', merge: false, chevClear: false,
    two: { notice: [65, 22, 46.75, 14, '#888'], notify: [72.5, 26, 49, 13, '#b2b2b2'] }, subX: 33.5, markX: 20.5 },
  android: { navBg: '#ededed', navLine: '#f6f6f6', av: 56, avX: 20, avPitch: 76, avTop: 19.67, rowPitch: 96.33, nameGap: 5.5, nameSize: 13.3, nameColor: '#b2b2b2', blockPadB: 28.33, blockLine: false, rowH: 55.67, divW: 0.33, lineW: 0.33, gap: 8, padL: 16.67, size: 17, valueR: 37, chevR: 18.3, swR: 17.7, red: '#e75e58', srchX: 372, qr: 21, qrR: 39, addStroke: 1, plus: 22, radius: 4,
    labels: { search: '查找聊天记录', nick: '我在群里的昵称' }, noticeUnset: '', merge: true, chevClear: true,
    two: { notice: [63.33, 19.33, 46.17, 13.33, '#888'], notify: [65.33, 23.33, 44.17, 13.33, '#b2b2b2'] }, subX: 33, markX: 16 },
};
function groupInfo(scene, t, dev) {
  const android = t.platform === 'android';
  const G = GROUP_INFO[android ? 'android' : 'ios'], st = t.settings;
  const chev = `<svg width="8" height="14" viewBox="0 0 8 14" style="display:block"><path d="M1.2 1.2 6.8 7l-5.6 5.8" fill="none" stroke="#b2b2b2" stroke-width="1.5"/></svg>`;
  const qr = `<svg width="${G.qr}" height="${G.qr}" viewBox="0 0 24 24" style="display:block" fill="none" stroke="#4c4c4c" stroke-width="1.2"><rect x="3" y="3" width="7" height="7" rx=".8"/><rect x="14" y="3" width="7" height="7" rx=".8"/><rect x="3" y="14" width="7" height="7" rx=".8"/><path d="M14.5 14.5h2.5v2.5h-2.5zM19 14v2.5M14 20.5h3M19.5 19v2h1.5"/></svg>`;
  const members = scene.members || [];
  const tiles = members.map((m, i) => ({ html: `<span class="gi-av">${avatarInner(m.avatar, m.name, t)}</span><span class="gi-n">${esc(m.name)}</span>`, sim: `gi:member:${i}` }));
  const dash = (minus) => `<span class="gi-add"><svg width="${G.plus}" height="${G.plus}" viewBox="0 0 20 20" style="display:block"><path d="${minus ? 'M0 10h20' : 'M0 10h20M10 0v20'}" stroke="#b2b2b2" stroke-width="${G.addStroke}"/></svg></span>`;
  if (scene.canAdd !== false) tiles.push({ html: dash(false), sim: 'gi:add' });
  if (scene.canRemove) tiles.push({ html: dash(true), sim: 'gi:remove' });
  const grid = tiles.map((x, i) => `<div class="gi-m" data-sim="${x.sim}" style="left:${G.avX + (i % 5) * G.avPitch}px;top:${G.avTop + Math.floor(i / 5) * G.rowPitch}px">${x.html}</div>`).join('');
  const nRows = Math.ceil(tiles.length / 5);
  const blockH = G.avTop + (nRows - 1) * G.rowPitch + G.av + G.blockPadB;
  const sw = (on) => `<span class="gi-sw${on ? ' on' : ''}"><i></i></span>`;
  const L = G.labels;
  const row = (title, o = {}) => ({ title, ...o });
  // loop 24 (newgroup-info / newgroup-info-muted.png, both platforms): a posted 群公告 shows under its title in a taller row
  // (`notice`), the owner also gets 群管理 (`owner: true`), and 消息免打扰 on adds two indented rows — 「折叠该聊天」 (`folded`)
  // and 「以下消息仍通知」 over 「@我、@所有人和群公告」 — each led by a short grey dash. Loop 25 (group-info-folded.png, iOS):
  // with 折叠该聊天 on, the second row becomes a plain 「关注的群成员 >」.
  const groups = scene.groups || [
    [row('群聊名称', { value: scene.name || '', chevron: true, simId: 'gi:name' }), row('群二维码', { qr: true, chevron: true, simId: 'gi:qr' }), scene.notice ? row('群公告', { sub: scene.notice, two: 'notice', chevron: true, simId: 'gi:notice' }) : row('群公告', { value: G.noticeUnset, chevron: true, simId: 'gi:notice' }), ...(scene.owner ? [row('群管理', { chevron: true, simId: 'gi:manage' })] : []), row('备注', { value: scene.remark || '', chevron: true, simId: 'gi:remark' })],
    [row(L.search, { chevron: true, simId: 'gi:search' })],
    [row('消息免打扰', { toggle: !!scene.muted, simId: 'gi:mute' }), ...(scene.muted ? [row('折叠该聊天', { toggle: !!scene.folded, sub2: true, simId: 'gi:fold' }), scene.folded ? row('关注的群成员', { sub2: true, chevron: true, simId: 'gi:watch' }) : row('以下消息仍通知', { sub: '@我、@所有人和群公告', two: 'notify', sub2: true, chevron: true, simId: 'gi:notify' })] : []), row('置顶聊天', { toggle: !!scene.pinned, simId: 'gi:pin' }), row('保存到通讯录', { toggle: !!scene.saved, simId: 'gi:save' })],
    [row(L.nick, { value: scene.myNick || '', chevron: true, simId: 'gi:nick' }), row('显示群成员昵称', { toggle: scene.showNames !== false, simId: 'gi:shownames' })],
    ...(G.merge ? [[row('设置当前聊天背景', { chevron: true }), row('清空聊天记录', { chevron: true, simId: 'gi:clear' }), row('投诉', { chevron: true })]]
      : [[row('设置当前聊天背景', { chevron: true })], [row('清空聊天记录', { simId: 'gi:clear' })], [row('投诉', { chevron: true })]]),
    [row('退出群聊', { red: true, simId: 'gi:quit' })],
  ];
  const right = (r) => r.toggle != null ? sw(r.toggle) : `<span class="gi-r">${r.value ? `<span class="gi-v">${esc(r.value)}</span>` : ''}${r.qr ? `<span class="gi-qr">${qr}</span>` : ''}${r.chevron ? `<span class="gi-c">${chev}</span>` : ''}</span>`;
  const cell = (r) => {
    const tw = r.two && G.two[r.two], x = r.sub2 ? G.subX : G.padL;
    const mark = r.sub2 ? `<i style="position:absolute;left:${G.markX}px;top:${tw ? tw[1] : G.rowH / 2}px;width:8px;height:1px;margin-top:-.5px;background:#b2b2b2"></i>` : '';
    if (!tw) return `${mark}<span class="gi-t"${r.sub2 ? ` style="margin-left:${x - G.padL}px"` : ''}>${esc(r.title)}</span>`;
    return `${mark}<span class="gi-t" style="position:absolute;left:${x}px;top:${tw[1]}px;transform:translateY(-50%)">${esc(r.title)}</span><span style="position:absolute;left:${x}px;top:${tw[2]}px;transform:translateY(-50%);font-size:${tw[3]}px;color:${tw[4]};white-space:nowrap">${esc(r.sub)}</span>`;
  };
  const html = groups.map((g, gi) => `<div class="gi-g${android && gi === groups.length - 1 ? ' gi-last' : ''}">${g.map((r, i) => `<div class="gi-row${r.red ? ' gi-red' : ''}"${sim(r)}${r.two ? ` style="height:${G.two[r.two][0]}px"` : ''}>${cell(r)}${r.red ? '' : right(r)}${i < g.length - 1 ? '<i class="gi-d"></i>' : ''}</div>`).join('')}</div>`).join('');
  return `${innerNav({ title: scene.title || (android ? `聊天信息(${members.length})` : `聊天信息 (${members.length})`), right: [], bg: G.navBg, sb: scene.statusBar, muted: android && scene.muted }, t, dev)}<span class="gi-s" data-sim="gi:search-top" style="left:${G.srchX - 12}px;top:${dev.statusBar + 22.5 - 12}px">${icon('search-outlined', 24, t.color.navText)}</span>
    <div class="gi" style="top:${dev.statusBar + t.nav.height}px"><div class="gi-in" style="transform:translateY(${-(scene.scrollY || 0)}px)"><div class="gi-top" style="height:${blockH}px">${grid}</div>${html}</div></div>${android ? '<div class="gesture"></div>' : ''}`;
}
SCREEN_CSS['group-info'] = (t) => {
  const G = GROUP_INFO[t.platform === 'android' ? 'android' : 'ios'], st = t.settings;
  return `
  body{background:${t.color.bg}}
  .top{z-index:3;position:relative${G.navLine ? `;box-shadow:0 0.33px 0 ${G.navLine}` : ''}}
  .back{position:absolute;left:16px;top:0;height:100%;display:flex;align-items:center}
  .nav-right2{position:absolute;right:0;top:0}
  .gi-s{position:absolute;z-index:4;width:24px;height:24px}
  .gi{position:absolute;left:0;right:0;bottom:0;overflow:hidden}
  .gi-in{position:relative}
  .gi-top{position:relative;background:#fff${G.blockLine ? `;box-shadow:0 ${G.lineW}px 0 #e5e5e5` : ''};margin-bottom:${G.gap + G.lineW * (G.blockLine ? 2 : 1)}px;${G.navLine ? `margin-top:${G.lineW}px` : ''}}
  .gi-m{position:absolute;width:${G.av}px;display:flex;flex-direction:column;align-items:center}
  .gi-av,.gi-add{width:${G.av}px;height:${G.av}px;border-radius:${G.radius}px;overflow:hidden;display:block;flex:none}
  .gi-av>*{width:100%!important;height:100%!important}
  .gi-add{box-sizing:border-box;border:${G.addStroke}px dashed #b2b2b2;display:flex;align-items:center;justify-content:center}
  .gi-n{margin-top:${G.nameGap}px;max-width:${G.av + 6}px;font-size:${G.nameSize}px;line-height:${G.nameSize + 1}px;color:${G.nameColor};white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .gi-g{background:#fff;box-shadow:0 -${G.lineW}px 0 #e5e5e5,0 ${G.lineW}px 0 #e5e5e5;margin-bottom:${G.gap + 2 * G.lineW}px}
  .gi-g.gi-last{box-shadow:0 ${G.lineW}px 0 #e5e5e5;margin-top:${-G.lineW}px}
  .gi-row{position:relative;height:${G.rowH}px;display:flex;align-items:center;padding-left:${G.padL}px;font-size:${G.size}px;color:${t.color.text}}
  .gi-row+.gi-row{margin-top:${G.divW}px}
  .gi-d{position:absolute;left:16px;right:0;bottom:${-G.divW}px;height:${G.divW}px;background:#e5e5e5}
  .gi-t{white-space:nowrap}
  .gi-red{justify-content:center;padding:0;color:${G.red}}
  .gi-r{position:absolute;right:0;top:0;bottom:0;display:flex;align-items:center}
  .gi-v{position:absolute;right:${G.valueR}px;white-space:nowrap;color:#737373;font-size:${G.size}px}
  .gi-qr{position:absolute;right:${G.qrR}px;top:50%;margin-top:${-G.qr / 2}px}
  .gi-c{position:absolute;right:${G.chevR}px;top:50%;margin-top:-7px}
  .gi-sw{position:absolute;right:${G.swR}px;top:50%;margin-top:${-st.swH / 2}px;width:${st.swW}px;height:${st.swH}px;border-radius:${st.swH / 2}px;background:${st.offBg}}
  .gi-sw i{position:absolute;left:2px;top:2px;width:${st.swH - 4}px;height:${st.swH - 4}px;border-radius:50%;background:#fff;box-shadow:0 3px 8px rgba(0,0,0,.15),0 1px 1px rgba(0,0,0,.16)}
  .gi-sw.on{background:${st.green}}.gi-sw.on i{left:auto;right:2px}
  `;
};
// ---------- the other three tabs: 发现 / 通讯录 / 我 ----------
// discover-loop21.png, contacts.png, me.png (iOS 8.0.80 Ron, Android 8.0.79 LLLL, 2026-12-02 12:55; read only). Grouped white
// rows on the #ededed page with the group-info metrics (iOS 55pt rows, 1pt dividers from x 56, 0.5pt group lines, 8pt gaps;
// Android 55.67dp, 0.33dp), a 20pt glyph at x 18 (WeChat's own, cropped: official/<p>/disc-*, me-*), title at x 56.5/57,
// grey value and a 36pt thumbnail with a red dot right of the chevron. 通讯录: 40pt tiles at x 16, 56pt rows, white section
// headers (iOS) or #ededed 32dp bands (Android), the A–Z index on the right. 我: a white profile block (64pt avatar, name,
// 微信号 / ID, QR, 「+ 状态」 pills) instead of a nav bar. The entries each account shows differ (Ron has 朋友圈 turned off in
// 发现 and shows 直播 / 听一听 / 看一看 / 游戏; LLLL shows 朋友圈 and WeChat Out); `groups` overrides the defaults.
const TAB_PAGE = {
  ios: { listTop: 93, rowH: 55, divW: 1, lineW: 0.5, gap: 8, icX: 18, textX: 56.5, chevR: 18, valueR: 38, size: 17, valueSize: 14, valueColor: '#7f7f7f' },
  android: { listTop: 96.33, rowH: 55.67, divW: 0.33, lineW: 0.33, gap: 8, icX: 18, textX: 57, chevR: 18.33, valueR: 37, size: 17, valueSize: 14.5, valueColor: '#7f7f7f' },
};
const DISCOVER_ROWS = {
  ios: [[['moments', '朋友圈']], [['channels', '视频号'], ['live', '直播']], [['scan', '扫一扫'], ['listen', '听一听']], [['kankan', '看一看'], ['search', '搜一搜']], [['nearby', '附近的人']], [['game', '游戏']], [['miniprogram', '小程序']]],
  android: [[['moments', '朋友圈']], [['channels', '视频号']], [['scan', '扫一扫']], [['search', '搜一搜']], [['nearby', '附近的人']], [['miniprogram', '小程序']], [['wechatout', 'WeChat Out']]],
};
const ME_ROWS = {
  ios: [[['service', '服务']], [['fav', '收藏'], ['moments', '朋友圈'], ['works', '作品'], ['sticker', '表情']], [['settings', '设置']]],
  android: [[['pay', '支付与服务']], [['fav', '收藏'], ['moments', '朋友圈'], ['shop', '小店与卡包'], ['sticker', '表情']], [['settings', '设置']]],
};
const CONTACT_ENTRIES = {
  ios: [['newfriend', '新的朋友'], ['group', '群聊'], ['tag', '标签'], ['oa', '公众号'], ['service', '服务号']],
  android: [['newfriend', '新的朋友'], ['chatonly', '仅聊天的朋友'], ['group', '群聊'], ['tag', '标签'], ['oa', '公众号'], ['service', '服务号']],
};
const TAB_CHEV = `<svg width="7" height="13" viewBox="0 0 8 14" style="display:block"><path d="M1.2 1.2 6.8 7l-5.6 5.8" fill="none" stroke="#b2b2b2" stroke-width="1.5"/></svg>`;
function tabRows(groups, prefix, t, P) {
  return groups.map((g) => `<div class="tp-g">${g.map((r0, i) => {
    const r = Array.isArray(r0) ? { key: r0[0], title: r0[1] } : r0;
    const ic = r.key ? offArt(`${prefix}-${r.key}`, t, 24, 24) || `<span style="display:block;width:20px;height:20px;margin:2px;border-radius:5px;background:${hashColor(r.key)}"></span>` : '';
    const thumb = r.thumb ? `<span class="tp-th">${avatarInner(r.thumb, r.title, t)}${r.dot ? '<i class="tp-dot tp-thdot"></i>' : ''}</span>` : '';
    const val = r.value ? `<span class="tp-v">${esc(r.value).replace(/\n/g, '<br>')}</span>${r.dot && !r.thumb ? '<i class="tp-dot tp-vdot"></i>' : ''}` : '';
    return `<div class="tp-row${r.value && r.dot && !r.thumb ? ' tp-hasdot' : ''}" data-sim="${esc(r.simId || `${prefix === 'me' ? 'me' : 'discover'}:${r.key || r.title}`)}"><span class="tp-ic">${ic}</span><span class="tp-t">${esc(r.title)}</span>${thumb}${val}<span class="tp-c">${TAB_CHEV}</span>${i < g.length - 1 ? '<i class="tp-d"></i>' : ''}</div>`;
  }).join('')}</div>`).join('');
}
function tabNav(title, t, dev, scene, right) {
  if (t.platform === 'android') return `<div class="top atop">${statusBar(scene.statusBar, dev, t)}<div class="nav anav"><div class="nav-title">${esc(title)}</div><div class="anav-right"><span class="anav-ic" data-sim="search:open">${icon('search-outlined', 24, t.color.navText)}</span><span class="plus" data-sim="plus:open">${icon('add-outlined', 15, t.color.navText)}</span></div></div></div>`;
  return `<div class="top">${statusBar(scene.statusBar, dev, t)}<div class="nav"><div class="nav-title">${esc(title)}</div>${right ? `<div class="nav-right">${right}</div>` : ''}</div></div>`;
}
function tabBarFor(scene, active, t, dev) {
  return tabbar({ active, labels: scene.tabLabels, badges: { chats: scene.unreadTotal || null, ...(scene.tabBadges || {}) } }, dev, t);
}
function discoverPage(scene, t, dev) {
  const a = t.platform === 'android', P = TAB_PAGE[a ? 'android' : 'ios'];
  const groups = scene.groups || DISCOVER_ROWS[a ? 'android' : 'ios'];
  return `${tabNav(scene.title || '发现', t, dev, scene)}<div class="tp" style="top:${P.listTop}px">${tabRows(groups, 'disc', t, P)}</div>${tabBarFor(scene, 'discover', t, dev)}`;
}
function mePage(scene, t, dev) {
  const a = t.platform === 'android', P = TAB_PAGE[a ? 'android' : 'ios'];
  const groups = scene.groups || ME_ROWS[a ? 'android' : 'ios'];
  const H = a ? { h: 224, avX: 24, avY: 96, nameX: 105, nameTop: 98.5, nameSize: 24, idTop: 139.5, stY: 174.25, stX: 100.5, qrX: 362.2, qrY: 99.7 } : { h: 236, avX: 28, avY: 112, nameX: 112.5, nameTop: 115.5, nameSize: 22, idTop: 151.5, stY: 178, stX: 110, qrX: 376, qrY: 118.5 };
  const id = a ? `ID：${scene.wxid || ''}` : `微信号：${scene.wxid || ''}`;
  const qr = offArt('me-qr', t, 22, 22) || '';
  const st = offArt('me-status', t) || '';
  return `<div class="me-h" style="height:${H.h}px">${statusBar(scene.statusBar, dev, t)}
    <span class="me-av" style="left:${H.avX}px;top:${H.avY}px" data-sim="me:profile">${avatarInner(scene.avatar, scene.name, t)}</span>
    <span class="me-n" style="left:${H.nameX}px;top:${H.nameTop}px;font-size:${H.nameSize}px">${esc(scene.name || '')}</span>
    <span class="me-id" style="left:${H.nameX}px;top:${H.idTop}px">${esc(id)}</span>
    <span class="me-qr" style="left:${H.qrX}px;top:${H.qrY}px">${qr}</span><span class="me-c" style="top:${H.idTop + 3}px">${TAB_CHEV}</span>
    <span class="me-st" style="left:${H.stX}px;top:${H.stY}px">${st}</span></div>
    <div class="tp" style="top:${H.h + P.lineW + P.gap - (a ? 0 : 0.5)}px">${tabRows(groups, 'me', t, P)}</div>${tabBarFor(scene, 'me', t, dev)}`;
}
function contactsPage(scene, t, dev) {
  const a = t.platform === 'android', plat = a ? 'android' : 'ios';
  const entries = (scene.entries || CONTACT_ENTRIES[plat]).map(([k, title]) => ({ tile: offArt(`ct-${k}`, t, 40, 40), title, sim: `contacts:${k}` }));
  const row = (x, last) => `<div class="ct-r" data-sim="${esc(x.sim)}"><span class="ct-av">${x.tile || avatarInner(x.avatar, x.title, t)}</span><span class="ct-t">${esc(x.title)}</span>${last ? '' : '<i class="ct-d"></i>'}</div>`;
  const sections = scene.sections || [];
  const html = `<div class="ct-blk">${entries.map((x, i) => row(x, a ? false : i === entries.length - 1 && false)).join('')}</div>` + sections.map((s) => `<div class="ct-h">${esc(s.title)}</div><div class="ct-blk">${(s.rows || []).map((r, i) => row({ title: r.name, avatar: r.avatar, tile: r.tile ? offArt(`ct-${r.tile}`, t, 40, 40) : null, sim: r.simId || `contact:${r.name}` }, a && i === s.rows.length - 1)).join('')}</div>`).join('');
  const letters = scene.index || (a ? ['↑', '☆', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', '#'] : ['🔍', ...new Set(sections.filter((s) => /^[A-Z#]$/.test(s.title)).map((s) => s.title))]);
  const idx = `<div class="ct-idx">${letters.map((l) => `<span>${l === '🔍' ? `<svg width="8" height="8" viewBox="0 0 10 10" style="display:block"><circle cx="4.2" cy="4.2" r="3.2" fill="none" stroke="#555" stroke-width="1.3"/><path d="m6.6 6.6 2.6 2.6" stroke="#555" stroke-width="1.3"/></svg>` : esc(l)}</span>`).join('')}</div>`;
  const search = a ? '' : `<div class="search"><div class="search-f">${icon('search-outlined', 22, t.color.placeholder)}<span>搜索</span></div></div>`;
  const right = a ? '' : `<span data-sim="contacts:add">${offArt('ct-addfriend', t) || ''}</span>`;
  const nav = a ? tabNav(scene.title || '通讯录', t, dev, scene) : `<div class="top">${statusBar(scene.statusBar, dev, t)}<div class="nav"><div class="nav-title">${esc(scene.title || '通讯录')}</div><div class="nav-right" style="right:15px">${right}</div></div>${search}</div>`;
  return `${nav}<div class="ct" style="top:${a ? 96 : 144}px">${html}</div>${idx}${tabBarFor(scene, 'contacts', t, dev)}`;
}
const TAB_CSS = (t) => {
  const a = t.platform === 'android', P = TAB_PAGE[a ? 'android' : 'ios'];
  return `
  body{background:${t.color.bg}}
  .tp{position:absolute;left:0;right:0}
  .tp-g{background:#fff;box-shadow:0 -${P.lineW}px 0 #e5e5e5,0 ${P.lineW}px 0 #e5e5e5;margin-bottom:${P.gap + 2 * P.lineW}px}
  .tp-row{position:relative;height:${P.rowH}px;display:flex;align-items:center;font-size:${P.size}px;color:${t.color.text}}
  .tp-row+.tp-row{margin-top:${P.divW}px}
  .tp-d{position:absolute;left:${P.textX - 0.5}px;right:0;bottom:${-P.divW}px;height:${P.divW}px;background:#e5e5e5}
  .tp-ic{position:absolute;left:${P.icX - 2}px;top:50%;margin-top:-12px;width:24px;height:24px}
  .tp-t{position:absolute;left:${P.textX}px;white-space:nowrap}
  .tp-c{position:absolute;right:${P.chevR}px;top:50%;margin-top:-6.5px}
  .tp-v{position:absolute;right:${P.valueR - 7.5}px;top:50%;transform:translateY(-50%);text-align:right;font-size:${P.valueSize}px;line-height:${P.valueSize + 3}px;color:${P.valueColor};white-space:nowrap}
  .tp-hasdot .tp-v{right:${P.valueR + 5.5}px}
  .tp-dot{position:absolute;width:8px;height:8px;border-radius:50%;background:${t.color.red}}
  .tp-vdot{right:${P.valueR - 2}px;top:50%;margin-top:-4px}
  .tp-th{position:absolute;right:${P.chevR + 7 + (a ? 10.67 : 10.5)}px;top:50%;margin-top:-18px;width:36px;height:36px}
  .tp-th>*:first-child{width:100%;height:100%;border-radius:3px;overflow:hidden}
  .tp-thdot{right:-4px;top:-4px}
  .me-h{position:relative;background:#fff;box-shadow:0 ${P.lineW}px 0 #d5d5d5}
  .me-av{position:absolute;width:64px;height:64px;border-radius:${a ? 8 : 9}px;overflow:hidden}
  .me-av>*{width:100%!important;height:100%!important}
  .me-n{position:absolute;font-weight:${a ? 600 : 600};color:${t.color.text};white-space:nowrap;line-height:1.2}
  .me-id{position:absolute;font-size:${a ? 16 : 16}px;color:#7f7f7f;white-space:nowrap;line-height:1.2}
  .me-qr,.me-st{position:absolute}
  .me-c{position:absolute;right:${P.chevR}px}
  .ct{position:absolute;left:0;right:0;background:#fff;bottom:0}
  .ct-r{position:relative;height:56px;display:flex;align-items:center}
  .ct-av{position:absolute;left:16px;top:8px;width:40px;height:40px;border-radius:${a ? 4 : 5}px;overflow:hidden}
  .ct-av>*{width:100%!important;height:100%!important}
  .ct-t{position:absolute;left:${a ? 73 : 68.5}px;font-size:17px;color:${t.color.text};white-space:nowrap}
  .ct-d{position:absolute;left:${a ? 73 : 68.5}px;right:0;bottom:0;height:${P.lineW}px;background:#e5e5e5}
  .ct-h{${a ? `height:32px;line-height:32px;background:${t.color.bg};padding-left:16.67px;font-size:13.5px;color:#7f7f7f;box-shadow:0 ${P.lineW}px 0 #d5d5d5;position:relative` : 'height:48px;padding:27px 0 0 16.5px;font-size:14px;color:#7f7f7f'}}
  .ct-idx{position:absolute;right:${a ? 6 : 5.5}px;top:${a ? 225 : 412.5}px;display:flex;flex-direction:column;align-items:center;font-size:${a ? 11.5 : 10}px;line-height:${a ? 18.2 : 15.5}px;font-weight:${a ? 400 : 600};color:${a ? '#555' : '#555'};width:12px}
  .ct-idx>span{display:flex;align-items:center;justify-content:center;height:${a ? 18.2 : 15.5}px}
  `;
};
SCREEN_CSS.discover = TAB_CSS; SCREEN_CSS.me = TAB_CSS; SCREEN_CSS.contacts = TAB_CSS;
// 分享到朋友圈 compose page (share-moments-compose.png iOS + Android, 2026-12-02 12:57-12:58: an article's ··· › 分享到朋友圈,
// then 取消 with nothing posted). White page: 取消 / title / green 发表 (52×32), the 「这一刻的想法...」 field, the shared link as
// a #f7f7f7 card (thumbnail + title), iOS 「·· AI帮写」, then 所在位置 / 提醒谁看 / 谁可以看 (公开) rows between hairlines.
// `link: {title, thumb}`, `text`, `visibility`.
function momentsCompose(scene, t, dev) {
  const a = t.platform === 'android';
  const L = a ? { btnX: 332, btnY: 56, phY: 121.33, cardY: 195.33, cardX: 32, cardR: 32, cardH: 62, th: 50, thX: 6, tX: 64.67, tSize: 14.5, rowsY: 353.33, rowH: 56.33, lineX: 36.67, lineR: 35, icX: 32, txX: 73, chevR: 34, valR: 52.5 }
    : { btnX: 346, btnY: 54, phY: 120.5, cardY: 190, cardX: 34, cardR: 34, cardH: 61, th: 45, thX: 6, tX: 60, tSize: 15, rowsY: 383, rowH: 56, lineX: 32, lineR: 32, icX: 32, txX: 72.5, chevR: 34.5, valR: 61.5 };
  const lk = scene.link || {};
  // 发表文字 (moments-text-compose.png, iOS 8.0.80, loop 24: long-press the 朋友圈 camera, first-time tip, then this): no card —
  // title 「发表文字」, the field with a green caret at x 32, AI帮写 at y 289.5, the rows 61pt higher (first hairline at 322),
  // 发表 grey (#f2f2f2, #b2b2b2 text) until something is typed, and the keyboard (plain block, 301pt). Android not captured.
  const textOnly = !scene.link, dy = textOnly ? -61 : 0;
  if (textOnly) { L.rowsY += dy; }
  const rows = [['location', '所在位置', ''], ['at', '提醒谁看', ''], ['who', '谁可以看', scene.visibility || '公开']];
  const line = (y) => `<i style="position:absolute;left:${L.lineX}px;right:${L.lineR}px;top:${y}px;height:${a ? 0.33 : 0.5}px;background:#e5e5e5"></i>`;
  return `${statusBar(scene.statusBar, dev, t)}
    <div style="position:absolute;left:16.5px;top:${a ? 61 : 59.5}px;font-size:17px;color:${t.color.text}" data-sim="compose:cancel">取消</div>
    <div style="position:absolute;left:0;right:0;top:${a ? 61 : 59.5}px;text-align:center;font-size:17px;font-weight:500;color:${t.color.text}">${esc(scene.title || '分享到朋友圈')}</div>
    <div data-sim="compose:post" style="position:absolute;left:${L.btnX}px;top:${L.btnY}px;width:52px;height:32px;border-radius:${a ? 6 : 5}px;background:${textOnly && !scene.text ? '#f2f2f2' : '#07c160'};color:${textOnly && !scene.text ? '#b2b2b2' : '#fff'};font-size:16px;font-weight:500;display:flex;align-items:center;justify-content:center">发表</div>
    ${textOnly ? `<div data-sim="compose:text" style="position:absolute;left:32px;right:33px;top:117px;font-size:17px;line-height:22px;color:${t.color.text}">${esc(scene.text || '')}${scene.keyboard !== false ? '<i style="display:inline-block;width:2px;height:22px;vertical-align:top;background:#07c160"></i>' : ''}</div>`
    : `<div data-sim="compose:text" style="position:absolute;left:33px;right:33px;top:${L.phY - 2.5}px;font-size:17px;line-height:21px;color:${scene.text ? t.color.text : '#b2b2b2'}">${esc(scene.text || '这一刻的想法...')}</div>
    <div style="position:absolute;left:${L.cardX}px;right:${L.cardR}px;top:${L.cardY}px;height:${L.cardH}px;background:#f7f7f7;border-radius:${a ? 2 : 3}px">
      <span style="position:absolute;left:${L.thX}px;top:${(L.cardH - L.th) / 2}px;width:${L.th}px;height:${L.th}px;overflow:hidden">${lk.thumb ? avatarInner(lk.thumb, lk.title, t) : ''}</span>
      <span style="position:absolute;left:${L.tX}px;right:10px;top:50%;transform:translateY(-50%);font-size:${L.tSize}px;line-height:${L.tSize + 5}px;color:${t.color.text};overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical">${esc(lk.title || '')}</span></div>`}
    ${a ? '' : `<div style="position:absolute;left:318.5px;top:${347 + dy}px">${offArt('mc-aiwrite', t) || ''}</div>`}${textOnly && scene.keyboard !== false ? `<div class="kb" style="position:absolute;left:0;right:0;bottom:0;height:${a ? 290 : 301}px;background:#d0d3d9"></div>` : ''}
    ${rows.map(([k, title, v], i) => `${line(L.rowsY + i * L.rowH)}<div data-sim="compose:${k}" style="position:absolute;left:0;right:0;top:${L.rowsY + i * L.rowH}px;height:${L.rowH}px">
      <span style="position:absolute;left:${L.icX}px;top:50%;margin-top:-12px">${offArt('mc-' + k, t, 24, 24) || ''}</span>
      <span style="position:absolute;left:${L.txX}px;top:50%;transform:translateY(-50%);font-size:17px;color:${t.color.text}">${esc(title)}</span>
      ${v ? `<span style="position:absolute;right:${L.valR}px;top:50%;transform:translateY(-50%);font-size:17px;color:${t.color.text}">${esc(v)}</span>` : ''}
      <span style="position:absolute;right:${L.chevR}px;top:50%;margin-top:-6.5px">${TAB_CHEV}</span></div>`).join('')}${line(L.rowsY + 3 * L.rowH)}
    ${a ? '<div class="gesture"></div>' : ''}`;
}
SCREEN_CSS['moments-compose'] = () => 'body{background:#fff}';
// 搜索 page (search-empty / search-results.png, iOS 8.0.80 + Android 8.0.79, 2026-12-02 12:31, opened from the chat-list
// search, typed 「测试班」, nothing tapped). Back chevron, a #f2f2f2 field (x 40 → right 16 iOS / 16 Android, y 58–106, radius
// 8 / 10) with magnifier, 17pt placeholder 「搜索本地或网络结果」 and mic, or the query + green caret + ⓧ. Empty: 「最近在搜」
// (+ trash; Android also 「展开 ⌄ |」) and a two-column grid of recent queries with clocks, then WeChat's AI pill above the
// keyboard (iOS 「按住提问 找人或发消息」, Android green 「按住 说出你的问题」). With a query: one section per kind of local hit
// (`sections: [{title: '群聊', rows: [{name, avatar, count}]}]`, the query part green), an 8pt band, 「搜索网络结果」 with
// 搜一搜's mark and ··· , then suggestion rows (`suggestions`, the query prefix green; iOS fills the page, Android shows the
// first only, grey below). Glyphs and pills are crops (official/<p>/search-*). The keyboard is a plain block (`keyboard`).
const SEARCH = {
  ios: { s: 2, ph: '#a9a9a9', label: '#b2b2b2', recent: '#737373', grey: '#737373', hl: '#06ae56', radius: 8, fieldR: 16, textX: 78, size: 17,
    back: [28, 141], mag: [100, 144], mic: [728, 143], clear: [741, 145], labelY: 148.5, labelSize: 15, trash: [758, 279], recentY: 179, recentPitch: 32, recentSize: 15.5,
    clockX: [33, 427], clockDY: -14.5, recentX: [36.5, 233.5], pill: [110, 1012], hdrY: 142.3, hdrSize: 14, groupTop: 159, rowH: 63.5, av: 40, avX: 16, nameX: 68.5,
    band: 8.5, webH: 39.5, web: [35, -14.5], webX: 46.5, webSize: 14, webDY: 2.5, dots: [744, -19.5], sugH: 48, sug: [33, -18], sugX: 46.5, chev: [777, -13], lineX: 16, line: 0.5, fillGrey: false, kb: 301, caret: '#07c160' },
  android: { s: 3, ph: '#a9a9a9', label: '#b2b2b2', recent: '#737373', grey: '#737373', hl: '#06ae56', radius: 10, fieldR: 16, textX: 77.5, size: 17,
    back: [46, 214], mag: [152, 218], mic: [1066, 216], clear: [1056, 216], labelY: 151.8, labelSize: 15.5, trash: [1096, 430], expand: [876, 430], recentY: 184, recentPitch: 32, recentSize: 15.5,
    clockX: [49, 619], clockDY: -22, recentX: [36.67, 226.67], pill: [228, 1466], hdrY: 138.2, hdrSize: 14.5, groupTop: 156, rowH: 64, av: 40, avX: 16, nameX: 71.67,
    band: 8, webH: 40, web: [52, -26], webX: 48.7, webSize: 14.5, webDY: 1.8, dots: [1088, -16], sugH: 48, sug: [54, -29], sugX: 49, chev: [1118, -24], lineX: 0, line: 0.33, fillGrey: true, kb: 447.33, caret: '#07c160' },
};
function searchPage(scene, t, dev) {
  const a = t.platform === 'android', L = SEARCH[a ? 'android' : 'ios'];
  const art = (key, x, y) => { const im = offArt('search-' + key, t); return im ? `<span style="position:absolute;left:${x / L.s}px;top:${y / L.s}px">${im}</span>` : ''; };
  const artY = (key, xpx, yc, dy) => art(key, xpx, (yc + dy / L.s) * L.s); // dy in px from the row centre
  const q = scene.query || '';
  // the query in green where it occurs; else (a suggestion) the longest common prefix with it, e.g. 「测试」版小微 for 测试班
  const hl = (text) => { const s = String(text); let i = q ? s.indexOf(q) : -1, n = q.length; if (i < 0) { i = 0; n = 0; while (n < q.length && s[n] === q[n]) n++; }
    return n ? `${esc(s.slice(0, i))}<b style="font-weight:inherit;color:${L.hl}">${esc(s.slice(i, i + n))}</b>${esc(s.slice(i + n))}` : esc(s); };
  const txt = (x, yc, size, color, html, extra = '') => `<span style="position:absolute;left:${x}px;top:${yc}px;transform:translateY(-50%);font-size:${size}px;line-height:${size + 4}px;color:${color};white-space:nowrap;${extra}">${html}</span>`;
  const line = (y, x = L.lineX) => `<i style="position:absolute;left:${x}px;right:0;top:${y}px;height:${L.line}px;background:#e5e5e5"></i>`;
  let body = '';
  const field = `<div style="position:absolute;left:40px;right:${L.fieldR}px;top:58px;height:48px;border-radius:${L.radius}px;background:#f2f2f2" data-sim="search:field"></div>
    ${art('back', ...L.back).replace('<span ', '<span data-sim="nav:back" ')}${art('mag', ...L.mag)}
    ${q ? `${txt(L.textX, 82, L.size, t.color.text, `${esc(q)}<i style="display:inline-block;width:${a ? 1.33 : 1.5}px;height:${a ? 22 : 21}px;margin-left:1px;vertical-align:-4px;background:${L.caret}"></i>`)}${art('clear', ...L.clear).replace('<span ', '<span data-sim="search:clear" ')}`
      : `${a ? `<i style="position:absolute;left:${L.textX - 18.6}px;top:70.7px;width:1.33px;height:22.3px;background:${L.caret}"></i>` : ''}${txt(L.textX, 82, L.size, L.ph, '搜索本地或网络结果')}${art('mic', ...L.mic)}`}`;
  if (!q) {
    const recent = scene.recent || [];
    body += txt(a ? 17 : 16.5, L.labelY, L.labelSize, L.label, '最近在搜') + (recent.length ? art('trash', ...L.trash) : '');
    if (a && recent.length) body += `<i style="position:absolute;left:351px;top:146px;width:.67px;height:12px;background:#e0e0e0"></i>${recent.length > 6 || scene.recentMore ? art('expand', ...L.expand) : ''}`; // 「展开 ⌄」 when there are more than six
    body += recent.slice(0, 6).map((r, i) => {
      const col = i % 2, yc = L.recentY + Math.floor(i / 2) * L.recentPitch;
      return `${artY('clock', L.clockX[col], yc, L.clockDY)}<span data-sim="search:recent:${i}">${txt(L.recentX[col], yc, L.recentSize, L.recent, esc(r))}</span>`;
    }).join('');
    if (scene.aiPill !== false) body += art('ai-pill', ...L.pill);
  } else {
    let y = L.groupTop - L.line - (a ? 0 : 0);
    const secs = scene.sections || [];
    body += secs.map((sec) => {
      const head = txt(a ? 16.67 : 16.5, y - (L.groupTop - L.hdrY), L.hdrSize, L.grey, esc(sec.title)) + line(y - L.line, a ? 12.33 : 16);
      const rows = (sec.rows || []).map((r, i) => {
        const top = y + i * L.rowH;
        return `<div data-sim="search:open:${esc(r.name)}" style="position:absolute;left:0;right:0;top:${top}px;height:${L.rowH}px"><span style="position:absolute;left:${L.avX}px;top:${(L.rowH - L.av) / 2}px;width:${L.av}px;height:${L.av}px;border-radius:${a ? 4 : 4}px;overflow:hidden">${avatarInner(r.avatar, r.name, t)}</span>${txt(L.nameX, L.rowH / 2, 17, t.color.text, hl(r.name) + (r.count ? `${a ? '' : ' '}(${r.count})` : ''))}</div>`;
      }).join('');
      y += (sec.rows || []).length * L.rowH;
      return head + rows;
    }).join('');
    if (secs.length) { body += line(y - L.line, a ? 0 : 16) + `<i style="position:absolute;left:0;right:0;top:${y}px;height:${L.band}px;background:#ededed"></i>`; y += L.band; }
    const wc = y + L.webH / 2;
    body += artY('web', L.web[0], wc, L.web[1]) + txt(L.webX, wc + L.webDY, L.webSize, L.grey, '搜索网络结果') + artY('dots', L.dots[0], wc, L.dots[1]);
    y += L.webH; body += line(y - (a ? 0 : L.line), a ? 12.33 : 16);
    const sugs = scene.suggestions || [q];
    body += sugs.map((sg, i) => {
      const top = y + i * L.sugH, yc = top + L.sugH / 2;
      return `<div data-sim="search:web:${i}" style="position:absolute;left:0;right:0;top:${top}px;height:${L.sugH}px"></div>${artY('sug', L.sug[0], yc, L.sug[1])}${txt(L.sugX, yc, 17, t.color.text, hl(sg))}${artY('chev', L.chev[0], yc, L.chev[1])}${i < sugs.length - 1 || !a ? line(top + L.sugH - L.line) : ''}`;
    }).join('');
    y += sugs.length * L.sugH;
    if (L.fillGrey) body += `<i style="position:absolute;left:0;right:0;top:${y}px;bottom:0;background:#ededed"></i>`;
  }
  const kb = scene.keyboard === false ? '' : `<div style="position:absolute;left:0;right:0;bottom:0;height:${typeof scene.keyboard === 'number' ? scene.keyboard : L.kb}px;background:${a ? '#e3e5ea' : '#d1d4d9'};z-index:3"></div>`;
  return `${statusBar(scene.statusBar, dev, t)}${field}${body}${kb}${a ? '<div class="gesture" style="z-index:4"></div>' : ''}`;
}
SCREEN_CSS.search = () => 'body{background:#fff}';
// 公众号 article page (article-page.png, iOS 8.0.80 荆楚网 / Android 8.0.79 36氪, 2026-12-02 12:57–12:58, read only): white
// nav with only ‹ and ···, the article itself (`content`: an image or HTML, the account's page), and WeChat's bottom bar
// under a hairline: round logo, account name + verified mark (iOS red V, Android blue check), iOS 「+关注」 when not followed,
// then 赞 / 分享 / 推荐 / 留言 with their counts (iOS shows 「写留言」 when `comments` is a label). Glyphs: official/<p>/article-*.
// `account: {name, avatar, verified, followed}`, `counts: [like, share, recommend, comments]`.
const ARTICLE = {
  ios: { s: 2, back: [28, 118], more: [748, 128], barTop: 806, line: 0.5, logo: 32, logoX: 20, logoY: 820, nameX: 60.5, nameY: 834.5, nameSize: 16.5, nameWeight: 600, vGap: 1, followGap: 10.5,
    icons: [[470, 1628], [556, 1630], [641, 1632], [727, 1633]], cx: [245.3, 288.5, 331, 374.5], countY: 843, countSize: 13.5 },
  android: { s: 3, back: [40, 186], more: [1084, 205], barTop: 810.33, line: 0.33, logo: 32, logoX: 19.67, logoY: 824, nameX: 60.7, nameY: 839.3, nameSize: 16, nameWeight: 500, vGap: 2.3, followGap: 10,
    icons: [[666, 2458], [794, 2461], [922, 2464], [1050, 2465]], cx: [232.2, 274.8, 317.7, 360.3], countY: 851.7, countSize: 13.5 },
};
function articlePage(scene, t, dev) {
  const a = t.platform === 'android', L = ARTICLE[a ? 'android' : 'ios'];
  const art = (key, x, y, simId) => { const im = offArt('article-' + key, t); return im ? `<span${simId ? ` data-sim="${simId}"` : ''} style="position:absolute;left:${x / L.s}px;top:${y / L.s}px">${im}</span>` : ''; };
  const acc = scene.account || {};
  const top = dev.statusBar + t.nav.height;
  const c = scene.content;
  const body = typeof c === 'string' && /^\s*</.test(c) ? c : c ? avatarInner(c, scene.title, t) : '';
  const counts = scene.counts || [];
  const keys = ['like', 'share', 'heart', 'comment'];
  return `${statusBar(scene.statusBar, dev, t)}${art('back', ...L.back, 'nav:back')}${art('more', ...L.more, 'nav:more')}
    <div class="ar-body" style="top:${top}px;height:${L.barTop - top}px">${body}</div>
    <div style="position:absolute;left:0;right:0;top:${L.barTop}px;bottom:0;background:#fff;box-shadow:0 -${L.line}px 0 #e5e5e5"></div>
    <span data-sim="article:profile" style="position:absolute;left:${L.logoX}px;top:${L.logoY}px;width:${L.logo}px;height:${L.logo}px;border-radius:50%;overflow:hidden">${avatarInner(acc.avatar ?? 'auto', acc.name, t)}</span>
    <span style="position:absolute;left:${L.nameX}px;top:${L.nameY}px;transform:translateY(-50%);display:flex;align-items:center;white-space:nowrap"><span style="font-size:${L.nameSize}px;font-weight:${L.nameWeight};color:${t.color.text}">${esc(acc.name || '')}</span>${acc.verified !== false ? `<span style="margin-left:${L.vGap}px">${offArt('article-verified', t) || ''}</span>` : ''}${!a && acc.followed === false ? `<span data-sim="article:follow" style="margin-left:${L.followGap}px">${offArt('article-follow', t) || ''}</span>` : ''}</span>
    ${keys.map((k, i) => `${art(k, ...L.icons[i], `article:${k}`)}<span style="position:absolute;left:${L.cx[i] - 40}px;width:80px;top:${L.countY}px;transform:translateY(-50%);text-align:center;font-size:${L.countSize}px;color:${t.color.text};white-space:nowrap">${esc(counts[i] ?? '')}</span>`).join('')}
    ${a ? '<div class="gesture" style="z-index:4"></div>' : ''}`;
}
SCREEN_CSS.article = () => 'body{background:#fff}.ar-body{position:absolute;left:0;right:0;overflow:hidden}.ar-body>*{width:100%!important;height:100%!important}';
// 朋友圈 feed (moments-feed*.png, Android 8.0.79, 2026-12-02 12:56 + 13:22: 发现 › 朋友圈, scrolled only, nothing tapped).
// Top of the feed: the cover picture (0–360dp) with white ‹ and camera, the user's name (white, 22px) left of a 68dp
// avatar that hangs over the cover's edge; the first post starts at 422dp. Scrolled (`top` set): a grey nav with
// 「朋友圈」, posts from `top` (may be negative to show the end of a post). Each post, below a full-width hairline:
// 40dp avatar at (20, +12.3), the name in #5b6a92 and the text (17px, 21.67 pitch) at x 71, then pictures (one: 150×200
// portrait or 200×150 landscape; several: 99dp cells, 3dp gaps, three a row, four as 2×2), or a link / music card
// (#f7f7f7, 56.7dp, 50dp thumbnail), then 「3天前」 (+ blue location) beside the ·· box, then the like / comment box.
// `posts: [{name, avatar, text, images: [img], orient, link: {title, thumb}, time, location, likes: [names], comments: [{name, text}]}]`.
const MOMENTS = { coverH: 360, firstTop: 422.33, av: 40, avX: 20, avY: 12.33, x: 71, nameC: 23.5, text1C: 49.67, pitch: 21.67, mediaGap: 21.67, emojiName: 8.67,
  cell: 99, gap: 3, cardH: 56.67, dotsW: 32, dotsH: 20, dotsX: 354, boxX: 70, boxR: 14, rowH: 32, afterMedia: { pics: 12, single: 8, card: 10.5, text: 9 } };
// iOS 8.0.80 (moments-feed / moments-feed-scrolled / moments-like-menu.png, loop 24): 378pt cover, 43pt avatars at x19.5,
// 17pt text from x73 at a 22.75pt pitch, 86pt grid cells 5pt apart from x72.5, a single image 180pt on its long side, an
// 18pt ·· box at x361, 14.5pt above the avatar to the 0.5pt hairline; the empty cover reads 「轻触设置相册封面」.
const MOMENTS_IOS = { ...MOMENTS, font: 17, nameFont: 17.5, coverH: 378, firstTop: 428.5, av: 43, avX: 19.5, avY: 14.5, x: 73, nameC: 26.5, text1C: 52.5, pitch: 22.75, mediaGap: 21, emojiName: 0,
  cell: 86, gap: 5, gridX: 72.5, single: 180, dotsW: 32, dotsH: 18, dotsX: 347, timeX: 73, fullGap: 29, fullAfter: 20, afterMedia: { pics: 8, single: 8, card: 10.5, text: 9 }, endPad: 18.5 };
function momentsPage(scene, t, dev) {
  const IOS = t.platform !== 'android';
  const M = IOS ? MOMENTS_IOS : MOMENTS, posts = scene.posts || [], W = dev.width, dotsX = W - 400 + M.dotsX;
  const backSvg = (c) => `<svg width="13" height="20" viewBox="0 0 13 20"><path d="M10 2 2.5 10 10 18" fill="none" stroke="${c}" stroke-width="1.8"/></svg>`;
  const camSvg = (c) => `<svg width="24" height="20" viewBox="0 0 24 20"><path d="M2 5h5l2-3h6l2 3h5v13H2z" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/><circle cx="12" cy="11" r="3.6" fill="none" stroke="${c}" stroke-width="1.6"/></svg>`;
  const cover = scene.top == null;
  let y = cover ? M.firstTop : scene.top;
  const abs = (x, top, w, h, inner, extra = '') => `<div style="position:absolute;left:${x}px;top:${top}px;width:${w}px;height:${h}px;${extra}">${inner}</div>`;
  const txt = (x, yc, size, color, html, extra = '') => `<span style="position:absolute;left:${x}px;top:${yc}px;transform:translateY(-50%);font-size:${size}px;line-height:${size + 5}px;color:${color};white-space:nowrap;${extra}">${html}</span>`;
  const out = [];
  let menuHTML = '';
  posts.forEach((p, pi) => {
    const S = y;
    if (!(cover && pi === 0)) out.push(`<i style="position:absolute;left:0;right:0;top:${S}px;height:.33px;background:#e5e5e5"></i>`);
    out.push(`<span data-sim="moments:profile:${pi}" style="position:absolute;left:${M.avX}px;top:${S + M.avY}px;width:${M.av}px;height:${M.av}px;border-radius:4px;overflow:hidden">${avatarInner(p.avatar, p.name, t)}</span>`);
    out.push(txt(M.x, S + M.nameC, M.nameFont || 17, IOS ? '#576b95' : '#5b6a92', esc(p.name || ''), IOS ? 'font-weight:500' : ''));
    const lines = p.text ? String(p.text).split('\n') : [];
    const t1 = S + M.text1C + (/\p{Extended_Pictographic}/u.test(p.name || '') ? M.emojiName : 0); // an emoji makes the name line taller
    lines.forEach((l, i) => out.push(txt(M.x, t1 + i * M.pitch, M.font || 17, t.color.text, esc(l))));
    let lastC = lines.length ? t1 + (lines.length - 1) * M.pitch : S + M.nameC;
    // `full: true`: the 「全文」 link under a folded text (iOS measured; Android drawn the same way)
    if (p.full) { lastC += M.fullGap || 29; out.push(txt(M.x, lastC, 17, '#576b95', '全文').replace('<span ', `<span data-sim="moments:full:${pi}" `)); }
    const mGap = p.full && M.fullAfter != null ? M.fullAfter - 1 : M.mediaGap;
    let mb, kind = 'text';
    const imgs = p.images || [];
    if (imgs.length === 1) {
      const land = p.orient === 'landscape', L = M.single || 200, w = land ? L : L * 0.75, h = land ? L * 0.75 : L, top = lastC + mGap;
      out.push(abs(M.gridX || 70, top, w, h, avatarInner(imgs[0], '', t), 'overflow:hidden').replace('<div ', `<div data-sim="moments:image:${pi}:0" `)); mb = top + h; kind = 'single';
    } else if (imgs.length) {
      const per = imgs.length === 4 ? 2 : 3, top = lastC + mGap + 1;
      imgs.slice(0, 9).forEach((im, i) => out.push(abs((M.gridX || M.x) + (i % per) * (M.cell + M.gap), top + Math.floor(i / per) * (M.cell + M.gap), M.cell, M.cell, avatarInner(im, '', t), 'overflow:hidden').replace('<div ', `<div data-sim="moments:image:${pi}:${i}" `)));
      mb = top + Math.ceil(Math.min(imgs.length, 9) / per) * (M.cell + M.gap) - M.gap; kind = 'pics';
    } else if (p.link) {
      const top = lastC + 24.33;
      out.push(`<div data-sim="moments:link:${pi}" style="position:absolute;left:${M.boxX}px;right:${M.boxR}px;top:${top}px;height:${M.cardH}px;background:#f7f7f7;border-radius:4px">
        <span style="position:absolute;left:6px;top:3.33px;width:50px;height:50px;overflow:hidden">${avatarInner(p.link.thumb, p.link.title, t)}</span>
        ${txt(64, M.cardH / 2, 15, t.color.text, esc(p.link.title || ''), 'right:10px;overflow:hidden;text-overflow:ellipsis')}</div>`);
      mb = top + M.cardH; kind = 'card';
    } else mb = lastC + 11;
    const dt = mb + M.afterMedia[kind], dc = dt + M.dotsH / 2;
    out.push(txt(M.timeX || 70.67, dc, 14, '#b2b2b2', `${esc(p.time || '')}${p.location ? `<span style="color:#5b6a92;margin-left:10px">${esc(p.location)}</span>` : ''}`, `max-width:${dotsX - 82}px;overflow:hidden;text-overflow:ellipsis`));
    out.push(`<span data-sim="moments:more:${pi}" style="position:absolute;left:${dotsX}px;top:${dt}px">${offArt('moments-dots', t) || `<span style="display:flex;gap:4px;align-items:center;justify-content:center;width:${M.dotsW}px;height:${M.dotsH}px;border-radius:4px;background:#f7f7f7"><i style="width:4px;height:4px;border-radius:50%;background:#5b6a92"></i><i style="width:4px;height:4px;border-radius:50%;background:#5b6a92"></i></span>`}</span>`);
    // `menu: <post index>`: the ·· popup (moments-like-menu.png, Android 8.0.79, loop 23; closed by a tap elsewhere): a #4c4c4c
    // 192.7×40 box ending 4dp left of the ·· and centred on it, ♡ 赞 | ▭ 评论 in white 17dp, a #7e7e7e divider
    if (scene.menu === pi) {
      const mw = IOS ? 180 : 192.67, ml = dotsX - (IOS ? 8 : 4) - mw, heart = '<svg width="18" height="16" viewBox="0 0 18 16" style="display:block"><path d="M9 14.8S1.2 10 1.2 5.2A3.9 3.9 0 0 1 9 3.6a3.9 3.9 0 0 1 7.8 1.6C16.8 10 9 14.8 9 14.8z" fill="none" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/></svg>', bub = '<svg width="18" height="17" viewBox="0 0 18 17" style="display:block"><path d="M1.2 1.2h15.6v10.6H7.4L4.2 15.2v-3.4h-3z" fill="none" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>';
      // iOS: a #4b5154 180×39 box ending 8pt left of the ··, ♡ at 28 and 赞 at 50.5, a #363d40 divider at 89.5, 评论 at 133.5, 15pt
      if (IOS) menuHTML = `<div data-sim="moments:menu:close" style="position:absolute;inset:0;z-index:4"></div><div style="position:absolute;z-index:4;left:${ml}px;top:${dc - 19.5}px;width:${mw}px;height:39px;border-radius:4px;background:#4b5154;color:#fff;font-size:15px">
        <span data-sim="moments:like:${pi}" style="position:absolute;left:0;top:0;width:89.5px;height:39px"><span style="position:absolute;left:28px;top:12px">${heart.replace('width="18" height="16"', 'width="16" height="15"')}</span><span style="position:absolute;left:50.5px;top:0;line-height:39px">${esc(p.liked ? '取消' : '赞')}</span></span>
        <i style="position:absolute;left:89.5px;top:7.5px;width:.5px;height:24px;background:#363d40"></i>
        <span data-sim="moments:comment:${pi}" style="position:absolute;left:90px;top:0;width:90px;height:39px"><span style="position:absolute;left:21px;top:11.5px">${bub.replace('width="18" height="17"', 'width="16" height="15"')}</span><span style="position:absolute;left:43.5px;top:0;line-height:39px">评论</span></span></div>`;
      else menuHTML = `<div data-sim="moments:menu:close" style="position:absolute;inset:0;z-index:4"></div><div style="position:absolute;z-index:4;left:${ml}px;top:${dc - 20}px;width:${mw}px;height:40px;border-radius:4px;background:#4c4c4c;color:#fff;font-size:16px">
        <span data-sim="moments:like:${pi}" style="position:absolute;left:0;top:0;width:96px;height:40px"><span style="position:absolute;left:31px;top:12px">${heart}</span><span style="position:absolute;left:53px;top:0;line-height:40px">${esc(p.liked ? '取消' : '赞')}</span></span>
        <i style="position:absolute;left:96px;top:6px;width:.67px;height:28px;background:#7e7e7e"></i>
        <span data-sim="moments:comment:${pi}" style="position:absolute;left:96.67px;top:0;width:96px;height:40px"><span style="position:absolute;left:23px;top:12px">${bub}</span><span style="position:absolute;left:45.3px;top:0;line-height:40px">评论</span></span></div>`;
    }
    let end = dt + M.dotsH + (M.endPad || 12);
    const likes = p.likes || [], cms = p.comments || [];
    if (likes.length || cms.length) {
      const bt = dt + M.dotsH + 8; let h = 0, rows = '';
      if (likes.length) { rows += `<span style="position:absolute;left:9px;top:8.33px">${offArt('moments-heart', t) || '♡'}</span>${txt(34, M.rowH / 2, 15.5, '#5b6a92', esc(likes.join('，')), 'right:10px;overflow:hidden;text-overflow:ellipsis')}`; h = M.rowH; }
      if (likes.length && cms.length) { rows += `<i style="position:absolute;left:0;right:0;top:${h}px;height:.33px;background:#e5e5e5"></i>`; h += 3; }
      cms.forEach((c, i) => { rows += txt(8, h + 5 + 11 + i * 22, 15.5, t.color.text, `<b style="font-weight:inherit;color:#5b6a92">${esc(c.name)}</b>${c.to ? `回复<b style="font-weight:inherit;color:#5b6a92">${esc(c.to)}</b>` : ''}: ${esc(c.text)}`, 'right:10px;overflow:hidden;text-overflow:ellipsis'); });
      if (cms.length) h += 10 + cms.length * 22;
      out.push(`<div style="position:absolute;left:${M.boxX}px;right:${M.boxR}px;top:${bt}px;height:${h}px;background:#f7f7f7;border-radius:4px">${rows}</div>`);
      end = bt + h + 16;
    }
    y = end;
  });
  const me = scene.me || {};
  const head = cover
    ? `<div data-sim="moments:cover" style="position:absolute;left:0;right:0;top:0;height:${M.coverH}px;overflow:hidden;background:${IOS ? '#444' : '#3a3f4a'}">${scene.cover ? avatarInner(scene.cover, '', t) : IOS ? '<span style="position:absolute;left:0;right:0;top:192px;transform:translateY(-50%);text-align:center;font-size:15px;color:#222">轻触设置相册封面</span>' : ''}</div>
      ${IOS ? txt(0, 357, 20, '#fff', esc(me.name || ''), `left:auto;right:${W - 323}px;transform:translateY(-50%);font-weight:500`) : txt(0, 329.3, 22, '#fff', esc(me.name || ''), `left:auto;right:${W - 303}px;transform:translateY(-50%)`)}
      <span data-sim="moments:me" style="position:absolute;left:${IOS ? W - 82 : W - 84}px;top:${IOS ? 329 : 315}px;width:${IOS ? 70 : 68}px;height:${IOS ? 70 : 68}px;border-radius:6px;overflow:hidden">${avatarInner(me.avatar, me.name, t)}</span>
      <span data-sim="nav:back" style="position:absolute;left:13px;top:61.67px">${offArt('moments-back-w', t) || backSvg('#fff')}</span>
      <span data-sim="moments:camera" style="position:absolute;left:${W - 40}px;top:62px">${offArt('moments-camera-w', t) || camSvg('#fff')}</span>`
    : `<div style="position:absolute;left:0;right:0;top:0;height:${dev.statusBar + t.nav.height}px;background:${IOS ? '#efefef;border-bottom:.5px solid #e5e5e5;box-sizing:border-box' : '#e8e7e6'};z-index:5">
        <span data-sim="nav:back" style="position:absolute;left:13px;top:61.67px">${offArt('moments-back', t) || backSvg('#191919')}</span>
        <span style="position:absolute;left:0;right:0;top:71.5px;transform:translateY(-50%);text-align:center;font-size:17px;font-weight:500;color:${t.color.text}">${esc(scene.title || '朋友圈')}</span>
        <span data-sim="moments:camera" style="position:absolute;left:${W - 40}px;top:62px">${offArt('moments-camera', t) || camSvg('#191919')}</span></div>`;
  return `${head}${out.join('')}${menuHTML}<div style="position:absolute;left:0;top:0;right:0;z-index:6">${statusBar({ ...(scene.statusBar || {}), dark: cover || scene.statusBar?.dark }, dev, t)}</div>${t.platform === 'android' ? '<div class="gesture" style="z-index:7"></div>' : ''}`;
}
SCREEN_CSS.moments = () => 'body{background:#fff;overflow:hidden}';
// 「聊天记录」 page (a 合并转发 card tapped; merged-record-page.png, Android 8.0.79 and iOS 8.0.80, 2026-12-02): white page, nav
// title over the date, one item per forwarded message — the sender's avatar (only when the sender changes), grey name with
// the time right, the message drawn as in a chat on a #f7f7f7 ground without a tail, and a hairline under each item.
function chatRecord(scene, t, dev) {
  const A = t.platform === 'android';
  const G = A ? { av: 40, avTop: 15.67, nameTop: 12.3, cardTop: 31.3, after: 12, sepTop: 20, right: 16 } : { av: 36, avTop: 14.5, nameTop: 11.5, cardTop: 32, after: 14.5, sepTop: 13.5, right: 16 };
  let prev = null;
  const items = (scene.items || []).map((it, i) => {
    const showAv = it.sender !== prev; prev = it.sender;
    const m = { ...(it.message || {}), from: 'them' };
    return `<div class="crp-i"${sim(it)}>${showAv ? `<span class="crp-av">${avatarInner(it.avatar, it.sender, t)}</span>` : ''}<div class="crp-h"><span class="crp-n">${esc(it.sender || '')}</span><span class="crp-t">${esc(it.time || '')}</span></div><div class="crp-m">${XCARD_TYPES.has(m.type) ? xcard(m, t, '', false) : `<div class="crp-tx">${esc(m.text || '')}</div>`}</div><i class="crp-sep"></i></div>`;
  }).join('');
  return `${innerNav({ title: scene.title || '聊天记录', subtitle: scene.date || '', right: ['more'], bg: '#fff', sb: scene.statusBar }, t, dev)}
    <div class="crp" style="top:${dev.statusBar + t.nav.height}px">${items}</div>${A ? '<div class="gesture"></div>' : ''}`;
}
SCREEN_CSS['chat-record'] = (t) => {
  // .crp-tx: a plain text item (assumed: not captured; drawn as 17px text)
  const A = t.platform === 'android';
  return `${xcardCss(t)}
  body{background:#fff}
  .back{position:absolute;left:16px;top:0;height:100%;display:flex;align-items:center}
  .nav-right2{position:absolute;right:${A ? 10 : 8}px;top:0;height:100%;display:flex;align-items:center}
  .nav.inner{justify-content:center}
  .nt2{display:flex;flex-direction:column;align-items:center}.nt2-t{line-height:${A ? 23 : 22}px;${A ? 'font-size:17px' : ''}}.nt2-s{font-size:${A ? 12 : 10.7}px;line-height:${A ? 18 : 14}px;color:${A ? '#7f7f7f' : '#7f7f7f'};font-weight:400}
  .crp{position:absolute;left:0;right:0;bottom:0;overflow:hidden;padding-top:${A ? 0 : 1}px}
  .crp-i{position:relative;padding:${A ? 14.6 : 13.5}px 16px 0 64px}.crp-i:first-child{padding-top:${A ? 15.3 : 11.5}px}
  .crp-av{position:absolute;left:16px;top:${A ? 15.7 : 14.5}px;width:${A ? 40 : 36}px;height:${A ? 40 : 36}px;border-radius:4px;overflow:hidden}
  .crp-h{display:flex;justify-content:space-between;height:${A ? 18 : 16}px;line-height:${A ? 18 : 16}px;font-size:${A ? 13 : 13}px;color:#7f7f7f}
  .crp-m{margin-top:${A ? -0.6 : 4}px;padding-bottom:${A ? 14.33 : 15}px}
  .crp-m .bubble.xc{background:#f7f7f7}.crp-tx{font-size:17px;line-height:24px;color:#1a1a1a}
  .crp-sep{position:absolute;left:64px;right:16px;bottom:0;height:1px;background:#e5e5e5;transform:scaleY(${A ? 0.34 : 0.5});transform-origin:bottom}
  ${A ? '.crp-m .x-card{height:86.7px}.crp-m .xk-av{width:40px;height:40px;margin-top:.7px}' : ''}`;
};
const SCREENS = { channels: channelsPage, 'group-notice-edit': groupNoticeEdit, 'group-create': groupCreate, f2f: f2fPage, 'folded-chats': foldedChats, 'chat-record': chatRecord, moments: momentsPage, article: articlePage, search: searchPage, discover: discoverPage, 'moments-compose': momentsCompose, me: mePage, contacts: contactsPage, 'group-info': groupInfo, 'image-viewer': imageViewer, 'mp-settings': mpSettings, 'oa-following': oaFollowing, 'chat-info': chatInfo, 'oa-me': oaMe, 'oa-messages': oaMessages, 'recent-drawer': recentDrawer, 'wecom-group': wecomGroup, 'oa-more': oaMore, 'service-profile': serviceProfile, 'service-settings': serviceSettings, 'kf-folder': kfFolder, 'oa-folder': oaFolder, webview, 'share-picker': sharePicker, 'service-notifications': serviceNotifications, 'chat-list': chatList, chat: chatPage, 'service-folder': serviceFolder, miniprogram: miniProgram };

function renderHTML(scene) {
  const t = TOKENS[scene.version || DEFAULT_VERSION];
  if (!t) throw new Error(`unknown version ${scene.version}; known: ${Object.keys(TOKENS).join(', ')}`);
  const dev = DEVICES[scene.device || DEFAULT_DEVICE];
  if (!dev) throw new Error(`unknown device ${scene.device}; known: ${Object.keys(DEVICES).join(', ')}`);
  const screen = SCREENS[scene.screen || 'chat-list'];
  if (!screen) throw new Error(`unknown screen ${scene.screen}; known: ${Object.keys(SCREENS).join(', ')}`);
  const wm = scene.watermark === false ? '' : `<div class="wm">${esc(scene.watermark || '效果图 · mockup')}</div>`;
  if (scene.transcript && (scene.screen || 'chat-list') === 'chat') return transcriptHTML(scene, t, dev, wm);
  const homeInd = dev.homeIndicator && scene.homeIndicator ? '<div class="home-ind"></div>' : '';
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=${dev.width}">
<title>${esc(scene.name || 'WeChat mockup')}</title><style>${css(t, dev)}${SCREEN_CSS[scene.screen] ? SCREEN_CSS[scene.screen](t, dev, scene) : ''}${scene.screen === 'service-notifications' && t.platform !== 'android' ? SCREEN_CSS['service-notifications-ios'](t, dev) : ''}${scene.halfChat && scene.screen !== 'chat' ? SCREEN_CSS.chat(t, dev) : ''}${scene.sheet ? SHEET_CSS(t) : ''}${scene.hotspots ? '.hot{position:absolute;z-index:5}' : ''}${scene.msgBanner ? BANNER_CSS : ''}${scene.plusMenu ? (t.platform === 'android' ? PLUS_CSS_ANDROID : PLUS_CSS) : ''}${scene.toast ? `.toast{position:absolute;z-index:20;left:50%;transform:translateX(-50%);max-width:${t.toast.maxW}px;padding:${t.toast.padV}px ${t.toast.padH}px;border-radius:8px;background:#4c4c4c;color:#fff;font-size:${t.toast.size}px;line-height:${t.toast.line}px;text-align:center;letter-spacing:-0.2px}` : ''}${t.platform === 'android' ? androidCss(t, dev) : ''}</style></head>
<body>${screen(scene, t, dev)}${(scene.hotspots || []).map((h) => `<div class="hot" data-sim="${esc(h.target)}" title="${esc(h.label || '')}" style="left:${h.x}px;top:${h.y}px;width:${h.w}px;height:${h.h}px"></div>`).join('')}${wm}${homeInd}${scene.msgBanner ? msgBanner(scene.msgBanner, t, dev) : ''}${scene.plusMenu ? (t.platform === 'android' ? plusMenuAndroid(t, dev) : plusMenu(t, dev)) : ''}${scene.nicknameStrip ? nicknameStrip(scene.nicknameStrip, t, dev) : ''}${scene.sheet ? sheetHTML(scene.sheet, t, dev) : ''}${scene.favToast ? favToast(scene.favToast, t, dev) : ''}${scene.alert ? alertHTML(scene.alert, t, dev) : ''}${scene.dim ? `<div style="position:absolute;inset:0;z-index:19;background:rgba(0,0,0,${scene.dim === true ? 0.5 : scene.dim})"></div>` : ''}${scene.spinnerToast ? spinnerToast(scene.spinnerToast, t, dev) : ''}${scene.halfChat ? halfChat(scene.halfChat, t, dev) : ''}${t.platform === 'android' && (['subscribe-auth', 'privacy', 'share-image'].includes(scene.sheet?.kind) || scene.screen === 'service-notifications') ? ANDROID_NAV_BAND : ''}${scene.toast ? (scene.toastApp ? systemToast(scene, t) : `<div class="toast" style="top:${scene.toastTop ?? 420}px">${esc(scene.toast).replace(/\n/g, '<br>')}</div>`) : ''}</body></html>`;
}

// `chat` with `transcript`: only the message column (chatPage draws it), on a page as wide as the device and as tall as
// its content; overlays (sheets, toasts, banners, hotspots) are not drawn. The page reports its height to a parent frame
// (`postMessage({type: 'wechat-ui-sim:height', height})`) so an <iframe srcdoc> can size itself; nothing else is scripted.
function transcriptHTML(scene, t, dev, wm) {
  const fit = `<script>(function(){function s(){var h=Math.ceil(document.documentElement.getBoundingClientRect().height);document.documentElement.setAttribute('data-height',h);try{parent!==window&&parent.postMessage({type:'wechat-ui-sim:height',height:h},'*')}catch(e){}}s();addEventListener('load',s)})()</script>`;
  return `<!doctype html><html lang="zh-CN" class="transcript"><head><meta charset="utf-8">
<meta name="viewport" content="width=${dev.width}">
<title>${esc(scene.name || 'WeChat transcript')}</title><style>${css(t, dev)}${SCREEN_CSS.chat(t, dev, scene)}${t.platform === 'android' ? androidCss(t, dev) : ''}
html.transcript,html.transcript body{height:auto;min-height:0;overflow:visible}
html.transcript .msgs.tr{position:relative;display:block;overflow:visible}html.transcript .msgs.tr>.msgs-in{margin:0}
html.transcript .wm{bottom:6px}</style></head>
<body>${chatPage(scene, t, dev)}${wm}${fit}</body></html>`;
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
  chat: {
    calibrated: true, against: 'iPhone 11 · iOS 26.7.3 · 微信 8.0.80 · 2026-12-01（服务号会话、群聊、小程序卡片、两种半屏）',
    uncalibrated: '语音消息、多于一个菜单项的菜单栏还没和真机对过；自定义菜单栏（1 项，腾讯客服）、图片消息、蓝色文字链接、「对方正在输入...」、键盘、「内容由第三方 AI 生成」已对过',
  },
  miniprogram: {
    calibrated: true, against: 'iPhone 11 · iOS 26.7.3 · 微信 8.0.80 · 2026-12-01（启动页、页面导航栏和胶囊）',
    uncalibrated: '导航栏以下是小程序自己的内容，由你提供图片或 HTML；深色导航栏和胶囊深色样式还没和真机对过',
  },
  'service-folder': {
    calibrated: true, against: 'iPhone 11 · iOS 26.7.3 · 微信 8.0.80 · 2026-12-01（1 条通知）',
    uncalibrated: '多条通知时卡片的排法还没和真机对过',
    android: { calibrated: true, against: '小米 17 Pro Max · Android 16 · 微信 8.0.79 · 2026-12-01（1 条通知 + 「轻触可设置重要通知」提示）', uncalibrated: '贴图图片区域没有比对；多条通知还没和真机对过' },
  },
  'service-notifications': {
    calibrated: true, against: 'iPhone 11 · iOS 26.7.3 · 微信 8.0.80 · 2026-12-01（「服务号通知」列表，1 张模板通知卡片）',
    uncalibrated: '小程序订阅消息在 iOS「服务通知」里的卡片还没截到真机图；多张卡片的间距按安卓推算',
    android: { calibrated: true, against: '小米 17 Pro Max · Android 16 · 微信 8.0.79 · 2026-12-01（企业微信「服务通知」卡片；服务号「通知」列表 + 顶部链接行）', uncalibrated: '小程序订阅消息卡片还没和真机对过' },
  },
  'oa-folder': {
    calibrated: true, against: 'iPhone 11 · iOS 26.7.3 · 微信 8.0.80 · 2026-12-01（最新一篇的卡片、更多消息、看一看；关注后私信带来的「1条新通知」提示条）',
    uncalibrated: '「看一看」下面的推荐流、「更多消息」点进去的列表还没做；安卓未截',
  },
};
SCREEN_STATUS.webview = { calibrated: true, against: 'iPhone 11 · iOS 26.7.3 · 微信 8.0.80 · 2026-12-01（微信内置浏览器外壳：× 、标题和域名、···；「···」菜单；长按图片二维码的操作菜单和「前往图中包含的公众号」；网页上的半屏会话）', uncalibrated: '网页本身是方案自己的内容；iOS 进度条样式还没和真机对过；半屏会话只截到一次，怎么进入的没看到', android: { calibrated: true, against: '小米 17 Pro Max · Android 16 · 微信 8.0.79 · 2026-12-01（服务通知「查看详情」打开的浏览器外壳；加载中标题只有域名、导航下 3dp 绿色进度条）', uncalibrated: '网页本身是方案自己的内容' } };
SCREEN_STATUS['group-info'] = { calibrated: true, against: 'iPhone 11 · iOS 26.7.3 · 微信 8.0.80 · 2026-12-02（内部测试群「聊天信息」上下两屏：成员格、群聊名称、群公告未设置、三个开关、我在本群的昵称、退出群聊）', uncalibrated: '群主才有的「−」和开关打开后的样子没在真机上切过；成员超过一屏的「查看更多群成员」没截到', android: { calibrated: true, against: '小米 17 Pro Max · Android 16 · 微信 8.0.79 · 2026-12-02（同一个群：灰色导航、查找聊天记录、我在群里的昵称、背景/清空/投诉同一组）', uncalibrated: '同 iOS' } };
SCREEN_STATUS['oa-messages'] = { calibrated: true, against: 'iPhone 11 · iOS 26.7.3 · 微信 8.0.80 · 2026-12-01（「公众号」→「1条新通知」→ 留言/赞/私信 的私信页，订阅号关注后的欢迎语）', uncalibrated: '留言、赞有内容时的列表没截到（只截到空标签页）；长段中文比真机早一个字换行', android: { calibrated: true, against: '小米 17 Pro Max · Android 16 · 微信 8.0.79 · 2026-12-02（36氪欢迎语私信：导航栏里的三个标签、15dp 正文、标点全宽）', uncalibrated: '换行按真机写死（MiSans 字宽与 Chrome 字体不同）；头像在遮罩区' } };
SCREEN_STATUS['oa-folder'].android = { calibrated: true, against: '小米 17 Pro Max · Android 16 · 微信 8.0.79 · 2026-12-02（没关注订阅号时只有「暂无消息」）', uncalibrated: '安卓有文章时的卡片、更多消息、看一看还没截到' };
SCREEN_STATUS['chat-info'] = { calibrated: true, against: 'iPhone 11 · iOS 26.7.3 · 微信 8.0.80 · 2026-12-01（文件传输助手的聊天详情，置顶聊天开 / 关）', uncalibrated: '好友、群聊的聊天详情行更多，没有截；安卓的聊天详情没截' };
SCREEN_STATUS['oa-me'] = { calibrated: true, against: 'iPhone 11 · iOS 26.7.3 · 微信 8.0.80 · 2026-12-01（浏览身份 + 同样的列表）', uncalibrated: '号主才有的「我的公众号」区块没有画', android: { calibrated: true, against: '小米 17 Pro Max · Android 16 · 微信 8.0.79 · 2026-12-02（「公众号」右上角人像进入的我的页面）', uncalibrated: '点进去的各个列表没有做' } };
SCREEN_STATUS['recent-drawer'] = { calibrated: true, against: 'iPhone 11 · iOS 26.7.3 · 微信 8.0.80 · 2026-12-01（「最近」，小程序图标在遮罩区）', android: { calibrated: true, against: '小米 17 Pro Max · Android 16 · 微信 8.0.79 · 2026-12-02（「最近」：状态栏保留、「搜索」小按钮、最近使用 / 常用两段、底部露出会话列表标题栏；图标在遮罩区）', uncalibrated: '背景是壁纸模糊，画成一段渐变' } };
SCREEN_STATUS['share-picker'] = { calibrated: true, against: 'iPhone 11 · iOS 26.7.3 · 微信 8.0.80 · 2026-12-01（「选择聊天」+「发送给」半屏）', uncalibrated: '多选模式、搜索结果还没做' };
SCREEN_STATUS['chat-list'].android = { calibrated: true, against: '小米 17 Pro Max · Android 16 · 微信 8.0.79 · 2026-12-01', uncalibrated: '状态栏图标是简化画法；字体按 MiSans 的位置对齐，Mac 上用苹方显示' };
SCREEN_STATUS.chat.android = { calibrated: true, against: '小米 17 Pro Max · Android 16 · 微信 8.0.79 · 2026-12-01（长按消息的深色菜单、选中文字和「已复制」提示，2026-12-02；服务号模板卡片、群聊小程序卡片、输入栏；服务号三项菜单栏、子菜单、键盘模式切换、「1条新消息」；客服会话：标题+「>」+主体名、自己的绿色气泡、发送失败「!」、「已接入智能助手」、蓝色选项行 msgmenu）', uncalibrated: 'iOS 的客服会话样式（副标题、发送失败、选项行）按安卓画，未校准；「N条新消息」：安卓只校准了底部（↓），iOS 只量了顶部（↑，chat-group.png 局部），另外两种未校准' };
SCREEN_STATUS['oa-following'] = { calibrated: true, against: 'iPhone 11 · iOS 26.7.3 · 微信 8.0.80 · 2026-12-01（我关注的公众号：最近更新 / 最近关注，只有订阅号 36氪）', uncalibrated: '「最近关注」排序没点开；头像是账号自己的图', android: { calibrated: true, against: '小米 17 Pro Max · Android 16 · 微信 8.0.79 · 2026-12-02（只关注了服务号：「暂无关注的公众号」）', uncalibrated: '有订阅号时的列表按 iOS 画，没截到' } };
SCREEN_STATUS['oa-more'] = { calibrated: true, against: 'iPhone 11 · iOS 26.7.3 · 微信 8.0.80 · 2026-12-01（「公众号」里的「更多消息」空状态）', uncalibrated: '有推送时按卡片画（`groups`，2026-12-02 36氪一次推送：折叠 0.5%、展开 1.8%）；安卓未截' };
SCREEN_STATUS['wecom-group'] = { calibrated: true, app: '企业微信 5.0.7', against: '小米 17 Pro Max · Android 16 · 企业微信 5.0.7 · 2026-12-02（群聊里的群机器人 news 图文卡片，单篇）', uncalibrated: '这是企业微信不是微信；iOS 企业微信、多篇图文、markdown/text/template_card 等其它机器人消息、群成员普通消息都没做；封面图在遮罩区' };
SCREEN_STATUS['kf-folder'] = { calibrated: false, against: 'iOS 未截到真机', android: { calibrated: true, against: '小米 17 Pro Max · Android 16 · 微信 8.0.79 · 2026-12-01（「客服消息」入口内页）' } };
SCREEN_STATUS.miniprogram.android = { calibrated: true, against: '小米 17 Pro Max · Android 16 · 微信 8.0.79 · 2026-12-01（页面导航栏、胶囊、胶囊菜单含「转发给」）', uncalibrated: '安卓冷启动的启动页还没截到（热启动直接进页面）' };

SCREEN_STATUS['service-profile'] = { calibrated: true, against: 'iPhone 11 · iOS 26.7.3 · 微信 8.0.80 · 2026-12-01（已关注的服务号资料页：「N篇原创内容」、按钮、全部/贴图/文章、贴图两列卡片；「···」菜单置顶/取消置顶两态；2026-12-02 订阅号资料页已关注/未关注：视频号、获赞、小店、六个标签、置顶；带标签的服务号未关注：通栏关注按钮、无标题的贴图两列）', uncalibrated: 'iOS 贴图卡片和置顶文章里的图片在遮罩区；置顶以下的文章流没有比对；状态栏「◀ 设置」返回条没有画',  android: { calibrated: true, against: '小米 17 Pro Max · Android 16 · 微信 8.0.79 · 2026-12-01（服务号资料页、「···」置顶菜单；2026-12-02 订阅号资料页已关注/未关注、「正在添加...」转圈和「已关注」提示）', uncalibrated: '文章卡片和置顶文章里的图片没有比对' } };
SCREEN_STATUS['image-viewer'] = { calibrated: false, against: 'iOS 未截到真机', android: { calibrated: true, against: '小米 17 Pro Max · Android 16 · 微信 8.0.79 · 2026-12-02（会话图片大图、长按菜单含「公众号二维码」行、「已扫描，正在处理...」「正在加载」转圈提示）', uncalibrated: '图片本身在遮罩区' } };
SCREEN_STATUS['mp-settings'] = { calibrated: true, against: 'iPhone 11 · iOS 26.7.3 · 微信 8.0.80 · 2026-12-02（小程序自己的「设置」与「订阅消息 › 通知管理」，一个模板；2026-12-02 模板自己的页面：接收 / 接收并提醒 / 不接收）', android: { calibrated: false, uncalibrated: '安卓没截到，按安卓设置页样式画' } };
SCREEN_STATUS['service-settings'] = { calibrated: true, against: 'iPhone 11 · iOS 26.7.3 · 微信 8.0.80 · 2026-12-01（服务号「设置」页，含消息免打扰说明「开启后，所有通知将用红点显示，不再显示未读数字」）', android: { calibrated: true, against: '小米 17 Pro Max · Android 16 · 微信 8.0.79 · 2026-12-01（服务号「设置」页）' } };
SCREEN_STATUS.discover = { calibrated: true, against: 'iPhone 11 · iOS 26.7.3 · 微信 8.0.80 · 2026-12-02（「发现」：视频号 1个朋友关注、看一看两行摘要、游戏缩略图 + 红点）', android: { calibrated: true, against: '小米 17 Pro Max · Android 16 · 微信 8.0.79 · 2026-12-02（朋友圈缩略图 + 红点、WeChat Out）' } };
SCREEN_STATUS.contacts = { calibrated: true, against: 'iPhone 11 · iOS 26.7.3 · 微信 8.0.80 · 2026-12-02（通讯录：新的朋友/群聊/标签/公众号/服务号、我的企业、字母分组和右侧索引）', uncalibrated: '头像在遮罩区；滚动后的样子没截', android: { calibrated: true, against: '小米 17 Pro Max · Android 16 · 微信 8.0.79 · 2026-12-02（多一个「仅聊天的朋友」、灰色分组条、↑☆A–Z# 索引）' } };
SCREEN_STATUS.me = { calibrated: true, against: 'iPhone 11 · iOS 26.7.3 · 微信 8.0.80 · 2026-12-02（「我」：头像、名字、微信号、二维码、+ 状态，服务/收藏/朋友圈/作品/表情/设置）', android: { calibrated: true, against: '小米 17 Pro Max · Android 16 · 微信 8.0.79 · 2026-12-02（支付与服务、小店与卡包两行摘要）' } };
SCREEN_STATUS['moments-compose'] = { calibrated: true, against: 'iPhone 11 · iOS 26.7.3 · 微信 8.0.80 · 2026-12-02（文章 ··· › 分享到朋友圈 的编辑页，带「AI帮写」）', android: { calibrated: true, against: '小米 17 Pro Max · Android 16 · 微信 8.0.79 · 2026-12-02' } };
SCREEN_STATUS['image-viewer'] = { calibrated: true, against: 'iPhone 11 · iOS 26.7.3 · 微信 8.0.80 · 2026-12-02（会话图片大图：无状态栏、右下工具条；长按菜单两排图标 + 识别图中二维码 + 取消）', uncalibrated: '图片本身在遮罩区', android: { calibrated: true, against: '小米 17 Pro Max · Android 16 · 微信 8.0.79 · 2026-12-02（会话图片大图、长按菜单含「公众号二维码」行、「已扫描，正在处理...」「正在加载」转圈提示）', uncalibrated: '图片本身在遮罩区' } };
SCREEN_STATUS.moments = { calibrated: false, against: 'iOS 未截到真机（测试号在「发现」里关了朋友圈），按安卓画', android: { calibrated: true, against: '小米 17 Pro Max · Android 16 · 微信 8.0.79 · 2026-12-02（朋友圈封面、九宫格/单图/音乐卡片、时间+定位、··、赞和评论框，只滑动没点）', uncalibrated: '图片和头像在遮罩区；评论框只比到一行评论；点赞/评论菜单（··）没有截' } };
export { TOKENS, DEVICES, DEFAULT_VERSION, DEFAULT_DEVICE };
