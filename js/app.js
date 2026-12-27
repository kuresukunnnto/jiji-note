// 画面の切りかえと各ページ
import { $, $$, esc, rich, icon, toast, ask, copy, saveFile, fmtTime, ansHTML, tabs, tabOf, setTab } from './ui/dom.js';
import { VER, check, watch } from './ui/update.js';
import { KT, KTQ, PAPERS, ktSlot, ktItems, ktRounds, ktMock, UNITS, CHU, CHU_EX, CHU_COUNT, SETS, sibs, UNIT, GEN, EX, EXNO, ESS, ESS_BY_ID, WAZA, WAZA_BY_ID, LINES, LV, MOCKS, SPRINT, BOOKS, TOTAL, COUNT, byLine, wazaOf, wazaUnit, makeMock, makeSet, newSeed, problem, choose, unitKeys, valid, validItem, pages, bookItem, fy, norm, cut } from './core/bank.js';
import * as store from './core/store.js';
import * as player from './ui/player.js';
import * as WK from './core/weak.js';
import * as plan from './ui/plan.js';
import { pull } from './core/share.js';
import { installHTML, promptInstall, standalone, onInstallChange } from './ui/install.js';
const st = store.state, main = $('#main'), nav = $('#nav');
const ST = ['未学習', '学習中', 'もう少し', '定着'], L4 = Object.keys(LINES);
/** 使う科目。選んでいないときは全部 */
const subs = () => { const s = (st().settings.subs || []).filter(l => LINES[l]); return s.length ? s : L4; };
const myUnits = () => UNITS.filter(u => subs().includes(u.line));
const neigh = u => { const a = sibs(u), i = a.indexOf(u); return [a[i - 1], a[i + 1]]; };
export const go = h => { if (location.hash === '#' + h) route(); else location.hash = '#' + h; };
const theme = () => { const t = st().settings.theme; if (t) document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme; mapTheme(); };
const split = k => { const [a, b] = k.split('#'); return { k: a, seed: +b }; };
const wrongs = () => store.wrongList().filter(k => validItem(split(k))), favs = () => store.favList().filter(k => validItem(split(k)));

/* ---------- ホーム ---------- */
/** 次におすすめの単元 */
function nextUnit() {
  const last = UNIT[st().last]; if (last && !last.chu && subs().includes(last.line)) { if (store.level(last) < 3) return last; const L = byLine[last.line], n = L.slice(L.indexOf(last)).find(u => store.level(u) < 3); if (n) return n; }
  return myUnits().find(u => store.level(u) < 3) || myUnits()[0];
}
function home() {
  const s = st(), u = nextUnit(), d = s.days[store.today()] || { n: 0 }, goal = s.settings.goal, nr = store.dueSkills().filter(valid).length + wrongs().length, ses = player.hasSession(), sk = store.streak(), cards = Object.values(s.cards).filter(c => c.due <= Date.now()).length;
  const Q = [['復習', 'review', 'data-act="review"', nr], ['用語カード', 'card', 'data-go="cards"', cards], ['弱点', 'diag', 'data-go="weak"'], ['計画', 'cal', 'data-go="plan"'], ['問題集', 'book', 'data-go="b"'], ['模試', 'clock', 'data-act="mocks"'], ['論述', 'pen', 'data-go="e"'], standalone() ? ['年表', 'line', 'data-go="tl"'] : ['アプリ追加', 'phone', 'data-go="app"']];
  main.innerHTML = `<div class="hero home"><div class="wrap"><div class="brand"><b><span class="wm">Atlas</span><small>地歴公民</small></b><p class="day"><b>${d.n}</b>/${goal}問${sk ? `<small>${sk}日連続</small>` : ''}</p><button class="ib" data-go="search" aria-label="単元・用語・出来事をさがす">${icon('search')}</button></div><div class="dayb" role="img" aria-label="きょうの目標${goal}問のうち${d.n}問"><i style="width:${Math.min(100, d.n / goal * 100)}%"></i></div>
    ${!s.settings.subs?.length ? `<div class="pickg"><p>どの科目を使いますか?(いくつでも。あとから変えられます)</p><div class="sel4">${L4.map(l => `<button data-pick="${l}" aria-pressed="${picked.has(l)}">${LINES[l]}</button>`).join('')}</div>${picked.size ? '<button class="btn lt" data-act="picked">この科目で始める</button>' : ''}</div>` : ''}
    <div class="next l-${u.line}"><a href="#u-${u.id}"><small>${LINES[u.line]}線　${u.era}　${ST[store.level(u)]}</small><b>${esc(u.name)}</b></a><button class="btn pri" data-start="${u.id}">解く</button></div></div></div>
  <div class="wrap board2">
    ${ses ? `<button class="resume" data-go="play"><b>${esc(ses.title)}の続きから</b><span>${ses.more ? `${ses.i + 1}問目` : `${ses.i + 1} / ${ses.items.length}問目`}${ses.limit ? `　残り ${fmtTime(Math.max(0, ses.limit - ses.used))}` : ''}</span></button>` : ''}
    <div class="quick">${Q.map(([n, ic, a, c]) => `<button ${a}>${icon(ic)}<span>${n}</span>${c ? `<em>${c > 99 ? '99+' : c}</em>` : ''}</button>`).join('')}</div>
    ${plan.homeCard()}${tewaza()}
    <section class="full"><h2>路線図</h2>${maps()}</section><section class="full"><div class="tiles">${tile('kt', '共通テスト', `本番と同じ構成・60分の模試と、大問ごとの演習`)}${tile('e', '二次の論述', `400字まで${ESS.length}題。東大・一橋などの形の模試も`)}${tile('chu', '中学の復習', `地理・歴史・公民の${CHU.length}単元を、抜けがないか確かめる`)}</div></section></div>`;
}
const picked = new Set();
/** 日替わりの奥の手 */
function tewaza() { const P0 = WAZA.filter(w => subs().includes(UNIT[w.unit].line)), n = Math.floor(Date.now() / 864e5) * 2; return `<section><h2>きょうの奥の手</h2><div class="shelf wz2">${[n, n + 1].map(i => wzCard(P0[i % P0.length])).join('')}</div></section>`; }
/** 横に走る路線図。歴史は世界史と日本史の時代をそろえて上下に並べる */
function railmap(lines, eras) {
  const cell = (l, e) => byLine[l].filter(u => u.era === e), col = eras.map(e => Math.max(...lines.map(l => cell(l, e).length)));
  return `<div class="hmap" tabindex="0" role="region" aria-label="路線図。横に動かせます"><div class="hm-in" style="grid-template-columns:repeat(${col.reduce((a, b) => a + b)},var(--sw))">${eras.map((e, i) => `<b class="hg" style="grid-column:span ${col[i]}"><span>${e}</span></b>`).join('')}${lines.map(l => { const A = byLine[l], last = A[A.length - 1]; return eras.map((e, i) => { const U = cell(l, e); return Array.from({ length: col[i] }, (_, k) => { const u = U[k]; return u ? `<a href="#u-${u.id}" class="hs l-${l}${u === A[0] ? ' a' : ''}${u === last ? ' z' : ''}"><i class="st s${store.level(u)}"></i><span>${esc(u.name)}</span></a>` : `<span class="hs l-${l}${e === last.era ? ' no' : ''}" aria-hidden="true"></span>`; }).join(''); }).join(''); }).join('')}</div></div>`;
}
function maps() {
  const S = subs(), h = ['w', 'j'].filter(l => S.includes(l)), o = ['g', 'c'].filter(l => S.includes(l)), er = l => [...new Set(byLine[l].map(u => u.era))];
  return `<div class="legend">${S.map(l => `<span class="l-${l}"><i class="ln"></i>${LINES[l]}</span>`).join('')}<span>${[0, 1, 2, 3].map(i => `<i class="st s${i}"></i>`).join('')} 右ほど定着</span></div>${h.length ? railmap(h, er(h[0])) : ''}${o.length ? `<div class="hm2${o.length > 1 ? ' two' : ''}">${o.map(l => railmap([l], er(l))).join('')}</div>` : ''}`;
}

/* ---------- 単元 ---------- */
const topbar = (t = '') => `<div class="brand"><button class="ib" data-act="back" aria-label="戻る">${icon('back')}</button><b>${esc(t)}</b><button class="ib" data-go="search" aria-label="さがす">${icon('search')}</button></div>`;
const tile = (h, t, d, l = '') => `<a class="tile ${l ? 'l-' + l : ''}" href="#${h}"><b>${esc(t)}</b><span>${esc(d)}</span></a>`;
const head = (t, d = '') => `<div class="phead"><div class="wrap"><h1>${esc(t)}</h1>${d ? `<p>${esc(d)}</p>` : ''}</div></div>`;
const WN = { terr: '地形', clim: '気候', agri: '農産物', res: '資源', pop: '人口', rel: '宗教', lang: '言語', org: '国際機構', gdp: 'GDP', pol: '国と国境' }, JN = { terr: '地形', clim: '気候', agri: '農業', ind: '工業', pop: '人口', pref: '都道府県' };
/** 単元の地図の指定を、題と説明にする */
function mapInfo(m) { const [t, v] = [m[0], m.slice(2)]; if (t === 'h') { const y = +v.split(',')[0]; return [`${fy(y)}年の地図を開く`, '年代を動かして、国境の変化を確かめる']; } const [k] = v.split('/'); return t === 'w' ? [`世界の${WN[k]}を地図で見る`, '国を押すと、くわしい数字が出ます'] : [`日本の${JN[k]}を地図で見る`, '都道府県や項目を押して確かめる']; }
const mapBtn = u => { if (!u.map) return ''; const [t, d] = mapInfo(u.map); return `<a class="mapb" href="#map-${u.map}">${icon('globe')}<span><b>${t}</b><span>${d}</span></span>${icon('right')}</a>`; };
const evList = L => `<ul class="evl evs2">${L.map(e => `<li><time>${fy(e.y)}</time><div><b>${rich(e.t)}</b><span>${rich(e.d)}</span></div></li>`).join('')}</ul>`;
const termList = (L, k = x => x) => `<dl class="trm">${L.map(x => { const t = k(x); return `<div class="l-${x.u?.line || ''}"><dt>${esc(t.n)}${t.alt.length ? `<small>${esc(t.alt.join('、'))}</small>` : ''}</dt><dd>${esc(t.d)}</dd></div>`; }).join('')}</dl>`;
/** 同じころの、もう一方の歴史 */
function meanwhile(u) { const o = u.line === 'w' ? 'j' : u.line === 'j' ? 'w' : ''; if (!o || !u.ev.length) return ''; const a = u.ev[0].y, b = u.ev.at(-1).y, E = byLine[o].flatMap(x => x.ev.map(e => ({ ...e, u: x }))).filter(e => e.y >= a && e.y <= b).sort((x, y) => x.y - y.y), step = Math.max(1, Math.ceil(E.length / 8)), P0 = E.filter((_, i) => i % step === 0); return P0.length ? `<section class="l-${o}"><h2>同じころの${o === 'j' ? '日本' : '世界'}</h2><ul class="evl evs2">${P0.map(e => `<li><time>${fy(e.y)}</time><div><b>${rich(e.t)}</b><span><a href="#u-${e.u.id}">${esc(e.u.name)}</a></span></div></li>`).join('')}</ul></section>` : ''; }
function unit(id) {
  const u = UNIT[id]; if (!u) return home(); st().last = id; store.save(); const wz = wazaUnit(id), es = ESS.filter(e => e.unit === id), xs = (u.chu ? CHU_EX : EX).filter(e => e.u === u), red = !!st().settings.red;
  const T = [['read', '解説'], ['term', `用語<small>${u.terms.length}</small>`], ['ex', `例題<small>${xs.length}</small>`], ['go', '演習']], tb = T.some(t => t[0] === tabOf('u', 'read')) ? tabOf('u', 'read') : 'read';
  const body = {
    read: () => `${mapBtn(u)}<div class="sheetbar"><h2>ポイント</h2><button class="chip" data-act="red" aria-pressed="${red}">赤シート</button></div><section class="rs"><div class="shelf read">${u.pts.map(([t, b], i) => `<article class="pt"><h3><small>${i + 1}/${u.pts.length}</small>${esc(t)}</h3><p>${rich(b)}</p></article>`).join('')}</div></section>
    ${u.ev.length ? `<section><h2>年表</h2>${evList(u.ev)}</section>` : ''}
    <section class="rs"><h2>まちがえやすい所</h2><ul class="ngl g2">${u.ng.map(t => `<li>${rich(t)}</li>`).join('')}</ul></section>${wz.length ? `<section><h2>奥の手</h2><div class="wzs">${wz.map(wzCard).join('')}</div></section>` : ''}${u.chu ? `<section><h2>高校の内容へ進む</h2><div class="tiles">${u.next.map(x => tile('u-' + x, UNIT[x].name, LINES[UNIT[x].line] + '　' + UNIT[x].era, UNIT[x].line)).join('')}</div></section>` : meanwhile(u) + (CHU.some(c => c.next.includes(id)) ? `<section><h2>むずかしいと感じたら</h2><div class="tiles">${CHU.filter(c => c.next.includes(id)).map(c => tile('u-' + c.id, c.name, '中学の内容から確かめる', c.line)).join('')}</div></section>` : '')}`,
    term: () => `<div class="row"><button class="btn pri" data-go="cards-${id}">カードで覚える</button><button class="btn" data-skill="${id}.w">書いて確かめる</button></div>${termList(u.terms)}`,
    ex: () => `<section>${exRows(xs)}</section>`,
    go: () => `<div class="quick q3"><button data-start="${id}">${icon('drill')}<span>おまかせ</span></button><button data-act="ten" data-u="${id}">${icon('clock')}<span>10問テスト</span></button>${u.chu ? `<button data-skill="${id}.w">${icon('pen')}<span>書いて答える</span></button>` : `<button data-go="b-1-${id}">${icon('book')}<span>問題集</span></button>`}</div>${es.length ? `<section><h2>論述</h2>${essRows(es)}</section>` : ''}<section><h2>種類をしぼる</h2><ul class="skills">${u.gens.filter(g => !g.ex).map(g => { const k = st().skills[u.id + '.' + g.id]; return `<li><button data-skill="${u.id}.${g.id}"><span class="lvt v${g.lv}">${LV[g.lv]}</span><b>${esc(g.name)}</b><span class="mt" aria-label="定着度${Math.round((k?.s || 0) * 100)}%"><i style="width:${(k?.s || 0) * 100}%"></i></span><em>${k ? `${k.ok}/${k.n}` : '未'}</em></button></li>`; }).join('')}</ul></section>`,
  };
  main.innerHTML = `<div class="hero slim uh1"><div class="wrap">${topbar()}<div class="uhd l-${u.line}"><p><i class="st s${store.level(u)}"></i>${u.chu ? '中学の復習' : esc(LINES[u.line]) + '線'}　${u.era}</p><h1>${esc(u.name)}</h1><button class="btn lt" data-start="${id}">解く</button></div><div class="nbs">${neigh(u).map((x, i) => x ? `<a href="#u-${x.id}">${i ? '' : icon('left')}<span>${esc(x.name)}</span>${i ? icon('right') : ''}</a>` : '<span></span>').join('')}</div></div></div>${tabs('u', T, tb)}<div class="wrap unit l-${u.line}">${body[tb]()}</div>`;
}
const startUnit = id => { const u = UNIT[id], keys = unitKeys(u), never = !store.mastery(u).tried, lvs = never ? [1, 2] : [1, 2, 3], k = choose(keys, never ? [1] : lvs); player.start({ title: u.name, back: 'u-' + id, more: { keys, lvs }, items: [{ k, seed: newSeed(k) }] }); };

/* ---------- 例題集 ---------- */
const MK = ['', '×', '△', '○'], no3 = n => String(n).padStart(3, '0');
const exRows = L => `<ul class="exl">${L.map(({ k, u, g, no }) => { const m = store.exMark(k); return `<li><a href="#x-${k}" class="l-${u.line}"><span class="exn">${no3(no)}</span><b>${esc(g.name)}</b><span class="lvt v${g.lv}">${LV[g.lv]}</span><em class="mk${m}">${MK[m]}</em></a></li>`; }).join('')}</ul>`;
let xl = '', xm = -1, xu = '';
const subChips = (cur, attr, all) => `<div class="chips sw">${all ? `<button class="chip" ${attr}="" aria-pressed="${cur === ''}">すべて</button>` : ''}${L4.map(l => `<button class="chip l-${l}" ${attr}="${l}" aria-pressed="${l === cur}">${LINES[l]}</button>`).join('')}</div>`;
const lastLine = () => UNIT[st().last]?.line || subs()[0];
function examples() {
  const l = xl || lastLine(), US = byLine[l], u = US.find(x => x.id === xu) || US.find(x => x.id === st().last) || US[0], L = EX.filter(e => e.u === u), F = L.filter(e => xm < 0 || (xm === 0 ? !store.exMark(e.k) : store.exMark(e.k) === 1 || store.exMark(e.k) === 2)), ok = x => EX.filter(e => e.u === x && store.exMark(e.k) === 3).length;
  main.innerHTML = head('例題', `入試で問われる${EX.length}題。選択肢を見て、どこが誤りか言えるようにしてから指針へ`) + `<div class="fbar"><div class="wrap">${subChips(l, 'data-xl')}<div class="chips sw us">${US.map(x => `<button class="chip l-${x.line}" data-xu="${x.id}" aria-pressed="${x === u}">${esc(x.name)}<small>${ok(x)}/${x.xs.length}</small></button>`).join('')}</div></div></div><div class="wrap"><div class="lh"><h2 class="uh l-${u.line}"><a href="#u-${u.id}">${esc(u.name)}</a></h2><select data-xsel aria-label="表示する例題">${[[-1, 'すべて'], [0, 'まだ読んでいない'], [1, '×と△だけ']].map(([v, n]) => `<option value="${v}" ${xm === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div>${F.length ? exRows(F) : '<p class="empty">あてはまる例題はありません。</p>'}</div>`;
  const b = $('.us [aria-pressed=true]'), r = b?.parentElement; if (b) r.scrollLeft = b.offsetLeft - r.offsetLeft - (r.clientWidth - b.clientWidth) / 2;
}
function example(k) {
  if (!EXNO[k]) return examples(); const { u, g } = GEN[k], p = problem({ k, seed: 7 }), f = p.fields[0], w = wazaOf(k), XL = u.chu ? CHU_EX : EX, i = XL.findIndex(e => e.k === k), a = XL[i - 1], b = XL[i + 1], m = store.exMark(k);
  main.innerHTML = `<div class="hero slim"><div class="wrap">${topbar()}<p class="exh"><span>${u.chu ? '中学' + u.era : LINES[u.line]}　例題 ${no3(EXNO[k])}</span><small>${esc(u.name)}　${LV[g.lv]}</small></p></div></div><div class="wrap ex l-${u.line}"><div>
    <div class="q">${rich(p.q)}</div><ul class="exch">${f.choices.map((c, j) => `<li>${'①②③④'[j]} ${rich(c)}</li>`).join('')}</ul></div>
    <div><section class="gd big"><p><b>指針</b>${rich(p.guide)}</p></section>
    <details class="exa"><summary>解答を見る</summary><div class="ans"><b>答え</b><span>${'①②③④'[+f.ans]} ${ansHTML(f)}</span></div><p>${rich(p.sol[0])}</p><p class="gd warn"><b>注意</b>${rich(p.warn)}</p></details>
    ${w.map(wzCard).join('')}
    <div class="exm" role="group" aria-label="この例題の理解度"><span>自分の理解度</span>${[1, 2, 3].map(x => `<button class="mk${x}" data-xk="${k}" data-m="${x}" aria-pressed="${m === x}" aria-label="${['', '解けない', 'あやしい', '自力で解ける'][x]}">${MK[x]}</button>`).join('')}</div>
    <div class="row"><button class="btn pri" data-start="${u.id}">この単元の問題を解く</button><a class="btn" href="#u-${u.id}">解説を読む</a></div>
    </div><nav class="pn">${a ? `<a href="#x-${a.k}">${icon('left')}<span>${no3(a.no)} ${esc(a.u.name)}</span></a>` : '<span></span>'}${b ? `<a href="#x-${b.k}"><span>${no3(b.no)} ${esc(b.u.name)}</span>${icon('right')}</a>` : ''}</nav></div>`;
}

/* ---------- 奥の手 ---------- */
const wzCard = w => `<a class="wz l-${UNIT[w.unit].line}" href="#w-${w.id}"><b>${esc(w.name)}</b><span>${rich(w.claim)}</span></a>`;
let wl = null;
function waza() {
  if (wl === null) wl = ''; const S = wl ? [wl] : L4;
  main.innerHTML = head('奥の手', `暗記の次の一歩。知識を点に変える${WAZA.length}の手筋`) + `<div class="wrap"><div class="filters">${subChips(wl, 'data-wl', true)}</div>${S.map(l => { const x = WAZA.filter(w => UNIT[w.unit].line === l); return `<section><h2>${LINES[l]}<small>${x.length}</small></h2><div class="shelf wz2">${x.map(wzCard).join('')}</div></section>`; }).join('')}</div>`;
}
function wazaPage(id) {
  const w = WAZA_BY_ID[id]; if (!w) return waza(); const u = UNIT[w.unit], i = WAZA.indexOf(w), a = WAZA[i - 1], b = WAZA[i + 1], sk = st().skills[w.drill], p = problem({ k: w.drill, seed: 7 }), f = p.fields[0];
  main.innerHTML = `<div class="hero slim"><div class="wrap">${topbar()}<p class="exh"><span>奥の手</span>${esc(w.name)}<small>${LINES[u.line]}　${esc(u.name)}</small></p></div></div><div class="wrap wp l-${u.line}"><div>
    <section><h2>使う合図</h2><p>${rich(w.cue)}</p></section><div class="claim">${rich(w.claim)}</div>
    <section><h2>なぜ効くか</h2><ol class="steps">${w.why.map(s => `<li>${rich(s)}</li>`).join('')}</ol></section>
    <section class="gd warn big"><p><b>気をつけること</b>${rich(w.note)}</p></section></div>
    <div><section><h2>使ってみる</h2><div class="exq"><div class="q">${rich(p.q)}</div>${player.listHTML(p)}<ul class="exch">${f.choices.map(c => `<li>${rich(c)}</li>`).join('')}</ul><details><summary>解き方を見る</summary><div class="ans"><b>答え</b><span>${ansHTML(f)}</span></div><ol class="steps">${p.sol.map(s => `<li>${rich(s)}</li>`).join('')}</ol></details></div>
    <div class="row"><button class="btn pri" data-skill="${w.drill}">自分で解く</button><a class="btn" href="#u-${u.id}">単元の解説</a></div>${sk ? `<p class="lead">これまで ${sk.n}問中 ${sk.ok}問正解</p>` : ''}</section></div>
    <nav class="pn">${a ? `<a href="#w-${a.id}">${icon('left')}<span>${esc(a.name)}</span></a>` : '<span></span>'}${b ? `<a href="#w-${b.id}"><span>${esc(b.name)}</span>${icon('right')}</a>` : ''}</nav></div>`;
}

/* ---------- 演習メニュー ---------- */
const cfg = { units: new Set(), lv: new Set([1, 2]), n: 10 };
function drill() {
  const S = subs(), M = MOCKS.filter(m => S.includes(m.line) || (m.id === 'm' && S.includes('j')));
  main.innerHTML = head('演習', `用語・並べかえ・正誤・論述。${COUNT.toLocaleString()}項目から何度でも`) + `<div class="wrap">
    <section><h2>問題集<small>${TOTAL.toLocaleString()}問</small></h2><div class="spines">${BOOKS.map(b => `<a class="b${b.id}" href="#b-${b.id}"><i>${b.mark}</i><b>${b.name}</b></a>`).join('')}<a class="b4" href="#e"><i>赤</i><b>論述</b></a><a class="b5" href="#cards"><i>語</i><b>カード</b></a></div></section>
    <section id="mocks"><h2>共通テスト</h2><div class="tiles">${PAPERS.filter(p => S.includes(p.line)).map(p => `<button class="tile l-${p.line}" data-kp="${p.id}"><b>${esc(p.name)}</b><span>本番と同じ構成の模試${ktRounds(p)}回分と、大問ごとの演習</span><em>${ktMin(p)}分・100点</em></button>`).join('')}</div></section>
    <section><h2>知識の模試</h2><div class="shelf">${M.map(m => `<button class="tile" data-mock="${m.id}"><b>${esc(m.name)}</b><span>${esc(m.note)}</span><em>${m.n}題・${m.min}分</em></button>`).join('')}</div></section>
    <section><h2>60秒 用語ダッシュ</h2><div class="shelf sm">${S.map(l => `<a class="tile" href="#sprint-${l}"><b>${SPRINT[l][0]}</b><span>自己ベスト ${st().settings['sprint-' + l] || 0}問</span></a>`).join('')}</div></section>
    <section><h2>弱点と計画</h2><div class="tiles">${tile('chu', '中学の復習', `地理・歴史・公民の${CHU.length}単元。抜けている所をさがす`)}${tile('weak', '弱点分析', 'まちがえ方の傾向から、次の問題を選ぶ')}${tile('plan', '学習計画', '試験日から逆算して、毎日の課題を出す')}</div></section>
    <section><h2>自分で組み合わせる</h2><form id="cf"><fieldset><legend>単元</legend>${S.map(l => `<div class="ug sw"><button type="button" class="chip g" data-all="${l}">${LINES[l]} すべて</button>${byLine[l].map(u => `<button type="button" class="chip l-${l}" data-cu="${u.id}" aria-pressed="${cfg.units.has(u.id)}">${esc(u.name)}</button>`).join('')}</div>`).join('')}</fieldset>
      <fieldset><legend>レベル</legend><div class="chips">${[1, 2, 3].map(l => `<button type="button" class="chip" data-cl="${l}" aria-pressed="${cfg.lv.has(l)}">${LV[l]}</button>`).join('')}</div></fieldset>
      <fieldset><legend>問題数</legend><div class="chips">${[5, 10, 15, 20, 30].map(n => `<button type="button" class="chip" data-cn="${n}" aria-pressed="${cfg.n === n}">${n}問</button>`).join('')}</div></fieldset>
      <div class="row"><button class="btn pri" data-act="custom" type="button">この内容で解く</button><button class="btn" data-act="sheet" type="button">プリントにする</button></div></form></section></div>`;
}
const cfgKeys = () => (cfg.units.size ? [...cfg.units] : myUnits().map(u => u.id)).flatMap(i => unitKeys(UNIT[i]));
function sheet() {
  const ps = makeSet(cfgKeys(), cfg.n, [...cfg.lv]).map(problem);
  main.innerHTML = `<div class="wrap sheet"><div class="noprint row"><button class="btn" data-go="drill">戻る</button><button class="btn pri" data-act="print">印刷・PDFで保存</button><button class="btn" data-act="sheet">問題を作り直す</button></div>
    <h1>地歴公民プリント</h1><p class="nm">名前　　　　　　　　　　　　　　　　月　　日　　　／${ps.length}</p><ol class="pq">${ps.map(p => `<li><div class="q">${rich(p.q)}</div>${player.listHTML(p)}${p.fields[0].type === 'choice' ? `<div class="pc">${p.fields[0].choices.map((c, i) => `<span>${i + 1}. ${rich(c)}</span>`).join('')}</div>` : '<p>答え　＿＿＿＿＿＿＿＿＿＿＿＿</p>'}</li>`).join('')}</ol>
    <h2 class="pb">解答</h2><ol class="pa">${ps.map(p => `<li><div class="ans"><span>${p.fields[0].type === 'choice' ? `${+p.fields[0].ans + 1}. ` : ''}${ansHTML(p.fields[0])}</span></div><p class="ps">${rich(p.sol[0])}</p></li>`).join('')}</ol></div>`; scrollTo(0, 0);
}
const startMock = id => { const m = MOCKS.find(x => x.id === id); player.start({ mode: 'mock', title: m.name, back: 'drill', limit: m.min * 60, items: makeMock(m, 1 + Math.floor(Math.random() * 2e9)) }); };
const askMock = async id => { const m = MOCKS.find(x => x.id === id); if (m && await ask(`${m.name}：${m.n}題・${m.min}分。始めますか?`, '始める')) startMock(id); };
const startSprint = id => { const c = SPRINT[id]; if (!c) return go('drill'); const k = choose(c[1]); player.start({ mode: 'sprint', sid: id, title: c[0], back: 'drill', limit: 60, more: { keys: c[1] }, items: [{ k, seed: newSeed(k) }] }); };
function review() { const wr = wrongs().slice(0, 12).map(split), due = store.dueSkills().filter(k => GEN[k] && !wr.some(w => w.k === k)).slice(0, 20 - wr.length).map(k => ({ k, seed: newSeed(k) })), items = [...due, ...wr]; if (!items.length) return toast('いまは復習する問題がありません'); player.start({ title: '復習', back: 'home', items }); }
function diag() { const S = subs(), n = Math.max(5, Math.floor(28 / S.length)), items = S.flatMap(l => { const L = byLine[l], step = L.length / n; return Array.from({ length: n }, (_, i) => { const u = L[Math.floor(i * step)], ks = unitKeys(u).filter(k => /\.(t|x1|k|w)$/.test(k)), k = ks[Math.floor(Math.random() * ks.length)]; return { k, seed: newSeed(k) }; }); }); player.start({ mode: 'mock', title: '実力診断', back: 'weak', limit: items.length * 50, items }); }

/* ---------- 問題集 ---------- */
let bl = '';
function books() { main.innerHTML = head('問題集', '番号順に、1問ずつつぶしていく') + `<div class="wrap"><div class="bks">${BOOKS.map(b => { const P0 = myUnits().flatMap(u => pages(b, u.id)), ok = P0.filter(p => store.bkMark(p.k, p.i) === 2).length; return `<a class="bk b${b.id}" href="#b-${b.id}"><i>${b.mark}</i><b>${b.name}</b><span>${b.note}</span><em>${P0.length}問<small>${ok}問できた</small></em></a>`; }).join('')}<a class="bk b4" href="#e"><i>赤</i><b>論述</b><span>字数の中で、因果をつないで書く</span><em>${ESS.length}題</em></a></div></div>`; }
function book(i, id) {
  const b = BOOKS.find(x => x.id === i); if (!b) return books(); const u = UNIT[id], num = u ? pages(b, id) : [], done = x => pages(b, x.id).filter(p => store.bkMark(p.k, p.i) === 2).length;
  if (!u || !num.length) { const l = bl || lastLine(); main.innerHTML = head(`問題集　${b.name}`, b.note) + `<div class="fbar"><div class="wrap">${subChips(l, 'data-bl')}</div></div><div class="wrap"><ul class="bul" style="margin-top:16px">${byLine[l].filter(x => pages(b, x.id).length).map(x => { const n = pages(b, x.id).length, d = done(x); return `<li><a href="#b-${i}-${x.id}" class="l-${l}"><b>${esc(x.name)}</b><span class="mt"><i style="width:${d / n * 100}%"></i></span><em>${d}/${n}</em></a></li>`; }).join('')}</ul></div>`; return; }
  main.innerHTML = `<div class="hero slim uh1"><div class="wrap">${topbar()}<div class="uhd l-${u.line}"><p>問題集　${b.name}</p><h1>${esc(u.name)}</h1></div></div></div><div class="wrap l-${u.line}"><div class="nums2">${num.map((p, n) => { const m = store.bkMark(p.k, p.i); return `<button data-bg="${i}|${id}|${n}" class="m${m}" aria-label="${n + 1}番${['', ' まちがえた', ' できた'][m]}">${n + 1}</button>`; }).join('')}</div><p class="lead">緑は最後にできた問題、赤い枠は最後にまちがえた問題です。</p><div class="row"><button class="btn pri" data-bgo="${i}|${id}">できていない問題を10問</button><a class="btn" href="#u-${id}">解説を読む</a></div></div>`;
}
const startBook = (i, id, from) => { const b = BOOKS.find(x => x.id === i), P0 = pages(b, id), L = from === undefined ? P0.filter(p => store.bkMark(p.k, p.i) !== 2).slice(0, 10) : P0.slice(from, from + 10); player.start({ title: `${b.name}　${UNIT[id].name}`, back: `b-${i}-${id}`, items: (L.length ? L : P0.slice(0, 10)).map(bookItem) }); };

/* ---------- 論述 ---------- */
let el = '', ek = '';
const EK = [['X', '400字'], ['L', '300字'], ['M', '150〜250字'], ['S', '60〜120字'], ['D', '資料・表を読む']];
/** 大問で解く。図や資料を読み、設問に順に答える */
const setRows = l => { const L = SETS.filter(s => s.line === l); return [...new Set(L.map(s => s.cat))].map(c => `<h3 class="seth">${c}</h3><div class="tiles">${L.filter(s => s.cat === c).map(s => { const r = s.items.map(i => st().ess[i]?.best).filter(v => v !== undefined); return `<button class="tile l-${l}" data-set="${s.id}"><b>${esc(s.name)}</b><span>${s.fig ? (s.src[1].startsWith('(1)') ? '資料文と' : '') + '図表' : '資料文'}　設問${s.items.length}つ　計${s.q.reduce((a, q) => a + q.lim, 0)}字</span>${r.length ? `<em>${r.length === s.items.length ? '平均' : `${r.length}/${s.items.length}問　`}${Math.round(r.reduce((a, b) => a + b, 0) / r.length * 100)}点</em>` : ''}</button>`; }).join('')}</div>`).join(''); };
const startSet = id => { const s = SETS.find(x => x.id === id); player.start({ title: s.name, back: 'e', items: s.items.map(i => ({ k: 'e.' + i, seed: 0 })) }); };
/** 二次の形をした模試への入り口 */
const essMocks = l => { const M = MOCKS.filter(m => m.line === l && ['et', 'eh', 'jt', 'jh', 'gt'].includes(m.id)); return M.length ? `<section><h2>時間をはかって解く</h2><div class="tiles">${M.map(m => `<button class="tile" data-mock="${m.id}"><b>${esc(m.name)}</b><span>${esc(m.note)}</span><em>${m.n}題・${m.min}分</em></button>`).join('')}</div></section>` : ''; };
const essRows = L => `<ul class="hard">${L.map(e => { const r = st().ess[e.id]; return `<li><a href="#e-${e.id}" class="l-${UNIT[e.unit].line}"><span class="stars" aria-label="難度${e.lvl}">${'★'.repeat(e.lvl)}</span><b>${esc(e.q)}</b><span class="hm">${esc(UNIT[e.unit].name)}　${e.k === 'D' ? '資料　' : ''}${e.lim}字</span><em class="${r ? r.best >= 1 ? 'ok' : 'mid' : ''}">${r ? r.best >= 1 ? '○' : `${Math.round(r.best * 100)}点` : ''}</em></a></li>`; }).join('')}</ul>`;
function essays() { const l = el || lastLine(), A = ESS.filter(e => UNIT[e.unit].line === l && !e.set), ks = EK.filter(([k]) => A.some(e => e.k === k)), f = ks.length > 1 && ks.some(([k]) => k === ek) ? ek : '', L = A.filter(e => !f || e.k === f).sort((a, b) => UNITS.indexOf(UNIT[a.unit]) - UNITS.indexOf(UNIT[b.unit])); main.innerHTML = head('論述', `${ESS.length}題。観点ごとに点がつくので、何が書けていないかがわかります`) + `<div class="fbar"><div class="wrap">${subChips(l, 'data-el')}${ks.length > 1 ? `<div class="chips sw">${[['', 'すべて'], ...ks].map(([k, n]) => `<button class="chip" data-ek="${k}" aria-pressed="${k === f}">${n}<small>${k ? A.filter(e => e.k === k).length : A.length}</small></button>`).join('')}</div>` : ''}</div></div><div class="wrap">${setRows(l) ? `<section><h2>大問で解く</h2><p class="lead">資料や図表を読み、設問に順に答えます。東大の二次に近い形ですが、問題はすべてこのアプリのオリジナルです。</p>${setRows(l)}</section>` : ''}${essMocks(l)}<section><h2>1題ずつ書く</h2>${essRows(L)}</section><section><h2>点を落とさない書き方</h2><ul class="ngl ok g2">${['「背景・経過・影響・比較」のどれを聞いているか、最初に印をつける', '使う用語を4〜5個並べ、矢印でつないでから書き始める', '主語を省かない。「だれが、だれに、何をしたか」を書く', '「進んだ」「広がった」だけで終わらず、その結果まで書く', '字数は指定の8割以上。足りないときは、理由を1文足す', '指定語句は、説明といっしょに使う。並べるだけでは点にならない'].map(t => `<li>${t}</li>`).join('')}</ul></section></div>`; }

/* ---------- 共通テスト ---------- */
let kp = '';
const KTY = [['4', '長い文の正誤', '4つの文から正しいものを選ぶ'], ['2', 'X・Yの正誤', '2つの文を別々に判定する'], ['C', '組合せ', '語句や理由を2つ組み合わせる'], ['6', '年代の順', '3つの出来事を古い順に並べる'], ['M', '図表との対応', 'グラフや表のア〜ウを見分ける']];
/** 大問の得点。最後に解いたときの結果で数える */
const ktScore = s => { const L = s.q.map((_, i) => st().ess[`t.${s.id}.${i}`]); return { n: L.filter(Boolean).length, p: L.reduce((a, r, i) => a + (r?.last >= 1 ? s.pts[i] : 0), 0), full: s.pts.reduce((a, b) => a + b, 0) }; };
const ktMin = p => p.slots.reduce((a, x) => a + x[2], 0);
function kt() {
  const p = PAPERS.find(x => x.id === kp) || PAPERS.find(x => x.line === lastLine()) || PAPERS[0], n = ktRounds(p), qs = Object.entries(KTQ).filter(([, x]) => p.slots.some(([id]) => id === x.s.slot)), rec = i => st().mocks.filter(m => m.name === `${p.name} 第${i + 1}回`).map(m => m.score);
  main.innerHTML = head('共通テスト', `本番と同じ大問の数・配点・60分で通す。すべて書き下ろしの${KT.length}大問${Object.keys(KTQ).length}問`) + `<div class="fbar"><div class="wrap"><div class="chips sw">${PAPERS.map(x => `<button class="chip l-${x.line}" data-kp="${x.id}" aria-pressed="${x === p}">${esc(x.name)}</button>`).join('')}</div></div></div><div class="wrap l-${p.line}">
    <section><h2>本番形式の模試</h2><div class="tiles">${Array.from({ length: n }, (_, i) => { const b = rec(i); return `<button class="tile l-${p.line}" data-km="${p.id}|${i}"><b>第${i + 1}回</b><span>${p.slots.length}大問・${p.slots.reduce((a, [id]) => a + ktSlot(id)[i].q.length, 0)}問・100点</span><em>${b.length ? `最高 ${Math.max(...b)}点` : `${ktMin(p)}分`}</em></button>`; }).join('')}</div><p class="lead" style="margin-top:12px">はじめて解く大問を残すため、時間のある日に通して解くのがおすすめです。${p.slots.some(([id]) => id === 'h') || p.slots.some(([id]) => id === 'p1') ? `第1問${p.slots[0][0] === 'h' ? 'の歴史総合は、世界史と日本史で同じ大問を使います。' : 'と第2問の公共は、倫理と政治・経済で同じ大問を使います。'}` : ''}</p></section>
    <section><h2>大問ごとに解く</h2><ul class="ktr">${p.slots.map(([id, nm, min]) => `<li class="l-${p.line}"><h3>${esc(nm)}<small>${ktSlot(id)[0].pts.reduce((a, b) => a + b, 0)}点　目安${min}分</small></h3><div class="tiles">${ktSlot(id).map(s => { const r = ktScore(s); return `<button class="tile l-${p.line}" data-ks="${s.id}"><b>${esc(s.name)}</b><span>${s.q.length}問</span><em>${r.n ? r.n === s.q.length ? `${r.p}/${r.full}点` : `${r.n}/${s.q.length}問` : '未'}</em></button>`; }).join('')}</div></li>`).join('')}</ul></section>
    <section><h2>設問の形ごとに解く</h2><div class="tiles">${KTY.map(([t, a, b]) => { const c = qs.filter(([, x]) => x.q.t === t).length; return c > 2 ? `<button class="tile l-${p.line}" data-kf="${p.id}|${t}"><b>${a}</b><span>${b}</span><em>${c}問から${Math.min(8, c)}問</em></button>` : ''; }).join('')}</div></section>
    <section><h2>60分の使い方</h2><ol class="steps"><li><b>場面の題と設問を先に見る。</b>何を探せばよいかを決めてから、会話文と資料を読みます。</li><li><b>資料でわかることと、知識が必要なことを分ける。</b>資料に書いてあっても、設問の問いに答えていない選択肢は誤りです。</li><li><b>組合せは、確実なほうから決める。</b>1つ決まれば、選択肢は半分に減ります。</li><li><b>1問に2分以上かけない。</b>印をつけて先へ進み、最後の5分でもどります。</li></ol></section></div>`;
}
const startKtMock = async (id, i) => { const p = PAPERS.find(x => x.id === id), L = ktMock(p, i); if (await ask(`${p.name} 第${i + 1}回：${L.length}問・${ktMin(p)}分。始めますか?`, '始める')) player.start({ mode: 'mock', title: `${p.name} 第${i + 1}回`, back: 'kt', limit: ktMin(p) * 60, items: L }); };
const startKtSet = id => { const s = KT.find(x => x.id === id); player.start({ title: s.name, back: 'kt', items: ktItems(s) }); };
/** 同じ形の設問だけを集める。まだ解いていないもの、まちがえたものを先に出す */
const startKtForm = (id, t) => { const p = PAPERS.find(x => x.id === id), w = k => { const r = st().ess[k]; return !r ? 0 : r.last < 1 ? 1 : 2; }, L = Object.entries(KTQ).filter(([, x]) => x.q.t === t && p.slots.some(([s]) => s === x.s.slot)).map(([k]) => ({ k, o: w(k) + Math.random() * .9 })).sort((a, b) => a.o - b.o).slice(0, 8); player.start({ title: KTY.find(x => x[0] === t)[1], back: 'kt', items: L.map(({ k }) => ({ k, seed: 1 + Math.floor(Math.random() * 998) })) }); };

/* ---------- 中学の復習 ---------- */
/** 分野ごとに、どの単元からも同じ数ずつ出す確認テスト */
const chuTest = (era, n) => { const items = CHU.filter(u => !era || u.era === era).flatMap(u => makeSet(unitKeys(u).filter(k => !/\.o$/.test(k)), n)); player.start({ mode: 'mock', title: `中学の復習　${era || '全分野'}`, back: 'chu', limit: items.length * 50, items }); };
function chu() {
  const low = CHU.map(u => ({ u, ...store.mastery(u) })).filter(x => x.tried && x.m < .5).sort((a, b) => a.m - b.m).slice(0, 4), eras = [...new Set(CHU.map(u => u.era))];
  main.innerHTML = head('中学の復習', `地理・歴史・公民の${CHU.length}単元、${CHU_COUNT}項目。高校の内容でつまずいたら、ここへ`) + `<div class="wrap">
    <section><h2>抜けている所をさがす</h2><p class="lead">すべての単元から少しずつ出します。終わると、単元ごとの点が出ます。</p><div class="tiles"><button class="tile" data-chu="|1"><b>全分野</b><span>${CHU.length}単元から1問ずつ</span><em>${CHU.length}問</em></button>${eras.map(e => { const L = CHU.filter(u => u.era === e); return `<button class="tile l-${L[0].line}" data-chu="${e}|2"><b>${e}</b><span>${L.length}単元から2問ずつ</span><em>${L.length * 2}問</em></button>`; }).join('')}</div></section>
    ${low.length ? `<section><h2>先に復習したい単元</h2><div class="tiles">${low.map(x => tile('u-' + x.u.id, x.u.name, `${x.u.era}　定着度${Math.round(x.m * 100)}%`, x.u.line)).join('')}</div></section>` : ''}
    ${eras.map(e => `<section><h2>${e}</h2><p class="pre">${CHU.filter(u => u.era === e).map(u => `<a class="l-${u.line}" href="#u-${u.id}"><i class="st s${store.level(u)}"></i>${esc(u.name)}</a>`).join('')}</p></section>`).join('')}</div>`;
}

/* ---------- 用語カード ---------- */
let cd = null;
const cardId = (u, t) => u.id + '.' + u.terms.indexOf(t);
function cards(scope = '') {
  const us = UNIT[scope] ? [UNIT[scope]] : LINES[scope] ? byLine[scope] : myUnits(), now = Date.now(), all = us.flatMap(u => u.terms.map(t => ({ u, t, id: cardId(u, t) }))), C = st().cards, due = all.filter(x => C[x.id] && C[x.id].due <= now), neu = all.filter(x => !C[x.id]);
  const start = Math.max(0, neu.findIndex(x => x.u.id === st().last)), L = [...due.sort(() => Math.random() - .5), ...(UNIT[scope] ? neu : [...neu.slice(start), ...neu.slice(0, start)])].slice(0, 20);
  cd = { list: L.length ? L : all.sort(() => Math.random() - .5).slice(0, 20), i: 0, open: false, good: 0, scope, rest: all.length, know: all.filter(x => C[x.id]?.box >= 2).length }; card();
}
function card() {
  const c = cd.list[cd.i], unitS = UNIT[cd.scope];
  main.innerHTML = head('用語カード', `${unitS ? unitS.name + '　' : ''}${cd.rest}枚中 ${cd.know}枚を覚えた`) + `${unitS ? '' : `<div class="fbar"><div class="wrap">${subChips(cd.scope, 'data-cs', true)}</div></div>`}<div class="wrap">${c ? `<button class="fcard l-${c.u.line}" data-act="flip"><span class="cu">${esc(c.u.name)}　${cd.i + 1}/${cd.list.length}</span><b>${esc(c.t.n)}</b>${cd.open ? `<span class="cd">${esc(c.t.d)}</span>` : '<span class="ch">押すと説明が出ます</span>'}</button>${cd.open ? '<div class="row c"><button class="btn" data-act="c0">まだ</button><button class="btn pri" data-act="c1">覚えている</button></div>' : ''}<p class="lead">説明を言ってから、めくりましょう。覚えたカードは、1日・3日・7日・14日とあけて出てきます。</p>` : `<section class="rhead"><p class="big">${cd.good}<small>/ ${cd.list.length}枚</small></p><p>おつかれさまでした。</p><div class="row c"><button class="btn pri" data-go="cards${cd.scope ? '-' + cd.scope : ''}">次の20枚</button><button class="btn" data-go="${unitS ? 'u-' + cd.scope : 'home'}">終わる</button></div></section>`}</div>`;
}
const rate = ok => { store.rateCard(cd.list[cd.i].id, ok); if (ok) cd.good++; cd.i++; cd.open = false; card(); };

/* ---------- 地図室 ---------- */
const MAPS = { h: ['map.html', '動く世界史地図', '前3000年から現在まで、国境と出来事の移り変わり'], w: ['world.html', '世界マップ', 'いまの世界の地形・気候・人口・宗教・資源・国際機構'], j: ['japan.html', '日本マップ', '都道府県・地形・気候・人口・農業・工業地帯'] };
function mapRoom() {
  const row = l => byLine[l].filter(u => u.map).map(u => { const [t] = mapInfo(u.map); return `<a class="tile l-${l}" href="#map-${u.map}"><b>${esc(u.name)}</b><span>${t}</span></a>`; }).join('');
  main.innerHTML = head('地図室', '国境の動きと、いまの世界を、目で見て覚える') + `<div class="wrap"><section>${Object.entries(MAPS).map(([k, m]) => `<a class="mapb" href="#map-${k}">${icon('globe')}<span><b>${m[1]}</b><span>${m[2]}</span></span>${icon('right')}</a>`).join('')}</section>
    <section><h2>調べる</h2><div class="tiles">${tile('tl', '世界と日本の年表', '同じ年に、世界と日本で何が起きていたか')}${tile('gl', '用語集', `${UNITS.reduce((a, u) => a + u.terms.length, 0)}語を、言葉や説明から引く`)}</div></section>
    ${subs().map(l => `<section><h2>${LINES[l]}の単元から開く</h2><div class="shelf sm">${row(l)}</div></section>`).join('')}</div>`;
}
/** 地図を開く。spec は h / w / j、または単元の指定(h:年,西,南,東,北 など) */
function mapView(spec) {
  const m = MAPS[spec[0]]; if (!m || (spec.length > 1 && spec[1] !== ':')) return mapRoom(); const f = $('.mapw iframe'), url = m[0] + (spec.length > 2 ? '#' + spec : ''), src = UNITS.find(u => u.map === spec);
  if (f && f.dataset.p === m[0]) { f.contentWindow.location.hash = spec.length > 2 ? spec : ''; $('.mapw .brand b').textContent = src?.name || m[1]; return; }
  main.innerHTML = `<div class="labw mapw"><div class="hero slim"><div class="wrap"><div class="brand"><button class="ib" data-act="back" aria-label="戻る">${icon('back')}</button><b>${esc(src ? src.name : m[1])}</b>${src ? `<button class="btn gh" data-start="${src.id}">解く</button>` : ''}</div></div></div><iframe src="${esc(url)}" data-p="${m[0]}" title="${esc(m[1])}" allow="fullscreen"></iframe></div>`; $('iframe').onload = mapTheme;
}
function mapTheme() { const t = st().settings.theme; $$('iframe').forEach(f => { try { const r = f.contentDocument.documentElement; if (t) r.dataset.theme = t; } catch { /* まだ読みこみ中 */ } }); }
const AGES = [[-9999, 600, '〜600年'], [600, 1200, '600〜1200年'], [1200, 1500, '1200〜1500年'], [1500, 1700, '1500〜1700年'], [1700, 1850, '1700〜1850年'], [1850, 1914, '1850〜1914年'], [1914, 1945, '1914〜1945年'], [1945, 9999, '1945年〜']];
let te = -1;
function timeline() {
  const ev = UNIT[st().last]?.ev, y0 = ev?.length ? ev[ev.length >> 1].y : 1850; if (te < 0) te = AGES.findIndex(([a, b]) => y0 >= a && y0 < b); const [lo, hi] = AGES[te], by = {};
  for (const l of ['w', 'j']) byLine[l].forEach(u => u.ev.filter(x => x.y >= lo && x.y < hi).forEach(x => ((by[x.y] ||= { w: [], j: [] })[l].push([u, x])))); const ys = Object.keys(by).map(Number).sort((a, b) => a - b), cell = (l, y) => `<div class="l-${l}">${by[y][l].map(([u, x]) => `<a href="#u-${u.id}">${rich(x.t)}</a>`).join('')}</div>`;
  main.innerHTML = head('世界と日本の年表', '左右を見比べて、同じころの出来事をつなぐ') + `<div class="fbar"><div class="wrap"><div class="chips sw">${AGES.map((x, i) => `<button class="chip" data-te="${i}" aria-pressed="${i === te}">${x[2]}</button>`).join('')}</div></div></div><div class="wrap tl"><div class="tlh"><b class="l-w">世界</b><span></span><b class="l-j">日本</b></div>${ys.map(y => `<div class="r">${cell('w', y)}<time>${fy(y)}</time>${cell('j', y)}</div>`).join('')}<p class="lead">出来事を押すと、その単元の解説が開きます。</p></div>`;
  const b = $('[data-te][aria-pressed=true]'), r = b.parentElement; r.scrollLeft = b.offsetLeft - r.offsetLeft - (r.clientWidth - b.clientWidth) / 2;
}
let gs = '';
function glossary() {
  main.innerHTML = head('用語集', '用語や説明の言葉でしぼりこむ') + `<div class="fbar"><div class="wrap">${subChips(gs, 'data-gs', true)}<input class="sq" id="gq" type="search" placeholder="用語・説明でさがす" aria-label="用語をさがす" style="margin:10px 0 6px"></div></div><div class="wrap" id="gl" style="margin-top:14px"></div>`;
  const A = UNITS.filter(u => !gs || u.line === gs).flatMap(u => u.terms.map(t => ({ u, t }))), f = () => { const q = norm($('#gq').value), L = A.filter(({ t }) => !q || norm(t.n + t.alt.join('') + t.d).includes(q)); $('#gl').innerHTML = `<p class="lead">${L.length}語${L.length > 120 ? '。はじめの120語を表示しています' : ''}</p>${termList(L.slice(0, 120), x => x.t)}`; }; $('#gq').oninput = f; f();
}

/* ---------- 弱点分析 ---------- */
const startWeak = (back = 'weak', planId) => { const L = WK.drill(10); if (!L.length) return toast('まだ弱点が見つかっていません'); const bad = wrongs(); player.start({ title: '弱点つぶし', back, plan: planId, items: L.map(k => { const i = bad.findIndex(b => b.startsWith(k + '#')); return i >= 0 ? split(bad.splice(i, 1)[0]) : { k, seed: newSeed(k) }; }) }); };
function weak() {
  const R = WK.ranking(), C = WK.causes(), U = WK.units().slice(0, 4), n = (st().miss || []).length, tot = Object.keys(st().skills).length;
  main.innerHTML = head('弱点分析', 'まちがえ方と定着度から、次に解く問題を選びます') + `<div class="wrap">${!tot ? '<p class="empty">問題を解くと、ここに弱点が出ます。まずは実力診断から始めるのが近道です。</p><div class="row"><button class="btn pri" data-act="diag">実力診断を受ける</button></div>' : `
    <div class="row"><button class="btn pri" data-act="weakgo" ${R.length ? '' : 'disabled'}>弱点つぶしを始める</button><button class="btn" data-act="diag">実力診断</button></div>
    <section><h2>つまずき方<small>${n ? `最近のまちがい${n}件から` : ''}</small></h2>${C.length ? `<div class="bars">${C.map(x => `<div class="bar"><span>${WK.CAUSE[x.c][0]}</span><i><b style="width:${x.p * 100}%"></b></i><em>${Math.round(x.p * 100)}%</em></div>`).join('')}</div><div class="gd warn"><p><b>「${WK.CAUSE[C[0].c][0]}」が多いとき</b>${WK.CAUSE[C[0].c][1]}</p></div>` : '<p class="lead">まちがえた問題の解説で、つまずいた理由を選ぶと、傾向がたまっていきます。</p>'}</section>
    <section><h2>弱い単元</h2>${U.length ? `<ul class="wku">${U.map(x => `<li class="l-${x.u.line}"><a href="#u-${x.u.id}"><b>${esc(x.u.name)}</b></a><p>${x.L.slice(0, 3).map(y => esc(y.g.ex ? '例題' + EXNO[y.k] : y.g.name)).join('、')}</p>${x.before ? `<p class="rt0">前の<a href="#u-${x.before.id}">${esc(x.before.name)}</a>から読み直すと、流れがつながります</p>` : ''}</li>`).join('')}</ul>` : '<p class="lead">いまのところ、目立った弱点はありません。発展の問題や論述に進みましょう。</p>'}</section>
    ${R.length ? `<section><h2>弱い種類</h2><ul class="skills">${R.slice(0, 10).map(x => `<li><button data-skill="${x.k}"><span class="lvt v${x.g.lv}">${LV[x.g.lv]}</span><b>${esc(x.u.name)}　${esc(x.g.ex ? '例題' + EXNO[x.k] : x.g.name)}</b><span class="mt" aria-label="定着度${Math.round(x.s * 100)}%"><i style="width:${x.s * 100}%"></i></span><em>${Math.round(x.s * 100)}%</em></button></li>`).join('')}</ul><p class="lead">3週間前のまちがいは、重みを半分にして数えています。正解が続けば、自然に一覧から消えます。</p></section>` : ''}`}</div>`;
}

/* ---------- 記録 ---------- */
let nt = 'rec';
function stats() {
  const s = st(), days = Object.values(s.days), tot = days.reduce((a, d) => a + d.n, 0), sec = days.reduce((a, d) => a + d.sec, 0), ok = days.reduce((a, d) => a + d.ok, 0), wL = wrongs(), fl = favs();
  const now = new Date(), cells = []; for (let i = 97; i >= 0; i--) { const d = new Date(now); d.setDate(d.getDate() - i); cells.push([store.today(d), s.days[store.today(d)]?.n || 0]); }
  const row = k => { const p = problem(split(k)); return `<li><details><summary><span class="rt l-${p.u.line}"><i class="dot"></i> ${esc(p.u.name)}　${esc(p.name)}</span></summary><div class="rb"><div class="q">${rich(p.q)}</div>${player.listHTML(p)}<div class="row"><button class="btn pri" data-one="${esc(k)}">解く</button>${nt === 'wrong' ? `<button class="btn" data-clear="${esc(k)}">もう大丈夫</button>` : `<button class="btn" data-unfav="${esc(k)}">外す</button>`}</div></div></details></li>`; };
  const opt = (v, n, c) => `<option value="${v}" ${v === c ? 'selected' : ''}>${n}</option>`;
  main.innerHTML = head('記録') + `<div class="wrap"><div class="tabs" role="tablist">${[['rec', '記録'], ['wrong', `解き直し ${wL.length}`], ['fav', `星 ${fl.length}`], ['set', '設定']].map(([k, n]) => `<button role="tab" aria-selected="${nt === k}" data-nt="${k}">${n}</button>`).join('')}</div>${nt === 'rec' ? `
    <section class="nums"><p><b>${tot}</b>解いた問題</p><p><b>${tot ? Math.round(ok / tot * 100) : 0}<small>%</small></b>正答率</p><p><b>${sec >= 3600 ? (sec / 3600).toFixed(1) + '<small>時間</small>' : Math.round(sec / 60) + '<small>分</small>'}</b>解いた時間</p><p><b>${store.streak()}<small>日</small></b>連続</p></section>
    <section><h2>この14週間</h2><div class="cal" role="img" aria-label="日ごとの学習量">${cells.map(([d, n]) => `<i class="c${n === 0 ? 0 : n < 10 ? 1 : n < 30 ? 2 : 3}" title="${d} ${n}問"></i>`).join('')}</div></section>
    <section><h2>科目ごとの定着度</h2><div class="bars">${subs().map(l => { const v = byLine[l].reduce((a, u) => a + store.mastery(u).m, 0) / byLine[l].length; return `<div class="bar l-${l}"><span>${LINES[l]}</span><i><b style="width:${v * 100}%"></b></i><em>${Math.round(v * 100)}%</em></div>`; }).join('')}</div></section><div class="row"><button class="btn" data-go="weak">弱点分析を見る</button></div>
    <section><h2>模試の記録</h2>${s.mocks.length ? `<table class="mk"><thead><tr><th>日付</th><th>模試</th><th>得点</th><th>時間</th></tr></thead><tbody>${s.mocks.slice(0, 20).map(m => `<tr><td>${new Date(m.t).toLocaleDateString('ja-JP', { month: 'numeric', day: 'numeric' })}</td><td>${esc(m.name)}</td><td><b>${+m.score}</b>/${+m.max}</td><td>${fmtTime(+m.sec || 0)}</td></tr>`).join('')}</tbody></table>` : '<p class="empty">模試を受けると、ここに得点が並びます。<a href="#drill">模試を選ぶ</a></p>'}</section>`
    : nt === 'set' ? `<section><h2>使う科目</h2><div class="chips">${L4.map(l => `<button class="chip l-${l}" data-sub="${l}" aria-pressed="${subs().includes(l)}">${LINES[l]}</button>`).join('')}</div></section><section><h2>設定</h2><div class="set"><label>1日の目標<select data-set="goal">${[10, 20, 30, 50, 80].map(n => opt(n, n + '問', s.settings.goal)).join('')}</select></label><label>画面の明るさ<select data-set="theme">${[['', '端末に合わせる'], ['light', '明るい'], ['dark', '暗い']].map(([v, n]) => opt(v, n, s.settings.theme)).join('')}</select></label></div>
      <div class="row"><button class="btn" data-act="export">記録をバックアップ</button><button class="btn" data-act="copyb">バックアップをコピー</button><button class="btn" data-act="import">読み込む</button><button class="btn" data-act="reset">記録を消す</button></div><div id="imp" hidden><textarea id="impt" rows="4" placeholder="バックアップの内容を貼り付け" aria-label="バックアップの内容"></textarea><div class="row"><input type="file" id="impf" accept=".json,application/json" aria-label="バックアップファイル"><button class="btn pri" data-act="doimport">統合する</button></div></div>
      <p class="lead">記録はこの端末のブラウザだけに保存されます。機種変更の前にバックアップしてください。${standalone() ? '' : ' <a href="#app">ホーム画面に追加する</a>'}</p><p class="cite">Lemma 数学は<a href="https://kuresukunnnto.github.io/Moreira/">こちら</a>。記録は別々に保存されます。</p></section><section><h2>アプリの版</h2><p>${VER}　<span class="cite">${esc(location.host)}</span></p><div class="row"><button class="btn" data-act="upd">新しい版を確かめる</button></div></section>`
    : (nt === 'wrong' ? wL : fl).length ? `${nt === 'wrong' ? '<div class="row"><button class="btn pri" data-act="allwrong">まとめて解き直す</button></div>' : ''}<ul class="plist">${(nt === 'wrong' ? wL : fl).slice(0, 60).map(row).join('')}</ul>` : `<p class="empty">${nt === 'wrong' ? 'まちがえた問題は、正解するまでここに残ります。' : '演習中に星を押した問題が、ここに並びます。'}</p>`}</div>`;
}

/* ---------- さがす ---------- */
function search() {
  main.innerHTML = `<div class="hero slim"><div class="wrap">${topbar('さがす')}<input id="sq" class="sq" type="search" placeholder="例：冷戦、株仲間、1789、季節風" aria-label="さがす言葉"></div></div><div class="wrap" id="sr"></div>`;
  const f = () => { const v = $('#sq').value.trim(), q = norm(v), r = $('#sr'); if (!q) { r.innerHTML = `<section><div class="chips">${['革命', '土地制度', '条約', '宗教', '気候', '憲法', '1945', '貿易'].map(w => `<button class="chip" data-w="${w}">${w}</button>`).join('')}</div></section>`; return; } const has = s => norm(s).includes(q);
    const AU = [...UNITS, ...CHU], us = AU.filter(u => has(u.name) || u.pts.some(p => has(p[0]) || has(p[1]))).slice(0, 10), ts = AU.flatMap(u => u.terms.map(t => ({ u, t }))).filter(({ t }) => has(t.n + t.alt.join(' ')) || (q.length > 1 && has(t.d))).sort((a, b) => has(b.t.n) - has(a.t.n)).slice(0, 16), ev = UNITS.flatMap(u => u.ev.map(e => ({ u, e }))).filter(({ e }) => fy(e.y) === v || String(e.y) === v || (q.length > 1 && has(e.t))).slice(0, 12), ws = WAZA.filter(w => has(w.name) || has(w.cue)).slice(0, 6), xs = EX.filter(({ g }) => has(g.ex.q) || has(g.ex.a)).slice(0, 12), es = ESS.filter(e => has(e.q)).slice(0, 8), sec = (n, h) => h ? `<section><h2>${n}</h2>${h}</section>` : '';
    r.innerHTML = sec('単元', us.length && `<p class="pre">${us.map(u => `<a class="l-${u.line}" href="#u-${u.id}"><i class="st s${store.level(u)}"></i>${u.chu ? '中学　' : ''}${esc(u.name)}</a>`).join('')}</p>`) + sec('用語', ts.length && termList(ts, x => x.t)) + sec('出来事', ev.length && `<ul class="evl evs2">${ev.map(({ u, e }) => `<li class="l-${u.line}"><time>${fy(e.y)}</time><div><b>${rich(e.t)}</b><span><a href="#u-${u.id}">${esc(u.name)}</a></span></div></li>`).join('')}</ul>`) + sec('奥の手', ws.length && `<div class="wzs">${ws.map(wzCard).join('')}</div>`) + sec('例題', xs.length && exRows(xs)) + sec('論述', es.length && essRows(es)) || '<p class="empty">見つかりませんでした。短い言葉でさがしてみてください。</p>'; };
  $('#sq').oninput = f; $('#sr').onclick = e => { const w = e.target.closest('[data-w]'); if (w) { $('#sq').value = w.dataset.w; f(); } }; f(); $('#sq').focus();
}
function appPage() { main.innerHTML = head('ホーム画面に追加', 'アプリのように、アイコンから開けます') + `<div class="wrap">${installHTML()}</div>`; }

/* ---------- ルーター ---------- */
let prev = '', hist = [];
const TAB = [[/^(x|x-.*)$/, 'x'], [/^(w|w-.*)$/, 'w'], [/^(m|map-.*|tl|gl)$/, 'm'], [/^stats/, 'stats'], [/^(drill|sprint.*|b|b-.*|e|e-.*|weak|chu|kt|cards.*|mock.*)$/, 'drill'], [/^play/, '']];
function route() {
  const h = decodeURIComponent(location.hash.slice(1)) || 'home', enter = h === 'play' && prev !== 'play'; if (prev === 'play' && h !== 'play') player.leave(); if (h !== prev) { hist.push(prev); hist = hist.slice(-30); } prev = h;
  main.onclick = main.oninput = main.onchange = main.onkeydown = null; document.body.classList.toggle('playing', h === 'play'); document.body.classList.toggle('lab', h.startsWith('map-')); document.body.classList.toggle('redon', !!st().settings.red);
  const tab = (TAB.find(([r]) => r.test(h)) || [0, 'home'])[1]; $$('a', nav).forEach(a => a.setAttribute('aria-current', a.hash === '#' + tab ? 'page' : 'false'));
  const swap = to => { history.replaceState(null, '', '#' + to); hist.pop(); prev = to; }, i = h.indexOf('-'), [a, r] = i < 0 ? [h, ''] : [h.slice(0, i), h.slice(i + 1)];
  if (h === 'play') player.render(main, go); else if (r && a === 'u') unit(r); else if (r && a === 'x') example(r); else if (r && a === 'w') wazaPage(r); else if (r && a === 'map') mapView(r); else if (r && a === 'cards') cards(r);
  else if (r && a === 'b') { const [n, ...id] = r.split('-'); book(+n, id.join('-')); }
  else if (r && a === 'e') { const e = ESS_BY_ID[r]; if (!e) return essays(); swap('e'); el = UNIT[e.unit].line; player.start({ title: '論述', back: 'e', items: [{ k: 'e.' + r, seed: 0 }] }); }
  else if (r && a === 'sprint') { swap('drill'); startSprint(r); } else if (r && a === 'mock') { swap('drill'); drill(); askMock(r); }
  else ({ home, drill, stats, search, cards: () => cards(), x: examples, w: waza, m: mapRoom, tl: timeline, gl: glossary, b: books, e: essays, weak, chu, kt, plan: () => plan.page(main), app: appPage }[h] || home)();
  if (h !== 'play' || enter) scrollTo(0, 0);
}
addEventListener('hashchange', route);
const planGo = (g, id, u) => { if (g === 'review') review(); else if (g === 'cards') go('cards'); else if (g === 'unit') go('u-' + u); else if (g.startsWith('hard:')) { const id2 = g.slice(5); player.start({ title: UNIT[id2].name + ' 仕上げ', back: 'home', plan: id, items: makeSet(unitKeys(UNIT[id2]), 15, [2, 3]) }); } else if (g.startsWith('mock:')) askMock(g.slice(5)); else if (g.startsWith('ess:')) { const L = ESS.filter(e => UNIT[e.unit].line === g.slice(4)).sort((x, y) => (st().ess[x.id]?.best ?? -1) - (st().ess[y.id]?.best ?? -1)); go('e-' + L[0].id); } };
document.addEventListener('click', async e => {
  const rb = e.target.closest('.redon .rs b'); if (rb) { rb.classList.toggle('op'); return; }
  const t = e.target.closest('button,a'); if (!t) return; const d = t.dataset, press = s => $$(s).forEach(b => b.setAttribute('aria-pressed', b === t));
  if (d.plan) { if (await plan.click(d, planGo)) { const y = scrollY; prev === 'home' ? home() : plan.page(main); scrollTo(0, y); } return; }
  if (d.go) go(d.go); else if (d.start) startUnit(d.start); else if (d.set) startSet(d.set); else if (d.kp) { kp = d.kp; prev === 'kt' ? kt() : go('kt'); } else if (d.km) { const [a, i] = d.km.split('|'); startKtMock(a, +i); } else if (d.ks) startKtSet(d.ks); else if (d.kf) startKtForm(...d.kf.split('|')); else if (d.chu) { const [e2, n] = d.chu.split('|'); chuTest(e2, +n); } else if (d.skill) { const { u, g } = GEN[d.skill]; player.start({ title: g.ex ? `${u.name}　例題` : `${u.name}　${g.name}`, back: ['stats', 'weak'].includes(prev) || /^[wx]-/.test(prev) ? prev : 'u-' + u.id, ...(g.count > 1 || g.id === 'o' ? { more: { keys: [d.skill] } } : {}), items: [{ k: d.skill, seed: newSeed(d.skill) }] }); }
  else if (d.pick) { picked.has(d.pick) ? picked.delete(d.pick) : picked.add(d.pick); home(); } else if (d.sub) { const S = new Set(subs()); S.has(d.sub) && S.size > 1 ? S.delete(d.sub) : S.add(d.sub); store.setting('subs', L4.filter(l => S.has(l))); stats(); }
  else if (d.mock) askMock(d.mock); else if (d.bgo) { const [i, id] = d.bgo.split('|'); startBook(+i, id); } else if (d.bg) { const [i, id, n] = d.bg.split('|'); startBook(+i, id, +n); }
  else if (d.cu) { cfg.units.has(d.cu) ? cfg.units.delete(d.cu) : cfg.units.add(d.cu); t.setAttribute('aria-pressed', cfg.units.has(d.cu)); } else if (d.all) { const us = byLine[d.all].map(u => u.id), on = us.every(u => cfg.units.has(u)); us.forEach(u => on ? cfg.units.delete(u) : cfg.units.add(u)); $$('[data-cu]').forEach(b => b.setAttribute('aria-pressed', cfg.units.has(b.dataset.cu))); }
  else if (d.cl) { const l = +d.cl; cfg.lv.has(l) && cfg.lv.size > 1 ? cfg.lv.delete(l) : cfg.lv.add(l); $$('[data-cl]').forEach(b => b.setAttribute('aria-pressed', cfg.lv.has(+b.dataset.cl))); } else if (d.cn) { cfg.n = +d.cn; press('[data-cn]'); }
  else if (d.nt) { nt = d.nt; stats(); } else if (d.tb) { const [n, v] = d.tb.split('|'); setTab(n, v); const y = scrollY, r = t.closest('.tabs'), top = r ? r.offsetTop : 0; route(); scrollTo(0, Math.min(y, top)); }
  else if (d.xl) { xl = d.xl; xu = ''; examples(); } else if (d.xu) { xu = d.xu; examples(); } else if (d.bl) { bl = d.bl; route(); } else if (d.el) { el = d.el; essays(); } else if (d.ek !== undefined) { ek = d.ek; essays(); } else if (d.te) { te = +d.te; timeline(); } else if (d.gs !== undefined) { gs = d.gs; glossary(); } else if (d.cs !== undefined) cards(d.cs);
  else if (d.xk) { const m = +d.m === store.exMark(d.xk) ? 0 : +d.m; store.markEx(d.xk, m); $$('[data-xk]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.m === m)); }
  else if (d.wl !== undefined) { wl = d.wl; waza(); }
  else if (d.one) player.start({ title: nt === 'fav' ? 'お気に入り' : '解き直し', back: 'stats', items: [split(d.one)] }); else if (d.clear) { store.clearWrong(d.clear); stats(); } else if (d.unfav) { store.toggleFav(d.unfav); stats(); }
  else if (d.act) ({
    back: () => { let p = hist.pop(); while (p && (p === prev || p === 'play' || (prev.startsWith('map-') && p.startsWith('map-')))) p = hist.pop(); go(p || 'home'); hist.pop(); }, review, weakgo: () => startWeak(), diag, sheet, print: () => print(),
    mocks: () => { go('drill'); setTimeout(() => $('#mocks')?.scrollIntoView(), 80); }, install: async () => { if (!await promptInstall()) appPage(); }, picked: () => { store.setting('subs', L4.filter(l => picked.has(l))); home(); },
    red: () => { const on = !st().settings.red; store.setting('red', on); document.body.classList.toggle('redon', on); t.setAttribute('aria-pressed', on); $$('.rs b.op').forEach(b => b.classList.remove('op')); toast(on ? '太字を隠しました。押すと1つずつ見えます' : '赤シートを外しました'); },
    ten: () => player.start({ title: UNIT[d.u].name + ' 10問テスト', back: 'u-' + d.u, plan: st().plan ? 'u:' + d.u : undefined, items: makeSet(unitKeys(UNIT[d.u]), 10) }), custom: () => player.start({ title: '組み合わせ演習', back: 'drill', items: makeSet(cfgKeys(), cfg.n, [...cfg.lv]) }),
    upd: () => check(true),
    allwrong: () => player.start({ title: '解き直し', back: 'stats', items: wrongs().slice(0, 20).map(split) }),
    export: () => saveFile(`atlas-chireki-${store.today()}.json`, store.exportJSON()), copyb: () => copy(store.exportJSON()), import: () => { $('#imp').hidden = !$('#imp').hidden; }, doimport: async () => { try { const f = $('#impf').files[0]; store.importJSON(f ? await f.text() : $('#impt').value); theme(); stats(); toast('記録を統合しました'); } catch (x) { toast(x instanceof SyntaxError ? 'バックアップとして読めませんでした' : x.message); } },
    reset: async () => { if (await ask('この端末の、地歴公民の学習記録をすべて消しますか? 元には戻せません。', '消す')) { store.reset(); theme(); stats(); } }, flip: () => { cd.open = true; card(); }, c0: () => rate(false), c1: () => rate(true),
  }[d.act] || (() => {}))();
});
document.addEventListener('change', e => { if (e.target.dataset?.xsel !== undefined) { xm = +e.target.value; examples(); return; } const k = e.target.dataset?.set; if (!k) return; store.setting(k, k === 'goal' ? +e.target.value : e.target.value); theme(); });
onInstallChange(() => { if (prev === 'app') appPage(); else if (prev === 'home') home(); });
// Astrolabe の一括設定が変わっていたら、計画に写す。ほかの画面で変えてもどってきたときも同じ
const shared = () => { if (pull() && (prev === 'home' || (prev === 'plan' && !$('#pn')))) route(); };
document.addEventListener('visibilitychange', () => { if (!document.hidden) shared(); }); addEventListener('storage', e => { if (e.key === 'astrolabe-share-v1') shared(); });
pull(); theme(); route(); watch();
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => { /* オフライン機能なしで続行 */ });
