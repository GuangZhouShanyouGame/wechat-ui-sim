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

const renderer = createRenderer({ icons, avatars, avatarSrc });
export const renderHTML = renderer.renderHTML;
export const AVATARS = renderer.AVATARS;
export { TOKENS, DEVICES, SCREEN_STATUS };
