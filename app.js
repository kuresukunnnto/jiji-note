/* ===== ホーム画面に追加（アプリとして使う） ===== */
(function(){
if(window.top!==window)return;   /* 教材の中で開いたときは、追加の案内も更新の確認も教材側にまかせる */
const Q=s=>document.querySelector(s),KEY="wmap-install",ua=navigator.userAgent;
const alone=()=>matchMedia("(display-mode:standalone)").matches||matchMedia("(display-mode:fullscreen)").matches||navigator.standalone===true;
const ios=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1),and=/Android/.test(ua),sams=/SamsungBrowser/.test(ua);
const inapp=/Line\/|FBAN|FBAV|Instagram|Twitter|; wv\)/.test(ua);
let done=false;
const url=location.href.split(/[?#]/)[0];
const ways=()=>inapp?["この画面は、ほかのアプリの中で開いています。右上などのメニューから「ブラウザで開く」を選んでください。",ios?"Safariで開いたら、もう一度このボタンを押してください。":"Chromeで開いたら、もう一度このボタンを押してください。"]
  :ios?["画面の下（または上）にある、四角から矢印が出た「共有」のボタンを押します。","メニューを下に動かして「ホーム画面に追加」を選びます。","右上の「追加」を押せば完成です。"]
  :sams?["右下の「≡」（メニュー）を押します。","「ページを追加」から「ホーム画面」を選びます。","「追加」を押せば完成です。"]
  :and?["右上の「⋮」（メニュー）を押します。","「ホーム画面に追加」か「アプリをインストール」を選びます。","「インストール」を押せば完成です。"]
  :["ChromeかEdgeでこのページを開きます。","アドレスバーの右はしにある「インストール」のマークを押します。","「インストール」を押せば完成です。"];
/* 設定シートの中 */
const box=document.createElement("div");box.className="app-box";
const h3=Q(".msheet h3");if(h3)h3.after(box);
function paint(){
  if(alone()){box.hidden=true;return;}
  box.hidden=false;
  box.innerHTML=done?`<img src="icon-192.png" alt=""><div><b>追加しました</b><p>ホーム画面のアイコンから開けます。</p></div>`
   :`<img src="icon-192.png" alt=""><div><b>アプリとして使う</b><p>ホーム画面から開けて、画面を広く使えます。一度読みこめば、電波がなくても動きます。</p></div><button type="button" class="app-add" data-add>ホーム画面に追加</button>`;
}
/* やり方の案内 */
const hb=document.createElement("div");hb.className="msheet-bg";hb.hidden=true;document.body.appendChild(hb);
function how(){hb.innerHTML=`<div class="msheet" role="dialog" aria-modal="true" aria-label="ホーム画面に追加する方法"><div class="grab"></div><h3>ホーム画面に追加する方法<button class="iconbtn" data-x aria-label="閉じる"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></h3><ol class="app-steps">${ways().map(s=>`<li>${s}</li>`).join("")}</ol><p class="hint">メニューに出てこないときは、もう追加されているか、シークレットモードで開いていることがあります。</p></div>`;hb.hidden=false;}
hb.addEventListener("click",e=>{if(e.target===hb||e.target.closest("[data-x]"))hb.hidden=true;});
document.addEventListener("keydown",e=>{if(e.key==="Escape")hb.hidden=true;});
async function add(){
  const ev=window.WM_INSTALL;
  if(ev){window.WM_INSTALL=null;try{ev.prompt();const r=await ev.userChoice;if(r&&r.outcome==="accepted")done=true;}catch(e){how();}hide();paint();return;}
  how();
}
/* はじめての人への小さなお知らせ（スマホだけ・閉じたらもう出さない） */
let bar=null;
const seen=()=>{try{return localStorage.getItem(KEY)==="1";}catch(e){return true;}};
function hide(){if(bar){bar.remove();bar=null;}try{localStorage.setItem(KEY,"1");}catch(e){}}
function tip(){
  if(bar||done||alone()||seen()||!(ios||and)||inapp)return;
  if(document.body.classList.contains("qz-on")||(typeof playing!=="undefined"&&playing)||Q(".panel.open")||Q(".msheet-bg:not([hidden])")){setTimeout(tip,15000);return;}
  bar=document.createElement("div");bar.className="app-tip";bar.setAttribute("role","status");
  bar.innerHTML=`<img src="icon-192.png" alt=""><span>ホーム画面に置いて、アプリのように使えます</span><button type="button" class="app-add" data-add>追加</button><button type="button" class="iconbtn" data-hide aria-label="閉じる"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
  document.body.appendChild(bar);
}
document.addEventListener("click",e=>{if(e.target.closest("[data-add]")){const t=!!e.target.closest(".app-tip");add();if(t)hide();}else if(e.target.closest("[data-hide]"))hide();});
window.addEventListener("appinstalled",()=>{done=true;window.WM_INSTALL=null;hide();paint();});
window.addEventListener("wm-install",paint);
const sb=document.getElementById("setbtn");if(sb)sb.addEventListener("click",paint);
/* 開いたままのアプリに、新しい版が出たことを知らせる */
const ver=t=>(t.match(/gl\.js\?v=(\d+)/)||[])[1],mine=ver(((Q('script[src*="gl.js"]')||{}).getAttribute?Q('script[src*="gl.js"]').getAttribute("src"):""));
let last=Date.now(),told=false;
async function look(){
  if(told||document.hidden||!mine||!navigator.onLine||Date.now()-last<10*60e3)return;last=Date.now();
  try{const r=await fetch(url+"?check="+last,{cache:"no-store"});if(!r.ok)return;const v=ver(await r.text());if(!v||+v<=+mine)return;
    told=true;if(bar){bar.remove();bar=null;}
    const b=document.createElement("div");b.className="app-tip";b.setAttribute("role","status");
    b.innerHTML=`<img src="icon-192.png" alt=""><span>新しい版があります</span><button type="button" class="app-add" data-reload>更新する</button><button type="button" class="iconbtn" data-later aria-label="閉じる"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
    b.addEventListener("click",e=>{if(e.target.closest("[data-reload]"))location.reload();else if(e.target.closest("[data-later]"))b.remove();});document.body.appendChild(b);
  }catch(e){}
}
document.addEventListener("visibilitychange",look);setInterval(look,15*60e3);window.WM_LOOK=()=>{last=0;return look();};
paint();setTimeout(tip,25000);
window.WM_TIP=tip;
})();
