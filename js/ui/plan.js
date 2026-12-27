// 学習計画の画面
import { $, esc, icon, toast, ask } from './dom.js';
import * as store from '../core/store.js';
import * as PL from '../core/plan.js';
import * as share from '../core/share.js';
import { LINES, UNIT } from '../core/bank.js';
const L4 = Object.keys(LINES), ckb = (on, id, name) => `<button class="ck" role="checkbox" aria-checked="${on}" data-plan="ck" data-id="${id}" aria-label="${esc(name)}をできたことにする"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.500 4.500L19 7.500"/></svg></button>`;
const MD = s => { const d = new Date(s + 'T00:00:00'); return `${d.getMonth() + 1}月${d.getDate()}日`; };
const rows = p => PL.tasks(p).map(t => { const on = !!(p.done || {})[t.id]; return `<li class="${t.line ? 'l-' + t.line : ''}${on ? ' dn' : ''}">${ckb(on, t.id, t.name)}<div><b>${esc(t.name)}</b><span>${t.line ? LINES[t.line] + '　' : ''}${esc(t.note)}</span></div><button class="btn" data-plan="go" data-id="${t.id}" data-g="${t.go}" data-u="${t.u || ''}">始める</button></li>`; }).join('');
const YD = s => { const d = new Date(s + 'T00:00:00'); return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`; };
/** Astrolabe の一括設定を写したことの知らせ */
function shareNote() {
  const h = share.news(), p = store.state().plan; if (!h) return '';
  return `<div class="shn"><p><b>Astrolabeの設定を入れました</b><br>${esc(p.name)}(${YD(p.date)})に合わせて、${h.was ? '計画を直しました。進み具合はそのままです。' : '計画をつくりました。1日の時間は、「計画を変える」で直せます。'}</p><div class="row"><button class="btn" data-plan="shok">閉じる</button><button class="btn" data-plan="shun">もとに戻す</button></div></div>`;
}
export function homeCard() {
  const p = store.state().plan; if (!p) return `<section class="plc"><h2>学習計画</h2><a class="plno" href="#plan"><b>計画をつくる</b><span>試験日と科目から、きょうやることを決めます</span>${icon('right')}</a></section>`;
  return `<section class="plc"><h2>きょうやること<a href="#plan">試験まで${PL.daysLeft(p)}日</a></h2>${shareNote()}<ul class="today2">${rows(p)}</ul></section>`;
}
let F = null;
export function page(el) {
  const p = store.state().plan; if (!p || F) return form(el, p); const ph = PL.phase(p), a = PL.pace(p), all = PL.planUnits(p), dn = all.length - a.left, need = PL.needMin(p), over = ph === 0 && need > p.min, next = all.filter(u => !PL.doneUnit(p, u)).slice(0, 8);
  el.innerHTML = `<div class="hero"><div class="wrap"><p class="pgoal">${esc(p.name || '試験')}まで</p><div class="pdr"><p class="pdays"><b>${PL.daysLeft(p)}</b>日</p><p class="psub">${MD(p.date)}<br>${p.subs.map(l => LINES[l]).join('・')}${p.ct && p.ct > store.today() ? `<br>共通テストまで${PL.daysLeft({ date: p.ct })}日` : ''}</p></div><div class="pbar2"><i style="width:${dn / all.length * 100}%"></i></div><p class="psub" style="margin:8px 0 0">${all.length}単元のうち${dn}単元を1周</p></div></div>
  <div class="wrap board2"><section>${shareNote()}<h2>きょうやること</h2><ul class="today2">${rows(p)}</ul>
    ${ph === 0 ? `<p class="pmsg ${over ? 'ng' : ''}">${over ? `このままだと1日に約${need}分かかります。1日の時間を増やすか、解説より10問テストを先にして、まちがえた所だけ読む進め方にしましょう。` : `1日に約${Math.max(1, Math.round(a.per * 10) / 10)}単元のペースで、試験の${Math.max(0, PL.daysLeft(p) - a.days)}日前に1周が終わります。`}</p>` : ''}</section>
    <section><h2>いまの時期</h2><ol class="road">${PL.PHASE.map(([n, d], i) => `<li class="${i < ph ? 'fin' : ''}" style="--g:1.6"><i></i><div><b>${n}${i === ph ? '(いまここ)' : ''}</b><span>${d}</span></div></li>`).join('')}</ol></section>
    ${next.length ? `<section class="full"><h2>このあとの順番</h2><p class="pre">${next.map(u => `<a class="l-${UNIT[u].line}" href="#u-${u}"><i class="st s${store.level(UNIT[u])}"></i>${esc(UNIT[u].name)}</a>`).join('')}</p></section>` : ''}
    <div class="row full"><button class="btn" data-plan="edit">計画を変える</button><button class="btn" data-plan="del">計画を消す</button></div></div>`;
}
function form(el, p) {
  const sub = store.state().settings.subs || []; F ||= { subs: new Set(p?.subs || (sub.length ? sub : [])), essay: p?.essay ?? false }; const d = new Date(); d.setDate(d.getDate() + 1);
  el.innerHTML = `<div class="phead"><div class="wrap"><h1>学習計画</h1><p>試験日から逆算して、毎日の課題を出します</p></div></div><div class="wrap pf"><label class="fld">試験の名前<input class="sq" id="pn" maxlength="30" value="${esc(F.name ?? p?.name ?? '')}" placeholder="例：共通テスト"></label><label class="fld">試験の日<input class="sq" id="pd" type="date" min="${store.today(d)}" value="${esc(F.date ?? p?.date ?? '')}"></label>
    <p class="fl0">使う科目</p><div class="chips">${L4.map(l => `<button class="chip l-${l}" data-plan="sub" data-l="${l}" aria-pressed="${F.subs.has(l)}">${LINES[l]}</button>`).join('')}</div><p class="fl0">論述が必要ですか?</p><div class="chips"><button class="chip" data-plan="ess" data-v="1" aria-pressed="${F.essay}">必要</button><button class="chip" data-plan="ess" data-v="" aria-pressed="${!F.essay}">いらない・まだわからない</button></div>
    <label class="fld">地歴公民に使える時間(1日)<select id="pm">${[30, 45, 60, 90, 120, 180].map(n => `<option value="${n}" ${n === +(F.min ?? p?.min ?? 60) ? 'selected' : ''}>${n}分</option>`).join('')}</select></label>
    <div class="row"><button class="btn pri" data-plan="save">この内容で計画をつくる</button>${p ? '<button class="btn" data-plan="cancel">やめる</button>' : ''}</div></div>`;
}
const keep = () => { if ($('#pn')) { F.name = $('#pn').value.trim(); F.date = $('#pd').value; F.min = +$('#pm').value; } };
/** 計画の画面の操作。描き直すときに true を返す */
export async function click(d, go) {
  const p = store.state().plan, a = d.plan;
  if (a === 'ck') { store.planDone(d.id, !(p.done || {})[d.id]); return true; }
  if (a === 'shok') { share.close(); return true; } if (a === 'shun') { share.undo(); return true; }
  if (a === 'go') { go(d.g, d.id, d.u); return false; }
  if (a === 'edit') { F = { subs: new Set(p.subs), essay: p.essay }; return true; } if (a === 'cancel') { F = null; return true; }
  if (a === 'del') { if (!await ask('学習計画を消しますか? 解いた記録は残ります。', '消す')) return false; store.setPlan(null); F = null; return true; }
  keep(); if (a === 'sub') { F.subs.has(d.l) ? F.subs.delete(d.l) : F.subs.add(d.l); return true; } if (a === 'ess') { F.essay = !!d.v; return true; }
  if (a === 'save') { if (!F.date || F.date <= store.today()) { toast('あした以降の試験の日を選んでください'); return false; } if (!F.subs.size) { toast('科目を1つ以上選んでください'); return false; } store.setPlan({ name: F.name, date: F.date, min: F.min, essay: F.essay, subs: L4.filter(l => F.subs.has(l)), done: p?.done || {}, ...(p?.ct && p.ct < F.date ? { ct: p.ct } : {}) }); if (!store.state().settings.subs?.length) store.setting('subs', L4.filter(l => F.subs.has(l))); F = null; toast('計画をつくりました'); return true; }
  return false;
}
