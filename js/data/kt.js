// 共通テスト形式の大問。本文は kt-*.js に、1行に1項目で書く。過去問は使わず、すべて書き下ろし
//   @ id | 枠(SLOTS の id) | 題 | 配点(設問の順に , で区切る)
//   S 見出し            ここから新しい場面(A・B など)。続く L・D・G は、次の S までの設問に共通の資料になる
//   L 話し手 | 発言      会話文       D 題 | 本文   史料・メモ・ノート(/ で改行)       G 図の名前   FIG の図表
//   4 単元 | 問 | 正解 | 誤答 // 誤答 // 誤答 | 解説          四択
//   2 単元 | 問 | X文 | ○か× | Y文 | ○か× | 解説            正誤の組合せ(四択)
//   C 単元 | 問 | アの正解 // アの誤答 | イの正解 // イの誤答 | 解説    語句や文の組合せ(四択)
//   6 単元 | 問 | 古い順に3つ // で区切る | 解説              年代の順(六択)
//   M 単元 | 問 | 名前=ア // 名前=イ // 名前=ウ | 解説          図表のア〜ウとの対応(六択)
// 記録は「t.大問のid.番号」で残るので、設問は大問の最後に足すこと
import h from './kt-h.js'; import w from './kt-w.js'; import j from './kt-j.js'; import g from './kt-g.js'; import c from './kt-c.js';
/** 科目ごとの大問の枠。2026年度の本試験の構成(配点・設問数)に合わせる。[枠, 名前, 分の目安] */
export const PAPERS = [
  { id: 'kw', line: 'w', name: '歴史総合、世界史探究', slots: [['h', '第1問 歴史総合', 15], ['w2', '第2問', 12], ['w3', '第3問', 11], ['w4', '第4問', 11], ['w5', '第5問', 11]] },
  { id: 'kj', line: 'j', name: '歴史総合、日本史探究', slots: [['h', '第1問 歴史総合', 15], ['j2', '第2問 通史', 9], ['j3', '第3問 古代', 9], ['j4', '第4問 中世', 9], ['j5', '第5問 近世', 9], ['j6', '第6問 近現代', 9]] },
  { id: 'kg', line: 'g', name: '地理総合、地理探究', slots: [['g1', '第1問 生活文化', 8], ['g2', '第2問 地域調査', 8], ['g3', '第3問 自然環境と災害', 13], ['g4', '第4問 資源と産業', 10], ['g5', '第5問 人口と都市', 12], ['g6', '第6問 地誌', 9]] },
  { id: 'ke', line: 'c', name: '公共、倫理', slots: [['p1', '第1問 公共', 7], ['p2', '第2問 公共', 7], ['e3', '第3問 源流思想と西洋思想', 16], ['e4', '第4問 日本の思想', 10], ['e5', '第5問 心理と生命', 10], ['e6', '第6問 現代の課題', 10]] },
  { id: 'ks', line: 'c', name: '公共、政治・経済', slots: [['p1', '第1問 公共', 7], ['p2', '第2問 公共', 7], ['s3', '第3問 国際', 12], ['s4', '第4問 政治と経済', 12], ['s5', '第5問 地域と財政', 11], ['s6', '第6問 地球規模の課題', 11]] },
];
export const FIG = { ...h.fig, ...w.fig, ...j.fig, ...g.fig, ...c.fig };
function parse(txt) {
  const out = []; let s = null, sec = null;
  txt.split('\n').forEach((raw, n) => {
    const l = raw.trim(); if (!l) return; const t = l[0], f = l.slice(2).split(' | ').map(x => x.trim()), bad = m => { throw new Error(`共通テストの大問${n + 1}行目: ${m}: ${l.slice(0, 50)}`); }, list = (x, k) => { const a = x.split(' // ').map(y => y.trim()); if (a.length !== k) bad(`${k}つに分かれていない`); return a; };
    if (t === '@') { if (f.length !== 4) bad('見出しは4項目'); s = { id: f[0], slot: f[1], name: f[2], pts: f[3].split(',').map(Number), q: [] }; out.push(s); sec = null; return; }
    if (t === 'S') { sec = { name: f[0], body: [] }; return; }
    if (!sec) bad('場面(S)の前に項目がある');
    if (t === 'L') { if (f.length !== 2) bad('Lは2項目'); sec.body.push({ t, who: f[0], text: f[1] }); return; }
    if (t === 'D') { if (f.length !== 2) bad('Dは2項目'); sec.body.push({ t, name: f[0], text: f[1] }); return; }
    if (t === 'G') { if (!FIG[f[0]]) bad('図がない'); sec.body.push({ t, fig: FIG[f[0]] }); return; }
    const q = { t, unit: f[0], q: f[1], sol: f.at(-1), sec, first: !s.q.some(x => x.sec === sec) };
    if (f.length !== (t === '2' ? 7 : '4C'.includes(t) ? 5 : 4)) bad(`項目の数(${f.length})`);
    if (t === '4') { q.a = f[2]; q.w = list(f[3], 3); } else if (t === '2') { q.xy = [[f[2], f[3]], [f[4], f[5]]]; if (!q.xy.every(x => /^[○×]$/.test(x[1]))) bad('○×'); }
    else if (t === 'C') q.c = [list(f[2], 2), list(f[3], 2)]; else if (t === '6') q.o = list(f[2], 3); else if (t === 'M') { q.m = list(f[2], 3).map(x => x.split('=')); if (q.m.map(x => x[1]).sort().join('') !== 'アイウ') bad('対応はア・イ・ウ'); } else bad('行の種類');
    s.q.push(q);
  });
  return out;
}
export const KT = parse([h.text, w.text, j.text, g.text, c.text].join('\n'));
