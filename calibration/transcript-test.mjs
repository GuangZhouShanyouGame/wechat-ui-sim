#!/usr/bin/env node
// Transcript mode test (`chat` with `transcript: true`).
//
//   node calibration/transcript-test.mjs            -> run the checks
//   node calibration/transcript-test.mjs --update   -> rewrite the stored transcript golden
//
// 1. Consistency with the calibrated screens: for chats short enough to sit under the nav, the transcript
//    must equal the full chat screen's message area pixel for pixel (same markup, same spacing), on iOS
//    and Android. The full screens are the ones compared against real-device goldens.
// 2. The file-system-free entry (renderer/browser.js) renders exactly what the Node host renders.
// 3. Stored golden: scenes/transcript-service.png against a fresh render (catches drift in the mode itself).
// 4. renderer/assets.js is in sync with the icons and avatar index.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';
import { chromium } from 'playwright';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const skill = join(root, 'skills', 'wechat-ui-sim');
const node = await import(join(skill, 'renderer', 'components.js'));
const browserEntry = await import(join(skill, 'renderer', 'browser.js'));
const { TOKENS, DEVICES } = node;
const update = process.argv.includes('--update');

// The Node host's pictures, handed to the browser entry the way a server would (data URIs).
const avatarSrc = (id) => 'data:image/jpeg;base64,' + readFileSync(join(skill, 'renderer', 'avatars', `${id}.jpg`)).toString('base64');
const offDir = join(skill, 'renderer', 'official');
const scale = existsSync(join(offDir, 'manifest.json')) ? JSON.parse(readFileSync(join(offDir, 'manifest.json'), 'utf8')).scale || {} : {};
const official = (key, platform) => {
  const p = join(offDir, platform, `${key}.png`);
  if (!/^[\w-]+$/.test(key) || !existsSync(p)) return null;
  const b = readFileSync(p), s = scale[platform] || 1;
  return { src: 'data:image/png;base64,' + b.toString('base64'), w: b.readUInt32BE(16) / s, h: b.readUInt32BE(20) / s };
};
const viaBrowserEntry = (scene) => browserEntry.renderTranscript(scene, { avatarSrc, official });

const browser = await chromium.launch();
async function shoot(html, dev, transcript) {
  const page = await browser.newPage({ viewport: { width: dev.width, height: dev.height }, deviceScaleFactor: dev.scale });
  await page.setContent(html, { waitUntil: 'load' });
  if (transcript) {
    const h = await page.evaluate(() => Math.ceil(document.documentElement.getBoundingClientRect().height));
    await page.setViewportSize({ width: dev.width, height: h });
  }
  const png = PNG.sync.read(await page.screenshot());
  await page.close();
  return png;
}
function crop(png, y0, h) {
  const out = new PNG({ width: png.width, height: h });
  png.data.copy(out.data, 0, y0 * png.width * 4, (y0 + h) * png.width * 4);
  return out;
}
function diff(a, b) {
  if (a.width !== b.width || a.height !== b.height) return { ratio: 1, note: `size ${a.width}x${a.height} vs ${b.width}x${b.height}` };
  const n = pixelmatch(a.data, b.data, null, a.width, a.height, { threshold: 0.1, includeAA: false });
  return { ratio: n / (a.width * a.height) };
}

let failed = 0;
const check = (label, r, max) => {
  const ok = r.ratio <= max;
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}: ${(r.ratio * 100).toFixed(3)}%${r.note ? ` (${r.note})` : ''} (max ${(max * 100).toFixed(2)}%)`);
};

// 1 + 2. Short chats from scenes/: transcript == the full screen's message area; browser entry == Node host.
for (const name of ['service-chat-replies', 'service-chat-notice', 'group-chat-miniprogram', 'android-service-chat', 'android-kf-chat']) {
  const scene = { ...JSON.parse(readFileSync(join(skill, 'scenes', `${name}.json`), 'utf8')), watermark: false };
  const t = TOKENS[scene.version || 'ios-8.0.80'], dev = DEVICES[scene.device || 'iphone11'];
  const full = await shoot(node.renderHTML(scene), dev, false);
  const tr = await shoot(node.renderHTML({ ...scene, transcript: true }), dev, true);
  const y0 = Math.round((dev.statusBar + t.nav.height) * dev.scale);
  const area = tr.height <= full.height - y0 ? crop(full, y0, tr.height) : null;
  check(`${name}: transcript = full chat message area`, area ? diff(area, tr) : { ratio: 1, note: 'transcript taller than the screen' }, 0);
  const tb = await shoot(viaBrowserEntry(scene), dev, true);
  check(`${name}: browser.js = Node host`, diff(tr, tb), 0);
}

// 3. Stored golden for the mode itself.
const gScene = JSON.parse(readFileSync(join(skill, 'scenes', 'transcript-service.json'), 'utf8'));
const gPath = join(skill, 'scenes', 'transcript-service.png');
const gNow = await shoot(node.renderHTML(gScene), DEVICES[gScene.device || 'iphone11'], true);
if (update || !existsSync(gPath)) { writeFileSync(gPath, PNG.sync.write(gNow)); console.log(`wrote ${gPath}`); }
else check('transcript-service.png (stored golden)', diff(PNG.sync.read(readFileSync(gPath)), gNow), 0.005);

await browser.close();

// 4. Generated assets in sync.
try { execFileSync(process.execPath, [join(skill, 'scripts', 'build-assets.mjs'), '--check'], { stdio: 'inherit' }); }
catch { failed++; }

console.log(failed ? `${failed} check(s) failed` : 'all transcript checks passed');
process.exit(failed ? 1 : 0);
