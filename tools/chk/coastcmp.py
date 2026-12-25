import sys,json;sys.path.insert(0,'/home/claude/chk')
from lib import *
import numpy as np,cv2,pickle
d=json.load(open('/home/claude/ext/clio_bbox.geojson'))['features'];b=(-12,28,56,64);PP=6;top=my(b[3]);H=int((top-my(b[1]))*PP/100);W=(b[2]-b[0])*PP
ys=[y for y in range(-1500,1900,25)]
def polys(g):return [g['coordinates']] if g['type']=='Polygon' else g['coordinates'] if g['type']=='MultiPolygon' else []
src={y:np.zeros((H,W),np.uint8) for y in ys}
for f in d:
    p=f['properties'];Y_=[y for y in ys if p['FromYear']<=y<=p['ToYear']]
    if not Y_:continue
    m=np.zeros((H,W),np.uint8)
    for po in polys(f['geometry']):
        q=[np.round(np.array([[(c[0]-b[0])*PP-.5,(top-my(min(84,max(-84,c[1]))))*PP/100-.5] for c in r])*16).astype(np.int32) for r in po];cv2.fillPoly(m,q,1,shift=4)
    for y in Y_:src[y]|=m
L=landmask(*b,PP)[:H,:W];from collections import Counter,defaultdict
sea={'黒海':(27,40.8,42,47.3),'バルト海':(9.5,53.5,30.5,61),'エーゲ海':(22.5,35,27.5,41),'東地中海':(28,30,36.5,37),'西地中海':(-5.5,35,12,44.5),'アドリア海':(12.2,40,20,45.8),'北海':(-2,51,9,60),'カスピ海':(46,36.5,55,47.3)}
near=cv2.dilate((~L).astype(np.uint8),np.ones((9,9),np.uint8))>0
XX=b[0]+(np.arange(W)+.5)/PP;YY=np.array([float(ilat(top-(i+.5)*100/PP)) for i in range(H)])
for fn in ('/home/claude/east/borders_west.js','/home/claude/lite/borders.js'):
    C,Y,ow,TI,arcs=load(fn);O=ow[TI];R,_=raster(C,arcs,len(TI),*b,PP);R=R[:H,:W];ppl=np.array([s=='ppl' for s in C['ST']]+[True]);tot={};ex=Counter();acc=defaultdict(lambda:[0,0]);per=defaultdict(Counter)
    for y in ys:
        a=np.where(R>=0,O[np.maximum(R,0),int(np.searchsorted(Y,y,'right')-1)],-1);st=~ppl[a]&L;k=cv2.erode(1-src[y],np.ones((3,3),np.uint8))>0;bad=st&k&near
        for s,(x0,y0,x1,y1) in sea.items():
            m=np.ix_((YY>y0)&(YY<y1),(XX>x0)&(XX<x1));acc[s][0]+=int(bad[m].sum());acc[s][1]+=int((near&L)[m].sum())
            for i,n in zip(*np.unique(a[m][bad[m]],return_counts=True)):per[s][(C['N'][i],y)]+=int(n)
    print(fn.split('/')[-1]);
    for s,(p,q) in sorted(acc.items(),key=lambda t:-t[1][0]/t[1][1]):print('  ',s,f'{100*p/q:.1f}%',[(n,y,c) for (n,y),c in per[s].most_common(6)])
