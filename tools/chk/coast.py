# 海ぞいの、まわりとちがう小さな持ち主・空白を年代ごとに探す
from lib import *
import cv2,collections,sys
def scan(b,ppd,ymin=-1500,f=None):
    C,Y,ow,TI,arcs=load(f) if f else load();N=C['N'];O=ow[TI];R,_=raster(C,arcs,len(TI),*b,ppd);L=landmask(*b,ppd);sea=~L
    ev=collections.defaultdict(list);k3=np.ones((5,5),np.uint8)
    for t in range(len(Y)):
        if Y[t]<ymin:continue
        o=np.where((R>=0)&L,O[np.maximum(R,0),t],-1);tot=collections.Counter(o[L].tolist())
        for x in np.unique(o[L]):
            n,lb,st,ce=cv2.connectedComponentsWithStats(((o==x)&L).astype(np.uint8),connectivity=8)
            for i in range(1,n):
                a=st[i,4]
                if a<6 or a>ppd*ppd*1.2:continue
                x0,y0,w,h=st[i,0]-3,st[i,1]-3,st[i,2]+6,st[i,3]+6;x0,y0=max(x0,0),max(y0,0)
                m=(lb[y0:y0+h,x0:x0+w]==i).astype(np.uint8);d=(cv2.dilate(m,k3)>0)&(m==0);nb=d&L[y0:y0+h,x0:x0+w]
                if x>=0 and (a>tot[x]*.6):continue
                iso=nb.sum()<4
                if x>=0 and iso:tag='島'
                else:tag='空白' if x<0 else ''
                q=collections.Counter(o[y0:y0+h,x0:x0+w][nb].tolist()).most_common(1)
                ev[(N[x] if x>=0 else '空白',round(b[0]+ce[i][0]/ppd,1),round(ilat(my(b[3])-ce[i][1]*100/ppd),1),tag)].append((int(Y[t]),int(a),N[q[0][0]] if q and q[0][0]>=0 else '-'))
    return ev
if __name__=='__main__':
    b=json.loads(sys.argv[1]);ev=scan(b,float(sys.argv[2]) if '.' in sys.argv[2] else int(sys.argv[2]))
    for k,v in sorted(ev.items(),key=lambda z:(z[0][3],z[1][0][0])):print(k[0],k[1],k[2],k[3],v[0][0],'-',v[-1][0],len(v),'px',max(a for _,a,_ in v),collections.Counter(n for *_,n in v).most_common(3))
