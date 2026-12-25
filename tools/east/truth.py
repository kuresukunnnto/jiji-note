# 元データ（Cliopatria）と、変換後の持ち主を、全区画・全年代で照合する
import sys,json,time,pickle,glob,numpy as np,shapely
sys.path.insert(0,'/home/claude/chk');sys.path.insert(0,'/home/claude/east')
from lib import *
from shapely.geometry import shape,Point
from collections import defaultdict,Counter
t0=time.time();C,Y,owu,TI,arcs=load('/home/claude/east/borders_cut.js');O=owu[TI];N,EN,ST=C['N'],C['EN'],C['ST'];nG=len(TI);A,B=C['A'],C['B'];sea=set(C['SEA'])
b=(-27,-49,215,77);PP=12;R,_=raster(C,arcs,nG,*b,PP);L=landmask(*b,PP)[:R.shape[0],:R.shape[1]];top=my(b[3])
# 代表点：陸の画素から最大5点
yy,xx=np.nonzero((R>=0)&L);rr=R[yy,xx];rng=np.random.default_rng(1);p=rng.permutation(len(rr));yy,xx,rr=yy[p],xx[p],rr[p];s=np.argsort(rr,kind='stable');yy,xx,rr=yy[s],xx[s],rr[s]
f=np.r_[True,rr[1:]!=rr[:-1]];st=np.nonzero(f)[0];k=np.arange(len(rr))-np.repeat(st,np.diff(np.r_[st,len(rr)]));m=k<5
pg=list(rr[m]);px=list(b[0]*100+(xx[m]+.5)*100/PP);py=list(top-(yy[m]+.5)*100/PP);has=set(rr.tolist())
lo=np.full((nG,2),1e9);hi=np.full((nG,2),-1e9)
for q,a in enumerate(arcs):
    if A[q]==B[q]:continue
    mn,mx=a.min(0),a.max(0)
    for g in(A[q],B[q]):
        if g>=0:lo[g]=np.minimum(lo[g],mn);hi[g]=np.maximum(hi[g],mx)
ga=defaultdict(list)
for q in range(len(arcs)):
    if A[q]!=B[q]:
        for g in(A[q],B[q]):
            if g>=0 and g not in has:ga[g].append(q)
from shapely.geometry import LineString;from shapely.ops import polygonize
for g,Lq in ga.items():
    if g in sea:continue
    ps=list(polygonize([LineString(arcs[q]) for q in Lq if len(arcs[q])>1]))
    if ps:r=max(ps,key=lambda z:z.area).representative_point();pg.append(g);px.append(r.x);py.append(r.y)
pg=np.array(pg);PT=shapely.points(px,py);tr=shapely.STRtree(PT);print('点',len(pg),round(time.time()-t0))
def merc(c):
    c=np.array(c,float);la=np.clip(c[:,1],-84,84);return np.c_[c[:,0]*100,np.degrees(np.log(np.tan(np.pi/4+np.radians(la)/2)))*100]
D=[]
src=[p for p in glob.glob('/tmp/cz/**/*.geojson*',recursive=True) if '__MAC' not in p]
F=json.load(open(src[0]))['features'];print('原本',len(F),F[0]['properties'],Counter(f['properties'].get('Type') for f in F))
F=[f for f in F if f['properties'].get('Type','POLITY')=='POLITY' and f['geometry']]
G2=[f for f in json.load(open('/home/claude/ext/clio_all.geojson'))['features'] if f['properties']['Name'].startswith('@S:')];print('民族など',len(G2));F=F+G2
rows=[];geo=defaultdict(list)
for i,f in enumerate(F):
    q=f['properties'];g=shapely.make_valid(shapely.transform(shape(f['geometry']),merc));geo[q['Name']].append((q['FromYear'],q['ToYear'],g)) if q['Name'][0]!='@' else None
    t=tr.query(g,predicate='intersects');rows.append(np.c_[t,np.full(len(t),i)].astype(np.int32))
print('重ね',round(time.time()-t0));np.savez('/tmp/truth.npz',pg=pg,px=px,py=py,rows=np.concatenate(rows),fy=[f['properties']['FromYear'] for f in F],ty=[f['properties']['ToYear'] for f in F],nm=np.array([f['properties']['Name'] for f in F]));pickle.dump(dict(geo),open('/tmp/geo.pkl','wb'))
