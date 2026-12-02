#!/usr/bin/env node
// MCP server (stdio, no dependencies) that lets an agent use the simulated
// WeChat like a phone: look at the screen, tap, go back, and inject what the
// outside world does (a service account pushes a notice, a friend sends a
// mini-program card, 49 hours pass).
//
// Claude Code:  claude mcp add wechat-sim -- node /path/to/scripts/mcp-server.mjs
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline';

const here = dirname(fileURLToPath(import.meta.url));
const { createWorld, act, view, targets, rulesFor, platformOf } = await import(join(here, '..', 'sim', 'world.js'));
const { comparePlans, toMarkdown } = await import(join(here, '..', 'sim', 'compare.js'));
const WORLDS = join(here, '..', 'sim', 'worlds');

let world = createWorld(JSON.parse(readFileSync(join(WORLDS, 'service-notice.json'), 'utf8')));
let browser = null;

async function png(scene) {
  const { renderHTML, DEVICES } = await import(join(here, '..', 'renderer', 'components.js'));
  const html = renderHTML(scene);
  const { chromium } = await import('playwright');
  browser ||= await chromium.launch();
  const dev = DEVICES[scene.device || 'iphone11'];
  const page = await browser.newPage({ viewport: { width: dev.width, height: dev.height }, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: 'load' });
  const buf = await page.screenshot();
  await page.close();
  return buf.toString('base64');
}

function state(extra = {}) {
  const scene = view(world);
  return { screen: scene.screen, targets: targets(world), lastStep: world.log[world.log.length - 1], ...extra, scene };
}

async function reply(withImage) {
  const s = state();
  const content = [{ type: 'text', text: JSON.stringify(s, null, 2) }];
  if (withImage) {
    try { content.push({ type: 'image', data: await png(s.scene), mimeType: 'image/png' }); }
    catch (e) { content.push({ type: 'text', text: `screenshot unavailable for this screen: ${e.message}` }); }
  }
  return { content };
}

const TOOLS = [
  { name: 'wechat_reset', description: 'Start over from a world: pass `world` (a world JSON object) or `name` of a bundled world (e.g. "service-notice"). Returns the first screen.',
    inputSchema: { type: 'object', properties: { world: { type: 'object' }, name: { type: 'string' }, screenshot: { type: 'boolean' } } } },
  { name: 'wechat_screen', description: 'What the user sees now: screen name, tappable targets (ids like chat:family, folder:service, notice:n0, msg:m3, sheet:ok) and the scene. screenshot=true adds a PNG.',
    inputSchema: { type: 'object', properties: { screenshot: { type: 'boolean' } } } },
  { name: 'wechat_tap', description: 'Tap a target id from wechat_screen, as the user would.',
    inputSchema: { type: 'object', properties: { target: { type: 'string' }, screenshot: { type: 'boolean' } }, required: ['target'] } },
  { name: 'wechat_back', description: 'Press back (closes a half-screen sheet first).',
    inputSchema: { type: 'object', properties: { screenshot: { type: 'boolean' } } } },
  { name: 'wechat_event', description: 'Something happens outside the phone. type: notice {account,title,fields,link,purpose} · kf {account,text,agent} · user-message {chat,text} (keyword replies arrive after wait:replies) · type {chat,text,replace} (types into the open chat field without sending: leaving keeps a [草稿] row; ending with @ in an iOS group opens 选择提醒的人) · scan {account,code} · receive {chat,message:{kind:text|link|miniprogram|image,text,title,appName,from,mention}} · follow {account} · subscribe-auth {account,count} · subscription-notice {account,title,fields} · mp-subscribe-message {appName,title,fields} · advance {hours,minutes}. Refused sends are logged with the rule and its source.',
    inputSchema: { type: 'object', properties: { event: { type: 'object' }, screenshot: { type: 'boolean' } }, required: ['event'] } },
  { name: 'wechat_log', description: 'Every step so far, each with the rule applied and its source on this world\'s platform (ios / android, from the world version): verified on a device, taken from docs, or assumed.',
    inputSchema: { type: 'object', properties: {} } },
  { name: 'wechat_compare', description: 'Compare reach plans: each plan = {name, channel, send:[events], watch:<list row id>, open:[taps]}. Runs every plan from the same starting world and reports delivered or not (and why), what the chat list shows (count / red dot / nothing), position, change in the 微信 (N) count, taps to the content, and which rules were not verified on a device. Pass `world` (object) or `worldName`.',
    inputSchema: { type: 'object', properties: { title: { type: 'string' }, world: { type: 'object' }, worldName: { type: 'string' }, plans: { type: 'array' } }, required: ['plans'] } },
  { name: 'wechat_rules', description: 'All behaviour rules the simulator applies. Each has `source` (verified / doc / assumed) for the current world\'s platform, `sources` per platform ({ios, android}) and a note. Pass platform ("ios" | "android") to resolve for the other one.',
    inputSchema: { type: 'object', properties: { platform: { type: 'string', enum: ['ios', 'android'] } } } },
];

async function call(name, args = {}) {
  switch (name) {
    case 'wechat_reset': {
      const seed = args.world || JSON.parse(readFileSync(join(WORLDS, `${(args.name || 'service-notice').replace(/[^\w-]/g, '')}.json`), 'utf8'));
      world = createWorld(seed); return reply(args.screenshot);
    }
    case 'wechat_screen': return reply(args.screenshot);
    case 'wechat_tap': world = act(world, { type: 'tap', target: args.target }); return reply(args.screenshot);
    case 'wechat_back': world = act(world, { type: 'back' }); return reply(args.screenshot);
    case 'wechat_event': world = act(world, args.event); return reply(args.screenshot);
    case 'wechat_log': return { content: [{ type: 'text', text: JSON.stringify(world.log, null, 2) }] };
    case 'wechat_compare': {
      const seed = args.world || JSON.parse(readFileSync(join(WORLDS, `${(args.worldName || 'service-notice').replace(/[^\w-]/g, '')}.json`), 'utf8'));
      const results = comparePlans(seed, args.plans);
      return { content: [{ type: 'text', text: toMarkdown(args.title || '方案对比', results) }, { type: 'text', text: JSON.stringify(results) }] };
    }
    case 'wechat_rules': { const platform = platformOf(args.platform || world.version); return { content: [{ type: 'text', text: JSON.stringify({ platform, rules: rulesFor(platform) }, null, 2) }] }; }
    default: throw new Error(`unknown tool ${name}`);
  }
}

const send = (msg) => process.stdout.write(JSON.stringify(msg) + '\n');
const rl = createInterface({ input: process.stdin });
let queue = Promise.resolve();
rl.on('line', (line) => { queue = queue.then(() => handle(line)); });
async function handle(line) {
  let msg; try { msg = JSON.parse(line); } catch { return; }
  const { id, method, params } = msg;
  if (id === undefined) return; // notifications
  try {
    if (method === 'initialize')
      return send({ jsonrpc: '2.0', id, result: { protocolVersion: params?.protocolVersion || '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'wechat-ui-sim', version: '0.2.0' } } });
    if (method === 'tools/list') return send({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
    if (method === 'tools/call') {
      try { return send({ jsonrpc: '2.0', id, result: await call(params.name, params.arguments) }); }
      catch (e) { return send({ jsonrpc: '2.0', id, result: { isError: true, content: [{ type: 'text', text: e.message }] } }); }
    }
    if (method === 'ping') return send({ jsonrpc: '2.0', id, result: {} });
    send({ jsonrpc: '2.0', id, error: { code: -32601, message: `method not found: ${method}` } });
  } catch (e) {
    send({ jsonrpc: '2.0', id, error: { code: -32603, message: e.message } });
  }
}
rl.on('close', () => { queue.then(async () => { if (browser) await browser.close(); process.exit(0); }); });
