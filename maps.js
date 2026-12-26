/* ===== 地図の切り替え（歴史・世界・日本の3つの地図で共通） ===== */
(function(){
const PAGES=[["map.html","動く世界史地図","前3000年から現在まで、国境と出来事の移り変わり","M12 7v5l3.5 2M12 3.5a8.5 8.5 0 1 1-8 5.6M3.5 4.5v4.8h4.8"],
["world.html","世界マップ","いまの世界の地形・気候・人口・宗教・資源・国際機構","M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17M3.5 12h17M12 3.5c5 5 5 12 0 17M12 3.5c-5 5-5 12 0 17"],
["japan.html","日本マップ","都道府県・地形・気候・人口・農業・工業地帯","M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11zM12 12.3a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6"]];
const f=location.pathname.split("/").pop().replace(/\.html$/,""),cur=f==="world"?1:f==="japan"?2:0,KEY="wmap-back";
const ss={get(){try{return JSON.parse(sessionStorage.getItem(KEY)||"null");}catch(e){return null;}},set(v){try{sessionStorage.setItem(KEY,JSON.stringify(v));}catch(e){}},del(){try{sessionStorage.removeItem(KEY);}catch(e){}}};
/* 設定で選んだ明るい・暗いを、ほかの地図でも使う */
if(cur)try{const t=(JSON.parse(localStorage.getItem("wmap-prefs")||"{}")||{}).theme;if(t==="dark"||t==="light")document.documentElement.dataset.theme=t;}catch(e){}
/* 教材(Lemma 地歴公民)の中で開いたときは、題の帯が教材側にあるので、教材へのリンクを出さない */
const framed=window.top!==window;
const css=document.createElement("style");css.textContent=`
.brand.mapsw{background:none;border:0;color:inherit;padding:6px 8px;margin:-6px -8px;border-radius:10px;cursor:pointer;display:inline-flex;align-items:center;text-align:left;min-height:40px;-webkit-tap-highlight-color:transparent}
.brand.mapsw:hover{background:var(--chip)}
.brand.mapsw .cv{flex:none;width:16px;height:16px;margin-left:4px;fill:none;stroke:var(--ink-2);stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;transition:transform .15s}
.brand.mapsw[aria-expanded=true] .cv{transform:rotate(180deg)}
.brand.mapsw .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
body.m .brand.mapsw{flex:0 1 auto;margin-right:auto}
.mapmenu-bg{position:fixed;inset:0;z-index:90}
.mapmenu-bg[hidden]{display:none}
.mapmenu{position:absolute;width:min(340px,calc(100vw - 20px));background:var(--panel);color:var(--ink);border:1px solid var(--line);border-radius:16px;box-shadow:0 12px 36px rgba(20,35,50,.24);padding:6px}
.mapmenu a{display:grid;grid-template-columns:38px 1fr 18px;gap:10px;align-items:center;padding:10px;border-radius:11px;text-decoration:none;color:inherit;min-height:52px}
.mapmenu a:hover,.mapmenu a:focus-visible{background:var(--chip);outline:none}
.mapmenu svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.mapmenu .ic{width:38px;height:38px;border-radius:10px;background:var(--chip);color:var(--accent,var(--ink));display:grid;place-items:center}
.mapmenu b{display:block;font-size:15px;font-weight:700;line-height:1.4}
.mapmenu small{display:block;font-size:12px;color:var(--ink-2);line-height:1.5}
.mapmenu a.top{border-top:1px solid var(--line);border-radius:0 0 11px 11px;margin-top:4px}
.mapmenu .ck{color:var(--accent,var(--ink))}
@media (prefers-reduced-motion:reduce){.brand.mapsw .cv{transition:none}}`;
document.head.appendChild(css);
const old=document.querySelector(".brand");if(!old)return;
const bt=document.createElement("button");bt.type="button";bt.className=old.className+" mapsw";const sm=old.querySelector("small");
bt.innerHTML=`<span class="nm">${PAGES[cur][1]}</span><svg class="cv" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>`;if(sm)bt.appendChild(sm);
bt.setAttribute("aria-haspopup","true");bt.setAttribute("aria-expanded","false");bt.setAttribute("aria-label",PAGES[cur][1]+"。ほかの地図に切り替える");old.replaceWith(bt);
const bg=document.createElement("div");bg.className="mapmenu-bg";bg.hidden=true;
bg.innerHTML=`<nav class="mapmenu" aria-label="地図の切り替え">${PAGES.map((p,i)=>`<a href="${p[0]}" data-i="${i}"${i===cur?' aria-current="page"':""}><span class="ic"><svg viewBox="0 0 24 24"><path d="${p[3]}"/></svg></span><span><b>${p[1]}</b><small>${p[2]}</small></span>${i===cur?'<svg class="ck" viewBox="0 0 24 24" aria-label="表示中"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>':"<span></span>"}</a>`).join("")}${framed?"":`<a href="./" class="top"><span class="ic"><svg viewBox="0 0 24 24"><path d="M7 3v18M17 3v18M7 8c0 5 10 3 10 8"/></svg></span><span><b>Lemma 地歴公民</b><small>解説・例題・演習・論述の教材トップへ</small></span><span></span></a>`}</nav>`;
document.body.appendChild(bg);const mn=bg.firstChild;
const close=()=>{bg.hidden=true;bt.setAttribute("aria-expanded","false");};
bt.addEventListener("click",()=>{if(!bg.hidden){close();return;}const r=bt.getBoundingClientRect();mn.style.top=r.bottom+6+"px";mn.style.left=Math.max(10,r.left)+"px";bg.hidden=false;bt.setAttribute("aria-expanded","true");mn.querySelector("a:not([aria-current])").focus({preventScroll:true});});
bg.addEventListener("click",e=>{const a=e.target.closest("a");if(!a){close();return;}if(a.dataset.i!==undefined&&+a.dataset.i===cur){e.preventDefault();close();return;}close();if(!cur)keep();});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!bg.hidden){close();bt.focus();}});
window.addEventListener("pageshow",close);
/* 教材の単元から、見たい地図を直接開く。 #h:年,西,南,東,北(歴史) #w:項目/内訳(世界) #j:項目/内訳(日本) */
const want=()=>{let m=null;try{m=decodeURIComponent(location.hash).match(/^#([hwj]):(.+)$/);}catch(e){}return m&&m[1]==="hwj"[cur]?m[2]:"";};
function jump(){const v=want();if(!v)return false;
  if(cur){const [k,s]=v.split("/"),m=Object.prototype.hasOwnProperty.call(MODES,k)&&MODES[k];if(!m)return false;state.mode=k;if(s&&m.subs&&Object.prototype.hasOwnProperty.call(m.subs,s))state.sub[k]=s;state.sel=null;update();return true;}
  const n=v.split(",").map(Number);if(!n.every(isFinite)||!n[0])return false;
  if(typeof stopPlay==="function")stopPlay();pinY=n[0];setP(y2p(pinY));sel=null;if(n.length===5)fitTo(n[1],n[2],n[3],n[4]);update();applyView();return true;}
if(cur){jump();window.addEventListener("hashchange",jump);return;}
/* 歴史の地図は、もどったときに同じ年・同じ場所から始める */
function keep(){try{if(window.QZ&&QZ.on)return;ss.set({y:pinY!=null?pinY:p2y(P),cx:(W/2-TX)/K,cy:(H/2-TY)/K,K});}catch(e){}}
const whenReady=f=>{let n=0;const t=setInterval(()=>{if(++n>200){clearInterval(t);return;}if(!(window.MAPGL&&(!MAPGL.on||MAPGL.ready)))return;clearInterval(t);try{f();}catch(e){}},50);};
window.addEventListener("hashchange",()=>whenReady(jump));
const b=ss.get();ss.del();if(want()){whenReady(jump);return;}if(!b)return;
whenReady(()=>{pinY=Math.round(b.y)||1;setP(y2p(pinY));K=b.K;TX=W/2-b.cx*K;TY=H/2-b.cy*K;sel=null;update();applyView();});
})();
