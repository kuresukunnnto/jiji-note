import cv2,numpy as np,os
a=cv2.imread('mpl_toolkits/basemap_data/shadedrelief.jpg')
# 太平洋側（180度より東）もつなぐ：経度 -30〜216
S=30;L0,L1=-30,216
a=np.concatenate([a[:, (180+L0)*S:], a[:, :(L1-180)*S]],1)
b,g,r=[a[:,:,i].astype(np.int16) for i in range(3)]
sea=((b-r)>22)&(b>150)&(b>=g)
sea=cv2.morphologyEx(sea.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
m=(1-cv2.dilate(sea,np.ones((3,3),np.uint8))).astype(np.float32)
gray=cv2.cvtColor(a,cv2.COLOR_BGR2GRAY).astype(np.float32)
def nb(x,s,w):
    d=4;h,ww=x.shape[:2];sm=lambda q:cv2.resize(q,(ww//d,h//d),interpolation=cv2.INTER_AREA)
    X=cv2.GaussianBlur(sm(x*(w if x.ndim==2 else w[:,:,None])),(0,0),s/d);W=cv2.GaussianBlur(sm(w),(0,0),s/d)
    return cv2.resize(X/np.maximum(W,1e-3)[(...,None) if x.ndim==3 else ...],(ww,h),interpolation=cv2.INTER_LINEAR)
sh=gray/np.maximum(nb(gray,14,m),1)
sh=np.where(m>0,sh,1.0)-1
# 山の細かい陰影。谷を暗く、尾根を明るく
out=np.clip(.5+np.where(sh<0,sh*1.15,sh*.95),0.08,.92)
out=(cv2.GaussianBlur(out,(0,0),.5)*255).astype(np.uint8)
def wt(s):
    h,ww=m.shape;q=cv2.GaussianBlur(cv2.resize(m,(ww//4,h//4),interpolation=cv2.INTER_AREA),(0,0),s/4);return cv2.resize(q,(ww,h))
af=a.astype(np.float32);col=nb(af,60,m)
col[wt(60)<.004]=(200,205,200)
for s_ in(20,5):
    w_=np.clip(wt(s_)*12,0,1)[:,:,None];col=col*(1-w_)+nb(af,s_,m)*w_
col=np.clip(col,0,255)
yy=lambda Y:np.degrees(2*np.arctan(np.exp(np.radians(Y)))-np.pi/2)
def warp(img,x0,x1,y1,y0,w,h):
    lon=x0+(np.arange(w)+.5)*(x1-x0)/w;Y=y1-(np.arange(h)+.5)*(y1-y0)/h;la=yy(Y)
    mx,my=np.meshgrid(((lon-L0)*S-.5).astype(np.float32),((90-la)*S-.5).astype(np.float32))
    return cv2.remap(img,mx,my,cv2.INTER_CUBIC if w>1700 else cv2.INTER_AREA,borderMode=cv2.BORDER_REPLICATE)
D='/home/claude/lite/relief';os.makedirs(D,exist_ok=True);tot=0
def save(n,i,q):
    global tot
    cv2.imwrite(f'{D}/{n}.webp',i,[cv2.IMWRITE_WEBP_QUALITY,q]);s=os.path.getsize(f'{D}/{n}.webp');tot+=s;print(n,s//1000,end=' ')
for r_ in range(3):
    for c in range(4):
        t=warp(out,-26+60*c,34+60*c,130-62*r_,68-62*r_,1800,1860);save(f's{r_}{c}',t,62)
ov=warp(cv2.GaussianBlur(out,(0,0),1.6),-26,214,130,-56,1920,1488);ov=np.clip((ov.astype(np.float32)-127.5)*1.5+127.5,10,245).astype(np.uint8);save('all',ov,66)
save('col',warp(cv2.GaussianBlur(col,(0,0),2),-26,214,130,-56,1600,1240).astype(np.uint8),72)
print('\ntotal',tot)
