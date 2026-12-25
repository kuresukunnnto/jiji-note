# fixes.py の一覧どおりに、国境データを直す（線の引き直し・塗りかえ・年の追加・小さなかけらの片付け）
import sys,time,json,math,numpy as np,shapely
sys.path.insert(0,'/home/claude/chk');sys.path.insert(0,'/home/claude/east')
from lib import load,my,ilat
from shapely.geometry import LineString,Polygon,Point
from shapely.ops import unary_union,polygonize
from collections import defaultdict,Counter
from scipy.interpolate import splprep,splev
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
import fixes
t0=time.time();IN_='/home/claude/east/borders_cut.js';OUT='/home/claude/east/borders_fix.js'
C,Y,owu,TI,arcs=load(IN_);A,B=list(C['A']),list(C['B']);nG=len(TI);sea=set(C['SEA']);N,SV,ST,EN=C['N'],C['SV'],C['ST'],C['EN'];n0=len(N)
O=owu[TI].astype(np.int16)                          # 区画×年
P=fixes.P
# 年を足す
tol=lambda y:0 if y>=1900 else 2 if y>=1700 else 5 if y>=1000 else 9
need=set()
for p in P:
    for y in(p['y0'],p['y1']+1):
        if y<-2500 or y>2024:continue
        tt=min(tol(y),max(0,p['y1']-p['y0'])//4)
        if min(abs(int(v)-y) for v in Y)>tt and not any(abs(v-y)<=tt for v in need):need.add(y)
need|=set(fixes.YEARS)-set(Y.tolist());NY=np.array(sorted(set(Y.tolist())|need));src=np.searchsorted(Y,NY,'right')-1;src=np.maximum(src,0);
_t=np.load('/home/claude/east/truth_fix.npz');O[_t['g'],_t['s']]=_t['o'];print('元データにない領土を直した',len(_t['g']))      # truth*.py が作った一覧
O=O[:,src];Y=NY;nY=len(Y);print('年を追加',len(need),sorted(need))
def yr(y0,y1):
    f=lambda y:0 if y<Y[0] else nY if y>Y[-1] else int(np.abs(Y-y).argmin())
    a,b=f(y0),nY if y1>=2024 else f(y1+1)
    return a,max(b,a+(1 if y1>=y0 else 0))
nid={}
def ids(n):return [i for i,x in enumerate(N) if x==n]
def owner(n,ppl):
    k=(n,ppl)
    if k in nid:return nid[k]
    c=[i for i in ids(n) if (ST[i]=='ppl')==ppl]
    if not c and not ppl:c=ids(n)
    if c:i=c[0]
    else:i=len(N);N.append(n);SV.append(n);ST.append('ppl' if ppl else '');EN.append('@S:%s|%s|%s'%(n,n,'ppl' if ppl else ''));C['S'].append([0,0])
    nid[k]=i;return i
for p in P:
    if p.get('new'):p['id']=owner(p['new'],p['ppl'])
    if 'copy' in p:p['rid']={i:owner(p['ren'][n],False) if n in p['ren'] else i for n in p['want'] for i in ids(n)}
# ---- 多角形で切る ----
def nz(x,y,s):
    r=0
    for f,a,p in((1.1,1.,0),(2.3,.62,1.7),(4.7,.40,3.1),(9.3,.22,.6)):r=r+a*np.sin(f*(x*math.cos(p+s)+y*math.sin(p+s))+p*2+1.3*np.sin(f*.7*(y*math.cos(p-s)-x*math.sin(p-s))+s))
    return r
PG={}
def shp(poly):
    k=tuple(poly)
    if k in fixes.EXACT:
        if k not in PG:PG[k]=Polygon([(a*100,my(b)) for a,b in poly]).buffer(0)
        return PG[k]
    if k not in PG:
        q=np.array([(a*100,my(b)) for a,b in list(poly)+[poly[0]]]).T;tk,_=splprep(q,s=0,per=1,k=3);x,y=splev(np.linspace(0,1,900)[:-1],tk);x,y=np.array(x),np.array(y)
        x,y=x+nz(x/100,y/100,.9)*7,y+nz(x/100,y/100,2.6)*7;PG[k]=Polygon(np.c_[x,y]).simplify(.6).buffer(0)
    return PG[k]
for p in P:
    if p.get('cut'):shp(p['box'])
cuts=list(PG);G=[PG[k] for k in cuts];print('多角形',len(G))
ga=defaultdict(list)
for q in range(len(arcs)):
    if A[q]==B[q]:continue
    for g in(A[q],B[q]):
        if g>=0:ga[g].append(q)
def gpoly(L):
    r=Polygon()
    ps=list(polygonize([LineString(arcs[q]) for q in L if len(arcs[q])>1]))
    if not ps:return unary_union(list(polygonize(unary_union([LineString(arcs[q]) for q in L if len(arcs[q])>1]))))
    if len(ps)==1:return ps[0]
    ps.sort(key=lambda p:-p.area)
    for p in ps:r=r.symmetric_difference(Polygon(p.exterior).buffer(0))
    if r.area<1:r=unary_union(list(polygonize(unary_union([LineString(arcs[q]) for q in L if len(arcs[q])>1]))))
    return r
_gp0=gpoly
def ringpoly(L):                                        # 島や岬の多い輪：線で分けた面のうち、偶奇で内側のものを集める
    ls=[LineString(arcs[q]) for q in L if len(arcs[q])>1];u=unary_union(ls);c=np.concatenate([np.c_[a[:-1],a[1:]] for a in (arcs[q].astype(float) for q in L) if len(a)>1]);r=[]
    for f in polygonize(u):
        t=f.representative_point();y=t.y+1.23e-4;k=((c[:,1]>y)!=(c[:,3]>y));x=c[k,0]+(y-c[k,1])*(c[k,2]-c[k,0])/(c[k,3]-c[k,1])
        if (x>t.x).sum()%2:r.append(f)
    return unary_union(r)
RL={}
def gpoly(L):
    k=RL.get(id(L))
    return k if k is not None else _gp0(L)
for g in fixes.RING:RL[id(ga[g])]=ringpoly(ga[g]);print('輪',g,round(RL[id(ga[g])].area),RL[id(ga[g])].geom_type)
# 湖の形（地図に描いているのと同じ線）
import re
b_=open('/home/claude/lite/index.html').read();b_=re.search(r'"land":"([^"]*)"',b_).group(1);LK=[];LND=[]
for d in b_.split('M')[1:]:
    v=[int(float(x)) for x in re.findall(r'-?\d+\.?\d*',d)];q=np.cumsum(np.array(v[:len(v)//2*2]).reshape(-1,2),0)
    if len(q)>3:LND.append(q);LK.append(Polygon(np.c_[q[:,0],-q[:,1]]).buffer(0))
LANDB=None
LW=[]
for _,b in fixes.WATER:
    z=max((l for l in LK if b[0]*100-200<l.bounds[0] and l.bounds[2]<b[2]*100 and my(b[1])<l.centroid.y<my(b[3])),key=lambda l:l.area);z=max(z.geoms,key=lambda t:t.area) if hasattr(z,'geoms') else z;LW.append(z);print('湖',z.bounds,round(z.area))
nCut=len(G);G+=LW
bd=unary_union([g.exterior for g in G]);tr=shapely.STRtree([g.exterior for g in G])
gb={g:(min(arcs[q][:,0].min() for q in L),min(arcs[q][:,1].min() for q in L),max(arcs[q][:,0].max() for q in L),max(arcs[q][:,1].max() for q in L)) for g,L in ga.items()}
gk=[g for g in gb if g not in sea];bxs=shapely.box(*np.array([gb[g] for g in gk],float).T);h=np.unique(tr.query(bxs,predicate='intersects')[0])
poly={};Z=set()
for i in h:
    g=gk[i];pg=gpoly(ga[g])
    if pg.intersects(bd):poly[g]=pg;Z.add(g)
import pickle
GP=[p for p in pickle.load(open('/home/claude/east/gaps.pkl','rb')) if p.area>=4 and ilat(p.centroid.y)<73];gpt=shapely.STRtree(GP)
allg=[g for g in ga];ab=shapely.box(*np.array([gb[g] for g in allg],float).T)
gq,gi=gpt.query(ab,predicate='dwithin',distance=1.5)
for i in np.unique(gq):
    g=allg[i]
    if g in Z:continue
    pg=gpoly(ga[g])
    if any(pg.dwithin(GP[j],1.2) for j in gi[gq==i]):poly[g]=pg;Z.add(g)
sz_={g for g in Z if g in sea};print('海',sz_)
for q in range(len(arcs)):
    for x,y in((A[q],B[q]),(B[q],A[q])):
        if x in sz_ and y>=0 and y not in Z:
            pg=gpoly(ga[y])
            if not pg.is_empty:poly[y]=pg
            else:poly[y]=pg
            Z.add(y)
sm_=lambda g:(gb[g][2]-gb[g][0])*(gb[g][3]-gb[g][1])<900 or gb[g][2]-gb[g][0]<3 or gb[g][3]-gb[g][1]<3
for _ in range(6):
    ad={y for q in range(len(arcs)) for x,y in((A[q],B[q]),(B[q],A[q])) if x in Z and y>=0 and y not in Z and y not in sea and sm_(y)}
    if not ad:break
    for y in ad:poly[y]=gpoly(ga[y]);Z.add(y)
print('すき間',len(GP))
GRD=[p.boundary for p in GP]
LANDB=shapely.make_valid(unary_union([Polygon(np.c_[q[:,0],-q[:,1]]).buffer(0) for q in LND]))
for g in fixes.STRIP:
    if g not in poly:poly[g]=gpoly(ga[g]);Z.add(g)
    print('帯',g,round(poly[g].area),[LineString(arcs[q]).length for q in ga[g]][:3])
    if poly[g].is_empty:continue
    x0,y0,x1,y1=[int(v) for v in poly[g].bounds]
    if g in fixes.RING:                                 # 内海をぐるっと囲む大きな輪：岸の近くだけを0.3度ごとに切る
        nl=LANDB.intersection(shapely.box(x0-9,y0-9,x1+9,y1+9)).buffer(5);GRD.append(nl.boundary.intersection(poly[g]));q_=poly[g].intersection(nl)
        for x in range(x0//30*30,x1+30,30):GRD.append(LineString([(x,y0-5),(x,y1+5)]).intersection(q_))
        for y in range(y0//30*30,y1+30,30):GRD.append(LineString([(x0-5,y),(x1+5,y)]).intersection(q_))
        continue
    for x in range(x0//12*12,x1+12,12):GRD.append(LineString([(x,y0-5),(x,y1+5)]).intersection(poly[g]))
    for y in range(y0//12*12,y1+12,12):GRD.append(LineString([(x0-5,y),(x1+5,y)]).intersection(poly[g]))
print('切る区画',len(Z),round(time.time()-t0,1))
za=[q for q in range(len(arcs)) if A[q]!=B[q] and (A[q] in Z or B[q] in Z)];zs=set(za)
zu=unary_union([poly[g] for g in Z]).buffer(.01)
net=shapely.union_all([LineString(arcs[q]) for q in za]+[g.exterior.intersection(zu) for g in G]+GRD,grid_size=.01)
faces=list(polygonize(net));zl=list(Z);zt=shapely.STRtree([poly[g] for g in zl])
def gat(p):
    r=[zl[i] for i in zt.query(p,predicate='intersects')]
    return min(r,key=lambda g:poly[g].area) if r else None
prep=[shapely.prepared.prep(g) for g in G];gt=shapely.STRtree(G)
pid={};pts=[]
def P_(c):
    k=(round(c[0],6),round(c[1],6))
    if k not in pid:pid[k]=len(pts);pts.append(k)
    return pid[k]
abt=shapely.STRtree(ab)
def otherg(p):
    for i in abt.query(p,predicate='intersects'):
        h=allg[i]
        if h not in Z and gpoly(ga[h]).contains(p):return True
    return False
zat=shapely.STRtree([LineString(arcs[q]) for q in za]);slv=[];gaps=[];par=[];mem=defaultdict(set);newid={};side=defaultdict(list);used0=set();farea=Counter();rep={}
for f in faces:
    r=f.representative_point();g=gat(r);gw_=[i for i in gpt.query(r,predicate='within')]
    if g is None and not gw_ and not otherg(r):                                   # 線が重なっていて形が取れなかった所：まわりの線の両側の番号から決める
        cd=None;c=list(f.exterior.coords);nb=Counter();vt=Counter();vn=0
        for a_,b_ in zip(c[:-1],c[1:]):
            m_=Point((a_[0]+b_[0])/2,(a_[1]+b_[1])/2);w_=zat.query_nearest(m_,max_distance=.02)
            if not len(w_):continue
            u_=set()
            for q_ in w_:u_|={A[za[q_]],B[za[q_]]}
            cd=u_ if cd is None else cd&u_
            vn+=1;vt.update(u_)
            l_=math.hypot(b_[0]-a_[0],b_[1]-a_[1]) or 1
            for e_ in(.05,-.05):
                p_=Point(m_.x-(b_[1]-a_[1])/l_*e_,m_.y+(b_[0]-a_[0])/l_*e_)
                if not f.contains(p_):nb[gat(p_)]+=l_
        cd=[x for x in(cd or ()) if x in Z]
        if not cd and vn and vt.most_common(1)[0][0] in sea and vt.most_common(1)[0][1]>.6*vn:cd=[vt.most_common(1)[0][0]]
        if len(cd)>1:cd.sort(key=lambda x:nb[x])
        if cd and (f.area<20000 or (len(cd)==1 and cd[0] in sea)):g=cd[0];print('穴うめ',g,round(f.area,1),cd,round(r.x),round(r.y))
    if gw_ and (g is None or g in sea):
        k=('gap',len(slv));slv.append(k);newid[k]=nG+len(par);par.append(0);gid=newid[k];mem[gid]=set(int(i) for i in gt.query(r,predicate='intersects'));gaps.append(gid);rep[gid]=(f.area,r)
    elif g is None:gid=-9
    else:
        k=(g,frozenset(int(i) for i in gt.query(r,predicate='intersects')))
        if k[1]&{nCut+i for i in range(len(LW))}==frozenset() and any(poly[g].intersection(w).area>.6*poly[g].area for w in LW):k=(g,k[1],len(slv));slv.append(k)
        if g in fixes.STRIP:k=(g,k[1],len(slv));slv.append(k)
        if k not in newid:
            if k in slv:pass
            if g not in used0:newid[k]=g;used0.add(g)
            else:newid[k]=nG+len(par);par.append(g)
            mem[newid[k]]=set(k[1])
        gid=newid[k];
        if f.area>rep.get(gid,(0,))[0]:rep[gid]=(f.area,r)
    for rg in [f.exterior,*f.interiors]:
        c=[P_(k) for k in rg.coords]
        for a,b in zip(c[:-1],c[1:]):side[(min(a,b),max(a,b))].append(gid)
oth={}
for q in za:
    o=[x for x in(A[q],B[q]) if x not in Z]
    if o:oth[q]=o[0]
ol=list(oth);ot=shapely.STRtree([LineString(arcs[q]) for q in ol]);S=[];seen=set()
for l in net.geoms:
    c=list(l.coords)
    for a,b in zip(c[:-1],c[1:]):
        i,j=P_(a),P_(b);k=(min(i,j),max(i,j))
        if i==j or k in seen:continue
        seen.add(k);L=[x for x in side.get(k,[]) if x!=-9]
        if len(L)==2:
            if L[0]!=L[1]:S.append((i,j,L[0],L[1]))
        elif len(L)==1:
            m=Point((a[0]+b[0])/2,(a[1]+b[1])/2);w=ot.query_nearest(m,max_distance=.03);S.append((i,j,L[0],oth[ol[w[0]]] if len(w) else -1))
occ={};R=[None]*len(pts);nd={x for s in S for x in s[:2]};keepN=set()
for q in range(len(arcs)):
    if q not in zs:keepN.add(tuple(arcs[q][0]));keepN.add(tuple(arcs[q][-1]))
sp=sorted(((i,j) for i in range(-4,5) for j in range(-4,5)),key=lambda q:q[0]**2+q[1]**2)
for i in sorted(nd,key=lambda i:not(pts[i][0]==int(pts[i][0]) and pts[i][1]==int(pts[i][1]))):
    x,y=pts[i];ex=x==int(x) and y==int(y)
    for dx,dy in sp:
        k=(int(round(x))+dx,int(round(y))+dy)
        if k in occ or (not ex and k in keepN):continue
        occ[k]=i;break
    R[i]=k
adj=defaultdict(list)
for n,(i,j,g,h) in enumerate(S):adj[i].append(n);adj[j].append(n)
gp=lambda n:(min(S[n][2:]),max(S[n][2:]))
stop={i for i,L in adj.items() if len(L)!=2 or gp(L[0])!=gp(L[1]) or R[i] in keepN};done=set();na,nA_,nB_=[],[],[]
def walk(i,n):
    c=[i]
    while True:
        done.add(n);j=S[n][1] if S[n][0]==i else S[n][0];c.append(j)
        if j in stop:break
        o=[m for m in adj[j] if m!=n]
        if not o or o[0] in done:break
        i,n=j,o[0]
    na.append(np.array([R[k] for k in c]));nA_.append(S[n][2]);nB_.append(S[n][3])
for i in stop:
    for n in adj[i]:
        if n not in done:walk(i,n)
for n in range(len(S)):
    if n not in done:walk(S[n][0],n)
a2=[arcs[q] for q in range(len(arcs)) if q not in zs]+na;A2=[A[q] for q in range(len(arcs)) if q not in zs]+nA_;B2=[B[q] for q in range(len(arcs)) if q not in zs]+nB_
dg=defaultdict(Counter)
for p,x,y in zip(a2,A2,B2):
    for g in(x,y):
        if g>=0 and x!=y:
            for e in(0,-1):dg[g][tuple(int(v) for v in p[e])]+=1
bn=defaultdict(set)
for g,d in dg.items():
    for n,c in d.items():
        if c%2:bn[n].add(g)
pr=defaultdict(list)
for n,g in bn.items():pr[tuple(sorted(g))].append(n)
od=defaultdict(list)
for g,L in pr.items():
    if len(g)==1 and len(L)==2 and max(abs(L[0][0]-L[1][0]),abs(L[0][1]-L[1][1]))<9:a2.append(np.array(L));A2.append(g[0]);B2.append(-1);print('mend1',g,L)
    elif len(g)==2 and len(L)==2:a2.append(np.array(L));A2.append(g[0]);B2.append(g[1]);print('mend',g,L)
    else:
        for x_ in g:
            for n_ in L:od[x_].append(n_)
for x_,L in od.items():                             # 残った小さな口は、近い点どうしを結んで閉じる
    while len(L)>1:
        i,j=min(((i,j) for i in range(len(L)) for j in range(i+1,len(L))),key=lambda t:math.dist(L[t[0]],L[t[1]]));d_=math.dist(L[i],L[j])
        if d_>90:break
        a2.append(np.array([L[i],L[j]]));A2.append(x_);B2.append(-1);print('close',x_,L[i],L[j]);L=[v for k,v in enumerate(L) if k not in(i,j)]
    if L:print('ODD',x_,L)
O=np.concatenate([O,O[np.array(par,int)]]) if par else O;nT=len(O);print('区画',nG,'->',nT,round(time.time()-t0,1))
# ---- 区画の代表点・面積 ----
ga=defaultdict(list)
for q,(x,y) in enumerate(zip(A2,B2)):
    if x!=y:
        for g in(x,y):
            if g>=0:ga[g].append(q)
arcs=a2;rx=np.full(nT,1e9);ry=np.full(nT,1e9);ar=np.zeros(nT)
for g,L in ga.items():
    p=np.concatenate([arcs[q] for q in L]);x0,y0=p.min(0);x1,y1=p.max(0);ar[g]=(x1-x0)*(y1-y0)*.5
    if (x1-x0)>60 or (y1-y0)>60:
        pg=gpoly(L);r=(max(pg.geoms,key=lambda z:z.area) if hasattr(pg,'geoms') and len(pg.geoms) else pg).representative_point() if pg.area else None
        rx[g],ry[g]=(r.x,r.y) if r is not None else ((x0+x1)/2,(y0+y1)/2);ar[g]=pg.area
    else:rx[g],ry[g]=(x0+x1)/2,(y0+y1)/2
isea=np.zeros(nT,bool);isea[list(sea)]=True;rp=shapely.points(rx,ry)
print('代表点',round(time.time()-t0,1))
def inside(b):
    if b is None:return np.ones(nT,bool)
    if isinstance(b,tuple):return (rx>=b[0]*100)&(rx<=b[2]*100)&(ry>=my(b[1]))&(ry<=my(b[3]))
    return shapely.contains(Polygon([(a*100,my(c)) for a,c in b]),rp)
def cutin(k):
    i=cuts.index(tuple(k));m=shapely.contains(G[i],rp)
    for g,s in mem.items():m[g]=i in s
    return m
# 湖：水の区画は持ち主なし、岸からはみ出た細いかけらは、となりの国に
wat=[g for g,m in mem.items() if m&{nCut+i for i in range(len(LW))} and any(poly[p_].intersection(w).area>.6*poly[p_].area for w in LW for p_ in [g if g<nG else par[g-nG]])]
for lo,la in fixes.SEAG:
    d_=np.hypot(rx-lo*100,ry-my(la))+(ar<5e5)*1e9;wat.append(int(d_.argmin()))
sl={newid[k] for k in slv};print('水',wat,'はみ出し',len(sl))
O[wat]=-1;C['SEA']=sorted(sea|{int(w) for w in wat});sea=set(C['SEA']);isea[wat]=True;W_=set(wat)
sl0=set(sl)
for _ in range(14):
    if _>0:sl0=set(sl)
    for g in list(sl):
        w=Counter()
        for q in ga[g]:
            h=B2[q] if A2[q]==g else A2[q]
            if h>=0 and h not in sea and h not in sl0:w[h]+=float(np.hypot(*np.diff(np.asarray(arcs[q],float),axis=0).T).sum())
        if w:O[g]=O[w.most_common(1)[0][0]];sl.discard(g)
O[gaps]=np.where(np.isin(gaps,list(sl))[:,None],-1,O[gaps]) if gaps else 0
print('残り',len(sl))
nr=[g for g in range(nT) if g not in sl and not isea[g] and rx[g]<1e8 and (O[g]>=0).any()];nt=shapely.STRtree(rp[nr])
al_=[(q,x) for q in range(len(arcs)) for x in(A2[q],B2[q]) if x>=0 and A2[q]!=B2[q] and x not in sl and not isea[x]];lt=shapely.STRtree([LineString(arcs[q]) for q,_ in al_]);n_=0
for g in list(sl):
    q=lt.query_nearest(rp[g],max_distance=60)
    if len(q):O[g]=O[al_[q[0]][1]];n_+=1
print('となりの島などから',n_)
def at(lo,la):
    q=Point(lo*100,my(la))
    for g,L in ga.items():
        if g in sea or not L:continue
        x0=min(arcs[i][:,0].min() for i in L)
        if x0>q.x or max(arcs[i][:,0].max() for i in L)<q.x or min(arcs[i][:,1].min() for i in L)>q.y or max(arcs[i][:,1].max() for i in L)<q.y:continue
        if gpoly(L).contains(q):return g
    raise ValueError((lo,la))
def at_(lo,la):
    for d in(0,.07,-.07,.15,-.15,.25,-.25):
        for e in(0,.07,-.07,.15,-.15):
            try:return at(lo+d,la+e)
            except ValueError:pass
    raise ValueError((lo,la))
RP={pt:at_(*pt) for p in P for pt in ([p['ref']] if p.get('ref') else [])+(p.get('srcref') or [])}
orig=O.copy();rep_=[]
for p in P:
    a,b=yr(p['y0'],p['y1'])
    if 'wipe' in p:
        s=O[:,a:b];s[np.isin(s,[i for x in p['wipe'] for i in ids(x)])&~isea[:,None]&inside(p['box'])[:,None]]=-1;continue
    if 'rev' in p:
        m=inside(p['box'])&~isea;W=ids(p['rev']);n=0
        if a>0:
            pv=O[:,a-1]
            for t in range(a,b):
                k=m&np.isin(O[:,t],W)&(pv>=0);O[k,t]=pv[k];n+=k.sum()
        rep_.append((n,'rev',p['rev'],p['y0']));continue
    if 'copy' in p:
        c=O[:,int(np.searchsorted(Y,p['copy'],'right')-1)].copy();m=inside(p['box'])&~isea&np.isin(c,list(p['rid']));w=[i for x in p['only'] for i in ids(x)];n=0
        for t in range(a,b):
            k=m&np.isin(O[:,t],w);O[k,t]=[p['rid'][int(v)] for v in c[k]];n+=k.sum()
        rep_.append((n,'copy',p['copy'],p['y0']));continue
    m=(cutin(p['box']) if p['cut'] else inside(p['box']))&~isea
    if p.get('out'):m&=~cutin(p['out'])
    g=np.where(m)[0];s=O[g,a:b]
    if p.get('ref'):
        v=O[RP[p['ref']],a:b].copy();k=(s>=0)&(v>=0)
        if p['srcref'] or p['src']:
            z=np.isin(s,[i for x in p['src'] for i in ids(x)])
            for pt in p['srcref'] or []:z|=s==O[RP[pt],a:b]
            k&=z
        k&=s!=v;O[g,a:b]=np.where(k,v,s);rep_.append((int(k.any(1).sum()),'ref',p['ref'],p['y0']));continue
    if p.get('blank'):k=s<0
    else:k=np.isin(s,[i for x in p['src'] for i in ids(x)]) if p['src'] else s>=0
    s=np.where(k,p['id'],s);O[g,a:b]=s;rep_.append((int(k.any(1).sum()),p['new'],p['y0'],p['y1']))
print('効かなかった直し',[r[1:] for r in rep_ if r[0]==0])
# ---- 小さな空白の島：近くの陸地と同じに ----
bl=np.where((O<0).any(1)&~isea&(rx<1e8)&(ry<my(71))&(ry>my(-45)))[0];big=np.arange(1);tb=shapely.STRtree(rp[big]);tl={}
al=[q for q in range(len(arcs)) if A2[q]!=B2[q] and ((A2[q]>=0 and ar[A2[q]]>2500 and not isea[A2[q]]) or (B2[q]>=0 and ar[B2[q]]>2500 and not isea[B2[q]]))];ls=shapely.STRtree([LineString(arcs[q]) for q in al]);nf=0
for g in bl:
    if ar[g]>4e4 or 4200<rx[g]<6000 and ry[g]<my(-10):continue
    q=ls.query_nearest(rp[g],max_distance=260)
    if not len(q):continue
    q=al[q[0]]
    if g in(A2[q],B2[q]):continue
    o=max([x for x in(A2[q],B2[q]) if x>=0],key=lambda x:ar[x])
    k=O[g]<0;O[g,k]=O[o,k];nf+=1
print('埋めた島',nf,round(time.time()-t0,1))
e_=Y>=2025;O[:,e_]=O[:,[int(np.where(~e_)[0][-1])]]          # 2025年からあとは、その前と同じに
# ---- 直した所にできた細いかけらを片付ける ----
e1=np.array([x for x,y in zip(A2,B2) if x>=0 and y>=0 and x!=y]);e2=np.array([y for x,y in zip(A2,B2) if x>=0 and y>=0 and x!=y]);ew=np.array([np.hypot(*np.diff(np.asarray(p,float),axis=0).T).sum() for p,x,y in zip(arcs,A2,B2) if x>=0 and y>=0 and x!=y])
sm=isea[e1]|isea[e2];e1,e2,ew=e1[~sm],e2[~sm],ew[~sm];chg=(O!=orig);cut_=np.zeros(nT,bool);cut_[nG:]=True;cut_[list(mem)]=True;nx=0
ppl=np.array([s=='ppl' for s in ST])
for t in range(nY):
    ct=chg[:,t]
    if not ct.any():continue
    near=ct.copy();k=ct[e1]|ct[e2];near[e1[k]]=True;near[e2[k]]=True
    for it in range(3):
        o=O[:,t];k=o[e1]==o[e2];nc,lb=connected_components(coo_matrix((np.ones(k.sum()),(e1[k],e2[k])),shape=(nT,nT)),directed=False)
        sz=np.bincount(lb,ar,nc);has=np.zeros(nc,bool);has[lb[near]]=True;co=np.zeros(nc,int);co[lb]=o;bg=np.zeros(len(N)+1);np.maximum.at(bg,co,sz)
        c=has&(sz<9000)&(sz<bg[co]*.5)&(co>=0)
        if not c.any():break
        d=~k;wt=defaultdict(lambda:defaultdict(float))
        for x,y in((e1,e2),(e2,e1)):
            for i in np.where(d&c[lb[x]])[0]:wt[lb[x[i]]][int(o[y[i]])]+=ew[i]
        n=0;no=o.copy()
        for z,w in wt.items():
            v=max(((v_,l_) for v_,l_ in w.items() if v_>=0),key=lambda q:q[1],default=None)
            if v:no[lb==z]=v[0];n+=1
        O[:,t]=no;nx+=n
        if not n:break
for n_,y0_,y1_,b_ in fixes.POST:
    a,b=yr(y0_,y1_);m=np.where(inside(b_)&~isea)[0];q=O[m,a:b];O[m,a:b]=np.where(q>=0,owner(n_,False),q)
print('かけら',nx,round(time.time()-t0,1))
# ---- 書き出し ----
AL="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_"
def ev(L):
    r=[]
    for n in L:
        while True:
            q=n&31;n>>=5;r.append(AL[q|32] if n else AL[q])
            if not n:break
    return ''.join(r)
U,inv=np.unique(O,axis=0,return_inverse=True);inv=inv.ravel();OR=sorted(set(np.unique(U).tolist()));OR=[-1]+[x for x in OR if x>=0];oi={o:i for i,o in enumerate(OR)};TU=[]
for r in U:
    L=[];py=0
    for y in np.r_[0,np.where(r[1:]!=r[:-1])[0]+1]:
        if y==0 and r[0]==-1:continue
        L+=[int(y)-py,oi[int(r[y])]];py=int(y)
    TU.append(ev(L))
for i in range(len(N)):
    m=(U==i).any(0)
    if m.any():k=np.where(m)[0];C['S'][i]=[int(Y[k[0]]),int(Y[k[-1]+1])-1 if k[-1]+1<nY else 2025]
C['a']=[' '.join(map(str,np.r_[p[:1],np.diff(p,axis=0)].ravel())) for p in arcs];C['A']=[int(x) for x in A2];C['B']=[int(x) for x in B2];C['TI']=ev([int(x) for x in inv]);C['TU']=TU;C['OR']=OR;C['Y']=[int(y) for y in Y]
t=json.dumps(C,ensure_ascii=False,separators=(',',':')).replace('\\','\\\\').replace("'",'\\u0027');open(OUT,'w',encoding='utf8').write("self.CLDATA=JSON.parse('"+t+"');\n")
used={int(x) for x in np.unique(U)};print('年',nY,'時間表',len(TU),'国',len(used),'消えた名前',[N[i] for i in range(n0) if i not in used and i in set(np.unique(owu).tolist())]);json.dump([N[i] for i in range(n0,len(N))],open('newnames.json','w'),ensure_ascii=False);print('新しい名前',len(N)-n0,round(time.time()-t0,1))
