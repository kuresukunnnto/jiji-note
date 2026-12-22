# 1) すべての多角形を細かい格子に塗り、重なり方が同じ所を一つの区画にする
import numpy as np,json,math,geopandas as gpd,pandas as pd,time,pickle,cv2
from rasterio.features import rasterize
from rasterio.transform import Affine
from shapely.geometry import Polygon,box,Point
from shapely.ops import unary_union
import shapely
from data_e import *;from sengoku import SEED,H
t0=time.time();RAD=math.pi/180;U=2;X0=10200;X1=21400;Y0=-12026;W=(X1-X0)//U
yy=lambda la:-np.log(np.tan(np.pi/4+la*RAD/2))/RAD*100
Hh=int((yy(-49.0)-Y0)//U);print(W,Hh)
def m(g):return shapely.transform(g,lambda c:np.c_[c[:,0]*100,yy(np.clip(c[:,1],-60,76.0))])
WIN=box(102,-49.5,214,76)
land=gpd.read_file('ne/geojson/ne_10m_land.geojson').geometry.buffer(0);isl=gpd.read_file('ne/geojson/ne_10m_minor_islands.geojson').geometry.buffer(0)
L=[]
for g in list(land)+list(isl):
    for sh in (0,360):
        q=shapely.affinity.translate(g,sh) if sh else g
        if q.intersects(WIN):L.append(q.intersection(WIN))
land=unary_union(L)
NA=Polygon([(191.4,53),(214,50),(214,77),(191.8,77),(191.0,65)])   # 北アメリカ（この地図の範囲外）
land=land.difference(NA)
parts=[g for g in land.geoms if g.geom_type=='Polygon'];print('land parts',len(parts),time.time()-t0)
pickle.dump(parts,open('land_e.pkl','wb'))
def paint(g,win=None):
    if g.is_empty:return None
    g=m(g);b=g.bounds;c0=max(0,int((b[0]-X0)//U));c1=min(W,int((b[2]-X0)//U)+2);r0=max(0,int((b[1]-Y0)//U));r1=min(Hh,int((b[3]-Y0)//U)+2)
    if c1<=c0 or r1<=r0:return None
    a=rasterize([(g,1)],out_shape=(r1-r0,c1-c0),transform=Affine(U,0,X0+c0*U,0,U,Y0+r0*U),fill=0,dtype='uint8',all_touched=False)
    return r0,r1,c0,c1,a.astype(bool)
# 層を集める
rec=[]   # name, f, t, area, kind, sov, st, umb, geom
d=pd.read_pickle('clio_e.pkl')
df=gpd.read_file('/home/claude/ext/cliopatria/data/cliopatria.geojson')
B2=box(-180,-56,-146,82);w=df[df.intersects(B2)].copy();w['geometry']=w.geometry.buffer(0).intersection(B2).translate(360,0);w=w[~w.is_empty]
print('west pacific recs',len(w),sorted(set(w.Name))[:60])
for D in (d,w):
    for _,r in D.iterrows():
        n=r.Name.strip('()')
        if n in DROP:continue
        rec.append([n,int(r.FromYear),int(r.ToYear),float(r.Area or 1e12),'clio','','',r.Name.startswith('('),r.geometry])
a1=gpd.read_file('ne/geojson/ne_10m_admin_1_states_provinces.geojson');A1=lambda c,isos:unary_union(a1[(a1.adm0_a3==c)&(a1.iso_3166_2.isin(isos))].geometry.buffer(0))
from shapely.ops import voronoi_diagram
AREA={}
for pf,sd in SEED.items():
    g=A1('JPN',['JP-'+pf]).buffer(0.02)
    if len(sd)==1:AREA.setdefault(sd[0][0],[]).append(g);continue
    vor=voronoi_diagram(shapely.MultiPoint([(x,y) for _,x,y in sd]),envelope=g.envelope.buffer(3))
    for c in vor.geoms:
        for n,x,y in sd:
            if c.contains(Point(x,y)):AREA.setdefault(n,[]).append(c.intersection(g))
for n,gs in AREA.items():
    g=unary_union(gs)
    if n!='奄美' and g.bounds[1]<34 and g.bounds[2]>139:g=g.intersection(box(138,34.55,143,42))
    t=H[n]+[(1590,'豊臣政権'),(1603,None)]
    if n=='奄美':t=[(1467,'琉球王国'),(1609,None)]
    for i in range(len(t)-1):
        if t[i][0]<t[i+1][0]:rec.append(['@'+t[i][1],t[i][0],t[i+1][0]-1,1,'ovl',t[i][1],'',False,g])
hokk=A1('JPN',['JP-01'])
man=A1('CHN',['CN-HL','CN-JL','CN-LN']).union(Polygon([(116,40.3),(121,40.3),(123,46),(127,54),(115.5,50),(118,46)]).intersection(A1('CHN',['CN-NM','CN-HE']))).difference(box(120.9,38.5,122.4,39.5))
rec.append(['@満洲国',1932,1944,1,'ovl','大日本帝国','dep',False,man])
rec.append(['@琉球王国',1429,1466,1,'ovl','琉球王国','',False,unary_union(AREA['奄美'])])
for i,(n,f,t,g,sv,st) in enumerate(O[W0:W1]):q=wob(Polygon(g).buffer(0),.25);rec.append(['@'+n,f,min(t,2030),2+q.area/1e4,'ovl',sv,st,False,q])
for n,f,t,g,sv,st in O[:W0]+O[W1:]:rec.append(['@'+n,f,min(t,2030),2,'ovl',sv,st,False,wob(Polygon(g).buffer(0)) if n in('古朝鮮','夫余') else Polygon(g).buffer(0)])
for i,(n,f,t,g) in enumerate(P):rec.append(['@S:'+n,f,t-1 if t<2030 else 2030,1e9-i,'ppl',n,'ppl',False,wob(Polygon(g).buffer(0)) if Polygon(g).area>6 and '諸島' not in n else Polygon(g).buffer(0)])
AUS={k:A1('AUS',v).buffer(0.05) for k,v in dict(NSW=['AU-NSW','AU-ACT','AU-X02~'],VIC=['AU-VIC'],TAS=['AU-TAS'],SA=['AU-SA'],NT=['AU-NT'],WA=['AU-WA'],QLD=['AU-QLD']).items()}
for k,g in AUS.items():rec.append(['#'+k,-3400,2030,0,'zone','','',False,g])
print('records',len(rec),time.time()-t0)
# 陸の格子と、海岸の外側へののりしろ
lg=np.zeros((Hh,W),np.uint8)
for g in parts:
    q=paint(g)
    if q:r0,r1,c0,c1,a=q;lg[r0:r1,c0:c1]|=a
    x,y=m(g.representative_point()).coords[0];r,c=int((y-Y0)//U),int((x-X0)//U)
    if 0<=r<Hh and 0<=c<W:lg[r,c]=1
print('land px',int(lg.sum()))
near=cv2.dilate(lg,np.ones((19,19),np.uint8)).astype(bool)
sig=np.zeros((Hh,W),np.uint64);rng=np.random.default_rng(7);key=rng.integers(1,2**63,len(rec),dtype=np.uint64)
uniq={}
for i,r in enumerate(rec):
    q=paint(r[8])
    if q is None:continue
    r0,r1,c0,c1,a=q;sig[r0:r1,c0:c1][a]^=key[i]
print('painted',time.time()-t0)
# 海の格子は、いちばん近い陸の値
dist,lab=cv2.distanceTransformWithLabels((1-lg).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
ys,xs=np.nonzero(lg);v=np.zeros(lab.max()+1,np.int64);v[lab[ys,xs]]=ys.astype(np.int64)*W+xs
sig=sig.ravel()[v[lab]].reshape(Hh,W);sig[~near]=0
u,inv=np.unique(sig,return_inverse=True);inv=inv.reshape(Hh,W).astype(np.int32);inv[~near]=-1
print('signatures',len(u),time.time()-t0)
inv.tofile('sig.i32');lg.tofile('land.u8');json.dump([W,Hh,X0,Y0,U],open('grid.json','w'))
pickle.dump([r[:8] for r in rec],open('rec.pkl','wb'));pickle.dump([r[8] for r in rec],open('recg.pkl','wb'))
