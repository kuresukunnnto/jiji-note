// 新しい版が公開されたかを調べて、切りかえる。版は公開するたびに、下の VER と version.json をそろえて上げる
import { $, toast } from './dom.js';
export const VER = '2026.12.27d';
const HOME = 'https://kuresukunnnto.github.io/jiji-note/';
/** プルリクエストの確認用ページ。作った時点の中身のまま変わらない */
const preview = /^[0-9a-f]{8}-.+\.workers\.dev$/.test(location.hostname);
/** 答案を書いている途中や地図を見ている途中は、勝手に開き直さない */
const busy = () => /^#(play|map-|stats|search|plan)/.test(location.hash) || !!$('dialog[open]');
let last = 0;
function bar(html) { let b = $('#upd'); if (!b) { b = document.createElement('div'); b.id = 'upd'; b.setAttribute('role', 'status'); document.body.append(b); } b.innerHTML = html; }
const latest = async () => (await (await fetch('version.json?check=' + Date.now(), { cache: 'no-store' })).json()).v;
/** 開き直しても変わらないときに、くり返さないようにする */
const once = v => { try { if (sessionStorage.getItem('atlas-upd') === v) return false; sessionStorage.setItem('atlas-upd', v); return true; } catch { return false; } };
/** manual: 設定のボタンから。最新のときも知らせる */
export async function check(manual) {
  if (preview) { bar(`<span>確認用のページです。ここは更新されません。</span><a class="btn" href="${HOME}">公開ページを開く</a>`); if (manual) toast('このページは更新されません'); return; }
  if (!manual && Date.now() - last < 60000) return; last = Date.now();
  let v; try { v = await latest(); } catch { if (manual) toast('調べられませんでした。電波のある所で試してください'); return; }
  if (v === VER) { if (manual) toast('最新の版です'); return; }
  if (manual || (!busy() && once(v))) { location.reload(); return; }
  bar('<span>新しい版があります。</span><button class="btn" data-upd>更新する</button>');
}
export function watch() {
  document.addEventListener('click', e => { if (e.target.closest('[data-upd]')) location.reload(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); }); addEventListener('online', () => check()); check();
}
