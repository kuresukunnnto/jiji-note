import sys,importlib,os;R=sys.argv[1];D=importlib.import_module('data_'+R);os.chdir('/home/claude/am/'+R)
import numpy as np,json,math,pickle,collections,shapely
RAD=math.pi/180;W,Hh,X0,Y0,U=json.load(open('grid.json'));rec=pickle.load(open('rec.pkl','rb'))
lab=np.fromfile('lab.i32',np.int32).reshape(Hh,W);b=np.fromfile('grp.bin',np.int32);n=b[0];g=b[1:].reshape(n,3);lpx=g[:,1];rp=g[:,2]
lat=lambda y:(2*np.arctan(np.exp(-y/100*RAD))-np.pi/2)/RAD
lon=(X0+(rp%W+.5)*U)/100;la=lat(Y0+(rp//W+.5)*U);area=lpx*(U*1.1132*np.cos(la*RAD))**2
tree=shapely.STRtree(shapely.points(lon,la));mem=[[] for _ in range(n)]
for i,r in enumerate(rec):
    for k in tree.query(r[5],predicate='intersects'):mem[k].append(i)
adj=[collections.Counter() for _ in range(n)]
for a,c in((lab[:,:-1],lab[:,1:]),(lab[:-1],lab[1:])):
    m=(a!=c)&(a>=0)&(c>=0);k=a[m].astype(np.int64)*n+c[m];u,cc=np.unique(k,return_counts=True)
    for q,w in zip(u,cc):adj[q//n][q%n]+=int(w);adj[q%n][q//n]+=int(w)
per=np.array([sum(c.values()) for c in adj]);nb=[list(c.items()) for c in adj]
Z=[D.zone(lon[k],la[k]) for k in range(n)]
names={};NL=[]
def nid(x):
    if x not in names:names[x]=len(NL);NL.append(x)
    return names[x]
raw=[];EX=[1535,1542,1581,1641,1739,1776]
for k in range(n):
    S=[];P=[];cl=[];ov=[];pp=[]
    for i in mem[k]:
        r=rec[i];(cl if r[4]=='c' else ov if r[4]=='o' else pp).append(r)
    def f0(r):return D.START.get((r[0],r[1]),r[1])
    ev=sorted({f0(r) for r in cl}|{r[2]+1 for r in cl});t=[]
    for y in ev:
        a=[r for r in cl if f0(r)<=y<=r[2]]
        o=min(a,key=lambda r:(r[1]!=f0(r) and 0 or 0, -f0(r) if r[1]!=f0(r) else 0, r[3]))[0] if a else None
        if not t or t[-1][1]!=o:t.append([y,o])
    i=1
    while i<len(t)-1:
        if t[i][1] is None and t[i+1][0]-t[i][0]<=(25 if t[i-1][1]==t[i+1][1] else 6):
            if t[i-1][1]==t[i+1][1]:del t[i:i+2]
            else:t[i+1][0]=t[i][0];del t[i]
        else:i+=1
    ys=sorted({-3400}|{y for y,_ in t}|{y for r in ov+pp for y in(r[1],r[2]+1)}|(set(EX) if cl else set()));out=[];ppl=[]
    for y in ys:
        if y>2029:continue
        c=None
        for yy,o in t:
            if yy<=y:c=o
            else:break
        a=[r for r in ov if r[1]<=y<=r[2]]
        f=min(a,key=lambda r:r[3])[0] if a else D.ren(c,Z[k],y) if c else None
        q=[r for r in pp if r[1]<=y<=r[2]];out.append((y,nid(f) if f else -1));ppl.append((y,nid(min(q,key=lambda r:r[3])[0]) if q else -1))
    raw.append((out,ppl))
Y=sorted({y for a,_ in raw for y,_ in a});nY=len(Y);YI={y:i for i,y in enumerate(Y)}
own=np.full((nY,n),-1,np.int32);pop=np.full((nY,n),-1,np.int32)
for k,(a,p_) in enumerate(raw):
    for y,o in a:own[YI[y]:,k]=o
    for y,o in p_:pop[YI[y]:,k]=o
print('years',nY,'names',len(NL),'groups',n)
for s in range(nY):
    o=own[s];y=Y[s];seen=np.zeros(n,bool);lim=25000 if y<1500 else 50000 if y<1880 else 9e5
    for st in np.nonzero(o<0)[0]:
        if seen[st]:continue
        comp=[st];seen[st]=True;q=[st];A=0;L=collections.Counter()
        while q:
            x=q.pop();A+=area[x]
            for z,w in nb[x]:
                if o[z]<0:
                    if not seen[z]:seen[z]=True;comp.append(z);q.append(z)
                else:L[o[z]]+=w
        if not L:continue
        sh=sum(L.values())
        if A<=lim and (A<=4000 or y>=1900 or (sh>=60 and A/(sh*2)<(40 if y<1500 else 400))):
            cs=set(comp);fr={}
            for x in comp:
                bb=max(((w,o[z]) for z,w in nb[x] if o[z]>=0),default=None)
                if bb:fr[x]=bb[1]
            asg=dict(fr)
            while fr:
                nf={}
                for x,v in fr.items():
                    for z,w in nb[x]:
                        if z in cs and z not in asg:asg[z]=v;nf[z]=v
                fr=nf
            for x,v in asg.items():o[x]=v
from scipy.spatial import cKDTree
xyz=np.c_[np.cos(la*RAD)*np.cos(lon*RAD),np.cos(la*RAD)*np.sin(lon*RAD),np.sin(la*RAD)]
for s in range(nY):
    o=own[s];h=np.nonzero(o>=0)[0];e=np.nonzero(o<0)[0]
    if not len(h) or not len(e):continue
    Rk=(60 if Y[s]<1700 else 120 if Y[s]<1860 else 900)/6371
    e=e[area[e]<(3000 if Y[s]<1900 else 1e5)];iso=e[per[e]==0] if Y[s]<1860 else e
    if len(iso):dd,ii=cKDTree(xyz[h]).query(xyz[iso]);ok=dd<Rk;o[iso[ok]]=o[h[ii[ok]]]
for s in range(nY):
    o=pop[s];fr=list(np.nonzero(o>=0)[0])
    while fr:
        nf=[]
        for x in fr:
            for z,w in nb[x]:
                if o[z]<0:o[z]=o[x];nf.append(z)
        fr=nf
    h=np.nonzero(o>=0)[0];e=np.nonzero(o<0)[0]
    if len(e):
        dd,ii=cKDTree(xyz[h]).query(xyz[e]);ok=dd<350/6371;o[e[ok]]=o[h[ii[ok]]]
fin=np.where(own>=0,own,pop)
s=max(i for i in range(nY) if Y[i]<=1950);print('1950の空き',[(round(lon[k]),round(la[k]),int(area[k]),NL[pop[s,k]] if pop[s,k]>=0 else '-') for k in np.nonzero(own[s]<0)[0]][:40])
pickle.dump(dict(Y=Y,fin=fin,NL=NL,area=area,lon=lon,la=la),open('tl.pkl','wb'))
# 確認用の絵
if len(sys.argv)>2:
    import cv2,colorsys,zlib,subprocess;from PIL import Image,ImageDraw,ImageFont
    ys,cols,k,box,outp=json.loads(sys.argv[2]);F=ImageFont.truetype(subprocess.run("fc-list :lang=ja file | grep -i 'SansCJK' | head -1 | cut -d: -f1",shell=True,capture_output=True,text=True).stdout.strip(),11)
    my=lambda a:-np.log(np.tan(np.pi/4+a*RAD/2))/RAD*100
    c0,c1=[int((v*100-X0)/U) for v in(box[0],box[2])];r0,r1=[int((my(v)-Y0)/U) for v in(box[3],box[1])];ld=np.fromfile('land.u8',np.uint8).reshape(Hh,W);L=np.where(ld>0,lab,-1)[max(r0,0):r1:k,max(c0,0):c1:k];T=[]
    for y in ys:
        s=max(i for i in range(nY) if Y[i]<=y);O=np.where(L>=0,fin[s][np.maximum(L,0)],-2);im=np.full((*O.shape,3),(205,218,228),np.uint8)
        for q in np.unique(O):
            if q==-1:im[O==q]=(255,0,0)
            elif q>=0:
                nn=NL[q].split('|');im[O==q]=(238,232,222) if nn[2]=='ppl' else tuple(int(v*255) for v in colorsys.hls_to_rgb(zlib.crc32(nn[1].encode())%997/997,.72,.6))
        ed=np.zeros(O.shape,bool);ed[:,1:]|=O[:,1:]!=O[:,:-1];ed[1:]|=O[1:]!=O[:-1];im[ed]=(90,90,90);I=Image.fromarray(im);dr=ImageDraw.Draw(I)
        for q in np.unique(O):
            if q<0:continue
            mm=(O==q).astype(np.uint8);nn_,lb,stt,_=cv2.connectedComponentsWithStats(mm);i=1+stt[1:,4].argmax()
            if stt[i,4]<250:continue
            dt=cv2.distanceTransform((lb==i).astype(np.uint8),cv2.DIST_L2,3);yy,xx=np.unravel_index(dt.argmax(),dt.shape);t=NL[q].split('|')[0].replace('@S:','')[:13];w=dr.textlength(t,font=F);dr.text((min(max(1,xx-w/2),O.shape[1]-w-1),yy-7),t,font=F,fill=(110,90,60) if NL[q].endswith('ppl') else (0,0,0))
        dr.text((3,3),str(y),font=F.font_variant(size=20),fill=(180,0,0));T.append(I)
    w,h=T[0].size;S=Image.new('RGB',((w+4)*cols,(h+4)*-(-len(T)//cols)));[S.paste(t,((i%cols)*(w+4),(i//cols)*(h+4))) for i,t in enumerate(T)];S.save(outp);print(S.size)
