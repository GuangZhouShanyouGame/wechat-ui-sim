#!/usr/bin/env node
// Drive the simulated WeChat like a user, one command at a time.
// The session lives in a JSON file so an agent can call this repeatedly.
//
//   sim.mjs new <world.json> [--platform ios|android]   start a session from a world file
//   sim.mjs screen [--png out.png]      what is on screen + tappable targets (JSON)
//   sim.mjs tap <target>                e.g. chat:family, folder:service, notice:n0, msg:m3, sheet:ok
//   sim.mjs back
//   sim.mjs event '<json>'              outside events: {"type":"notice","account":"coffee","title":"..."}
//                                       {"type":"kf",...} {"type":"receive","chat":"family","message":{...}}
//                                       {"type":"follow","account":"..."} {"type":"advance","hours":49}
//   sim.mjs log                         every step so far, with the source of each rule on this platform
//   sim.mjs rules [--platform ios|android]  every rule with its source on that platform (default: the session's)
//
// Options: --session <file> (default ./.wechat-sim-session.json)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const { createWorld, act, view, targets, rulesFor, platformOf } = await import(join(here, '..', 'sim', 'world.js'));

const argv = process.argv.slice(2);
const opt = (k) => { const i = argv.indexOf(k); if (i < 0) return undefined; const v = argv[i + 1]; argv.splice(i, 2); return v; };
const sessionPath = resolve(opt('--session') || '.wechat-sim-session.json');
const pngOut = opt('--png');
const platformOpt = opt('--platform');
const PLATFORM_SEED = { ios: { version: 'ios-8.0.80', device: 'iphone11' }, android: { version: 'android-8.0.79', device: 'xiaomi17promax' } };
const [cmd, ...rest] = argv;

const load = () => {
  if (!existsSync(sessionPath)) throw new Error(`no session at ${sessionPath}; run: sim.mjs new <world.json>`);
  return JSON.parse(readFileSync(sessionPath, 'utf8'));
};
const save = (w) => writeFileSync(sessionPath, JSON.stringify(w));

async function report(w, extra = {}) {
  const scene = view(w);
  const out = { screen: scene.screen, targets: targets(w), ...extra, scene };
  if (pngOut) out.png = await renderPng(scene, pngOut);
  const last = w.log[w.log.length - 1];
  if (last) out.lastStep = last;
  console.log(JSON.stringify(out, null, 2));
}

async function renderPng(scene, path) {
  try {
    const { renderHTML, DEVICES } = await import(join(here, '..', 'renderer', 'components.js'));
    const html = renderHTML(scene);
    const { chromium } = await import('playwright');
    const dev = DEVICES[scene.device || 'iphone11'];
    const browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: dev.width, height: dev.height }, deviceScaleFactor: dev.scale });
    await page.setContent(html, { waitUntil: 'load' });
    await page.screenshot({ path });
    await browser.close();
    return resolve(path);
  } catch (e) {
    return `not rendered: ${e.message}`;
  }
}

try {
  switch (cmd) {
    case 'new': {
      const seed = JSON.parse(readFileSync(rest[0], 'utf8'));
      if (platformOpt && !PLATFORM_SEED[platformOpt]) throw new Error(`unknown platform ${platformOpt}; use ios or android`);
      const w = createWorld({ ...seed, ...(platformOpt ? PLATFORM_SEED[platformOpt] : {}) }); save(w); await report(w, { session: sessionPath }); break;
    }
    case 'screen': await report(load()); break;
    case 'tap': { const w = act(load(), { type: 'tap', target: rest[0] }); save(w); await report(w); break; }
    case 'back': { const w = act(load(), { type: 'back' }); save(w); await report(w); break; }
    case 'event': { const w = act(load(), JSON.parse(rest.join(' '))); save(w); await report(w); break; }
    case 'log': console.log(JSON.stringify(load().log, null, 2)); break;
    case 'rules': { const platform = platformOf(platformOpt || (existsSync(sessionPath) ? load().version : 'ios')); console.log(JSON.stringify({ platform, rules: rulesFor(platform) }, null, 2)); break; }
    default:
      console.log('usage: sim.mjs new <world.json> [--platform ios|android] | screen [--png f] | tap <target> | back | event <json> | log | rules [--platform p]  [--session file]');
      process.exit(cmd ? 1 : 0);
  }
} catch (e) {
  console.error(JSON.stringify({ error: e.message }));
  process.exit(1);
}
