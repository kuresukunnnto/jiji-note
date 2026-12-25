# 本土から離れた飛び地を探す
import sys;from lib import *
import numpy as np,cv2
C,Y,ow,TI,arcs=load();O=ow[TI];N=C['N'];P=6;b=(-26,-40,190,72);R,_=raster(C,arcs,len(TI),*b,P);L=landmask(*b,P);R=np.where(L,R,-1);top=my(b[3]);S={}
for k,y in enumerate(Y):
    if y>int(sys.argv[1]):break
    a=np.where(R>=0,O[np.maximum(R,0),k],-1)
    for i in np.unique(a[a>=0]):
        if C['ST'][i]=='ppl':continue
        n,cc,st,ce=cv2.connectedComponentsWithStats((a==i).astype(np.uint8),connectivity=8)
        if n<3:continue
        m=1+int(st[1:,4].argmax());d=cv2.distanceTransform((cc!=m).astype(np.uint8),cv2.DIST_L2,3)
        for j in range(1,n):
            if j==m or st[j,4]<25:continue
            g=d[cc==j].min()
            if g>4:
                key=(N[i],round(ce[j][0]/P/3),round(ce[j][1]/P/3));e=S.setdefault(key,[int(y),int(y),int(st[j,4]),round(b[0]+ce[j][0]/P,1),round(float(ilat(top-ce[j][1]*100/P)),1),round(g/P,1)]);e[1]=int(y)
for q,e in sorted(S.items(),key=lambda t:t[1][0]):print(q[0],*e)
