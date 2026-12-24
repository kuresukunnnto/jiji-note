# 格子 → 境界線（節点を固定してなめらかに）→ 本体と同じ形式のデータ
import sys,pickle,json,numpy as np,cv2,time
sys.path.insert(0,'/home/claude/chk');sys.path.insert(0,'/home/claude/ww')
from lib import *
import camp as c
from prev import name,ctrl
from scipy.ndimage import distance_transform_edt
t0=time.time();d=pickle.load(open('/tmp/ww.pkl','rb'));z=np.load('/tmp/ww.npz');lab=z['lab'].astype(np.int32)
LON0,LAT0,LON1,LAT1,PPD=d['box'];U=100/PPD;top=my(LAT1);H,W=lab.shape;NW=314
# 週ごとの持ち主（名前）
NM=[];ni={}
def nid(n):
    if n not in ni:ni[n]=len(NM);NM.append(n)
    return ni[n]
meta={}
T=np.full((len(d['TL']),NW),-1,np.int32)
for i,(b,t) in enumerate(zip(d['BASE'],d['TL'])):
    if b is None:continue
    k='0';ev=[(0,'0')]+[(w,d['CTL'][q]) for w,q in t]
    for j,(w,q) in enumerate(ev):
        n=name(b,q);T[i,w:]=nid(n)
        if n not in meta:meta[n]=(ctrl(n,b,q),'dep' if (q in c.CT) or (n in c.SPV and n not in c.FULL) else '')
u,inv=np.unique(T,axis=0,return_inverse=True);inv=inv.ravel();lab=np.where(lab<0,-1,inv[np.maximum(lab,0)]).astype(np.int32);print('種類',len(d['TL']),'→',len(u))
# 小さなかけらを周りに合わせる
def comps(lab):
    e=np.zeros((H,W),np.int32)
    from skimage.measure import label
    return label(lab,background=-2,connectivity=1)
for lim in (4,10):
    cc=comps(lab);ar=np.bincount(cc.ravel());sm=(ar<lim)[cc]&(lab>=0);j=distance_transform_edt(sm,return_distances=False,return_indices=True);lab=lab[j[0],j[1]]
cc=comps(lab);nc=cc.max();print('かたまり',nc,round(time.time()-t0));L=np.pad(cc,1);first=np.zeros(nc+1,np.int32);first[cc.ravel()]=lab.ravel()
# 角の点と辺
vE=L[1:-1,1:]!=L[1:-1,:-1]     # 縦の辺 (y, x) : 角(y,x)-(y+1,x)
hE=L[1:,1:-1]!=L[:-1,1:-1]     # 横の辺 (y, x) : 角(y,x)-(y,x+1)
W1=W+1;adj={}
deg=np.zeros((H+1,W1),np.uint8);deg[:-1]+=vE;deg[1:]+=vE;deg[:,:-1]+=hE;deg[:,1:]+=hE
vy,vx=np.nonzero(vE);hy,hx=np.nonzero(hE);print('辺',len(vy)+len(hy))
usedV=np.zeros_like(vE);usedH=np.zeros_like(hE);node=deg>2
def nxt(y,x):
    r=[]
    if x<W and hE[y,x] and not usedH[y,x]:r.append((0,y,x,y,x+1))
    if x>0 and hE[y,x-1] and not usedH[y,x-1]:r.append((0,y,x-1,y,x-1))
    if y<H and vE[y,x] and not usedV[y,x]:r.append((1,y,x,y+1,x))
    if y>0 and vE[y-1,x] and not usedV[y-1,x]:r.append((1,y-1,x,y-1,x))
    return r
def lr(y,x,Y_,X_):
    # 進む向きの左右（左・右の土地）
    if Y_==y:   # 横
        a=L[y,min(x,X_)+1];b=L[y+1,min(x,X_)+1];return (a,b) if X_>x else (b,a)
    m=min(y,Y_);a=L[m+1,x];b=L[m+1,x+1];return (b,a) if Y_>y else (a,b)
arcs=[];AB=[]
def walk(y,x,e):
    pts=[(x,y)];s=lr(y,x,e[3],e[4])
    while True:
        (usedV if e[0] else usedH)[e[1],e[2]]=True;y,x=e[3],e[4];pts.append((x,y))
        if node[y,x] or (x,y)==pts[0]:break
        q=nxt(y,x)
        if not q:break
        e=q[0]
    arcs.append(np.array(pts,float));AB.append(s)
ny,nx=np.nonzero(node)
for y,x in zip(ny.tolist(),nx.tolist()):
    for e in nxt(y,x):
        if not (usedV if e[0] else usedH)[e[1],e[2]]:walk(y,x,e)
for E,use,k in ((vE,usedV,1),(hE,usedH,0)):
    for y,x in zip(*[a.tolist() for a in np.nonzero(E&~use)]):
        if use[y,x]:continue
        walk(y,x,(k,y,x,y+1,x) if k else (k,y,x,y,x+1))
print('線',len(arcs),round(time.time()-t0))
def smooth(p):
    n=len(p);cl=(p[0]==p[-1]).all()
    if n<4:return p
    m=np.minimum(1,1)
    if cl:
        q=p[:-1];mid=(q+np.roll(q,-1,0))/2;q=mid
        for _ in range(2 if n<16 else 5):q=(np.roll(q,1,0)+2*q+np.roll(q,-1,0))/4
        return np.vstack([q,q[:1]])
    q=np.vstack([p[:1],(p[:-1]+p[1:])/2,p[-1:]])
    for _ in range(6 if n>8 else 3):q[1:-1]=(q[:-2]+2*q[1:-1]+q[2:])/4
    return q
def dp(p,tol):
    r=cv2.approxPolyDP(p.astype(np.float32).reshape(-1,1,2),tol,False).reshape(-1,2)
    return r
out=[];keep=[]
for p,s in zip(arcs,AB):
    cl=(p[0]==p[-1]).all();q=smooth(p)
    if cl:
        h=len(q)//2;a=dp(q[:h+1],.16);b=dp(q[h:],.16);r=np.vstack([a[:-1],b])
        if len(r)<4:i=np.linspace(0,len(q)-1,4).round().astype(int);r=q[i]
    else:r=dp(q,.16)
    P=np.c_[np.round(r[:,0]*U+LON0*100),np.round(top-r[:,1]*U)].astype(int)
    k=np.r_[True,(np.diff(P,axis=0)!=0).any(1)];P=P[k]
    out.append(P);keep.append(s)
# 節点を小さくなめらかに：線の端はそのまま。同じ点を2回通る輪は表示側で処理できる
bad=[i for i,P in enumerate(out) if len(P)<2 or ((P[0]==P[-1]).all() and len(P)<4)];print('つぶれた線',len(bad),'点',sum(map(len,out)))
# 組（かたまり）ごとの番号
gi={};TIx=[]
def g(cid):
    if cid==0 or first[cid]<0:return -1
    if cid not in gi:gi[cid]=len(TIx);TIx.append(int(first[cid]))
    return gi[cid]
A=[];B=[];aa=[]
for i,(P,(a,b)) in enumerate(zip(out,keep)):
    if len(P)<2:print('短い',P,a,b);continue
    ga,gb=g(a),g(b)
    if ga<0 and gb<0:continue
    aa.append(P);A.append(ga);B.append(gb)
AL="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_"
def ev(L):
    r=[]
    for n in L:
        while True:
            q=n&31;n>>=5;r.append(AL[q|32] if n else AL[q])
            if not n:break
    return ''.join(r)
us=sorted(set(TIx));ui={u_:i for i,u_ in enumerate(us)};OR=[-1]+list(range(len(NM)));TU=[]
# 年の代わりに 1000＋週。前と後ろにも1つずつ余分を置く
for i in us:
    r=u[i];Lx=[];py=0
    for y in np.r_[0,np.where(r[1:]!=r[:-1])[0]+1]:Lx+=[int(y)-py,int(r[y])+1];py=int(y)
    TU.append(ev(Lx))
S=[]
for i in range(len(NM)):
    k=np.where((u[us]==i).any(0))[0];S.append([1000+int(k[0]),1000+int(k[-1])] if len(k) else [1000,1000])
C0=load()[0];sv0=dict(zip(C0['N'],C0['SV']));en0=dict(zip(C0['N'],C0['EN']));st0=dict(zip(C0['N'],C0['ST']))
SV=[];ST=[]
for n in NM:
    s,t=meta[n];SV.append(sv0.get(s,s) if n!=s else sv0.get(n,n));ST.append(t or st0.get(n,''))
C=dict(a=[' '.join(map(str,np.r_[p[:1],np.diff(p,axis=0)].ravel())) for p in aa],A=A,B=B,E=[],H=[],N=NM,SV=SV,ST=ST,EN=[en0.get(n,'') for n in NM],S=S,Y=[1000+i for i in range(NW)],SEA=[],TU=TU,TI=ev([ui[t] for t in TIx]),OR=OR)
t=json.dumps(C,ensure_ascii=False,separators=(',',':')).replace('\\','\\\\').replace("'",'\\u0027');open('/home/claude/ww/ww_borders.js','w').write("self.CLDATA=JSON.parse('"+t+"');\n")
json.dump(NM,open('/home/claude/ww/names.json','w'),ensure_ascii=False,indent=0);print('組',len(TIx),'線',len(aa),'国',len(NM),round(time.time()-t0))
