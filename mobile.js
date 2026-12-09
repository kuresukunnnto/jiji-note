/* ===== 表示設定（スマホ用 / PC用）とスマホ用の操作 ===== */
{
const $=id=>document.getElementById(id);
const KEY="wmap-prefs";
let prefs={layout:"auto",theme:"auto",text:"normal",chap:"on"};
try{Object.assign(prefs,JSON.parse(localStorage.getItem(KEY)||"{}"));}catch(e){}
window.WM_PREFS=prefs;
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(prefs));}catch(e){}};

/* mobileMQ をスマホ用モードに合わせる（パネルの開き方などがこれを見ている） */
const realGet=Object.getOwnPropertyDescriptor(MediaQueryList.prototype,"matches").get;
const realMobile=()=>realGet.call(mobileMQ);
const autoPhone=()=>window.innerWidth<880||(matchMedia("(pointer:coarse)").matches&&window.innerWidth<1100);
const isPhone=()=>prefs.layout==="phone"||(prefs.layout==="auto"&&autoPhone());
try{Object.defineProperty(mobileMQ,"matches",{configurable:true,get(){return prefs.layout==="pc"?realMobile():(isPhone()||realMobile());}});}catch(e){}

/* ---- ヘッダー：検索と設定のボタン ---- */
const top=document.querySelector(".top");
const ms=document.createElement("button");ms.className="msearch";ms.setAttribute("aria-label","国名や出来事を検索");
ms.innerHTML=`<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>`;
ms.addEventListener("click",()=>$("zsearch").click());
const sb=document.createElement("button");sb.className="setbtn";sb.id="setbtn";sb.setAttribute("aria-label","表示の設定");
sb.innerHTML=`<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>`;
const anchor=$("chrbtn")||$("qzbtn")||document.querySelector(".brand");
anchor.after(ms);top.appendChild(sb);

/* ---- ドック：年ボタンと出来事ボタン ---- */
const ctrls=document.querySelector(".ctrls");
const myr=document.createElement("button");myr.className="myr";myr.type="button";myr.innerHTML=`<b id="myrv"></b><small>タップで年を入力</small>`;
const ml=document.createElement("button");ml.className="mlist";ml.type="button";ml.innerHTML=`出来事 <b id="mlc">0</b>`;
$("next").after(myr);myr.after(ml);
const yf=$("yrform");
function openYr(){yf.classList.add("pop");const i=$("yrin");i.value="";setTimeout(()=>i.focus(),30);}
function closeYr(){yf.classList.remove("pop");}
myr.addEventListener("click",()=>{yf.classList.contains("pop")?closeYr():openYr();});
document.querySelector(".stamp").addEventListener("click",()=>{if(document.body.classList.contains("m"))openYr();});
yf.addEventListener("submit",()=>setTimeout(closeYr,0));
document.addEventListener("pointerdown",e=>{if(yf.classList.contains("pop")&&!yf.contains(e.target)&&!myr.contains(e.target)&&!e.target.closest(".stamp"))closeYr();});
ml.addEventListener("click",()=>$("listchip").click());
const syncDock=()=>{const y=displayYear();$("myrv").textContent=fmtYear(y);$("mlc").textContent=$("lcount").textContent;
};
{const tlEl=document.querySelector(".timeline");const setH=()=>document.documentElement.style.setProperty("--dock-h",tlEl.offsetHeight+"px");setH();
 if(window.ResizeObserver)new ResizeObserver(setH).observe(tlEl);else window.addEventListener("resize",setH);}
const _upd=update;window.update=update=function(...a){const r=_upd.apply(this,a);try{syncDock();}catch(e){}return r;};
const _lu=window.lightUpdate;if(_lu)window.lightUpdate=function(){_lu();try{syncDock();}catch(e){}};

/* ---- 出来事パネル：引っぱって高さを変える（閉じる／半分／全体） ---- */
const SNAP=[0.55,0.92];
let sheetH=SNAP[0];
const setH=f=>{sheetH=f;panel.style.setProperty("--sheet-h",(f*100).toFixed(1)+"%");};
setH(SNAP[0]);
let drag=null;
const startDrag=e=>{if(!document.body.classList.contains("m")||!panel.classList.contains("open"))return;if(e.target.closest("button"))return;
  const H=panel.parentElement.clientHeight;drag={y:e.clientY,h:panel.offsetHeight,H,moved:false,id:e.pointerId};panel.classList.add("dragging");e.currentTarget.setPointerCapture(e.pointerId);};
const moveDrag=e=>{if(!drag)return;const dy=e.clientY-drag.y;if(Math.abs(dy)>4)drag.moved=true;const h=Math.max(80,Math.min(drag.H,drag.h-dy));panel.style.setProperty("--sheet-h",h+"px");};
const endDrag=e=>{if(!drag)return;panel.classList.remove("dragging");const h=panel.offsetHeight/drag.H;const moved=drag.moved;drag=null;
  if(!moved){setH(sheetH===SNAP[0]?SNAP[1]:SNAP[0]);return;}
  if(h<0.3){panel.classList.remove("open");setH(SNAP[0]);$("pclose").click();return;}
  setH(Math.abs(h-SNAP[0])<Math.abs(h-SNAP[1])?SNAP[0]:SNAP[1]);};
[document.querySelector(".panel .handle"),document.querySelector(".panel .phead")].forEach(el=>{if(!el)return;
  el.addEventListener("pointerdown",startDrag);el.addEventListener("pointermove",moveDrag);el.addEventListener("pointerup",endDrag);el.addEventListener("pointercancel",endDrag);});

/* ---- 設定シート ---- */
const bg=document.createElement("div");bg.className="msheet-bg";bg.hidden=true;
bg.innerHTML=`<div class="msheet" role="dialog" aria-modal="true" aria-labelledby="msh-t">
<div class="grab"></div>
<h3 id="msh-t">表示の設定<button class="iconbtn" data-x aria-label="閉じる"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></h3>
<h4>画面のレイアウト</h4>
<div class="mseg" data-k="layout"><button data-v="auto">自動</button><button data-v="phone">スマホ用</button><button data-v="pc">PC用</button></div>
<p class="hint">「自動」は画面の幅で切り替えます。スマホ用は、地図を広く使って、ボタンを大きく押しやすくした配置です。</p>
<h4>色</h4>
<div class="mseg" data-k="theme"><button data-v="auto">端末に合わせる</button><button data-v="light">ライト</button><button data-v="dark">ダーク</button></div>
<h4>章の案内カード</h4>
<div class="mseg" data-k="chap"><button data-v="on">表示する</button><button data-v="off">表示しない</button></div>
<p class="hint">時代が変わったときに出る「第○章」のカードです。</p>
<div data-only="m"><h4>文字の大きさ（スマホ用）</h4>
<div class="mseg" data-k="text"><button data-v="normal">ふつう</button><button data-v="big">大きめ</button></div></div>
<div data-only="m"><h4>表示する出来事・地域</h4><div class="mfilters" id="mfilters"></div></div>
<div data-only="m"><h4>そのほか</h4><div class="mrow"><button class="mbtn" data-theme-play>テーマ再生</button></div></div>
</div>`;
document.body.appendChild(bg);
const filters=$("filters"),filtersHome=filters.parentElement,filtersNext=filters.nextSibling;
function openSheet(){paint();bg.hidden=false;}
function closeSheet(){bg.hidden=true;}
sb.addEventListener("click",openSheet);
bg.addEventListener("click",e=>{if(e.target===bg||e.target.closest("[data-x]"))closeSheet();
  const b=e.target.closest(".mseg button");if(b){const k=b.parentElement.dataset.k;prefs[k]=b.dataset.v;save();apply();paint();}
  if(e.target.closest("[data-theme-play]")){closeSheet();$("themebtn").click();}});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!bg.hidden)closeSheet();});
function paint(){bg.querySelectorAll(".mseg").forEach(g=>g.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(prefs[g.dataset.k]===b.dataset.v))));
  const m=document.body.classList.contains("m");bg.querySelectorAll("[data-only=m]").forEach(x=>x.hidden=!m);}

/* ---- 反映 ---- */
let lastM=null,lastTheme=null;
function apply(){
  const m=isPhone();document.body.classList.toggle("m",m);document.body.classList.toggle("big",m&&prefs.text==="big");
  if(m&&filters.parentElement!==$("mfilters"))$("mfilters").appendChild(filters);
  if(!m&&filters.parentElement!==filtersHome)filtersHome.insertBefore(filters,filtersNext);
  const th=prefs.theme==="auto"?null:prefs.theme;
  if(th)document.documentElement.dataset.theme=th;else delete document.documentElement.dataset.theme;
  if(!m)closeYr();
  const changed=lastM!==m||lastTheme!==prefs.theme;lastM=m;lastTheme=prefs.theme;
  if(changed){requestAnimationFrame(()=>{window.dispatchEvent(new Event("resize"));try{renderTerritory(true);}catch(e){}update();});}
}
window.addEventListener("resize",()=>{if(prefs.layout==="auto"&&isPhone()!==lastM)apply();});
apply();syncDock();
}
