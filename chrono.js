/* ===== 同時代年表・章立て・同時進行中・見出し ===== */
{
const $=id=>document.getElementById(id);
const H_=s=>esc(String(s==null?"":s));
const RGN=[["we","西ヨーロッパ"],["nr","北ヨーロッパ"],["ce","中央ヨーロッパ"],["se","南ヨーロッパ・地中海"],["ee","東ヨーロッパ・ロシア"],["me","西アジア"],["na","北アフリカ"],["af","アフリカ"],["ca","中央アジア"],["sa","南アジア"],["ea","東アジア"],["sea","東南アジア"],["oc","オセアニア"],["nam","北アメリカ"],["lam","中南アメリカ"]];
const RGN_N=Object.fromEntries(RGN);
const EURO=new Set(["we","nr","ce","se","ee"]);
const reduceMo=()=>matchMedia("(prefers-reduced-motion:reduce)").matches;

/* ---- データ ---- */
const LANES=CHR.L.map((l,i)=>{const f=l[3],ys=[],vs=[];for(let j=0;j<f.length;j+=2){ys.push(f[j]);vs.push(f[j+1]);}const lb=[];if(l[4])for(let j=0;j<l[4].length;j+=2)lb.push([l[4][j],l[4][j+1]]);return {i,n:l[0],r:l[1],ppl:l[2]==="p",ys,vs,lb};});
function nameAt(L,y){let n=L.lb.length?L.lb[0][1]:L.n;for(const[yy,nn]of L.lb){if(yy<=y)n=nn;else break;}return n;}
function areaAt(L,y){const ys=L.ys;if(!ys.length||y<ys[0])return 0;let lo=0,hi=ys.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(ys[m]<=y)lo=m;else hi=m-1;}return L.vs[lo];}
function maxIn(L,s,e){let m=areaAt(L,s);for(let j=0;j<L.ys.length;j++){const y=L.ys[j];if(y>e)break;if(y>=s&&L.vs[j]>m)m=L.vs[j];}return m;}
const EVLANE=new Map();EV.forEach(e=>{const li=CHR.E[e.t];if(li!=null)EVLANE.set(e.id,li);});
const chapOf=y=>CHAPTERS.find(c=>y>=c[2]&&y<c[3])||(y<CHAPTERS[0][2]?CHAPTERS[0]:CHAPTERS[CHAPTERS.length-1]);
function fmtArea(a){/* a = 千km² */const man=a*1000/10000;return man>=100?Math.round(man).toLocaleString("ja-JP")+"万km²":man>=1?(Math.round(man*10)/10)+"万km²":Math.round(a*1000).toLocaleString("ja-JP")+"km²";}
const laneColor=(n,ppl)=>ppl?"var(--ink-3)":(isDark()?`hsl(${hueOf(n)} 45% 62%)`:`hsl(${hueOf(n)} 50% 46%)`);

/* ---- 見出し ---- */
EV.forEach(e=>{if(!HL[e.t])HL[e.t]=e.d.split("。")[0];});
const _itemHTML=itemHTML;
window.itemHTML=itemHTML=function(e){
  const h=HL[e.t];
  return `<li><button class="ev-item${isCur(e)&&e.p<=P+0.00003?" cur":""}" data-id="${e.id}" style="--c:var(--c-${e.c})"><span class="dot"></span><span class="t">${H_(e.t)}</span>${h?`<span class="hl">${H_(h)}</span>`:""}<span class="m">${H_(evDate(e))}・${H_(e.pl)}</span></button></li>`;
};

/* ---- 同時進行中 ---- */
function winOf(y){return y<-800?150:y<0?60:y<1000?40:y<1500?25:y<1800?12:6;}
function simulEvents(y,exceptId){
  const w=winOf(y),out=[];
  Object.keys(REGIONS).forEach(r=>{
    let best=null,bd=1e9;
    EV.forEach(e=>{if(e.r!==r||e.id===exceptId)return;const d=Math.abs(e.y-y);if(d<=w&&d<bd){bd=d;best=e;}});
    if(best)out.push(best);
  });
  return out;
}
function bigPowers(y,n){
  return LANES.filter(L=>!L.ppl).map(L=>[L,areaAt(L,y)]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,n);
}
function simulHTML(y,exceptId,title){
  const evs=simulEvents(y,exceptId);
  const pw=bigPowers(y,6);
  let h=`<section class="sim"><h4>${title}</h4>`;
  if(evs.length){
    h+=`<ul class="sim-ev">${evs.map(e=>`<li><button class="sim-item" data-id="${e.id}" style="--c:var(--c-${e.c})"><span class="sim-rg">${H_(REGIONS[e.r])}</span><span class="sim-when">${H_(fmtYear(e.y))}</span><b>${H_(e.t)}</b><span class="hl">${H_(HL[e.t]||"")}</span></button></li>`).join("")}</ul>`;
  }else h+=`<p class="sim-none">前後${winOf(y)}年のあいだに登録された出来事はありません。</p>`;
  if(pw.length){
    h+=`<div class="sim-pw"><div class="lbl">この年の大きな国・勢力</div><div class="chips">${pw.map(([L,a])=>`<button class="pw" data-lane="${L.i}" style="--lc:${laneColor(L.n,false)}"><i></i>${H_(nameAt(L,y))}<small>${fmtArea(a)}</small></button>`).join("")}</div></div>`;
  }
  return h+`<button class="sim-open" data-chr="1">同時代年表で見る →</button></section>`;
}
function chapHTML(c){
  return `<section class="chap-card"><div class="k">第${c[0]}章</div><h4>${H_(c[1])}</h4><div class="rng">${fmtYear(c[2])}〜${c[3]>=2026?"現在":fmtYear(c[3])}</div><p>${H_(c[4])}</p></section>`;
}

const _renderPanel=renderPanel;
window.renderPanel=renderPanel=function(){
  _renderPanel();
  if(window.QZ&&QZ.on)return;
  const y=displayYear();
  if(sel&&sel.info){return;}
  if(sel&&sel.focus!=null){
    const e=EV[sel.focus];const h3=pbody.querySelector(".det h3");
    if(h3&&HL[e.t])h3.insertAdjacentHTML("afterend",`<p class="hl-lead">${H_(HL[e.t])}</p>`);
    const det=pbody.querySelector(".det");
    if(det){const acts=det.querySelector(".acts");(acts||det).insertAdjacentHTML("afterend",simulHTML(e.y,e.id,`同じころ（${fmtYear(e.y)}前後）、ほかの地域では`));}
  }else{
    const c=chapOf(y);
    pbody.insertAdjacentHTML("afterbegin",chapHTML(c)+simulHTML(y,-1,`同時進行中（${fmtYear(y)}ごろ）`)+`<h4 class="list-h">この時期の出来事</h4>`);
  }
};
pbody.addEventListener("click",ev=>{
  const o=ev.target.closest("[data-chr]");if(o){openChr();return;}
  const p=ev.target.closest("[data-lane]");if(p){openChr(+p.dataset.lane);}
});

/* ---- スタンプに章 ---- */
const stampEl=document.querySelector(".stamp");
const chapLine=document.createElement("div");chapLine.className="chap";stampEl.insertBefore(chapLine,$("terr"));
const _renderStamp=renderStamp;
let lastChap=null,chapTimer=0,toastTimer=0,booted=false;
window.renderStamp=renderStamp=function(){
  _renderStamp();
  const y=displayYear(),c=chapOf(y);
  chapLine.textContent=`第${c[0]}章 ${c[1]}`;
  if(lastChap!==c[0]){
    const prev=lastChap;lastChap=c[0];
    clearTimeout(chapTimer);
    if(booted&&prev!=null)chapTimer=setTimeout(()=>{if(lastChap===c[0])showToast(c);},350);
  }
};

/* ---- 章のナレーション（地図の上に出るカード） ---- */
const toast=document.createElement("div");toast.className="chap-toast";toast.hidden=true;toast.setAttribute("role","status");
$("mapwrap").appendChild(toast);
function showToast(c){
  if(window.QZ&&QZ.on)return;
  if(window.WM_PREFS&&WM_PREFS.chap==="off")return;
  if(mobileMQ.matches&&panel.classList.contains("open"))return;
  toast.innerHTML=`<div class="k">第${c[0]}章</div><h4>${H_(c[1])}</h4><p>${H_(c[4])}</p><div class="a"><button class="btn" data-x>閉じる</button><button class="btn primary" data-o>年表で見る</button></div>`;
  toast.hidden=false;toast.classList.remove("show");void toast.offsetWidth;toast.classList.add("show");
  clearTimeout(toastTimer);toastTimer=setTimeout(hideToast,playing?7000:11000);
}
function hideToast(){toast.classList.remove("show");clearTimeout(toastTimer);setTimeout(()=>{if(!toast.classList.contains("show"))toast.hidden=true;},250);}
toast.addEventListener("click",ev=>{if(ev.target.closest("[data-x]"))hideToast();else if(ev.target.closest("[data-o]")){hideToast();openChr();}});

/* ---- ヘッダーの「年表」ボタン ---- */
const btn=document.createElement("button");btn.className="chrbtn";btn.id="chrbtn";btn.innerHTML=`<svg viewBox="0 0 24 24"><path d="M3 6h11M3 12h18M3 18h8"/><path d="M8 3v18" stroke-dasharray="2 2"/></svg><span>年表</span>`;
(document.getElementById("qzbtn")||document.querySelector(".top .brand")).after(btn);
btn.addEventListener("click",()=>openChr());

/* ---- 同時代年表（全画面） ---- */
const ov=document.createElement("div");ov.className="chr";ov.id="chr";ov.hidden=true;ov.setAttribute("role","dialog");ov.setAttribute("aria-label","同時代年表");
ov.innerHTML=`
<div class="chr-head">
  <button class="iconbtn chr-x" aria-label="地図にもどる"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button>
  <div class="chr-tt"><div class="chr-k" id="chrk"></div><div class="chr-y" id="chry"></div></div>
</div>
<div class="chr-tabs" id="chrtabs" role="tablist" aria-label="章"></div>
<div class="chr-rg" id="chrrg" role="group" aria-label="地域"></div>
<p class="chr-nar" id="chrnar"></p>
<div class="chr-axis" id="chraxis"><svg id="chraxsvg"></svg></div>
<div class="chr-body" id="chrbody"><svg id="chrsvg"></svg><div class="chr-tip" id="chrtip" hidden></div></div>
<div class="chr-foot"><span>線の太さ＝国の広さ</span><span class="lg"><i style="height:${thick(1000)}px"></i>100万km²</span><span class="lg"><i style="height:${thick(10000)}px"></i>1000万km²</span><span class="lg dot">!</span>出来事（タップで地図へ）<span class="tip-h">年表をタップ・目盛りをなぞると年が動きます</span></div>`;
document.body.appendChild(ov);
function thick(a){return Math.min(18,1.4+3.6*Math.sqrt(Math.max(0,a)/1000));}
let CH=null,RG="all",focusLane=null;
const tabs=$("chrtabs"),rgEl=$("chrrg"),body=$("chrbody"),svgC=$("chrsvg"),axS=$("chraxsvg"),tip=$("chrtip");
tabs.innerHTML=CHAPTERS.map(c=>`<button role="tab" data-c="${c[0]}"><small>第${c[0]}章</small>${H_(c[1])}</button>`).join("");
rgEl.innerHTML=`<button data-r="all">すべて</button>`+RGN.map(r=>`<button data-r="${r[0]}">${r[1]}</button>`).join("");
tabs.addEventListener("click",ev=>{const b=ev.target.closest("[data-c]");if(!b)return;CH=CHAPTERS[+b.dataset.c-1];focusLane=null;tip.hidden=true;drawChr(true);});
rgEl.addEventListener("click",ev=>{const b=ev.target.closest("[data-r]");if(!b)return;RG=b.dataset.r;focusLane=null;tip.hidden=true;drawChr(true);});
ov.querySelector(".chr-x").addEventListener("click",closeChr);
$("chrnar").addEventListener("click",ev=>ev.currentTarget.classList.toggle("full"));
document.addEventListener("keydown",ev=>{if(ev.key==="Escape"&&!ov.hidden)closeChr();});

function openChr(laneIdx){
  stopPlay();hideToast();
  const y=displayYear();CH=chapOf(y);
  if(laneIdx!=null){const L=LANES[laneIdx];focusLane=laneIdx;RG=L.r;}
  ov.hidden=false;document.body.classList.add("chr-on");
  drawChr(true);
  if(laneIdx!=null)requestAnimationFrame(()=>{const g=svgC.querySelector(`[data-l="${laneIdx}"]`);if(g){const r=g.getBoundingClientRect(),br=body.getBoundingClientRect();body.scrollTop+=r.top-br.top-br.height/3;}});
}
function closeChr(){ov.hidden=true;document.body.classList.remove("chr-on");tip.hidden=true;update();}

let geo=null;
function pickLanes(){
  const s=CH[2],e=CH[3];
  const regs=RG==="all"?RGN.map(r=>r[0]):[RG];
  const groups=[];
  regs.forEach(r=>{
    let ls=LANES.filter(L=>L.r===r&&L.ys.length&&L.ys[0]<e&&L.ys[L.ys.length-1]>s).map(L=>({L,mx:maxIn(L,s,e)})).filter(x=>x.mx>=(RG==="all"?20:4));
    let st=ls.filter(x=>!x.L.ppl).sort((a,b)=>b.mx-a.mx),pp=ls.filter(x=>x.L.ppl).sort((a,b)=>b.mx-a.mx);
    const K=RG==="all"?(EURO.has(r)?7:4):40,KP=RG==="all"?2:12;
    let pick=st.slice(0,K).concat(pp.slice(0,KP));
    if(focusLane!=null&&LANES[focusLane].r===r&&!pick.some(x=>x.L.i===focusLane))pick.push({L:LANES[focusLane],mx:maxIn(LANES[focusLane],s,e)});
    if(!pick.length)return;
    /* 登場順に並べる */
    pick.forEach(x=>{let f=s;for(let j=0;j<x.L.ys.length;j++){if(x.L.vs[j]>0&&x.L.ys[j+1]==null||x.L.vs[j]>0&&x.L.ys[j+1]>s){f=Math.max(s,x.L.ys[j]);break;}}x.f=f;});
    pick.sort((a,b)=>a.f-b.f||b.mx-a.mx);
    groups.push([r,pick]);
  });
  return groups;
}
function niceStep(span){const c=[1,2,5,10,20,25,50,100,200,250,500,1000];for(const v of c)if(span/v<=7)return v;return 1000;}
function drawChr(resetScroll){
  if(!CH)return;
  [...tabs.children].forEach(b=>{const on=+b.dataset.c===CH[0];b.classList.toggle("on",on);b.setAttribute("aria-selected",on);if(on&&resetScroll)b.scrollIntoView({block:"nearest",inline:"center",behavior:reduceMo()?"auto":"smooth"});});
  [...rgEl.children].forEach(b=>b.classList.toggle("on",b.dataset.r===RG));
  $("chrnar").textContent=CH[4];
  const W=body.clientWidth||ov.clientWidth,PADL=10,PADR=14;
  const s=CH[2],e=Math.min(CH[3],2026);
  const X=y=>PADL+(Math.max(s,Math.min(e,y))-s)/(e-s)*(W-PADL-PADR);
  const groups=pickLanes();
  let yy=8,h="";
  const evIn=EV.filter(ev=>pass(ev)&&ev.y>=s&&ev.y<e);
  const shown=new Set();groups.forEach(([r,p])=>p.forEach(x=>shown.add(x.L.i)));
  const step=niceStep(e-s);
  let grid="";for(let t=Math.ceil(s/step)*step;t<=e;t+=step)grid+=`<line x1="${X(t)}" x2="${X(t)}" y1="0" y2="100%" class="g"/>`;
  const markers=[];
  groups.forEach(([r,pick])=>{
    h+=`<text x="${PADL}" y="${yy+16}" class="rgn">${H_(RGN_N[r])}</text><line x1="${PADL+RGN_N[r].length*14+10}" x2="${W-PADR}" y1="${yy+11}" y2="${yy+11}" class="rl"/>`;
    yy+=26;
    /* この地域の、年表に出ていない国の出来事は「そのほか」の行に */
    const orph=evIn.filter(ev=>{const li=EVLANE.get(ev.id);return li!=null&&!shown.has(li)&&LANES[li].r===r;});
    if(orph.length){const oy=yy+14;h+=`<text x="${PADL}" y="${oy+4}" class="oth">そのほかの国</text><line x1="${PADL+84}" x2="${W-PADR}" y1="${oy}" y2="${oy}" class="ol"/>`;orph.forEach(ev=>markers.push([ev,oy]));yy+=30;}
    pick.forEach(({L})=>{
      const cy=yy+26,col=laneColor(L.n,L.ppl);
      let top="",bot=[],started=false,firstX=null,lastX=null,segs=[];
      /* 区間ごとの太さ */
      const pts=[];
      for(let j=0;j<L.ys.length;j++){const y0=L.ys[j],y1=j+1<L.ys.length?L.ys[j+1]:2030;if(y1<=s||y0>=e)continue;pts.push([X(y0),X(y1),L.vs[j]]);}
      /* 0 で区切られた塊ごとに、なめらかな帯を描く */
      let cur=[];const flush=()=>{if(!cur.length)return;segs.push(cur);cur=[];};
      pts.forEach(p=>{if(p[2]<=0)flush();else cur.push(p);});flush();
      let band="";
      segs.forEach(sg=>{
        const up=[],dn=[];
        sg.forEach((p,k)=>{const t=thick(p[2])/2,x0=p[0],x1=p[1],rmp=Math.min(3,(x1-x0)/3);
          up.push([x0+(k?rmp:0),cy-t],[x1-(k<sg.length-1?rmp:0),cy-t]);dn.push([x0+(k?rmp:0),cy+t],[x1-(k<sg.length-1?rmp:0),cy+t]);});
        const d="M"+up.map(p=>p[0].toFixed(1)+","+p[1].toFixed(1)).join("L")+"L"+dn.reverse().map(p=>p[0].toFixed(1)+","+p[1].toFixed(1)).join("L")+"Z";
        band+=`<path d="${d}" fill="${col}" stroke="${col}" stroke-width="1" stroke-linejoin="round" fill-opacity="${L.ppl?.45:.92}"/>`;
        if(firstX==null)firstX=sg[0][0];lastX=sg[sg.length-1][1];
      });
      if(firstX==null)return;
      const startsIn=L.ys[0]>s+0.5,endsIn=lastX<X(e)-0.5;
      /* 名前（国号が変わるところで切り替え） */
      let lbs=L.lb.length?L.lb.filter(b=>b[0]<e).map((b,k,a)=>[Math.max(s,b[0]),b[1]]):[[s,L.n]];
      lbs=lbs.filter((b,k,a)=>k===a.length-1||a[k+1][0]>s);
      let names="",prevEnd=-1e9;
      lbs.forEach(([yy,nn],k)=>{let lx=k===0?Math.max(PADL,firstX):X(yy);lx=Math.min(lx,W-PADR-nn.length*13-4);if(lx<prevEnd+6)return;names+=`<text x="${lx.toFixed(1)}" y="${cy-9}" class="ln">${H_(nn)}</text>`+(k>0?`<line x1="${X(yy).toFixed(1)}" x2="${X(yy).toFixed(1)}" y1="${cy-7}" y2="${cy+7}" class="sw"/>`:"");prevEnd=lx+nn.length*13;});
      h+=`<g class="lane${L.ppl?" ppl":""}${focusLane===L.i?" foc":""}" data-l="${L.i}"><rect x="0" y="${yy}" width="${W}" height="40" class="hit"/>`+
        `${band}${names}`+
        (startsIn?`<circle cx="${firstX}" cy="${cy}" r="2.6" class="end" style="fill:${col}"/>`:"")+(endsIn?`<circle cx="${lastX}" cy="${cy}" r="2.6" class="end" style="fill:${col}"/>`:"")+`</g>`;
      evIn.forEach(ev=>{if(EVLANE.get(ev.id)===L.i)markers.push([ev,cy]);});
      yy+=42;
    });
    yy+=4;
  });
  if(!groups.length)h+=`<text x="${W/2}" y="40" class="none">この章・地域には表示できる国がありません</text>`;
  /* 出来事マーカー（重なりは少しずらす） */
  const placed=[];let mk="";
  markers.sort((a,b)=>a[0].y-b[0].y).forEach(([ev,cy])=>{
    let x=X(ev.y);for(const p of placed)if(Math.abs(p[1]-cy)<1&&Math.abs(p[0]-x)<15)x=p[0]+15;placed.push([x,cy]);
    mk+=`<g class="mk" data-ev="${ev.id}" transform="translate(${x.toFixed(1)},${cy})" style="--c:var(--c-${ev.c})"><title>${H_(fmtYear(ev.y)+" "+ev.t)}</title><circle r="11" class="hit2"/><circle r="8.5"/><text y="4">!</text></g>`;
  });
  const y=displayYear(),inR=y>=s&&y<=e;
  const cx=X(y);
  svgC.setAttribute("width",W);svgC.setAttribute("height",yy+10);svgC.setAttribute("viewBox",`0 0 ${W} ${yy+10}`);
  svgC.innerHTML=`<g>${grid}</g>${h}${inR?`<line x1="${cx}" x2="${cx}" y1="0" y2="${yy+10}" class="cur"/>`:""}${mk}`;
  /* 目盛り */
  let ax="";for(let t=Math.ceil(s/step)*step;t<=e;t+=step){const tx=X(t);if(inR&&Math.abs(tx-cx)<34)continue;ax+=`<text x="${tx}" y="22" class="t">${t<0?"前"+(-t):t}</text>`;}
  if(inR)ax+=`<g transform="translate(${cx},16)" class="pill"><rect x="-34" y="-13" width="68" height="26" rx="13"/><text y="5">${y<0?"前"+(-y):y}年</text></g>`;
  const aw=W;axS.setAttribute("width",aw);axS.setAttribute("height",32);axS.setAttribute("viewBox",`0 0 ${aw} 32`);axS.innerHTML=ax;
  $("chrk").textContent=`同時代年表・第${CH[0]}章 ${CH[1]}`;
  $("chry").textContent=inR?`${fmtYear(y)}の世界`:`${fmtYear(s)}〜${CH[3]>=2026?"現在":fmtYear(CH[3])}`;
  geo={X,s,e,PADL,PADR,W};
  if(resetScroll&&focusLane==null)body.scrollTop=0;
}
function yearAtX(px){if(!geo)return null;const {s,e,PADL,PADR,W}=geo;const f=Math.max(0,Math.min(1,(px-PADL)/(W-PADL-PADR)));let y=Math.round(s+f*(e-s));if(y===0)y=1;return y;}
function setYear(y){stopPlay();pinY=y;setP(y2p(y));sel=null;update();drawChr(false);}
/* 目盛りをなぞって年を動かす */
const axEl=$("chraxis");let scrub=false;
axEl.addEventListener("pointerdown",ev=>{scrub=true;axEl.setPointerCapture(ev.pointerId);const r=axEl.getBoundingClientRect();setYear(yearAtX(ev.clientX-r.left));tip.hidden=true;});
axEl.addEventListener("pointermove",ev=>{if(!scrub)return;const r=axEl.getBoundingClientRect();setYear(yearAtX(ev.clientX-r.left));});
axEl.addEventListener("pointerup",()=>{scrub=false;});axEl.addEventListener("pointercancel",()=>{scrub=false;});
/* 年表本体のタップ */
let down=null;
body.addEventListener("pointerdown",ev=>{down={x:ev.clientX,y:ev.clientY,t:performance.now()};});
body.addEventListener("click",ev=>{
  if(ev.target.closest(".chr-tip")){
    const go=ev.target.closest("[data-go]");if(go){closeChr();return;}
    const cl=ev.target.closest("[data-tx]");if(cl)tip.hidden=true;
    return;
  }
  if(down&&(Math.abs(ev.clientX-down.x)>8||Math.abs(ev.clientY-down.y)>8))return;
  const m=ev.target.closest(".mk");
  if(m){const e=EV[+m.dataset.ev];closeChr();pinY=null;setP(e.p);sel={ids:[e.id],focus:e.id};update();panel.classList.add("open");pbody.scrollTop=0;requestAnimationFrame(()=>flyTo(e,true));return;}
  const r=svgC.getBoundingClientRect();const y=yearAtX(ev.clientX-r.left);if(y==null)return;
  setYear(y);
  const g=ev.target.closest(".lane");
  if(g){const L=LANES[+g.dataset.l];focusLane=L.i;drawChr(false);const a=areaAt(L,y);
    const br=body.getBoundingClientRect();
    tip.innerHTML=`<b>${H_(a>0?nameAt(L,y):L.n)}</b>${a>0&&nameAt(L,y)!==L.n?`<small>（${H_(L.n)}）</small>`:""}<span>${fmtYear(y)}：${a>0?"およそ"+fmtArea(a):"この年にはまだ・もうありません"}</span><div class="a"><button class="btn" data-tx>閉じる</button><button class="btn primary" data-go>この年の地図へ</button></div>`;
    tip.hidden=false;const tw=Math.min(260,br.width-20);tip.style.width=tw+"px";
    const lx=ev.clientX-br.left;tip.style.left=Math.max(10,Math.min(br.width-tw-10,lx-tw/2))+"px";
    tip.style.top=(ev.clientY-br.top+body.scrollTop+16)+"px";
  }else{tip.hidden=true;focusLane=null;drawChr(false);}
});
window.addEventListener("resize",()=>{if(!ov.hidden)drawChr(false);});
window.openChr=openChr;
window.CHRONO={LANES,areaAt,nameAt,fmtArea,chapOf};

booted=true;lastChap=chapOf(displayYear())[0];
update();
}
