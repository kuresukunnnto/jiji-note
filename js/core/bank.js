// 問題の台帳: 教材から問題を組み立て、単元・例題・模試・論述を同じ形で取り出す(画面には依存しない)
import { UNITS, CHU, KNOW, CAPS, TERR, ESS, SETS } from '../data/index.js';
import { KT, PAPERS } from '../data/kt.js';
import { WAZA, WAZA_BY_ID } from '../data/waza.js';
import { state } from './store.js';
export { UNITS, CHU, SETS, ESS, KT, PAPERS, WAZA, WAZA_BY_ID };
export const LINES = { w: '世界史', j: '日本史', g: '地理', c: '公民' };
export const LV = ['', '基本', '標準', '発展', '難関'];
export const UNIT = Object.fromEntries([...UNITS, ...CHU].map(u => [u.id, u]));
export const byLine = Object.fromEntries(Object.keys(LINES).map(l => [l, UNITS.filter(u => u.line === l)]));
/** 同じ科目の単元。中学の復習は、分野(地理・歴史・公民)ごと */
export const sibs = u => u.chu ? CHU.filter(x => x.era === u.era) : byLine[u.line];
export const ESS_BY_ID = Object.fromEntries(ESS.map(e => [e.id, e]));
export const fy = y => y < 0 ? `前${-y}` : String(y);
export const cut = (s, n) => s.length > n ? s.slice(0, n) + '…' : s;

/** 同じ種(seed)からは、いつも同じ問題をつくる */
export function rng(seed) {
  let a = seed >>> 0; const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return { f, int: n => Math.floor(f() * n), shuffle: L => { const o = [...L]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; } };
}
const choice = (r, ans, wrong) => { const c = r.shuffle([ans, ...wrong]); return { type: 'choice', choices: c, ans: String(c.indexOf(ans)) }; };

// ---- 用語の問題 ----
const names = t => [t.n, ...t.alt];
/** まちがいの選択肢にする用語。同じ種類のものを、同じ単元、近い単元、同じ科目の順に集める */
function rivals(u, t, r, n = 3) {
  const L = sibs(u), i = L.indexOf(u), seen = new Set(names(t)), out = [];
  const add = us => { for (const x of r.shuffle(us.flatMap(v => v.terms).filter(x => x !== t && x.c === t.c))) { if (out.length >= n) return; if (names(x).some(m => seen.has(m)) || t.d.includes(x.n)) continue; names(x).forEach(m => seen.add(m)); out.push(x); } };
  add([u]); if (out.length > 2) { const far = out.pop(); add([L[i - 1], L[i + 1]].filter(Boolean)); if (out.length < n) out.push(far); }
  for (let d = 1; out.length < n && d < L.length; d++) add([L[i - d], L[i + d]].filter(Boolean)); return out;
}
const line1 = t => `**${t.n}**${t.alt.length ? `(${t.alt.join('、')})` : ''}…${t.d}`;
const KIND = { p: '人物', e: '出来事', s: '国・地名など', b: '著作・文化財など', k: '用語' };
const G = {
  t: { name: '説明から用語を選ぶ', lv: 1, n: u => u.terms.length, make(u, i, r) { const t = u.terms[i], w = rivals(u, t, r); return { q: `次の説明にあてはまる${KIND[t.c]}はどれか。\n**${t.d}**`, fields: [choice(r, t.n, w.map(x => x.n))], hint: `同じ「${KIND[t.c]}」どうしの区別です。説明の中の時代や地域を表す言葉に注目しましょう。`, sol: [line1(t), 'ほかの選択肢: ' + w.map(line1).join('　')] }; } },
  d: { name: '用語から説明を選ぶ', lv: 1, n: u => u.terms.length, make(u, i, r) { const t = u.terms[i], w = rivals(u, t, r); return { q: `「${t.n}」の説明として正しいものはどれか。`, fields: [choice(r, t.d, w.map(x => x.d))], hint: 'ほかの3つは、別の用語の正しい説明です。だれの、何の説明かを言い当てながら消していきましょう。', sol: [line1(t), ...w.map(x => '別の用語の説明: ' + line1(x))] }; } },
  w: { name: '用語を書く', lv: 2, n: u => u.terms.length, make(u, i) { const t = u.terms[i]; return { q: `次の説明にあてはまる${KIND[t.c]}を書きなさい。\n**${t.d}**`, fields: [{ type: 'text', ans: t.n, alt: t.alt }], hint: `${t.n.replace(/[・=]/g, '').length}文字で、「${t.n[0]}」から始まります。`, sol: [line1(t)] }; } },
  o: { name: '年代の順に並べる', lv: 2, n: () => 1, ok: u => new Set(u.ev.map(e => e.y)).size >= 4, make(u, i, r) {
    const seen = new Set(), E = r.shuffle(u.ev).filter(e => !seen.has(e.y) && seen.add(e.y)).slice(0, 4), S = [...E].sort((a, b) => a.y - b.y), M = 'アイウエ', key = L => L.map(e => M[E.indexOf(e)]).join(' → '), ans = key(S), w = new Set();
    for (const [a, b] of r.shuffle([[0, 1], [1, 2], [2, 3], [0, 2], [1, 3]])) { if (w.size >= 3) break; const x = [...S]; [x[a], x[b]] = [x[b], x[a]]; w.add(key(x)); }
    return { q: '次の出来事を、年代の古い順に並べたものはどれか。', list: E.map(e => e.t), fields: [choice(r, ans, [...w])], hint: '前の出来事がないと起こらないものを、後ろに置きます。確実な2つの順番だけでも、選択肢はしぼれます。', sol: S.map(e => `**${fy(e.y)}年** ${e.t}…${e.d}`) }; } },
  k: { name: '知識を確かめる', lv: 2, src: u => (KNOW[u.id] || []).filter(k => k[1] <= 2) },
  q: { name: '知識を確かめる(難)', lv: 3, src: u => (KNOW[u.id] || []).filter(k => k[1] > 2) },
  cap: { name: '首都', lv: 2, n: u => (CAPS[u.id] || []).length, make(u, i, r) { const L = CAPS[u.id], c = L[i], w = r.shuffle(L.filter(x => x !== c).sort((a, b) => Math.hypot(a[2] - c[2], a[3] - c[3]) - Math.hypot(b[2] - c[2], b[3] - c[3])).slice(0, 6)).slice(0, 3); return { q: `${c[1]}の首都はどこか。`, fields: [choice(r, c[0], w.map(x => x[0]))], hint: '地図で、国の位置とまわりの国を思いうかべましょう。', sol: [`${c[1]}の首都は**${c[0]}**${c[5] && c[5] !== c[1] && !/の首都/.test(c[5]) ? `。${c[5]}` : ''}`, 'ほかの選択肢: ' + w.map(x => `${x[0]}…${x[1]}の首都`).join('　')] }; } },
  ter: { name: '山・川・海の名前', lv: 2, n: u => u.id === 'g-land' ? TERR.length : 0, make(u, i, r) { const c = TERR[i], w = r.shuffle(TERR.filter(x => x !== c && x[1] === c[1]).sort((a, b) => Math.hypot(a[2] - c[2], a[3] - c[3]) - Math.hypot(b[2] - c[2], b[3] - c[3])).slice(0, 5)).slice(0, 3); return { q: `次の説明にあてはまる${c[1]}はどれか。\n**${c[5]}**`, fields: [choice(r, c[0], w.map(x => x[0]))], hint: '地図室の世界マップで、場所を確かめておくと答えやすくなります。', sol: [`**${c[0]}**…${c[5]}`, 'ほかの選択肢: ' + w.map(x => `${x[0]}…${x[5]}`).join('　')] }; } },
};
for (const k of ['k', 'q']) { const g = G[k]; g.n = u => g.src(u).length; g.make = (u, i, r) => { const [y, , , , , q, a, w, s] = g.src(u)[i]; return { q, fields: [choice(r, a, w)], hint: `${fy(y)}年ごろの話です。同じ時代の出来事と結びつけて考えましょう。`, sol: [s || `正解は**${a}**`] }; }; }
/** 例題の型。1題ずつ、指針・解説・注意がつく */
const exGen = (x, i) => ({ id: 'x' + (i + 1), ex: x, lv: x.lv, name: cut(x.q.replace(/\*\*|[「」]/g, ''), 34), count: 1, make: (u, _, r) => ({ q: x.q, fields: [choice(r, x.a, x.w)], hint: x.g, sol: [x.s], warn: x.n, guide: x.g }) });
[...UNITS, ...CHU].forEach(u => {
  u.gens = [...Object.entries(G).filter(([, g]) => g.n(u) > 0 && (!g.ok || g.ok(u))).map(([id, g]) => ({ id, name: g.name, lv: g.lv, count: g.n(u), make: g.make })), ...u.xs.map(exGen)];
});
export const GEN = {}; [...UNITS, ...CHU].forEach(u => u.gens.forEach(g => { GEN[u.id + '.' + g.id] = { u, g }; }));
const sum = f => Object.values(GEN).filter(f).reduce((a, { g }) => a + g.count, 0);
export const COUNT = sum(x => !x.u.chu), CHU_COUNT = sum(x => x.u.chu);
/** 例題の通し番号。科目ごとに1から */
export const EX = []; export const EXNO = {};
{ const c = {}; UNITS.forEach(u => u.gens.filter(g => g.ex).forEach(g => { const k = u.id + '.' + g.id, no = c[u.line] = (c[u.line] || 0) + 1; EXNO[k] = no; EX.push({ k, u, g, no }); })); }
/** 中学の復習の例題。番号は分野ごとに1から */
export const CHU_EX = []; { const c = {}; CHU.forEach(u => u.gens.filter(g => g.ex).forEach(g => { const k = u.id + '.' + g.id, no = c[u.era] = (c[u.era] || 0) + 1; EXNO[k] = no; CHU_EX.push({ k, u, g, no }); })); }
export const wazaOf = k => { const [u] = k.split('.'); return WAZA.filter(w => w.drill === k || (w.unit === u && w.drill.split('.')[1] === k.split('.')[1])); };
export const wazaUnit = id => WAZA.filter(w => w.unit === id);

/** 種(seed)は「項目番号*1000+乱数」。まだ解いていない項目と、まちがえた項目を多めに選ぶ */
export function newSeed(k, avoid = []) {
  const n = GEN[k]?.g.count || 1, bk = state().bk[k] || {}, W = Array.from({ length: n }, (_, i) => avoid.includes(i) ? 0.001 : bk[i] === 2 ? .25 : bk[i] === 1 ? 2 : 1.2);
  let x = Math.random() * W.reduce((a, b) => a + b, 0), i = 0; while (i < n - 1 && (x -= W[i]) > 0) i++; return i * 1000 + 1 + Math.floor(Math.random() * 998);
}
export const itemOf = seed => Math.floor(seed / 1000);
export const valid = k => k.startsWith('e.') ? !!ESS_BY_ID[k.slice(2)] : k.startsWith('t.') ? !!KTQ[k] : !!GEN[k];
export const validItem = ({ k, seed }) => valid(k) && (/^[et]\./.test(k) || itemOf(seed) < GEN[k].g.count);

// ---- 共通テスト形式 ----
export const KTQ = {}; KT.forEach(s => s.q.forEach((q, i) => { KTQ[`t.${s.id}.${i}`] = { s, q, i }; }));
const SLOT = Object.fromEntries(PAPERS.flatMap(p => p.slots.map(([id, name, min]) => [id, { name, min }])));
const PERM = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]], KTHINT = { 4: '選択肢は、主語・時代・因果の順に区切って確かめます。資料と合っていても、設問の問いに答えていないものは誤りです。', 2: '2つの文を別々に判定します。確実にわかる文を先に決めれば、選択肢は2つにしぼれます。', C: 'アとイのうち、自信のあるほうから先に決めて、選択肢を2つにしぼりましょう。', 6: 'いちばん古いもの、またはいちばん新しいものを1つ決めれば、選択肢は2つにしぼれます。', M: '特徴がいちばんはっきりしたものを1つ決めれば、選択肢は2つにしぼれます。' };
function ktProblem(k, seed) {
  const { s, q, i } = KTQ[k], r = rng(seed), out = { kind: 'kt', kt: s, sec: q.sec, first: q.first, pts: s.pts[i], slot: SLOT[s.slot].name, name: `${s.name}　問${i + 1}`, u: UNIT[q.unit], lv: 3, q: q.q, hint: KTHINT[q.t], sol: [q.sol] };
  const fix = (choices, a) => [{ type: 'choice', choices, ans: String(choices.indexOf(a)) }];
  if (q.t === '4') out.fields = [choice(r, q.a, q.w)];
  else if (q.t === '2') { const f = v => `X　${v[0] === '○' ? '正' : '誤'}　　Y　${v[1] === '○' ? '正' : '誤'}`; out.rows = q.xy.map(([t], n) => ['XY'[n], t]); out.fields = fix(['○○', '○×', '×○', '××'].map(f), f(q.xy.map(x => x[1]))); }
  else if (q.t === 'C') { const [a, b] = q.c.map(x => r.shuffle(x)), f = (x, y) => `ア　${x}\nイ　${y}`; out.fields = fix(a.flatMap(x => b.map(y => f(x, y))), f(q.c[0][0], q.c[1][0])); }
  else if (q.t === '6') { const o = r.shuffle(q.o), N = 'ⅠⅡⅢ', f = p => p.map(n => N[n]).join(' → '); out.rows = o.map((t, n) => [N[n], t]); out.fields = fix(PERM.map(f), f(q.o.map(t => o.indexOf(t)))); }
  else { const f = p => q.m.map((m, n) => `${m[0]}　${'アイウ'[p[n]]}`).join('\n'); out.fields = fix(PERM.map(f), f(q.m.map(m => 'アイウ'.indexOf(m[1])))); }
  return out;
}
/** 大問を1つ、本番の順に。設問の並びは変えない */
export const ktItems = s => s.q.map((_, i) => ({ k: `t.${s.id}.${i}`, seed: 1 + Math.floor(Math.random() * 998) }));
export const ktSlot = id => KT.filter(s => s.slot === id);
/** 模試の第n回(0から)。枠ごとに n 番目の大問を使う。回数は、いちばん少ない枠に合わせる */
export const ktRounds = p => Math.min(...p.slots.map(([id]) => ktSlot(id).length));
export const ktMock = (p, n) => p.slots.flatMap(([id]) => ktItems(ktSlot(id)[n]));

export function problem({ k, seed }) {
  if (k.startsWith('t.')) return ktProblem(k, seed);
  if (k.startsWith('e.')) { const e = ESS_BY_ID[k.slice(2)]; return { kind: 'ess', ess: e, q: e.q, name: e.name || '論述', u: UNIT[e.unit], lv: e.lvl, fields: [], hint: `使う用語の例: ${e.words.join('、')}`, sol: [e.model] }; }
  const { u, g } = GEN[k], i = itemOf(seed); if (!(i < g.count)) throw new Error(`${k} に項目${i}はない`);
  return { ...g.make(u, i, rng(seed)), kind: 'gen', name: g.ex ? '例題' + EXNO[k] : g.name, u, lv: g.lv };
}

// ---- 採点 ----
const KANA = { 'ヴァ': 'バ', 'ヴィ': 'ビ', 'ヴェ': 'ベ', 'ヴォ': 'ボ', 'ヴ': 'ブ' };
export const norm = s => String(s).normalize('NFKC').replace(/ヴ[ァィェォ]?/g, m => KANA[m]).replace(/[\s・･=＝゠\-‐‑–—~〜「」『』“”"'()（）.,、。]/g, '').toLowerCase();
/** 答えの判定 'ok' | 'ng' | 'err'(空欄) */
export function grade(v, f) {
  if (v === '' || v == null) return 'err'; if (f.type === 'choice') return String(v) === f.ans ? 'ok' : 'ng';
  const a = norm(v); if (!a) return 'err'; return [f.ans, ...(f.alt || []), f.ans.replace(/[（(].*?[）)]/g, '')].some(x => norm(x) === a) ? 'ok' : 'ng';
}
/** 論述で、観点ごとに必要な言葉が入っているかを見る */
export const essCheck = (e, text) => { const t = String(text).normalize('NFKC'); return e.pts.map(([, ws]) => ws.some(w => t.includes(w.normalize('NFKC')))); };

/** 苦手・復習時期・レベルを考えて次の問題を選ぶ */
export function choose(keys, lvs, prev) {
  const sk = state().skills, now = Date.now(); let ks = keys.filter(k => GEN[k] && (!lvs || lvs.includes(GEN[k].g.lv))); if (!ks.length) ks = keys.filter(k => GEN[k]); if (ks.length > 1) ks = ks.filter(k => k !== prev);
  const w = ks.map(k => { const s = sk[k], b = GEN[k].g.count > 1 ? 2.2 : GEN[k].g.id === 'o' ? 1 : .8; return b * (!s ? 1.2 : 0.35 + (1 - s.s) * 1.4 + (s.due <= now ? 0.6 : 0)); }); let x = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < ks.length; i++) if ((x -= w[i]) <= 0) return ks[i]; return ks[ks.length - 1];
}
export const unitKeys = u => u.gens.map(g => u.id + '.' + g.id);
/** n問の組。同じ項目が2回出ないようにする */
export function makeSet(keys, n, lvs) {
  const out = [], seen = new Set(); let prev = null;
  for (let i = 0; i < n; i++) { let it = null; for (let t = 0; t < 30; t++) { const k = choose(keys, lvs, prev), seed = newSeed(k), u = GEN[k], id = /^[tdw]$/.test(u.g.id) ? u.u.id + '#' + itemOf(seed) : k + '#' + itemOf(seed); if (!seen.has(id) || t === 29) { seen.add(id); it = { k, seed }; break; } } out.push(it); prev = it.k; }
  return out;
}

// ---- 模試のかたち ----
const MODERN = ['w-rev', 'w-19', 'w-asia19', 'w-imp', 'w-ww1', 'w-ww2', 'w-cold', 'w-now'], JMOD = byLine.j.map(u => u.id).filter((_, i) => i >= 9);
const pick = (r, ids, n, kinds) => { const us = r.shuffle(ids), out = [], seen = new Set(); for (let i = 0; out.length < n && i < n * 12; i++) { const u = UNIT[us[i % us.length]], ks = u.gens.filter(g => kinds.includes(g.ex ? 'x' : g.id)); if (!ks.length) continue; const g = ks[r.int(ks.length)], j = r.int(g.count), id = (/^[td]$/.test(g.id) ? u.id : u.id + g.id) + '#' + j; if (seen.has(id)) continue; seen.add(id); out.push({ k: u.id + '.' + g.id, seed: j * 1000 + 1 + r.int(998) }); } return out; };
const mix = (r, ids, x, o, d) => [...pick(r, ids, o, ['o']), ...pick(r, ids, x, ['x', 'x', 'q', 'k', 'cap']), ...pick(r, ids, d, ['d'])].sort((a, b) => UNITS.indexOf(GEN[a.k].u) - UNITS.indexOf(GEN[b.k].u));
const ids = l => byLine[l].map(u => u.id), civ = (...e) => byLine.c.filter(u => e.includes(u.era)).map(u => u.id);
export const MOCKS = [
  { id: 'w', name: '世界史 総合', line: 'w', note: '古代から現代まで。並べかえと正誤が中心', n: 25, min: 30, make: r => mix(r, ids('w'), 14, 5, 6) },
  { id: 'j', name: '日本史 総合', line: 'j', note: '原始から現代まで。並べかえと正誤が中心', n: 25, min: 30, make: r => mix(r, ids('j'), 14, 5, 6) },
  { id: 'm', name: '歴史総合', line: 'w', note: '近代から現代の、世界と日本をまとめて', n: 24, min: 30, make: r => [...mix(r, MODERN, 7, 2, 3), ...mix(r, JMOD, 7, 2, 3)] },
  { id: 'g', name: '地理 総合', line: 'g', note: '系統地理と地誌から広く', n: 25, min: 30, make: r => mix(r, ids('g'), 17, 0, 8) },
  { id: 'ce', name: '公共・倫理', line: 'c', note: '青年期・思想と、政治のしくみ', n: 20, min: 25, make: r => mix(r, civ('倫理', '政治'), 12, 0, 8) },
  { id: 'cs', name: '公共・政治経済', line: 'c', note: '憲法と政治、経済、国際関係', n: 20, min: 25, make: r => mix(r, civ('政治', '経済', '国際'), 12, 0, 8) },
  { id: 'ew', name: '世界史 論述', line: 'w', note: '論述を2題。採点は自動の判定と自己採点', n: 2, min: 40, make: r => r.shuffle(ESS.filter(e => UNIT[e.unit].line === 'w' && e.k === 'M')).slice(0, 2).map(e => ({ k: 'e.' + e.id, seed: 0 })) },
  { id: 'et', name: '世界史 東大形式', line: 'w', note: '300字を2題と、60〜120字を6題。資料つきも出る', n: 8, min: 75, make: todai },
  { id: 'eh', name: '世界史 一橋形式', line: 'w', note: '400字を3題。中世・近世のヨーロッパ、近現代の欧米、近現代のアジアから1題ずつ', n: 3, min: 120, make: r => [1, 2, 3].map(c => r.shuffle(ESS.filter(e => e.cat === c))[0]).map(essItem) },
  { id: 'jt', name: '日本史 東大形式', line: 'j', note: '古代・中世・近世・近現代の大問を1つずつ。資料文を読んで30〜120字で答える', n: 8, min: 75, make: r => fromSets(r, 'j') },
  { id: 'jh', name: '日本史 400字論述', line: 'j', note: '一橋などの長さで3題', n: 3, min: 120, make: r => r.shuffle(ESS.filter(e => UNIT[e.unit].line === 'j' && e.k === 'X')).slice(0, 3).map(essItem) },
  { id: 'gt', name: '地理 東大形式', line: 'g', note: '自然と環境・世界・日本の大問を1つずつ。図や表を読んで60〜90字で答える', n: 12, min: 75, make: r => fromSets(r, 'g') },
  { id: 'ej', name: '日本史 論述', line: 'j', note: '論述を2題。採点は自動の判定と自己採点', n: 2, min: 40, make: r => r.shuffle(ESS.filter(e => UNIT[e.unit].line === 'j' && e.k === 'M')).slice(0, 2).map(e => ({ k: 'e.' + e.id, seed: 0 })) },
];
const essItem = e => ({ k: 'e.' + e.id, seed: 0 });
/** 分野ごとに大問を1つずつ選び、その設問を順に並べる */
function fromSets(r, l) { const L = SETS.filter(s => s.line === l); return [...new Set(L.map(s => s.cat))].flatMap(c => r.shuffle(L.filter(s => s.cat === c))[0].items).map(id => ({ k: 'e.' + id, seed: 0 })); }
/** 東大の第1問・第2問に近い組み合わせ。300字2題と、60〜120字6題(うち資料つき2題)。同じ単元は重ねない */
function todai(r) {
  const used = new Set(), get = (k, n) => { const L = []; for (const e of r.shuffle(ESS.filter(e => e.k === k && UNIT[e.unit].line === 'w'))) if (L.length < n && !used.has(e.unit)) { used.add(e.unit); L.push(e); } return L; };
  return [...get('L', 2), ...get('D', 2), ...get('S', 4)].map(e => ({ k: 'e.' + e.id, seed: 0 }));
}
export const makeMock = (m, seed) => m.make(rng(seed));
/** 60秒ダッシュ。すぐ答えられる四択だけを使う */
export const SPRINT = Object.fromEntries(Object.entries(LINES).map(([l, n]) => [l, [n + 'の用語', byLine[l].map(u => u.id + '.t')]]));

// ---- 問題集(番号つき) ----
export const BOOKS = [
  { id: 1, name: '基礎', mark: '白', note: '説明を読んで用語を選ぶ。まずはここから全部', kinds: ['t'] },
  { id: 2, name: '標準', mark: '黄', note: '用語を自分で書く。私大・二次に必要な力', kinds: ['w', 'k', 'cap', 'ter'] },
  { id: 3, name: '発展', mark: '青', note: '正誤・因果・資料。共通テストで差がつく問題', kinds: ['x', 'd', 'q'] },
];
/** 1冊の1単元分 [{k, i}]。i は項目番号なので、教材を足しても記録はずれない */
export const pages = (b, uid) => UNIT[uid].gens.filter(g => b.kinds.includes(g.ex ? 'x' : g.id)).flatMap(g => Array.from({ length: g.count }, (_, i) => ({ k: uid + '.' + g.id, i })));
export const bookItem = p => ({ k: p.k, seed: p.i * 1000 + 500 });
export const TOTAL = BOOKS.reduce((a, b) => a + UNITS.reduce((c, u) => c + pages(b, u.id).length, 0), 0) + ESS.length;
