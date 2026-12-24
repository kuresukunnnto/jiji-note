# 一瞬だけ別の国になって元に戻る土地を探す
import sys;from lib import *
import numpy as np,collections
C,Y,ow,TI,arcs=load();N,ST=C['N'],C['ST'];O=ow[TI];PPD=6;L0,B0,L1,B1=-26,-10,150,72
R,_=raster(C,arcs,len(TI),L0,B0,L1,B1,PPD);L=landmask(L0,B0,L1,B1,PPD);R=np.where(L,R,-1);top=my(B1)
H,W=R.shape;g,cnt=np.unique(R[R>=0],return_counts=True);yy,xx=np.nonzero(R>=0);rr=R[yy,xx]
cx=np.bincount(rr,xx,minlength=len(TI));cy=np.bincount(rr,yy,minlength=len(TI));ar=np.bincount(rr,minlength=len(TI))
D=collections.defaultdict(list)
for t in g:
    o=O[t];k=np.r_[0,np.nonzero(o[1:]!=o[:-1])[0]+1,len(o)]
    for i in range(1,len(k)-2):
        a,x,b=o[k[i-1]],o[k[i]],o[k[i+1]];y0,y1=int(Y[k[i]]),int(Y[k[i+1]])
        if y1-y0<=20 and y0<1900 and y0>-1000 and x>=0 and a>=0 and b>=0 and a!=x and (a==b or (ST[a]=='ppl' and ST[b]=='ppl')) and ST[x]!='ppl':D[(N[x],y0,y1)].append(t)
res=[]
for (n,y0,y1),ts in D.items():
    a=ar[ts].sum()
    if a<40:continue
    s=int(np.searchsorted(Y,y0,'right')-1);tot=ar[[N[i]==n for i in np.maximum(O[:,s],0)]].sum()
    w=ar[ts];pr=collections.Counter()
    for t in ts:pr[N[O[t,s-1]]]+=int(ar[t])
    res.append((int(a),n,y0,y1,round(L0+(cx[ts].sum()/a)/PPD,1),round(float(ilat(top-(cy[ts].sum()/a)*100/PPD)),1),round(a/tot,2),pr.most_common(3)))
res.sort(reverse=True)
for r in res[:int(sys.argv[1]) if len(sys.argv)>1 else 90]:print(*r)
