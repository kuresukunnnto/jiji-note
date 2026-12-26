// 表示の共通部品
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** **太字** と改行をHTMLへ */
export const rich = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
export const ansHTML = f => rich(f.type === 'choice' ? f.choices[+f.ans] : f.ans + (f.alt?.length ? `(${f.alt.join('、')})` : ''));
let tt = 0; export function toast(m) { const e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2200); }
export const fmtTime = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const P = { globe: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM4 12h16M12 4c4.5 4.5 4.5 11.500 0 16M12 4c-4.500 4.500-4.500 11.500 0 16', line: 'M12 3v18M12 7H5M12 12h7M12 17H5', review: 'M5 12a7 7 0 1 0 2.5-5.4M5 4v4h4', card: 'M4 8h11v12H4zM8 8V4h12v12h-5', diag: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 12h.01', book: 'M6 4h12v16H8a2 2 0 0 1-2-2zM6 18a2 2 0 0 1 2-2h10', clock: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4l3 2', cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 14h3', phone: 'M7 3h10v18H7zM11 18h2', cube: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9', back: 'M15 5l-7 7 7 7', close: 'M6 6l12 12M18 6L6 18', pen: 'M4 20l1-4L16 5l3 3L8 19z', star: 'M12 4l2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8z', map: 'M6 4v16M18 4v16M6 8h0M6 8c6 0 6 8 12 8', drill: 'M4 6h16M4 12h10M4 18h7M17 14v6M14 17h6', hard: 'M3 19l6-11 4 6 2-3 6 8z', note: 'M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h5', tool: 'M4 20h16M6 20V10M12 20V4M18 20v-7', search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4', left: 'M14 6l-6 6 6 6', right: 'M10 6l6 6-6 6', undo: 'M9 7L4 12l5 5M4 12h10a5 5 0 010 10h-2', trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13' };
export const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
/** 画面内の確認ダイアログ */
export function ask(msg, yes = 'はい', no = 'やめる') { return new Promise(res => { const d = document.createElement('dialog'); d.className = 'ask'; d.innerHTML = `<p>${esc(msg)}</p><div class="row"><button class="btn" value="0">${esc(no)}</button><button class="btn pri" value="1">${esc(yes)}</button></div>`; document.body.append(d); d.onclick = e => { const b = e.target.closest('button'); if (b) d.close(b.value); }; d.onclose = () => { d.remove(); res(d.returnValue === '1'); }; d.showModal(); }); }
export async function copy(t) { try { await navigator.clipboard.writeText(t); toast('コピーしました'); return true; } catch { toast('コピーできませんでした'); return false; } }
export function saveFile(name, data, type = 'application/json') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3); }

/** 切りかえ見出し。画面ごとの選択を覚えておく */
const TB = {}; export const tabOf = (n, d) => TB[n] || d; export const setTab = (n, v) => { TB[n] = v; };
export const tabs = (n, items, cur) => `<div class="tabs stick" role="tablist">${items.map(([k, l]) => `<button role="tab" aria-selected="${k === cur}" data-tb="${n}|${k}">${l}</button>`).join('')}</div>`;
