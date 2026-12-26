// 弱点分析。まちがえ方の記録と定着度から、次に解くべき問題を選ぶ(画面には依存しない)
import { GEN, byLine } from './bank.js';
import { state } from './store.js';
const DAY = 864e5;
export const CAUSE = {
  know: ['用語を知らなかった', '用語カードを1日20枚。新しい用語は、同じ時代の知っている出来事と組にすると残りやすくなります。'],
  mix: ['似た用語と混同した', '混同した2つを並べて、ちがいを1つだけ言えるようにしましょう。「ほかの選択肢」の説明を読むのが近道です。'],
  time: ['時代や順番があいまい', '年表を開き、前後の出来事を「原因→結果」でつないで声に出しましょう。世紀と代表の出来事だけは丸ごと覚えます。'],
  why: ['理由や流れがわからない', '単元の解説にもどり、赤シートで太字を隠して説明してみましょう。人に話すつもりで言えれば十分です。'],
  read: ['問題の読みちがい', '「正しいもの」「誤っているもの」に印をつけ、選択肢は主語と時代から先に確かめましょう。'],
};
/** 答え方から、つまずきの種類を推しはかる。本人が選び直せる */
export const guess = (k, r) => { const t = k.split('.')[1]; return !(r.inputs || []).some(v => v !== '' && v != null) ? 'know' : k.startsWith('t.') ? 'read' : t === 'o' ? 'time' : /^x/.test(t) ? 'why' : t === 'w' ? 'know' : 'mix'; };
const w = (t, now) => Math.pow(.5, (now - t) / (21 * DAY)); // 3週間で重みが半分
/** 種類ごとの弱さ 0〜。解いたことのないものは対象にしない */
export function ranking(now = Date.now()) {
  const S = state(), m = {}; for (const x of S.miss || []) if (GEN[x.k]) m[x.k] = (m[x.k] || 0) + w(x.t, now);
  return Object.entries(S.skills).filter(([k, v]) => GEN[k] && v.n && m[k]).map(([k, v]) => ({ k, u: GEN[k].u, g: GEN[k].g, s: v.s, n: v.n, v: (1 - v.s) + Math.min(1, m[k] * .3) })).filter(x => x.v >= .5).sort((a, b) => b.v - a.v);
}
/** つまずきの種類ごとの割合 [{c, p}] */
export function causes(now = Date.now()) { const c = {}; let t = 0; for (const x of state().miss || []) { const v = w(x.t, now); if (!CAUSE[x.c]) continue; c[x.c] = (c[x.c] || 0) + v; t += v; } return Object.entries(c).map(([k, v]) => ({ c: k, p: v / t })).sort((a, b) => b.p - a.p); }
/** 弱い単元と、その1つ前の単元(流れの出発点) */
export function units(now = Date.now()) {
  const by = {}; for (const x of ranking(now)) { const b = by[x.u.id] ||= { u: x.u, v: 0, L: [] }; b.L.push(x); b.v += x.v; }
  return Object.values(by).sort((a, b) => b.v - a.v).map(x => { const L = byLine[x.u.line], p = L[L.indexOf(x.u) - 1]; return { ...x, before: p && p.era === x.u.era ? p : null }; });
}
/** 弱点つぶしの問題。まちがえた項目をそのまま、足りなければ弱い種類から */
export function drill(n = 10, now = Date.now()) { const out = []; for (let r = 0; r < 4 && out.length < n; r++) for (const x of ranking(now)) { if (out.length >= n) break; if (x.g.count > r) out.push(x.k); } return out; }
export const ready = () => (state().miss || []).length >= 3 && ranking().length > 0;
