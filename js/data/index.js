// 教材をまとめて読みこむ。地図のクイズ用データ(quiz-*.js)は、先に <script> で読みこんでおく
import { parse } from './parse.js';
import w1 from './world1.js'; import w2 from './world2.js'; import w3 from './world3.js';
import j1 from './japan1.js'; import j2 from './japan2.js';
import g1 from './geo.js'; import g2 from './geo2.js';
import c1 from './civ.js';
import { ESSAYS, ESSAY_UNIT } from './essay.js';
import { SETS_J, LONG_J } from './niji-j.js'; import { SETS_G } from './niji-g.js'; import { LONG_W, FIG_W } from './niji-w.js';
import chu, { NEXT } from './chu.js';
export const UNITS = parse(w1, w2, w3, j1, j2, g1, g2, c1);
/** 中学の復習の単元。高校の単元(UNITS)とは別に数える。next は続けて読む高校の単元 */
export const CHU = parse(chu).map(u => ({ ...u, chu: true, next: NEXT[u.id] || [] }));
const G = globalThis;
/** 地図のクイズの知識問題を、年と場所で単元に割りふる。[年, 難しさ1-4, 経度, 緯度, 種別, 問題, 正解, 誤答3つ, 解説] */
export function knowUnit([y, , lon, lat]) {
  const eastAsia = lon > 95 && lat > 18, south = lon > 60 && lon <= 95 && lat < 38, sea = lon > 92 && lon < 142 && lat <= 18, am = lon < -30, west = lon >= 25 && lon <= 63 && lat >= 12 && lat < 42;
  if (am) return y < 1492 ? 'w-age' : y < 1700 ? 'w-age' : y < 1850 ? 'w-rev' : y < 1914 ? 'w-19' : y < 1929 ? 'w-ww1' : y < 1946 ? 'w-ww2' : y < 1990 ? 'w-cold' : 'w-now';
  if (y >= 1990) return 'w-now'; if (y >= 1945) return 'w-cold'; if (y >= 1929) return 'w-ww2'; if (y >= 1914) return 'w-ww1';
  if (eastAsia) return y < 0 ? 'w-china1' : y < 220 ? 'w-china1' : y < 907 ? 'w-china2' : y < 1368 ? 'w-song' : y < 1800 ? 'w-ming' : 'w-asia19';
  if (south || sea) return y < 1200 ? 'w-india' : y < 1800 ? 'w-isl2' : 'w-asia19';
  if (lon < 30 && lat > 40.5 && y >= 480 && y < 1453) return 'w-europe1';
  if (west && y >= 610) return y < 1300 ? 'w-islam' : y < 1800 ? 'w-isl2' : 'w-asia19';
  if (lat < 20) return y < 1500 ? 'w-islam' : y < 1800 ? 'w-age' : 'w-imp';
  if (y < -30) return lon < 19 ? 'w-rome' : 'w-orient'; if (y < 480) return 'w-rome'; if (y < 1450) return 'w-europe1'; if (y < 1600) return 'w-age'; if (y < 1760) return 'w-abs'; if (y < 1815) return 'w-rev';
  return y < 1875 ? 'w-19' : 'w-imp';
}
export const KNOW = {}; (G.QZ_KNOW || []).forEach(k => { (KNOW[knowUnit(k)] ||= []).push(k); });
/** 首都: [都市, 国, 緯度, 経度, 難しさ, ひとこと]。首都がいくつもある国は、まぎらわしいので出さない */
const capN = {}; const caps = (G.QZ_CITY || []).filter(c => c[6]); caps.forEach(c => { capN[c[1]] = (capN[c[1]] || 0) + 1; });
export const CAPS = {}; const CU = { トルコ: 'g-asia2', ジョージア: 'g-asia2', アルメニア: 'g-asia2', チュニジア: 'g-asia2', アルジェリア: 'g-asia2', マルタ: 'g-eur', キプロス: 'g-eur' };
const capUnit = ([, n, lat, lon]) => CU[n] || (lon < -30 ? 'g-amer' : lon > 110 && lat < 0 && lon > 128 || lon > 155 ? 'g-ocea' : lat > 36 && lon < 45 || lat > 34.5 && lon < 0 ? 'g-eur' : lon >= 66 ? 'g-asia1' : 'g-asia2');
caps.filter(c => capN[c[1]] === 1 && c[4] <= 3).forEach(c => { (CAPS[capUnit(c)] ||= []).push(c); });
/** 地形の名前: [名, 種類, 緯度, 経度, 難しさ, 説明] */
export const TERR = (G.QZ_TERR || []).filter(t => t[5] && t[4] <= 3);
/** 資料や図表を読んで、いくつかの設問に答える大問。items は設問の論述の id */
export const SETS = [...SETS_J.map(s => ({ ...s, line: 'j' })), ...SETS_G.map(s => ({ ...s, line: 'g' }))].map(s => ({ ...s, items: s.q.map((_, i) => s.id + 'abcdef'[i]) }));
const setQ = SETS.flatMap(s => s.q.map((e, i) => ({ ...e, id: s.items[i], k: 'D', q: `設問${'ABCDEF'[i]}　${e.q}`, src: s.src, fig: s.fig, set: s.id, name: `${s.name}　設問${'ABCDEF'[i]}` })));
/** 論述。k は形式(X=400字 / L=300字 / S=60〜120字 / D=資料・図表。ないものは150〜250字)。id は順番で決まるので、QZ_ESSAY の途中に足さない */
export const ESS = [...(G.QZ_ESSAY || []).map((e, i) => ({ id: 'w' + (i + 1), unit: e.u || ESSAY_UNIT[i], k: e.k || 'M', lvl: e.lvl, lim: e.lim, q: e.q, words: e.words, model: e.model, pts: e.pts, src: e.src, plan: e.plan, ng: e.ng })), ...ESSAYS, ...LONG_W, ...FIG_W, ...LONG_J, ...setQ];
