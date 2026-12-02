// Play mode: use the simulated WeChat like a real user. The world state and
// its rules come from sim/world.js (the same engine the CLI and MCP server
// use); every screen is drawn by the shared renderer core.
import { createRenderer, ICON_NAMES } from '../skills/wechat-ui-sim/renderer/core.js';
import { createWorld, act, view, targets, RULES } from '../skills/wechat-ui-sim/sim/world.js';
import { loadOfficial } from './official.js';

const BASE = new URL('../skills/wechat-ui-sim/', import.meta.url);
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v != null) e.setAttribute(k, v);
  }
  for (const c of kids) if (c != null) e.append(c);
  return e;
};

let renderer, seed, world, history = [], actions = [];
const SRC = { verified: '已验证', doc: '文档', assumed: '推测' };

async function text(url) { const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} ${url}`); return r.text(); }
async function dataURL(url) {
  const b = await (await fetch(url)).blob();
  return new Promise((ok) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(b); });
}

async function boot() {
  toast('加载中…');
  const icons = Object.fromEntries(await Promise.all(ICON_NAMES.map(async (n) => [n, await text(new URL(`renderer/icons/${n}.svg`, BASE))])));
  const avatars = JSON.parse(await text(new URL('renderer/avatars/index.json', BASE)));
  const uris = {};
  await Promise.all(avatars.map(async (a) => { uris[a.id] = await dataURL(new URL(`renderer/avatars/${a.id}.jpg`, BASE)); }));
  const official = await loadOfficial(BASE, dataURL);
  renderer = createRenderer({ icons, avatars, avatarSrc: (id) => uris[id] || '', official });

  const worlds = JSON.parse(await text(new URL('sim/worlds/index.json', BASE)));
  for (const w of worlds) $('world').append(el('option', { value: w.file, text: w.label }));
  $('world').addEventListener('change', () => loadWorld($('world').value));
  $('btn-back').addEventListener('click', () => step({ type: 'back' }));
  $('btn-undo').addEventListener('click', undo);
  $('btn-reset').addEventListener('click', () => start());
  $('btn-copy').addEventListener('click', copyScript);
  for (const b of document.querySelectorAll('[data-adv]')) b.addEventListener('click', () => step({ type: 'advance', hours: Number(b.dataset.adv) }));
  window.addEventListener('resize', fit);
  // ?world=<url> loads a world kept elsewhere (e.g. a private pack); relative image
  // paths inside it resolve against that world file.
  const ext = new URLSearchParams(location.search).get('world');
  if (ext) {
    const u = new URL(ext, location.href).href;
    $('world').prepend(el('option', { value: u, text: '（外部）' + decodeURIComponent(u.split('/').slice(-2).join('/')) }));
    $('world').value = u;
    await loadWorld(u);
  } else await loadWorld(worlds[0].file);
  toast('');
}

async function loadWorld(file) {
  const url = /^https?:|^\/|^\./.test(file) ? new URL(file, location.href) : new URL(`sim/worlds/${file}`, BASE);
  seed = absolutize(JSON.parse(await text(url)), url);
  start();
}

// Image paths in a world (img/x.jpg) become absolute so the phone iframe finds them.
function absolutize(v, base) {
  if (typeof v === 'string' && /^(?!data:|https?:|<)[\w./-]+\.(png|jpe?g|webp|gif|svg)$/i.test(v)) return new URL(v, base).href;
  if (Array.isArray(v)) return v.map((x) => absolutize(x, base));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, absolutize(x, base)]));
  return v;
}

function start() {
  world = createWorld(seed); history = []; actions = [];
  buildEventControls();
  draw();
}

function step(a) {
  try {
    const before = world;
    const next = act(world, a);
    history.push(before); actions.push(a); world = next;
    const last = world.log[world.log.length - 1];
    if (last && /失败|不允许|收不到/.test(last.text)) toast(last.text);
  } catch (e) { toast(e.message); }
  draw();
}

function undo() {
  if (!history.length) return;
  world = history.pop(); actions.pop(); draw();
}

// ---------- phone ----------
function draw() {
  const scene = view(world);
  let html;
  try { html = renderer.renderHTML(scene); }
  catch (e) { html = `<!doctype html><meta charset=utf-8><body style="font:15px -apple-system;padding:120px 24px;color:#666;text-align:center">这个界面还没做：${scene.screen}<br><br>按「返回」回去</body>`; }
  // Make every tappable element look tappable and report taps to the parent.
  html = html.replace('</head>', '<style>[data-sim]{cursor:pointer}[data-sim]:hover{filter:brightness(.97)}</style></head>');
  const f = $('phone');
  f.onload = () => {
    const doc = f.contentDocument;
    doc.addEventListener('click', (e) => {
      const t = e.target.closest('[data-sim]');
      if (t) step({ type: 'tap', target: t.dataset.sim });
    });
  };
  f.srcdoc = html;
  fit();
  // The real splash lasts about a second, then the page appears.
  clearTimeout(window.__splash);
  if (scene.screen === 'miniprogram' && scene.splash) window.__splash = setTimeout(() => step({ type: 'tap', target: 'mp:continue' }), 1100);
  // The account is typing: the reply lands about a second and a half later.
  else if (scene.screen === 'chat' && scene.typing) window.__splash = setTimeout(() => step({ type: 'tap', target: 'wait:replies' }), 1500);
  drawTargets();
  drawLog();
  $('screen-note').textContent = noteFor(scene.screen);
}

function noteFor(screen) {
  return {
    'chat-list': '会话列表：点会话或「服务号」入口',
    'service-folder': '「服务号」入口里面：点通知卡片进入服务号会话',
    chat: '会话页：点卡片打开；左上角返回',
    miniprogram: '小程序：右上角胶囊 ··· 打开菜单，⦿ 关闭回到会话',
    webview: '网页（方案自己的页面，这里只是占位）',
  }[screen] || '';
}

function fit() {
  const wrap = document.querySelector('.phone-wrap');
  const f = $('phone');
  f.style.transform = `scale(${wrap.clientWidth / 414})`;
}

function drawTargets() {
  const box = $('targets'); box.replaceChildren();
  for (const t of targets(world)) box.append(el('button', { type: 'button', text: t.label || t.id, title: t.id, onclick: () => step({ type: 'tap', target: t.id }) }));
}

function drawLog() {
  const ol = $('log'); ol.replaceChildren();
  for (const l of world.log) {
    const li = el('li', { class: /失败|不允许|收不到/.test(l.text) ? 'fail' : '' });
    if (l.source) li.append(el('span', { class: `src ${l.source}`, text: SRC[l.source], title: RULES[l.rule]?.note || '' }));
    li.append(document.createTextNode(l.text));
    ol.append(li);
  }
  ol.scrollTop = ol.scrollHeight;
}

// ---------- outside events ----------
function buildEventControls() {
  const sel = $('ev-chat'); sel.replaceChildren();
  for (const c of world.chats) sel.append(el('option', { value: c.id, text: `${c.name}${c.kind === 'service' ? '（服务号）' : c.kind === 'group' ? '（群）' : ''}` }));
  const svc = world.chats.find((c) => c.kind === 'service') || world.chats.find((c) => c.kind === 'group');
  if (svc) sel.value = svc.id;
  const box = $('ev-btns'); box.replaceChildren();
  const val = () => $('ev-text').value.trim() || '通知';
  const target = () => sel.value;
  const kindOf = () => world.chats.find((c) => c.id === target())?.kind;
  const B = (label, fn) => box.append(el('button', { type: 'button', text: label, onclick: fn }));
  const tpl = seed.noticeTemplate;
  B('推模板消息', () => step(tpl ? { type: 'notice', account: target(), ...tpl } : { type: 'notice', account: target(), title: val(), fields: [['内容', val()], ['时间', '今天']], link: Object.keys(seed.pages || {})[0] }));
  B('推营销模板（会被拒）', () => step({ type: 'notice', account: target(), title: val(), purpose: 'marketing' }));
  B('客服发消息', () => step({ type: 'kf', account: target(), agent: '客服', text: val() }));
  B('用户发消息', () => step({ type: 'user-message', chat: target(), text: val() }));
  B('授权一次订阅', () => step({ type: 'subscribe-auth', account: target() }));
  B('发订阅通知', () => step({ type: 'subscription-notice', account: target(), title: val(), fields: [['内容', val()]] }));
  B('关注', () => step({ type: 'follow', account: target() }));
  B('收到文字', () => step({ type: 'receive', chat: target(), message: { from: kindOf() === 'group' ? '群成员' : undefined, text: val() } }));
  B('收到小程序卡片', () => step({ type: 'receive', chat: target(), message: { from: kindOf() === 'group' ? '群成员' : undefined, kind: 'miniprogram', appName: '示例小程序', appIcon: 'brand-shop', title: val() } }));
  for (const c of world.chats.filter((x) => x.kind === 'service')) {
    for (const [code, v] of Object.entries(c.codes || {})) B(`扫「${v.label || code}」`, () => step({ type: 'scan', account: c.id, code }));
    for (const kw of Object.keys(c.keywords || {})) B(`给${c.name}发「${kw}」`, () => step({ type: 'user-message', chat: c.id, text: kw }));
  }
  B('小程序订阅消息', () => step({ type: 'mp-subscribe-message', appName: '示例小程序', title: val(), fields: [['内容', val()]] }));
}

async function copyScript() {
  const script = { world: $('world').value, steps: actions };
  const txt = JSON.stringify(script, null, 2);
  try { await navigator.clipboard.writeText(txt); toast('已复制：可以交给 Agent 用 wechat_event / wechat_tap 回放'); }
  catch { toast('复制失败，请在开发者工具里查看'); console.log(txt); }
}

let toastTimer;
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.toggle('on', !!msg);
  clearTimeout(toastTimer); if (msg) toastTimer = setTimeout(() => t.classList.remove('on'), 3000);
}

boot().catch((e) => toast(`加载失败：${e.message}`));
