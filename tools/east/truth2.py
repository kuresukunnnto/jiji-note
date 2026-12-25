import sys,pickle,numpy as np
sys.path.insert(0,'/home/claude/chk')
from lib import *
from collections import Counter,defaultdict
C,Y,owu,TI,arcs=load('/home/claude/east/borders_cut.js');O=owu[TI];N,EN,ST=C['N'],C['EN'],C['ST'];nG=len(TI);nY=len(Y)
Z=np.load('/tmp/truth.npz');pg,px,py,rows=[Z[k] for k in('pg','px','py','rows')];names,fn=np.unique(Z['nm'],return_inverse=True);names=list(names);fa=np.searchsorted(Y,Z['fy']);fb=np.searchsorted(Y,Z['ty'],'right');par=np.array([n.startswith('(') for n in names]);print('元の国',len(names))
en={};[en.setdefault(e,i) for i,e in enumerate(EN)]
print('対応なし',[n for n in names if n not in en][:40],sum(n not in en for n in names))
kind=Counter();blank=defaultdict(Counter);other=defaultdict(Counter);sea=set(C['SEA']);npt=np.bincount(pg,minlength=nG)
isS=np.array([n[0]=='@' for n in names]);cl=~isS[fn[rows[:,1]]];rows_S=rows[~cl];rows=rows[cl];rg=pg[rows[:,0]];od=np.argsort(rg,kind='stable');rg=rg[od];rf=rows[od,1];st0=np.searchsorted(rg,np.arange(nG+1))
en_i=np.array([en.get(n,-1) for n in names]);base=[n.strip('()') for n in names];SY=np.array([e.startswith('@') for e in EN]);PPL=np.array([x=='ppl' for x in ST])
bn=defaultdict(set);[bn[b].add(i) for i,b in enumerate(base)]
T=np.full((nG,nY),-9,np.int32)   # -1：元は空白、-2：まざり、-3：今の国と一致、0〜：元の国（names の番号）
for g in range(nG):
    if not npt[g] or g in sea:kind['点なし']+=nY;continue
    fs=rf[st0[g]:st0[g+1]];u,ct=np.unique(fs,return_counts=True);cn=defaultdict(lambda:np.zeros(nY,np.int16))
    for i,c in zip(u,ct):cn[fn[i]][fa[i]:fb[i]]+=c
    o=O[g];tot=np.zeros(nY,np.int32);best=np.full(nY,-1);bc=np.zeros(nY,np.int32);match=np.zeros(nY,bool)
    for n,v in cn.items():
        tot+=v;w=v*2-(1 if par[n] else 0);k=w>bc;best[k]=n;bc[k]=w[k]
        e=[i for i in(en.get(names[n]),en.get(base[n])) if i is not None]
        if e:match|=(v>0)&np.isin(o,e)
    r=np.where(match,-3,np.where(tot==0,-1,np.where(bc>=1.2*npt[g],best,-2)));T[g]=r
    st=(o>=0)&~PPL[o];sy=st&SY[o];kind['空白']+=int((o<0).sum());kind['民族（元は国）']+=int(((o>=0)&PPL[o]&(r>=0)).sum());kind['自作']+=int(sy.sum())
    q=st&~sy;kind['一致']+=int((q&(r==-3)).sum());kind['まざり']+=int((q&(r==-2)).sum())
    for s in np.nonzero(q&(r==-1))[0]:blank[N[o[s]]][int(Y[s])]+=1;kind['元は空白']+=1
    for s in np.nonzero(q&(r>=0))[0]:other[(N[o[s]],names[r[s]])][int(Y[s])]+=1;kind['別の国']+=1
np.save('/tmp/T.npy',T)
print(kind)
f=lambda D,n:[(k,sum(c.values()),min(c),max(c),max(c.values())) for k,c in sorted(D.items(),key=lambda t:-sum(t[1].values()))[:n]]
print('--元は空白');[print(*r) for r in f(blank,45)];print('--別の国');[print(*r) for r in f(other,70)]

