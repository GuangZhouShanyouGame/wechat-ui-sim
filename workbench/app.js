// Designer workbench: a form over a scene object, rendered live by the same
// renderer core the agent skill uses (skills/wechat-ui-sim/renderer/core.js).
import {
  createRenderer, ICON_NAMES, DEVICES, SCREEN_STATUS, DEFAULT_DEVICE, DEFAULT_VERSION, TOKENS,
} from '../skills/wechat-ui-sim/renderer/core.js';

const BASE = new URL('../skills/wechat-ui-sim/', import.meta.url);
const STORE_KEY = 'wechat-ui-sim.scene.v1';
const PRESETS = [
  { file: 'chat-list-brand.json', label: '品牌号置顶 + 两个折叠入口' },
  { file: 'chat-list-new-follower.json', label: '刚关注服务号（两个折叠入口）' },
  { file: null, label: '空白会话列表' },
];
const DEVICE_LABEL = {
  iphone11: 'iPhone 11（414×896 @2x，已校准）',
  iphone15pro: 'iPhone 15 Pro（393×852 @3x）',
  'iphone-se': 'iPhone SE（375×667 @2x）',
};
const CAT_LABEL = { all: '全部', person: '人像', pet: '宠物', scenery: '风景美食', cartoon: '卡通', brand: '店铺 logo' };
const BUILTIN_LABEL = { 'oa-folder': '「公众号」入口', 'service-folder': '「服务号」入口', 'file-helper': '文件传输助手', 'service-notice': '服务通知' };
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
  renderer = createRenderer({ icons, avatars, avatarSrc: (id) => avatarUris[id] || '' });

  for (const [k] of Object.entries(DEVICES)) $('device').append(el('option', { value: k, text: DEVICE_LABEL[k] || k }));
  for (const p of PRESETS) $('preset').append(el('option', { value: p.file ?? '__blank', text: p.label }));

  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch { /* storage may be blocked */ }
  scene = saved && Array.isArray(saved.chats) ? saved : await loadPreset(PRESETS[0].file);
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
  paintCalibration();
}
function readForm() {
  scene.screen = $('screen').value;
  scene.device = $('device').value;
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
  paintCalibration();
  changed();
}
function clampNum(v, lo, hi, dflt) { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : dflt; }

function paintCalibration() {
  const box = $('calib');
  box.replaceChildren();
  const st = SCREEN_STATUS[scene.screen || 'chat-list'];
  const version = scene.version || DEFAULT_VERSION;
  if (st?.calibrated) box.append(el('span', { class: 'pill ok', text: `已校准：${st.against}` }));
  else box.append(el('span', { class: 'pill warn', text: '未校准：此界面还没有和真机对过' }));
  box.append(el('span', { class: 'pill', text: `数值版本 ${version}` }));
  if ((scene.device || DEFAULT_DEVICE) !== 'iphone11')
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

// ---------- avatar picker ----------
let pickRow = -1, pickTab = 'library', pickCat = 'all', groupSel = [];
function openPicker(i) {
  pickRow = i;
  const a = scene.chats[i].avatar;
  groupSel = a && a.group ? a.group.filter((x) => typeof x === 'string') : [];
  pickTab = a && a.group ? 'group' : (a && typeof a === 'object' && 'text' in a) ? 'letter' : (BUILTIN_LABEL[a] ? 'builtin' : 'library');
  paintPicker();
  $('picker').showModal();
}
function choose(avatar) {
  scene.chats[pickRow].avatar = avatar;
  $('picker').close();
  changed({ rows: true });
}
function paintPicker() {
  const tabs = [['library', '照片库'], ['builtin', '入口图标'], ['letter', '文字头像'], ['group', '群头像'], ['auto', '按名字自动']];
  $('picker-tabs').replaceChildren(...tabs.map(([k, label]) => el('button', {
    type: 'button', role: 'tab', 'aria-selected': String(k === pickTab), text: label,
    onclick: () => { pickTab = k; paintPicker(); },
  })));
  const body = $('picker-body');
  const c = scene.chats[pickRow];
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
  for (const id of ['screen', 'device', 'sb-time', 'sb-battery', 'sb-charging', 'sb-percent', 'unread-total', 'tab-contacts', 'tab-discover', 'tab-me', 'wm-on', 'wm-text'])
    $(id).addEventListener(id.startsWith('sb-time') || id.endsWith('-text') || id.includes('total') || id.includes('contacts') || id.includes('battery') ? 'input' : 'change', readForm);
  $('preset').addEventListener('change', async (e) => {
    const v = e.target.value; e.target.value = '';
    if (!v) return;
    scene = await loadPreset(v === '__blank' ? null : v);
    syncForm(); changed({ rows: true });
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
    if (!s || typeof s !== 'object' || !Array.isArray(s.chats)) throw new Error('缺少 chats 数组');
    if (s.screen && s.screen !== 'chat-list') throw new Error(`暂不支持界面 ${s.screen}，目前只有 chat-list`);
    if (s.version && !TOKENS[s.version]) throw new Error(`未知数值版本 ${s.version}`);
    scene = s; syncForm(); changed({ rows: true });
    status('已导入');
  } catch (e) { status(`导入失败：${e.message}`, true); }
}

boot().catch((e) => status(`加载失败：${e.message}`, true));
window.__wb = { exportPNG, get scene() { return scene; } };
