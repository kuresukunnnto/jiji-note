/* ===== 第二次世界大戦を1週間ごとに見るモード =====
   専用の国境データ（ww2.bin・週番号つき）と出来事（ww2.json）は、テーマを選んだときだけ読み込む */
(function(){
const V=(document.currentScript.src.match(/\?.*$/)||[""])[0],D0=Date.UTC(1939,7,28),DAY=864e5,LAST=313;
const AREAS={eu:["欧州",[-10,31,48,65]],as:["アジア",[88,-12,172,52]],all:["全体",[-14,-12,172,62]]};
/* 陣営が見分けやすいように、主な国の色を決めておく（青＝ドイツ、赤＝ソ連、緑＝英米、橙＝日本、黄緑＝イタリア） */
const HUE={"ナチス・ドイツ":218,"ソ連":4,"イギリス":152,"大英帝国":152,"イギリス植民地帝国":152,"アメリカ合衆国":176,"大日本帝国":36,"満洲国":28,"イタリア王国":88,"イタリア王国（連合国側）":128,"中華民国":335,"中国共産党":350,"フランス第三共和政":268,"フランス第四共和政":268,"ヴィシー政権":240,"フィンランド":300,"ルーマニア王国":54,"ハンガリー王国":100,"ポーランド第二共和国":320,"クロアチア独立国":70};
const W_={on:false,w:0,play:false,data:null,area:"eu"};window.WW=W_;
const body=document.body,stampEl=document.querySelector(".stamp"),O={};
const date=d=>new Date(D0+d*DAY),yOf=w=>date(w*7+6).getUTCFullYear();
const ymd=d=>{const t=date(d);return `${t.getUTCFullYear()}年${t.getUTCMonth()+1}月${t.getUTCDate()}日`;};
const wk=w=>{const t=date(w*7);return `${t.getUTCFullYear()}年${t.getUTCMonth()+1}月${t.getUTCDate()}日の週`;};
/* ---- 操作の列 ---- */
const dock=document.createElement("footer");dock.className="wwdock";dock.hidden=true;
dock.innerHTML=`<button type="button" class="wwnow" data-now><i></i><b></b><span></span></button>
<div class="wwtr"><div class="wwyr"></div><div class="wwtk"></div><input type="range" min="0" max="${LAST}" step="1" value="0" aria-label="週"></div>
<div class="wwc"><button type="button" class="iconbtn" data-w="-1" aria-label="前の週"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><button type="button" class="iconbtn play" data-play aria-label="再生"><svg viewBox="0 0 24 24"></svg></button><button type="button" class="iconbtn" data-w="1" aria-label="次の週"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>
<div class="wwar" role="group" aria-label="地図の範囲">${Object.entries(AREAS).map(([k,a])=>`<button type="button" data-ar="${k}">${a[0]}</button>`).join("")}</div><button type="button" class="wwb" data-list>出来事</button><button type="button" class="wwb end" data-end>終了</button></div>`;
document.querySelector(".timeline").after(dock);
const $q=s=>dock.querySelector(s),sl=$q("input"),pb=$q("[data-play]"),now=$q(".wwnow");
$q(".wwyr").innerHTML=[1939,1940,1941,1942,1943,1944,1945].map(y=>{const a=Math.max(0,(Date.UTC(y,0,1)-D0)/DAY/7),b=Math.min(LAST+1,(Date.UTC(y+1,0,1)-D0)/DAY/7);return `<span style="width:${((b-a)/(LAST+1)*100).toFixed(2)}%">${b-a>25?y:""}</span>`;}).join("");
const icon=()=>{pb.firstElementChild.innerHTML=W_.play?'<path d="M8 5v14M16 5v14" stroke-width="3"/>':'<path d="M8 5l11 7-11 7z"/>';pb.setAttribute("aria-label",W_.play?"一時停止":"再生");};icon();

/* ---- 元の画面の関数に、このモードのときだけ割りこむ ---- */
const hook=(n,f)=>{O[n]=window[n];window[n]=function(...a){return W_.on?f.apply(this,a):O[n].apply(this,a);};};
hook("displayYear",()=>yOf(W_.w));
hook("startPlay",()=>play(true));
hook("stopPlay",()=>play(false));
hook("step",d=>{const E=W_.data.E,c=W_.w;const e=d>0?E.find(e=>e.wk>c):[...E].reverse().find(e=>e.wk<c);if(e)go(e.wk);});
hook("renderStamp",()=>{const t=date(W_.w*7);document.getElementById("era").textContent="第二次世界大戦";
  document.getElementById("yr").innerHTML=`${t.getUTCFullYear()}<small>年</small><em>${t.getUTCMonth()+1}<small>月</small>${t.getUTCDate()}<small>日の週</small></em>`;
  document.getElementById("sub").textContent=`開戦から${W_.w+1}週目`;document.getElementById("range").textContent="";});
hook("renderMarks",()=>{MK=el("g",{});
  const L=W_.data.E.filter(e=>e.wk<=W_.w&&e.wk>=W_.w-7),near=[];
  [...L].reverse().forEach(e=>{const g=near.find(n=>Math.abs(n[0].lon-e.lon)<.8&&Math.abs(n[0].lat-e.lat)<.8);if(g)g.push(e);else near.push([e]);});
  near.reverse().forEach(list=>{const top=list[0],age=W_.w-top.wk,cur=age<=1,big=cur||(sel&&sel.ww===top.i);
    const g=el("g",{class:"pin"+(big?"":" old"),"data-lon":top.lon,"data-lat":top.lat,"data-g":list.map(e=>e.i).join(","),role:"button",tabindex:"0","aria-label":list.map(e=>e.t).join("、")},MK);
    pinShape(g,catColor(top.c),big);
    if(list.length>1){el("circle",{class:"badge",cx:10,cy:-26,r:8},g);el("text",{class:"badge-t",x:10,y:-22.5},g).textContent=list.length;}
    if(age<=3){const tx=top.t.replace(/（.*?）/g,"");const tg=el("g",{class:"ptag",transform:"translate(14,-12)"},g);const r=el("rect",{x:0,y:-11,height:22,rx:6,width:tx.length*12+16},tg);const t=el("text",{x:8,y:4.5},tg);t.textContent=tx;}});
  const old=new Map();for(const n of [...marks.children])(old.get(n.__sig)||old.set(n.__sig,[]).get(n.__sig)).push(n);
  const want=[...MK.children].map(n=>{const s="w"+n.outerHTML,l=old.get(s);if(l&&l.length)return l.shift();n.__sig=s;return n;});
  old.forEach(l=>l.forEach(n=>n.remove()));let ref=null;for(let i=want.length-1;i>=0;i--){const n=want[i];if(n.parentNode!==marks)marks.insertBefore(n,ref);ref=n;}
  MK=null;fitTags();applyView();});
/* 札どうしが重なるときは、古いほうの札をかくす */
function fitTags(){const B=[];[...marks.children].reverse().forEach(g=>{const t=g.querySelector(".ptag");if(!t)return;const [x,y]=toScreen(+g.dataset.lon,+g.dataset.lat),r=t.querySelector("rect");let w=+r.getAttribute("width");
    let left=x+14+w>W-4&&x-14-w>4;t.setAttribute("transform",`translate(${left?-14-w:14},-12)`);const q=[x+(left?-14-w:14),y-24,w,24];
    const bad=B.some(b=>q[0]<b[0]+b[2]&&q[0]+q[2]>b[0]&&q[1]<b[1]+b[3]&&q[1]+q[3]>b[1]);t.style.display=bad?"none":"";if(!bad)B.push(q);});}
hook("openGroup",ids=>{play(false);const L=ids.map(Number).map(i=>W_.data.E[i]);sel={ww:L[0].i,same:L.map(e=>e.i)};update();panel.classList.add("open");pbody.scrollTop=0;requestAnimationFrame(()=>flyTo(L[0]));});
hook("tapTerritory",(x,y)=>{MAPGL.lastG=null;const r=O.tapTerritory(x,y);if(r&&sel&&sel.info&&sel.info.t){sel.info.g=MAPGL.lastG;renderPanel();}return r;});
const item=(e,cur)=>`<li><button class="ev-item${cur?" cur":""}" data-ww="${e.i}" style="--c:var(--c-${e.c})"><span class="dot"></span><span class="t">${esc(e.t)}</span><span class="m">${ymd(e.d)}</span></button></li>`;
const stepBtns=(a,b)=>`<div class="acts"><button class="btn primary" data-wwgo="${a}">この週の地図へ</button><button class="btn" data-ww="${b-1}" ${b<1?"disabled":""}>← 前</button><button class="btn" data-ww="${b+1}" ${b>=W_.data.E.length-1?"disabled":""}>次 →</button></div>`;
const isP=e=>{const p=W_.data.P[e];return p;};
hook("renderPanel",()=>{const X=W_.data,E=X.E;
  if(sel&&sel.ww!=null){const e=E[sel.ww];ptitle.textContent="出来事の詳細";const ot=(sel.same||[]).filter(i=>i!==e.i);
    pbody.innerHTML=`<div class="det" style="--c:var(--c-${e.c})"><button class="back" data-wwlist>← 一覧へ</button><div class="cat"><i></i>${CATS[e.c]}</div><div class="when">${ymd(e.d)}</div><h3>${esc(e.t)}</h3><p>${esc(e.x)}</p>${stepBtns(e.wk,e.i)}${ot.length?`<h2 class="sub-h">近くの出来事</h2><ul class="ev-list">${ot.map(i=>item(E[i])).join("")}</ul>`:""}</div>`;}
  else if(sel&&sel.info&&sel.info.person!=null&&PEOPLE[sel.info.person]&&PEOPLE[sel.info.person].ww){const p=PEOPLE[sel.info.person].ww;ptitle.textContent="人物";const cur=at(p);
    pbody.innerHTML=`<div class="det info"><div class="kind">人物</div><div class="head"><h3>${esc(p[0])}</h3></div><dl><dt>生没年</dt><dd>${esc(p[1])}</dd></dl><p>${esc(p[2])}</p><h2 class="sub-h">戦争中の動き</h2><ul class="wwh">${p[3].filter(s=>s.length>1&&s[3]).map(s=>`<li${s===cur?' class="on"':""}><button data-wwgo="${Math.floor(s[0]/7)}"><small>${ymd(s[0])}〜</small>${esc(s[3])}</button></li>`).join("")}</ul></div>`;}
  else if(sel&&sel.info&&sel.info.t){const I=sel.info,D=MAPGL.D;let t=I.t,H=[];ptitle.textContent="この場所の情報";
    if(I.g!=null){let p=null;MAPGL.hist(I.g).forEach(([s,o])=>{const n=o<0?"":D.N[o];if(n!==p)H.push([s,n,o]);p=n;});}
    const n=cleanName(t.n),sv=cleanName(t.sov),dep=t.st==="dep",d=X.D[n];let xt=["",""];if(!d&&!dep&&window.stateExtra&&!W_.play)try{xt=stateExtra(t,yOf(W_.w));}catch(_){}
    pbody.innerHTML=`<div class="det info"><div class="kind">${dep?"占領地・植民地・従属国":"国家・勢力"}</div><div class="head"><h3>${esc(n)}</h3></div>${d?`<p>${esc(d)}</p>`:""}${xt[0]}${dep&&sv&&sv!==n?`<dl><dt>おさえている側</dt><dd>${esc(sv==="イギリス"&&/連合/.test(n)?"連合軍（米英など）":sv)}</dd></dl>`:""}${H.length>1?`<h2 class="sub-h">この場所の移り変わり</h2><ul class="wwh">${H.map((h,i)=>`<li${h[0]<=W_.w&&(!H[i+1]||H[i+1][0]>W_.w)?' class="on"':""}><button data-wwgo="${h[0]}"><small>${i?wk(h[0])+"〜":"開戦のとき"}</small>${esc(h[1]||"—")}</button></li>`).join("")}</ul>`:`<p class="empty">大戦中、この場所の持ち主は変わっていません。</p>`}<p class="wwnote">前線は、主な町が占領・解放された日をもとに間をおぎなって描いた、およその位置です。</p>${xt[1]}</div>`;}
  else if(sel&&sel.info)O.renderPanel();
  else{const L=E.filter(e=>e.wk<=W_.w&&e.wk>=W_.w-7).reverse(),N=E.filter(e=>e.wk>W_.w).slice(0,6),P=PEOPLE.map((p,i)=>[p,i]).filter(([p])=>p.ww&&p[1]<9999);ptitle.textContent=wk(W_.w);
    pbody.innerHTML=(L.length?`<ul class="ev-list">${L.map(e=>item(e,e.wk===W_.w)).join("")}</ul>`:`<p class="empty">この2か月ほどの間に登録された出来事はありません。</p>`)+(N.length?`<h2 class="sub-h">このあとの出来事</h2><ul class="ev-list">${N.map(e=>item(e)).join("")}</ul>`:"")+(P.length?`<h2 class="sub-h">このころの人物</h2><ul class="chips">${P.map(([p,i])=>`<li><button class="chip2 pp" data-wwp="${i}"><b>${esc(p[0])}</b></button></li>`).join("")}</ul>`:"");}
  document.getElementById("lcount").textContent=E.filter(e=>e.wk<=W_.w&&e.wk>=W_.w-7).length;});
pbody.addEventListener("click",ev=>{if(!W_.on)return;const q=s=>ev.target.closest(s);let b;
  if(b=q("[data-ww]")){ev.stopImmediatePropagation();const e=W_.data.E[+b.dataset.ww];if(!e)return;play(false);const k=sel&&sel.same&&sel.same.includes(e.i)?sel.same:null;sel={ww:e.i,same:k};go(e.wk,true);pbody.scrollTop=0;flyTo(e);return;}
  if(b=q("[data-wwgo]")){ev.stopImmediatePropagation();play(false);go(+b.dataset.wwgo,true);return;}
  if(b=q("[data-wwp]")){ev.stopImmediatePropagation();const p=PEOPLE[+b.dataset.wwp];sel={info:{person:+b.dataset.wwp}};update();pbody.scrollTop=0;flyTo({lon:p[3],lat:p[4]});return;}
  if(q("[data-wwlist]")){ev.stopImmediatePropagation();sel=null;update();return;}
  if(q("[data-goyear],[data-goto],[data-id],[data-step],[data-life]"))leave();
},true);

/* ---- 人物：その週にいる場所へ動かす ---- */
const at=p=>{let c=null;for(const s of p[3])if(s[0]<=W_.w*7+6)c=s;return c&&c.length>1?c:null;};
let keepP=null;
function people(){PEOPLE.forEach(q=>{const p=q.ww,s=at(p);if(!s){q[1]=99999;return;}const [b,d]=p[1].split("–").map(Number);q[1]=b;q[2]=d;q[3]=s[1];q[4]=s[2];q[5]=p[2]+(s[3]?`（いま：${s[3]}）`:"");});}

/* ---- 週を動かす ---- */
let lastNow="";
function go(w,keep){W_.w=Math.max(0,Math.min(LAST,Math.round(w)));if(!keep&&sel&&sel.ww!=null)sel=null;pinY=null;P=y2p(yOf(W_.w));people();
  if(sel&&sel.info&&sel.info.g!=null){MAPGL.year(0);const o=MAPGL.own[sel.info.g];const t=o>=0?MAPGL.infoOf(o):null;if(t)sel.info.t=t;}
  sl.value=W_.w;sl.setAttribute("aria-valuetext",wk(W_.w));
  const e=[...W_.data.E].reverse().find(e=>e.wk<=W_.w),k=e?e.i+(W_.w-e.wk<=1?"n":""):"";
  if(k!==lastNow){lastNow=k;now.hidden=!e;if(e){now.dataset.ww=e.i;now.style.setProperty("--c",`var(--c-${e.c})`);now.querySelector("b").textContent=e.t;now.querySelector("span").textContent=ymd(e.d).slice(5);now.classList.toggle("new",W_.w-e.wk<=1);}}
  update();const tr=document.getElementById("terr");if(tr)tr.innerHTML="国境：<b>この週の終わり</b>のおよその状況";}
let raf=0,lt=0,acc=0;
/* その週の間に、前の週の終わりの前線から、この週の終わりの前線へ動かす */
function flow(w){if(layers.terr)MAPGL.flow(999+Math.min(LAST,w)+Math.min(.999,acc),1);}
function play(v){if(v&&W_.w>=LAST)go(0);if(W_.play===v)return;W_.play=v;icon();svg.classList.toggle("playing",v);cancelAnimationFrame(raf);
  if(v){sel=null;if(mobileMQ.matches)panel.classList.remove("open");lt=performance.now();acc=0;raf=requestAnimationFrame(tick_);}else{MAPGL.flow(null);update();}}
function tick_(t){if(!W_.play)return;const dt=Math.min(.25,(t-lt)/1000);lt=t;if(!document.hidden){acc+=dt*2*(window.PLAY_SPEED||1);if(acc>=1){const n=Math.floor(acc);acc-=n;if(W_.w>=LAST){play(false);return;}flow(W_.w+n);go(W_.w+n);}else flow(W_.w);}raf=requestAnimationFrame(tick_);}
dock.addEventListener("click",ev=>{const q=s=>ev.target.closest(s);let b;
  if(q("[data-play]"))play(!W_.play);else if(b=q("[data-w]")){play(false);go(W_.w+ +b.dataset.w);}
  else if(b=q("[data-ar]"))area(b.dataset.ar);else if(q("[data-end]"))leave();
  else if(q("[data-list]")){play(false);sel=null;update();panel.classList.toggle("open");pbody.scrollTop=0;}
  else if(b=q("[data-now]")){play(false);const e=W_.data.E[+b.dataset.ww];sel={ww:e.i};update();panel.classList.add("open");pbody.scrollTop=0;requestAnimationFrame(()=>flyTo(e));}});
sl.addEventListener("input",()=>{const v=+sl.value;play(false);go(v);});
function area(k){W_.area=k;dock.querySelectorAll("[data-ar]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.ar===k)));fitTo(...AREAS[k][1]);update();}

/* ---- 始める・終わる ---- */
const yr0=MAPGL.year;MAPGL.year=(y,f,i)=>yr0(W_.on?1000+W_.w:y,f,i);
const msg=document.createElement("div");msg.className="wwmsg";msg.hidden=true;document.getElementById("mapwrap").appendChild(msg);
let gl_=null,loading=false;
function load(){if(gl_&&W_.data)return Promise.resolve();
  const a=gl_?Promise.resolve():new Promise((ok,ng)=>MAPGL.load(fetch("ww2.bin"+V).then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer();}),d=>{d.HU=HUE;gl_=d;ok();},ng));
  const b=W_.data?Promise.resolve():fetch("ww2.json"+V).then(r=>{if(!r.ok)throw new Error(r.status);return r.json();}).then(d=>{
    W_.data={D:d.D,P:d.P,E:d.E.map((e,i)=>({i,d:e[0],wk:Math.floor(e[0]/7),t:e[1],lon:e[2],lat:e[3],c:e[4],x:e[5]}))};
    $q(".wwtk").innerHTML=W_.data.E.map(e=>`<i style="left:${((e.wk+.5)/(LAST+1)*100).toFixed(2)}%;--c:var(--c-${e.c})"></i>`).join("");});
  return Promise.all([a,b]);}
async function enter(w,ar){if(loading)return;
  if(!W_.on){if(!MAPGL.on||!MAPGL.ready){msg.textContent="この端末では、週ごとの地図を表示できません。1年ごとで再生します。";msg.hidden=false;setTimeout(()=>msg.hidden=true,3500);return false;}
    stopPlay();loading=true;msg.textContent="週ごとの地図を読みこんでいます…";msg.hidden=false;
    try{await load();}catch(e){console.warn(e);loading=false;msg.textContent="読みこめませんでした。通信できる場所で、もう一度ためしてください。";setTimeout(()=>msg.hidden=true,4000);return;}
    loading=false;msg.hidden=true;stopPlay();sel=null;keepP=PEOPLE.slice();peopleReset();PEOPLE.splice(0,PEOPLE.length,...W_.data.P.map(p=>{const q=[p[0],99999,0,0,0,p[2]];q.ww=p;return q;}));
    MAPGL.compare(null);if(window.MODERN_ON)MAPGL.modern(false);W_.w=w;W_.on=true;MAPGL.setData(gl_);labKey="";body.classList.add("ww");dock.hidden=false;lastNow="-";}
  if(mobileMQ.matches)panel.classList.remove("open");sel=null;
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));go(w);renderTerritory(true);area(ar);play(true);}
function leave(){if(!W_.on)return;play(false);const y=yOf(W_.w);W_.on=false;body.classList.remove("ww");dock.hidden=true;peopleReset();PEOPLE.splice(0,PEOPLE.length,...keepP);sel=null;pinY=y;setP(y2p(y));MAPGL.setData(CL);if(window.MODERN_ON)MAPGL.modern(true);
  MAPGL.compare(typeof CMP!=="undefined"&&CMP?CMP.y:null);labKey="";lastMK();renderTerritory(true);update();}
const lastMK=()=>{[...marks.children].forEach(n=>n.remove());};
W_.enter=enter;W_.leave=leave;W_.go=go;
const st0=window.startTheme;window.startTheme=function(i){const t=THEMES[i];if(t&&t[5]){const [k,w]=t[5];if(MAPGL.on&&MAPGL.ready){enter(w,k);return;}}leave();return st0(i);};
/* 前のページで地図が消えたとき（省電力など）に作り直す */
const rs=MAPGL.onrestore;MAPGL.onrestore=()=>{rs&&rs();if(W_.on)go(W_.w);};
document.addEventListener("keydown",e=>{if(!W_.on||/INPUT|TEXTAREA/.test(e.target.tagName))return;if(e.key==="ArrowRight"||e.key==="ArrowLeft"){play(false);go(W_.w+(e.key==="ArrowRight"?1:-1));}});
})();
