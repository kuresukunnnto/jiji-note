import sys,importlib;D=importlib.import_module('data_'+sys.argv[1]);R=sys.argv[1]
import numpy as np,json,math,time,cv2
from geo import *
from rasterio.features import rasterize
from rasterio.transform import Affine
import os;os.makedirs('/home/claude/am/'+R,exist_ok=True);os.chdir('/home/claude/am/'+R)
t0=time.time();RAD=math.pi/180;U=2;X0=D.X0;Y0=D.Y0;W=(D.X1-X0)//U;Hh=(D.Y1-Y0)//U
yy=lambda la:-np.log(np.tan(np.pi/4+la*RAD/2))/RAD*100
m=lambda g:shapely.transform(g,lambda c:np.c_[c[:,0]*100,yy(np.clip(c[:,1],-60,76.0))])
L=[]
for f in('ne_10m_land','ne_10m_minor_islands'):
    for g in gpd.read_file(NE+f+'.geojson').geometry.buffer(0):
        if g.intersects(D.BOX):L.append(g.intersection(D.BOX))
land=unary_union(L);land=land.difference(D.CUT) if D.CUT is not None else land;parts=[g for g in land.geoms if g.geom_type=='Polygon'];print(W,Hh,'parts',len(parts))
def paint(g):
    if g.is_empty:return None
    g=m(g);b=g.bounds;c0=max(0,int((b[0]-X0)//U));c1=min(W,int((b[2]-X0)//U)+2);r0=max(0,int((b[1]-Y0)//U));r1=min(Hh,int((b[3]-Y0)//U)+2)
    if c1<=c0 or r1<=r0:return None
    return r0,r1,c0,c1,rasterize([(g,1)],out_shape=(r1-r0,c1-c0),transform=Affine(U,0,X0+c0*U,0,U,Y0+r0*U),fill=0,dtype='uint8').astype(bool)
d=gpd.read_file('/home/claude/ext/cliopatria/data/cliopatria.geojson');d=d[d.intersects(D.BOX)&~d.Name.str.startswith('(')];rec=[];un=set()
for _,r in d.iterrows():
    n=r.Name
    if (D.DROP is not None and n in D.DROP) or (D.DROP is None and n not in D.KEEP):continue
    g=r.geometry.buffer(0).intersection(D.BOX).difference(D.NAz)
    if g.area<.002:continue
    if n not in D.JA and n not in getattr(D,'SP',()) and n!='Portuguese Empire':un.add(n);continue
    rec.append([n,int(r.FromYear),int(r.ToYear),100+float(r.Area or 1e12)/1e9,'c',g])
print('unknown',un)
for n,f,t,g,sv,st,pr in D.O:rec.append([n+'|'+sv+'|'+st,f,t,pr,'o',g])
for i,(n,f,t,g) in enumerate(D.P):rec.append(['@S:'+n+'|'+n+'|ppl',f,t,g.area,'p',g])
print('rec',len(rec),round(time.time()-t0))
lg=np.zeros((Hh,W),np.uint8)
for g in parts:
    q=paint(g)
    if q:r0,r1,c0,c1,a=q;lg[r0:r1,c0:c1]|=a
    x,y=m(g.representative_point()).coords[0];r,c=int((y-Y0)//U),int((x-X0)//U)
    if 0<=r<Hh and 0<=c<W:lg[r,c]=1
near=cv2.dilate(lg,np.ones((19,19),np.uint8)).astype(bool)
sig=np.zeros((Hh,W),np.uint64);key=np.random.default_rng(7).integers(1,2**63,len(rec),dtype=np.uint64)
for i,r in enumerate(rec):
    q=paint(r[5])
    if q:r0,r1,c0,c1,a=q;sig[r0:r1,c0:c1][a]^=key[i]
dist,lab=cv2.distanceTransformWithLabels((1-lg).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);del dist
ys,xs=np.nonzero(lg);v=np.zeros(lab.max()+1,np.int64);v[lab[ys,xs]]=ys.astype(np.int64)*W+xs;del ys,xs
fl=sig.ravel();out=np.empty_like(sig)
for r in range(Hh):out[r]=fl[v[lab[r]]]
sig=out;del out,lab,v;sig[~near]=0
u,inv=np.unique(sig,return_inverse=True);inv=inv.reshape(Hh,W).astype(np.int32);inv[~near]=-1;print('sig',len(u),round(time.time()-t0))
inv.tofile('sig.i32');lg.tofile('land.u8');json.dump([W,Hh,X0,Y0,U],open('grid.json','w'));pickle.dump(rec,open('rec.pkl','wb'))
