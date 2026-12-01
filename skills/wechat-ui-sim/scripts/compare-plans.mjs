#!/usr/bin/env node
// Compare reach plans on the simulated WeChat.
//   compare-plans.mjs plans.json            -> Markdown table
//   compare-plans.mjs plans.json --json     -> full results
//   compare-plans.mjs plans.json --png dir  -> also the chat list after each plan's send, as PNG
import { readFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const { comparePlans, toMarkdown } = await import(join(here, '..', 'sim', 'compare.js'));
const { createWorld, act, view } = await import(join(here, '..', 'sim', 'world.js'));
const args = process.argv.slice(2);
if (!args[0]) { console.log('usage: compare-plans.mjs plans.json [--json] [--png dir]'); process.exit(1); }
const plansPath = resolve(args[0]);
const spec = JSON.parse(readFileSync(plansPath, 'utf8'));
const worldPath = [join(dirname(plansPath), spec.world), join(here, '..', 'sim', 'worlds', spec.world)].find((p) => { try { readFileSync(p); return true; } catch { return false; } });
const seed = JSON.parse(readFileSync(worldPath, 'utf8'));
const results = comparePlans(seed, spec.plans);
const pi = args.indexOf('--png');
if (pi >= 0) {
  const dir = resolve(args[pi + 1]); mkdirSync(dir, { recursive: true });
  const { renderHTML, DEVICES } = await import(join(here, '..', 'renderer', 'components.js'));
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  for (const [i, plan] of spec.plans.entries()) {
    let w = createWorld(seed); for (const a of plan.send || []) w = act(w, a);
    const scene = view(w); const dev = DEVICES[scene.device || 'iphone11'];
    const page = await browser.newPage({ viewport: { width: dev.width, height: dev.height }, deviceScaleFactor: dev.scale });
    await page.setContent(renderHTML(scene), { waitUntil: 'load' });
    results[i].png = join(dir, `plan-${i + 1}.png`); await page.screenshot({ path: results[i].png }); await page.close();
  }
  await browser.close();
}
console.log(args.includes('--json') ? JSON.stringify(results, null, 2) : toMarkdown(spec.title || '方案对比', results) + (pi >= 0 ? '\n\n' + results.map((r, i) => `方案 ${i + 1} 列表截图：${r.png}`).join('\n') : ''));
