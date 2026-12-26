// 演習画面(練習・復習・模試・60秒ダッシュ・論述に共通)
import { $, $$, esc, rich, ansHTML, icon, toast, fmtTime, ask, copy } from './dom.js';
import { figHTML, figText } from './fig.js';
import { problem, choose, newSeed, LV, validItem, GEN, EXNO, wazaOf, grade, essCheck, itemOf } from '../core/bank.js';
import { record, regrade, miss, planDone, saveSession, loadSession, toggleFav, isFav, addMock, state, setting } from '../core/store.js';
import { CAUSE, guess } from '../core/weak.js';

let S = null, P = null, inputs = [], phase = 'answer', tick = 0, root = null, go = null;
const cur = () => S.items[S.i], R = () => S.res[S.i] ||= { inputs: [], tries: 0, hints: 0, sec: 0, score: null };
const isMock = () => S.mode === 'mock', isSprint = () => S.mode === 'sprint';
export const hasSession = () => { const s = loadSession(); return s && s.items && s.items.length && s.items.every(validItem) && !s.done ? s : null; };

export function start(spec) { S = { i: 0, res: [], t0: Date.now(), used: 0, mode: 'practice', title: '演習', back: 'home', limit: 0, ...spec }; saveSession(S); location.hash = '#play'; if (root) render(root, go); }
const persist = () => { saveSession(S); };

export function render(el, nav) {
  root = el; go = nav; if (!S) S = hasSession() || loadSession(); if (!S || !S.items || !S.items.every(validItem)) { S = null; nav('home'); return; }
  if (S.done) return results(); clearInterval(tick); tick = setInterval(onTick, 1000); show();
}
export function leave() { clearInterval(tick); if (S) persist(); root = null; }

function onTick() {
  if (!S || S.done || document.hidden) return; S.used++; if (phase === 'answer' || isMock()) R().sec++;
  const t = $('#clock', root); if (t) { const left = S.limit ? Math.max(0, S.limit - S.used) : R().sec; t.textContent = fmtTime(left); t.classList.toggle('low', !!S.limit && left <= Math.min(60, S.limit / 6)); }
  if (S.limit && S.used >= S.limit) { toast('時間になりました'); finish(); } else if (S.used % 10 === 0) persist();
}

export const listHTML = p => p.list ? `<ol class="ordq">${p.list.map((t, i) => `<li><i>${'アイウエ'[i]}</i>${rich(t)}</li>`).join('')}</ol>` : '';
/** 共通テストの場面と資料 */
/** 空欄の記号(前後に空白のあるア・イ…)は、枠でかこむ */
const blank = h => h.replace(/ ([ア-オ]) /g, '<span class="bl">$1</span>');
const TX = s => blank(rich(s.replace(/ ?\/ ?/g, '\n')));
const secHTML = c => `<div class="stim">${c.name ? `<h3>${rich(c.name)}</h3>` : ''}${c.body.map(b => b.t === 'L' ? `<p class="say"><b>${esc(b.who)}</b><span>${blank(rich(b.text))}</span></p>` : b.t === 'D' ? `<figure class="src"><figcaption>${esc(b.name)}</figcaption><p>${TX(b.text)}</p></figure>` : figHTML([b.fig])).join('')}</div>`;
const rowsHTML = p => p.rows ? `<ol class="ordq">${p.rows.map(([a, t]) => `<li><i>${a}</i>${rich(t)}</li>`).join('')}</ol>` : '';
const filled = r => (r?.inputs || []).some(v => v !== '' && v != null);
function show() {
  P = problem(cur()); const r = R(); phase = r.score !== null && !isMock() ? 'done' : 'answer'; inputs = P.ess ? [r.inputs[0] ?? ''] : P.fields.map((_, i) => r.inputs[i] ?? '');
  const n = S.items.length, fk = cur().k + '#' + cur().seed;
  root.innerHTML = `<div class="play l-${P.u.line}${isMock() ? ' mock' : ''}${P.kt ? ' kt' : ''}">
    <header class="ptop"><button class="ib" data-a="quit" aria-label="演習をやめる">${icon('close')}</button>
      <div class="ptitle"><b>${esc(S.title)}</b><span>${S.more ? `${S.i + 1}問目` : `${S.i + 1} / ${n}`}</span></div>
      <span id="clock" class="clock" aria-label="${S.limit ? '残り時間' : '経過時間'}">${fmtTime(S.limit ? Math.max(0, S.limit - S.used) : r.sec)}</span>
      ${isSprint() || P.ess ? '' : `<button class="ib" data-a="fav" aria-label="お気に入り" aria-pressed="${isFav(fk)}">${icon('star')}</button>`}</header>
    ${S.more ? '' : `<div class="pbar"><i style="width:${(S.i / n) * 100}%"></i></div>`}
    ${isMock() ? `<div class="pal">${S.items.map((x, i) => `<button data-jump="${i}" aria-label="${i + 1}問目" aria-current="${i === S.i}" class="${filled(S.res[i]) ? 'on' : ''}">${i + 1}</button>`).join('')}</div>` : ''}
    <div class="pmain"><section class="qa" id="qa"><p class="qmeta"><span class="dot"></span>${P.kt ? esc(P.slot + '　' + P.kt.name) : esc(P.u.name)}${P.kt ? '' : isMock() ? '' : '　' + esc(P.name)}<span class="lv">${P.kt ? P.pts + '点' : LV[P.lv]}</span></p>
      ${P.sec ? secHTML(P.sec) : ''}<div class="q">${P.sec ? `<b class="qno">問${+cur().k.split('.')[2] + 1}</b>` : ''}${rich(P.q)}</div>${listHTML(P)}${rowsHTML(P)}${P.ess ? `${srcHTML(P.ess)}<p class="cite">${P.ess.lim}字以内${P.ess.lim % 30 === 0 ? `(30字×${P.ess.lim / 30}行)` : ''}で答えます。次の言葉を必ず使いましょう。</p><div class="wds">${P.ess.words.map(w => `<span data-wd="${esc(w)}">${esc(w)}</span>`).join('')}</div>` : ''}
      ${P.ess?.plan && !isMock() ? `<details class="plan"><summary>書き出せないときは、組み立て方を見る</summary>${planHTML(P.ess)}</details>` : ''}<div id="hints"></div><div id="after"></div></section>
      <section class="dock" id="dock">${P.ess ? essBox() : `<div class="fields n1">${P.fields.map(fieldHTML).join('')}</div>`}<p class="msg" id="msg" role="status"></p><div class="acts" id="acts"></div></section></div></div>`;
  if (P.kt) $('#acts', root).before($('#hints', root), $('#after', root));
  bind(); acts(); hintsUI(); if (P.ess) count(); if (phase === 'done') after(true); else if (P.fields[0]?.type === 'text' && matchMedia('(pointer:fine)').matches) $('#in0', root)?.focus({ preventScroll: true });
  const pc = $('.pal [aria-current=true]', root); if (pc) pc.parentElement.scrollLeft = pc.offsetLeft - pc.parentElement.clientWidth / 2;
  if (P.sec && S.i && S.items[S.i - 1].k.startsWith('t.') && problem(S.items[S.i - 1]).sec === P.sec && matchMedia('(max-width:959px)').matches) requestAnimationFrame(() => $('.q', root)?.scrollIntoView({ block: 'start' }));
}
const essBox = () => `<textarea class="esa" id="esa" aria-label="論述の答案" placeholder="ここに答案を書きます。紙に書いて、下のボタンから採点することもできます。">${esc(inputs[0])}</textarea><p class="cnt" id="cnt"></p>`;
function count() { const t = inputs[0].replace(/\s/g, ''), c = $('#cnt', root); if (c) { c.textContent = `${t.length} / ${P.ess.lim}字`; c.classList.toggle('ov', t.length > P.ess.lim); } $$('[data-wd]', root).forEach(e => e.classList.toggle('on', t.includes(e.dataset.wd))); }
function fieldHTML(f, i) {
  if (f.type === 'choice') return `<div class="field ch" data-f="${i}"><div class="choices">${f.choices.map((c, j) => `<button type="button" class="choice" data-c="${j}" aria-pressed="${inputs[i] === String(j)}">${rich(c).replace(/\n/g, '<br>')}</button>`).join('')}</div></div>`;
  return `<label class="field act" data-f="${i}"><span class="fi"><input id="in${i}" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(inputs[i])}" aria-label="答え" placeholder="答えを書く" enterkeyhint="done"></span></label>`;
}

function acts() {
  const a = $('#acts', root), r = R(); if (!a) return; const last = !S.more && S.i === S.items.length - 1;
  if (isMock()) { a.innerHTML = `<button class="btn" data-a="prev" ${S.i ? '' : 'disabled'}>前へ</button><button class="btn" data-a="finish">終了して採点</button><button class="btn pri" data-a="next">${last ? '最初に戻る' : '次へ'}</button>`; return; }
  if (phase === 'done') { a.innerHTML = `<button class="btn pri" data-a="next">${last ? '結果を見る' : '次の問題'}</button>`; return; }
  if (P.ess) { a.innerHTML = `<button class="btn pri" data-a="model">模範解答と見比べて採点する</button>`; return; }
  const h = `<button class="btn" data-a="hint" ${r.hints ? 'disabled' : ''}>ヒント</button>`, ch = P.fields[0].type === 'choice';
  a.innerHTML = isSprint() ? '<button class="btn" data-a="reveal">とばす</button>' : `${h}<button class="btn" data-a="reveal">わからない</button>${ch ? '' : '<button class="btn pri" data-a="check">答え合わせ</button>'}`;
}
function hintsUI() { $('#hints', root).innerHTML = R().hints ? `<div class="hint"><b>ヒント</b><div>${rich(P.hint)}</div></div>` : ''; }

function check() {
  const r = R(), f = P.fields[0], g = grade(inputs[0], f), msg = $('#msg', root); if (g === 'err') { msg.textContent = '答えを入れてください。'; return; }
  r.inputs = [...inputs]; if (g === 'ok') return end(r.hints || r.tries ? .7 : 1, true);
  if (f.type === 'text' && !r.tries) { r.tries++; msg.innerHTML = '<b>ちがいます。</b> もう一度だけ考えてみましょう。漢字の書きまちがいも確かめてください。'; $('.field', root).classList.add('ng'); stamp(false); persist(); return; }
  stamp(false); end(0, false);
}
function end(score, right) {
  const r = R(), it = cur(); r.score = score; r.right = right; phase = 'done';
  if (P.ess) record(it.k.slice(2), score, { sec: r.sec, kind: 'ess' }); else if (P.kt) record(it.k, score, { seed: it.seed, sec: r.sec, kind: 'kt' }); else record(it.k, score, { seed: it.seed, sec: r.sec });
  if (!P.ess && score < .7 && !isSprint()) { r.mid = S.t0 + '-' + S.i; r.c = guess(it.k, r); miss(it.k, r.c, r.mid); } persist();
  if (isSprint()) { marks(); if (right) stamp(true); setTimeout(() => { if (S && !S.done && root) next(); }, right ? 300 : 1100); return; }
  if (right) stamp(true); after(false); acts();
}
/** 選択肢に正誤の色をつける */
function marks() { const f = P.fields[0]; if (f?.type !== 'choice') return; $$('.choice', root).forEach(b => { b.disabled = true; if (b.dataset.c === f.ans) b.classList.add('good'); else if (b.dataset.c === inputs[0]) b.classList.add('bad'); }); }
/** 赤ペンの○ / ✓ */
function stamp(ok) { const q = $('#qa', root); $('.stamp', q)?.remove(); const d = document.createElement('div'); d.className = 'stamp ' + (ok ? 'o' : 'x'); d.setAttribute('aria-hidden', 'true'); d.innerHTML = ok ? '<svg viewBox="0 0 100 100"><path d="M55 9C25 7 8 28 9 53s20 40 45 38 39-22 37-45S70 11 42 12"/></svg>' : '<svg viewBox="0 0 100 100"><path d="M20 52l22 28L84 16"/></svg>'; q.append(d); if (!ok) setTimeout(() => d.remove(), 1100); }
const solHTML = p => `<ol class="steps">${p.sol.map(s => `<li>${rich(s)}</li>`).join('')}</ol>`;
const srcHTML = e => (e.src ? `<figure class="src"><figcaption>${esc(e.src[0])}</figcaption><p>${esc(e.src[1]).replace(/\n/g, '<br>')}</p></figure>` : '') + figHTML(e.fig);
/** 生成AIや先生に添削をたのむときの文。問題・資料・採点の観点・答案をまとめる */
const askText = (e, t) => `次の大学入試の論述の答案を、採点基準にそって添削してください。観点ごとの得点と理由、事実の誤り、因果のつながりの弱い所、${e.lim}字以内の改善案を示してください。\n\n■問題(${e.lim}字以内)\n${e.q}\n指定語句: ${e.words.join('、')}\n${e.src ? `\n■資料\n${e.src.join('\n')}\n` : ''}${e.fig ? `\n${figText(e.fig)}\n` : ''}\n■採点基準\n${e.pts.map(p => `・${p[0]}(${p[2]}点)`).join('\n')}\n\n■模範解答の例\n${e.model}\n\n■答案\n${t.trim() || '(ここに答案を書く)'}`;
const askBtn = i => `<div class="row"><button class="btn" data-ask="${i}">添削をたのむ文をコピー</button></div>`;
const planHTML = e => `<ol>${e.plan.map(t => `<li>${esc(t)}</li>`).join('')}</ol>`;
/** 模範解答のあとに出す、組み立て方と失点しやすいところ */
const tipHTML = e => e.plan ? `<h3>組み立て方</h3><div class="plan">${planHTML(e)}</div><h3>点を落としやすいところ</h3><p>${esc(e.ng)}</p>` : '';
export const rubHTML = (e, on, i = '') => `<fieldset class="rub" data-i="${i}"><legend>書けていたものにチェック</legend>${e.pts.map(([n, , w], j) => `<label><input type="checkbox" data-r="${j}" ${on[j] ? 'checked' : ''}><span>${esc(n)}<small>　${w}点</small></span></label>`).join('')}</fieldset>`;
export const essScore = (e, on) => { const t = e.pts.reduce((a, p) => a + p[2], 0); return e.pts.reduce((a, p, i) => a + (on[i] ? p[2] : 0), 0) / t; };
function after(restored) {
  const r = R(), el = $('#after', root), k = cur().k, m = $('#msg', root); if (m) m.textContent = '';
  if (P.ess) { el.innerHTML = `<div class="sol"><p class="verdict ${r.right ? 'ok' : ''}">自己採点 ${Math.round((r.score || 0) * 100)}点</p>${filled(r) ? `<h3>自分の答案</h3><p class="model">${esc(r.inputs[0]).replace(/\n/g, '<br>')}</p>` : ''}<h3>模範解答</h3><p class="model">${esc(P.ess.model)}</p>${tipHTML(P.ess)}${askBtn(S.i)}</div>`; $('#esa', root)?.remove(); $('#cnt', root)?.remove(); return; }
  marks(); $$('.dock input', root).forEach(i => { i.readOnly = true; }); $('.field', root)?.classList.remove('ng'); if (P.fields[0].type === 'text') $('.field', root)?.classList.add(r.right ? 'ok' : 'ng'); if (restored && r.right) stamp(true);
  const w = wazaOf(k), kk = P.kind === 'gen' && GEN[k].g.ex;
  el.innerHTML = `<div class="sol"><p class="verdict ${r.right ? 'ok' : ''}">${r.right ? (r.score >= 1 ? '正解' : '正解。次はヒントなしで') : '解説'}</p>
    <div class="ans"><b>答え</b><span>${ansHTML(P.fields[0])}</span></div>${solHTML(P)}
    ${P.warn ? `<div class="gd warn"><p><b>注意</b>${rich(P.warn)}</p></div>` : ''}
    ${r.mid ? `<div class="why"><p>つまずいたのは?</p><div class="chips">${Object.entries(CAUSE).map(([c, [n]]) => `<button class="chip" data-why="${c}" aria-pressed="${r.c === c}">${n}</button>`).join('')}</div></div>` : ''}
    ${w.map(x => `<p class="more wl"><a href="#w-${x.id}">奥の手　${esc(x.name)}</a></p>`).join('')}${kk ? `<p class="more"><a href="#x-${k}">例題${EXNO[k]}として読む</a></p>` : ''}<p class="more"><a href="#u-${P.u.id}">「${esc(P.u.name)}」の解説を開く</a></p></div>`;
  if (!restored) requestAnimationFrame(() => { const v = $('.verdict', el); if (v && matchMedia('(max-width:959px)').matches) v.scrollIntoView({ block: 'center', behavior: 'smooth' }); });
}
/** 論述の採点。言葉が入っているかを先に見て、最後は自分で決める */
function model() {
  const r = R(); r.inputs = [...inputs]; const on = r.rub || essCheck(P.ess, inputs[0]); r.rub = on; persist();
  $('#after', root).innerHTML = `<div class="sol"><p class="verdict">模範解答</p><p class="model">${esc(P.ess.model)}</p><p class="cite">${P.ess.model.length}字。${inputs[0].trim() ? '答案に入っていた言葉から、先にチェックをつけました。文の意味が合っているかは、自分で確かめて直してください。' : '紙に書いた答案と見比べて、書けていたものにチェックしてください。'}</p>${rubHTML(P.ess, on)}</div>`;
  $('#acts', root).innerHTML = '<button class="btn pri" data-a="self">この採点で記録する</button>'; $('#after', root).scrollIntoView({ block: 'start', behavior: 'smooth' });
}
function next() {
  if (isMock()) { S.i = S.i === S.items.length - 1 ? 0 : S.i + 1; persist(); show(); scrollTo(0, 0); return; }
  if (S.more && S.i === S.items.length - 1) { const k = choose(S.more.keys, S.more.lvs, cur().k); S.items.push({ k, seed: newSeed(k, S.items.filter(x => x.k === k).slice(-8).map(x => itemOf(x.seed))) }); }
  if (S.i === S.items.length - 1) { finish(); return; } S.i++; persist(); show(); scrollTo(0, 0);
}
async function quit() {
  if (isMock() && !await ask('模試を中断しますか? 続きはホームから再開できます。', '中断する', '続ける')) return;
  const any = S.res.some(r => r && r.score !== null), bk = S.back;
  if ((S.more || isSprint()) && any) { finish(); return; }
  if (S.more || isSprint() || (!isMock() && !any)) { S = null; saveSession(null); } else persist();
  go(bk);
}
const keep = () => { R().inputs = [...inputs]; persist(); };

const askCopy = b => copy(askText(problem(S.items[+b.dataset.ask]).ess, S.res[+b.dataset.ask]?.inputs?.[0] || ''));
function bind() {
  root.onclick = async e => {
    const q = e.target.closest('[data-ask]'); if (q) { askCopy(q); return; }
    const c = e.target.closest('[data-c]'); if (c) { if (phase !== 'answer') return; inputs[0] = c.dataset.c; $$('.choice', c.parentElement).forEach(b => b.setAttribute('aria-pressed', b === c)); keep(); if (isMock()) $(`[data-jump="${S.i}"]`, root)?.classList.add('on'); else check(); return; }
    const y = e.target.closest('[data-why]'); if (y) { const r = R(); r.c = y.dataset.why; miss(cur().k, r.c, r.mid); $$('[data-why]', root).forEach(b => b.setAttribute('aria-pressed', b === y)); persist(); return; }
    const j = e.target.closest('[data-jump]'); if (j) { keep(); S.i = +j.dataset.jump; show(); return; }
    const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
    if (a === 'check') check(); else if (a === 'next') { if (isMock()) keep(); next(); } else if (a === 'prev') { keep(); S.i--; show(); }
    else if (a === 'hint') { R().hints = 1; hintsUI(); acts(); persist(); $('#hints', root).lastElementChild?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
    else if (a === 'reveal') { inputs = ['']; R().inputs = []; end(0, false); } else if (a === 'model') model();
    else if (a === 'self') { const on = $$('[data-r]', root).map(x => x.checked), s = essScore(P.ess, on); R().rub = on; end(+s.toFixed(3), s >= 1); scrollTo(0, 0); }
    else if (a === 'fav') { const on = toggleFav(cur().k + '#' + cur().seed); b.setAttribute('aria-pressed', on); toast(on ? 'お気に入りに入れました' : 'お気に入りから外しました'); }
    else if (a === 'finish') { keep(); const left = S.items.filter((_, i) => !filled(S.res[i])).length; if (await ask(left ? `まだ${left}問が空欄です。終了して採点しますか?` : '終了して採点しますか?', '採点する', '続ける')) finish(); }
    else if (a === 'quit') quit();
  };
  root.oninput = e => { if (e.target.id === 'esa') { inputs[0] = e.target.value; count(); R().inputs = [...inputs]; if (isMock()) persist(); return; } const f = e.target.closest?.('.field'); if (!f) return; inputs[0] = e.target.value; f.classList.remove('ok', 'ng'); $('#msg', root).textContent = ''; if (isMock()) keep(); };
  root.onchange = e => { if (e.target.dataset.r !== undefined) { R().rub = $$('[data-r]', root).map(x => x.checked); persist(); } };
  // 日本語の変換を確定するEnterでは採点しない
  root.onkeydown = e => {
    if (e.isComposing || e.keyCode === 229 || e.target.tagName === 'TEXTAREA') return;
    if (e.key === 'Enter' && !['BUTTON', 'A'].includes(e.target.tagName)) { e.preventDefault(); if (phase === 'done' && !isSprint()) next(); else if (isMock()) { keep(); next(); } else if (e.target.tagName === 'INPUT') check(); return; }
    if (/^[1-6]$/.test(e.key) && e.target.tagName !== 'INPUT' && phase === 'answer') $(`[data-c="${+e.key - 1}"]`, root)?.click();
  };
}

/* ---------- 結果 ---------- */
function finish() {
  clearInterval(tick);
  if (isMock()) S.items.forEach((it, i) => { const p = problem(it), r = S.res[i] ||= { inputs: [], tries: 0, hints: 0, sec: 0, score: null }; if (p.ess) { r.rub = essCheck(p.ess, r.inputs[0] || ''); r.score = +essScore(p.ess, r.rub).toFixed(3); r.right = r.score === 1; record(it.k.slice(2), r.score, { sec: r.sec, kind: 'ess' }); return; } r.right = grade(r.inputs[0], p.fields[0]) === 'ok'; r.score = r.right ? 1 : 0; if (!r.right) miss(it.k, guess(it.k, r), S.t0 + '-' + i); record(it.k, r.score, { seed: it.seed, sec: r.sec, kind: p.kt ? 'kt' : 'gen' }); });
  else if (R().score === null) { S.items.pop(); S.res.length = S.items.length; S.i = Math.max(0, S.items.length - 1); }
  if (S.plan && S.res.length === S.items.length && S.res.every(r => r && r.score !== null)) planDone(S.plan);
  S.done = 1; if (isSprint()) { const ok = S.res.filter(r => r && r.right).length, k = 'sprint-' + S.sid; S.best = state().settings[k] || 0; if (ok > S.best) setting(k, ok); }
  if (isMock()) S.mid = logMock(); persist(); results(); scrollTo(0, 0);
}
/** 100点満点。共通テストの大問は、設問の配点で重みをつける */
const score100 = () => { const w = S.items.map(it => it.k.startsWith('t.') ? problem(it).pts : 1), t = w.reduce((a, b) => a + b, 0); return Math.round(w.reduce((a, b, i) => a + b * (S.res[i]?.score || 0), 0) / t * 100); };
function logMock() { addMock({ name: S.title, score: score100(), max: 100, sec: S.used }); return state().mocks[0].t; }
function results() {
  clearInterval(tick); const n = S.items.length; if (!n) { const b = S.back; S = null; saveSession(null); go(b); return; } const full = S.res.filter(r => r && r.right).length, ps = S.items.map(problem), sc = score100();
  const wrong = S.items.filter((it, i) => !it.k.startsWith('e.') && !S.res[i]?.right), by = {}; ps.forEach((p, i) => { const b = by[p.u.id] ||= { u: p.u, s: 0, n: 0 }; b.s += S.res[i]?.score || 0; b.n++; }); const parts = {}; ps.forEach((p, i) => { if (!p.kt) return; const b = parts[p.kt.id] ||= { u: p.u, name: `${p.slot}　${p.kt.name}`, s: 0, n: 0 }; b.s += (S.res[i]?.score || 0) * p.pts; b.n += p.pts; }); const rows = Object.values(Object.keys(parts).length ? parts : by);
  const weak = Object.values(by).sort((a, b) => a.s / a.n - b.s / b.n)[0], ess = ps.some(p => p.ess), pts = isMock() || (ess && n === 1);
  root.innerHTML = `<div class="res"><header class="ptop"><button class="ib" data-a="home" aria-label="閉じる">${icon('close')}</button><div class="ptitle"><b>${esc(S.title)}</b><span>結果</span></div></header>
    <div class="rhead"><p class="big">${pts ? `${sc}<small>/ 100点</small>` : `${full}<small>${isSprint() ? '問正解' : `/ ${n}問`}</small>`}</p><p>${isSprint() ? (full > S.best ? `自己ベスト更新(前回 ${S.best}問)` : `自己ベストは ${S.best}問`) : `かかった時間 ${fmtTime(S.used)}　${weak && weak.s < weak.n ? `次に伸ばすなら <a href="#u-${weak.u.id}">${esc(weak.u.name)}</a>` : '全問正解です。'}`}</p>
      <div class="row">${wrong.length ? `<button class="btn pri" data-a="retry">まちがえた${wrong.length}問を解き直す</button>` : ''}${isSprint() ? '<button class="btn" data-a="re">もう一度</button>' : isMock() || ess ? '' : '<button class="btn" data-a="cont">もっと解く</button>'}<button class="btn" data-a="home">終わる</button></div></div>
    ${rows.length > 1 ? `<div class="bars">${rows.map(b => `<div class="bar l-${b.u.line}"><span>${esc(b.name || b.u.name)}</span><i><b style="width:${b.s / b.n * 100}%"></b></i><em>${+(b.s).toFixed(1)}/${b.n}</em></div>`).join('')}</div>` : ''}
    <ol class="rlist">${ps.map((p, i) => { const r = S.res[i] || {}, v = r.inputs?.[0]; return `<li class="${r.right ? 'ok' : 'ng'}"><details ${p.ess ? 'open' : ''}><summary><span class="mk">${r.right ? '○' : r.score > 0 ? '△' : '✓'}</span><span class="rt">${esc(p.kt ? p.name : p.u.name + '　' + p.name)}</span><time>${fmtTime(r.sec || 0)}</time></summary><div class="rb">${p.sec ? `<details class="plan"><summary>資料を見る</summary>${secHTML(p.sec)}</details>` : ''}<div class="q">${rich(p.q)}</div>${listHTML(p)}${rowsHTML(p)}${p.ess ? srcHTML(p.ess) + `${v ? `<h3>自分の答案</h3><p class="model">${esc(v)}</p>` : ''}<h3>模範解答</h3><p class="model">${esc(p.ess.model)}</p>${tipHTML(p.ess)}${isMock() ? rubHTML(p.ess, r.rub || [], i) : ''}${askBtn(i)}` : `<div class="ans"><b>あなたの答え</b><span>${v ? rich(p.fields[0].type === 'choice' ? p.fields[0].choices[+v] : v).replace(/\n/g, '　') : '空欄'}</span></div><div class="ans"><b>答え</b><span>${ansHTML(p.fields[0])}</span></div>${solHTML(p)}`}</div></details></li>`; }).join('')}</ol></div>`;
  root.onclick = e => { const q = e.target.closest('[data-ask]'); if (q) { askCopy(q); return; } const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, o = S; if (a === 'home') { S = null; saveSession(null); go(o.back); } else if (a === 'retry') start({ title: '解き直し', items: wrong, back: o.back }); else if (a === 're') { S = null; go('sprint-' + o.sid); } else if (a === 'cont') { const keys = o.more ? o.more.keys : [...new Set(o.items.map(x => x.k))].filter(k => GEN[k]), k = choose(keys, o.more?.lvs); start({ title: o.title.replace(/ 続き$/, '') + ' 続き', back: o.back, more: { keys, lvs: o.more?.lvs }, items: [{ k, seed: newSeed(k) }] }); } };
  root.onchange = e => { const f = e.target.closest('.rub'); if (!f) return; const i = +f.dataset.i, on = $$('[data-r]', f).map(x => x.checked), r = S.res[i], p = problem(S.items[i]); r.rub = on; r.score = +essScore(p.ess, on).toFixed(3); r.right = r.score >= 1; regrade(S.items[i].k.slice(2), r.score); const m = state().mocks.find(x => x.t === S.mid); if (m) m.score = score100(); persist(); $('.rhead .big', root).innerHTML = `${score100()}<small>/ 100点</small>`; };
  root.oninput = root.onkeydown = null;
}
