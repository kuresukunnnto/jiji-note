import fs from 'fs';import zlib from 'zlib';import earcut from 'earcut';
const s=fs.readFileSync(process.env.SRC||'/home/claude/lite/borders.js','utf8');const m={};new Function('self',s)(m);const CL=m.CLDATA;
const AL="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_",M={};[...AL].forEach((c,i)=>M[c]=i);
const dv=str=>{const o=[];let n=0,sh=0;for(const c of str){const b=M[c];n|=(b&31)<<sh;sh+=5;if(!(b&32)){o.push(n);n=0;sh=0;}}return o;};
const U=CL.TU.map(st=>{const v=dv(st),a=[];let yi=0;for(let k=0;k<v.length;k+=2){yi+=v[k];a.push(yi,CL.OR[v[k+1]]);}return a;});
const TI=dv(CL.TI),nG=TI.length,nA=CL.a.length;
const arcs=CL.a.map(t=>{const v=t.split(' ').map(Number);let x=v[0],y=v[1];const p=[[x,-y]];for(let k=2;k<v.length;k+=2){x+=v[k];y+=v[k+1];p.push([x,-y]);}return p;});
const key=q=>q[0]*100003+q[1];
const ga=Array.from({length:nG},()=>[]);for(let i=0;i<nA;i++){if(CL.A[i]>=0)ga[CL.A[i]].push(i);if(CL.B[i]>=0&&CL.B[i]!==CL.A[i])ga[CL.B[i]].push(i);}
const inside=(p,pts)=>{let c=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};
const A2=p=>{let a=0;for(let i=0,j=p.length-1;i<p.length;j=i++)a+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return a/2;};
let open=0,dev=0,tot=0;
const groups=ga.map((L,g)=>{
  const na=new Map();for(const i of L)for(const q of [arcs[i][0],arcs[i].at(-1)]){const k=key(q);if(!na.has(k))na.set(k,[]);na.get(k).push(i);}
  const used=new Set(),rings=[];
  for(const i0 of L){if(used.has(i0))continue;const st=key(arcs[i0][0]);let node=st,cur=i0;const refs=[],pts=[];
    while(cur!=null){used.add(cur);const p=arcs[cur];const fwd=key(p[0])===node;refs.push(fwd?cur:~cur);const q=fwd?p:p.slice().reverse();for(let k=0;k<q.length-1;k++)pts.push(q[k]);node=key(q.at(-1));if(node===st)break;cur=(na.get(node)||[]).find(x=>!used.has(x));}
    if(node!==st){open++;}
    if(pts.length>=3)rings.push({refs,pts,a:A2(pts)});}
  rings.sort((a,b)=>Math.abs(b.a)-Math.abs(a.a));
  // 外側と穴に分ける
  const outs=[];rings.forEach(r=>{let par=null;for(const o of outs){const mid=[(r.pts[0][0]+r.pts[1][0])/2,(r.pts[0][1]+r.pts[1][1])/2];if(inside(mid,o.r.pts)&&!o.h.some(h=>inside(mid,h.pts)))par=o;}if(par)par.h.push(r);else outs.push({r,h:[]});});
  const refs=[],tris=[];let base=0,area=0;
  outs.forEach(o=>{const rs=[o.r,...o.h];const flat=[],holes=[];rs.forEach((r,i)=>{if(i)holes.push(flat.length/2);r.pts.forEach(q=>flat.push(q[0],q[1]));refs.push(r.refs);});
    const t=earcut(flat,holes);dev+=earcut.deviation?earcut.deviation(flat,holes,2,t)>0.001:0;tot++;t.forEach(i=>tris.push(i+base));base+=flat.length/2;area+=Math.abs(o.r.a)-o.h.reduce((s,h)=>s+Math.abs(h.a),0);});
  // ラベルの点（元の計算と同じ考え方）
  let lp=[0,0];if(outs.length){const p=outs[0].r.pts;let A=0,cx=0,cy=0;for(let i=0,j=p.length-1;i<p.length;j=i++){const f=p[j][0]*p[i][1]-p[i][0]*p[j][1];A+=f;cx+=(p[j][0]+p[i][0])*f;cy+=(p[j][1]+p[i][1])*f;}lp=A?[cx/(3*A),cy/(3*A)]:p[0];
    if(!inside(lp,p)){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;p.forEach(q=>{x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1]);});let bd=1e18,bp=p[0];for(let i=1;i<12;i++)for(let j=1;j<12;j++){const q=[x0+(x1-x0)*i/12,y0+(y1-y0)*j/12];if(inside(q,p)){const d=(q[0]-lp[0])**2+(q[1]-lp[1])**2;if(d<bd){bd=d;bp=q;}}}lp=bp;}}
  return {g,refs,tris,area,lp:lp.map(Math.round),nv:base};});
if(process.env.DUMP)fs.writeFileSync(process.env.DUMP,JSON.stringify(groups.map(o=>[o.area,o.lp[0],-o.lp[1]])));
// 描く範囲を絞れるよう、近い土地どうしを並べる
const T=800;const tile=o=>Math.floor((o.lp[1]+14000)/T)*64+Math.floor((o.lp[0]+3000)/T);
groups.sort((a,b)=>tile(a)-tile(b)||a.g-b.g);const nw=new Int32Array(nG);groups.forEach((o,i)=>nw[o.g]=i);
class W{constructor(){this.b=[];}u(n){while(n>127){this.b.push((n&127)|128);n>>>=7;}this.b.push(n);}s(n){this.u(n<0?((-n)*2-1):n*2);}}
const sec={};const S=n=>sec[n]=new W();
const an=S('an'),ap=S('ap'),AB=S('ab');let px=0,py=0,pa=0,pb=0;
arcs.forEach((p,i)=>{an.u(p.length);ap.s(p[0][0]-px);ap.s(p[0][1]-py);px=p[0][0];py=p[0][1];for(let k=1;k<p.length;k++){ap.s(p[k][0]-p[k-1][0]);ap.s(p[k][1]-p[k-1][1]);}
  const a=CL.A[i]<0?-1:nw[CL.A[i]],b=CL.B[i]<0?-1:nw[CL.B[i]];AB.s(a-pa);AB.s(b-pa);if(a>=0)pa=a;else if(b>=0)pa=b;});
const gr=S('gr'),gt=S('gt'),gl=S('gl'),ti=S('ti'),tu=S('tu');let pr=0;px=py=0;
groups.forEach(o=>{gr.u(o.refs.length);o.refs.forEach(r=>{gr.u(r.length);r.forEach(x=>{const i=x<0?~x:x;gr.u((Math.abs(i-pr)*2+(i<pr?1:0))*2+(x<0?1:0));pr=i;});});
  gt.u(o.tris.length/3);let q=0;o.tris.forEach(i=>{gt.s(i-q);q=i;});gl.s(o.lp[0]-px);gl.s(o.lp[1]-py);[px,py]=o.lp;ti.u(TI[o.g]);});
U.forEach(u=>{tu.u(u.length/2);let y=0;for(let k=0;k<u.length;k+=2){tu.u(u[k]-y);y=u[k];tu.u(u[k+1]+1);}});
const secs=Object.entries(sec).map(([k,w])=>[k,w.b.length]);
const head=Buffer.from(JSON.stringify({nG,nA,nU:U.length,nP:arcs.reduce((s,a)=>s+a.length,0),nV:groups.reduce((s,o)=>s+o.nv,0),nT:groups.reduce((s,o)=>s+o.tris.length/3,0),nUT:U.reduce((s,u)=>s+u.length/2,0),secs,SEA:(CL.SEA||[]).map(g=>nw[g]),N:CL.N,SV:CL.SV,ST:CL.ST,EN:CL.EN,S:CL.S,Y:CL.Y}));
const hl=Buffer.alloc(4);hl.writeUInt32LE(head.length);
const buf=Buffer.concat([hl,head,...Object.values(sec).map(w=>Buffer.from(w.b))]);
const z=zlib.gzipSync(buf,{level:9});fs.writeFileSync(process.env.BIN||'/home/claude/lite/map.bin',z);
console.log({nG,nA,open,dev,tot,verts:groups.reduce((s,o)=>s+o.nv,0),tris:groups.reduce((s,o)=>s+o.tris.length/3,0),raw:buf.length,gz:z.length},secs.map(([k,n])=>k+':'+n).join(' '));
