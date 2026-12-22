import sys,json,colorsys
from lib import *
from PIL import Image,ImageDraw,ImageFont
FT=ImageFont.truetype(subprocess.run("fc-list :lang=ja file | grep -i 'SansCJK' | head -1 | cut -d: -f1",shell=True,capture_output=True,text=True).stdout.strip(),12);FB=ImageFont.truetype(FT.path,20)
name,box,ys,cols,out=json.loads(sys.argv[1])
C,Y,ow,TI,arcs=load();ppd=box[4];R,_=raster(C,arcs,len(TI),*box[:4],ppd);L=landmask(*box[:4],ppd)
R=np.where(L,R,-1);col={}
def color(o):
    if o<0:return (225,225,225)
    if C['ST'][o]=='ppl':return (238,232,222)
    n=C['SV'][o] or C['N'][o];h=(hash_(n)*0.61803)%1;r,g,b=colorsys.hls_to_rgb(h,.72,.6);return tuple(int(v*255) for v in(r,g,b))
import zlib
hash_=lambda n:zlib.crc32(n.encode())%9973
T=[]
for y in ys:
    yi=int(np.searchsorted(Y,y,'right')-1);o=ow[TI,yi];O=np.where(R>=0,o[np.maximum(R,0)],-1).astype(np.int32);O[~L]=-2
    im=np.zeros((*O.shape,3),np.uint8);im[:]=(200,215,225)
    for k in np.unique(O):
        if k>-2:im[O==k]=color(k) if k>=0 else (255,60,60)
    ed=np.zeros(O.shape,bool);ed[:,1:]|=(O[:,1:]!=O[:,:-1]);ed[1:]|=(O[1:]!=O[:-1]);im[ed]=(60,60,60)
    I=Image.fromarray(im);d=ImageDraw.Draw(I)
    for k in np.unique(O):
        if k<0:continue
        m=(O==k).astype(np.uint8);n,lb,st,ce=cv2.connectedComponentsWithStats(m)
        for i in np.argsort(-st[1:,4])[:2]+1:
            if st[i,4]<ppd*ppd*.9:continue
            q=(lb==i).astype(np.uint8);dt=cv2.distanceTransform(q,cv2.DIST_L2,3);yy,xx=np.unravel_index(dt.argmax(),dt.shape);t=C['N'][k][:12];w=d.textlength(t,font=FT)
            d.text((min(max(1,xx-w/2),O.shape[1]-w-1),yy-7),t,font=FT,fill=(90,70,40) if C['ST'][k]=='ppl' else (0,0,0));
            if i==1:pass
    d.rectangle([0,0,78,24],fill='white');d.text((4,0),str(y),font=FB,fill=(160,0,0));T.append(I)
w,h=T[0].size;c=cols;r=-(-len(T)//c);S=Image.new('RGB',(w*c+4*c,h*r+4*r),'white')
for i,t in enumerate(T):S.paste(t,((i%c)*(w+4),(i//c)*(h+4)))
S.save(out);print(S.size)
