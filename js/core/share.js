// Astrolabe(まとめアプリ)の「一括設定」を受け取る。Astrolabe は共通の保存場所に志望校と日程を置くだけで、
// このアプリの記録を書くのは、いつもこのアプリ自身。形は Astrolabe の js/core/share.js とそろえる
import { state, save, setPlan, today } from './store.js';
import { LINES } from './bank.js';
const KEY = 'astrolabe-share-v1', C = { id: 'hist', mins: [30, 45, 60, 90, 120, 180], def: 60, make: j => ({ essay: j.ess?.hist ?? false }) };
const isDate = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s), list = x => Array.isArray(x) ? x : [];
export function read() { try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); return j && j.v === 1 && j.t > 0 && isDate(j.exam) ? j : null; } catch { return null; } }
/** 共通の設定が新しくなっていたら、計画の試験日・名前・科目に写す。解いた記録と計画の進み具合にはさわらない。変えたら true
 *  settings.sh: 最後に写した設定 { t, was: 変える前の値(null は計画を新しく作った), ok: 知らせを閉じた }。plan.sh は、その計画に写してある設定の時刻 */
export function pull(j = read()) {
  const S = state(), p = S.plan; if (!j || !list(j.on).includes(C.id) || j.t <= (p ? p.sh || 0 : S.settings.sh?.t || 0)) return false;
  const ct = isDate(j.ct) ? j.ct : '', date = C.ct && ct ? ct : j.exam, name = String((C.ct && ct ? '共通テスト' : list(j.goals)[0]?.name) || p?.name || '本番').slice(0, 40); if (date <= today()) return false;
  const n = { name, date, ct: ct && ct < date ? ct : '' };
  // 科目が選ばれていれば、それに合わせる
  const L = list(j.subs?.[C.id]), subs = Object.keys(LINES).filter(l => L.includes(l)); if (L.length && subs.length) n.subs = subs;
  if (!p) {
    if (!n.subs && state().settings.subs?.length) n.subs = [...state().settings.subs]; if (!n.subs) return false; // 科目がわからないうちは作らない
    setPlan({ ...C.make(j), ...n, min: near(list(j.min?.[C.id])), done: {}, auto: 1 }); S.settings.sh = { t: j.t, was: null }; S.plan.sh = j.t; save(); return true;
  }
  const was = Object.fromEntries(Object.keys(n).map(k => [k, p[k] ?? ''])), same = JSON.stringify(was) === JSON.stringify(n);
  Object.assign(p, n); p.sh = j.t; S.settings.sh = same ? { t: j.t, ok: 1 } : { t: j.t, was }; save(); return !same;
}
/** 1日の時間を、このアプリの選択肢でいちばん近いものにする */
const near = ([wd = 0, hol = 0]) => { const m = (wd * 5 + hol * 2) / 7; return m ? C.mins.reduce((a, x) => Math.abs(x - m) < Math.abs(a - m) ? x : a) : C.def; };
/** 知らせることがあるときだけ、その中身 */
export const news = () => { const h = state().settings.sh; return h && !h.ok && state().plan ? h : null; };
export const close = () => { const h = state().settings.sh; if (h) { state().settings.sh = { t: h.t, ok: 1 }; save(); } };
/** 写す前にもどす。つぎに Astrolabe で変えるまでは、そのまま */
export function undo() { const h = news(); if (!h) return; if (h.was) Object.assign(state().plan, h.was); else setPlan(null); close(); }
