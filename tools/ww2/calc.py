# 町の日付 → 週ごとの持ち主（格子）
import sys,datetime as dt,numpy as np,cv2,time
sys.path.insert(0,'/home/claude/chk');sys.path.insert(0,'/home/claude/ww')
from lib import *
import camp as c
from scipy.interpolate import RBFInterpolator
from scipy.ndimage import map_coordinates,distance_transform_edt
t0=time.time();LON0,LON1,LAT0,LAT1=-26.1,214.1,-48.4,76.2;PPD=20;U=100/PPD
C,Y,ow,TI,arcs=load();N=C['N'];O=ow[TI]
R,_=raster(C,arcs,len(TI),LON0,LAT0,LON1,LAT1,PPD);H_,W_=R.shape;land=landmask(LON0,LAT0,LON1,LAT1,PPD)
top=my(LAT1);sl=lambda y:int(np.searchsorted(Y,y,'right')-1);at=lambda y:np.where(R>=0,O[np.maximum(R,0),sl(y)],-1).astype(np.int32)
NAMES=list(N);idx={}
def nid(n):
    if n not in idx:
        idx[n]=NAMES.index(n) if n in NAMES else len(NAMES)
        if idx[n]==len(NAMES):NAMES.append(n)
    return idx[n]
def ids(n):return [i for i,x in enumerate(NAMES) if x==n]
base=at(1939)
# 同じ名前の番号を1つに
for n in set(N):
    q=ids(n)
    if len(q)>1:
        for i in q[1:]:base[base==i]=q[0]
        idx[n]=q[0]
lon=LON0+(np.arange(W_)+.5)/PPD;yy=top-(np.arange(H_)+.5)*U
def gm(b):
    m=np.zeros((H_,W_),np.uint8)
    if b is None:return np.ones((H_,W_),bool)
    if isinstance(b,tuple):b=[(b[0],b[1]),(b[2],b[1]),(b[2],b[3]),(b[0],b[3])]
    p=np.array([[(a-LON0)*PPD-.5,(top-my(q))/U-.5] for a,q in b]);cv2.fillPoly(m,[np.round(p*16).astype(np.int32)],1,shift=4);return m>0
# 1939年8月末の出発点
cs=np.isin(at(1938),ids('チェコスロヴァキア'))&(base==nid(c.DE))
spl=gm([(17.05,48.6),(17.25,48.85),(17.9,49.0),(18.2,49.3),(18.6,49.55),(18.9,49.55),(23.5,49.5),(23.5,47.5),(16.9,47.5)])
base[cs&~spl]=nid('ベーメン・メーレン保護領');base[cs&spl]=nid('スロヴァキア共和国')
ch=(base==nid(c.JP))&np.isin(at(1936),ids('中華民国')+ids('中国共産党')+ids('中国国民党'));ch|=(base==nid(c.JP))&gm((108.4,18,111.2,20.3))
base[ch]=nid('中華民国（日本占領地）')
if 1:
    et=np.isin(at(1934),[i for i,n in enumerate(N) if 'エチオピア' in n])&(base==nid(c.LY));print('エチオピア',et.sum());base[et]=nid('エチオピア（イタリア領）')
# 海は、いちばん近い陸の持ち主でうめる（海岸線で切り取って描くため）
m=(base>=0)&(R>=0);d,(iy,ix)=distance_transform_edt(~m,return_indices=True);base2=base[iy,ix];far=d>14;print('格子',base.shape,round(time.time()-t0))
def fill(a):return np.where(far,-1,a[iy,ix])
base=fill(base)
D0=dt.date(1939,8,28)
def day(s):y=1939 if s[0]=='9' else 1940+int(s[0]);return (dt.date(y,int(s[1:3]),int(s[3:5]))-D0).days
cur=np.zeros((H_,W_),np.int16);CTL=['0'];cix={'0':0}
def ct(k):
    if k not in cix:cix[k]=len(CTL);CTL.append(k)
    return cix[k]
last=np.full((H_,W_),-1,np.int16);rng=np.random.default_rng(3)
def noise(sh,s):
    a=rng.standard_normal((sh[0]//s+4,sh[1]//s+4)).astype(np.float32);a=cv2.GaussianBlur(a,(0,0),1.1);a/=a.std();return cv2.resize(a,(sh[1],sh[0]),interpolation=cv2.INTER_CUBIC)
LOG=[]          # (週, 制御, マスクの場所)
sig=base.astype(np.uint64)*np.uint64(1000003);M1=np.uint64(0x9E3779B97F4A7C15)
def apply(mask,wk,k):
    global sig
    i=np.where(mask);w=wk[i] if isinstance(wk,np.ndarray) else np.full(len(i[0]),wk,np.int16)
    w=np.maximum(w,0);cur[i]=k;last[i]=w;LOG.append((i[0].astype(np.int16),i[1].astype(np.int16),w.astype(np.int16),k))
    v=(w.astype(np.uint64)+np.uint64(7))*M1^(np.uint64(k+13)*np.uint64(0xC2B2AE3D27D4EB4F))
    s=sig[i];s=(s^v)*np.uint64(0x100000001B3);s^=s>>np.uint64(29);sig[i]=s
bm={}
def bmask(b,nb=None):
    m=np.ones((H_,W_),bool) if b is None else np.isin(base,[nid(n) for n in b])
    return m
ETH=0
S0=lambda o:day(o['day'] if o['k']!='camp' else o['start'])
c.OPS.sort(key=S0)
SELF={k:v[1] for k,v in c.CT.items()}
def put(m,w,k):
    # 自分の国の土地なら「占領」ではなく本来の持ち主に戻す
    kn=CTL[k];self_=SELF.get(kn,kn);own=m&(base==nid(self_)) if self_ in NAMES else np.zeros_like(m)
    for q,kk in ((own&(cur!=0),0),(m&~own&(cur!=k),k)):
        if q.any():
            W=np.maximum(w if isinstance(w,np.ndarray) else np.full((H_,W_),w,np.int16),last);apply(q,W,kk)
def frm(fs):
    m=np.isin(cur,[ct(f) for f in fs])
    for f in fs:
        n=SELF.get(f)
        if n:m|=cur==ct(n);m|=(cur==0)&(base==nid(n))
    return m
for o in c.OPS:
    if o['k']=='like':
        a=fill(at(o['year']));m=bmask(o['base'])&gm(o['box'])&(a>=0)
        if o['only']:m&=np.isin(a,[i for n in o['only'] for i in ids(n)])
        w=day(o['day'])//7
        for v in np.unique(a[m]):
            n=NAMES[v];k=ct(n);put(m&(a==v),w,k)
        continue
    m=bmask(o['base'])&gm(o['box'])&(base>=0)
    if o.get('out') is not None:m&=~gm(o['out'])
    if o.get('frm'):m&=frm(o['frm'])
    if o.get('cede'):
        n,y,z=o['cede'];m&=~((base==nid(n))&(fill(at(y))!=nid(z)))
    if o.get('notown'):m&=~((cur==0)&np.isin(base,[nid(n) for n in o['notown']]))
    k=ct(o['ctrl']);m&=(cur!=k)
    if not m.any():print('!! 当たらない',o['ctrl'],o['day'] if o['k']=='set' else o['start']);continue
    if o['k']=='set':put(m,day(o['day'])//7,k);continue
    s,e=day(o['start']),day(o['end']);P=[];V=[]
    for p in o['pts'].split(';'):
        a,b,q=p.split();P.append((float(a)*100,my(float(b))));V.append(e+o['gap'] if q=='X' else min(max(day(q),s),e))
    P=np.array(P);V=np.array(V,float);u,ii=np.unique(P,axis=0,return_index=True);P,V=P[ii],V[ii]
    ys,xs=np.where(m);y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1;st=4
    gx=lon[x0:x1:st]*100;gy=yy[y0:y1:st];
    if len(gx)<2 or len(gy)<2:st=1;gx=lon[x0:x1]*100;gy=yy[y0:y1]
    if len(P)>=4:f=RBFInterpolator(P/500,V,kernel='linear',smoothing=.02,neighbors=min(40,len(P)))
    else:f=lambda q:V[((q[:,None]*500-P[None])**2).sum(-1).argmin(1)]
    X,Yg=np.meshgrid(gx,gy);T=f(np.c_[X.ravel(),Yg.ravel()]/500).reshape(X.shape).astype(np.float32)
    T=cv2.GaussianBlur(T,(0,0),1.0)
    T=cv2.resize(T,((x1-x0),(y1-y0)),interpolation=cv2.INTER_CUBIC) if st>1 else T
    sp=(e-s);T+=noise(T.shape,14)*min(1.6,sp*.03)+noise(T.shape,40)*min(2.5,sp*.03)
    q=T<=e+.5;mm=np.zeros((H_,W_),bool);mm[y0:y1,x0:x1]=q&m[y0:y1,x0:x1]
    W=np.zeros((H_,W_),np.int16);W[y0:y1,x0:x1]=np.floor(np.clip(T,s,e)/7).astype(np.int16)
    sub=m[y0:y1,x0:x1];g=mm[y0:y1,x0:x1]
    for t_,v in ((sub&~g,True),(g.copy(),False)):
        nn,cc,stt,_=cv2.connectedComponentsWithStats(t_.astype(np.uint8),connectivity=8)
        if nn<2:continue
        sm=np.where((stt[:,4]<(400 if o['base'] and c.SU in o['base'] else 120)))[0];sm=sm[sm>0]
        near=cv2.dilate((g if v else sub&~g).astype(np.uint8),np.ones((3,3),np.uint8))>0
        tch=np.unique(cc[near&t_]);sm=np.intersect1d(sm,tch);g[np.isin(cc,sm)&t_]=v
    mm&=W>=last*(last>=0);put(mm,W,k)
print('計算',len(LOG),round(time.time()-t0))
u,first,inv=np.unique(sig.ravel(),return_index=True,return_inverse=True);inv=inv.reshape(H_,W_).astype(np.int32);inv[base<0]=-1
print('時間表の種類',len(u))
# 代表の格子で時間表を作る
fy,fx=np.unravel_index(first,(H_,W_));TL=[[] for _ in u]
rep=np.full((H_,W_),-1,np.int32);rep[fy,fx]=np.arange(len(u))
for (a,b,w,k) in LOG:
    r=rep[a,b];j=np.where(r>=0)[0]
    for q in j:TL[r[q]].append((int(w[q]),k))
BASE=base[fy,fx]
np.savez_compressed('/tmp/ww.npz',lab=inv,land=land)
import pickle;pickle.dump(dict(TL=TL,BASE=[NAMES[b] if b>=0 else None for b in BASE],CTL=CTL,box=(LON0,LAT0,LON1,LAT1,PPD)),open('/tmp/ww.pkl','wb'));print(round(time.time()-t0))
