// Loads WeChat's own artwork (renderer/official, see scene-schema.md) for the browser pages and
// returns the official(key, platform) hook createRenderer takes, same contract as the Node host:
// { src: data URI, w, h } in points, or null so the renderer falls back to its own drawing.
export async function loadOfficial(base, toDataURL) {
  const art = new Map();
  try {
    const r = await fetch(new URL('renderer/official/manifest.json', base));
    if (!r.ok) return () => null;
    const m = await r.json();
    const scale = { ios: 2, android: 3, ...(m.scale || {}) };
    await Promise.all((m.assets || []).map(async (a) => {
      const src = await toDataURL(new URL(`renderer/official/${a.platform}/${a.key}.png`, base));
      const s = scale[a.platform] || 1;
      art.set(`${a.platform}/${a.key}`, { src, w: a.px[0] / s, h: a.px[1] / s });
    }));
  } catch { /* no artwork: drawings only */ }
  return (key, platform) => art.get(`${platform}/${key}`) || null;
}
