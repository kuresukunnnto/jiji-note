import json,subprocess,math,numpy as np,cv2,os,pickle
from collections import defaultdict,Counter
P='/home/claude/lite/borders.js'
def load(P=P):
    C=json.loads(subprocess.run(['node','-e',"const m={};new Function('self',require('fs').readFileSync('%s','utf8'))(m);process.stdout.write(JSON.stringify(m.CLDATA))"%P],capture_output=True,text=True).stdout)
    AL="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_";MM={c:i for i,c in enumerate(AL)}
    def dv(st):
        o=[];n=sh=0
        for c in st:
            q=MM[c];n|=(q&31)<<sh;sh+=5
            if not q&32:o.append(n);n=sh=0
        return o
    Y=np.array(C['Y']);nY=len(Y);ow=np.full((len(C['TU']),nY),-1,np.int16)
    for i,s in enumerate(C['TU']):
        v=dv(s);yi=0
        for k in range(0,len(v),2):yi+=v[k];ow[i,yi:]=C['OR'][v[k+1]]
    TI=np.array(dv(C['TI']));arcs=[np.cumsum(np.array(t.split(),dtype=np.int64).reshape(-1,2),0) for t in C['a']]
    return C,Y,ow,TI,arcs
my=lambda la:math.log(math.tan(math.pi/4+la*math.pi/360))*18000/math.pi
ilat=lambda y:(2*math.atan(math.exp(y/18000*math.pi))-math.pi/2)*180/math.pi
def raster(C,arcs,nG,x0,la0,x1,la1,ppd):
    """区画番号の画像。線を塗り分け：左右の番号が分かるので、走査線で偶奇"""
    W=int((x1-x0)*ppd);yt,yb=my(la1),my(la0);H=int((yt-yb)/100*ppd);k=ppd/100
    ga=defaultdict(list);A,B=C['A'],C['B'];X0,X1=x0*100,x1*100
    keep=set()
    for q,p in enumerate(arcs):
        if p[:,0].max()>=X0 and p[:,0].min()<=X1 and p[:,1].max()>=yb and p[:,1].min()<=yt:keep|={A[q],B[q]}
    for q in range(len(arcs)):
        for g in {A[q],B[q]}:
            if g>=0 and g in keep and A[q]!=B[q]:ga[g].append(q)
    bb=np.full((H,W),-1,np.int32)
    # 大きい区画だけでもはみ出すので、輪ごとに fillPoly（偶奇）
    for g,L in ga.items():
        nd=defaultdict(list)
        for q in L:
            nd[tuple(arcs[q][0])].append(q);nd[tuple(arcs[q][-1])].append(q)
        us=set();R=[]
        for q in L:
            if q in us:continue
            us.add(q);p=[arcs[q]];st=tuple(arcs[q][0]);e=tuple(arcs[q][-1])
            while e!=st:
                n=next((z for z in nd[e] if z not in us),None)
                if n is None:break
                us.add(n);a=arcs[n] if tuple(arcs[n][0])==e else arcs[n][::-1];p.append(a[1:]);e=tuple(a[-1])
            R.append(np.concatenate(p))
        pts=[np.c_[(r[:,0]-X0)*k,(yt-r[:,1])*k].round().astype(np.int32).reshape(-1,1,2) for r in R]
        al=np.concatenate(pts)[:,0];a,b=al.min(0),al.max(0);a=np.maximum(a-1,0);b=np.minimum(b+2,[W,H])
        if (b<=a).any():continue
        m=np.zeros((b[1]-a[1],b[0]-a[0]),np.uint8);cv2.fillPoly(m,[x-a.reshape(1,1,2).astype(np.int32) for x in pts],1);bb[a[1]:b[1],a[0]:b[0]][m>0]=g
    return bb,(x0,yt,k)
def landmask(x0,la0,x1,la1,ppd):
    import geopandas as gpd
    if not hasattr(landmask,'g'):landmask.g=gpd.read_file('/home/claude/east/ne/geojson/ne_50m_land.geojson').geometry
    W=int((x1-x0)*ppd);yt,yb=my(la1),my(la0);H=int((yt-yb)/100*ppd);k=ppd/100;m=np.zeros((H,W),np.uint8)
    for g in landmask.g:
        for q in (g.geoms if hasattr(g,'geoms') else [g]):
            b=q.bounds
            if b[2]<x0 or b[0]>x1 or b[3]<la0 or b[1]>la1:continue
            rs=[np.array(r.coords) for r in [q.exterior,*q.interiors]];cv2.fillPoly(m,[np.c_[(r[:,0]*100-x0*100)*k,[(yt-my(max(-85,min(85,v))))*k for v in r[:,1]]].round().astype(np.int32) for r in rs],1)
    return m>0
