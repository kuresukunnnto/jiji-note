import numpy as np,json,math,pickle,collections,time,shapely
from data_e import *
RAD=math.pi/180;t0=time.time()
W,Hh,X0,Y0,U=json.load(open('grid.json'));rec=pickle.load(open('rec.pkl','rb'));G=pickle.load(open('recg.pkl','rb'))
lab=np.fromfile('lab.i32',np.int32).reshape(Hh,W);b=np.fromfile('grp.bin',np.int32);n=b[0];g=b[1:].reshape(n,3);lpx=g[:,1];rp=g[:,2]
lat=lambda y:(2*np.arctan(np.exp(-y/100*RAD))-np.pi/2)/RAD
lon=(X0+(rp%W+.5)*U)/100;la=lat(Y0+(rp//W+.5)*U);area=lpx*(U*1.1132*np.cos(la*RAD))**2
pts=shapely.points(lon,la);tree=shapely.STRtree(pts);mem=[[] for _ in range(n)]
for i,geo in enumerate(G):
    for k in tree.query(geo,predicate='intersects'):mem[k].append(i)
print('member',time.time()-t0)
# 隣りあう長さ
adj=[collections.Counter() for _ in range(n)]
for a,c in((lab[:,:-1],lab[:,1:]),(lab[:-1],lab[1:])):
    m=(a!=c)&(a>=0)&(c>=0);k=a[m].astype(np.int64)*n+c[m];u,cc=np.unique(k,return_counts=True)
    for q,w in zip(u,cc):adj[q//n][q%n]+=int(w);adj[q%n][q//n]+=int(w)
per=np.array([sum(c.values()) for c in adj])
names={};NL=[]
def nid(x):
    if x not in names:names[x]=len(NL);NL.append(x)
    return names[x]
AUZ={'NSW':[(1788,'ニューサウスウェールズ植民地')],'TAS':[(1788,'ニューサウスウェールズ植民地'),(1825,'ヴァン・ディーメンズ・ランド植民地'),(1856,'タスマニア植民地')],'VIC':[(1788,'ニューサウスウェールズ植民地'),(1851,'ヴィクトリア植民地')],'QLD':[(1788,'ニューサウスウェールズ植民地'),(1859,'クイーンズランド植民地')],'SA':[(1788,'ニューサウスウェールズ植民地'),(1836,'南オーストラリア植民地')],'NT':[(1788,'ニューサウスウェールズ植民地'),(1863,'南オーストラリア植民地')],'WA':[(1788,'西オーストラリア植民地')]}
def full(r):return r[0] if r[4]=='clio' else (r[0] if r[4]=='ppl' else r[0])+'|'+r[5]+'|'+r[6]
raw=[]
for k in range(n):
    R=[rec[i] for i in mem[k]];zone=next((r[0][1:] for r in R if r[4]=='zone'),None);R=[r for r in R if r[4]!='zone']
    cl=[r for r in R if r[4]=='clio'];ov=[r for r in R if r[4]=='ovl'];pp=[r for r in R if r[4]=='ppl']
    # 国の層：年の手直しをしてから
    ev=sorted({r[1] for r in cl}|{r[2]+1 for r in cl});t=[]
    for y in ev:
        act=[r for r in cl if r[1]<=y<=r[2]];a=[r for r in act if not r[7]] or act
        o=min(a,key=lambda r:r[3])[0] if a else None
        if not t or t[-1][1]!=o:t.append([y,o])
    for i,(y,o) in enumerate(t):
        if o and (o,y) in START:
            ny=START[(o,y)]
            if i==0 or ny>t[i-1][0] or ny>y:
                if i+1>=len(t) or ny<t[i+1][0]:t[i][0]=ny
    # 同じ国にはさまれた短い空白をうめる
    i=1
    while i<len(t)-1:
        if t[i][1] is None and t[i-1][1]==t[i+1][1] and t[i+1][0]-t[i][0]<=25:del t[i:i+2]
        else:i+=1
    oe=sorted({r[1] for r in ov}|{r[2]+1 for r in ov});pe=sorted({r[1] for r in pp}|{r[2]+1 for r in pp});ex=[y for y in(1945,1948,1952,1972,317,1636,1642,1788,1825,1836,1851,1856,1859,1863,1901,1900)]
    ys=sorted({y for y,_ in t}|set(oe)|set(pe)|{-3400}|set(ex));out=[];ppl=[]
    for y in ys:
        if y>2029:continue
        c=None
        for yy,o in t:
            if yy<=y:c=o
            else:break
        a=[r for r in ov if r[1]<=y<=r[2]]
        f=None
        if a:f=full(min(a,key=lambda r:r[3]))
        elif c:
            f=c
            if c=='Western Jin' and y>=317:f='Eastern Jin'
            if c=='Later Jin Dynasty' and y>=1636:f='Qing Dynasty'
            if c=='United States of America':
                f='@アメリカ合衆国||';lo_,la_=lon[k],la[k]
                if 1945<=y<=1947 and 124<lo_<130.9 and 33<la_<39 and not(lo_>129.1 and la_<34.9):f='@朝鮮（アメリカ軍政下）|アメリカ合衆国|dep'
                elif 1945<=y<=1971 and 122.5<lo_<131.4 and 23.5<la_<29.9:f='@沖縄（アメリカの統治下）|アメリカ合衆国|dep'
                elif 1945<=y<=1951 and 128<lo_<149 and 29.9<=la_<46:f='@日本（連合国軍の占領下）|日本|dep'
            if c=='Maynila' and lon[k]>125:f='@琉球王国|琉球王国|'
            if c=='British Colonial Empire' and zone:
                for yy,nm in AUZ[zone]:
                    if yy<=y:f='@'+nm+'|イギリス|dep'
        q=[r for r in pp if r[1]<=y<=r[2]];pn=nid(full(min(q,key=lambda r:r[3]))) if q else -1
        out.append((y,nid(f) if f else -1));ppl.append((y,pn))
    raw.append((out,ppl))
Y=sorted({y for a,_ in raw for y,_ in a});nY=len(Y);YI={y:i for i,y in enumerate(Y)}
own=np.full((nY,n),-1,np.int32);pop=np.full((nY,n),-1,np.int32)
for k,(a,p_) in enumerate(raw):
    for y,o in a:own[YI[y]:,k]=o
    for y,o in p_:pop[YI[y]:,k]=o
print('raw',nY,len(NL),time.time()-t0)
# 国に接した小さなすき間は、その国に。近現代は、広めのすき間もとなりの国へ
nb=[list(c.items()) for c in adj];fills=0
for s in range(nY):
    o=own[s];y=Y[s];lim=30000 if y<1500 else 60000 if y<1880 else 9e5;seen=np.zeros(n,bool)
    for st in np.nonzero(o<0)[0]:
        if seen[st]:continue
        comp=[st];seen[st]=True;q=[st];A=0;Ls=collections.Counter();Lt=0
        while q:
            x=q.pop();A+=area[x]
            for z,w in nb[x]:
                if o[z]<0:
                    if not seen[z]:seen[z]=True;comp.append(z);q.append(z)
                else:Ls[o[z]]+=w
        if not Ls:continue
        tot=sum(per[x] for x in comp);sh=sum(Ls.values())
        if y>=1790 and la[st]>55:lim=2e6
        else:lim=30000 if y<1500 else 60000 if y<1880 else 9e5
        big=A>4000
        if A<=lim and (not big or (sh>=60 and A/(sh*2)<(40 if y<1500 else 400)) or y>=1900 or lim>1e6):
            # 近い順にうめる
            cs=set(comp);front={}
            for x in comp:
                bb=max(((w,o[z]) for z,w in nb[x] if o[z]>=0),default=None)
                if bb:front[x]=bb[1]
            asg=dict(front)
            while front:
                nf={}
                for x,v in front.items():
                    for z,w in nb[x]:
                        if z in cs and z not in asg:asg[z]=v;nf[z]=v
                front=nf
            for x,v in asg.items():o[x]=v
            fills+=1
print('fills',fills,time.time()-t0)
# 離れた島：近くの国に合わせる（近代までは、すぐ沖の小島だけ）
from scipy.spatial import cKDTree
xyz=np.c_[np.cos(la*RAD)*np.cos(lon*RAD),np.cos(la*RAD)*np.sin(lon*RAD),np.sin(la*RAD)]
for s in range(nY):
    o=own[s];h=np.nonzero(o>=0)[0];e=np.nonzero(o<0)[0]
    if not len(h) or not len(e):continue
    R=(70 if Y[s]<1700 else 120 if Y[s]<1860 else 900)/6371
    e=e[(area[e]<(3000 if Y[s]<1915 else 1e5))&np.array([sum(w for z,w in nb[x] if o[z]<0 or True)<per.max() for x in e])]
    iso=e[per[e]==0] if Y[s]<1860 else e
    if len(iso):
        dd,ii=cKDTree(xyz[h]).query(xyz[iso]);ok=dd<R;o[iso[ok]]=o[h[ii[ok]]]
# 大陸で「人々」の名前がない所は、となりの名前を広げる（だれも住んでいない離島はそのまま）
for s in range(nY):
    o=pop[s];fr=[x for x in np.nonzero(o>=0)[0]]
    while fr:
        nf=[]
        for x in fr:
            for z,w in nb[x]:
                if o[z]<0:o[z]=o[x];nf.append(z)
        fr=nf
fin=np.where(own>=0,own,pop)
# 近現代に残った「人々」の一覧
for y in (1905,1950,2000):
    s=max(i for i in range(nY) if Y[i]<=y);c=collections.Counter()
    for k in np.nonzero(own[s]<0)[0]:c[NL[fin[s,k]] if fin[s,k]>=0 else '-',int(round(lon[k]/5)*5),int(round(la[k]/5)*5)]+=int(area[k])
    print(y,c.most_common(22))
pickle.dump(dict(Y=Y,fin=fin,NL=NL,area=area,lon=lon,la=la),open('tl.pkl','wb'))
