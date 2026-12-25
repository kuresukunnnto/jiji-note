# 国境線のカクカク（長い直線・階段・とがった角）を、つながりを保ったまま自然な線に直す
import json,subprocess,math,numpy as np,time,os,shutil,sys
t0=time.time();P='/home/claude/lite/borders.js';RAW='/home/claude/east/borders_fix2.js'
C=json.loads(subprocess.run(['node','-e',"const m={};new Function('self',require('fs').readFileSync('%s','utf8'))(m);process.stdout.write(JSON.stringify(m.CLDATA))"%RAW],capture_output=True,text=True).stdout)
AL="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_";MM={c:i for i,c in enumerate(AL)}
def dv(st):
    o=[];n=sh=0
    for c in st:
        q=MM[c];n|=(q&31)<<sh;sh+=5
        if not q&32:o.append(n);n=sh=0
    return o
Y=np.array(C['Y']);nY=len(Y);ow=np.full((len(C['TU']),nY),-1,np.int32)
for i,s in enumerate(C['TU']):
    v=dv(s);yi=0
    for k in range(0,len(v),2):yi+=v[k];ow[i,yi:]=C['OR'][v[k+1]]
TI=np.array(dv(C['TI']));A=np.array(C['A']);B=np.array(C['B']);nA=len(A)
ppl=np.array([s=='ppl' for s in C['ST']]+[True]);svid={};sv=np.array([svid.setdefault(x or n,len(svid)) for x,n in zip(C['SV'],C['N'])]+[-1])
sea=np.zeros(len(TI)+1,bool);sea[C['SEA']]=True
arcs=[]
for t in C['a']:
    v=np.array(t.split(),dtype=np.int64).reshape(-1,2);arcs.append(np.cumsum(v,0).astype(float))   # y は北がプラス
lat=lambda y:(2*np.arctan(np.exp(y/100*np.pi/180))-np.pi/2)*180/np.pi
mid=np.array([a[len(a)//2] for a in arcs]);mla=lat(mid[:,1]);mlo=mid[:,0]/100
out=(A<0)|(B<0)|sea[A]|sea[B]
i24=int(np.searchsorted(Y,2024,'right')-1);early=Y<1885
pin=out.copy();early_vis=np.zeros(nA,bool);fz=np.zeros(nA);dur=np.zeros(nA);YL=np.diff(np.r_[Y,2026]).astype(float);YL[Y<-1000]*=.3;ever=np.zeros(nA,bool)
for s in range(0,nA,4000):
    k=np.arange(s,min(nA,s+4000));a=ow[TI[np.maximum(A[k],0)]];b=ow[TI[np.maximum(B[k],0)]]
    d=(a!=b)&~(ppl[a]&ppl[b]);fz[k]=(d&(ppl[a]|ppl[b])).sum(1)/np.maximum(d.sum(1),1);dur[k]=(d*YL).sum(1);early_vis[k]=(d&early).any(1);ever[k]=d.any(1)
    x,y=a[:,i24],b[:,i24];pin[k]|=(sv[x]!=sv[y])&~ppl[x]&~ppl[y]
pin|=(ever&~early_vis&(mla<38)&(mlo<100))         # 植民地時代の、本当にまっすぐな国境
pin|=(mlo>112)&(mla<-10.5)                          # オーストラリアの州境
pin|=(mlo<-26)&np.array([bool((np.abs(np.diff(a,axis=0)).max(1)[np.abs(np.diff(a,axis=0)).min(1)<4]>250).any()) for a in arcs])   # 緯線・経線にそった国境
print('arcs',nA,'pinned',pin.sum(),'outer',out.sum(),round(time.time()-t0,1))
# 点のつながり：端の点は座標で共有
H=4.;node={};X=[];L0=[];fix=[];ids=[]
FZ={}
def nd(p,f):
    k=(int(p[0]),int(p[1]));i=node.get(k)
    if i is None:i=node[k]=len(X);X.append(p);L0.append(0.);fix.append(f)
    elif f:fix[i]=True
    return i
for q,p in enumerate(arcs):
    f=bool(pin[q]);n=len(p);I=[nd(p[0],f)]
    seg=np.hypot(*(p[1:]-p[:-1]).T)
    for j in range(n-1):
        l=seg[j]
        if not f:
            L0[I[-1]]=max(L0[I[-1]],l);m=int(math.ceil(l/H))
            for t in range(1,m):X.append(p[j]+(p[j+1]-p[j])*t/m);L0.append(l);fix.append(False);I.append(len(X)-1)
        if j==n-2:I.append(nd(p[-1],f))
        else:X.append(p[j+1]);L0.append(0 if f else max(l,seg[j+1]));fix.append(f);I.append(len(X)-1)
        if not f:L0[I[-1]]=max(L0[I[-1]],l)
    ids.append(I)
    o_,a__=mlo[q],mla[q]
    zone=(36.5<o_<57 and 14.5<a__<33.5) or (-13<o_<37 and 14<a__<30.5) or (46<o_<100 and 41<a__<52) or (99<o_<120 and 38<a__<50)
    if not f and (fz[q]>.55 or zone):FZ[q]=2 if zone else 1
X=np.array(X);X0=X.copy();L0=np.array(L0);fix=np.array(fix);nV=len(X)
E1=np.concatenate([np.array(I[:-1]) for I in ids]);E2=np.concatenate([np.array(I[1:]) for I in ids])
EW=np.concatenate([np.full(len(I)-1,.01+min(6,dur[q]/60.)) for q,I in enumerate(ids)])
key=np.minimum(E1,E2)*nV+np.maximum(E1,E2);o_=np.lexsort((-EW,key));key=key[o_];EW=EW[o_];u=np.r_[True,key[1:]!=key[:-1]];ee=key[u];EW=EW[u]
E1=ee//nV;E2=ee%nV;ok=E1!=E2;E1=E1[ok];E2=E2[ok];EW=EW[ok]
deg=np.maximum(np.bincount(E1,EW,nV)+np.bincount(E2,EW,nV),1e-9)
def avg(v):return (np.bincount(E1,v[E2]*EW,nV)+np.bincount(E2,v[E1]*EW,nV))/deg
# まっすぐな国境の上にある端の点は、線に沿ってだけ動ける
pe={}
for q,I in enumerate(ids):
    if pin[q]:
        pe.setdefault(I[0],[]).append(I[1]);pe.setdefault(I[-1],[]).append(I[-2])
cp=np.bincount(np.concatenate([np.array([I[0],I[-1]]) for q,I in enumerate(ids) if not pin[q]]),minlength=nV)
SL=[]
for i,n in pe.items():
    if len(n)==2 and cp[i]:
        a,b=X[n[0]]-X[i],X[n[1]]-X[i];la_,lb_=math.hypot(*a),math.hypot(*b)
        if la_>3 and lb_>3 and np.dot(a,b)/la_/lb_<-.995:SL.append((i,*(b/lb_),.45*la_,.45*lb_))
SL=np.array(SL);SI=SL[:,0].astype(int);ST_=SL[:,1:3]
def slide(k):
    d=np.c_[avg2(X[:,0]),avg2(X[:,1])][SI]-X[SI];t=(d*ST_).sum(1)*k;cur=((X[SI]-X0[SI])*ST_).sum(1);t=np.clip(cur+t,-SL[:,3],SL[:,4]);X[SI]=X0[SI]+ST_*t[:,None]
FE=~(fix[E1]&fix[E2]);d2=np.maximum(np.bincount(E1[FE],EW[FE],nV)+np.bincount(E2[FE],EW[FE],nV),1e-9)
def avg2(v):return (np.bincount(E1[FE],v[E2[FE]]*EW[FE],nV)+np.bincount(E2[FE],v[E1[FE]]*EW[FE],nV))/d2
print('slide',len(SI))
print('verts',nV,'edges',len(E1),round(time.time()-t0,1))
ss=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
free=~fix
w1=ss((L0-4)/7)*free;w2=ss((L0-22)/50)*free
for _ in range(6):w1=np.where(free,.4*w1+.6*avg(w1),0);w2=np.where(free,.4*w2+.6*avg(w2),0)
gb_=((X0[:,0]>900)&(X0[:,0]<1330)&(X0[:,1]>5790)&(X0[:,1]<6240)&free)*1.   # ドイツ中部の小さな諸侯の国
for _ in range(6):gb_=np.where(free,.4*gb_+.6*avg(gb_),0)
def step(k,w):
    global X
    X=X+(k*w)[:,None]*(np.c_[avg(X[:,0]),avg(X[:,1])]-X)
# 1) 細かい階段・角：縮まないなめらか化
for _ in range(34):step(.55,w1);step(-.57,w1)
for _ in range(22):step(.5,w1)
for _ in range(14):step(.5,gb_)
# 2) 長い直線とその角：もっと大きく丸める
for _ in range(70):step(.55,w2);
fv=np.zeros(nV)
for q in FZ:fv[ids[q]]=1
zv=np.zeros(nV)
for q in FZ:
    if FZ[q]==2:zv[ids[q]]=1
fv=fv*free*np.maximum(zv,ss((L0-5)/14))
for _ in range(25):fv=np.where(free,.3*fv+.7*avg(fv),0)
for _ in range(420):
    step(.55,fv)
    if _%3==0:slide(.5)
cap=np.clip(L0*.55+3+fv*110,4,120);D=X-X0;l=np.hypot(*D.T);cap[SI]=1e9;X=X0+D*np.minimum(1,cap/np.maximum(l,1e-6))[:,None]
# 3) 長い直線に、場所だけで決まるゆるやかなゆらぎを足す（隣どうしの線が同じように動くので交差しない）
am=ss((L0-14)/90)*free
for _ in range(60):am=np.where(free,.4*am+.6*avg(am),0)
x,y=X[:,0]/100,X[:,1]/100
def nz(x,y,s):
    r=0
    for f,a,p in((1.1,1.,0),(2.3,.62,1.7),(4.7,.40,3.1),(9.3,.24,.6),(17.,.13,2.2)):
        r=r+a*np.sin(f*(x*math.cos(p+s)+y*math.sin(p+s))+p*2+1.3*np.sin(f*.7*(y*math.cos(p-s)-x*math.sin(p-s))+s))
    return r
X=X+np.c_[nz(x,y,0.),nz(x,y,2.1)]*(np.maximum(am,fv*.8)*8.5)[:,None]
X=X+np.c_[nz(x*7,y*7,.4),nz(x*7,y*7,2.9)]*(w1*1.7+gb_*1.6)[:,None]
for _ in range(2):step(.5,w1)
# 整数にもどす（ちがう端点が同じ場所に重ならないように）
used={};R=np.rint(X).astype(np.int64);nodes=list(node.values());nodes.sort(key=lambda i:not fix[i]);mv=0
sp=sorted(((i,j) for i in range(-3,4) for j in range(-3,4)),key=lambda q:q[0]**2+q[1]**2)
for i in nodes:
    for dx,dy in sp:
        k=(R[i,0]+dx,R[i,1]+dy)
        if k not in used:used[k]=i;break
    if (dx or dy):mv+=1
    R[i]=k
def rdp(p,tol):
    keep=np.zeros(len(p),bool);keep[0]=keep[-1]=True;st=[(0,len(p)-1)]
    while st:
        a,b=st.pop()
        if b-a<2:continue
        d=p[b]-p[a];l=math.hypot(*d);q=p[a+1:b]-p[a]
        h=np.abs(q[:,0]*d[1]-q[:,1]*d[0])/l if l>1e-9 else np.hypot(q[:,0],q[:,1])
        m=int(h.argmax())
        if h[m]>tol:m+=a+1;keep[m]=True;st+=[(a,m),(m,b)]
    return keep
a_=[];n0=n1=0
for q,I in enumerate(ids):
    if pin[q]:p=arcs[q].astype(np.int64).copy();p[0]=R[I[0]];p[-1]=R[I[-1]]
    else:
        f=X[I].copy();f[0]=R[I[0]];f[-1]=R[I[-1]];p=np.rint(f[rdp(f,.45)]).astype(np.int64)
        kk=np.r_[True,np.any(p[1:]!=p[:-1],1)];kk[-1]=True;p=p[kk]
        if len(p)>2 and (p[-1]==p[-2]).all():p=np.r_[p[:-2],p[-1:]]
        if I[0]==I[-1] and len(p)<4:p=arcs[q].astype(np.int64)
        elif len(p)<2:p=np.array([R[I[0]],R[I[-1]]])
    n0+=len(arcs[q]);n1+=len(p);d=np.diff(p,axis=0,prepend=0);d[0]=p[0];a_.append(' '.join(map(str,d.ravel())))
C['a']=a_
t=json.dumps(C,ensure_ascii=False,separators=(',',':')).replace('\\','\\\\').replace("'",'\\u0027')
open(P,'w',encoding='utf8').write("self.CLDATA=JSON.parse('"+t+"');\n")
mvd=np.hypot(*(X-X0).T);print('pts',n0,'->',n1,'nudged',mv,'moved p50/p95/max',np.percentile(mvd[free],[50,95,100]).round(1),'MB',len(t)/1e6,round(time.time()-t0,1))
