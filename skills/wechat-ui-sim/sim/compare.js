// Compare reach plans: run each plan's sends and the user's taps through the
// same world, and report what the user sees and how far they have to go.
import { createWorld, act, view, RULES, platformOf } from './world.js';

// A row's visible signal on the chat list.
function signal(row) {
  if (!row) return { kind: 'none', text: '列表上看不到' };
  if (row.unread) return { kind: 'count', text: `数字角标 ${row.unread}` };
  if (row.dot) return { kind: 'dot', text: row.notice ? `红点 + ${row.notice}` : '红点' };
  return { kind: 'quiet', text: '有这一行，但没有任何未读标记' };
}

function rowsByKey(scene) {
  return Object.fromEntries((scene.chats || []).map((c) => [c.simId, c]));
}

// plan.chatPatch: {<chat id>: {pinned: true, ...}} applied to the starting world, e.g. to
// compare the same send with the account pinned or not.
export function runPlan(seed, plan) {
  if (plan.chatPatch) seed = { ...seed, chats: seed.chats.map((c) => (plan.chatPatch[c.id] ? { ...c, ...plan.chatPatch[c.id] } : c)) };
  let w = createWorld(seed);
  const before = view(w);
  const beforeRows = rowsByKey(before);
  const logStart = w.log.length;
  for (const a of plan.send || []) w = act(w, a);
  const sendLog = w.log.slice(logStart);
  const failed = sendLog.filter((l) => /失败|不允许|收不到/.test(l.text));
  const after = view(w);
  const afterRows = rowsByKey(after);
  // Which list row changed because of the send?
  const sig = (r) => r && JSON.stringify([r.preview, r.unread, r.dot, r.notice]);
  const changed = Object.keys(afterRows).filter((k) => sig(afterRows[k]) !== sig(beforeRows[k]));
  const row = failed.length ? null : plan.watch ? afterRows[plan.watch] : afterRows[changed[0]];
  const position = row ? after.chats.indexOf(row) + 1 : null;
  const countDelta = (after.unreadTotal || 0) - (before.unreadTotal || 0);

  // The user's path to the content.
  const tapLogStart = w.log.length;
  let reached = (plan.open || []).length > 0, error = reached ? null : '列表上没有直接的入口';
  for (const a of plan.open || []) {
    try { w = act(w, a); } catch (e) { reached = false; error = e.message; break; }
  }
  const rules = [...sendLog, ...w.log.slice(tapLogStart)].filter((l) => l.rule).map((l) => ({ rule: l.rule, source: l.source, note: RULES[l.rule]?.note }));
  return {
    name: plan.name,
    channel: plan.channel,
    platform: platformOf(w), // rule sources below are for this platform
    delivered: failed.length === 0,
    blockers: failed.map((l) => ({ text: l.text, source: l.source })),
    listRow: row ? row.name : null,
    position,
    signal: signal(row),
    titleCountDelta: countDelta,
    taps: (plan.open || []).filter((a) => a.type === 'tap').length,
    reached: reached && failed.length === 0,
    error,
    finalScreen: view(w).screen,
    rules,
    unverified: [...new Set(rules.filter((r) => r.source !== 'verified').map((r) => `${r.rule}（${r.source === 'doc' ? '文档' : '推测'}）`))],
  };
}

export function comparePlans(seed, plans) {
  return plans.map((p) => runPlan(seed, p));
}

export function toMarkdown(title, results) {
  const yes = (b) => (b ? '能' : '不能');
  const lines = [`# ${title}`, '', '| 方案 | 渠道 | 送达 | 列表上 | 位置 | 总未读数 | 点几下到内容 | 未验证的规则 |', '|---|---|---|---|---|---|---|---|'];
  for (const r of results)
    lines.push(`| ${r.name} | ${r.channel || ''} | ${r.delivered ? '送达' : '失败'} | ${r.listRow ? `「${r.listRow}」${r.signal.text}` : r.signal.text} | ${r.position ?? '—'} | ${r.titleCountDelta > 0 ? `+${r.titleCountDelta}` : '不变'} | ${r.reached ? r.taps : r.delivered ? '没有入口' : '—'} | ${r.unverified.join('、') || '无'} |`);
  for (const r of results.filter((x) => x.blockers.length)) lines.push('', `**${r.name}** 失败原因：${r.blockers.map((b) => `${b.text}（${b.source}）`).join('；')}`);
  return lines.join('\n');
}
