#!/usr/bin/env node
// Compare a rendered scene against a real-device golden screenshot.
//
//   node calibration/compare.mjs golden.png rendered.png [--mask x,y,w,h ...] [--out diff.png]
//
// Masks are in device points (the renderer's CSS px) and blank out regions that
// legitimately differ: the status bar, photo avatars, live timestamps.
// Prints the share of differing pixels outside the masks; exits 1 above
// --max (default 0.05 = 5%; text anti-aliasing alone accounts for ~4%).
import { readFileSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';

const args = process.argv.slice(2);
if (args.length < 2) {
  console.log('usage: compare.mjs golden.png rendered.png [--scale 2] [--mask x,y,w,h]... [--out diff.png] [--max 0.05]');
  process.exit(2);
}
const [goldenPath, renderedPath] = args;
const scale = Number(valueOf('--scale') ?? 2);
const max = Number(valueOf('--max') ?? 0.05);
const out = valueOf('--out');
const masks = [];
args.forEach((a, i) => a === '--mask' && masks.push(args[i + 1].split(',').map(Number)));

function valueOf(k) {
  const i = args.indexOf(k);
  return i >= 0 ? args[i + 1] : undefined;
}

const a = PNG.sync.read(readFileSync(goldenPath));
const b = PNG.sync.read(readFileSync(renderedPath));
if (a.width !== b.width || a.height !== b.height) {
  console.error(`size mismatch: golden ${a.width}x${a.height}, rendered ${b.width}x${b.height}`);
  process.exit(2);
}
for (const [x, y, w, h] of masks) {
  for (let yy = Math.round(y * scale); yy < Math.min(a.height, Math.round((y + h) * scale)); yy++)
    for (let xx = Math.round(x * scale); xx < Math.min(a.width, Math.round((x + w) * scale)); xx++) {
      const i = (yy * a.width + xx) * 4;
      for (let k = 0; k < 4; k++) b.data[i + k] = a.data[i + k];
    }
}
const diff = new PNG({ width: a.width, height: a.height });
const n = pixelmatch(a.data, b.data, diff.data, a.width, a.height, { threshold: 0.12, includeAA: false });
const ratio = n / (a.width * a.height);
if (out) writeFileSync(out, PNG.sync.write(diff));
console.log(JSON.stringify({ diffPixels: n, ratio: Number(ratio.toFixed(4)), max, pass: ratio <= max }));
process.exit(ratio <= max ? 0 : 1);
