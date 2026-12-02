// Designer workbench: a form over a scene object, rendered live by the same
// renderer core the agent skill uses (skills/wechat-ui-sim/renderer/core.js).
import {
  createRenderer, ICON_NAMES, DEVICES, SCREEN_STATUS, DEFAULT_DEVICE, DEFAULT_VERSION, TOKENS,
} from '../skills/wechat-ui-sim/renderer/core.js';
import { loadOfficial } from './official.js';

const BASE = new URL('../skills/wechat-ui-sim/', import.meta.url);
const STORE_KEY = 'wechat-ui-sim.scene.v1';
const PRESETS = [
  { file: 'chat-list-brand.json', label: '品牌号置顶 + 两个折叠入口' },
  { file: 'chat-list-new-follower.json', label: '刚关注服务号（两个折叠入口）' },
  { file: 'service-chat-notice.json', label: '服务号会话：客服 + 链接卡片 + 模板通知' },
  { file: 'service-folder.json', label: '「服务号」入口内页：1 条通知' },
  { file: 'group-chat-miniprogram.json', label: '群聊：小程序卡片' },
  { file: 'miniprogram-splash.json', label: '小程序启动页' },
  { file: 'miniprogram-menu.json', label: '小程序页面 + 胶囊菜单半屏' },
  { file: 'service-follow-sheet.json', label: '关注后：小红点提醒半屏' },
  { file: 'service-chat-replies.json', label: '服务号会话：海报图片、文字链接、AI 生成标注' },
  { file: 'service-notifications-ios.json', label: '「服务号通知」列表' },
  { file: 'webview-passcode.json', label: '微信内网页：口令页' },
  { file: 'mp-subscribe-auth.json', label: '小程序：订阅消息授权弹窗' },
  { file: 'mp-privacy.json', label: '小程序：用户隐私保护提示' },
  { file: 'mp-share-confirm.json', label: '发给朋友：选择聊天 + 发送给' },
  { file: 'mp-share-image.json', label: '分享图片菜单' },
  { file: 'android-chat-list.json', label: '安卓 · 会话列表（服务通知 / 服务号 / 客服消息）' },
  { file: 'android-service-folder.json', label: '安卓 · 「服务号」入口内页' },
  { file: 'android-service-notifications.json', label: '安卓 · 「服务通知」页' },
  { file: 'service-chat-menu.json', label: '服务号会话：自定义菜单栏' },
  { file: 'oa-folder.json', label: '「公众号」入口内页' },
  { file: 'service-chat-submenu.json', label: '服务号会话：三项菜单 + 子菜单' },
  { file: 'android-share-picker.json', label: '安卓 · 选择聊天（最近转发）' },
  { file: 'android-subscribe-auth.json', label: '安卓 · 订阅消息授权弹窗' },
  { file: 'android-service-chat.json', label: '安卓 · 服务号会话：模板通知' },
  { file: 'android-service-chat-menu.json', label: '安卓 · 服务号会话：三项菜单 + 子菜单' },
  { file: 'android-miniprogram-menu.json', label: '安卓 · 小程序胶囊菜单（含「转发给」）' },
  { file: 'android-kf-chat.json', label: '安卓 · 客服会话：发送失败、已接入智能助手、确认按钮' },
  { file: 'android-kf-folder.json', label: '安卓 · 「客服消息」入口内页' },
  { file: 'android-chatlist-service-pinned.json', label: '安卓 · 会话列表：置顶的服务号' },
  { file: 'android-service-profile.json', label: '安卓 · 服务号资料页 +「···」置顶菜单' },
  { file: 'android-service-settings.json', label: '安卓 · 服务号「设置」页' },
  { file: null, label: '空白会话列表' },
];
const DEVICE_LABEL = {
  iphone11: 'iPhone 11（414×896 @2x，已校准）',
  iphone15pro: 'iPhone 15 Pro（393×852 @3x）',
  'iphone-se': 'iPhone SE（375×667 @2x）',
  xiaomi17promax: '安卓 · 小米 17 Pro Max（400×869 @3x，已校准）',
};
// Android devices need the Android token set and vice versa.
const ANDROID_VERSION = 'android-8.0.79';
const CAT_LABEL = { all: '全部', person: '人像', pet: '宠物', scenery: '风景美食', cartoon: '卡通', brand: '店铺 logo' };
const BUILTIN_LABEL = { 'oa-folder': '「公众号」入口', 'service-folder': '「服务号」入口', 'file-helper': '文件传输助手', 'service-notice': '服务通知', 'kf-folder': '客服消息' };
const LETTER_COLORS = ['#7aa5d2', '#f2a65a', '#8cc084', '#d98cb3', '#9a8cd9', '#e07a5f', '#5fb3b3', '#c9a227', '#8b5e3c', '#2a7de1'];

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v !== undefined && v !== null && v !== false) e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids) if (c != null) e.append(c);
  return e;
};

let renderer, scene, avatarUris = {};

// ---------- loading ----------
async function fetchText(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.text();
}
async function toDataURL(url) {
  const blob = await (await fetch(url)).blob();
  return new Promise((ok) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(blob); });
}
async function boot() {
  status('加载渲染器和头像库…');
  const icons = Object.fromEntries(await Promise.all(
    ICON_NAMES.map(async (n) => [n, await fetchText(new URL(`renderer/icons/${n}.svg`, BASE))]),
  ));
  const avatars = JSON.parse(await fetchText(new URL('renderer/avatars/index.json', BASE)));
  // Inline every avatar as a data URI: the preview, the HTML export and the PNG
  // export then contain exactly the same self-contained markup.
  await Promise.all(avatars.map(async (a) => {
    avatarUris[a.id] = await toDataURL(new URL(`renderer/avatars/${a.id}.jpg`, BASE));
  }));
  const official = await loadOfficial(BASE, toDataURL);
  renderer = createRenderer({ icons, avatars, avatarSrc: (id) => avatarUris[id] || '', official });

  for (const [k] of Object.entries(DEVICES)) $('device').append(el('option', { value: k, text: DEVICE_LABEL[k] || k }));
  for (const p of PRESETS) $('preset').append(el('option', { value: p.file ?? '__blank', text: p.label }));

  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch { /* storage may be blocked */ }
  scene = saved && validScene(saved) ? saved : await loadPreset(PRESETS[0].file);
  wire();
  syncForm();
  renderRows();
  renderPreview();
  status('');
}

async function loadPreset(file) {
  if (!file) return { screen: 'chat-list', device: DEFAULT_DEVICE, statusBar: { time: '9:41', battery: 100 }, chats: [] };
  return JSON.parse(await fetchText(new URL(`scenes/${file}`, BASE)));
}

// ---------- state helpers ----------
// Each screen keeps its content in its own array; make sure the one in use exists.
const SCREEN_ARRAYS = { 'kf-folder': ['chats'], 'oa-folder': [], 'chat-list': ['chats'], chat: ['messages'], 'service-folder': ['notices', 'feed'], miniprogram: [], 'service-notifications': ['items'], webview: [], 'share-picker': ['chats'], 'service-profile': ['posts'], 'service-settings': ['groups'] };
function validScene(s) {
  if (!s || typeof s !== 'object') return false;
  const scr = s.screen || 'chat-list';
  return !!SCREEN_ARRAYS[scr] && (SCREEN_ARRAYS[scr].length === 0 || SCREEN_ARRAYS[scr].some((k) => Array.isArray(s[k])));
}
function ensureArrays() {
  for (const k of SCREEN_ARRAYS[scene.screen || 'chat-list'] || []) if (!Array.isArray(scene[k])) scene[k] = [];
}
function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(scene)); } catch { /* ignore */ } }
let timer = 0;
function changed({ rows = false } = {}) {
  save();
  if (rows) renderRows();
  clearTimeout(timer);
  timer = setTimeout(renderPreview, 80);
}
function status(msg, err = false) { const s = $('status'); s.textContent = msg; s.classList.toggle('err', err); }

// ---------- global form ----------
function syncForm() {
  const sb = scene.statusBar || {};
  $('screen').value = scene.screen || 'chat-list';
  $('device').value = scene.device || DEFAULT_DEVICE;
  $('sb-time').value = sb.time ?? '9:41';
  $('sb-battery').value = sb.battery ?? 100;
  $('sb-charging').checked = !!sb.charging;
  $('sb-percent').checked = !!sb.batteryPercent;
  $('unread-total').value = scene.unreadTotal ?? '';
  const tb = scene.tabBadges || {};
  $('tab-contacts').value = typeof tb.contacts === 'number' ? tb.contacts : '';
  $('tab-discover').checked = tb.discover === 'dot';
  $('tab-me').checked = tb.me === 'dot';
  $('wm-on').checked = scene.watermark !== false;
  $('wm-text').value = typeof scene.watermark === 'string' ? scene.watermark : '效果图 · mockup';
  $('wm-text').disabled = scene.watermark === false;
  $('chat-title').value = scene.title ?? '';
  $('chat-backbadge').value = scene.backBadge ?? '';
  $('chat-placeholder').value = scene.input?.placeholder ?? '';
  $('chat-navdiv').checked = !!scene.navDivider;
  paintScreenParts();
  paintCalibration();
}
function paintScreenParts() {
  const scr = scene.screen || 'chat-list';
  ensureArrays();
  document.querySelectorAll('.only-list').forEach((e) => { e.hidden = scr !== 'chat-list'; });
  document.querySelectorAll('.only-chat').forEach((e) => { e.hidden = scr !== 'chat'; });
  $('card-chats').hidden = scr !== 'chat-list';
  $('card-messages').hidden = scr !== 'chat';
  $('card-notices').hidden = scr !== 'service-folder';
}
function readForm() {
  scene.screen = $('screen').value;
  scene.device = $('device').value;
  const wantAndroid = !!DEVICES[scene.device]?.android;
  if (wantAndroid && scene.version !== ANDROID_VERSION) scene.version = ANDROID_VERSION;
  if (!wantAndroid && scene.version === ANDROID_VERSION) delete scene.version;
  scene.statusBar = {
    ...(scene.statusBar || {}),
    time: $('sb-time').value,
    battery: clampNum($('sb-battery').value, 0, 100, 100),
    charging: $('sb-charging').checked || undefined,
    batteryPercent: $('sb-percent').checked || undefined,
  };
  const ut = $('unread-total').value.trim();
  if (ut === '') delete scene.unreadTotal; else scene.unreadTotal = clampNum(ut, 0, 9999, 0);
  const tb = {};
  const tc = $('tab-contacts').value.trim();
  if (tc !== '' && Number(tc) > 0) tb.contacts = Number(tc);
  if ($('tab-discover').checked) tb.discover = 'dot';
  if ($('tab-me').checked) tb.me = 'dot';
  scene.tabBadges = tb;
  if (!$('wm-on').checked) scene.watermark = false;
  else scene.watermark = $('wm-text').value.trim() || '效果图 · mockup';
  $('wm-text').disabled = !$('wm-on').checked;
  if (scene.screen === 'chat') {
    const t = $('chat-title').value; if (t) scene.title = t; else delete scene.title;
    const bb = $('chat-backbadge').value.trim(); if (bb !== '' && Number(bb) > 0) scene.backBadge = Number(bb); else delete scene.backBadge;
    const ph = $('chat-placeholder').value; if (ph) scene.input = { ...(scene.input || {}), placeholder: ph }; else if (scene.input) delete scene.input.placeholder;
    if ($('chat-navdiv').checked) scene.navDivider = true; else delete scene.navDivider;
  }
  const before = paintScreenParts.last; paintScreenParts(); paintScreenParts.last = scene.screen;
  paintCalibration();
  changed({ rows: before !== scene.screen });
}
function clampNum(v, lo, hi, dflt) { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : dflt; }

function paintCalibration() {
  const box = $('calib');
  box.replaceChildren();
  const version = scene.version || DEFAULT_VERSION;
  const base = SCREEN_STATUS[scene.screen || 'chat-list'];
  const st = TOKENS[version]?.platform === 'android' ? base?.android || { calibrated: false } : base;
  if (st?.calibrated) box.append(el('span', { class: 'pill ok', text: `已校准：${st.against}` }));
  else box.append(el('span', { class: 'pill warn', text: '未校准：此界面还没有和真机对过' }));
  if (st?.uncalibrated) box.append(el('span', { class: 'pill warn', text: `未校准部分：${st.uncalibrated}` }));
  box.append(el('span', { class: 'pill', text: `数值版本 ${version}` }));
  if (!['iphone11', 'xiaomi17promax'].includes(scene.device || DEFAULT_DEVICE))
    box.append(el('span', { class: 'pill warn', text: '未校准机型：尺寸按 iPhone 11 实测数值套用' }));
}

// ---------- rows ----------
const ROW_TEMPLATES = {
  chat: () => ({ name: '新朋友', avatar: 'auto', preview: '你好呀', time: '09:41' }),
  group: () => ({ name: '新群聊', avatar: { group: ['A', 'B', 'C', 'D'] }, preview: '小王: 收到', time: '09:41' }),
  wecom: () => ({ name: '项目沟通群', tag: 'wecom', avatar: { group: ['A', 'B', 'C', 'D', 'E', 'F'] }, preview: '王总: 下午过一下', time: '09:41' }),
  oa: () => ({ name: '公众号', avatar: 'oa-folder', notice: '[1条通知]', preview: '城市早报: 今日要闻', time: '09:41', dot: true }),
  service: () => ({ name: '服务号', avatar: 'service-folder', preview: '小林咖啡: [贴图] 冬季新品上市', time: '09:41', dot: true }),
  file: () => ({ name: '文件传输助手', avatar: 'file-helper', preview: '[图片]', time: '09:41' }),
  brand: () => ({ name: '小林咖啡', avatar: 'brand-coffee', preview: '[小程序] 本周会员日，第二杯半价', time: '09:41', unread: 1 }),
};

function thumb(avatar, name) {
  const box = el('span', { class: 'thumb' });
  // the renderer draws avatars in a 48pt box; scale it into the 36px thumbnail
  const inner = el('span');
  inner.style.cssText = 'display:block;width:48px;height:48px;transform:scale(.75);transform-origin:0 0';
  inner.innerHTML = renderer.avatarHTML(avatar, name, scene.version);
  box.append(inner);
  return box;
}
function bigThumb(avatar, name) {
  const t = thumb(avatar, name);
  t.firstChild.style.transform = 'scale(1.1667)';
  return t;
}

function flagsOf(c) {
  const f = [];
  if (c.pinned) f.push(['置顶', '']);
  if (c.muted) f.push(['免打扰', '']);
  if (c.unread) f.push([String(c.unread), 'red']);
  else if (c.dot) f.push(['红点', 'red']);
  return f;
}

function renderRows() {
  const scr = scene.screen || 'chat-list';
  if (scr === 'chat') return renderMessages();
  if (scr === 'service-folder') return renderNotices();
  if (!Array.isArray(scene.chats)) return; // e.g. miniprogram: edited as JSON
  const list = $('rows');
  const open = new Set([...list.querySelectorAll('details[open]')].map((d) => d.dataset.i));
  list.replaceChildren();
  $('row-count').textContent = `${scene.chats.length} 条`;
  scene.chats.forEach((c, i) => list.append(rowCard(c, i, open.has(String(i)))));
  if (!scene.chats.length) list.append(el('li', { class: 'hint', text: '还没有会话。用右上角「新增」加一条，或套用预设。' }));
}

function rowCard(c, i, isOpen) {
  const sumName = el('b', { text: c.name || '（未命名）' });
  const sumPrev = el('span', { text: [c.notice, c.preview].filter(Boolean).join(' ') || ' ' });
  const flags = el('span', { class: 'flags' });
  const paintFlags = () => flags.replaceChildren(...flagsOf(c).map(([t, cls]) => el('span', { class: `flag ${cls}`, text: t })));
  paintFlags();
  const avBtn = el('button', { type: 'button', class: 'thumb', title: '换头像', onclick: (e) => { e.preventDefault(); openPicker(i); } });
  avBtn.append(...thumb(c.avatar, c.name).childNodes);
  const summary = el('summary', {}, avBtn, el('span', { class: 'sumtext' }, sumName, sumPrev), flags);

  const set = (k, v) => {
    if (v === '' || v === false || v == null) delete c[k]; else c[k] = v;
    sumName.textContent = c.name || '（未命名）';
    sumPrev.textContent = [c.notice, c.preview].filter(Boolean).join(' ') || ' ';
    paintFlags();
    changed({ rows: k === 'pinned' });
  };
  const id = (k) => `r${i}-${k}`;
  const text = (k, label, ph = '') => el('label', { for: id(k) }, label,
    el('input', { id: id(k), type: 'text', value: c[k] ?? '', placeholder: ph, oninput: (e) => set(k, e.target.value) }));
  const num = (k, label, ph = '') => el('label', { for: id(k) }, label,
    el('input', { id: id(k), type: 'number', min: '0', value: c[k] ?? '', placeholder: ph,
      oninput: (e) => set(k, e.target.value === '' ? '' : Math.max(0, Number(e.target.value)) || '') }));
  const chk = (k, label, on = true) => el('label', { class: 'check' },
    el('input', { id: id(k), type: 'checkbox', checked: k === 'tag' ? c.tag === 'wecom' : !!c[k],
      onchange: (e) => set(k, e.target.checked ? on : '') }), label);

  const body = el('div', { class: 'rowbody' },
    el('div', { class: 'grid2' },
      text('name', '名称'),
      text('time', '时间', '09:30 / 昨天 / 星期一'),
      text('preview', '预览文字'),
      num('unread', '未读数', '无'),
      text('notice', '红字前缀', '[2条通知]'),
    ),
    el('div', { class: 'checks' },
      chk('pinned', '置顶'), chk('muted', '免打扰'), chk('dot', '红点（无数字）'),
      chk('mention', '[有人@我]'), chk('draft', '[草稿]'), chk('tag', '企业微信群标识', 'wecom'),
    ),
    el('div', { class: 'rowtools' },
      el('button', { type: 'button', text: '换头像', onclick: () => openPicker(i) }),
      el('button', { type: 'button', text: '上移', disabled: i === 0, onclick: () => move(i, -1) }),
      el('button', { type: 'button', text: '下移', disabled: i === scene.chats.length - 1, onclick: () => move(i, 1) }),
      el('button', { type: 'button', text: '复制', onclick: () => { scene.chats.splice(i + 1, 0, structuredClone(c)); changed({ rows: true }); } }),
      el('button', { type: 'button', text: '删除', onclick: () => { scene.chats.splice(i, 1); changed({ rows: true }); } }),
    ),
  );
  return el('li', {}, el('details', { class: 'rowc', 'data-i': String(i), open: isOpen }, summary, body));
}
function move(i, d) {
  const j = i + d;
  if (j < 0 || j >= scene.chats.length) return;
  [scene.chats[i], scene.chats[j]] = [scene.chats[j], scene.chats[i]];
  changed({ rows: true });
}


// ---------- chat messages ----------
const MSG_TEMPLATES = {
  time: () => ({ type: 'time', text: '09:41' }),
  kf: () => ({ type: 'text', from: 'them', sender: '客服小林', avatar: 'woman-cafe-selfie', text: '你好，有什么可以帮你？' }),
  text: () => ({ type: 'text', from: 'them', avatar: 'brand-coffee', text: '回 1 订阅提醒\n回「退订」随时停止。' }),
  me: () => ({ type: 'text', from: 'me', avatar: 'auto:person', text: '好的，谢谢' }),
  link: () => ({ type: 'link', from: 'them', sender: '客服小林', avatar: 'woman-cafe-selfie', title: '页面标题', desc: '一句话描述', thumb: 'latte', source: 'example.com' }),
  template: () => ({ type: 'template', title: '订单状态通知', rows: [['订单号', '2026120100231'], ['状态', '已出餐，请到柜台取餐']] }),
  group: () => ({ type: 'text', from: 'them', sender: '阿杰', avatar: 'boy-basketball', text: '这周六下午 3 点，老地方' }),
  system: () => ({ type: 'system', text: '"阿杰"邀请你加入了群聊', links: ['阿杰'] }),
  miniprogram: () => ({ type: 'miniprogram', from: 'them', sender: '陈晓', avatar: 'woman-cafe-selfie', appName: '场馆预约', appIcon: 'brand-gym', title: '周六 15:00 · 2 号场已订好', cover: 'sunflowers' }),
};
const MSG_LABEL = { time: '时间', text: '文字', link: '链接卡片', template: '模板通知', system: '系统提示', miniprogram: '小程序卡片' };
function rowsToText(rows = []) { return rows.map(([k, v]) => `${k}: ${v}`).join('\n'); }
function textToRows(t) {
  return t.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const m = l.match(/^([^:：]+)[:：]\s*(.*)$/); return m ? [m[1].trim(), m[2]] : [l, ''];
  });
}
function listTools(arr, i, rerender) {
  return el('div', { class: 'rowtools' },
    el('button', { type: 'button', text: '上移', disabled: i === 0, onclick: () => { [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; rerender(); } }),
    el('button', { type: 'button', text: '下移', disabled: i === arr.length - 1, onclick: () => { [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; rerender(); } }),
    el('button', { type: 'button', text: '复制', onclick: () => { arr.splice(i + 1, 0, structuredClone(arr[i])); rerender(); } }),
    el('button', { type: 'button', text: '删除', onclick: () => { arr.splice(i, 1); rerender(); } }),
  );
}
function fieldFactory(obj, prefix, onChange) {
  const id = (k) => `${prefix}-${k}`;
  const set = (k, v) => { if (v === '' || v == null || v === false) delete obj[k]; else obj[k] = v; onChange(k); };
  return {
    text: (k, label, ph = '') => el('label', { for: id(k) }, label, el('input', { id: id(k), type: 'text', value: obj[k] ?? '', placeholder: ph, oninput: (e) => set(k, e.target.value) })),
    area: (k, label, ph = '', rows = 3) => el('label', { for: id(k), class: 'wide' }, label, el('textarea', { id: id(k), rows: String(rows), placeholder: ph, oninput: (e) => set(k, e.target.value) }, document.createTextNode(obj[k] ?? ''))),
    rows: (k, label) => el('label', { for: id(k), class: 'wide' }, label, el('textarea', { id: id(k), rows: '4', placeholder: '每行一项：名称: 内容', oninput: (e) => { obj[k] = textToRows(e.target.value); onChange(k); } }, document.createTextNode(rowsToText(obj[k])))),
    select: (k, label, opts) => el('label', { for: id(k) }, label, el('select', { id: id(k), onchange: (e) => set(k, e.target.value) }, ...opts.map(([v, t]) => el('option', { value: v, text: t, selected: (obj[k] ?? opts[0][0]) === v })))),
  };
}
function msgSummary(m) {
  if (m.type === 'time') return m.text || '';
  if (m.type === 'template') return `${m.title || ''}（${(m.rows || []).length} 行）`;
  if (m.type === 'link' || m.type === 'miniprogram') return m.title || '';
  return (m.text || '').split('\n')[0];
}
function renderMessages() {
  const list = $('msgs');
  const open = new Set([...list.querySelectorAll('details[open]')].map((d) => d.dataset.i));
  list.replaceChildren();
  const arr = scene.messages;
  $('msg-count').textContent = `${arr.length} 条`;
  const rerender = () => changed({ rows: true });
  arr.forEach((m, i) => {
    const sumText = el('span', { text: msgSummary(m) || ' ' });
    const kind = m.type === 'text' ? (m.from === 'me' ? '我' : m.sender ? '客服' : '对方') : MSG_LABEL[m.type] || m.type;
    const head = [el('span', { class: 'flag', text: kind })];
    if ((m.type === 'text' || m.type === 'link' || m.type === 'miniprogram')) {
      const avBtn = el('button', { type: 'button', class: 'thumb', title: '换头像', onclick: (e) => { e.preventDefault(); openPickerFor({ get: () => m.avatar, set: (v) => { m.avatar = v; }, name: m.sender || '' }); } });
      avBtn.append(...thumb(m.avatar, m.sender || '').childNodes);
      head.unshift(avBtn);
    }
    const f = fieldFactory(m, `m${i}`, (k) => { sumText.textContent = msgSummary(m) || ' '; changed({ rows: k === 'from' || k === 'type' }); });
    let fields;
    if (m.type === 'time') fields = el('div', { class: 'grid2' }, f.text('text', '时间文字', '09:41 / 昨天 20:15'));
    else if (m.type === 'template') fields = el('div', { class: 'grid2' }, f.text('title', '通知标题'), f.text('action', '底部按钮', '查看详情'), f.rows('rows', '内容行'));
    else if (m.type === 'link') fields = el('div', { class: 'grid2' }, f.text('sender', '客服名字（可空）'), f.text('title', '卡片标题'), f.text('desc', '描述'), f.text('source', '来源（域名 / 公众号名）'),
      el('div', { class: 'wide' }, el('button', { type: 'button', text: '换卡片缩略图', onclick: () => openPickerFor({ get: () => m.thumb, set: (v) => { m.thumb = v; }, name: m.title || '' }) })));
    else if (m.type === 'system') fields = el('div', { class: 'grid2' }, f.area('text', '提示文字'),
      el('label', { for: `m${i}-links` }, '蓝色名字（逗号分隔）', el('input', { id: `m${i}-links`, type: 'text', value: (m.links || []).join('，'), oninput: (e) => { const v = e.target.value.split(/[,，]/).map((x) => x.trim()).filter(Boolean); if (v.length) m.links = v; else delete m.links; changed(); } })));
    else if (m.type === 'miniprogram') fields = el('div', { class: 'grid2' }, f.text('sender', '发送人名字（群聊）'), f.text('appName', '小程序名称'), f.text('title', '卡片标题'),
      el('div', { class: 'wide' }, el('button', { type: 'button', text: '换小程序图标', onclick: () => openPickerFor({ get: () => m.appIcon, set: (v) => { m.appIcon = v; }, name: m.appName || '' }) }),
        el('button', { type: 'button', text: '换卡片封面', onclick: () => openPickerFor({ get: () => m.cover, set: (v) => { m.cover = v; }, name: m.title || '' }) })));
    else fields = el('div', { class: 'grid2' }, f.select('from', '谁发的', [['them', '对方 / 服务号'], ['me', '我']]), f.text('sender', '名字（客服 / 群成员，可空）', '服务号自己的回复不带名字'), f.area('text', '内容（回车换行）'));
    const body = el('div', { class: 'rowbody' }, fields, listTools(arr, i, rerender));
    list.append(el('li', {}, el('details', { class: 'rowc', 'data-i': String(i), open: open.has(String(i)) },
      el('summary', {}, ...head, el('span', { class: 'sumtext' }, sumText)), body)));
  });
  if (!arr.length) list.append(el('li', { class: 'hint', text: '还没有消息。用右上角「新增」加一条，或套用预设。' }));
}

// ---------- 「服务号」 notices + feed ----------
function renderNotices() {
  const rerender = () => changed({ rows: true });
  const nl = $('notices');
  nl.replaceChildren();
  $('notice-count').textContent = `${scene.notices.length} 条`;
  scene.notices.forEach((n, i) => {
    const sum = el('span', { text: `${n.account || ''}: ${n.title || ''}` });
    const f = fieldFactory(n, `n${i}`, () => { sum.textContent = `${n.account || ''}: ${n.title || ''}`; changed(); });
    const avBtn = el('button', { type: 'button', class: 'thumb', title: '换头像', onclick: (e) => { e.preventDefault(); openPickerFor({ get: () => n.avatar, set: (v) => { n.avatar = v; }, name: n.account || '' }); } });
    avBtn.append(...thumb(n.avatar, n.account || '').childNodes);
    nl.append(el('li', {}, el('details', { class: 'rowc' }, el('summary', {}, avBtn, el('span', { class: 'sumtext' }, sum)),
      el('div', { class: 'rowbody' }, el('div', { class: 'grid2' }, f.text('account', '服务号名称'), f.text('title', '通知标题'), f.text('time', '时间', '1分钟前'), f.rows('rows', '内容行')), listTools(scene.notices, i, rerender)))));
  });
  const fl = $('feed');
  fl.replaceChildren();
  scene.feed.forEach((p, i) => {
    const sum = el('span', { text: p.title || '' });
    const f = fieldFactory(p, `f${i}`, () => { sum.textContent = p.title || ''; changed(); });
    const picBtn = el('button', { type: 'button', class: 'thumb', title: '换配图', onclick: (e) => { e.preventDefault(); openPickerFor({ get: () => p.image, set: (v) => { p.image = v; }, name: p.title || '' }); } });
    if (p.image) picBtn.append(...thumb(p.image, p.title || '').childNodes);
    fl.append(el('li', {}, el('details', { class: 'rowc' }, el('summary', {}, picBtn, el('span', { class: 'sumtext' }, sum)),
      el('div', { class: 'rowbody' }, el('div', { class: 'grid2' }, f.text('title', '标题'), f.text('author', '作者'), f.text('likes', '点赞数')), listTools(scene.feed, i, rerender)))));
  });
}

// ---------- avatar picker ----------
let pickTarget = null, pickTab = 'library', pickCat = 'all', groupSel = [];
// target: { get(), set(v), name, groups } — rows, message senders and link thumbnails all use it
function openPicker(i) {
  const c = scene.chats[i];
  openPickerFor({ get: () => c.avatar, set: (v) => { c.avatar = v; }, name: c.name, groups: true });
}
function openPickerFor(target) {
  pickTarget = target;
  const a = target.get();
  groupSel = a && a.group ? a.group.filter((x) => typeof x === 'string') : [];
  pickTab = a && a.group ? 'group' : (a && typeof a === 'object' && 'text' in a) ? 'letter' : (BUILTIN_LABEL[a] ? 'builtin' : 'library');
  paintPicker();
  $('picker').showModal();
}
function choose(avatar) {
  pickTarget.set(avatar);
  $('picker').close();
  changed({ rows: true });
}
function paintPicker() {
  const tabs = [['library', '照片库'], ['builtin', '入口图标'], ['letter', '文字头像'], ['group', '群头像'], ['auto', '按名字自动']]
    .filter(([k]) => pickTarget.groups || k !== 'group');
  $('picker-tabs').replaceChildren(...tabs.map(([k, label]) => el('button', {
    type: 'button', role: 'tab', 'aria-selected': String(k === pickTab), text: label,
    onclick: () => { pickTab = k; paintPicker(); },
  })));
  const body = $('picker-body');
  const c = { avatar: pickTarget.get(), name: pickTarget.name || '' };
  const lib = renderer.AVATARS;
  if (pickTab === 'library' || pickTab === 'group') {
    const cats = el('div', { class: 'tabs' }, ...Object.entries(CAT_LABEL).map(([k, label]) => el('button', {
      type: 'button', 'aria-selected': String(k === pickCat), text: label, onclick: () => { pickCat = k; paintPicker(); },
    })));
    const grid = el('div', { class: 'agrid' });
    for (const a of lib.filter((x) => pickCat === 'all' || x.category === pickCat)) {
      const sel = pickTab === 'group' ? groupSel.includes(a.id) : c.avatar === a.id;
      grid.append(el('button', {
        type: 'button', class: sel ? 'sel' : '', title: a.id,
        onclick: () => {
          if (pickTab === 'library') return choose(a.id);
          if (groupSel.includes(a.id)) groupSel = groupSel.filter((x) => x !== a.id);
          else if (groupSel.length < 9) groupSel.push(a.id);
          paintPicker();
        },
      }, bigThumb(a.id, c.name), el('span', { text: a.id })));
    }
    if (pickTab === 'group') {
      const chosen = el('div', { class: 'groupsel' }, ...(groupSel.length ? groupSel.map((g) => thumb(g, g)) : [el('span', { class: 'hint', text: '点选 1–9 个成员头像；也可以直接按人数自动生成。' })]));
      const autoBtns = el('div', { class: 'btns' },
        ...[3, 4, 6, 9].map((n) => el('button', { type: 'button', text: `自动 ${n} 人`, onclick: () => choose({ group: Array.from({ length: n }, (_, k) => String.fromCharCode(65 + k)) }) })),
        el('button', { type: 'button', class: 'primary', text: `用选中的 ${groupSel.length} 人`, disabled: !groupSel.length, onclick: () => choose({ group: [...groupSel] }) }),
      );
      body.replaceChildren(chosen, autoBtns, cats, grid);
    } else body.replaceChildren(cats, grid);
  } else if (pickTab === 'builtin') {
    const grid = el('div', { class: 'agrid' });
    for (const [k, label] of Object.entries(BUILTIN_LABEL))
      grid.append(el('button', { type: 'button', class: c.avatar === k ? 'sel' : '', onclick: () => choose(k) }, bigThumb(k, label), el('span', { text: label })));
    body.replaceChildren(el('p', { class: 'hint', text: '「公众号」「服务号」入口的图标按真机 8.0.80 重画，不是微信原图。' }), grid);
  } else if (pickTab === 'letter') {
    const cur = c.avatar && typeof c.avatar === 'object' && 'text' in c.avatar ? c.avatar : { text: (c.name || '?').slice(0, 1), color: LETTER_COLORS[0] };
    const txt = el('input', { id: 'letter-text', type: 'text', maxlength: '2', value: cur.text });
    const col = el('input', { id: 'letter-color', type: 'text', value: cur.color || LETTER_COLORS[0] });
    const sw = el('div', { class: 'btns' }, ...LETTER_COLORS.map((hex) => {
      const b = el('button', { type: 'button', title: hex, onclick: () => { col.value = hex; } });
      b.style.cssText = `background:${hex};width:28px;height:28px;padding:0;border-color:transparent`;
      return b;
    }));
    body.replaceChildren(
      el('div', { class: 'letterform' }, el('label', { for: 'letter-text' }, '文字', txt), el('label', { for: 'letter-color' }, '底色', col),
        el('button', { type: 'button', class: 'primary', text: '使用', onclick: () => choose({ text: txt.value || '?', color: col.value }) })),
      sw);
  } else {
    const opts = [['auto', '任意（不含店铺）'], ['auto:person', '人像'], ['auto:pet', '宠物'], ['auto:scenery', '风景美食'], ['auto:cartoon', '卡通'], ['auto:brand', '店铺 logo']];
    body.replaceChildren(
      el('p', { class: 'hint', text: '按会话名字从头像库里固定挑一张：同一个名字每次都是同一张。' }),
      el('div', { class: 'agrid' }, ...opts.map(([v, label]) => el('button', { type: 'button', class: c.avatar === v ? 'sel' : '', onclick: () => choose(v) }, bigThumb(v, c.name), el('span', { text: label })))),
    );
  }
}

// ---------- preview ----------
function deviceOf() { return DEVICES[scene.device || DEFAULT_DEVICE]; }
function renderPreview() {
  let html;
  try { html = renderer.renderHTML(scene); } catch (e) { status(`渲染失败：${e.message}`, true); return; }
  const dev = deviceOf();
  const frame = $('frame');
  frame.width = dev.width; frame.height = dev.height;
  frame.srcdoc = html;
  fitPhone();
  $('export-note').textContent = `导出 PNG 为 ${dev.width * dev.scale}×${dev.height * dev.scale}（${dev.scale}x）。`;
}
function fitPhone() {
  const dev = deviceOf();
  const stageW = $('stage').clientWidth - 24;
  const maxH = Math.max(420, window.innerHeight - 190);
  const s = Math.min(1, stageW / dev.width, maxH / dev.height);
  $('frame').style.transform = `scale(${s})`;
  $('phone').style.width = `${dev.width * s}px`;
  $('phone').style.height = `${dev.height * s}px`;
}

// ---------- export ----------
function download(name, blob) {
  const a = el('a', { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function baseName() {
  const n = (scene.name || '微信会话列表').replace(/[\\/:*?"<>|\s·]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  return n || 'wechat-mockup';
}
// Render the scene at real size in an off-screen iframe and rasterise that
// document with html-to-image at the device's pixel ratio.
export async function exportPNG() {
  const dev = deviceOf();
  const html = renderer.renderHTML(scene);
  const f = el('iframe', { width: String(dev.width), height: String(dev.height), 'aria-hidden': 'true' });
  f.style.cssText = `position:fixed;left:-${dev.width + 100}px;top:0;border:0;width:${dev.width}px;height:${dev.height}px`;
  document.body.append(f);
  try {
    await new Promise((ok) => { f.onload = ok; f.srcdoc = html; });
    const doc = f.contentDocument;
    await doc.fonts?.ready;
    await Promise.all([...doc.images].map((im) => (im.complete ? 0 : new Promise((r) => { im.onload = im.onerror = r; }))));
    const dataUrl = await window.htmlToImage.toPng(doc.documentElement, {
      width: dev.width, height: dev.height, pixelRatio: dev.scale, backgroundColor: '#ffffff', cacheBust: false,
    });
    return dataUrl;
  } finally { f.remove(); }
}

// ---------- wiring ----------
function wire() {
  for (const id of ['screen', 'device', 'sb-time', 'sb-battery', 'sb-charging', 'sb-percent', 'unread-total', 'tab-contacts', 'tab-discover', 'tab-me', 'wm-on', 'wm-text', 'chat-title', 'chat-backbadge', 'chat-placeholder', 'chat-navdiv'])
    $(id).addEventListener(id.startsWith('sb-time') || id.endsWith('-text') || id.includes('total') || id.includes('contacts') || id.includes('battery') || (id.startsWith('chat-') && id !== 'chat-navdiv') ? 'input' : 'change', readForm);
  $('add-msg').addEventListener('click', () => {
    scene.messages.push(MSG_TEMPLATES[$('add-msg-kind').value]());
    changed({ rows: true });
    const last = $('msgs').querySelector(`details[data-i="${scene.messages.length - 1}"]`);
    if (last) { last.open = true; last.scrollIntoView({ block: 'nearest' }); }
  });
  $('add-notice').addEventListener('click', () => {
    scene.notices.push({ account: '小林咖啡', avatar: 'brand-coffee', title: '订单状态通知', time: '刚刚', rows: [['订单号', '2026120100231'], ['状态', '已出餐，请到柜台取餐']] });
    changed({ rows: true });
  });
  $('add-feed').addEventListener('click', () => {
    scene.feed.push({ title: '新的贴图标题', author: '作者', likes: '128', image: 'auto:scenery' });
    changed({ rows: true });
  });
  $('preset').addEventListener('change', async (e) => {
    const v = e.target.value; e.target.value = '';
    if (!v) return;
    scene = await loadPreset(v === '__blank' ? null : v);
    syncForm(); paintScreenParts.last = scene.screen; changed({ rows: true });
    status('已套用预设');
  });
  $('add-row').addEventListener('click', () => {
    const c = ROW_TEMPLATES[$('add-kind').value]();
    scene.chats.push(c);
    changed({ rows: true });
    const last = $('rows').querySelector(`details[data-i="${scene.chats.length - 1}"]`);
    if (last) { last.open = true; last.scrollIntoView({ block: 'nearest' }); }
  });
  $('dl-png').addEventListener('click', async () => {
    status('正在生成 PNG…');
    try {
      const url = await exportPNG();
      download(`${baseName()}.png`, await (await fetch(url)).blob());
      status('PNG 已导出');
    } catch (e) { status(`PNG 导出失败：${e.message || e}`, true); }
  });
  $('dl-html').addEventListener('click', () => {
    download(`${baseName()}.html`, new Blob([renderer.renderHTML(scene)], { type: 'text/html' }));
    status('HTML 已导出（单文件，可直接嵌入方案页）');
  });
  $('copy-json').addEventListener('click', async () => {
    const txt = JSON.stringify(scene, null, 2);
    try { await navigator.clipboard.writeText(txt); status('场景 JSON 已复制'); }
    catch { $('import-text').value = txt; $('import-text').closest('details').open = true; $('import-text').select(); status('无法写入剪贴板：已放进下面的文本框并选中，按 ⌘C / Ctrl+C 复制'); }
  });
  $('dl-json').addEventListener('click', () => {
    download(`${baseName()}.json`, new Blob([JSON.stringify(scene, null, 2)], { type: 'application/json' }));
    status('场景 JSON 已下载');
  });
  $('import-file').addEventListener('change', async (e) => {
    const file = e.target.files[0]; e.target.value = '';
    if (file) importScene(await file.text());
  });
  $('import-apply').addEventListener('click', () => importScene($('import-text').value));
  window.addEventListener('resize', fitPhone);
}
function importScene(text) {
  try {
    const s = JSON.parse(text);
    if (!s || typeof s !== 'object') throw new Error('不是 JSON 对象');
    if (s.screen && !SCREEN_ARRAYS[s.screen]) throw new Error(`暂不支持界面 ${s.screen}，可用：${Object.keys(SCREEN_ARRAYS).join(' / ')}`);
    if (!validScene(s)) throw new Error(`缺少 ${SCREEN_ARRAYS[s.screen || 'chat-list'].join(' 或 ')} 数组`);
    if (s.version && !TOKENS[s.version]) throw new Error(`未知数值版本 ${s.version}`);
    scene = s; syncForm(); paintScreenParts.last = scene.screen; changed({ rows: true });
    status('已导入');
  } catch (e) { status(`导入失败：${e.message}`, true); }
}

boot().catch((e) => status(`加载失败：${e.message}`, true));
window.__wb = { exportPNG, get scene() { return scene; } };
