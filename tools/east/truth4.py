# 遠くに飛んだ領土の直し先を決める → /home/claude/east/truth_fix.npz（区画, 元の年番号, 新しい持ち主）
import pickle,numpy as np,shapely,sys,time
sys.path.insert(0,'/home/claude/chk')
from lib import *
from collections import Counter,defaultdict
t0=time.time();C,Y,owu,TI,arcs=load('/home/claude/east/borders_cut.js');O=owu[TI];N,EN,ST=C['N'],C['EN'],C['ST'];nG,nY=O.shape;DD=np.load('/tmp/DD.npy').astype(np.float16);Z=np.load('/tmp/truth.npz');pg,px,py,rows=[Z[k] for k in('pg','px','py','rows')];geo=pickle.load(open('/tmp/geo.pkl','rb'))
PPL=np.array([x=='ppl' for x in ST]);nm=Z['nm'];fa=np.searchsorted(Y,Z['fy']);fb=np.searchsorted(Y,Z['ty'],'right')
first=np.full(nG,-1);first[pg[::-1]]=np.arange(len(pg))[::-1];X=px[np.maximum(first,0)];Q=py[np.maximum(first,0)];P=shapely.points(X,Q);lat=np.degrees(2*np.arctan(np.exp(Q/18000*np.pi))-np.pi/2)
# 元の民族データ
pid={}
for i,n in enumerate(N):
    if ST[i]=='ppl':pid.setdefault(n,i)
isS=np.char.startswith(nm.astype(str),'@S:');
S=np.full((nG,nY),-1,np.int16)
for t,i in rows[isS[rows[:,1]]]:
    n=nm[i][3:]
    if n in pid:
        g=pg[t];v=S[g,fa[i]:fb[i]];v[v<0]=pid[n]
# 近くの元の国
R=[(a,b,n,g) for n,L in geo.items() for a,b,g in L if n[0]!='(' or True];tr=shapely.STRtree([r[3] for r in R]);ra=np.array([np.searchsorted(Y,r[0]) for r in R]);rb=np.array([np.searchsorted(Y,r[1],'right') for r in R])
en={};[en.setdefault(e,i) for i,e in enumerate(EN)]
ro=np.array([en.get(r[2],en.get(r[2].strip('()'),-1)) for r in R])
NORTH={'ノヴゴロド共和国','スウェーデン王国','ノルウェー王国（古王国）','カルマル同盟','モスクワ大公国','ロシア・ツァーリ国','ロシア帝国','ソ連','デンマーク','デンマーク＝ノルウェー','スカンディナヴィアの小王国','ノルド人','キエフ・ルーシ'}
nor=np.array([n in NORTH for n in N])
F=(DD>80);
F&=~((lat[:,None]>59)&nor[np.maximum(O,0)]);F&=(lat[:,None]<67)
gs=np.nonzero(F.any(1))[0];print('対象の区画',len(gs),'区画年',int(F.sum()));NEW=np.full((nG,nY),-1,np.int16)
near={};RG=np.array([r[3] for r in R],object)
for k0 in range(0,len(gs),1500):
    G_=gs[k0:k0+1500];qi,ri=tr.query(P[G_],predicate='dwithin',distance=60);cs=np.concatenate([np.zeros((len(G_),1),np.int32),np.cumsum(F[G_],1,dtype=np.int32)],1)
    k=(cs[qi,rb[ri]]>cs[qi,ra[ri]])&(ro[ri]>=0);qi,ri=qi[k],ri[k]
    if len(qi):
        d=shapely.distance(P[G_][qi],RG[ri])
        for q,r,x in zip(qi,ri,d):near.setdefault(int(G_[q]),[]).append((float(x),int(r)))
del rows
# となりの区画
A,B=np.array(C['A']),np.array(C['B']);ln=np.array([np.hypot(*np.diff(a.astype(float),axis=0).T).sum() for a in arcs]);nb=defaultdict(list);e=(A>=0)&(B>=0)&(A!=B)
for a,b,l in zip(A[e],B[e],ln[e]):nb[a].append((b,l));nb[b].append((a,l))
rest=[]
for g in gs:
    ss=np.nonzero(F[g])[0];L=sorted(near.get(g,[]))
    pv=O[g];pp=np.nonzero((pv>=0)&PPL[np.maximum(pv,0)])[0]
    for s in ss:
        o=O[g,s];y=Y[s];w=next((ro[r] for d,r in L if ra[r]<=s<rb[r] and ro[r]!=o and d<.5*DD[g,s]),-1)
        if w>=0:NEW[g,s]=w;continue
        if y>=1500 or (y>=1000 and DD[g,s]<150 and lat[g]>54):continue
        if S[g,s]>=0 and N[S[g,s]]==N[o]:NEW[g,s]=S[g,s];continue
        rest.append((g,s))
from scipy.spatial import cKDTree
XY=np.c_[X,Q];bs=defaultdict(list);[bs[s].append(g) for g,s in rest];rest=[];okp=first>=0
for s,G_ in bs.items():
    o=O[:,s];k=np.nonzero((o>=0)&PPL[np.maximum(o,0)]&okp)[0];G_=np.array(G_)
    if not len(k):rest+=[(g,s) for g in G_];continue
    d,j=cKDTree(XY[k]).query(XY[G_],k=min(5,len(k)))
    for g,dd,jj in zip(G_,d,j):
        if dd[0]<450:
            w=Counter();[w.update({int(o[k[q]]):1/(e+20)}) for e,q in zip(dd,jj) if e<dd[0]*1.5+30];NEW[g,s]=w.most_common(1)[0][0]
        else:
            pp=np.nonzero((O[g]>=0)&PPL[np.maximum(O[g],0)])[0];t=pp[np.argmin(abs(Y[pp]-Y[s]))] if len(pp) else -1
            if t>=0 and abs(Y[t]-Y[s])<=500:NEW[g,s]=O[g,t]
            else:rest.append((g,s))
print('決まらない',len(rest))
# まわりをほぼその国に囲まれた所・カルタゴのイベリアは残す
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
ea,eb,el=A[e],B[e],ln[e];keep=0
for s in range(nY):
    f=NEW[:,s]>=0
    if not f.any():continue
    o=O[:,s];k=f[ea]&f[eb]&(o[ea]==o[eb]);nc,lb=connected_components(coo_matrix((np.ones(k.sum()),(ea[k],eb[k])),shape=(nG,nG)),directed=False)
    i_=np.zeros(nc);t_=np.zeros(nc)
    for a,b in((ea,eb),(eb,ea)):
        q=f[a]&~f[b]&(o[b]>=0);np.add.at(t_,lb[a[q]],el[q]);q&=o[a]==o[b];np.add.at(i_,lb[a[q]],el[q])
    h=f&(i_[lb]>.8*np.maximum(t_[lb],1e-9))&(t_[lb]>0);NEW[h,s]=-1;keep+=int(h.sum())
m=np.array([n=='カルタゴ' for n in N])[np.maximum(O,0)]&(lat[:,None]<41)&(X[:,None]<300)&(Y[None]>=-240)&(Y[None]<=-207);NEW[m]=-1
print('囲まれていて残す',keep)
g,s=np.nonzero(NEW>=0);np.savez_compressed('/home/claude/east/truth_fix.npz',g=g.astype(np.int32),s=s.astype(np.int16),o=NEW[g,s],Y=Y)
b=(-27,-49,215,77);Rr,_=raster(C,arcs,nG,*b,8);La=landmask(*b,8)[:Rr.shape[0],:Rr.shape[1]];ld=np.bincount(Rr[(Rr>=0)&La],minlength=nG)
c=Counter();mx=defaultdict(Counter);yr=defaultdict(set);xy=defaultdict(list)
for a,t,v in zip(g,s,NEW[g,s]):
    if ld[a]:k=(N[O[a,t]],N[v]);c[k]+=int(ld[a]);mx[k][int(Y[t])]+=int(ld[a]);xy[k].append((X[a]/100,lat[a]))
print('直す数',len(g),round(time.time()-t0));[print(*k,'最大',max(mx[k].items(),key=lambda t:t[1]),min(mx[k]),max(mx[k]),np.round(np.mean(xy[k],0),1)) for k,n in sorted(c.items(),key=lambda t:-max(mx[t[0]].values()))[:120]]
