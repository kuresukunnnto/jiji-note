// 教材と、そこからつくる全部の問題の検査
import fs from 'node:fs'; import { ROOT, ok, done } from './load.mjs';
const B = await import('../js/core/bank.js');
const { UNITS, GEN, UNIT } = B, plain = s => s.replace(/\*\*/g, '');
ok(new Set(UNITS.map(u => u.id)).size === UNITS.length, '単元のidが重複');
for (const u of UNITS) {
  ok(B.LINES[u.line] && u.pts.length >= 3 && u.terms.length >= 8 && u.ng.length >= 1 && u.xs.length >= 3, `${u.id} の項目が足りない`);
  ok(u.ev.every((e, i) => !i || u.ev[i - 1].y <= e.y), `${u.id} の年表の順番`);
  ok(new Set(u.terms.map(t => t.n)).size === u.terms.length, `${u.id} の用語が重複`);
  for (const t of u.terms) ok(![t.n, ...t.alt].some(a => a.length > 1 && t.d.includes(a)), `${u.id}「${t.n}」の説明に答えが入っている`);
  for (const s of [...u.pts.flat(), ...u.ng, ...u.xs.flatMap(x => [x.q, x.a, ...x.w, x.g, x.s, x.n])]) ok((s.match(/\*\*/g) || []).length % 2 === 0, `${u.id} の太字が閉じていない: ${s.slice(0, 30)}`);
  if (u.map) ok(/^h:-?\d+(,-?\d+){4}$/.test(u.map) || /^[wj]:[a-z]+(\/[a-z]+)?$/.test(u.map), `${u.id} の地図の指定`);
}
// 全部の項目について、種(乱数)を変えて問題をつくる
for (const [k, { g }] of Object.entries(GEN)) for (let i = 0; i < g.count; i++) for (const s of [1, 333, 500, 998]) {
  const seed = i * 1000 + s, p = B.problem({ k, seed }), f = p.fields[0]; ok(p.q && p.hint && p.sol.every(Boolean), `${k}#${seed} の文`);
  if (f.type === 'choice') { ok(f.choices.length === 4 && new Set(f.choices).size === 4 && f.choices.every(Boolean), `${k}#${seed} の選択肢`); ok(B.grade(f.ans, f) === 'ok' && B.grade(String((+f.ans + 1) % 4), f) === 'ng', `${k}#${seed} の採点`); }
  else { ok([f.ans, ...f.alt].every(a => B.grade(a, f) === 'ok') && B.grade('ちがう答え', f) === 'ng', `${k}#${seed} の採点`); }
  if (s === 333) ok(JSON.stringify(B.problem({ k, seed }).fields) === JSON.stringify(p.fields), `${k}#${seed} が毎回変わる`);
}
for (const [a, b] of [['ヴェルサイユ体制', 'ベルサイユ体制'], ['神の国', '『神の国』'], ['アレクサンドロス 大王', 'アレクサンドロス大王'], ['ＮＡＴＯ', 'nato']]) ok(B.norm(a) === B.norm(b), `表記ゆれ ${a}`);
for (const m of B.MOCKS) for (let s = 1; s <= 30; s++) { const L = B.makeMock(m, s); ok(L.length === m.n && L.every(B.validItem), `模試 ${m.id} が${L.length}題`); ok(new Set(L.map(x => x.k + Math.floor(x.seed / 1000))).size === L.length, `模試 ${m.id} に同じ問題`); }
for (const w of B.WAZA) ok(UNIT[w.unit] && GEN[w.drill] && w.why.length >= 2, `奥の手 ${w.id}`);
ok(new Set(B.ESS.map(e => e.id)).size === B.ESS.length, '論述のidが重複');
const flat = t => t.replace(/[=＝・]/g, '');
for (const e of B.ESS) { ok(UNIT[e.unit], `論述 ${e.id} の単元`); ok(e.model.length <= e.lim, `論述 ${e.id} の字数`); ok(e.pts.every(p => p.length === 3 && p[1].length && p[2] > 0), `論述 ${e.id} の観点`); ok(B.essCheck(e, e.model).every(Boolean), `論述 ${e.id} の模範解答が観点を満たさない`); ok(e.words.every(w => flat(e.model).includes(flat(w))), `論述 ${e.id} の指定語句`); if (e.plan) ok(e.ng && e.model.length >= e.lim * (e.lim >= 300 ? .9 : .75) && (e.k === 'D') === !!e.src, `論述 ${e.id} の形`); }
// 二次の大問: 分野ごとに同じ数の設問があり、図表の形がそろっているか
for (const s of B.SETS) { ok(s.items.length === (s.line === 'j' ? 2 : 4) && s.items.every(i => B.ESS_BY_ID[i]), `大問 ${s.id} の設問`); }
for (const e of B.ESS) for (const f of e.fig || []) ok(f.type === 'table' ? f.rows.every(r => r.length === f.head.length) : f.type === 'line' ? f.s.every(s => s[1].length === f.x.length) : f.type === 'clim' ? f.c.every(c => c[1].length === 12 && c[2].length === 12) : f.type === 'svg' && f.svg.startsWith('<svg'), `論述 ${e.id} の図表`);
// 共通テスト形式: 本番と同じ構成になっているか、答えが1つに決まるか
const KSHAPE = { kw: [32, [25, 21, 18, 18, 18]], kj: [34, [25, 15, 15, 15, 15, 15]], kg: [30, [13, 12, 21, 17, 20, 17]], ke: [32, [12, 13, 28, 15, 16, 16]], ks: [34, [12, 13, 19, 19, 18, 19]] };
for (const p of B.PAPERS) { ok(B.ktRounds(p) >= 1 && p.slots.reduce((a, x) => a + x[2], 0) === 60, `共通テスト ${p.id} の回数と時間`); for (let i = 0; i < B.ktRounds(p); i++) { ok(B.ktMock(p, i).length === KSHAPE[p.id][0], `共通テスト ${p.id} 第${i + 1}回の設問数`); p.slots.forEach(([id], n) => ok(B.ktSlot(id)[i].pts.reduce((a, b) => a + b, 0) === KSHAPE[p.id][1][n], `共通テスト ${p.id} 第${i + 1}回 第${n + 1}問の配点`)); } }
for (const s of B.KT) ok(s.q.length === s.pts.length && B.PAPERS.some(p => p.slots.some(x => x[0] === s.slot)), `共通テスト ${s.id} の設問と配点の数`);
for (const [k, { q }] of Object.entries(B.KTQ)) for (const seed of [1, 77, 500, 998]) { const p = B.problem({ k, seed }), f = p.fields[0], n = f.choices.length; ok(p.u && !p.u.chu && p.sol[0] && n === ('6M'.includes(q.t) ? 6 : 4) && new Set(f.choices).size === n && +f.ans >= 0, `共通テスト ${k} の選択肢`); ok(f.choices.filter((_, i) => B.grade(String(i), f) === 'ok').length === 1, `共通テスト ${k} の採点`); for (const t of [p.q, ...f.choices, p.sol[0], ...p.sec.body.map(b => b.text || '')]) ok((t.match(/\*\*/g) || []).length % 2 === 0, `共通テスト ${k} の太字: ${t.slice(0, 30)}`); if (q.t === '6') { const o = f.choices[+f.ans].split(' → ').map(m => p.rows.find(r => r[0] === m)[1]); ok(o.join() === q.o.join(), `共通テスト ${k} の順番`); } }
// 中学の復習
for (const u of B.CHU) { ok(u.pts.length >= 3 && u.terms.length >= 8 && u.ng.length >= 1 && u.xs.length >= 2 && u.next.length && u.next.every(x => UNIT[x] && !UNIT[x].chu), `中学 ${u.id} の項目`); ok(u.ev.every((e, i) => !i || u.ev[i - 1].y <= e.y), `中学 ${u.id} の年表の順番`); ok(new Set(u.terms.map(t => t.n)).size === u.terms.length, `中学 ${u.id} の用語が重複`); for (const t of u.terms) ok(![t.n, ...t.alt].some(a => a.length > 1 && t.d.includes(a)), `中学 ${u.id}「${t.n}」の説明に答えが入っている`); for (const s of [...u.pts.flat(), ...u.ng]) ok((s.match(/\*\*/g) || []).length % 2 === 0, `中学 ${u.id} の太字: ${s.slice(0, 30)}`); }
ok(new Set([...UNITS, ...B.CHU].map(u => u.id)).size === UNITS.length + B.CHU.length, '中学と高校の単元のidが重複');
// 地図の指定が、地図の側の項目にあるか
const mapKeys = { w: 'world.html', j: 'japan.html' }; for (const u of [...UNITS, ...B.CHU].filter(u => /^[wj]:/.test(u.map))) { const h = fs.readFileSync(ROOT + mapKeys[u.map[0]], 'utf8'), [m, s] = u.map.slice(2).split('/'); ok(new RegExp(`\\b${m}:\\{n:"`).test(h), `${u.id} の地図の項目 ${m}`); if (s) ok(new RegExp(`\\b${s}:`).test(h), `${u.id} の地図の内訳 ${s}`); }
// オフライン用の一覧に抜けがないか
const sw = fs.readFileSync(ROOT + 'sw.js', 'utf8'), walk = d => fs.readdirSync(ROOT + d, { withFileTypes: true }).flatMap(x => x.isDirectory() ? walk(d + x.name + '/') : x.name.endsWith('.js') ? [d + x.name] : []);
for (const f of walk('js/')) ok(sw.includes(`"${f}"`), `sw.js に ${f} がない`);
for (const m of sw.match(/"[a-z0-9/_-]+\.(js|css|png|svg|webmanifest)[^"]*"/g)) ok(fs.existsSync(ROOT + m.slice(1, -1).split('?')[0]), `sw.js の ${m} がない`);
ok(fs.readFileSync(ROOT + 'js/ui/update.js', 'utf8').includes(`VER = '${JSON.parse(fs.readFileSync(ROOT + 'version.json', 'utf8')).v}'`), '版が update.js と version.json でちがう');
const idx = fs.readFileSync(ROOT + 'index.html', 'utf8'); for (const m of idx.match(/quiz-[a-z]+\.js\?v=\d+/g)) ok(sw.includes(`"${m}"`), `版番号が index.html と sw.js でちがう: ${m}`);
console.log(`${UNITS.length}単元、用語${UNITS.reduce((a, u) => a + u.terms.length, 0)}、例題${B.EX.length}、問題集${B.TOTAL}問、論述${B.ESS.length}、共通テスト${B.KT.length}大問${Object.keys(B.KTQ).length}問、中学${B.CHU.length}単元${B.CHU_COUNT}項目`); done('教材');
