# 元は空白なのに国がついている区画：その国の本来の領土からの距離を測る
import sys,pickle,numpy as np,shapely,time
sys.path.insert(0,'/home/claude/chk')
from lib import *
from collections import defaultdict,Counter
t0=time.time();C,Y,owu,TI,arcs=load('/home/claude/east/borders_cut.js');O=owu[TI];N,EN,ST=C['N'],C['EN'],C['ST'];nG,nY=O.shape;T=np.load('/tmp/T.npy');Z=np.load('/tmp/truth.npz');pg,px,py=Z['pg'],Z['px'],Z['py'];geo=pickle.load(open('/tmp/geo.pkl','rb'))
cx=np.bincount(pg,px,nG);cy=np.bincount(pg,py,nG);c=np.bincount(pg,minlength=nG);first=np.full(nG,-1);first[pg[::-1]]=np.arange(len(pg))[::-1]   # 代表は1点目
P=shapely.points(px[np.maximum(first,0)],py[np.maximum(first,0)])
DD=np.full((nG,nY),-1,np.float32);PPL=np.array([x=='ppl' for x in ST]);SY=np.array([e.startswith('@') for e in EN])
M=(O>=0)&(T==-1);M[M]=~(PPL|SY)[O[M]]
for o in np.unique(O[M]):
    m=M&(O==o);e=EN[o];L=geo.get(e,[])+geo.get('('+e+')',[])+(geo.get(e[1:-1],[]) if e[0]=='(' else [])
    if not L:DD[m]=-2;continue
    cache={}
    for s in np.nonzero(m.any(0))[0]:
        ii=tuple(i for i,r in enumerate(L) if r[0]<=Y[s]<=r[1]);
        if not ii:
            d=[min(abs(r[0]-Y[s]),abs(r[1]-Y[s])) for r in L];ii=(int(np.argmin(d)),)
        g=np.nonzero(m[:,s])[0]
        if ii not in cache:u=shapely.union_all([L[i][2] for i in ii]);shapely.prepare(u);cache[ii]=(u,{})
        u,k=cache[ii];n=[x for x in g if x not in k]
        if n:
            for x,v in zip(n,shapely.distance(P[n],u)):k[x]=v
        DD[g,s]=[k[x] for x in g]
np.save('/tmp/DD.npy',DD);print(round(time.time()-t0))
v=DD[M];print('分布',{k:int(((v>=a)&(v<b)).sum()) for k,(a,b) in {'名なし':(-3,-1),'<20':(0,20),'<50':(20,50),'<100':(50,100),'<200':(100,200),'<400':(200,400),'<800':(400,800),'800+':(800,1e9)}.items()})
b=(-27,-49,215,77);R,_=raster(C,arcs,nG,*b,8);La=landmask(*b,8)[:R.shape[0],:R.shape[1]];ld=np.bincount(R[(R>=0)&La],minlength=nG)
for lo,hi in ((-3,-1),(100,1e9)):
    q=(DD>=lo)&(DD<hi)&M;c=Counter();r={};
    for o in np.unique(O[q]):
        if not (((q&(O==o))*ld[:,None]).sum()):continue
        k=q&(O==o);w=(k*ld[:,None]);c[N[o]]+=int(w.sum());s=w.sum(0);r[N[o]]=(int(Y[s>0][0]),int(Y[s>0][-1]),int(s.max()),round(float((cx/np.maximum(np.bincount(pg,minlength=nG),1))[k.any(1)].mean()/100),1),round(float(ilat((cy/np.maximum(np.bincount(pg,minlength=nG),1))[k.any(1)].mean())),1))
    print('----',lo);[print(n,x,*r[n]) for n,x in c.most_common(110)]
