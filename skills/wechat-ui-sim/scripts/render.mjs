#!/usr/bin/env node
// Render a WeChat UI scene to PNG and/or standalone HTML.
//
//   node render.mjs scene.json                 -> scene.png next to the scene
//   node render.mjs scene.json -o out.png      -> PNG at that path
//   node render.mjs scene.json --html out.html -> self-contained HTML too
//   cat scene.json | node render.mjs - -o out.png
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const { renderHTML, DEVICES } = await import(join(here, '..', 'renderer', 'components.js'));

const args = process.argv.slice(2);
if (!args.length || args.includes('-h') || args.includes('--help')) {
  console.log('usage: render.mjs <scene.json|-> [-o out.png] [--html out.html] [--scale N]');
  process.exit(args.length ? 0 : 1);
}
const opt = (k) => {
  const i = args.indexOf(k);
  return i >= 0 ? args[i + 1] : undefined;
};
const src = args[0];
const scene = JSON.parse(src === '-' ? readFileSync(0, 'utf8') : readFileSync(src, 'utf8'));
const html = renderHTML(scene);

const htmlOut = opt('--html');
if (htmlOut) writeFileSync(htmlOut, html);

const pngOut =
  opt('-o') ?? (htmlOut && !args.includes('-o') ? null : src === '-' ? 'scene.png' : join(dirname(src), basename(src, '.json') + '.png'));
if (pngOut) {
  const { chromium } = await import('playwright');
  const dev = DEVICES[scene.device || 'iphone11'];
  const browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: dev.width, height: dev.height },
    deviceScaleFactor: Number(opt('--scale')) || dev.scale,
  });
  await page.setContent(html, { waitUntil: 'load' });
  if (scene.transcript) {
    // transcript: as tall as the messages (the page measures itself)
    const h = await page.evaluate(() => Math.ceil(document.documentElement.getBoundingClientRect().height));
    await page.setViewportSize({ width: dev.width, height: h });
  }
  await page.screenshot({ path: pngOut });
  await browser.close();
  console.log(resolve(pngOut));
}
if (htmlOut) console.log(resolve(htmlOut));
