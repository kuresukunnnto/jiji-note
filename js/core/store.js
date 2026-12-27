// 学習記録の保存・復習スケジュール・バックアップ
// Lemma 数学と同じ住所(github.io)に置くので、保存の名前は必ず別にする
const KEY = 'lemma-chireki-v1', SKEY = 'lemma-chireki-session', APP = 'lemma-chireki'; // 公開ずみの記録が読めなくなるので、アプリの名前が変わっても変えない
const DAY = 86400000, GAP = [0, 1, 3, 7, 14, 30, 60];
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fresh = () => ({ v: 1, skills: {}, ess: {}, wrong: {}, fav: {}, cards: {}, ex: {}, bk: {}, miss: [], plan: null, days: {}, mocks: [], settings: { goal: 20, theme: '', subs: [], t: 0 }, last: null });
let S = fresh();
try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (j && j.v === 1) S = { ...fresh(), ...j, settings: { ...fresh().settings, ...j.settings } }; } catch { /* 保存が使えない環境でも動く */ }
export const state = () => S;
export function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* 容量不足・使用不可 */ } }

/** 問題1問の結果を記録。key='単元.種類'。seed は「項目番号*1000+乱数」 */
export function record(key, score, { seed = null, sec = 0, kind = 'gen' } = {}) {
  const now = Date.now(), d = S.days[today()] ||= { n: 0, ok: 0, sec: 0 }; d.n++; if (score >= 1) d.ok++; d.sec += Math.min(sec, 1800);
  if (kind === 'gen') {
    if (seed !== null) (S.bk[key] ||= {})[Math.floor(seed / 1000)] = score >= 1 ? 2 : 1;
    const k = S.skills[key] ||= { n: 0, ok: 0, s: 0, box: 0, due: 0, t: 0 };
    k.n++; if (score >= 1) k.ok++; k.s = +(k.s + .35 * (score - k.s)).toFixed(3); k.t = now;
    k.box = score >= 1 ? (k.due > now + DAY / 2 ? k.box || 1 : Math.min(k.box + 1, GAP.length - 1)) : score >= .5 ? Math.max(1, k.box - 1) : 0;
    k.due = k.box ? now + GAP[k.box] * DAY - 6 * 3600e3 : now;
    const w = key + '#' + seed; if (score < 1 && seed !== null) S.wrong[w] = { t: now, done: 0 }; else if (S.wrong[w]) S.wrong[w] = { t: now, done: 1 };
  } else {
    if (kind === 'kt') { const w = key + '#' + seed; if (score < 1) S.wrong[w] = { t: now, done: 0 }; else for (const x in S.wrong) if (x.startsWith(key + '#')) S.wrong[x] = { t: now, done: 1 }; }
    const h = S.ess[key] ||= { n: 0, best: 0, last: 0, t: 0 }; h.n++; h.best = Math.max(h.best, score); h.last = score; h.t = now;
  }
  save();
}
/** 自己採点のやり直し。回数は増やさない */
export function regrade(key, score) { const h = S.ess[key]; if (h) { h.last = score; h.best = Math.max(h.best, score); h.t = Date.now(); save(); } }
/** 例題の理解度 0=未 1=× 2=△ 3=○ */
export const markEx = (k, m) => { S.ex[k] = { m, t: Date.now() }; save(); };
export const exMark = k => S.ex[k]?.m || 0;
/** 項目ごとの状態 0=まだ 1=まちがえた 2=できた */
export const bkMark = (k, i) => S.bk[k]?.[i] || 0;
/** まちがえた理由を1件残す。同じ解答の選び直しは上書き */
export function miss(k, c, id) { const L = S.miss ||= [], x = L.find(m => m.id === id); if (x) x.c = c; else L.push({ t: Date.now(), k, c, id }); S.miss = L.slice(-200); save(); }
/** sh は、Astrolabe の一括設定(share.js)をどこまで見た計画か。このアプリで作り直した計画は、つぎに設定が変わるまでそのままにする */
export const setPlan = p => { S.plan = p; if (p) { p.t = Date.now(); p.sh = S.settings.sh?.t || 0; } save(); };
export const planDone = (id, on = true) => { const p = S.plan; if (!p) return; p.done ||= {}; if (on) p.done[id] = Date.now(); else delete p.done[id]; p.t = Date.now(); save(); };
export const clearWrong = k => { S.wrong[k] = { t: Date.now(), done: 1 }; save(); };
export const toggleFav = k => { const on = !(S.fav[k] && S.fav[k].on); S.fav[k] = { t: Date.now(), on: on ? 1 : 0 }; save(); return on; };
export const isFav = k => !!(S.fav[k] && S.fav[k].on);
export const wrongList = () => Object.entries(S.wrong).filter(([, v]) => !v.done).sort((a, b) => b[1].t - a[1].t).map(([k]) => k);
export const favList = () => Object.entries(S.fav).filter(([, v]) => v.on).sort((a, b) => b[1].t - a[1].t).map(([k]) => k);
export const dueSkills = () => { const n = Date.now(); return Object.entries(S.skills).filter(([, v]) => v.due <= n).sort((a, b) => a[1].s - b[1].s).map(([k]) => k); };
export function rateCard(k, ok) { const c = S.cards[k] ||= { box: 0, due: 0 }; c.box = ok ? Math.min(c.box + 1, GAP.length - 1) : 0; c.t = Date.now(); c.due = c.t + (ok ? GAP[c.box] * DAY - 6 * 3600e3 : 0); save(); }
/** 定着度は基本と標準の種類で測る。発展は回数だけ数える */
export function mastery(u) { const c = u.gens.filter(g => g.lv <= 2), f = g => S.skills[u.id + '.' + g.id]; return { tried: u.gens.filter(f).length, m: c.reduce((a, g) => a + (f(g)?.s || 0), 0) / c.length }; }
export const level = u => { const { tried, m } = mastery(u); return !tried ? 0 : m < .35 ? 1 : m < .7 ? 2 : 3; };
export function streak() { let n = 0; const d = new Date(); if (!S.days[today(d)]) d.setDate(d.getDate() - 1); while (S.days[today(d)]) { n++; d.setDate(d.getDate() - 1); } return n; }
export const setting = (k, v) => { S.settings[k] = v; S.settings.t = Date.now(); save(); };
export const addMock = m => { S.mocks.unshift({ t: Date.now(), ...m }); S.mocks = S.mocks.slice(0, 60); save(); };

// 途中のセッション(アプリを閉じても続きから)
export const saveSession = s => { try { s ? localStorage.setItem(SKEY, JSON.stringify(s)) : localStorage.removeItem(SKEY); } catch { /* 保存不可 */ } };
export const loadSession = () => { try { return JSON.parse(localStorage.getItem(SKEY) || 'null'); } catch { return null; } };

// バックアップ
export const exportJSON = () => JSON.stringify({ app: APP, at: new Date().toISOString(), data: S });
export function importJSON(txt) { const j = JSON.parse(txt), d = j && j.app === APP ? j.data : null; if (!d || d.v !== 1) throw new Error('このアプリのバックアップではないようです'); S = merge(S, d); save(); }
export const reset = () => { S = fresh(); S.settings.t = Date.now(); saveSession(null); save(); };
const num = x => typeof x === 'number' && isFinite(x) ? x : 0;
const mergeBk = (a = {}, b = {}) => { const o = JSON.parse(JSON.stringify(a)); for (const k in b) { o[k] ||= {}; for (const j in b[k]) o[k][j] = Math.max(o[k][j] || 0, num(b[k][j])); } return o; };
/** 計画の新しさ。一括設定から自動でできただけの計画は、進めていた計画より古いとみなす */
const age = p => !p ? 0 : p.auto && !Object.keys(p.done || {}).length ? 1 : num(p.t);
export function merge(a, b) {
  const pick = (x = {}, y = {}, f = 't') => { const o = { ...x }; for (const k in y) if (y[k] && typeof y[k] === 'object' && (!o[k] || num(y[k][f]) > num(o[k][f]))) o[k] = y[k]; return o; };
  const out = { ...fresh(), skills: pick(a.skills, b.skills), ess: pick(a.ess, b.ess), wrong: pick(a.wrong, b.wrong), fav: pick(a.fav, b.fav), cards: pick(a.cards, b.cards), ex: pick(a.ex, b.ex), bk: mergeBk(a.bk, b.bk), miss: [...new Map([...(a.miss || []), ...(b.miss || [])].filter(m => m && num(m.t)).map(m => [m.id || m.t, m])).values()].sort((x, y) => x.t - y.t).slice(-200), plan: age(b.plan) > age(a.plan) ? b.plan : a.plan || null, days: pick(a.days, b.days, 'n') };
  const seen = new Set(); out.mocks = [...(a.mocks || []), ...(b.mocks || [])].filter(m => m && !seen.has(m.t) && seen.add(m.t)).sort((x, y) => y.t - x.t).slice(0, 60);
  out.settings = num((b.settings || {}).t) > num((a.settings || {}).t) ? { ...fresh().settings, ...b.settings } : a.settings; out.last = a.last || b.last || null; return out;
}
