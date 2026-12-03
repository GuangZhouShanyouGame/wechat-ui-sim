// File-system-free entry to the renderer: works in a browser, a bundler, or a Node server alike.
// Icons ship inside renderer/assets.js; pictures (avatars, card thumbs, images) are whatever URL or
// data URI the scene names. The built-in photo library is used only if you say where it is served
// (`avatarBase`); without it, `auto` avatars become lettered tiles.
//
//   import { renderTranscript } from 'wechat-ui-sim/renderer/browser.js';
//   const html = renderTranscript({ messages: [...] });         // iPhone 11 · WeChat 8.0.80
//   iframe.srcdoc = html;  // the page posts {type:'wechat-ui-sim:height', height} to its parent
//
// renderHTML(scene) renders any screen the same way (full-size phone screens).
import { createRenderer, DEVICES, TOKENS, SCREEN_STATUS } from './core.js';
import { ICONS, AVATAR_INDEX } from './assets.js';

export { DEVICES, TOKENS, SCREEN_STATUS };

// avatarBase: URL prefix where renderer/avatars/<id>.jpg are served (e.g. a CDN copy of the folder).
// avatarSrc(id): or a function returning the source for a library avatar id.
// official(key, platform) -> {src, w, h} | null: WeChat's own artwork, same hook as the Node host
// (see workbench/official.js); omitted, our own stand-in drawings are used.
export function createBrowserRenderer({ avatarBase, avatarSrc, official } = {}) {
  const src = avatarSrc || (avatarBase ? (id) => `${String(avatarBase).replace(/\/?$/, '/')}${id}.jpg` : null);
  return createRenderer({ icons: ICONS, avatars: src ? AVATAR_INDEX : [], avatarSrc: src || (() => ''), official: official || (() => null) });
}

let shared;
const defaultRenderer = () => (shared ||= createBrowserRenderer());

// Any scene -> self-contained HTML (one string, no external requests beyond the images you named).
export function renderHTML(scene, opts) {
  return (opts ? createBrowserRenderer(opts) : defaultRenderer()).renderHTML(scene);
}

// A conversation as a transcript: `chat` scene fields, message column only, device width, content height.
// `transcript` may be an object ({top, bottom} margins in points); the watermark is on unless watermark: false.
export function renderTranscript(scene, opts) {
  return renderHTML({ ...scene, screen: 'chat', transcript: scene.transcript || true }, opts);
}
