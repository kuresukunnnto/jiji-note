/* 地図の下地をGPU（WebGL2）で描く。土地の区画は最初に一度だけGPUへ送り、
   年が変わったら「どの区画が何色か」の小さな表だけを差し替える。移動・拡大は行列を変えるだけ。 */
import earcut from 'earcut';

/* ---------- 地図データ（map.bin）の展開。裏側のワーカーでもそのまま動く ---------- */
async function mapDecode(buf){
  const st=new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip")));
  const u8=new Uint8Array(await st.arrayBuffer());
  const hl=new DataView(u8.buffer).getUint32(0,true);
  const h=JSON.parse(new TextDecoder().decode(u8.subarray(4,4+hl)));
  let p=4+hl;const at={};for(const [k,n] of h.secs){at[k]=p;p+=n;}
  let q=0;
  const u=()=>{let b=u8[q++];if(b<128)return b;let n=b&127,s=7;for(;;){b=u8[q++];n|=(b&127)<<s;if(b<128)return n>>>0;s+=7;}};
  const z=()=>{const n=u();return n&1?-(n+1)/2:n/2;};
  const nA=h.nA,nG=h.nG;
  const AO=new Uint32Array(nA+1);q=at.an;for(let i=0;i<nA;i++)AO[i+1]=AO[i]+u();
  const AP=new Int16Array(h.nP*2);q=at.ap;let px=0,py=0,k=0;
  for(let i=0;i<nA;i++){let x=px=px+z(),y=py=py+z();AP[k++]=x;AP[k++]=y;for(let j=AO[i]+1;j<AO[i+1];j++){x+=z();y+=z();AP[k++]=x;AP[k++]=y;}}
  const A=new Int32Array(nA),B=new Int32Array(nA);q=at.ab;let pa=0;
  for(let i=0;i<nA;i++){const a=pa+z(),b=pa+z();A[i]=a;B[i]=b;if(a>=0)pa=a;else if(b>=0)pa=b;}
  const V=new Int16Array(h.nV*2),VG=new Uint32Array(h.nV),GV=new Uint32Array(nG+1),BB=new Int16Array(nG*4);q=at.gr;let pr=0,v=0;
  for(let g=0;g<nG;g++){let nr=u(),x0=32767,y0=32767,x1=-32768,y1=-32768;
    while(nr--){let n=u();while(n--){const c=u(),d=c>>>1;const i=pr=pr+((d&1)?-(d>>>1):(d>>>1));const s=AO[i],e=AO[i+1]-1;
      if(c&1){for(let j=e;j>s;j--){const x=AP[2*j],y=AP[2*j+1];V[2*v]=x;V[2*v+1]=y;VG[v++]=g;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}}
      else for(let j=s;j<e;j++){const x=AP[2*j],y=AP[2*j+1];V[2*v]=x;V[2*v+1]=y;VG[v++]=g;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}}}
    GV[g+1]=v;BB[4*g]=x0;BB[4*g+1]=y0;BB[4*g+2]=x1;BB[4*g+3]=y1;}
  const IX=new Uint32Array(h.nT*3),GI=new Uint32Array(nG+1),AR=new Float32Array(nG);q=at.gt;let t=0;
  for(let g=0;g<nG;g++){let n=u()*3,l=0,ar=0;const b=GV[g];for(let i=0;i<n;i+=3){const a0=b+(l+=z()),a1=b+(l+=z()),a2=b+(l+=z());IX[t++]=a0;IX[t++]=a1;IX[t++]=a2;
      ar+=Math.abs((V[2*a1]-V[2*a0])*(V[2*a2+1]-V[2*a0+1])-(V[2*a2]-V[2*a0])*(V[2*a1+1]-V[2*a0+1]))/2;}GI[g+1]=t;AR[g]=ar;}
  const LP=new Int16Array(nG*2);q=at.gl;px=py=0;for(let g=0;g<nG;g++){LP[2*g]=px+=z();LP[2*g+1]=py+=z();}
  const TI=new Uint32Array(nG);q=at.ti;for(let g=0;g<nG;g++)TI[g]=u();
  const TO=new Uint32Array(h.nU+1),TY=new Uint16Array(h.nUT),TW=new Int16Array(h.nUT);q=at.tu;k=0;
  for(let i=0;i<h.nU;i++){let n=u(),y=0;while(n--){TY[k]=y+=u();TW[k++]=u()-1;}TO[i+1]=k;}
  return {nG,nA,nU:h.nU,SEA:h.SEA,N:h.N,SV:h.SV,ST:h.ST,EN:h.EN,S:h.S,Y:h.Y,AO,AP,A,B,V,VG,GV,BB,IX,GI,AR,LP,TI,TO,TY,TW};
}

const VS_FILL=`#version 300 es
layout(location=0) in vec2 p;layout(location=1) in uint g;
uniform vec2 S,O,R;uniform float mx;uniform highp sampler2D T0,T1;
flat out vec3 c;flat out float f;
void main(){ivec2 t=ivec2(int(g&255u),int(g>>8));vec4 a=texelFetch(T0,t,0),b=texelFetch(T1,t,0);c=mix(a.rgb,b.rgb,mx);f=b.a;
 vec2 q=(p*S+O)/R*2.-1.;gl_Position=vec4(q.x,-q.y,0,1);}`;
const FS_FILL=`#version 300 es
precision highp float;flat in vec3 c;flat in float f;uniform vec2 O,R;uniform float dp;uniform vec3 ink,cmp;out vec4 o;
float ln(float per,float w){vec2 q=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)-O;float d=mod((q.x+q.y)*.70711,per*dp)/dp;return smoothstep(0.,.6,d)*(1.-smoothstep(w,w+.6,d));}
void main(){vec3 k=c;int n=255-int(f*255.+.5);if((n&1)!=0)k=mix(k,ink,.17*ln(7.,1.8));if((n&2)!=0)k=mix(k,cmp,.5*ln(8.,2.6));o=vec4(k,1);}`;
const VS_LINE=`#version 300 es
layout(location=0) in vec2 a;layout(location=1) in vec2 b;layout(location=2) in vec4 col;layout(location=3) in float d;
uniform vec2 S,O,R;uniform float dp;out vec3 c;out float L;
void main(){vec2 A=a*S+O,B=b*S+O,v=B-A;float l=length(v);v=l>1e-5?v/l:vec2(1,0);float h=max(col.a*8.*dp,1.)*.5;
 float s=float(gl_VertexID&1),t=float(gl_VertexID>>1)*2.-1.;float e=h*.6;
 vec2 q=mix(A-v*e,B+v*e,s)+vec2(-v.y,v.x)*t*h;c=col.rgb;L=(d*S.x+mix(-e,l+e,s))/dp;
 q=q/R*2.-1.;gl_Position=vec4(q.x,-q.y,0,1);}`;
const FS_LINE=`#version 300 es
precision highp float;in vec3 c;in float L;uniform vec2 dash;uniform float al;out vec4 o;
void main(){if(dash.x>0.&&mod(L,dash.x+dash.y)>dash.x)discard;o=vec4(c*al,al);}`;
const VS_FLAT=`#version 300 es
layout(location=0) in vec2 p;layout(location=2) in vec4 col;uniform vec2 S,O,R;uniform vec4 u;uniform float useU;out vec4 c;out vec2 w;
void main(){c=mix(col,u,useU);w=p;vec2 q=(p*S+O)/R*2.-1.;gl_Position=vec4(q.x,-q.y,0,1);}`;
const FS_FLAT=`#version 300 es
precision highp float;in vec4 c;in vec2 w;uniform float tex;uniform vec4 rc;uniform sampler2D T;out vec4 o;
void main(){if(tex>1.5)o=vec4(vec3(mix(.5,texture(T,(w-rc.xy)/(rc.zw-rc.xy)).r,c.r)),1);else if(tex>.5){o=texture(T,(w-rc.xy)/(rc.zw-rc.xy));}else o=vec4(c.rgb*c.a,c.a);}`;

function hsl(h,s,l){h=((h%360)+360)%360;s/=100;l/=100;const k=n=>(n+h/30)%12,a=s*Math.min(l,1-l),f=n=>l-a*Math.max(-1,Math.min(k(n)-3,Math.min(9-k(n),1)));return [f(0),f(8),f(4)].map(v=>Math.round(v*255));}
function hex(s){s=s.trim().replace("#","");if(s.length===3)s=[...s].map(c=>c+c).join("");return [0,2,4].map(i=>parseInt(s.slice(i,i+2),16)||0);}
/* "M x y l dx dy …" と "M x yL x y…" の両方を読む */
function parsePath(d){const out=[];const re=/([MLlZz])|(-?\d*\.?\d+)/g;let m,mode="M",x=0,y=0,cur=null,n=null;
  while((m=re.exec(d))){if(m[1]){mode=m[1];n=null;if(mode==="z"||mode==="Z")if(cur){cur.closed=true;x=cur[0][0];y=cur[0][1];}continue;}
    const v=+m[2];if(n===null){n=v;continue;}
    if(mode==="M"){x=n;y=v;cur=[[x,y]];out.push(cur);mode="L";}else{if(mode==="l"){x+=n;y+=v;}else{x=n;y=v;}cur.push([x,y]);}n=null;}
  return out;}
const inRing=(p,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};
const ringA=r=>{let a=0;for(let i=0,j=r.length-1;i<r.length;j=i++)a+=r[j][0]*r[i][1]-r[i][0]*r[j][1];return a/2;};
/* 外側と穴に分けて三角形にする（偶奇規則） */
function meshRings(rings,vs,ix){
  const L=rings.filter(r=>r.length>=3).map(r=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const q of r){if(q[0]<x0)x0=q[0];if(q[0]>x1)x1=q[0];if(q[1]<y0)y0=q[1];if(q[1]>y1)y1=q[1];}return {r,a:Math.abs(ringA(r)),b:[x0,y0,x1,y1],par:null,dep:0,h:[]};}).sort((a,b)=>b.a-a.a);
  L.forEach((o,i)=>{const p=[(o.r[0][0]+o.r[1][0])/2,(o.r[0][1]+o.r[1][1])/2];for(let j=i-1;j>=0;j--){const q=L[j];if(p[0]>=q.b[0]&&p[0]<=q.b[2]&&p[1]>=q.b[1]&&p[1]<=q.b[3]&&inRing(p,q.r)){o.par=q;o.dep=q.dep+1;break;}}if(o.dep%2)o.par.h.push(o);});
  L.forEach(o=>{if(o.dep%2)return;const f=[],h=[];[o,...o.h].forEach((q,i)=>{if(i)h.push(f.length/2);for(const p of q.r)f.push(p[0],p[1]);});const base=vs.length/2;for(const v of f)vs.push(v);for(const i of earcut(f,h))ix.push(i+base);});}

const M={on:false,ready:false,own:null,y:null,stats:{}};
let gl,cv,P={},D=null,dark=false,C={},needBase=true,raf=0,view={K:1,TX:0,TY:0,W:1,H:1},dpr=1;
let base={},bord={n:0},foc={n:0},mod={n:0},pz={n:0},pzl={n:0},pzg={n:0},relT=null,relRc=null;
let colA,colB,colS,mix=1,fadeT=0,fadeOn=false,show={terr:true,rivers:true,rel:false,modern:false,relief:false};
let uOwn,pos,slice=-1,palette=null,pzNow=null,cmpOwn=null,cmpY=null,items=null,chunks=[];
const FADE=240,reduce=()=>matchMedia("(prefers-reduced-motion:reduce)").matches;

function prog(v,f){const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)&&!gl.isContextLost())throw new Error(gl.getShaderInfoLog(o));gl.attachShader(p,o);}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw new Error(gl.getProgramInfoLog(p));const u={};const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)||0;for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i).name;u[a]=gl.getUniformLocation(p,a);}return {p,u};}
function buf(t,data,use){const b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,data,use||gl.STATIC_DRAW);return b;}
/* 線の入れ物：1本の線分＝1インスタンス（24バイト） */
function lineSet(){const vao=gl.createVertexArray(),b=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,b);
  [[0,2,gl.FLOAT,false,0],[1,2,gl.FLOAT,false,8],[2,4,gl.UNSIGNED_BYTE,true,16],[3,1,gl.FLOAT,false,20]].forEach(([l,n,t,nm,o])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,t,nm,24,o);gl.vertexAttribDivisor(l,1);});
  gl.bindVertexArray(null);return {vao,b,n:0};}
class LB{constructor(n){this.cap=n||1024;this.f=new Float32Array(this.cap*6);this.u=new Uint32Array(this.f.buffer);this.n=0;}
  grow(){this.cap*=2;const f=new Float32Array(this.cap*6);f.set(this.f);this.f=f;this.u=new Uint32Array(f.buffer);}
  seg(ax,ay,bx,by,c,d){if(this.n===this.cap)this.grow();const i=this.n++*6,f=this.f;f[i]=ax;f[i+1]=ay;f[i+2]=bx;f[i+3]=by;this.u[i+4]=c;f[i+5]=d;}
  poly(p,c,closed){let d=0;const n=p.length;for(let i=1;i<n+(closed?1:0);i++){const a=p[i-1],b=p[i%n];this.seg(a[0],a[1],b[0],b[1],c,d);d+=Math.hypot(b[0]-a[0],b[1]-a[1]);}}
  up(set,use){gl.bindBuffer(gl.ARRAY_BUFFER,set.b);gl.bufferData(gl.ARRAY_BUFFER,this.f.subarray(0,this.n*6),use||gl.STATIC_DRAW);set.n=this.n;}}
const pack=(c,w)=>(c[0]|c[1]<<8|c[2]<<16|Math.max(1,Math.min(255,Math.round(w/8*255)))<<24)>>>0;
const bLB=new LB(1<<17),fLB=new LB(4096);

function meshSet(vs,ix,cols){const vao=gl.createVertexArray();gl.bindVertexArray(vao);buf(gl.ARRAY_BUFFER,new Float32Array(vs));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  if(cols){buf(gl.ARRAY_BUFFER,new Uint8Array(cols));gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,4,gl.UNSIGNED_BYTE,true,0,0);}else gl.vertexAttrib4f(2,0,0,0,1);
  buf(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(ix));gl.bindVertexArray(null);return {vao,n:ix.length};}
function freeSet(s){if(s&&s.vao&&gl)gl.deleteVertexArray(s.vao);}

function readTheme(){dark=isDark();const s=getComputedStyle(document.documentElement),g=n=>hex(s.getPropertyValue(n));
  C={sea:g("--sea"),land:g("--land"),coast:g("--coast"),river:g("--river"),grat:g("--grat"),ink:g("--ink"),cmp:dark?[255,143,184]:[194,24,91]};palette=null;}
let BP=null;
function buildBase(){/* 海岸線・湖・川・経緯線 */
  if(!BP){BP={land:parsePath(BASE.land),lakes:parsePath(BASE.lakes),riv:parsePath(BASE.rivers),m:{vs:[],ix:[]},k:{vs:[],ix:[]}};meshRings(BP.land,BP.m.vs,BP.m.ix);meshRings(BP.lakes,BP.k.vs,BP.k.ix);
    BP.gr=[];for(let lo=-20;lo<=210;lo+=10)BP.gr.push([prj(lo,-49),prj(lo,75)]);for(let la=-40;la<=70;la+=10)BP.gr.push([prj(-26,la),prj(214,la)]);}
  if(!base.land){base.land=meshSet(BP.m.vs,BP.m.ix);base.lakes=meshSet(BP.k.vs,BP.k.ix);for(const k of ["gr","riv","coast","lakeL"])base[k]=lineSet();}
  const L=(set,list,c,w,cl)=>{const b=new LB(8192),k=pack(c,w);list.forEach(p=>b.poly(p,k,cl));b.up(set);};
  L(base.gr,BP.gr,C.grat,1,false);L(base.riv,BP.riv,C.river,.95,false);L(base.coast,BP.land,C.coast,.95,true);L(base.lakeL,BP.lakes,C.coast,.6,true);needBase=false;}

function gpuInit(){
  P.fill=prog(VS_FILL,FS_FILL);P.line=prog(VS_LINE,FS_LINE);P.flat=prog(VS_FLAT,FS_FLAT);
  base={};bord=lineSet();foc=lineSet();mod=lineSet();pzl=lineSet();pz={n:0};pzNow=null;relT=null;needBase=true;readTheme();buildBase();
  if(D)gpuData();}
function gpuData(){
  const vao=P.cells=gl.createVertexArray();gl.bindVertexArray(vao);buf(gl.ARRAY_BUFFER,D.V);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.SHORT,false,0,0);
  buf(gl.ARRAY_BUFFER,D.VG);gl.enableVertexAttribArray(1);gl.vertexAttribIPointer(1,1,gl.UNSIGNED_INT,0,0);buf(gl.ELEMENT_ARRAY_BUFFER,D.IX);gl.bindVertexArray(null);
  P.th=Math.ceil(D.nG/256);P.tx=[0,1].map(()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,256,P.th);for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);return t;});
  P.pzi=gl.createVertexArray();gl.bindVertexArray(P.pzi);gl.bindBuffer(gl.ARRAY_BUFFER,buf(gl.ARRAY_BUFFER,D.V));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.SHORT,false,0,0);P.pzb=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,P.pzb);gl.vertexAttrib4f(2,0,0,0,1);gl.bindVertexArray(null);P.pzn=0;
  slice=-1;fadeOn=false;mix=1;if(M.y!=null){const y=M.y;M.y=null;M.year(y,true,true);}if(show.modern)M.modern(true);if(focName)M.focus(focName,true);}

M.supported=()=>{try{if(/[?&]svg=1/.test(location.search)||typeof DecompressionStream==="undefined")return false;const c=document.createElement("canvas");const g=c.getContext("webgl2");if(!g)return false;g.getExtension("WEBGL_lose_context")?.loseContext();return true;}catch(_){return false;}};
M.init=(wrap,before)=>{
  try{cv=document.createElement("canvas");cv.id="glmap";cv.setAttribute("aria-hidden","true");wrap.insertBefore(cv,before);
    gl=cv.getContext("webgl2",{antialias:true,stencil:true,depth:false,alpha:false,powerPreference:"high-performance"});if(!gl)throw new Error("no webgl2");
    gpuInit();M.on=true;
    cv.addEventListener("webglcontextlost",e=>{e.preventDefault();M.lost=true;cancelAnimationFrame(raf);raf=0;});
    cv.addEventListener("webglcontextrestored",()=>{M.lost=false;P={};pzCols="";RT.forEach(t=>{t.st=0;t.x=t.q=null;});rBusy=0;gpuInit();M.req();if(M.onrestore)M.onrestore();});
  }catch(e){console.warn("GPU描画を使えません",e);if(cv)cv.remove();M.on=false;}
  return M.on;};

/* ---------- 年 → 持ち主 ---------- */
const sliceOf=y=>{const Y=D.Y;let lo=0,hi=Y.length-1,s=-1;while(lo<=hi){const m=(lo+hi)>>1;if(Y[m]<=y){s=m;lo=m+1;}else hi=m-1;}return s;};
function owners(s,out,ps){const {nU,TO,TY,TW,TI,nG}=D;const uo=ps?uOwn:new Int16Array(nU);
  for(let i=0;i<nU;i++){const a=TO[i],b=TO[i+1];let k=ps?ps[i]:a-1;if(k>=b)k=b-1;while(k>=a&&TY[k]>s)k--;while(k+1<b&&TY[k+1]<=s)k++;if(ps)ps[i]=k<a?a-1:k;uo[i]=k<a?-1:TW[k];}
  for(let g=0;g<nG;g++)out[g]=uo[TI[g]];return out;}
/* ある土地の持ち主の移り変わり [[区切りの番号,名前の番号],…] */
M.hist=g=>{const r=[],i=D.TI[g];for(let k=D.TO[i];k<D.TO[i+1];k++)r.push([D.TY[k],D.TW[k]]);return r;};
M.infoOf=o=>{const it=M.items().find(k=>k.o===o);return it?M.info(it):null;};
M.ownersAt=y=>owners(sliceOf(Math.min(Math.floor(y),2024)),new Int32Array(D.nG),null);
function fillCol(o){const st=D.ST[o],sn=D.SV?D.SV[o]:D.N[o],h=D.HU&&D.HU[sn]!=null?D.HU[sn]:hueOf(sn);
  return st==="ppl"?(dark?hsl(25+h%40,10,24):hsl(25+h%40,20,86)):st==="dep"?(dark?hsl(h,22,23):hsl(h,40,88)):st==="church"?(dark?hsl(275+(h%5)*6,24,24+(h%3)*3):hsl(275+(h%5)*6,38,82+(h%3)*3)):st==="city"?(dark?hsl(215,10,40):hsl(215,12,64)):st==="minor"?(dark?hsl(40,6,24):hsl(42,16,90)):(dark?hsl(h,30,27):hsl(h,48,80));}
const LEAGUE=new Set(["Peloponnesian League","Second Athenian League","Delian League"]);
const edge=(c,p)=>{const k=p?.72:.58,q=dark?255:0;return c.map(v=>Math.round(v*k+q*(1-k)));};
function polisFor(y){return typeof POLIS!=="undefined"?POLIS.filter(o=>y>=o.f&&y<=o.t):[];}

function bakeFade(){if(!fadeOn){colA.set(colB);return;}const t=mix;for(let i=0;i<colA.length;i++)colA[i]+=(colB[i]-colA[i])*t;}
function texUp(i,a){gl.bindTexture(gl.TEXTURE_2D,P.tx[i]);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,256,P.th,gl.RGBA,gl.UNSIGNED_BYTE,a);}
/* 年を変える。国境が前と同じなら何もしない（戻り値：描き直したか） */
M.year=(y,force,instant)=>{
  if(!D||M.lost){M.y=y;return false;}
  M.y=y;const s=sliceOf(Math.min(Math.floor(y),2024));
  const pv=polisFor(y),pk=pv.length?pv[0].v+pv.length:"";
  if(!force&&s===slice&&pk===pzKey&&dark===isDark())return false;
  if(dark!==isDark()){readTheme();buildBase();instant=true;}
  if(!palette)palette=D.N.map((_,o)=>{const c=fillCol(o);return {c,e:edge(c,D.ST[o]==="ppl"),p:D.ST[o]==="ppl",d:D.ST[o]==="dep"};});
  const own=owners(s,M.own,pos);items=null;
  const pzO=pv.length?pzOwners(pv):null;
  const first=slice<0;if(first||instant||reduce()){}else bakeFade();
  const land=C.land,sv=o=>D.SV[o]||D.N[o];
  for(let g=0,i=0;g<D.nG;g++,i+=4){const o=own[g];const c=o<0?land:palette[o].c;colB[i]=c[0];colB[i+1]=c[1];colB[i+2]=c[2];
    let f=255;if(o>=0&&palette[o].d)f-=1;if(cmpOwn){const q=cmpOwn[g];if((q<0?"":sv(q))!==(o<0?"":sv(o)))f-=2;}colB[i+3]=f;}
  if(first||instant||reduce()){colA.set(colB);fadeOn=false;mix=1;}else{fadeOn=true;mix=0;fadeT=performance.now();}
  texUp(0,colA);texUp(1,colB);
  /* 国境 */
  bLB.n=0;const {A,B,AO,AP,nA}=D,sea=M.sea;
  for(let i=0;i<nA;i++){const a=A[i],b=B[i];if(a<0||b<0)continue;const x=own[a],w=own[b];if(x===w||sea[a]||sea[b])continue;
    const px=x>=0?palette[x]:null,pw=w>=0?palette[w]:null;if((!px||px.p)&&(!pw||pw.p)&&px&&pw)continue;
    if(pzO&&(x<0||pzO.has(x))&&(w<0||pzO.has(w)))continue;
    let c,wd=1.35;if(px&&pw&&!px.p&&!pw.p)c=[(px.e[0]+pw.e[0])>>1,(px.e[1]+pw.e[1])>>1,(px.e[2]+pw.e[2])>>1];else{const q=px&&!px.p?px:pw&&!pw.p?pw:px||pw;c=q.e;if(q.p)wd=.8;}
    const k=pack(c,wd);for(let j=AO[i]*2,e=(AO[i+1]-1)*2;j<e;j+=2)bLB.seg(AP[j],AP[j+1],AP[j+2],AP[j+3],k,0);}
  bLB.up(bord,gl.DYNAMIC_DRAW);
  slice=s;setPolis(pv,pk,pzO);if(focName)M.focus(focName,true);
  M.now();return true;};
let pzKey="",pzCols="";
function pzOwners(pv){const n=new Set(pv.map(o=>o.n)),r=new Set();D.N.forEach((m,o)=>{const e=D.EN[o];if(!e)return;if(LEAGUE.has(e)||(n.has(m)&&e[0]==="@"&&!e.startsWith("@S:")))r.add(o);});return r;}
function polCol(o){const s=D.N.indexOf(o.n);const h=o.h!=null?o.h:hueOf(s>=0?D.SV[s]:o.n);return dark?hsl(h,30,27):hsl(h,48,80);}
function setPolis(pv,pk,pzO){
  if(pk+dark!==pzCols){pzCols=pk+dark;freeSet(pz);pz={n:0};pzl.n=0;
    if(pv.length){const vs=[],ix=[],col=[];const L=new LB(8192);pv.forEach(o=>{const c=polCol(o),R=parsePath(o.d);const n0=vs.length/2;meshRings(R,vs,ix);for(let i=n0;i<vs.length/2;i++)col.push(...c,255);const k=pack(edge(c,false),1.35);R.forEach(r=>L.poly(r,k,true));o._r=R;});pz=meshSet(vs,ix,col);L.up(pzl);}}
  pzKey=pk;pzNow=pzO?pv:null;P.pzn=0;
  if(pzO){const own=M.own,out=[];for(let g=0;g<D.nG;g++)if(pzO.has(own[g]))for(let i=D.GI[g];i<D.GI[g+1];i++)out.push(D.IX[i]);gl.bindVertexArray(P.pzi);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,P.pzb);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(out),gl.DYNAMIC_DRAW);gl.bindVertexArray(null);P.pzn=out.length;M.pzO=pzO;}else M.pzO=null;}

/* ---------- 国ごとのまとめ（名前の位置・広さ・輪郭） ---------- */
M.items=()=>{
  if(!D||slice<0)return [];if(items)return items;const m=new Map(),own=M.own;
  for(let g=0;g<D.nG;g++){const o=own[g];if(o<0)continue;let it=m.get(o);const a=D.AR[g];if(!it){it={o,n:D.N[o],sov:D.SV[o],st:D.ST[o]||"own",en:D.EN[o],s:D.S[o][0],e:D.S[o][1],bestA:0,_m:-1,lp:null,gs:[],pz:!!(M.pzO&&M.pzO.has(o)),lg:LEAGUE.has(D.EN[o])};m.set(o,it);}
    it.bestA+=a;it.gs.push(g);if(a>it._m){it._m=a;it.lp=[D.LP[2*g],D.LP[2*g+1]];}}
  items=[...m.values()];items.forEach(it=>{
    /* 名前は、国の真ん中にいちばん近い大きめの区画に置く */
    if(it.gs.length>1){let cx=0,cy=0;for(const g of it.gs){const a=D.AR[g];cx+=a*D.LP[2*g];cy+=a*D.LP[2*g+1];}cx/=it.bestA;cy/=it.bestA;let bd=1e18;const mn=Math.min(it._m*.25,it.bestA*.02);for(const g of it.gs){const a=D.AR[g];if(a<mn)continue;const d=Math.hypot(D.LP[2*g]-cx,D.LP[2*g+1]-cy)-Math.sqrt(a)*.5;if(d<bd){bd=d;it.lp=[D.LP[2*g],D.LP[2*g+1]];}}}
    it.cands=it.bestA>4e5?it.gs.filter(g=>D.AR[g]>4e3).sort((a,b)=>D.AR[b]-D.AR[a]).slice(0,40).map(g=>[D.LP[2*g],D.LP[2*g+1]]):null;});return items;};
M.bbox=it=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const g of it.gs){if(D.GV[g+1]===D.GV[g])continue;const i=4*g,b=D.BB;if(b[i]<x0)x0=b[i];if(b[i+1]<y0)y0=b[i+1];if(b[i+2]>x1)x1=b[i+2];if(b[i+3]>y1)y1=b[i+3];}return {x:x0,y:y0,width:x1-x0,height:y1-y0};};
M.info=it=>({n:it.n,sov:it.sov,st:it.st,src:"cs",s:it.s,e:it.e,people:it.st==="ppl"});
/* つながった線にする */
function chains(L){const {AO,AP}=D,key=i=>AP[2*i]*70001+AP[2*i+1];const na=new Map();const add=(k,i)=>{const l=na.get(k);if(l)l.push(i);else na.set(k,[i]);};
  for(const i of L){add(key(AO[i]),i);add(key(AO[i+1]-1),i);}
  const used=new Set(),out=[];for(const i0 of L){if(used.has(i0))continue;const st=key(AO[i0]);let node=st,cur=i0;const p=[];
    while(cur!=null){used.add(cur);const s=AO[cur],e=AO[cur+1]-1;if(key(s)===node){for(let j=s;j<e;j++)p.push([AP[2*j],AP[2*j+1]]);node=key(e);if(node!==st){}}else{for(let j=e;j>s;j--)p.push([AP[2*j],AP[2*j+1]]);node=key(s);}
      if(node===st){p.closed=true;break;}const nx=(na.get(node)||[]).find(x=>!used.has(x));if(nx==null){const x=Math.floor(0);const j=key(s)===node?s:e;p.push([AP[2*j],AP[2*j+1]]);}cur=nx;}
    out.push(p);}
  return out;}
function outline(test){const own=M.own,L=[];for(let i=0;i<D.nA;i++){const a=D.A[i]>=0&&test(own[D.A[i]]),b=D.B[i]>=0&&test(own[D.B[i]]);if(a!==b)L.push(i);}return chains(L);}
M.path=os=>{const s=new Set(os);return outline(o=>s.has(o)).map(p=>"M"+p.map(q=>q[0]+" "+q[1]).join("L")+"Z").join("");};
M.polisPath=n=>{const o=pzNow&&pzNow.find(q=>q.n===n);return o?o.d:null;};
let focName=null;
M.focus=(n,force)=>{if(n===focName&&!force)return;focName=n;foc.n=0;if(n&&D&&slice>=0){const c=pack(C.ink,2.2);fLB.n=0;const po=pzNow&&pzNow.find(q=>q.n===n);
    if(po)po._r.forEach(r=>fLB.poly(r,c,true));else{const s=new Set();D.N.forEach((m,o)=>{if(m===n)s.add(o);});outline(o=>o>=0&&s.has(o)).forEach(r=>fLB.poly(r,c,r.closed));}
    fLB.up(foc,gl.DYNAMIC_DRAW);foc.st=po?3:1;}M.req();};
M.modern=on=>{show.modern=on;mod.n=0;if(on&&D){const o=M.ownersAt(2024),L=[];const st=x=>x>=0&&D.ST[x]!=="ppl";for(let i=0;i<D.nA;i++){const a=D.A[i],b=D.B[i];if(a<0||b<0)continue;const x=o[a],w=o[b];if(x!==w&&st(x)&&st(w)&&D.SV[x]!==D.SV[w])L.push(i);}
    const b=new LB(32768),c=pack(C.cmp,1.7);chains(L).forEach(p=>b.poly(p,c,p.closed));b.up(mod);}M.req();};
M.compare=y=>{cmpY=y;cmpOwn=y==null||!D?null:M.ownersAt(y);if(M.y!=null)M.year(M.y,true,true);};
M.layers=o=>{let ch=false;for(const k in o)if(show[k]!==o[k]){show[k]=o[k];ch=true;}if(ch)M.req();};
M.pick=(x,y)=>{if(!D||slice<0)return null;
  for(const c of chunks){if(x<c.x0||x>c.x1||y<c.y0||y>c.y1)continue;for(let g=c.g0;g<c.g1;g++){const i=4*g,b=D.BB;if(x<b[i]||y<b[i+1]||x>b[i+2]||y>b[i+3])continue;
    for(let t=D.GI[g];t<D.GI[g+1];t+=3){const V=D.V,a=2*D.IX[t],q=2*D.IX[t+1],r=2*D.IX[t+2];const s=(m,n)=>(V[n]-V[m])*(y-V[m+1])-(V[n+1]-V[m+1])*(x-V[m]);const u=s(a,q),v=s(q,r),w=s(r,a);
      if((u>=0&&v>=0&&w>=0)||(u<=0&&v<=0&&w<=0)){const o=M.own[g];M.lastG=g;if(o<0)return null;
        if(M.pzO&&M.pzO.has(o)){const po=pzNow.find(p=>{let c=false;for(const r of p._r)if(inRing([x,y],r))c=!c;return c;});if(!po)return null;const it=M.items().find(k=>k.n===po.n&&!k.lg);return {n:po.n,sov:it?it.sov:po.n,st:"own",src:"cs",s:it?it.s:po.f,e:it?it.e:po.t,people:false};}
        return M.info(M.items().find(k=>k.o===o));}}}}
  return null;};

M.setData=d=>{D=M.D=d;palette=null;items=null;pzCols="";M.own=new Int32Array(d.nG);uOwn=new Int16Array(d.nU);pos=new Int32Array(d.nU).fill(-1);for(let i=0;i<d.nU;i++)pos[i]=d.TO[i]-1;
  const n=256*Math.ceil(d.nG/256)*4;colA=new Uint8Array(n);colB=new Uint8Array(n);M.sea=new Uint8Array(d.nG);d.SEA.forEach(g=>M.sea[g]=1);
  chunks=[];const T=800,tile=g=>Math.floor((d.LP[2*g+1]+14000)/T)*64+Math.floor((d.LP[2*g]+3000)/T);let c=null,k=null;
  for(let g=0;g<d.nG;g++){const t=tile(g);if(t!==k){k=t;c={g0:g,g1:g,x0:1e9,y0:1e9,x1:-1e9,y1:-1e9};chunks.push(c);}c.g1=g+1;if(d.GV[g+1]>d.GV[g]){const b=d.BB,i=4*g;c.x0=Math.min(c.x0,b[i]);c.y0=Math.min(c.y0,b[i+1]);c.x1=Math.max(c.x1,b[i+2]);c.y1=Math.max(c.y1,b[i+3]);}}
  M.ready=true;if(!M.lost)gpuData();if(cmpY!=null)cmpOwn=M.ownersAt(cmpY);};

/* ---------- 宗教分布（別の画像に描いて重ねる） ---------- */
M.rel=(img,rc)=>{if(M.lost)return;if(!img){show.rel=false;M.req();return;}show.rel=true;relRc=rc;if(!relT){relT=gl.createTexture();}gl.bindTexture(gl.TEXTURE_2D,relT);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
  freeSet(P.rq);const [x0,y0,x1,y1]=rc;P.rq=meshSet([x0,y0,x1,y0,x1,y1,x0,y1],[0,1,2,0,2,3]);M.req();};
M.relRect=()=>relRc;

/* ---------- 地形の起伏（陰影の画像を、見えている所だけ読み込んで重ねる） ---------- */
const RT=[{n:"all",r:[-2600,-13000,21400,5600]},{n:"col",r:[-2600,-13000,21400,5600]}];
for(let j=0;j<3;j++)for(let i=0;i<4;i++)RT.push({n:"s"+j+i,r:[-2600+6000*i,-13000+6200*j,3400+6000*i,-6800+6200*j]});
let rBusy=0,rTimer=0,rUse=0;
function rWant(){const s=view.K/100,x0=-view.TX/s,y0=-view.TY/s,x1=x0+view.W/s,y1=y0+view.H/s,fine=view.K*dpr>9.5;
  return RT.filter((t,i)=>i===0||(i===1?!show.terr&&!show.rel:fine&&t.r[0]<x1&&t.r[2]>x0&&t.r[1]<y1&&t.r[3]>y0));}
function rLoad(){rTimer=0;if(!M.on||M.lost||!show.relief)return;for(const t of rWant()){if(t.st||rBusy>1)continue;t.st=1;rBusy++;
    fetch("relief/"+t.n+".webp?v="+(M.reliefV||1)).then(r=>{if(!r.ok)throw 0;return r.blob();}).then(b=>createImageBitmap(b,{colorSpaceConversion:"none"})).then(im=>{rBusy--;if(M.lost){t.st=0;return;}
      const x=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,x);const c=t.n==="col";gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
      gl.texImage2D(gl.TEXTURE_2D,0,c?gl.RGBA8:gl.R8,c?gl.RGBA:gl.RED,gl.UNSIGNED_BYTE,im);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);im.close&&im.close();gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
      t.x=x;t.st=2;t.t0=performance.now();t.u=++rUse;
      const L=RT.filter(q=>q.st===2&&q.n[0]==="s"&&q!==t);if(L.length>7){const w=new Set(rWant());const o=L.filter(q=>!w.has(q)).sort((q,z)=>q.u-z.u)[0];if(o){gl.deleteTexture(o.x);o.st=0;o.x=null;}}
      M.req();rSoon(60);}).catch(()=>{rBusy--;t.st=3;setTimeout(()=>{if(t.st===3)t.st=0;},20000);rSoon(400);});}}
/* 指を動かしている間は読み込まず、止まってから */
function rSoon(ms){if(!show.relief)return;clearTimeout(rTimer);rTimer=setTimeout(rLoad,ms==null?260:ms);}
function drawRelief(ok){
  const w=rWant(),now=performance.now();let more=false;if(w.some(t=>!t.st))rSoon();
  const map=!show.terr&&!show.rel;
  const quad=t=>t.q||(t.q=meshSet([t.r[0],t.r[1],t.r[2],t.r[1],t.r[2],t.r[3],t.r[0],t.r[3]],[0,1,2,0,2,3]));
  gl.uniform1i(P.flat.u.T,0);gl.activeTexture(gl.TEXTURE0);
  if(map){const t=RT[1];if(t.st===2){gl.uniform1f(P.flat.u.tex,1);gl.uniform4f(P.flat.u.rc,...t.r);gl.bindTexture(gl.TEXTURE_2D,t.x);flat(quad(t));if(dark){gl.uniform1f(P.flat.u.tex,0);gl.uniform1f(P.flat.u.useU,1);gl.uniform4f(P.flat.u.u,.05,.07,.1,.55);gl.bindVertexArray(t.q.vao);gl.drawElements(gl.TRIANGLES,6,gl.UNSIGNED_INT,0);}}}
  gl.uniform1f(P.flat.u.tex,2);gl.blendFunc(gl.DST_COLOR,gl.SRC_COLOR);
  const z=Math.max(0,Math.min(1,(view.K-14)/40)),al=map?1.02-.34*z:dark?.95-.25*z:.78-.3*z,A=RT[0];
  const put=(t,q)=>{const f=t===A||A.st!==2?(reduce()?1:Math.min(1,(now-t.t0)/300)):1;if(f<1)more=true;t.u=++rUse;gl.uniform4f(P.flat.u.rc,...t.r);gl.bindTexture(gl.TEXTURE_2D,t.x);flat(quad(q),[255*al*f,0,0]);};
  const F=w.filter(t=>t.n[0]==="s");
  if(F.length)F.forEach(t=>{if(t.st===2)put(t,t);else if(A.st===2)put(A,t);});else if(A.st===2)put(A,A);
  gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.uniform1f(P.flat.u.tex,0);if(more)M.req();}

/* ---------- 描く ---------- */
/* 端末が追いつかないときだけ、下地の細かさを一段ずつ下げる */
let cap=3,pf=[],pl=0;
function pace(){const n=performance.now(),d=n-pl;pl=n;if(d>250||d<=0){pf.length=0;return;}pf.push(d);if(pf.length<24)return;const m=pf.slice().sort((a,b)=>a-b)[12];pf.length=0;if(m>27&&!document.hidden){const r=Math.min(window.devicePixelRatio||1,cap);if(r>1.01){cap=r>2?2:r>1.5?1.5:1;M.stats.cap=cap;M.view(view.K,view.TX,view.TY,view.W,view.H);}}}
M.view=(K,TX,TY,W,H)=>{view.K=K;view.TX=TX;view.TY=TY;view.W=W;view.H=H;const r=Math.min(window.devicePixelRatio||1,cap);const w=Math.round(W*r),h=Math.round(H*r);
  if(w!==cv.width||h!==cv.height){dpr=r;cv.width=w;cv.height=h;M.draw();}else{dpr=r;M.now();}};
/* 名前やピンと同じコマで描くため、呼ばれた処理の直後（画面に出る前）に描く */
let soon=false;
M.now=()=>{if(soon||!M.on||M.lost)return;soon=true;Promise.resolve().then(()=>{soon=false;M.draw();pace();});};
M.req=()=>{if(!raf&&M.on&&!M.lost)raf=requestAnimationFrame(()=>{raf=0;M.draw();pace();});};
function use(p){gl.useProgram(p.p);const s=view.K/100*dpr;gl.uniform2f(p.u.S,s,s);gl.uniform2f(p.u.O,view.TX*dpr,view.TY*dpr);gl.uniform2f(p.u.R,cv.width,cv.height);if(p.u.dp)gl.uniform1f(p.u.dp,dpr);}
function lines(set,dash,al){if(!set.n)return;gl.uniform2f(P.line.u.dash,dash?dash[0]:0,dash?dash[1]:0);gl.uniform1f(P.line.u.al,al||1);gl.bindVertexArray(set.vao);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,set.n);}
function flat(set,c){if(!set||!set.n)return;gl.uniform1f(P.flat.u.useU,c?1:0);if(c)gl.uniform4f(P.flat.u.u,c[0]/255,c[1]/255,c[2]/255,1);gl.bindVertexArray(set.vao);gl.drawElements(gl.TRIANGLES,set.n,gl.UNSIGNED_INT,0);}
M.draw=()=>{
  if(!M.on||M.lost||!cv.width)return;if(raf){cancelAnimationFrame(raf);raf=0;}
  if(dark!==isDark()){readTheme();buildBase();if(D&&slice>=0){pzCols="";M.year(M.y,true,true);}if(show.modern)M.modern(true);if(raf){cancelAnimationFrame(raf);raf=0;}}
  const n=c=>c.map(v=>v/255);
  if(fadeOn){mix=Math.min(1,(performance.now()-fadeT)/FADE);mix=mix*(2-mix);if(mix>=.999){mix=1;fadeOn=false;}}
  gl.viewport(0,0,cv.width,cv.height);gl.clearColor(...n(C.sea),1);gl.stencilMask(255);gl.clear(gl.COLOR_BUFFER_BIT|gl.STENCIL_BUFFER_BIT);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.disable(gl.STENCIL_TEST);
  use(P.line);lines(base.gr);
  gl.enable(gl.STENCIL_TEST);gl.stencilFunc(gl.ALWAYS,1,255);gl.stencilOp(gl.KEEP,gl.KEEP,gl.REPLACE);use(P.flat);gl.uniform1f(P.flat.u.tex,0);flat(base.land,C.land);
  gl.stencilOp(gl.KEEP,gl.KEEP,gl.KEEP);gl.stencilFunc(gl.EQUAL,1,1);
  const ok=D&&slice>=0;
  if(show.rel&&P.rq&&relT){gl.uniform1f(P.flat.u.tex,1);gl.uniform4f(P.flat.u.rc,...relRc);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,relT);gl.uniform1i(P.flat.u.T,0);flat(P.rq);gl.uniform1f(P.flat.u.tex,0);}
  else if(ok&&show.terr){
    use(P.fill);gl.uniform1f(P.fill.u.mx,mix);gl.uniform3f(P.fill.u.ink,...n(C.ink));gl.uniform3f(P.fill.u.cmp,...n(C.cmp));
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,P.tx[0]);gl.uniform1i(P.fill.u.T0,0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,P.tx[1]);gl.uniform1i(P.fill.u.T1,1);gl.activeTexture(gl.TEXTURE0);
    gl.bindVertexArray(P.cells);const s=view.K/100,x0=-view.TX/s,y0=-view.TY/s,x1=x0+cv.width/dpr/s,y1=y0+cv.height/dpr/s;let a=-1,b=-1;const fl=()=>{if(a>=0&&b>a)gl.drawElements(gl.TRIANGLES,b-a,gl.UNSIGNED_INT,a*4);a=-1;};
    for(const c of chunks){if(c.x1<x0||c.x0>x1||c.y1<y0||c.y0>y1){fl();continue;}if(a<0)a=D.GI[c.g0];b=D.GI[c.g1];}fl();
    if(P.pzn&&pz.n){gl.stencilMask(2);gl.stencilFunc(gl.EQUAL,3,1);gl.stencilOp(gl.KEEP,gl.KEEP,gl.REPLACE);gl.colorMask(false,false,false,false);use(P.flat);gl.bindVertexArray(P.pzi);gl.drawElements(gl.TRIANGLES,P.pzn,gl.UNSIGNED_INT,0);gl.colorMask(true,true,true,true);
      gl.stencilOp(gl.KEEP,gl.KEEP,gl.KEEP);gl.stencilFunc(gl.EQUAL,3,3);gl.uniform1f(P.flat.u.tex,0);flat(pz);use(P.line);lines(pzl);gl.stencilFunc(gl.EQUAL,1,1);}
  }
  if(show.relief){use(P.flat);drawRelief(ok);}
  use(P.line);if(ok&&show.terr)lines(bord);if(show.modern)lines(mod,[5,4]);
  gl.disable(gl.STENCIL_TEST);use(P.flat);gl.uniform1f(P.flat.u.tex,0);flat(base.lakes,C.sea);use(P.line);lines(base.lakeL);if(show.rivers)lines(base.riv);lines(base.coast);
  if(foc.n){gl.enable(gl.STENCIL_TEST);gl.stencilFunc(gl.EQUAL,foc.st,foc.st);lines(foc,[7,4]);gl.disable(gl.STENCIL_TEST);}
  gl.bindVertexArray(null);M.stats.n=(M.stats.n||0)+1;
  if(fadeOn)M.req();};

/* ---------- 読み込み ---------- */
M.load=(pBuf,done,fail)=>{
  pBuf.then(b=>{let w;const inl=()=>mapDecode(b).then(done,fail);
    try{const src='('+(async function(dec){onmessage=async e=>{try{const d=await dec(e.data);postMessage(d,Object.values(d).filter(v=>v&&v.buffer instanceof ArrayBuffer).map(v=>v.buffer));}catch(err){postMessage({err:String(err)});}};})+')('+mapDecode+');';
      w=new Worker(URL.createObjectURL(new Blob([src],{type:"text/javascript"})));}catch(_){return inl();}
    w.onmessage=e=>{w.terminate();if(e.data.err)fail(new Error(e.data.err));else done(e.data);};w.onerror=e=>{e.preventDefault&&e.preventDefault();w.terminate();inl();};w.postMessage(b);},fail);};
window.MAPGL=M;
