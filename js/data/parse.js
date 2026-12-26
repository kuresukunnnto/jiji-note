// 教材の本文(world*.js など)を読みこむ。1行に1項目、「 | 」で区切る
//   # id | 路線(w世界史 j日本史 g地理 c公民) | 時代・区分 | 単元名 | 地図(h:年,西,南,東,北 / w:項目 / j:項目 / -)
//   P 見出し | 本文(**太字**は赤シートで隠れる)     E 年 | 出来事 | ひとこと
//   T 種類 用語=別の書き方 | 説明                  N まちがえやすい所
//   X レベル | 問題 | 正解 | 誤答 // 誤答 // 誤答 | 指針 | 解説 | 注意
//   種類: p人物 e事件 s国・地名 b著作・文化財 k制度・考え方。正誤の選択肢を同じ種類からつくるために使う
// 学習記録は「単元.種類.番号」で残るので、T・X・E を足すときは単元の最後に足すこと
export function parse(...texts) {
  const out = []; let u = null;
  texts.join('\n').split('\n').forEach((raw, i) => {
    const l = raw.trim(); if (!l) return; const t = l[0], f = l.slice(2).split(' | ').map(s => s.trim()), bad = m => { throw new Error(`教材${i + 1}行目: ${m}: ${l.slice(0, 60)}`); };
    if (t === '#') { if (f.length !== 5) bad('単元の見出しは5項目'); u = { id: f[0], line: f[1], era: f[2], name: f[3], map: f[4] === '-' ? '' : f[4], pts: [], ev: [], terms: [], ng: [], xs: [] }; out.push(u); return; }
    if (!u) bad('単元の前に項目がある');
    if (t === 'P') { if (f.length !== 2) bad('Pは2項目'); u.pts.push(f); }
    else if (t === 'E') { if (f.length !== 3 || !/^-?\d+$/.test(f[0])) bad('Eは年と2項目'); u.ev.push({ y: +f[0], t: f[1], d: f[2] }); }
    else if (t === 'T') { if (f.length !== 2) bad('Tは2項目'); const c = f[0][0], [n, ...alt] = f[0].slice(2).split('='); if (!'pesbk'.includes(c) || f[0][1] !== ' ') bad('Tの種類'); u.terms.push({ c, n, alt, d: f[1] }); }
    else if (t === 'N') u.ng.push(l.slice(2));
    else if (t === 'X') { if (f.length !== 7) bad(`Xは7項目(${f.length})`); u.xs.push({ lv: +f[0], q: f[1], a: f[2], w: f[3].split(' // '), g: f[4], s: f[5], n: f[6] }); if (u.xs.at(-1).w.length !== 3) bad('誤答は3つ'); }
    else bad('行の種類');
  });
  return out;
}
