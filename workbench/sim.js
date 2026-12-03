// The public page: the simulator as an agent uses it. The phone is live (tap it like a user);
// every step is shown as the MCP call an agent would make, with the rule and its source.
// World state and rules come from sim/world.js (same engine as the CLI and MCP server);
// screens are drawn by the shared renderer core with WeChat's own artwork.
import { createRenderer, ICON_NAMES, DEVICES } from '../skills/wechat-ui-sim/renderer/core.js';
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

const PLATFORMS = {
  ios: { version: 'ios-8.0.80', device: 'iphone11' },
  android: { version: 'android-8.0.79', device: 'xiaomi17promax' },
};
// Each scenario: a world, the question a user would put to their agent, and the steps the
// agent would take to answer it (taps name a target pattern, resolved against the live screen).
const SCENARIOS = [
  {
    id: 'notice', label: '服务号推送', world: 'service-notice.json',
    prompt: '我们给关注用户推了一条模板通知。用户打开微信，第一眼看到什么？要点几下才能看到内容？',
    demo: [
      { type: 'notice', account: 'coffee', title: '积分到期提醒', fields: [['积分', '1,280 分'], ['到期时间', '12 月 31 日']] },
      { tap: /^folder:service/ }, { tap: /^notice:/ },
    ],
  },
  {
    id: 'mp', label: '群里的小程序', world: 'group-miniprogram.json',
    prompt: '家长把我们的小程序卡片转到班级群，其他家长点开会经过哪些界面？填家长信息时点「获取手机号」，微信弹出什么？',
    demo: [{ tap: /^chat:class/ }, { tap: /^msg:/ }, { tap: /^mp:continue$/ }, { tap: /^hot:0$/ }, { tap: /^hot:1$/ }],
  },
  {
    id: 'flow', label: '关注到分享全流程', world: 'xiaolin-full-flow.json',
    prompt: '新用户扫码关注我们的服务号、订阅一页内容，再把它分享到群。整条路径在微信里长什么样？哪些环节没在真机上验证过？',
    demo: [{ type: 'scan', account: 'svc', code: 'sub' }, { tap: /^chat:svc|^folder:service/ }],
  },
  {
    id: 'oa', label: '关注订阅号', world: 'oa-follow.json',
    prompt: '用户关注我们的公众号后，欢迎语在哪里能看到？会有红点吗？',
    demo: [{ type: 'follow', account: 'study' }, { tap: /^folder:oa$/ }, { tap: /^oa:dm$/ }],
  },
  {
    // A step with `on` plays on that platform only: iOS rows swipe (no 置顶 there), Android rows long-press.
    id: 'rows', label: '置顶和标为未读', world: 'row-actions.json',
    prompt: '用户把我们的服务号置顶、标为未读，或者让某个会话「不显示」，会话列表会怎么变？iOS 和安卓一样吗？',
    demo: [
      { tap: /^hold:coffee$/ }, { tap: /^rowmenu:unread$/ },
      { tap: /^hold:chen$/, on: 'android' }, { tap: /^rowmenu:pin$/, on: 'android' },
      { tap: /^chat:coffee$/, on: 'ios' }, { type: 'back', on: 'ios' },
      { tap: /^hold:files$/ }, { tap: /^rowmenu:hide$/ }, { tap: /^rowmenu:hide$/, on: 'ios' },
      { tap: /^sheet:ok$/, on: 'android' }, { tap: /^rowhide:confirm$/, on: 'android' },
    ],
  },
  {
    // The input area of a group chat: 表情 / + panels, 按住 说话, 引用 and 撤回 (iOS asks first, Android does not).
    id: 'input', label: '群聊输入区', world: 'group-chat-input.json',
    prompt: '群里有人 @ 了用户、发了语音。用户回一句引用、发个表情，再撤回一条，界面会怎么变？',
    demo: [
      { tap: /^chat:hike$/ }, { tap: /^input:emoji$/ }, { tap: /^panel:tab-fav$/, on: 'ios' }, { tap: /^panel:sticker-dice$/, on: 'ios' },
      { tap: /^input:keyboard$/ }, { tap: /^input:plus$/ }, { tap: /^input:keyboard$/ },
      { tap: /^msghold:a1$/ }, { tap: /^msgact:quote$/ },
      { tap: /^input:voice$/ }, { tap: /^input:hold$/ }, { tap: /^input:cancel$/ },
    ],
  },
  {
    // 文件传输助手 holding the loop-22 cards; 多选 two of them and 合并转发 back to 文件传输助手, then open the 聊天记录.
    id: 'forward', label: '合并转发', world: 'file-helper-cards.json',
    prompt: '用户把几条消息（名片、视频）合并转发给别人，对方看到的聊天记录卡片和点开后的页面长什么样？',
    demo: [
      { tap: /^chat:files$/ }, { tap: /^msghold:m0_1$/ }, { tap: /^msgact:multi$/ }, { tap: /^ms:toggle:4$/ }, { tap: /^ms:forward$/ },
      { tap: /^sheet:fwd-merge$/ }, { tap: /^pick:files$/ }, { tap: /^sheet:send$/ }, { tap: /^msg:s/ },
    ],
  },
];
const SRC = { verified: '已验证', doc: '文档', assumed: '推测' };

let renderer, scenario, seed, platform = 'ios', world, steps = [], demoTimer;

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

  for (const s of SCENARIOS) $('scenes').append(el('button', { type: 'button', role: 'tab', 'data-id': s.id, text: s.label, onclick: () => pick(s) }));
  for (const b of document.querySelectorAll('[data-plat]')) b.addEventListener('click', () => {
    platform = b.dataset.plat;
    for (const x of document.querySelectorAll('[data-plat]')) x.classList.toggle('on', x === b);
    if (seed) start();
  });
  for (const b of document.querySelectorAll('[data-copy]')) b.addEventListener('click', () => copy($(b.dataset.copy).textContent, '已复制'));
  for (const b of document.querySelectorAll('[data-inst]')) b.addEventListener('click', () => {
    for (const x of document.querySelectorAll('[data-inst]')) {
      x.setAttribute('aria-selected', String(x === b));
      $(`cmd-${x.dataset.inst}`).hidden = x !== b;
    }
    $('cmd-copy').dataset.copy = `cmd-${b.dataset.inst}`;
  });
  $('btn-back').addEventListener('click', () => step({ type: 'back' }));
  $('btn-undo').addEventListener('click', undo);
  $('btn-reset').addEventListener('click', () => start());
  $('btn-copy').addEventListener('click', () => copy(JSON.stringify({ world: scenario.world, platform, steps: steps.map((s) => s.action) }, null, 2), '回放脚本已复制：交给 Agent 用 wechat_reset + wechat_tap / wechat_event 回放'));
  $('copy-scene').addEventListener('click', () => copy(JSON.stringify(view(world), null, 2), '场景 JSON 已复制：Agent 用 render 就能出同一张图'));
  $('dl-png').addEventListener('click', exportPNG);
  $('world-apply').addEventListener('click', applyWorldJSON);
  window.addEventListener('resize', fit);

  // ?world=<url> loads a world kept elsewhere (e.g. a private pack); relative image paths
  // inside it resolve against that world file.
  const q = new URLSearchParams(location.search);
  if (q.get('platform') === 'android') document.querySelector('[data-plat="android"]').click();
  const ext = q.get('world');
  if (ext) {
    const url = new URL(ext, location.href);
    scenario = { id: 'ext', label: '外部场景', world: url.href, prompt: '（外部场景）你想让 Agent 在这里验证什么？', demo: [] };
    seed = absolutize(JSON.parse(await text(url)), url);
    start();
  } else await pick(SCENARIOS.find((s) => s.id === q.get('scene')) || SCENARIOS[0]);
  toast('');
}

async function pick(s) {
  scenario = s;
  for (const b of $('scenes').children) b.setAttribute('aria-selected', String(b.dataset.id === s.id));
  const url = new URL(`sim/worlds/${s.world}`, BASE);
  seed = absolutize(JSON.parse(await text(url)), url);
  start({ demo: true });
}

// Image paths in a world (img/x.jpg) become absolute so the phone iframe finds them.
function absolutize(v, base) {
  if (typeof v === 'string' && /^(?!data:|https?:|<)[\w./-]+\.(png|jpe?g|webp|gif|svg)$/i.test(v)) return new URL(v, base).href;
  if (Array.isArray(v)) return v.map((x) => absolutize(x, base));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, absolutize(x, base)]));
  return v;
}

function start({ demo = false } = {}) {
  clearTimeout(demoTimer);
  world = createWorld({ ...seed, ...PLATFORMS[platform] });
  steps = [];
  $('prompt').textContent = `「${scenario.prompt}」`;
  $('world-json').value = JSON.stringify(seed, null, 1);
  buildEvents();
  draw();
  const demoSteps = scenario.demo.filter((d) => !d.on || d.on === platform).map(({ on, ...d }) => d);
  if (demo && demoSteps.length) playDemo(demoSteps);
}

// The agent's first moves, played slowly so the reader can follow; any tap of theirs stops it.
function playDemo(queue) {
  const next = queue.shift();
  if (!next) return;
  demoTimer = setTimeout(() => {
    if (next.tap) {
      const t = targets(world).find((x) => next.tap.test(x.id));
      if (!t) return;
      step({ type: 'tap', target: t.id }, true);
    } else step(next, true);
    playDemo(queue);
  }, 1300);
}

function step(a, fromDemo = false) {
  if (!fromDemo) clearTimeout(demoTimer);
  try {
    const before = world;
    const n = world.log.length;
    world = act(world, a);
    steps.push({ action: a, before, logs: world.log.slice(n) });
    const last = world.log[world.log.length - 1];
    if (last && /失败|不允许|收不到/.test(last.text)) toast(last.text);
  } catch (e) { toast(e.message); }
  draw();
}

function undo() {
  clearTimeout(demoTimer);
  const s = steps.pop();
  if (s) { world = s.before; draw(); }
}

// ---------- phone ----------
function draw() {
  const scene = view(world);
  let html;
  try { html = renderer.renderHTML(scene); }
  catch { html = `<!doctype html><meta charset=utf-8><body style="font:15px -apple-system;padding:120px 24px;color:#666;text-align:center">这个界面还没做：${scene.screen}<br><br>按「返回」回去</body>`; }
  html = html.replace('</head>', '<style>[data-sim]{cursor:pointer}[data-sim]:hover{filter:brightness(.97)}</style></head>');
  const f = $('phone');
  f.onload = () => {
    f.contentDocument.addEventListener('click', (e) => {
      const t = e.target.closest('[data-sim]');
      if (t) step({ type: 'tap', target: t.dataset.sim });
    });
  };
  f.srcdoc = html;
  fit();
  // The real splash lasts about a second; a typing account replies about 1.5 s later.
  clearTimeout(window.__auto);
  if (scene.screen === 'miniprogram' && (scene.splash || scene.loading)) window.__auto = setTimeout(() => step({ type: 'tap', target: 'mp:continue' }, true), 1100);
  else if (scene.screen === 'chat' && (scene.typing || scene.pendingReplies)) window.__auto = setTimeout(() => step({ type: 'tap', target: 'wait:replies' }, true), 1500);
  drawCalls();
  $('screen-note').textContent = noteFor(scene.screen);
}

function noteFor(screen) {
  return {
    'chat-list': '直接点会话或「服务号」入口',
    'service-folder': '点通知卡片进入服务号会话',
    chat: '点卡片打开；左上角返回',
    miniprogram: '右上角胶囊 ··· 打开菜单，⦿ 关闭',
    webview: '网页（页面内容是占位）',
    'oa-folder': '点「N条新通知」看私信',
    'oa-messages': '留言 / 赞 / 私信；左上角返回',
    'oa-following': '只列订阅号；左上角返回',
  }[screen] || '';
}

function fit() {
  const d = DEVICES[world?.device] || DEVICES.iphone11;
  const wrap = $('phone-wrap'), f = $('phone');
  wrap.style.aspectRatio = `${d.width}/${d.height}`;
  f.width = d.width; f.height = d.height;
  f.style.width = `${d.width}px`; f.style.height = `${d.height}px`;
  f.style.transform = `scale(${wrap.clientWidth / d.width})`;
}

// ---------- the agent's view ----------
function callOf(a) {
  if (a.type === 'tap') return ['wechat_tap', { target: a.target }];
  if (a.type === 'back') return ['wechat_back', {}];
  return ['wechat_event', { event: a }];
}
function drawCalls() {
  const ol = $('calls'); ol.replaceChildren();
  const s0 = view(createWorld({ ...seed, ...PLATFORMS[platform] }));
  ol.append(el('li', {}, el('code', { text: `wechat_reset({ name: "${scenario.world.replace(/\.json$/, '').split('/').pop()}" })` }),
    el('div', { class: 'ret', text: `→ ${s0.screen}，可点：${targets(createWorld({ ...seed, ...PLATFORMS[platform] })).slice(0, 4).map((t) => t.id).join(' ')}…` })));
  for (const s of steps) {
    const [name, args] = callOf(s.action);
    const li = el('li', {}, el('code', { text: `${name}(${JSON.stringify(args)})` }));
    for (const l of s.logs) {
      const r = el('div', { class: `ret${/失败|不允许|收不到/.test(l.text) ? ' fail' : ''}` }, '→ ');
      if (l.source) r.append(el('span', { class: `src ${l.source}`, text: SRC[l.source], title: RULES[l.rule]?.note || '' }));
      r.append(document.createTextNode(l.text));
      li.append(r);
    }
    ol.append(li);
  }
  ol.append(el('li', { class: 'now' }, el('code', { text: 'wechat_screen({ screenshot: true })' }),
    el('div', { class: 'ret', text: `→ 手机上这张图（${view(world).screen}）` })));
  ol.scrollTop = ol.scrollHeight;
}

// ---------- outside events ----------
function buildEvents() {
  const box = $('ev-btns'); box.replaceChildren();
  const B = (label, fn) => box.append(el('button', { type: 'button', text: label, onclick: fn }));
  const svc = world.chats.find((c) => c.kind === 'service');
  const grp = world.chats.find((c) => c.kind === 'group');
  const tpl = seed.noticeTemplate;
  if (svc) {
    B('服务号推通知', () => step(tpl ? { type: 'notice', account: svc.id, ...tpl } : { type: 'notice', account: svc.id, title: '积分到期提醒', fields: [['积分', '1,280 分'], ['到期时间', '12 月 31 日']] }));
    B('客服发消息', () => step({ type: 'kf', account: svc.id, agent: '客服', text: '你好，有什么可以帮你？' }));
    for (const [code, v] of Object.entries(svc.codes || {})) B(`扫「${v.label || code}」`, () => step({ type: 'scan', account: svc.id, code }));
  }
  if (grp) {
    // typing needs the group chat open: step() shows the engine's error as a toast otherwise
    B('在群输入框打字', () => step({ type: 'type', chat: grp.id, text: '明早见' }));
    B('在群输入框输入 @', () => step({ type: 'type', chat: grp.id, text: '@' }));
  }
  if (grp) B('群里来了小程序卡片', () => step({ type: 'receive', chat: grp.id, message: { from: '群成员', kind: 'miniprogram', appName: '示例小程序', appIcon: 'brand-shop', title: '本周练习已更新' } }));
  B('过 48 小时', () => step({ type: 'advance', hours: 48 }));
}

// ---------- exports ----------
async function exportPNG() {
  const d = DEVICES[world.device];
  const f = el('iframe', { width: String(d.width), height: String(d.height), 'aria-hidden': 'true' });
  f.style.cssText = `position:fixed;left:-${d.width + 100}px;top:0;border:0;width:${d.width}px;height:${d.height}px`;
  document.body.append(f);
  try {
    await new Promise((ok) => { f.onload = ok; f.srcdoc = renderer.renderHTML(view(world)); });
    const doc = f.contentDocument;
    await doc.fonts?.ready;
    await Promise.all([...doc.images].map((im) => (im.complete ? 0 : new Promise((r) => { im.onload = im.onerror = r; }))));
    const url = await window.htmlToImage.toPng(doc.documentElement, { width: d.width, height: d.height, pixelRatio: d.scale, backgroundColor: '#ffffff' });
    const a = el('a', { href: url, download: `wechat-${platform}-${view(world).screen}.png` });
    document.body.append(a); a.click(); a.remove();
    toast('PNG 已导出');
  } catch (e) { toast(`导出失败：${e.message || e}`); } finally { f.remove(); }
}

function applyWorldJSON() {
  try {
    const s = JSON.parse($('world-json').value);
    if (!s || !Array.isArray(s.chats)) throw new Error('缺少 chats 数组');
    seed = s; scenario = { ...scenario, demo: [] };
    start(); toast('已应用');
  } catch (e) { toast(`应用失败：${e.message}`); }
}

async function copy(txt, ok) {
  try { await navigator.clipboard.writeText(txt); toast(ok); }
  catch { toast('无法写入剪贴板'); console.log(txt); }
}

let toastTimer;
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.toggle('on', !!msg);
  clearTimeout(toastTimer); if (msg) toastTimer = setTimeout(() => t.classList.remove('on'), 3200);
}

boot().catch((e) => toast(`加载失败：${e.message}`));
