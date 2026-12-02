// Node host for the renderer core: loads icons and avatars from disk and
// inlines avatars as data URIs so the HTML stays self-contained.
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRenderer, ICON_NAMES, TOKENS, DEVICES, SCREEN_STATUS } from './core.js';

const here = dirname(fileURLToPath(import.meta.url));
const icons = Object.fromEntries(
  ICON_NAMES.map((n) => {
    const p = join(here, 'icons', `${n}.svg`);
    return [n, existsSync(p) ? readFileSync(p, 'utf8') : ''];
  }),
);
const AVATAR_DIR = join(here, 'avatars');
const avatars = existsSync(join(AVATAR_DIR, 'index.json'))
  ? JSON.parse(readFileSync(join(AVATAR_DIR, 'index.json'), 'utf8'))
  : [];
const uriCache = new Map();
function avatarSrc(id) {
  if (!uriCache.has(id))
    uriCache.set(id, 'data:image/jpeg;base64,' + readFileSync(join(AVATAR_DIR, `${id}.jpg`)).toString('base64'));
  return uriCache.get(id);
}

// Official WeChat artwork (logos, entry icons, menu marks, sheet tiles, emoji), cropped from real
// screens: renderer/official/<ios|android>/<key>.png at native pixels, scale in manifest.json.
// WECHAT_SIM_ASSETS=<dir> points at another directory of the same shape; WECHAT_SIM_ASSETS=off
// renders our own stand-in drawings only. A key missing from the directory falls back to the drawing.
const ENV_ASSETS = process.env.WECHAT_SIM_ASSETS;
const ASSET_DIR = ENV_ASSETS === 'off' ? null : ENV_ASSETS || join(here, 'official');
const assetScale = { ios: 2, android: 3 };
if (ASSET_DIR && existsSync(join(ASSET_DIR, 'manifest.json')))
  Object.assign(assetScale, JSON.parse(readFileSync(join(ASSET_DIR, 'manifest.json'), 'utf8')).scale || {});
const artCache = new Map();
function official(key, platform) {
  if (!ASSET_DIR || !/^[\w-]+$/.test(key)) return null;
  const id = `${platform}/${key}`;
  if (!artCache.has(id)) {
    const p = join(ASSET_DIR, platform, `${key}.png`);
    let art = null;
    if (existsSync(p)) {
      const buf = readFileSync(p);
      const s = assetScale[platform] || 1;
      art = { src: 'data:image/png;base64,' + buf.toString('base64'), w: buf.readUInt32BE(16) / s, h: buf.readUInt32BE(20) / s };
    }
    artCache.set(id, art);
  }
  return artCache.get(id);
}

const renderer = createRenderer({ icons, avatars, avatarSrc, official });
export const renderHTML = renderer.renderHTML;
export const AVATARS = renderer.AVATARS;
export { TOKENS, DEVICES, SCREEN_STATUS };
