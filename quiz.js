/* ===== 動く世界史地図 クイズモード ===== */
{
const QZ={on:false,q:null,cfg:null};window.QZ=QZ;
const $=id=>document.getElementById(id);
const rnd=()=>Math.random();
const pick=a=>a[Math.floor(rnd()*a.length)];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const kmDist=(lo1,la1,lo2,la2)=>{const p=Math.PI/180,a=Math.sin((la2-la1)*p/2)**2+Math.cos(la1*p)*Math.cos(la2*p)*Math.sin((lo2-lo1)*p/2)**2;return 12742*Math.asin(Math.min(1,Math.sqrt(a)));};
const H_=s=>esc(String(s==null?"":s));
const reduceMo=()=>matchMedia("(prefers-reduced-motion:reduce)").matches;
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d;}catch(_){return d;}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(_){}}};

/* ---- 範囲（地域）の判定 ---- */
const RG={nord:"北欧",west:"西欧",cent:"中欧",iber:"イベリア",ital:"イタリア",balk:"バルカン・ギリシャ",east:"東欧・ロシア",me:"中東・北アフリカ",af:"アフリカ",ca:"中央アジア",in:"南アジア",ea:"東アジア",se:"東南アジア",oc:"オセアニア",sb:"シベリア",na:"北アメリカ",la:"中南アメリカ"};
const EUROPE=["nord","west","cent","iber","ital","balk","east"];
const RGBOX={nord:[-24,54,32,71],west:[-11,42,8.5,60],cent:[5.8,45.5,24.2,55],iber:[-10,36,4.4,44],ital:[6.5,36.5,19,47.2],balk:[13.3,34.8,30.2,48.4],east:[19.5,44,60,66],me:[-10,12,62,42],af:[-19,-35,52,20],ca:[46,35,80,52],in:[60,5,92,37],ea:[88,18,146,50],se:[92,-11,132,28],oc:[112,-47,214,24],sb:[60,42,180,72],na:[-168,24,-52,72],la:[-118,-56,-34,32]};
function westLim(la){if(la<44.2)return 7.55;if(la<45.9)return 6.9;if(la<47.56)return 6.1+(la-46.2)*0.6;if(la<48.97)return 7.55+(la-47.56)*0.46;if(la<49.5)return 6.9;if(la<51)return 6.3;if(la<51.9)return 6.1;if(la<52.4)return 6.8;if(la<53.6)return 7.1;return 5;}
function regionOf(lo,la){
  if(lo<-29||(lo<-20&&(la>67.5||la<0)))return la<24||(lo>-79.6&&la<27.5&&lo<-58)||(lo<-97.2&&la<31.7-(lo+106.5)*.62&&la<32.6)?"la":"na";
  if((lo>-19&&lo<52&&la<14.9&&!(lo>42.6&&la>11.2))||(lo>=52&&lo<75&&la<-3))return "af";
  if(lo>=190||(lo>=141&&la<23.5)||(lo>=112&&la<-10.8)||(lo>=130.9&&la<12))return "oc";
  if((lo>=92.3&&la<21.5&&!(lo>108.4&&lo<111.4&&la>18))||(lo>=94.5&&lo<98.4&&la<26)||(lo>=102&&lo<107.6&&la<22.9))return "se";
  if((lo>=60.5&&la>=55)||(lo>=88&&la>=51.6)||(lo>=130.9&&lo<139.6&&la>=42.7)||(lo>=134.8&&la>=46))return "sb";
  if(lo>=97||(lo>=88.8&&la>=28.1&&la<36.9)||(lo>=88&&la>=43))return "ea";
  if(lo>=60.5&&la<36.9)return "in";
  if((lo>=52.5&&la>=36.6&&la<55)||(lo>=60&&la>=36.9))return "ca";
  if(la<22.5&&lo>=21&&lo<=52&&(la<12.4||lo<38.5+(22.5-la)*0.33))return "af";
  if(la<34.8)return "me";
  if(la>=61&&lo<=32)return "nord";
  if(la>=54.5&&lo>=4.5&&lo<=19.5)return "nord";
  if(la>=59.8&&lo>=4.5&&lo<=31.5)return "nord";
  if(lo>-10.5&&lo<4.4&&la>35.9&&la<43.9&&!(la>42.45&&lo>-1.8)&&!(lo>-2&&la<37.5))return "iber";
  if(lo<11.2&&la<37.4&&lo>-2)return "me";
  if(lo>8.5&&lo<9.6&&la>41.35&&la<43.1)return "west";
  const balkSide=lo>18.6||lo>13.9+(45.7-la)*1.05;
  if(la>35.7&&lo<=18.6&&!balkSide&&lo>=(la<44.2?7.55:6.6)&&(la<45.7||(la<46.7&&lo>=6.8&&lo<=13.75&&!(lo<10.5&&la>45.85))))return "ital";
  if(la>=42.3&&la<61&&lo>-11&&lo<westLim(la))return "west";
  if(la<=54.6&&lo>=5.8){
    let ok=false;
    if(lo<=15&&la>=45.4)ok=true;
    else if(lo<=17&&la>=46.55)ok=true;
    else if(lo<=19&&la>=45.85)ok=true;
    else if(lo<=22.9&&la>=46.15)ok=true;
    if(la>=48.6&&la<51.5&&lo>23.1)ok=false;
    if(la>=51.5&&lo>23.5)ok=false;
    if(la>=48.6&&la<51.5&&lo<=23.1)ok=true;
    if(la>=51.5&&lo<=23.5)ok=true;
    if(ok)return "cent";
  }
  const anat=(lo>=26.6&&la<40.95)||(lo>=29.2&&la<41.6);
  const rhodes=lo>27.6&&lo<28.4&&la>35.8&&la<36.5;
  if(la>=34.8&&la<48.4&&lo>=13.3&&lo<=30.2&&(!anat||rhodes))return "balk";
  if(anat)return "me";
  if(la>=44&&lo<=60&&lo>=19.5)return "east";
  return "me";
}
const ERA_N=["古代","中世","近世","近代","現代"];
const eraIdx=y=>y<476?0:y<1453?1:y<1789?2:y<1914?3:4;
const ERA_R=[[-3000,475],[476,1452],[1453,1788],[1789,1913],[1914,2026]];

/* ---- ジャンル ---- */
const GEN=[
 {k:"know",n:"一問一答（政治・社会）",g:"歴史",c:"var(--seal)"},
 {k:"cult",n:"一問一答（文化・宗教）",g:"歴史",c:"var(--c-cul)"},
 {k:"who",n:"人物",g:"歴史",c:"var(--c-soc)"},
 {k:"ev_place",n:"出来事の場所",g:"歴史",tap:1,c:"var(--c-pol)"},
 {k:"ev_year",n:"出来事の年代",g:"歴史",c:"var(--c-pol)"},
 {k:"ev_order",n:"年代の並べ替え",g:"歴史",c:"var(--c-pol)"},
 {k:"bat",n:"戦い",g:"歴史",tap:1,c:"var(--c-war)"},
 {k:"cap",n:"首都の移り変わり",g:"歴史",tap:1,c:"var(--seal)"},
 {k:"city_old",n:"都市の旧名",g:"歴史",c:"var(--seal)"},
 {k:"state",n:"国家・勢力の領域",g:"歴史",tap:1,c:"var(--c-dip)"},
 {k:"era_map",n:"勢力図の年代当て",g:"歴史",c:"var(--c-dip)"},
 {k:"route",n:"遠征・移動・交易路",g:"歴史",c:"var(--c-soc)"},
 {k:"m_city",n:"現代の都市",g:"地理",tap:1,c:"var(--c-cul)"},
 {k:"m_region",n:"地方・地域名",g:"地理",tap:1,c:"var(--c-cul)"},
 {k:"m_terr",n:"山・川・海・島",g:"地理",tap:1,c:"var(--c-cul)"},
 {k:"m_country",n:"現代の国と首都",g:"地理",tap:1,c:"var(--c-cul)"},
 {k:"essay",n:"論述",g:"論述",c:"var(--ink-2)"}
];
const GK=Object.fromEntries(GEN.map(g=>[g.k,g]));
const DN=["入門","標準","難関","超難関"];
const DNOTE=["有名どころ中心。選択肢は時代も場所もかけ離れています。地図タップの判定もゆるめ。",
 "教科書レベル。選択肢は同じ地域から出ます。",
 "選択肢が時代・場所ともに近く、年代のヒントも消えます。タップ判定はおよそ100〜170km。",
 "となり合う国・都市・年代だけで選択肢をつくります。マイナーな地名も出題。タップ判定は数十km。全問正解で「欧州地理マスター」。"];
const LV=[{1:3,2:1},{1:1,2:3,3:1},{2:1,3:3,4:1},{3:1,4:3}];
const DEF={reg:EUROPE.slice(),era:[0,1,2,3,4],gen:["know","cult","who","ev_place","bat","state","m_city","m_terr","m_region"],mode:"mix",d:1,n:20,t:0};
let cfg=Object.assign({},DEF,store.get("qz-cfg-v1",{}));
cfg.reg=cfg.reg.filter(k=>RG[k]);cfg.gen=cfg.gen.filter(k=>GK[k]);
/* 前からの設定を使っている人にも、新しいジャンルを一度だけ加える */
if(!store.get("qz-know-v1",0)){["know","cult","who"].forEach(k=>{if(!cfg.gen.includes(k))cfg.gen.push(k);});store.set("qz-know-v1",1);store.set("qz-cfg-v1",cfg);}
if(!cfg.reg.length)cfg.reg=EUROPE.slice();if(!cfg.gen.length)cfg.gen=DEF.gen.slice();

/* ---- 出題データの絞り込み ---- */
const inReg=(lo,la)=>cfg.reg.includes(regionOf(lo,la));
const inEra=y=>cfg.era.includes(eraIdx(y));
const CS_YEARS=[1890,1900,1910,1914,1920,1925,1930,1938,1942,1946,1950,1960,1970,1980,1990,1995,2000,2010,2019];
function mapYears(){const ys=SNAP_YEARS.filter(y=>y>=-3000&&y<1886).concat(CS_YEARS);return [...new Set(ys)].filter(inEra).sort((a,b)=>a-b);}
function lvW(l){return LV[cfg.d][l]||0;}
function wpick(arr,wf){let s=0;const w=arr.map(x=>{const v=wf(x);s+=v;return v;});if(s<=0)return null;let r=rnd()*s;for(let i=0;i<arr.length;i++){r-=w[i];if(r<=0)return arr[i];}return arr[arr.length-1];}
const P_={};
const whoY=p=>Math.min(p[2],Math.round((p[1]+p[2])/2+8))||1;
const KW=[{1:4,2:1},{1:2,2:3,3:1},{1:1,2:4,3:4},{2:3,3:5}],kwW=k=>KW[cfg.d][k[1]]||0,knowOf=c=>P_.know.filter(k=>k[4]===c&&kwW(k));
function pools(){
  P_.ev=EV.filter(e=>inReg(e.lon,e.lat)&&inEra(e.y));
  P_.bat=BATTLES.filter(b=>inReg(b[2],b[3])&&inEra(b[0]));
  P_.cap=CAPITALS.filter(c=>{const a=Math.max(c[1],-3000),b=Math.min(c[2],2026);if(a>=b||!inReg(c[4],c[5]))return false;return cfg.era.some(i=>ERA_R[i][0]<b&&ERA_R[i][1]>=a);});
  P_.city=CITIES.filter(c=>new Set(c[0].map(e=>e[2])).size>1&&inReg(c[1],c[2])&&c[0].some(e=>{const a=Math.max(e[0],-3000),b=Math.min(e[1],2026);return a<b&&inEra(Math.round((a+b)/2));}));
  P_.know=QZ_KNOW.filter(k=>inReg(k[2],k[3])&&inEra(k[0]));
  P_.who=PEOPLE.filter(p=>!p.ww&&inReg(p[3],p[4])&&inEra(whoY(p)));
  P_.yrs=mapYears();
  P_.route=[...MOVES.map(m=>({m,mv:1,y:m.ty,pts:m.p.filter(Boolean)})),...TRADE.map(t=>({m:t,mv:0,y:Math.round((Math.max(t.fy,-3000)+Math.min(t.ty,2026))/2),pts:t.p.filter(Boolean)}))].filter(r=>inEra(r.y)&&r.pts.some(p=>inReg(p[0],p[1])));
  P_.mc=QZ_CITY.filter(c=>inReg(c[3],c[2]));
  P_.mr=QZ_REGION.filter(c=>inReg(c[2],c[1]));
  P_.mt=QZ_TERR.filter(c=>inReg(c[3],c[2]));
  P_.cc=QZ_CITY.filter(c=>c[6]&&inReg(c[3],c[2]));
  P_.es=QZ_ESSAY.filter(e=>{if(!cfg.era.includes(ERA_N.indexOf(e.era)))return false;const b=e.box;for(let i=0;i<=4;i++)for(let j=0;j<=4;j++)if(inReg(b[0]+(b[2]-b[0])*i/4,b[1]+(b[3]-b[1])*j/4))return true;return false;});
}
const lvCount=a=>a.filter(c=>lvW(c[4]??c.lvl)>0).length;
function poolCount(){pools();const c={know:knowOf("h").length,cult:knowOf("c").length,who:P_.who.length>=4?P_.who.length*2:0,ev_place:P_.ev.length,ev_year:P_.ev.length,ev_order:P_.ev.length>=4?P_.ev.length*3:0,bat:P_.bat.length*2,cap:P_.cap.length*2,city_old:P_.city.length*2,state:P_.yrs.length*15,era_map:P_.yrs.length>=4?P_.yrs.length:0,route:P_.route.length,m_city:lvCount(P_.mc)*(cfg.mode==="mc"?1:2),m_region:lvCount(P_.mr)*(cfg.mode==="mc"?1:2),m_terr:lvCount(P_.mt)*(cfg.mode==="mc"?1:2),m_country:P_.cc.length*3,essay:P_.es.filter(e=>e.lvl<=cfg.d+2).length};
  let s=0;cfg.gen.forEach(k=>s+=c[k]||0);return {s,c};}

/* ---- 選択肢づくり：難易度で「近さ」を変える ---- */
function distract(keyT,pool,keyOf,distOf,n=3){
  const seen=new Set([keyT]),c=[];
  pool.forEach(p=>{const k=keyOf(p);if(!k||seen.has(k))return;seen.add(k);c.push([distOf(p),p,k]);});
  if(c.length<n)return null;
  c.sort((a,b)=>a[0]-b[0]);const L=c.length,D=cfg.d;
  let band=D===3?c.slice(0,Math.max(n,4)):D===2?c.slice(0,Math.max(n,8)):D===1?c.slice(0,Math.max(n,Math.ceil(L*0.45))):c.slice(Math.floor(L*0.4));
  if(band.length<n)band=c;
  return shuffle(band).slice(0,n).map(x=>x[1]);
}
function mc(correct,others){const all=shuffle([correct,...others]);return {choices:all,ans:all.indexOf(correct)};}

/* ---- 地図の操作 ---- */
const SG=world.firstChild;
const QG=el("g",{class:"qz-hl"},SG);
const QO=el("g",{id:"qzo"},svg);
function setYear(y){y=Math.max(-3000,Math.min(2026,Math.round(y)));if(y===0)y=1;pinY=y;setP(y2p(y));sel=null;update();}
function visRect(){const mob=mobileMQ.matches;let h=H;if(mob&&QZ.on){const r=qp.getBoundingClientRect(),w=wrap.getBoundingClientRect();h=Math.max(160,Math.min(H,r.top-w.top));}return {x:0,y:0,w:W,h};}
let qRaf=0;
function anim(K1,TX1,TY1){cancelAnimationFrame(qRaf);cancelAnimationFrame(flyRaf);
  const K0=K,c0=[(W/2-TX)/K,(H/2-TY)/K],c1=[(W/2-TX1)/K1,(H/2-TY1)/K1],t0=performance.now(),dur=reduceMo()?1:700;
  const st=t=>{const k=Math.min(1,(t-t0)/dur),q=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;K=K0*Math.pow(K1/K0,q);
    TX=W/2-(c0[0]+(c1[0]-c0[0])*q)*K;TY=H/2-(c0[1]+(c1[1]-c0[1])*q)*K;applyView();if(k<1)qRaf=requestAnimationFrame(st);};
  qRaf=requestAnimationFrame(st);}
function flyBox(cx,cy,w,h,m,jit){const v=visRect();w=Math.max(w,30);h=Math.max(h,30);
  const k=Math.max(KFIT*0.3,Math.min(KFIT*30,Math.min(v.w/(w/100*m),v.h/(h/100*m))));
  let ox=0,oy=0;if(jit){ox=(rnd()-.5)*v.w*jit;oy=(rnd()-.5)*v.h*jit;}
  anim(k,v.x+v.w/2+ox-cx/100*k,v.y+v.h/2+oy-cy/100*k);}
function spanDeg(km,la){return km/(111.32*Math.cos(la*RAD));}
function flyPt(lo,la,km,jit){const p=prj(lo,la),d=spanDeg(km,la)*100;flyBox(p[0],p[1],d,d,1,jit);}
function flyLL(lo0,la0,lo1,la1,m){const a=prj(lo0,la1),b=prj(lo1,la0);flyBox((a[0]+b[0])/2,(a[1]+b[1])/2,b[0]-a[0],b[1]-a[1],m||1.15);}
function screenToLL(cx,cy){const r=wrap.getBoundingClientRect();const wx=(cx-r.left-TX)/K*100,wy=(cy-r.top-TY)/K*100;return {lon:wx/100,lat:(2*Math.atan(Math.exp(-wy/100*RAD))-Math.PI/2)/RAD,wx,wy};}
function pxPerKm(la){return K/(111.32*Math.cos(la*RAD));}
function drawOverlay(){
  QO.innerHTML="";const q=QZ.q;if(!q||!QZ.on)return;const S=(lo,la)=>toScreen(lo,la);
  const rv=QZ.revealed;
  if(q.route){q.route.segs.forEach(sg=>{const pts=sg.map(p=>S(p[0],p[1]));const d=smoothPath(pts);el("path",{d,class:"rt-h"},QO);el("path",{d,class:"rt "+(q.route.k||"")},QO);});
    if(q.route.arrow){const sg=q.route.segs[q.route.segs.length-1];const pts=sg.map(p=>S(p[0],p[1]));const a=pts[pts.length-1];let b=pts[pts.length-2];for(let j=pts.length-2;j>=0;j--){b=pts[j];if(Math.hypot(a[0]-b[0],a[1]-b[1])>6)break;}
      const ang=Math.atan2(a[1]-b[1],a[0]-b[0])*180/Math.PI;el("path",{d:"M8 0L-8 -7L-4 0L-8 7Z",class:"ah",transform:`translate(${a[0].toFixed(1)},${a[1].toFixed(1)}) rotate(${ang.toFixed(1)})`},QO);}}
  if(q.circle){const c=q.circle,[x,y]=S(c.lon,c.lat);el("circle",{cx:x,cy:y,r:Math.max(18,c.r*pxPerKm(c.lat)),class:"cir"},QO);}
  const placed=[];(q.marks||[]).concat(rv&&q.revealMark?[q.revealMark]:[]).forEach(m=>{let[x,y]=S(m.lon,m.lat);
    if(m.lab){let k=0;while(k<6&&placed.some(p=>Math.hypot(p[0]-x,p[1]-y)<26)){x+=24;k++;}placed.push([x,y]);}
    if(m.lab){el("circle",{cx:x,cy:y,r:13,class:"lbx"},QO);const t=el("text",{x,y:y+4.5,class:"lbt"},QO);t.textContent=m.lab;}
    else if(m.star){el("path",{d:STAR,transform:`translate(${x},${y}) scale(1.7)`,class:"pt"},QO);}
    else{if(!rv)el("circle",{cx:x,cy:y,r:7,class:"ring"},QO);el("circle",{cx:x,cy:y,r:7,class:"pt"},QO);}
    if(rv&&m.name){const t=el("text",{x,y:y-(m.lab?20:15),class:"tag"},QO);t.textContent=m.name;}});
  if(q.kind==="tap"){
    const tp=QZ.tapLL;
    if(rv&&q.tap.lon!=null){const[x,y]=S(q.tap.lon,q.tap.lat);
      if(tp){const[a,b]=S(tp.lon,tp.lat);el("path",{d:`M${a} ${b}L${x} ${y}`,class:"tapl"},QO);}
      el("circle",{cx:x,cy:y,r:Math.max(6,(q.tap.tol+(q.tap.r||0))*pxPerKm(q.tap.lat)),class:"tol"},QO);
      el("circle",{cx:x,cy:y,r:7.5,class:"ans"},QO);const t=el("text",{x,y:y-15,class:"tag ok"},QO);t.textContent=q.tap.name;}
    if(tp){const[a,b]=S(tp.lon,tp.lat);el("circle",{cx:a,cy:b,r:8,class:"tap"},QO);}
  }
}
const _applyView=applyView;
applyView=function(){_applyView();if(QZ.on)drawOverlay();};
const _tapTerritory=tapTerritory;
tapTerritory=function(cx,cy){if(QZ.on){if(QZ.q&&QZ.q.kind==="tap"&&!QZ.revealed)onTap(cx,cy);return true;}return _tapTerritory(cx,cy);};
function setHL(ds,mode){QG.innerHTML="";QG.setAttribute("class","qz-hl"+(mode?" "+mode:""));(ds||[]).forEach(d=>el("path",{d,"vector-effect":"non-scaling-stroke","fill-rule":"evenodd"},QG));}

/* 地図上の国・勢力を集める（その年に描かれているもの） */
function collectStates(y){
  const m=new Map(),groups=[G.cs];
  if(MAPGL.on){MAPGL.items().forEach(it=>{const n=cleanName(it.n);if(!n||it.lg)return;const b=MAPGL.bbox(it);if(!(b.width>0&&b.height>0))return;
      let o=m.get(n);if(!o){o={n,sov:cleanName(it.sov),people:it.st==="ppl",dep:it.st==="dep",os:[],get ds(){return this._d||(this._d=[MAPGL.polisPath(this.n)||MAPGL.path(this.os)]);},x0:1e9,y0:1e9,x1:-1e9,y1:-1e9,a:0,big:0,bx:0,by:0};m.set(n,o);}
      o.os.push(it.o);o.x0=Math.min(o.x0,b.x);o.y0=Math.min(o.y0,b.y);o.x1=Math.max(o.x1,b.x+b.width);o.y1=Math.max(o.y1,b.y+b.height);const a=b.width*b.height;o.a+=a;if(a>o.big){o.big=a;o.bx=b.x+b.width/2;o.by=b.y+b.height/2;}});
    return [...m.values()].map(o=>{o.lon=o.bx/100;o.lat=(2*Math.atan(Math.exp(-o.by/100*RAD))-Math.PI/2)/RAD;return o;});}
  groups.forEach(g=>g.querySelectorAll("path").forEach(p=>{const t=p._t;if(!t)return;const n=cleanName(t.n);if(!n||!p.getAttribute("d"))return;
    let b;try{b=p.getBBox();}catch(_){return;}if(!b.width||!b.height)return;
    let o=m.get(n);if(!o){o={n,sov:cleanName(t.sov),people:!!t.people,dep:t.st==="dep",ds:[],x0:1e9,y0:1e9,x1:-1e9,y1:-1e9,a:0,big:0,bx:0,by:0};m.set(n,o);}
    o.ds.push(p.getAttribute("d"));o.x0=Math.min(o.x0,b.x);o.y0=Math.min(o.y0,b.y);o.x1=Math.max(o.x1,b.x+b.width);o.y1=Math.max(o.y1,b.y+b.height);
    const a=b.width*b.height;o.a+=a;if(a>o.big){o.big=a;o.bx=b.x+b.width/2;o.by=b.y+b.height/2;}}));
  return [...m.values()].map(o=>Object.assign(o,{lon:o.bx/100,lat:(2*Math.atan(Math.exp(-o.by/100*RAD))-Math.PI/2)/RAD}));
}
function yearsNote(n,y){const r=stateYears(n,y);if(!r)return "";const f=v=>v==null?"":fmtYear(Math.floor(v));let s="";if(r.fy!=null||r.ty!=null)s=`存続：${r.fy==null?"":f(r.fy)}〜${r.ty==null?"現在":f(r.ty)}`;if(r.note)s+=(s?"。":"")+r.note;return s;}

/* ---- 各ジャンルの問題づくり ---- */
const SPAN=[2800,2000,1400,1000];
const TOL=[420,260,150,80];
const tapOK=g=>GK[g].tap&&(cfg.mode==="tap"||(cfg.mode==="mix"&&rnd()<0.45));
const used=new Set();
function fresh(arr,keyf){const a=arr.filter(x=>!used.has(keyf(x)));return a.length?a:arr;}
function cen(y){return century(y);}
const G_={};
const knowQ=c=>{const all=knowOf(c),pool=all.filter(k=>!used.has("q"+k[5]));if(!pool.length)return null;const k=wpick(pool,kwW),D=cfg.d;
  return {key:"q"+k[5],kind:"mc",prompt:k[5],...mc(k[6],k[7]),year:k[0],view:{lon:k[2],lat:k[3],span:SPAN[Math.min(D,1)]},marks:[{lon:k[2],lat:k[3]}],ex:`<b>${H_(k[6])}</b><br>${H_(k[8])}`};};
G_.know=()=>knowQ("h");G_.cult=()=>knowQ("c");
G_.who=()=>{const pool=P_.who.filter(p=>!used.has("p"+p[0]));if(!pool.length)return null;const p=pick(pool),D=cfg.d,y=whoY(p);
  const o=distract(p[0],(D===0?PEOPLE:P_.who).filter(x=>!x.ww),x=>x[0],x=>Math.abs(whoY(x)-y)+kmDist(x[3],x[4],p[3],p[4])*0.12);if(!o)return null;
  const bare=n=>n.replace(/（.*?）|[0-9０-９]+世|大王|大帝|女王|王$/g,""),leak=p[5].includes(bare(p[0]));
  const life=`${fmtYear(p[1])}〜${p[2]>=2026?"現在":fmtYear(p[2])}`,ex=`<b>${H_(p[0])}</b>（${life}）<br>${H_(p[5])}`,view={lon:p[3],lat:p[4],span:SPAN[Math.min(D,1)]};
  if(leak||rnd()<.3){if(o.some(x=>x[5].includes(bare(x[0]))))return null;return {key:"p"+p[0],kind:"mc",prompt:`「${p[0]}」の説明として正しいものは？`,...mc(p[5],o.map(x=>x[5])),year:y,view,marks:[{lon:p[3],lat:p[4]}],ex};}
  return {key:"p"+p[0],kind:"mc",prompt:`この人物はだれ？ ${D<2?`（${cen(y)}ごろ）`:""}`,sub:`<p class="qz-who">${H_(p[5])}</p>`,...mc(p[0],o.map(x=>x[0])),year:y,view,marks:[{lon:p[3],lat:p[4],name:p[0]}],ex};};
G_.ev_place=()=>{const pool=fresh(P_.ev,e=>"e"+e.id);if(!pool.length)return null;const e=pick(pool),D=cfg.d;
  const ex=`<b>${H_(e.t)}</b>（${H_(evDate(e))}・${H_(e.pl)}）<br>${H_(e.d)}`;
  if(tapOK("ev_place"))return {key:"e"+e.id,kind:"tap",prompt:`「${e.t}」${D<3?`（${evDate(e)}）`:""}の舞台はどこ？ 地図をタップ`,year:e.y,view:{reg:1,lon:e.lon,lat:e.lat},tap:{lon:e.lon,lat:e.lat,tol:TOL[D]*1.1,name:e.pl},ex};
  const src=(D===0?EV:P_.ev).filter(x=>x.key!==e.key);
  const o=distract(e.t,src,x=>x.t,x=>Math.abs(x.y-e.y)+kmDist(x.lon,x.lat,e.lon,e.lat)*0.25);if(!o)return null;
  return {key:"e"+e.id,kind:"mc",prompt:(D<2?`${cen(e.y)}、`:"")+"赤い印の場所で起きた出来事は？",...mc(e.t,o.map(x=>x.t)),year:e.y,view:{lon:e.lon,lat:e.lat,span:SPAN[D]},marks:[{lon:e.lon,lat:e.lat,name:e.pl}],ex};};
G_.ev_year=()=>{const pool=fresh(P_.ev,e=>"y"+e.id);if(!pool.length)return null;const e=pick(pool),D=cfg.d;
  let cor,opts=[];
  if(D===0){cor=cen(e.y);const set=new Set([cor]);for(let t=0;t<40&&opts.length<3;t++){const v=cen(e.y+(Math.floor(rnd()*4)+1)*100*(rnd()<.5?-1:1));if(!set.has(v)){set.add(v);opts.push(v);}}}
  else{const R=[[20,160],[6,50],[1,14]][D-1];cor=fmtYear(e.y);const set=new Set([e.y]);
    for(let t=0;t<80&&opts.length<3;t++){let v=e.y+(R[0]+Math.floor(rnd()*(R[1]-R[0]+1)))*(rnd()<.5?-1:1);if(e.y<-500&&D<3)v=Math.round(v/5)*5;if(v===0||v>2026||set.has(v))continue;if([...set].some(s=>Math.abs(s-v)<(D===3?1:R[0]/2)))continue;set.add(v);opts.push(fmtYear(v));}}
  if(opts.length<3)return null;
  return {key:"y"+e.id,kind:"mc",prompt:`「${e.t}」が起きたのは${D===0?"何世紀":"いつ"}？`,...mc(cor,opts),year:e.y,view:{lon:e.lon,lat:e.lat,span:SPAN[Math.min(D,1)]},marks:[{lon:e.lon,lat:e.lat,name:e.pl}],
    ex:`<b>${H_(e.t)}</b>は<b>${H_(evDate(e))}</b>（${H_(e.pl)}）<br>${H_(e.d)}`};};
G_.ev_order=()=>{const D=cfg.d,gap=[120,40,12,3][D],span=[1e9,700,220,70][D];const P=P_.ev;if(P.length<4)return null;
  for(let t=0;t<60;t++){const a=pick(P);const c=shuffle(P.filter(x=>Math.abs(x.y-a.y)<=span&&x.key!==a.key));const s=[a];
    for(const x of c){if(s.length>=4)break;if(s.every(z=>Math.abs(z.y-x.y)>=gap&&z.key!==x.key&&z.t!==x.t))s.push(x);}
    if(s.length<4)continue;
    const L="ABCD",items=shuffle(s);const order=items.slice().sort((p,q)=>p.y-q.y).map(x=>L[items.indexOf(x)]);
    const cor=order.join(" → "),perms=new Set([cor]),opts=[];
    if(D>=2){for(let i=0;i<3;i++){const o=order.slice();[o[i],o[i+1]]=[o[i+1],o[i]];const v=o.join(" → ");if(!perms.has(v)){perms.add(v);opts.push(v);}}}
    for(let k=0;k<50&&opts.length<3;k++){const v=shuffle(order).join(" → ");if(!perms.has(v)){perms.add(v);opts.push(v);}}
    const lo=items.map(x=>x.lon),la=items.map(x=>x.lat);
    return {key:"o"+items.map(x=>x.id).sort().join("-"),kind:"mc",prompt:"次の出来事を、古いものから順に並べると？",
      sub:`<ol>${items.map((x,i)=>`<li><i>${L[i]}</i>${H_(x.t)}</li>`).join("")}</ol>`,...mc(cor,opts),
      year:Math.max(...items.map(x=>x.y)),view:{box:[Math.min(...lo),Math.min(...la),Math.max(...lo),Math.max(...la)]},marks:items.map((x,i)=>({lon:x.lon,lat:x.lat,lab:L[i]})),
      ex:items.slice().sort((p,q)=>p.y-q.y).map(x=>`${L[items.indexOf(x)]}：<b>${H_(evDate(x))}</b> ${H_(x.t)}`).join("<br>")};}
  return null;};
G_.bat=()=>{const pool=fresh(P_.bat,b=>"b"+b[1]);if(!pool.length)return null;const b=pick(pool),D=cfg.d;
  const ex=`<b>${H_(b[1])}</b>（${fmtYear(b[0])}）<br>${b[4]==="引き分け"?"引き分け":`勝：${H_(b[4])}　敗：${H_(b[5])}`}<br>${H_(b[6]||"")}`;
  if(tapOK("bat"))return {key:"b"+b[1],kind:"tap",prompt:`「${b[1]}」${D<3?`（${fmtYear(b[0])}）`:""}の戦場はどこ？ 地図をタップ`,year:b[0],view:{reg:1,lon:b[2],lat:b[3]},tap:{lon:b[2],lat:b[3],tol:TOL[D]*1.1,name:b[1]},ex};
  if(b[4]!=="引き分け"&&b[5]&&rnd()<0.45){const near=(D===0?BATTLES:P_.bat).filter(x=>x!==b).sort((p,q)=>Math.abs(p[0]-b[0])-Math.abs(q[0]-b[0]));
    const cand=[];near.forEach(x=>[x[4],x[5]].forEach(s=>{if(s&&s!=="引き分け"&&s!==b[4]&&s!==b[5]&&!cand.includes(s))cand.push(s);}));
    const top=D>=2?cand.slice(0,6):D===1?cand.slice(0,20):cand;if(top.length<2)return null;
    return {key:"w"+b[1],kind:"mc",prompt:`「${b[1]}」（${fmtYear(b[0])}）で勝ったのは？`,...mc(b[4],[b[5],...shuffle(top).slice(0,2)]),year:b[0],view:{lon:b[2],lat:b[3],span:SPAN[D]},marks:[{lon:b[2],lat:b[3],name:b[1]}],ex};}
  const o=distract(b[1],D===0?BATTLES:P_.bat,x=>x[1],x=>Math.abs(x[0]-b[0])+kmDist(x[2],x[3],b[2],b[3])*0.25);if(!o)return null;
  return {key:"b"+b[1],kind:"mc",prompt:(D<2?`${cen(b[0])}、`:"")+"赤い印の場所で行われた戦いは？",...mc(b[1],o.map(x=>x[1])),year:b[0],view:{lon:b[2],lat:b[3],span:SPAN[D]},marks:[{lon:b[2],lat:b[3],name:b[1]}],ex};};
function capYear(c){const a=Math.max(c[1],-3000),b=Math.min(c[2],2026)-1;for(let t=0;t<12;t++){let y=Math.round(a+rnd()*(b-a));if(y===0)y=1;if(inEra(y))return y;}return null;}
G_.cap=()=>{const pool=fresh(P_.cap,c=>"c"+c[0]+c[3]);if(!pool.length)return null;const c=pick(pool),D=cfg.d,Y=capYear(c);if(Y==null)return null;
  const hist=CAPITALS.filter(r=>r[0]===c[0]).map(r=>`${H_(r[3])}（${fmtYear(Math.max(r[1],-3000))}〜${r[2]>=2026?"現在":fmtYear(r[2])}）`).join("／");
  const ex=`<b>${H_(c[0])}</b>の首都：<b>${H_(c[3])}</b><br><small>${hist}</small>`;
  const win=[300,150,80,40][D];
  if(tapOK("cap"))return {key:"c"+c[0]+c[3],kind:"tap",prompt:`${fmtYear(Y)}ごろの「${c[0]}」の首都はどこ？ 地図をタップ`,year:Y,view:{reg:1,lon:c[4],lat:c[5]},tap:{lon:c[4],lat:c[5],tol:TOL[D],name:c[3]},ex};
  if(rnd()<0.5){
    const src=CAPITALS.filter(r=>r[0]!==c[0]&&r[3]!==c[3]&&(D===0||(Y>=r[1]-win&&Y<r[2]+win)));
    const o=distract(c[0],src,r=>r[0],r=>kmDist(r[4],r[5],c[4],c[5]));if(!o)return null;
    return {key:"c"+c[0]+c[3],kind:"mc",prompt:`${fmtYear(Y)}ごろ、★の都市を首都としていた国・王朝は？`,...mc(c[0],o.map(r=>r[0])),year:Y,view:{lon:c[4],lat:c[5],span:SPAN[D]},marks:[{lon:c[4],lat:c[5],star:1,name:c[3]}],ex};}
  const own=D>=1?[...new Set(CAPITALS.filter(r=>r[0]===c[0]&&r[3]!==c[3]).map(r=>r[3]))]:[];
  const rest=distract(c[3],CAPITALS.filter(r=>r[3]!==c[3]&&!own.includes(r[3])),r=>r[3],r=>kmDist(r[4],r[5],c[4],c[5])+Math.abs(r[1]-Y)*0.3,3);if(!rest)return null;
  const opts=shuffle(own).slice(0,D>=2?2:1).concat(rest.map(r=>r[3])).filter((v,i,a)=>a.indexOf(v)===i).slice(0,3);if(opts.length<3)return null;
  return {key:"k"+c[0]+c[3],kind:"mc",prompt:`${fmtYear(Y)}ごろの「${c[0]}」の首都は？`,...mc(c[3],opts),year:Y,view:{lon:c[4],lat:c[5],span:SPAN[0]*1.2},marks:D===0?[{lon:c[4],lat:c[5],star:1,name:c[3]}]:[],revealMark:{lon:c[4],lat:c[5],name:c[3]},ex};};
G_.city_old=()=>{const pool=fresh(P_.city,c=>"n"+c[1]+c[2]);if(!pool.length)return null;const c=pick(pool),D=cfg.d;
  const ents=shuffle(c[0].filter(e=>{const a=Math.max(e[0],-3000),b=Math.min(e[1],2026);return a<b&&inEra(Math.round((a+b)/2));}));if(!ents.length)return null;
  const e=ents[0],a=Math.max(e[0],-3000),b=Math.min(e[1],2026);let Y=Math.round(a+(b-a)*(0.25+rnd()*0.5));if(Y===0)Y=1;
  const own=[...new Set(c[0].map(x=>x[2]))].filter(n=>n!==e[2]);
  const oth=CITIES.filter(x=>x!==c).map(x=>{const n=x[0].find(z=>Y>=z[0]&&Y<z[1]);return n?{n:n[2],lo:x[1],la:x[2]}:null;}).filter(Boolean);
  const r=distract(e[2],oth.filter(x=>!own.includes(x.n)),x=>x.n,x=>kmDist(x.lo,x.la,c[1],c[2]),3);if(!r)return null;
  const opts=(D>=1?shuffle(own).slice(0,D>=2?2:1):[]).concat(r.map(x=>x.n)).filter((v,i,a)=>a.indexOf(v)===i).slice(0,3);if(opts.length<3)return null;
  const hist=c[0].map(z=>`${H_(z[2])}（${z[0]<=-3000?"":fmtYear(z[0])}〜${z[1]>=2026?"現在":fmtYear(z[1])}）`).join(" → ");
  return {key:"n"+c[1]+c[2],kind:"mc",prompt:`${fmtYear(Y)}ごろ、赤い印の都市は何と呼ばれていた？`,...mc(e[2],opts),year:Y,view:{lon:c[1],lat:c[2],span:SPAN[D]},marks:[{lon:c[1],lat:c[2],name:e[2]}],ex:`呼び名の移り変わり：<br>${hist}`};};
function stateQ(Y,label,isModern){
  setYear(Y);const D=cfg.d;
  const minW=[260,160,90,60][D];
  let all=collectStates(Y).filter(o=>!o.people);
  const cand=all.filter(o=>Math.max(o.x1-o.x0,o.y1-o.y0)>=minW&&inReg(o.lon,o.lat)&&!used.has("s"+Y+o.n));
  if(!cand.length)return null;
  const big=D===0?cand.filter(o=>o.a>=Math.max(...cand.map(z=>z.a))*0.04):cand;
  const t=pick(big.length?big:cand);
  const note=isModern?"":yearsNote(t.n,Y);
  const ex=`<b>${H_(t.n)}</b>${t.sov&&t.sov!==t.n?`（${H_(t.sov)}の支配下）`:""}${note?`<br><small>${H_(note)}</small>`:""}`;
  const box={cx:(t.x0+t.x1)/2,cy:(t.y0+t.y1)/2,w:t.x1-t.x0,h:t.y1-t.y0};
  if(tapOK(isModern?"m_country":"state"))return {key:"s"+Y+t.n,kind:"tap",prompt:isModern?`「${t.n}」の国土をタップ`:`${fmtYear(Y)}の「${t.n}」の領域をタップ`,year:Y,view:{reg:1,lon:t.lon,lat:t.lat},hl:t.ds,tap:{inside:1,lon:t.lon,lat:t.lat,tol:0,name:t.n},ex};
  const others=all.filter(o=>o.n!==t.n);
  const o=distract(t.n,D===0?others.filter(z=>z.a>t.a*0.05):others,z=>z.n,z=>kmDist(z.lon,z.lat,t.lon,t.lat));if(!o)return null;
  return {key:"s"+Y+t.n,kind:"mc",prompt:label,...mc(t.n,o.map(z=>z.n)),year:Y,view:{wbox:box,m:[1.6,2.2,2.8,3.2][D]},hl:t.ds,ex};
}
G_.state=()=>{const ys=P_.yrs.filter(y=>y>=1886||!ovsFor(y).length);if(!ys.length)return null;for(let k=0;k<4;k++){const Y=pick(ys);const q=stateQ(Y,`${fmtYear(Y)}、色をつけた範囲の国・勢力は？`,false);if(q)return q;}return null;};
G_.era_map=()=>{const ys=P_.yrs,D=cfg.d;if(ys.length<4)return null;const Y=pick(ys);const gapF=y=>y>=1886?[30,12,6,3][D]:[300,100,40,15][D];
  const c=ys.filter(y=>y!==Y).sort((a,b)=>Math.abs(a-Y)-Math.abs(b-Y));const opts=[];
  const band=D>=2?c.slice(0,8):D===1?c.slice(0,16):c.slice(Math.floor(c.length*0.3));
  for(const y of shuffle(band.length>=3?band:c)){if(opts.length>=3)break;if([Y,...opts].every(z=>Math.abs(z-y)>=gapF(Math.min(z,y))))opts.push(y);}
  if(opts.length<3)return null;
  setYear(Y);const st=collectStates(Y).filter(o=>!o.people).sort((a,b)=>b.a-a.a);
  const regs=cfg.reg.map(k=>RGBOX[k]);const box=[Math.min(...regs.map(b=>b[0])),Math.min(...regs.map(b=>b[1])),Math.max(...regs.map(b=>b[2])),Math.max(...regs.map(b=>b[3]))];
  const vis=st.filter(o=>o.lon>=box[0]&&o.lon<=box[2]&&o.lat>=box[1]&&o.lat<=box[3]).slice(0,6).map(o=>o.n);
  const f=y=>fmtYear(y)+(y<1886?"ごろ":"");
  return {key:"m"+Y,kind:"mc",prompt:"国名を伏せた勢力図です。何年ごろの地図？",...mc(f(Y),opts.map(f)),year:Y,view:{box},ex:`正解は<b>${f(Y)}</b>。<br><small>この地図のおもな国・勢力：${vis.map(H_).join("、")}</small>`};};
G_.route=()=>{const pool=fresh(P_.route,r=>"r"+r.m.n);if(!pool.length)return null;const r=pick(pool),D=cfg.d,m=r.m;
  const mid=r.pts[Math.floor(r.pts.length/2)];
  const src=P_.route.concat(D===0?[]:[]).filter(x=>x.mv===r.mv&&(x.mv?x.m.k===m.k||D<2:true));
  const all=(src.length>=4?src:P_.route.filter(x=>x.mv===r.mv));
  const o=distract(m.n,all,x=>x.m.n,x=>{const q=x.pts[Math.floor(x.pts.length/2)];return Math.abs(x.y-r.y)+kmDist(q[0],q[1],mid[0],mid[1])*0.2;});if(!o)return null;
  const segs=[];let cur=[];m.p.forEach(p=>{if(!p){if(cur.length>1)segs.push(cur);cur=[];}else cur.push([p[0],p[1]]);});if(cur.length>1)segs.push(cur);
  const lo=r.pts.map(p=>p[0]),la=r.pts.map(p=>p[1]);
  const yr=r.mv?`${fmtYear(m.fy)}〜${fmtYear(m.ty)}`:`${fmtYear(Math.max(m.fy,-3000))}〜${m.ty>=2026?"現在":fmtYear(m.ty)}`;
  return {key:"r"+m.n,kind:"mc",prompt:r.mv?(D<2?`${cen(m.fy)}、`:"")+`地図の矢印が示す${MV_KIND[m.k]}は？`:`地図の線が示す${TR_KIND[m.k]}は？`,...mc(m.n,o.map(x=>x.m.n)),year:r.y,
    view:{box:[Math.min(...lo),Math.min(...la),Math.max(...lo),Math.max(...la)],m:1.35},route:{segs,arrow:r.mv,k:r.mv?"":m.k},ex:`<b>${H_(m.n)}</b>（${yr}）<br>${H_(m.d||"")}`};};
function lvPick(pool,kf){const p=pool.filter(c=>lvW(c[4])>0&&!used.has(kf(c)));const a=p.length?p:pool.filter(c=>lvW(c[4])>0);return a.length?wpick(a,c=>lvW(c[4])):null;}
G_.m_city=()=>{const c=lvPick(P_.mc,c=>"mc"+c[0]);if(!c)return null;const D=cfg.d;setYear(2026);
  const ex=`<b>${H_(c[0])}</b>（${H_(c[1])}）<br>${H_(c[5])}`;
  if(tapOK("m_city"))return {key:"mc"+c[0],kind:"tap",prompt:`${c[0]}${D<3?`（${c[1]}）`:""}はどこ？ 地図をタップ`,year:2026,view:{reg:1,lon:c[3],lat:c[2]},tap:{lon:c[3],lat:c[2],tol:[260,150,80,40][D],name:c[0]},ex};
  const src=(D===0?QZ_CITY:P_.mc.filter(x=>lvW(x[4])>0||D>=2)).filter(x=>kmDist(x[3],x[2],c[3],c[2])>12);
  const o=distract(c[0],src,x=>x[0],x=>kmDist(x[3],x[2],c[3],c[2]));if(!o)return null;
  return {key:"mc"+c[0],kind:"mc",prompt:"赤い印の都市は？",...mc(c[0],o.map(x=>x[0])),year:2026,view:{lon:c[3],lat:c[2],span:SPAN[D]},marks:[{lon:c[3],lat:c[2],name:c[0]}],ex};};
G_.m_region=()=>{const c=lvPick(P_.mr,c=>"mr"+c[0]);if(!c)return null;const D=cfg.d;setYear(2026);
  const ex=`<b>${H_(c[0])}</b><br>${H_(c[5])}`;
  if(tapOK("m_region"))return {key:"mr"+c[0],kind:"tap",prompt:`「${c[0]}」の中心あたりをタップ`,year:2026,view:{reg:1,lon:c[2],lat:c[1]},tap:{lon:c[2],lat:c[1],r:c[3],tol:[200,120,70,35][D],name:c[0]},ex};
  const o=distract(c[0],D===0?QZ_REGION:P_.mr,x=>x[0],x=>kmDist(x[2],x[1],c[2],c[1]));if(!o)return null;
  return {key:"mr"+c[0],kind:"mc",prompt:"円で囲んだ地方・地域は？",...mc(c[0],o.map(x=>x[0])),year:2026,view:{lon:c[2],lat:c[1],span:Math.max(SPAN[D],c[3]*7)},circle:{lon:c[2],lat:c[1],r:c[3]},revealMark:{lon:c[2],lat:c[1],name:c[0]},ex};};
const TQ={山脈:"印の位置にある山脈・山地は？",山:"印の山は？",川:"印の位置を流れる川は？",海峡:"印の海峡は？",湾:"印の湾は？",海:"印の海は？",半島:"印の半島は？",島:"印の島は？",湖:"印の湖は？"};
G_.m_terr=()=>{const c=lvPick(P_.mt,c=>"mt"+c[0]);if(!c)return null;const D=cfg.d;setYear(2026);
  const wide=["山脈","海","湾","半島"].includes(c[1]);
  const ex=`<b>${H_(c[0])}</b>（${H_(c[1])}）<br>${H_(c[5])}`;
  if(tapOK("m_terr"))return {key:"mt"+c[0],kind:"tap",prompt:`${c[0]}はどこ？ 地図をタップ`,year:2026,view:{reg:1,lon:c[3],lat:c[2]},tap:{lon:c[3],lat:c[2],tol:[260,150,80,45][D]*(wide?2.2:1),name:c[0]},ex};
  const base=D===0?QZ_TERR:P_.mt;const same=base.filter(x=>x[1]===c[1]);
  const o=distract(c[0],same.length>=4?same:base,x=>x[0],x=>kmDist(x[3],x[2],c[3],c[2]));if(!o)return null;
  return {key:"mt"+c[0],kind:"mc",prompt:TQ[c[1]]||"印の地形は？",...mc(c[0],o.map(x=>x[0])),year:2026,view:{lon:c[3],lat:c[2],span:SPAN[D]*(wide?1.4:1)},marks:[{lon:c[3],lat:c[2],name:c[0]}],ex};};
G_.m_country=()=>{const D=cfg.d,v=rnd();
  if(v<0.4){const q=stateQ(2026,"色をつけた国は？",true);if(q){q.ex=q.ex.replace(/<br><small>.*$/,"");return q;}}
  const c=pick(fresh(P_.cc,c=>"cc"+c[0]));if(!c)return null;setYear(2026);
  const ex=`<b>${H_(c[1])}</b>の首都は<b>${H_(c[0])}</b><br>${H_(c[5])}`;
  if(tapOK("m_country"))return {key:"cc"+c[0],kind:"tap",prompt:`${c[1]}の首都はどこ？ 地図をタップ`,year:2026,view:{reg:1,lon:c[3],lat:c[2]},tap:{lon:c[3],lat:c[2],tol:[260,150,80,40][D],name:c[0]},ex};
  const own=D>=1?shuffle(QZ_CITY.filter(x=>x[1]===c[1]&&x[0]!==c[0])).slice(0,D>=2?2:1).map(x=>x[0]):[];
  const o=distract(c[0],QZ_CITY.filter(x=>x[6]&&x[1]!==c[1]),x=>x[0],x=>kmDist(x[3],x[2],c[3],c[2]));if(!o)return null;
  const opts=own.concat(o.map(x=>x[0])).slice(0,3);
  return {key:"cc"+c[0],kind:"mc",prompt:`${c[1]}の首都は？`,...mc(c[0],opts),year:2026,view:{lon:c[3],lat:c[2],span:SPAN[0]},revealMark:{lon:c[3],lat:c[2],name:c[0]},ex};};
G_.essay=()=>{const p=P_.es.filter(e=>e.lvl<=cfg.d+2);const a=p.filter(e=>!used.has("es"+e.q));const e=pick(a.length?a:p);if(!e)return null;
  return {key:"es"+e.q,kind:"essay",prompt:e.q,es:e,year:e.y,view:{box:e.box,m:1.05}};};

/* ---- 出題の進行 ---- */
let NQ=20,deck=[],rot=[],rec=[],qi=0,streak=0,best=0,timer=0,tEnd=0,retry=null,saveView=null,saveLayers=null,dead=new Set();
function nextGenre(){if(!rot.length)rot=shuffle(cfg.gen.filter(k=>!dead.has(k)));return rot.shift();}
function makeQ(){
  if(retry)return retry.shift()||null;
  for(let t=0;t<cfg.gen.length*4;t++){const g=nextGenre();if(!g)return null;let q=null;
    for(let k=0;k<6&&!q;k++){try{q=G_[g]();}catch(err){console.warn("quiz",g,err);q=null;}}
    if(q){q.g=g;used.add(q.key);return q;}dead.add(g);rot=rot.filter(x=>x!==g);if(dead.size>=cfg.gen.length)return null;}
  return null;}
function setupMap(q){
  layers.topo=false;layers.trade=false;layers.move=false;layers.rel=false;layers.cap=false;layers.bat=false;layers.terr=true;layers.lines=true;
  if(q.year!=null)setYear(q.year);
  svg.classList.toggle("qz-hide",q.kind!=="essay");
  setHL(q.hl,q.kind==="tap"?"ghost":"");
  QZ.q=q;QZ.revealed=false;QZ.tapLL=null;
  requestAnimationFrame(()=>{const v=q.view||{};
    if(v.wbox)flyBox(v.wbox.cx,v.wbox.cy,v.wbox.w,v.wbox.h,v.m||2);
    else if(v.box)flyLL(v.box[0],v.box[1],v.box[2],v.box[3],v.m||1.3);
    else if(v.reg){const sp=[1300,1900,2600,3200][cfg.d];flyPt(v.lon,v.lat,sp,0.45);}
    else if(v.lon!=null)flyPt(v.lon,v.lat,v.span||1800,0);
    drawOverlay();});
}
function scoreText(){const s=rec.reduce((a,r)=>a+r.pts,0);return (Math.round(s*10)/10).toString();}
function renderQ(){
  const q=QZ.q,g=GK[q.g],N=NQ;
  qp.classList.toggle("tall",q.kind==="essay");qp.classList.remove("mini");
  document.body.classList.toggle("qz-tapping",q.kind==="tap");
  let h=`<div class="qz-top keep"><span class="gtag" style="background:${g.c}">${g.n}</span><span class="dtag">${DN[cfg.d]}</span><span>第${qi+1}問${N?` / ${N}`:""}</span><span class="sc">得点 <b>${scoreText()}</b>${streak>=2?`　連続 ${streak}`:""}</span></div>`;
  h+=`<div class="qz-bar keep"><i style="width:${N?(qi/N*100):0}%"></i></div>`;
  if(cfg.t&&q.kind!=="essay")h+=`<div class="qz-time keep"><i id="qzti"></i></div>`;
  h+=`<div class="qz-q keep">${H_(q.prompt)}</div>`;
  if(q.sub)h+=`<div class="qz-sub">${q.sub}</div>`;
  if(q.kind==="mc")h+=`<div class="qz-opts" id="qzopts">${q.choices.map((c,i)=>`<button data-i="${i}"><kbd>${i+1}</kbd><span>${H_(c)}</span></button>`).join("")}</div>`;
  else if(q.kind==="tap")h+=`<div class="qz-tapbox keep" id="qztb"><span id="qztm">地図を動かして、答えの場所をタップしてください。</span><span class="sp"></span><button class="qz-btn pri" id="qzok" disabled>ここで決定</button></div>`;
  else if(q.kind==="essay"){const e=q.es;h+=`${e.src?`<div class="qz-src"><b>${H_(e.src[0])}</b>${H_(e.src[1]).replace(/\n/g,"<br>")}</div>`:""}<div class="qz-words">${e.words.map(w=>`<span data-w="${H_(w)}">${H_(w)}</span>`).join("")}</div><div class="qz-sub">指定語句をすべて使い、${e.lim}字程度で答えなさい。</div><textarea class="qz-ta" id="qzta" placeholder="ここに解答を書く"></textarea><div class="qz-cnt" id="qzcnt">0 / ${e.lim}字</div><div class="qz-row"><button class="qz-btn pri" id="qzsub">採点する</button><span class="sp"></span><button class="qz-btn" id="qzgive">模範解答を見る</button></div>`;}
  h+=`<div id="qzfb"></div><div class="qz-row keep" id="qzact"><button class="qz-btn" id="qzquit">終了して結果へ</button><span class="sp"></span><button class="qz-btn seal" id="qznext" hidden>次の問題 ▶</button></div>`;
  qb.innerHTML=h;qb.scrollTop=0;
  if(q.kind==="tap"&&mobileMQ.matches)qp.classList.add("mini");
  if(q.kind==="essay"){const ta=$("qzta");ta.addEventListener("input",()=>{const n=[...ta.value.replace(/\s/g,"")].length;const c=$("qzcnt");c.textContent=`${n} / ${q.es.lim}字`;c.classList.toggle("over",n>q.es.lim*1.1);
    const kt=kata(ta.value);qb.querySelectorAll("[data-w]").forEach(s=>s.classList.toggle("used",kt.includes(kata(s.dataset.w))));});}
  startTimer();
  requestAnimationFrame(()=>{if(q.view&&mobileMQ.matches)setupMapFly();});
}
function setupMapFly(){const q=QZ.q,v=q.view||{};if(v.wbox)flyBox(v.wbox.cx,v.wbox.cy,v.wbox.w,v.wbox.h,v.m||2);else if(v.box)flyLL(v.box[0],v.box[1],v.box[2],v.box[3],v.m||1.3);else if(v.lon!=null&&!v.reg)flyPt(v.lon,v.lat,v.span||1800,0);}
function startTimer(){cancelAnimationFrame(timer);if(!cfg.t||QZ.q.kind==="essay")return;tEnd=performance.now()+cfg.t*1000;
  const st=t=>{const i=$("qzti");if(!i||QZ.revealed)return;const r=Math.max(0,(tEnd-t)/(cfg.t*1000));i.style.width=(r*100)+"%";if(r<=0){timeUp();return;}timer=requestAnimationFrame(st);};timer=requestAnimationFrame(st);}
function timeUp(){const q=QZ.q;if(QZ.revealed)return;if(q.kind==="mc")answerMC(-1);else if(q.kind==="tap"){if(QZ.tapLL)answerTap();else answerTap(true);}}
function nextQ(){
  if(NQ&&qi>=NQ){showResult();return;}
  const q=makeQ();if(!q){if(!rec.length){qb.innerHTML=`<p class="qz-empty">この条件では問題をつくれませんでした。範囲・時代・ジャンルを広げてみてください。</p><div class="qz-row"><button class="qz-btn pri" id="qzback">設定に戻る</button></div>`;return;}showResult();return;}
  setupMap(q);renderQ();}
function record(pts,user){const q=QZ.q;rec.push({q,pts,user,g:q.g});if(pts>=1){streak++;best=Math.max(best,streak);}else streak=0;
  cancelAnimationFrame(timer);QZ.revealed=true;svg.classList.remove("qz-hide");qp.classList.remove("mini");document.body.classList.remove("qz-tapping");
  if(q.hl)setHL(q.hl,q.kind==="tap"?"reveal":"");
  drawOverlay();
  const nx=$("qznext");nx.hidden=false;nx.textContent=NQ&&qi+1>=NQ?"結果を見る ▶":"次の問題 ▶";nx.focus({preventScroll:true});qi++;
  const sc=qb.querySelector(".sc");if(sc)sc.innerHTML=`得点 <b>${scoreText()}</b>${streak>=2?`　連続 ${streak}`:""}`;}
function fb(ok,head,body){const f=$("qzfb");f.innerHTML=`<div class="qz-fb ${ok===1?"":ok===0.5?"half":"ng"}"><span class="v ${ok===1?"ok":""}">${head}</span>${body}</div>`;
  if(mobileMQ.matches)requestAnimationFrame(()=>f.scrollIntoView({block:"nearest",behavior:reduceMo()?"auto":"smooth"}));}
function answerMC(i){const q=QZ.q;if(QZ.revealed)return;const ok=i===q.ans;
  qb.querySelectorAll("#qzopts button").forEach((b,k)=>{b.disabled=true;if(k===q.ans)b.classList.add("ok");else if(k===i)b.classList.add("ng");else b.classList.add("dim");});
  record(ok?1:0,i>=0?q.choices[i]:"（時間切れ）");
  fb(ok?1:0,ok?"正解！":i<0?`時間切れ… 正解は「${H_(q.choices[q.ans])}」`:`残念… 正解は「${H_(q.choices[q.ans])}」`,q.ex);}
function onTap(cx,cy){const ll=screenToLL(cx,cy);QZ.tapLL=ll;drawOverlay();const b=$("qzok");if(b){b.disabled=false;}const m=$("qztm");if(m)m.innerHTML=`<b>印をつけました</b>。よければ「ここで決定」。置き直しもできます。`;}
function answerTap(timeout){const q=QZ.q;if(QZ.revealed)return;const tp=QZ.tapLL,t=q.tap;let pts=0,msg="";
  if(!tp||timeout){record(0,"（時間切れ）");fb(0,`時間切れ… 正解は「${H_(t.name)}」`,q.ex);return;}
  if(t.inside){let hit=false;QG.querySelectorAll("path").forEach(p=>{try{if(p.isPointInFill(new DOMPoint(tp.wx,tp.wy)))hit=true;}catch(_){}});
    const d=Math.round(kmDist(tp.lon,tp.lat,t.lon,t.lat));pts=hit?1:0;msg=hit?"領域の中をタップできました。":`領域の外でした（中心から約${d}km）。`;}
  else{const d=Math.max(0,kmDist(tp.lon,tp.lat,t.lon,t.lat)-(t.r||0));pts=d<=t.tol?1:d<=t.tol*2.2?0.5:0;
    msg=`${t.r?"地域の範囲":"正解の位置"}から約<b>${Math.round(d)}km</b>（満点の範囲：${Math.round(t.tol)}km以内）。`;}
  qb.querySelector("#qztb").innerHTML=`<span>回答しました。地図の緑の印が正解の位置です。</span>`;
  record(pts,`${tp.lat.toFixed(2)}, ${tp.lon.toFixed(2)}`);
  fb(pts,pts===1?"正解！":pts===0.5?"おしい！（0.5点）":`残念… 正解は「${H_(t.name)}」`,msg+"<br>"+q.ex);}
function gradeEssay(text,e){const kt=kata(text);const n=[...text.replace(/\s/g,"")].length;let tot=0,got=0;
  const res=e.pts.map(p=>{tot+=p[2];const hit=p[1].some(k=>kt.includes(kata(k)));if(hit)got+=p[2];return {l:p[0],w:p[2],hit};});
  let s=got/tot*10;const miss=e.words.filter(w=>!kt.includes(kata(w)));s-=miss.length*0.5;
  let lenMsg="字数は適切です。";if(n<e.lim*0.5){s*=0.6;lenMsg="字数が指定の半分に届いていません（大きく減点）。";}else if(n<e.lim*0.8){s-=1;lenMsg="字数がやや足りません（−1点）。";}else if(n>e.lim*1.2){s-=1;lenMsg="字数オーバーです（−1点）。";}
  s=Math.max(0,Math.min(10,Math.round(s*2)/2));return {s,res,miss,n,lenMsg};}
function answerEssay(give){const q=QZ.q,e=q.es;if(QZ.revealed)return;const ta=$("qzta");const text=give?"":ta.value;
  const g=gradeEssay(text,e);ta.readOnly=true;$("qzsub").disabled=true;$("qzgive").disabled=true;
  const rank=g.s>=9?"A":g.s>=7?"B":g.s>=5?"C":g.s>=3?"D":"E";
  record(g.s/10,text);
  const f=$("qzfb");f.innerHTML=`<div class="qz-fb ${g.s>=7?"":g.s>=4?"half":"ng"}"><div class="qz-esc"><b>${g.s}</b><span>/ 10点　評価 ${rank}</span></div>
  <small>${give?"白紙で模範解答を表示しました。":`${g.n}字。${g.lenMsg}${g.miss.length?`未使用の指定語句：${g.miss.map(H_).join("、")}（各−0.5点）`:"指定語句はすべて使えています。"}`}</small>
  <ul class="qz-pts">${g.res.map(r=>`<li class="${r.hit?"y":"n"}"><i>${r.hit?"○":"×"}</i><span>${H_(r.l)}</span><em>${r.w}点</em></li>`).join("")}</ul>
  <small>キーワードで判定する自動採点です。内容の正しさや論理のつながりは、模範解答と見比べて確かめてください。</small>
  <div class="qz-sec">模範解答</div><div class="qz-model">${H_(e.model)}</div>${e.ng?`<div class="qz-sec">点を落としやすいところ</div><div class="qz-sub">${H_(e.ng)}</div>`:""}</div>`;}

/* ---- 結果 ---- */
const TTL=[["地図帳を開こう","見習いの旅人","旅慣れた人","地理の優等生","入門クリア"],["駆け出しの旅人","バックパッカー","熟練の旅人","歴史地理の通","標準マスター"],["果敢な挑戦者","熟練の旅人","国境線の目利き","歴史地理の猛者","難関突破"],["果敢な挑戦者","国境線の目利き","欧州地理の達人","生きる地図帳","欧州地理マスター"]];
function cfgKey(){return [cfg.d,cfg.n,cfg.mode,cfg.reg.slice().sort().join("."),cfg.gen.slice().sort().join("."),cfg.era.join("")].join("|");}
function showResult(){
  cancelAnimationFrame(timer);QZ.q=null;drawOverlay();setHL(null);svg.classList.remove("qz-hide");document.body.classList.remove("qz-tapping");qp.classList.remove("mini");qp.classList.add("tall");
  const n=rec.length,s=rec.reduce((a,r)=>a+r.pts,0),pct=n?s/n:0;
  const tier=pct>=0.999?4:pct>=0.85?3:pct>=0.65?2:pct>=0.4?1:0;let title=TTL[cfg.d][tier];
  if(tier===4&&cfg.d===3&&n<20)title="生きる地図帳";
  const by={};rec.forEach(r=>{(by[r.g]=by[r.g]||{n:0,s:0}).n++;by[r.g].s+=r.pts;});
  const k=cfgKey(),B=store.get("qz-best-v1",{});const prev=B[k];let nb=false;
  if(n&&!retry&&(!prev||pct>prev.p||(pct===prev.p&&n>prev.n))){B[k]={p:pct,n,t:Date.now()};store.set("qz-best-v1",B);nb=true;}
  const miss=rec.filter(r=>r.pts<1);
  let h=`<div class="qz-res"><div class="meta">${DN[cfg.d]}・${n}問${retry?"（復習）":""}</div><div class="big">${Math.round(s*10)/10}<small> / ${n}</small></div><div class="meta">正答率 ${Math.round(pct*100)}%　最高連続 ${best}</div><div class="ttl">${title}</div>${nb&&n?`<div class="meta">この設定の自己ベスト更新</div>`:prev?`<div class="meta">自己ベスト ${Math.round(prev.p*100)}%</div>`:""}</div>`;
  if(n){h+=`<div class="qz-sec">ジャンル別</div><div class="qz-gl">${Object.entries(by).map(([g,v])=>`<div><span>${GK[g].n}</span><span class="b"><i style="width:${v.s/v.n*100}%"></i></span><span>${Math.round(v.s*10)/10}/${v.n}</span></div>`).join("")}</div>`;
    h+=`<div class="qz-sec">まちがえた問題 ${miss.length}問</div>`;
    h+=miss.length?`<div class="qz-miss">${miss.map(r=>{const q=r.q;const a=q.kind==="mc"?q.choices[q.ans]:q.kind==="tap"?q.tap.name:"模範解答あり";
      return `<details><summary>${H_(q.prompt)}<small>${GK[q.g].n}</small></summary>正解：<b>${H_(a)}</b>${q.kind==="mc"?`／あなた：${H_(r.user)}`:q.kind==="essay"?`（${Math.round(r.pts*10)}点）`:""}<br>${q.kind==="essay"?H_(q.es.model):q.ex}</details>`;}).join("")}</div>`:`<p class="qz-empty">ありません。完璧です！</p>`;}
  h+=`<div class="qz-row">${miss.length?`<button class="qz-btn seal" id="qzretry">まちがえた${miss.length}問をもう一度</button>`:""}<button class="qz-btn pri" id="qzagain">同じ設定でもう一度</button><button class="qz-btn" id="qzback">設定に戻る</button></div>`;
  qb.innerHTML=h;qb.scrollTop=0;QZ.lastMiss=miss.map(r=>r.q);
}

/* ---- 設定画面 ---- */
function chipBtn(on,attrs,label){return `<button class="qz-chip" aria-pressed="${on}" ${attrs}>${label}</button>`;}
function renderSetup(){
  qp.classList.remove("mini");qp.classList.add("tall");QZ.q=null;drawOverlay();setHL(null);svg.classList.remove("qz-hide");document.body.classList.remove("qz-tapping");
  const pc=poolCount();
  let h=`<h3>世界史・地理クイズ</h3><p class="qz-lead">地図の地名を隠して出題します。答えると地図に名前が戻ります。地図タップ問題は、地図を動かして答えの場所をタップします。</p>`;
  h+=`<div class="qz-sec">出題範囲<span class="qa"><button data-rq="eu">欧州</button><button data-rq="as">アジア</button><button data-rq="am">米州・アフリカ</button><button data-rq="all">全部</button></span></div><div class="qz-chips">${Object.entries(RG).map(([k,n])=>chipBtn(cfg.reg.includes(k),`data-reg="${k}"`,n)).join("")}</div>`;
  h+=`<div class="qz-sec">時代<span class="qa"><button data-eq="all">すべて</button></span></div><div class="qz-chips">${ERA_N.map((n,i)=>chipBtn(cfg.era.includes(i),`data-era="${i}"`,n)).join("")}</div>`;
  ["歴史","地理","論述"].forEach(gr=>{h+=`<div class="qz-sec">ジャンル：${gr}${gr!=="論述"?`<span class="qa"><button data-gq="${gr}">すべて</button><button data-gx="${gr}">外す</button></span>`:""}</div><div class="qz-chips">${GEN.filter(g=>g.g===gr).map(g=>chipBtn(cfg.gen.includes(g.k),`data-gen="${g.k}"`,`${g.n}<small>${pc.c[g.k]||0}</small>`)).join("")}</div>`;});
  h+=`<div class="qz-sec">回答のしかた</div><div class="qz-seg">${[["mc","4択"],["mix","ミックス"],["tap","地図タップ"]].map(([k,n])=>`<button aria-pressed="${cfg.mode===k}" data-mode="${k}">${n}</button>`).join("")}</div>`;
  h+=`<div class="qz-sec">難易度</div><div class="qz-seg">${DN.map((n,i)=>`<button aria-pressed="${cfg.d===i}" data-d="${i}">${n}</button>`).join("")}</div><div class="qz-dnote">${DNOTE[cfg.d]}</div>`;
  h+=`<div class="qz-sec">問題数</div><div class="qz-seg">${[10,20,30,50,0].map(n=>`<button aria-pressed="${cfg.n===n}" data-n="${n}">${n||"エンドレス"}</button>`).join("")}</div>`;
  h+=`<div class="qz-sec">制限時間（1問）</div><div class="qz-seg">${[0,30,15].map(n=>`<button aria-pressed="${cfg.t===n}" data-t="${n}">${n?n+"秒":"なし"}</button>`).join("")}</div>`;
  const ok=pc.s>0&&cfg.gen.length&&cfg.reg.length&&cfg.era.length;
  h+=`<div class="qz-pool ${ok?"":"bad"}">この条件で出題できる問題：<b>${ok?"約"+pc.s.toLocaleString():"0"}</b>${ok?" 通り":"（条件を広げてください）"}</div>`;
  h+=`<button class="qz-go" id="qzgo" ${ok?"":"disabled"}>スタート</button>`;
  const B=store.get("qz-best-v1",{})[cfgKey()];if(B)h+=`<div class="qz-best">この設定の自己ベスト：${Math.round(B.p*100)}%（${B.n}問）</div>`;
  qb.innerHTML=h;
}
function toggle(arr,v){const i=arr.indexOf(v);if(i>=0)arr.splice(i,1);else arr.push(v);}
function saveCfg(){store.set("qz-cfg-v1",cfg);}
function start(list){used.clear();dead.clear();rot=[];rec=[];qi=0;streak=0;best=0;retry=list?list.slice():null;NQ=list?list.length:cfg.n;pools();nextQ();}

/* ---- パネルとイベント ---- */
const mainEl=document.querySelector(".main");
const qp=document.createElement("aside");qp.className="qzp";qp.id="qzp";qp.setAttribute("aria-label","クイズ");
qp.innerHTML=`<button class="grab" id="qzgrab" aria-label="パネルの大きさを切り替える"></button><div class="qh"><b>クイズ</b><button class="iconbtn" id="qzclose" aria-label="クイズを終わって地図に戻る"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="qb" id="qzb"></div>`;
mainEl.appendChild(qp);const qb=$("qzb");
const btn=document.createElement("button");btn.className="qzbtn";btn.id="qzbtn";btn.innerHTML=`<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5V14M12 17.5v.01"/></svg><span>クイズ</span>`;
document.querySelector(".top .brand").after(btn);
function enter(){if(QZ.on)return;stopPlay();QZ.on=true;saveView={K,TX,TY,P,pinY,sel};saveLayers=Object.assign({},layers);document.body.classList.add("qz-on");btn.querySelector("span").textContent="地図に戻る";panel.classList.remove("open");renderSetup();}
function exit(){if(!QZ.on)return;cancelAnimationFrame(timer);QZ.on=false;QZ.q=null;QO.innerHTML="";setHL(null);svg.classList.remove("qz-hide");document.body.classList.remove("qz-on","qz-tapping");btn.querySelector("span").textContent="クイズ";
  Object.assign(layers,saveLayers);if(saveView){K=saveView.K;TX=saveView.TX;TY=saveView.TY;pinY=saveView.pinY;setP(saveView.P);sel=saveView.sel;}renderTerritory(true);update();applyView();}
btn.addEventListener("click",()=>QZ.on?exit():enter());
$("qzclose").addEventListener("click",exit);
$("qzgrab").addEventListener("click",()=>{if(qp.classList.contains("mini"))qp.classList.remove("mini");else if(QZ.q&&QZ.q.kind==="tap")qp.classList.add("mini");else qp.classList.toggle("tall");});
qb.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
  if(d.reg){toggle(cfg.reg,d.reg);saveCfg();renderSetup();return;}
  if(d.rq){cfg.reg=d.rq==="eu"?EUROPE.slice():d.rq==="as"?["ea","se","oc","sb","in","ca"]:d.rq==="am"?["na","la","af"]:Object.keys(RG);saveCfg();renderSetup();return;}
  if(d.era!=null){toggle(cfg.era,+d.era);cfg.era.sort();saveCfg();renderSetup();return;}
  if(d.eq){cfg.era=[0,1,2,3,4];saveCfg();renderSetup();return;}
  if(d.gen){toggle(cfg.gen,d.gen);saveCfg();renderSetup();return;}
  if(d.gq){GEN.filter(g=>g.g===d.gq).forEach(g=>{if(!cfg.gen.includes(g.k))cfg.gen.push(g.k);});saveCfg();renderSetup();return;}
  if(d.gx){cfg.gen=cfg.gen.filter(k=>GK[k].g!==d.gx);saveCfg();renderSetup();return;}
  if(d.mode){cfg.mode=d.mode;saveCfg();renderSetup();return;}
  if(d.d!=null&&b.closest(".qz-seg")){cfg.d=+d.d;saveCfg();renderSetup();return;}
  if(d.n!=null&&b.closest(".qz-seg")){cfg.n=+d.n;saveCfg();renderSetup();return;}
  if(d.t!=null&&b.closest(".qz-seg")){cfg.t=+d.t;saveCfg();renderSetup();return;}
  if(b.id==="qzgo"){start();return;}
  if(d.i!=null&&b.closest("#qzopts")){answerMC(+d.i);return;}
  if(b.id==="qzok"){answerTap();return;}
  if(b.id==="qzsub"){const v=$("qzta").value.trim();if(!v){$("qzta").focus();return;}answerEssay(false);return;}
  if(b.id==="qzgive"){answerEssay(true);return;}
  if(b.id==="qznext"){nextQ();return;}
  if(b.id==="qzquit"){if(rec.length)showResult();else renderSetup();return;}
  if(b.id==="qzretry"){start(QZ.lastMiss||[]);return;}
  if(b.id==="qzagain"){retry=null;start();return;}
  if(b.id==="qzback"){retry=null;renderSetup();return;}
});
document.addEventListener("keydown",e=>{if(!QZ.on||!QZ.q)return;if(e.target.closest&&e.target.closest("textarea,input"))return;
  if(QZ.q.kind==="mc"&&!QZ.revealed&&/^[1-4]$/.test(e.key)){answerMC(+e.key-1);e.preventDefault();return;}
  if(e.key==="Enter"){if(QZ.revealed){const n=$("qznext");if(n&&!n.hidden){nextQ();e.preventDefault();}}else if(QZ.q.kind==="tap"&&QZ.tapLL){answerTap();e.preventDefault();}}
  if(e.key==="Escape"&&!QZ.revealed&&QZ.q.kind==="tap"){QZ.tapLL=null;drawOverlay();}});
QZ.regionOf=regionOf;QZ.enter=enter;QZ.exit=exit;QZ.start=start;QZ._G=G_;QZ.pools=pools;QZ.cfg=()=>cfg;QZ.setCfg=o=>{Object.assign(cfg,o);};
}
