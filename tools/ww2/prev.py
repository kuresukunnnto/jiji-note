import sys,pickle,numpy as np,cv2,datetime as dt,colorsys
sys.path.insert(0,'/home/claude/ww')
import camp as c
from PIL import Image,ImageDraw,ImageFont
def load():
    d=pickle.load(open('/tmp/ww.pkl','rb'));z=np.load('/tmp/ww.npz');return d,z['lab'],z['land']
def name(b,k):
    if k=='0':return c.OWNNAME.get(b,b)
    if k[0]=='=':return k[1:]
    if k=='S' and b==c.HU:return 'ハンガリー王国（ソ連占領下）'
    if k in c.CT:return c.SHORT.get(b,b)+'（'+c.CT[k][0]+'）'
    return k
def own(d,w):
    r=[]
    for b,t in zip(d['BASE'],d['TL']):
        k='0'
        for ww,q in t:
            if ww<=w:k=d['CTL'][q]
        r.append(None if b is None else name(b,k))
    return r
def ctrl(n,b,k):return c.CT[k][1] if k in c.CT else c.SPV.get(n,n)
if __name__=='__main__':
    import json
    d,lab,land=load();lo0,la0,lo1,la1=json.loads(sys.argv[1]);L0,B0,L1,B1,P=d['box']
    import math
    my=lambda la:math.degrees(math.log(math.tan(math.pi/4+math.radians(la)/2)))*100
    x0,x1=int((lo0-L0)*P),int((lo1-L0)*P);y0,y1=int((my(B1)-my(la1))*P/100),int((my(B1)-my(la0))*P/100)
    a=lab[y0:y1,x0:x1];ld=land[y0:y1,x0:x1];ims=[];s=float(sys.argv[4]) if len(sys.argv)>4 else 1
    for q in sys.argv[2].split(','):
        y=1939 if q[0]=='9' else 1940+int(q[0]);w=(dt.date(y,int(q[1:3]),int(q[3:5]))-dt.date(1939,8,28)).days//7
        o=own(d,w);cc=np.zeros((len(o)+1,3),np.uint8);key=[];U={}
        for i,n in enumerate(o):
            if n is None:cc[i]=(220,220,220);key.append(-1);continue
            t=[z for z in d['TL'][i] if z[0]<=w];k=d['CTL'][t[-1][1]] if t else '0';sv=ctrl(n,None,k);occ=k in c.CT or (n in c.SPV and n not in c.FULL)
            import hashlib;h=int(hashlib.md5(sv.encode()).hexdigest(),16)%360
            h={'ナチス・ドイツ':0,'ソ連':140,'大日本帝国':45,'イギリス':215,'イタリア王国':280,'アメリカ合衆国':200}.get(sv,h)
            r=colorsys.hls_to_rgb(h/360,.82 if occ else .66,.55);cc[i]=[int(v*255) for v in r];key.append(U.setdefault(n,len(U)))
        im=cc[np.where(a<0,len(o),a)];im[~ld]=(200,214,226);kk=np.array(key+[-1])[np.where(a<0,len(o),a)]
        e=np.zeros(a.shape,bool);e[:,1:]|=(kk[:,1:]!=kk[:,:-1]);e[1:]|=(kk[1:]!=kk[:-1]);im[e&ld]=(60,60,60)
        I=Image.fromarray(im).resize((int(im.shape[1]*s),int(im.shape[0]*s)),Image.LANCZOS);D=ImageDraw.Draw(I);D.rectangle([0,0,96,20],fill='white');D.text((3,1),f'{y}-{q[1:3]}-{q[3:5]}',fill='#900',font=ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc',14));ims.append(I)
    cn=int(sys.argv[3]);W,H=ims[0].size;S=Image.new('RGB',(cn*W+cn*4,-(-len(ims)//cn)*(H+4)),'white')
    for i,I in enumerate(ims):S.paste(I,(i%cn*(W+4),i//cn*(H+4)))
    S.save('/home/claude/shots/w.png');print(S.size)
