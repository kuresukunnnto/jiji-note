/* ===== 追加機能：今の国境と地名・2つの年を比べる・国の一生を再生・人物・アプリ化 ===== */
{
const $=id=>document.getElementById(id);
const H_=s=>esc(String(s==null?"":s));
const lyBox=$("layers");
function layerBtn(id,label,sub,on){const b=document.createElement("button");b.id=id;b.setAttribute("aria-pressed",String(on));b.innerHTML=`<span class="box"></span><span>${label}<small>${sub}</small></span>`;lyBox.insertBefore(b,lyBox.querySelector(".legend"));return b;}
const rootG=world.firstChild;

/* ---------- 今の国境と今の地名 ---------- */
window.MODERN_ON=false;
let modernG=null;
function modernPath(){
  const D=clDecode(),A=CL.A,B=CL.B;let d="";
  const own=new Int32Array(D.nG);for(let g=0;g<D.nG;g++)own[g]=clTl(CL.T[g],2024);
  const isP=o=>CL.ST&&CL.ST[o]==="ppl";
  for(let i=0;i<D.arcs.length;i++){const a=A[i]>=0?own[A[i]]:-1,b=B[i]>=0?own[B[i]]:-1;
    if(a>=0&&b>=0&&a!==b&&!isP(a)&&!isP(b)&&CL.SV[a]!==CL.SV[b])d+="M"+D.arcs[i][0][0]+" "+D.arcs[i][0][1]+D.fw[i];}
  return d;
}
function drawModern(){
  if(MAPGL.on){if(modernG!==!!window.MODERN_ON){modernG=!!window.MODERN_ON;MAPGL.modern(modernG);}return;}
  if(!window.MODERN_ON){if(modernG)modernG.remove();modernG=null;return;}
  if(!modernG){modernG=el("g",{"clip-path":"url(#landclip)",class:"modern-g"},rootG);el("path",{d:modernPath(),class:"modern","vector-effect":"non-scaling-stroke"},modernG);}
  else rootG.appendChild(modernG);
}
const bModern=layerBtn("ly-modern","今の国境と地名","点線で今の国境、都市に今の名前",false);
bModern.addEventListener("click",()=>{window.MODERN_ON=!window.MODERN_ON;bModern.setAttribute("aria-pressed",String(window.MODERN_ON));drawModern();renderTerritory(true);update();});

/* ---------- 2つの年を比べる ---------- */
let CMP=null; // {y:比べる年}
let cmpG=null,cmpLast=null,cmpB=null;
const cmpCard=document.createElement("div");cmpCard.className="cmp-card";cmpCard.hidden=true;
cmpCard.innerHTML=`<div class="cmp-h"><b>2つの年を比べる</b><button class="iconbtn" data-x aria-label="比べるのをやめる"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
<form class="cmp-f"><label>比べる年<input id="cmpin" inputmode="text" placeholder="例：1914、前333"></label><button class="btn primary" type="submit">比べる</button></form>
<div class="cmp-r" id="cmpr"></div>`;
$("mapwrap").appendChild(cmpCard);
function parseYear(v){v=String(v).trim().replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-65248)).replace(/年$/,"");const m=v.match(/^(前|BC|紀元前|-)?\s*(\d{1,4})$/i);if(!m)return null;let y=+m[2];if(m[1])y=-y;if(y===0)y=1;return Math.max(-3000,Math.min(2026,y));}
function ownersAt(y){const D=clDecode(),o=new Int32Array(D.nG);for(let g=0;g<D.nG;g++)o[g]=clTl(CL.T[g],Math.min(y,2024));return o;}
function hatchEnsure(){const lc=document.getElementById("landclip");if(!lc)return;let p=document.getElementById("cmphatch2");if(p)return;
  const NS="http://www.w3.org/2000/svg";p=document.createElementNS(NS,"pattern");p.id="cmphatch2";p.setAttribute("patternUnits","userSpaceOnUse");p.setAttribute("width","9");p.setAttribute("height","9");
  const r=document.createElementNS(NS,"rect");r.setAttribute("width","2.6");r.setAttribute("height","9");r.setAttribute("class","cmp-st");p.appendChild(r);lc.parentNode.appendChild(p);}
function hatchScale(){hatchEnsure();const p=document.getElementById("cmphatch2");if(p&&typeof K!=="undefined")p.setAttribute("patternTransform","rotate(45) scale("+(100/K).toFixed(4)+")");}
function drawCompare(){
  if(MAPGL.on){if(!MAPGL.ready)return;const c=CMP?CMP.y:null;if(c!==cmpLast){cmpLast=c;MAPGL.compare(c);cmpB=c==null?null:MAPGL.ownersAt(c);}}
  else if(cmpG){cmpG.remove();cmpG=null;}
  if(!CMP)return;
  const y=displayYear(),D=MAPGL.on?MAPGL.D:clDecode();
  const a=MAPGL.on?MAPGL.ownersAt(y):ownersAt(y),b=MAPGL.on?cmpB:ownersAt(CMP.y);
  const key=o=>o<0?"":(CL.SV[o]||CL.N[o]);
  let d="",n=0;const gain=new Map(),lose=new Map();
  for(let g=0;g<D.nG;g++){const ka=key(a[g]),kb=key(b[g]);if(ka===kb)continue;
    if(MAPGL.on){if(!D.AR[g])continue;}else{const r=clGroup(D,g);if(!r)continue;d+=r;}n++;
    if(ka&&!(CL.ST[a[g]]==="ppl"))gain.set(ka,(gain.get(ka)||0)+1);
    if(kb&&!(CL.ST[b[g]]==="ppl"))lose.set(kb,(lose.get(kb)||0)+1);}
  if(!MAPGL.on){cmpG=el("g",{"clip-path":"url(#landclip)",class:"cmp-g"},rootG);
  el("path",{d,class:"cmp-hl","fill-rule":"nonzero"},cmpG);hatchScale();}
  const top=m=>[...m.entries()].sort((p,q)=>q[1]-p[1]).slice(0,4).map(e=>H_(e[0])).join("、");
  const older=Math.min(y,CMP.y),newer=Math.max(y,CMP.y);
  $("cmpr").innerHTML=y===CMP.y?`<p>同じ年です。別の年を入れてください。</p>`:
    `<p><span class="cmp-sw"></span>斜線の場所は、<b>${fmtYear(CMP.y)}</b>と<b>${fmtYear(y)}</b>（今の画面）で、治める国が違う場所です。</p>`+
    (gain.size?`<p class="cmp-l"><b>${fmtYear(y)}</b>に広がっている国：${top(gain)}</p>`:"")+
    `<div class="cmp-a"><button class="btn" data-swap>${fmtYear(CMP.y)}を表示する</button></div>`;
}
cmpCard.querySelector("form").addEventListener("submit",e=>{e.preventDefault();const y=parseYear($("cmpin").value);if(y==null){$("cmpin").focus();return;}CMP={y};drawCompare();});
cmpCard.addEventListener("click",e=>{
  if(e.target.closest("[data-x]")){CMP=null;drawCompare();cmpCard.hidden=true;return;}
  if(e.target.closest("[data-swap]")&&CMP){const cur=displayYear();stopPlay();pinY=CMP.y;setP(y2p(CMP.y));CMP={y:cur};$("cmpin").value=fmtYear(cur);update();}
});
function openCompare(){cmpCard.hidden=false;const y=displayYear();if(!CMP){$("cmpin").value="";$("cmpr").innerHTML=`<p>今の画面の年（<b>${fmtYear(y)}</b>）と比べたい年を入れると、国が入れ替わった場所に斜線がつきます。</p>`;}setTimeout(()=>$("cmpin").focus(),30);}
window.openCompare=openCompare;
/* 地図右上のボタン */
const zb=document.createElement("button");zb.id="zcmp";zb.setAttribute("aria-label","2つの年を比べる");zb.title="2つの年を比べる";
zb.innerHTML=`<svg viewBox="0 0 24 24"><path d="M7 4v16M17 4v16M7 8h10M7 16h10" /></svg>`;
document.querySelector(".zoom").appendChild(zb);zb.addEventListener("click",()=>cmpCard.hidden?openCompare():(CMP=null,drawCompare(),cmpCard.hidden=true));

/* ---------- 国の一生を再生 ---------- */
let life=null,lifeStopAt=0;
function laneFor(t){const C=window.CHRONO;if(!C||!t)return null;const n=t.n,s=t.sov;
  return C.LANES.find(L=>L.n===s)||C.LANES.find(L=>L.n===n)||C.LANES.find(L=>L.lb.some(b=>b[1]===n))||null;}
function lifeRange(L){let s=null,e=null;for(let j=0;j<L.ys.length;j++){if(L.vs[j]>0){if(s==null)s=L.ys[j];e=j+1<L.ys.length?L.ys[j+1]:2026;}}return s==null?null:[Math.max(-3000,s),Math.min(2026,e)];}
function spark(L,r,y){const W=300,H=64,C=window.CHRONO;const [s,e]=r;let mx=1;for(const v of L.vs)mx=Math.max(mx,v);
  const X=t=>4+(t-s)/(e-s||1)*(W-8),Y=v=>H-6-(v/mx)*(H-14);let d="";
  for(let j=0;j<L.ys.length;j++){const y0=Math.max(s,L.ys[j]),y1=Math.min(e,j+1<L.ys.length?L.ys[j+1]:2026);if(y1<=s||y0>=e)continue;d+=(d?"L":"M")+X(y0).toFixed(1)+" "+Y(L.vs[j]).toFixed(1)+"L"+X(y1).toFixed(1)+" "+Y(L.vs[j]).toFixed(1);}
  const cx=y>=s&&y<=e?X(y):null;
  return `<svg class="life-sp" viewBox="0 0 ${W} ${H}" role="img" aria-label="領土の広さの移り変わり"><path d="${d}" class="ln"/>${cx!=null?`<line x1="${cx}" x2="${cx}" y1="2" y2="${H-2}" class="cur"/>`:""}<text x="4" y="${H-1}">${fmtYear(s)}</text><text x="${W-4}" y="${H-1}" text-anchor="end">${e>=2026?"現在":fmtYear(e)}</text></svg><div class="life-mx">いちばん広いとき：およそ${C.fmtArea(mx)}</div>`;}
const _renderInfo=renderInfo;
window.renderInfo=renderInfo=function(){
  _renderInfo();
  const I=sel&&sel.info;if(!I||!I.t||I.t.people)return;
  const L=laneFor(I.t);if(!L)return;const r=lifeRange(L);if(!r||r[1]-r[0]<5)return;
  const det=pbody.querySelector(".det");if(!det)return;
  det.insertAdjacentHTML("beforeend",`<section class="life"><h4>領土の広さの移り変わり（${H_(L.n)}）</h4>${spark(L,r,displayYear())}
  <button class="btn primary life-go" data-life="${r[0]},${r[1]}">${life?"再生を止める":`この国の歴史を再生（${fmtYear(r[0])}〜${r[1]>=2026?"現在":fmtYear(r[1])}）`}</button></section>`);
};
pbody.addEventListener("click",e=>{const b=e.target.closest("[data-life]");if(!b)return;
  if(life){stopLife();renderPanel();return;}if(performance.now()-lifeStopAt<600)return;
  const [s,t]=b.dataset.life.split(",").map(Number);startLife(s,t);});
function startLife(s,e){
  stopPlay();const keep=sel;const span=e-s;const dur=Math.min(22000,Math.max(8000,span*25));let t0=performance.now(),f=0;
  const me={raf:0,keep};life=me;svg.classList.add("playing");try{lastHeavy=-1e9;lastFrameT=0;frameGap=16;velY=null;}catch(_){}
  const step=now=>{if(life!==me)return;f=Math.min(1,f+Math.min(100,Math.max(0,now-t0))/dur*(window.PLAY_SPEED||1));t0=now;let y=Math.round(s+(e-s)*f);if(y===0)y=1;pinY=y;setP(y2p(y));sel=keep;if(f>=1||typeof playUpdate!=="function")update();else playUpdate(now);
    if(life!==me)return;if(f<1)me.raf=requestAnimationFrame(step);else{life=null;svg.classList.remove("playing");renderPanel();}};
  me.raf=requestAnimationFrame(step);renderPanel();
}
function stopLife(){if(life){cancelAnimationFrame(life.raf);life=null;svg.classList.remove("playing");return true;}return false;}
window.stopLife=stopLife;
/* 再生中はボタンが毎コマ描き直されるので、押した瞬間に止める */
pbody.addEventListener("pointerdown",e=>{if(life&&e.target.closest("[data-life]")){e.preventDefault();lifeStopAt=performance.now();stopLife();renderPanel();}},true);


/* ---------- 人物レイヤー ---------- */
if(typeof PEOPLE_EAST!=="undefined")PEOPLE.push(...PEOPLE_EAST);if(typeof PEOPLE_AM!=="undefined")PEOPLE.push(...PEOPLE_AM);
let peopleOn=true;
const pLayer=document.createElement("div");pLayer.className="ppl-layer";const ovBox=document.createElement("div");ovBox.className="ovbox";$("mapwrap").appendChild(ovBox);window.OVBOX=ovBox;ovBox.appendChild(pLayer);
const pCard=document.createElement("div");pCard.className="ppl-card";pCard.hidden=true;ovBox.appendChild(pCard);
const bPeople=layerBtn("ly-people","人物","その年に生きている主な人物",true);
bPeople.addEventListener("click",()=>{peopleOn=!peopleOn;bPeople.setAttribute("aria-pressed",String(peopleOn));drawPeople();});
let pKey="";
window.peopleReset=()=>{pKey="-";pLayer.innerHTML="";pCard.hidden=true;};
function drawPeople(){
  const y=displayYear();const on=peopleOn&&!(window.QZ&&QZ.on);
  const alive=on?PEOPLE.map((p,i)=>[p,i]).filter(([p])=>y>=p[1]&&y<=p[2]):[];
  const k=alive.map(a=>a[1]).join(",");
  if(k!==pKey){pKey=k;pLayer.innerHTML=alive.map(([p,i])=>`<button class="ppl" data-pp="${i}" aria-label="${H_(p[0])}（${fmtYear(p[1])}〜${p[2]>=2026?"現在":fmtYear(p[2])}）"><i>${H_(p[0].slice(0,1))}</i><span>${H_(p[0])}</span></button>`).join("");if(!alive.some(a=>String(a[1])===pCard.dataset.pp))pCard.hidden=true;}
  placePeople();
}
window.peopleBoxes=()=>peopleOn&&!(window.QZ&&QZ.on)?[...pLayer.children].map(b=>{const p=PEOPLE[+b.dataset.pp],[x,z]=toScreen(p[3],p[4]);const a=x+(b._x||0),c=z+(b._y||0);return [a-2,c-2,a+(b.classList.contains('mini')?22:26+p[0].length*11),c+22];}):[];
function tagBoxes(){/* 出来事の札の場所（人物の名前と重ねないため） */
  const out=[];marks.querySelectorAll(".ptag>rect").forEach(r=>{const g=r.closest("[data-lon]"),w=+r.getAttribute("width")||(r.nextSibling?r.nextSibling.textContent.length*12+16:0);if(!g||!w)return;const [x,y]=toScreen(+g.dataset.lon,+g.dataset.lat);const m=/translate\(([-\d.]+)[ ,]+([-\d.]+)/.exec(r.parentNode.getAttribute("transform")||"");
    out.push([x+(m?+m[1]:0),y+(m?+m[2]:0)-14,w,26]);});return out;}
function placePeople(){
  /* 先に丸を全部置き、そのあと画面の中央に近い人から、丸や札や他の名前と重ならないときだけ名前を出す */
  const L=[...pLayer.children].map(b=>{const p=PEOPLE[+b.dataset.pp];const [x,y]=toScreen(p[3],p[4]);return {b,x:x+10,y:y-11,n:p[0].length};});
  L.sort((a,c)=>Math.hypot(a.x-W/2,a.y-H/2)-Math.hypot(c.x-W/2,c.y-H/2));
  const tags=tagBoxes(),dots=[],hitR=(x,y,w,h,q)=>x<q[0]+q[2]&&x+w>q[0]&&y<q[1]+q[3]&&y+h>q[1];
  L.forEach(o=>{if(!(o.x>-40&&o.x<W+40&&o.y>-20&&o.y<H+20)){o.b.style.display="none";o.off=true;return;}
    let {x,y}=o,k=0;while(k<11&&(dots.some(d=>Math.abs(d[0]-x)<22&&Math.abs(d[1]-y)<22)||tags.some(q=>hitR(x,y,20,20,q)))){k++;x=o.x+22*(k%4);y=o.y+22*Math.floor(k/4);}
    o.px=x;o.py=y;dots.push([x,y,20,20]);});
  const names=[];
  L.forEach(o=>{if(o.off)return;const x=o.px+21,w=o.n*11+6;
    const bad=x+w>W+6||dots.some(d=>hitR(x,o.py+2,w,16,d))||names.some(q=>hitR(x,o.py+2,w,16,q))||tags.some(q=>hitR(x,o.py+2,w,16,q));
    if(!bad)names.push([x,o.py+2,w,16]);
    o.b._x=o.px-o.x+10;o.b._y=o.py-o.y-11;o.b.style.display="";o.b.classList.toggle("mini",bad);o.b.style.transform=`translate(${o.px.toFixed(0)}px,${o.py.toFixed(0)}px)`;});
  if(!pCard.hidden){const p=PEOPLE[+pCard.dataset.pp];const [x,y]=toScreen(p[3],p[4]);pCard.style.transform=`translate(${Math.max(8,Math.min(W-268,x-120)).toFixed(0)}px,${(y+16+pCard.offsetHeight>H-8?Math.max(8,y-26-pCard.offsetHeight):Math.max(8,y+16)).toFixed(0)}px)`;}
}
pLayer.addEventListener("click",e=>{const b=e.target.closest("[data-pp]");if(!b)return;const p=PEOPLE[+b.dataset.pp];
  pCard.dataset.pp=b.dataset.pp;pCard.innerHTML=`<button class="iconbtn" data-x aria-label="閉じる"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button><b>${H_(p[0])}</b><small>${fmtYear(p[1])}〜${p[2]>=2026?"現在":fmtYear(p[2])}</small><p>${H_(p[5])}</p>${window.descOf&&descOf("pp",p[0])?`<p class="pp-m">${H_(descOf("pp",p[0]))}</p>`:""}<button class="btn pp-b" data-more>くわしく</button>`;pCard.hidden=false;placePeople();});
pCard.addEventListener("click",e=>{if(e.target.closest("[data-x]"))pCard.hidden=true;else if(e.target.closest("[data-more]")){sel={info:{person:+pCard.dataset.pp}};pCard.hidden=true;update();panel.classList.add("open");pbody.scrollTop=0;}});

/* ---------- 画面の更新に合わせる ---------- */
window.onQuickView=()=>{pLayer.querySelectorAll(".ppl").forEach(b=>{if(b.style.display==="none"||b._x==null)return;const p=PEOPLE[+b.dataset.pp];const [x,y]=toScreen(p[3],p[4]);b.style.transform=`translate(${(x+b._x).toFixed(1)}px,${(y+b._y).toFixed(1)}px)`;});};
const _upd=update;window.update=update=function(...a){const r=_upd.apply(this,a);try{if(sel&&mobileMQ.matches&&panel.classList.contains("open"))pCard.hidden=true;drawPeople();if(window.MODERN_ON)drawModern();if(CMP)drawCompare();}catch(err){console.error(err);}return r;};
const _av=applyView;window.applyView=applyView=function(...a){const r=_av.apply(this,a);try{placePeople();if(cmpG)hatchScale();}catch(_){}return r;};

/* ---------- アプリ化（ホーム画面に追加・オフライン） ---------- */
if("serviceWorker" in navigator&&(location.protocol==="https:"||location.hostname==="localhost")&&!/claude|anthropic/.test(location.hostname)){
  window.addEventListener("load",()=>{navigator.serviceWorker.register("sw.js").then(()=>navigator.serviceWorker.ready).then(r=>setTimeout(()=>{
    const u=[...document.querySelectorAll('script[src],link[href]')].map(n=>n.src||n.href).concat(MAPGL.on?[new URL("map.bin"+(document.querySelector('script[src^="gl.js"]').src.match(/\?.*$/)||[""])[0],location.href).href]:[]).filter(h=>h.startsWith(location.origin)).concat(MAPGL.on?["all","col","s00","s01","s02","s03","s10","s11","s12","s13","s20","s21","s22","s23","wal","wcol","w01","w02","w03","w11","w12","w13","w21","w22","w31"].map(n=>new URL("relief/"+n+".webp?v=1",location.href).href):[],[new URL("desc.js"+(document.querySelector('script[src^="topo.js"]').src.match(/\?.*$/)||[""])[0],location.href).href]).concat(["icon-192.png","icon-512.png"].map(n=>new URL(n,location.href).href),location.href.split(/[?#]/)[0]);
    u.push(...["world.html","japan.html"].map(n=>new URL(n,location.href).href));
    r.active&&r.active.postMessage({keep:[...new Set(u)]});},6000)).catch(()=>{});});
}
drawPeople();
}
/* 国の歴史を再生中に▶︎/⏸を押したら、止めるだけにする */
(function(){const pb=document.getElementById("play");if(pb)pb.addEventListener("click",e=>{if(stopLife()){e.stopImmediatePropagation();e.preventDefault();renderPanel();}},true);})();
/* ===== 出来事・戦いの名札が重ならないように、左右にふり分け、入らないものはかくす ===== */
{let tm=0,last=0;const T=new WeakMap();
const run=()=>{tm=0;last=performance.now();if(window.WW&&WW.on)return;const B=[],L=[];
  marks.querySelectorAll(".ptag").forEach(t=>{const g=t.closest("[data-lon]");if(!g)return;let i=T.get(t);if(!i){const x=t.querySelector("text");i={w:(x?x.textContent.length:4)*12+16,y:g.classList.contains("bat")?0:-12,s:-1};T.set(t,i);}
    const [x,y]=toScreen(+g.dataset.lon,+g.dataset.lat);if(x<-40||x>W+40||y<-40||y>H+40)return;L.push([t,i,x,y+i.y,g]);});
  const on=g=>g.classList.contains("sel")||g.classList.contains("on")?1:0;
  L.reverse().sort((a,b)=>on(b[4])-on(a[4]));
  const hit=q=>B.some(b=>q[0]<b[0]+b[2]&&q[0]+q[2]>b[0]&&q[1]<b[1]+b[3]&&q[1]+q[3]>b[1]);
  for(const [t,i,x,y] of L){const r=[x+14,y-12,i.w,24],l=[x-14-i.w,y-12,i.w,24],okR=!hit(r),okL=!hit(l),inR=r[0]+r[2]<=W,inL=l[0]>=0;
    const s=okR&&inR?1:okL&&inL?2:okR&&!inL?1:0;if(s)B.push(s===1?r:l);
    if(s!==i.s){i.s=s;t.style.display=s?"":"none";if(s)t.setAttribute("transform",`translate(${s===1?14:-14-i.w},${i.y})`);}}};
const soon=()=>{if(tm)return;tm=setTimeout(run,Math.max(16,90-(performance.now()-last)));};
const pm=placeMarks;placeMarks=function(){pm();soon();};}
