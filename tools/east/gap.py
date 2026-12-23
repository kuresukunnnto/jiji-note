import sys,re;sys.path.insert(0,'/home/claude/chk')
from lib import *
from shapely.geometry import LineString,Polygon
from shapely.ops import unary_union,polygonize
import shapely,time
t0=time.time()
C,Y,ow,TI,arcs=load('/home/claude/east/borders_cut.js')
out=[arcs[q] for q in range(len(arcs)) if (C['A'][q]<0)!=(C['B'][q]<0)]
ps=list(polygonize([LineString(p) for p in out]));print(len(out),len(ps),time.time()-t0)
b_=open('/home/claude/lite/index.html').read()
def rings(k):
    r=[]
    for d in re.search('"%s":"([^"]*)"'%k,b_).group(1).split('M')[1:]:
        v=[int(float(x)) for x in re.findall(r'-?\d+\.?\d*',d)];q=np.cumsum(np.array(v[:len(v)//2*2]).reshape(-1,2),0)
        if len(q)>2:r.append(Polygon(np.c_[q[:,0],-q[:,1]]).buffer(0))
    return r
def eo(R):
    R=sorted(R,key=lambda p:-p.area);t=shapely.STRtree(R);pos=[];neg=[]
    for i,p in enumerate(R):
        if p.is_empty:continue
        c=p.representative_point();n=sum(1 for j in t.query(c,predicate='within') if j!=i and R[j].area>p.area);(neg if n%2 else pos).append(p)
    return unary_union(pos).difference(unary_union(neg))
land=eo(rings('land'));print('land',land.bounds,land.area,time.time()-t0)

SE=set(C['SEA']);A=[(-1 if x in SE else x) for x in C['A']];B=[(-1 if x in SE else x) for x in C['B']]
oq=[q for q in range(len(arcs)) if (A[q]<0)!=(B[q]<0)];cg={max(A[q],B[q]) for q in oq}
from collections import defaultdict
ga=defaultdict(list)
for q in range(len(arcs)):
    if A[q]!=B[q]:
        for x in(A[q],B[q]):
            if x>=0:ga[x].append(q)
def gpoly(L):
    ls=[LineString(arcs[q]) for q in L];ps=list(polygonize(ls)) or list(polygonize(unary_union(ls)))
    return eo(ps) if len(ps)>1 else (ps[0] if ps else Polygon())
gp=[gpoly(ga[g]) for g in ga];print('coast groups',len(gp),sum(p.is_empty for p in gp),time.time()-t0)
gt=shapely.STRtree(gp)
w=shapely.box(-2600,my(-48),19500,my(82));LB=land.boundary.intersection(w)
net=shapely.union_all([LineString(arcs[q]) for q in oq]+[LB],grid_size=.01);fs=list(polygonize(net));print('faces',len(fs),time.time()-t0)
lk=unary_union(rings('lakes'));shapely.prepare(lk);shapely.prepare(land)
G=[]
for f in fs:
    if f.area<1.5:continue
    r=f.representative_point()
    if not land.contains(r) or lk.contains(r) or len(gt.query(r,predicate='within')):continue
    G.append(f)
a=np.array([p.area for p in G]);print(len(G),np.histogram(a,[1,5,15,50,200,1000,5000,3e4,1e9]),time.time()-t0)
for p in sorted(G,key=lambda p:-p.area)[:30]:c=p.representative_point();i=gt.query_nearest(c)[0];print(round(p.area),round(c.x/100,1),round(ilat(c.y),1),round(p.distance(gp[i]),1))
import pickle;pickle.dump(G,open('/home/claude/east/gaps.pkl','wb'))
