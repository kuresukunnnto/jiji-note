/* ---------- 地形の名前を地図に出す ---------- */
const TP_CLS={"海":"sea","湾":"sea","海峡":"sea","湖":"sea","川":"riv","山脈":"mt","山":"mt","高原":"mt","砂漠":"des","平原":"pl","半島":"pl","島":"pl"};
const TP_MINK=[0,2.3,8,15,24],TP_PRI=[0,2.5,1.9,1.2,.7];
/* 地形の名前は年で変わらないので、一度つくったものを使い続ける */
let tpEls=null;
window.topoLabels=on=>{if(!on){if(tpEls)tpEls.forEach(L=>{if(L.vis!==false){L.vis=false;L.el.style.display="none";}});return;}
  if(!tpEls)tpEls=TOPO.map((t,i)=>{const c=TP_CLS[t[1]]||"pl",w=prj(t[2],t[3]),nm=(c==="mt"?"▲ ":"")+t[0].replace(/（.*?）/g,"");
    const e=el("text",{class:"lb lb-tp "+c,"data-tp":i},labelsG);e.textContent=nm;e.style.display="none";return {el:e,wx:w[0],wy:w[1],len:nm.length,fs:t[4]===1&&c==="sea"?12:11,minZ:0,minK:TP_MINK[t[4]],lv:t[4],vis:false};});
  const up=layers.terr?0:4;tpEls.forEach(L=>{L.pri=TP_PRI[L.lv]+up;labelEls.push(L);});};
window.openTopo=i=>{sel={info:{topo:i}};update();panel.classList.add("open");pbody.scrollTop=0;};
/* 近くで起きた出来事（海や山脈は広めに探す） */
function nearEvents(lo,la,r,n){const c=Math.cos(la*Math.PI/180);return EV.map(e=>[e,Math.hypot((e.lon-lo)*c,e.lat-la)]).filter(a=>a[1]<=r).sort((a,b)=>a[1]-b[1]).slice(0,n).map(a=>a[0]).sort((a,b)=>a.y-b.y);}
window.renderTopoInfo=I=>{const t=TOPO[I.topo];ptitle.textContent="地形";const r={1:5,2:3.5,3:2.5,4:1.8}[t[4]]*(["海","平原","高原","砂漠"].includes(t[1])?1.5:1);const L=nearEvents(t[2],t[3],r,8);
  pbody.innerHTML=`<div class="det info"><div class="kind tpk ${TP_CLS[t[1]]}">${t[1]}</div><div class="head"><h3>${esc(t[0])}</h3></div><p>${esc(t[5])}</p>${L.length?`<h4 class="sub-h">近くで起きた出来事</h4><ul class="ev-list">${L.map(itemHTML).join("")}</ul>`:""}</div>`;};

/* ---------- くわしい説明 ---------- */
let dWait=null;
window.descLoad=()=>{if(window.DESC||dWait)return dWait;dWait=new Promise((ok,ng)=>{const s=document.createElement("script");s.src="desc.js"+(document.querySelector('script[src^="topo.js"]').src.match(/\?.*$/)||[""])[0];s.onload=()=>ok();s.onerror=()=>{dWait=null;ng();};document.head.appendChild(s);});
  dWait.then(()=>{if(sel&&panel.classList.contains("open")||!mobileMQ.matches){const y=pbody.scrollTop;renderPanel();pbody.scrollTop=y;}}).catch(()=>{});return dWait;};
window.descOf=(k,n)=>{if(!window.DESC){descLoad();return "";}const d=window.DESC[k];return d[n]||d[String(n).replace(/（.*?）/g,"")]||"";};
window.moreHTML=(k,n,h)=>{const d=descOf(k,n);return d?`<section class="more"><h4>${h}</h4><p>${esc(d)}</p></section>`:"";};
(window.requestIdleCallback||(f=>setTimeout(f,3000)))(()=>setTimeout(descLoad,2500));

/* 国の画面に、説明・都・このころの人物・関係する出来事を足す */
window.stateExtra=(t,y)=>{const n=cleanName(t.n)||cleanName(t.sov),sv=cleanName(t.sov);let h="";
  const d=descOf("st",n)||(sv!==n&&t.st!=="dep"?descOf("st",sv):"");const top=d?`<p class="st-d">${esc(d)}</p>`:"";
  if(t.people)return [top,""];
  const seen=new Set(),caps=CAPITALS.filter(c=>(c[0]===n||c[0]===sv||(n.length>1&&c[0].startsWith(n))||(c[0].length>2&&n.startsWith(c[0])))&&c[1]<=(t.e||2026)&&c[2]>=(t.s||-4000)).sort((a,b)=>a[1]-b[1]).filter(c=>{const k=c[3]+c[1];if(seen.has(k))return false;seen.add(k);return true;}).slice(0,6);
  if(caps.length)h+=`<h4 class="sub-h">都</h4><ul class="chips">${caps.map(c=>`<li><button class="chip2" data-goyear="${Math.max(c[1],-3400)}" data-fly="${c[4]},${c[5]}"><b>${esc(c[3])}</b><small>${fmtYear(c[1])}〜${c[2]>=9999?"現在":fmtYear(c[2])}</small></button></li>`).join("")}</ul>`;
  if(MAPGL.on&&MAPGL.ready){const L=[];PEOPLE.forEach((p,i)=>{if(y<p[1]||y>p[2]||L.length>7)return;const w=prj(p[3],p[4]);const q=MAPGL.pick(w[0],w[1]);if(q&&cleanName(q.n)===cleanName(t.n))L.push(i);});
    if(L.length)h+=`<h4 class="sub-h">このころの人物</h4><ul class="chips">${L.map(i=>`<li><button class="chip2 pp" data-person="${i}"><b>${esc(PEOPLE[i][0])}</b><small>${fmtYear(PEOPLE[i][1])}〜${fmtYear(PEOPLE[i][2])}</small></button></li>`).join("")}</ul>`;}
  if(typeof CHR!=="undefined"){const ids=new Set();CHR.L.forEach((l,i)=>{if(l[0]===n||(l[4]&&l[4].includes(n)))ids.add(i);});
    const a=t.s==null?-9999:t.s-12,b=t.e==null?9999:t.e+12;
    const L=EV.filter(e=>ids.has(CHR.E[e.t])&&e.y>=a&&e.y<=b).sort((p,q)=>Math.abs(p.y-y)-Math.abs(q.y-y)).slice(0,10).sort((p,q)=>p.y-q.y);
    if(L.length)h+=`<h4 class="sub-h">この国の主な出来事</h4><ul class="ev-list">${L.map(itemHTML).join("")}</ul>`;}
  return [top,h];};
window.renderPersonInfo=I=>{const p=PEOPLE[I.person];ptitle.textContent="人物";const L=EV.filter(e=>e.y>=p[1]&&e.y<=p[2]).filter(e=>{const n=p[0].replace(/（.*?）|\d世/g,"");return (n.length>1&&(e.t+e.d).includes(n))||Math.hypot(e.lon-p[3],e.lat-p[4])<1.5;}).slice(0,8);
  pbody.innerHTML=`<div class="det info"><div class="kind">人物</div><div class="head"><h3>${esc(p[0])}</h3></div><dl><dt>生きた時代</dt><dd><span class="years">${fmtYear(p[1])} 〜 ${fmtYear(p[2])}</span></dd></dl><p>${esc(p[5])}</p>${moreHTML("pp",p[0],"くわしく")}<div class="acts"><button class="btn primary" data-goyear="${Math.min(p[2],Math.max(p[1],Math.round((p[1]+p[2])/2)))}" data-fly="${p[3]},${p[4]}">この人の時代へ</button></div>${L.length?`<h4 class="sub-h">関係のある出来事</h4><ul class="ev-list">${L.map(itemHTML).join("")}</ul>`:""}</div>`;};
pbody.addEventListener("click",e=>{const b=e.target.closest("[data-person]");if(!b)return;sel={info:{person:+b.dataset.person}};update();pbody.scrollTop=0;});
renderTerritory(true);applyView();
