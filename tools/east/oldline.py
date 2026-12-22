# 近代に引かれた人工的な国境線が昔の時代にも使われている所を、昔は自然な線、近代からは元の線にする
import json,subprocess,math,numpy as np,time,shapely
from shapely.geometry import LineString,Polygon,Point
from shapely.ops import unary_union,polygonize
from collections import defaultdict,Counter
t0=time.time();RAW='/home/claude/east/borders_raw.js';OUT='/home/claude/east/borders_cut.js'
C=json.loads(subprocess.run(['node','-e',"const m={};new Function('self',require('fs').readFileSync('%s','utf8'))(m);process.stdout.write(JSON.stringify(m.CLDATA))"%RAW],capture_output=True,text=True).stdout)
AL="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_";MM={c:i for i,c in enumerate(AL)}
def dv(st):
    o=[];n=sh=0
    for c in st:
        q=MM[c];n|=(q&31)<<sh;sh+=5
        if not q&32:o.append(n);n=sh=0
    return o
def ev(L):
    r=[]
    for n in L:
        while True:
            q=n&31;n>>=5
            r.append(AL[q|32] if n else AL[q])
            if not n:break
    return ''.join(r)
Y=C['Y'];Ya=np.array(Y);nY=len(Y);ow=np.full((len(C['TU']),nY),-1,np.int32)
for i,s in enumerate(C['TU']):
    v=dv(s);yi=0
    for k in range(0,len(v),2):yi+=v[k];ow[i,yi:]=C['OR'][v[k+1]]
TI=dv(C['TI']);A,B=C['A'],C['B'];nA=len(A)
ppl=np.array([s=='ppl' for s in C['ST']]+[True]);svid={};sv=np.array([svid.setdefault(x or n,len(svid)) for x,n in zip(C['SV'],C['N'])]+[-1]);sea=set(C['SEA'])
arcs=[np.cumsum(np.array(t.split(),dtype=np.int64).reshape(-1,2),0) for t in C['a']]
lat=lambda y:(2*math.atan(math.exp(y/100*math.pi/180))-math.pi/2)*180/math.pi
YL=np.diff(np.r_[Ya,2026]);early=Ya<1885;i24=int(np.searchsorted(Ya,2024,'right')-1)
def cutoff(lo,la):return 1918 if lo>34.3 and la<38 else 1899 if la<38 else 1890
cand={}
for q in range(nA):
    if A[q]<0 or B[q]<0 or A[q] in sea or B[q] in sea:continue
    p=arcs[q];m=p[len(p)//2];lo,la=m[0]/100,lat(m[1])
    if not((la<37.6 and lo<62 and not(la>35.8 and lo<35.5)) or (38<la<56 and 50<lo<100)):continue
    a,b=ow[TI[A[q]]],ow[TI[B[q]]]
    d=(sv[a]!=sv[b])&~(ppl[a]&ppl[b])
    if (YL*(d&early)).sum()<12:continue
    late=(d&~early).any()
    if not late:continue
    seg=np.hypot(*np.diff(p,axis=0).T);L=seg.sum()
    if L<1:continue
    if (seg*seg).sum()/L<16:continue          # こまかく曲がった自然な線はそのまま
    cand[q]=1
print('cand arcs',len(cand),'len',round(sum(np.hypot(*np.diff(arcs[q],axis=0).T).sum() for q in cand)/100),'deg')
inc=defaultdict(list)
for q in cand:
    for e in(0,-1):inc[tuple(arcs[q][e])].append(q)
used=set();ch=[]
def turn(u,w):return np.dot(u,w)/max(1e-9,math.hypot(*u)*math.hypot(*w))
def nxt(node,q,dirv):
    o=[z for z in inc[node] if z not in used and z!=q]
    if not o:return None
    best=None
    for z in o:
        p=arcs[z] if tuple(arcs[z][0])==node else arcs[z][::-1];s=turn(dirv,p[min(len(p)-1,2)]-p[0])
        if best is None or s>best[0]:best=(s,z,p)
    return best if best[0]>-.75 or len(o)==1 else None
for q in sorted(cand,key=lambda q:-len(arcs[q])):
    if q in used:continue
    used.add(q);P=arcs[q]
    for side in(1,0):
        while True:
            if tuple(P[0])==tuple(P[-1]):break
            r=nxt(tuple(P[-1]),None,P[-1]-P[max(0,len(P)-3)])
            if r is None:break
            used.add(r[1]);P=np.r_[P,r[2][1:]]
        P=P[::-1]
    ch.append(P.astype(float))
def nz(x,y,s):
    r=0
    for f,a,p in((1.1,1.,0),(2.3,.62,1.7),(4.7,.40,3.1),(9.3,.22,.6)):
        r=r+a*np.sin(f*(x*math.cos(p+s)+y*math.sin(p+s))+p*2+1.3*np.sin(f*.7*(y*math.cos(p-s)-x*math.sin(p-s))+s))
    return r
NL=[];RG=[]
for P in ch:
    s=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];L=s[-1]
    if L<70:continue
    n=max(8,int(L/5));u=np.linspace(0,L,n+1);X=np.c_[np.interp(u,s,P[:,0]),np.interp(u,s,P[:,1])];X0=X.copy()
    h=L/n;sg=min(75,L/7);k=int(round((sg/h)**2/.5/1.0))
    for _ in range(min(k,3000)):X[1:-1]+=.5*(.5*(X[:-2]+X[2:])-X[1:-1])
    tp=np.minimum(1,np.minimum(u,L-u)/min(90,L/3));tp=tp*tp*(3-2*tp);am=min(24,L*.07)
    X+=np.c_[nz(X[:,0]/100,X[:,1]/100,.9),nz(X[:,0]/100,X[:,1]/100,2.6)]*(tp*am*.7)[:,None]
    X[0]=P[0];X[-1]=P[-1];X=np.asarray(LineString(X).simplify(.6).coords)
    NL.append((LineString(X),LineString(P)))
NOM=next(i for i,n in enumerate(C['N']) if n=='アラブ遊牧民' and C['ST'][i]=='ppl')
bad=np.array([('ポルトガル' in n or 'スペイン' in n) for n in C['N']]+[True])
# 砂漠のふち：手で引いたなめらかな線。両側の少し離れた所の持ち主を、この線まで広げる
from scipy.interpolate import splprep,splev
my=lambda la:math.log(math.tan(math.pi/4+la*math.pi/360))*180/math.pi
HC=[];HI=290
for hw,end,pts_ in((165,1918,[(50.6,24.1),(49.1,25.4),(48.2,27),(47.3,28.4),(46,29.5),(44.3,30.6),(42.6,31.8),(40.9,32.8),(39.2,32.2),(38.3,30.8),(38.2,29.2),(38.6,27.6),(39.5,25.8),(40.8,23.6),(42,21.4),(43.2,19.4),(44.1,17.7),(45.6,16.6),(47.3,16.9),(49.2,17.6),(51.2,18.1),(53.2,18.4),(55,19.7),(55.9,21),(55.8,22.5),(54.6,23.1),(52.8,22.9),(51.6,23.5)]),):
    q=np.array([(a*100,my(b)*100) for a,b in pts_]).T;tk,_=splprep(q,s=0);x_,y_=splev(np.linspace(0,1,1800),tk);x_,y_=np.array(x_),np.array(y_)
    w=np.minimum(1,np.minimum(np.arange(1800),np.arange(1800)[::-1])/40.)
    x_=x_+nz(x_/100,y_/100,.9)*13*w;y_=y_+nz(x_/100,y_/100,2.6)*13*w
    l=LineString(LineString(np.c_[x_,y_]).simplify(.6).coords);HC.append((l,hw,end));cc=np.array(l.coords);IN=Polygon(cc).buffer(0)
print('chains',len(ch),'new lines',len(NL),round(time.time()-t0,1))
# 区画の形
ga=defaultdict(list)
for q in range(nA):
    if A[q]>=0:ga[A[q]].append(q)
    if B[q]>=0 and B[q]!=A[q]:ga[B[q]].append(q)
nb=[l.buffer(1) for l,_ in NL]+[l.buffer(h).union(l.buffer(HI).intersection(IN)) for l,h,_ in HC];reg=[]
for l,m in NL:
    pg=[g for g in polygonize(unary_union([l,m]))];reg.append(unary_union(pg).buffer(0) if pg else Polygon())
allr=unary_union(reg+nb);bb=shapely.prepared.prep(allr)
bx=allr.bounds;Z=set()
abox=[(a[:,0].min(),a[:,1].min(),a[:,0].max(),a[:,1].max()) for a in arcs]
tr=shapely.STRtree([g for g in (allr.geoms if hasattr(allr,'geoms') else [allr])])
near=set()
bxs=shapely.box(*np.array(abox,float).T)
hit=tr.query(bxs,predicate='intersects')[0]
hg=set()
for q in np.unique(hit):hg|={A[q],B[q]}
# 大きな区画に、線だけが入っている場合も拾う
gb={g:(min(abox[q][0] for q in L),min(abox[q][1] for q in L),max(abox[q][2] for q in L),max(abox[q][3] for q in L)) for g,L in ga.items()}
gk=list(gb);h2=tr.query(shapely.box(*np.array([gb[g] for g in gk],float).T),predicate='intersects')[0]
poly={}
for g in {gk[i] for i in np.unique(h2)}|{g for g in hg if g>=0}:
    ps=list(polygonize([LineString(arcs[q]) for q in ga[g] if len(arcs[q])>1]))
    # 穴の向きを、偶奇で判定
    ps.sort(key=lambda p:-p.area);G=Polygon()
    for p in ps:G=G.symmetric_difference(Polygon(p.exterior).buffer(0))
    if G.area<1:                                   # 線が少し重なっている区画
        U_=unary_union([LineString(arcs[q]) for q in ga[g] if len(arcs[q])>1]);G=unary_union(list(polygonize(U_)));nE=1;print('fallback',g,round(G.area))
    poly[g]=G
    if G.intersects(allr):Z.add(g)
print('Z groups',len(Z),round(time.time()-t0,1))
zl=list(Z);zt=shapely.STRtree([poly[g] for g in zl])
def gat(p):
    for i in zt.query(p,predicate='intersects'):return zl[i]
    return None
za=[q for q in range(nA) if A[q] in Z or B[q] in Z]
zu=unary_union([poly[g] for g in Z])
lw=[LineString(arcs[q]) for q in za]+[l for l,_ in NL]+[l for l,_,_ in HC]+[l.buffer(h).exterior for l,h,_ in HC]+[l.buffer(HI).intersection(IN).boundary for l,_,_ in HC]
net=unary_union(lw);segs=[]
E={}
pid={};pts=[]
def P_(c):
    k=(round(c[0],6),round(c[1],6))
    if k not in pid:pid[k]=len(pts);pts.append(k)
    return pid[k]
faces=list(polygonize(net));print('faces',len(faces),round(time.time()-t0,1))
CORE=None;cpt=Point(4350,my(26)*100)
for g,(x0,y0,x1,y1) in gb.items():
    if x0<=cpt.x<=x1 and y0<=cpt.y<=y1:
        G=Polygon()
        for p in sorted(polygonize([LineString(arcs[q]) for q in ga[g] if len(arcs[q])>1]),key=lambda p:-p.area):G=G.symmetric_difference(Polygon(p.exterior).buffer(0))
        if G.contains(cpt):CORE=ow[TI[g]]
assert CORE is not None
rt=shapely.STRtree(reg);newid={};TIn=list(TI);TU=[tuple(r) for r in ow];TUi={}
extra=[];side=defaultdict(list);cn=Counter()
nG=len(TI)
for f in faces:
    r=f.representative_point();g=gat(r)
    if g is None:gid=-9
    else:
        gid=g;best=None;hc=None
        if f.area>.05 and g not in sea:
            for z,(l_,h_,e_) in enumerate(HC):
                d=l_.distance(r)
                if d<(HI if IN.contains(r) else h_) and (hc is None or d<hc[1]):hc=(z,d)
        if hc:
            l_,h_,e_=HC[hc[0]];k_=round(l_.project(r)/45)*45;k_=min(max(k_,8),l_.length-8);a_,b_=l_.interpolate(k_-6),l_.interpolate(k_+6);c_=l_.interpolate(k_);tx,ty=b_.x-a_.x,b_.y-a_.y;tl=math.hypot(tx,ty)
            n_=l_.interpolate(l_.project(r));u_,v_=l_.interpolate(max(0,l_.project(r)-3)),l_.interpolate(l_.project(r)+3)
            sg=1 if IN.contains(r) else -1
            z0=1 if IN.contains(Point(c_.x-ty/tl*20,c_.y+tx/tl*20)) else -1
            rf={}
            for z in(1,-1):
                for m_ in(1.25,1.,.8,.6,.4,.25):
                    hh=(HI if z==1 else h_)*m_*z*z0;h=gat(Point(c_.x-ty/tl*hh,c_.y+tx/tl*hh))
                    if h is not None and h not in sea:rf[z]=TI[h];break
            if len(rf)==2:
                north=sg==1 and lat(r.y)>28.4;bs=set()
                if sg==1:
                    for dk in(-520,-390,-260,-130,130,260,390,520):
                        k2=min(max(k_+dk,8),l_.length-8);a2_,b2_,c2_=l_.interpolate(k2-6),l_.interpolate(k2+6),l_.interpolate(k2);qx,qy=b2_.x-a2_.x,b2_.y-a2_.y;ql=math.hypot(qx,qy);zz=1 if IN.contains(Point(c2_.x-qy/ql*20,c2_.y+qx/ql*20)) else -1
                        h=gat(Point(c2_.x+qy/ql*h_*.8*zz,c2_.y-qx/ql*h_*.8*zz))
                        if h is not None and h not in sea:bs.add(TI[h])
                key=(g,'h',rf[sg],rf[-sg],e_,north,tuple(sorted(bs)))
                if key not in newid:
                    o0=ow[TI[g]];a1=ow[rf[sg]];b1=ow[rf[-sg]]
                    if north:a1=np.where((a1>=0)&~ppl[a1]&(a1!=b1)&(Ya>1500),NOM,a1)
                    if sg==1:a1=np.where((a1==b1)&(b1>=0)&~ppl[b1]&(CORE!=b1)&(Ya>-600),NOM,a1)
                    eq=o0==b1
                    if sg==1:
                        for q2 in bs:
                            z2=ow[q2];a1=np.where((a1==z2)&(z2>=0)&~ppl[z2]&(CORE!=z2)&(Ya>-600),NOM,a1)
                    for q2 in bs:eq|=(o0==ow[q2])&(o0>=0)&~ppl[o0]&(a1!=o0)
                    t=np.where((Ya<e_)&(eq|((o0>=0)&ppl[o0]&(a1>=0)&~ppl[a1]&~bad[a1])),a1,o0)
                    if (t==o0).all():newid[key]=g
                    else:newid[key]=nG+len(extra);extra.append(t)
                gid=newid[key];cn['band']+=1;best=None
        elif True:pass
        if f.area>.05 and not hc:
            for i in rt.query(r,predicate='intersects'):
                m=NL[i][1];d=m.distance(r)
                if best is None or d<best[0]:best=(d,i)
        if best:
            m=NL[best[1]][1];q=m.interpolate(m.project(r));dx,dy=q.x-r.x,q.y-r.y;l=math.hypot(dx,dy) or 1
            src=None
            for e in(4,9,16):
                h=gat(Point(q.x+dx/l*e,q.y+dy/l*e))
                if h is not None and h!=g:src=h;break
            if src is not None and src not in sea and g not in sea:
                cy=cutoff(q.x/100,lat(q.y));key=(g,TI[src],cy)
                if key not in newid:
                    newid[key]=nG+len(extra);t=np.where(Ya<cy,ow[TI[src]],ow[TI[g]]);extra.append(t)
                gid=newid[key];cn['changed']+=1
    for rg in [f.exterior,*f.interiors]:
        c=[P_(k) for k in rg.coords]
        for a,b in zip(c[:-1],c[1:]):side[(min(a,b),max(a,b))].append(gid)
print(cn,'new groups',len(extra),round(time.time()-t0,1))
# 外側の相手
oth=defaultdict(set)
for q in za:
    o=[x for x in(A[q],B[q]) if x not in Z]
    if o:
        for c in arcs[q]:pass
        oth[q]=o[0]
ol=[q for q in za if (A[q] not in Z) or (B[q] not in Z)];ot=shapely.STRtree([LineString(arcs[q]) for q in ol])
S=[]
def segs_of(g):
    for l in (g.geoms if hasattr(g,'geoms') else [g]):
        c=list(l.coords);yield from zip(c[:-1],c[1:])
seen=set()
for a,b in segs_of(net):
    i,j=P_(a),P_(b);k=(min(i,j),max(i,j))
    if i==j or k in seen:continue
    seen.add(k);L=[x for x in side.get(k,[])]
    L=[x for x in L if x!=-9]
    if len(L)==2:
        if L[0]!=L[1]:S.append((i,j,L[0],L[1]))
    elif len(L)==1:
        m=Point((a[0]+b[0])/2,(a[1]+b[1])/2);w=ot.query_nearest(m,max_distance=.5)
        S.append((i,j,L[0],oth[ol[w[0]]] if len(w) else -1))
# 整数の座標へ（重なりをさける）
occ={};R=[None]*len(pts);need={x for s in S for x in s[:2]}
keepN=set()
for q in range(nA):
    if q not in set() :
        pass
zs=set(za)
for q in range(nA):
    if q not in zs:keepN.add(tuple(arcs[q][0]));keepN.add(tuple(arcs[q][-1]))
sp=sorted(((i,j) for i in range(-4,5) for j in range(-4,5)),key=lambda q:q[0]**2+q[1]**2)
for i in sorted(need,key=lambda i:not(pts[i][0]==int(pts[i][0]) and pts[i][1]==int(pts[i][1]))):
    x,y=pts[i];exact=x==int(x) and y==int(y)
    for dx,dy in sp:
        k=(int(round(x))+dx,int(round(y))+dy)
        if k in occ or (not exact and k in keepN):continue
        occ[k]=i;break
    R[i]=k
adj=defaultdict(list)
for n,(i,j,g,h) in enumerate(S):adj[i].append(n);adj[j].append(n)
gp=lambda n:(min(S[n][2:]),max(S[n][2:]))
stop={i for i,L in adj.items() if len(L)!=2 or gp(L[0])!=gp(L[1]) or R[i] in keepN}
done=set();na,nAa,nB=[],[],[]
def walk(i,n):
    c=[i]
    while True:
        done.add(n);j=S[n][1] if S[n][0]==i else S[n][0];c.append(j)
        if j in stop:break
        o=[m for m in adj[j] if m!=n]
        if not o or o[0] in done:break
        i,n=j,o[0]
    return c
def emit(c,n):
    na.append(np.array([R[k] for k in c]));nAa.append(S[n][2]);nB.append(S[n][3])
for i in stop:
    for n in adj[i]:
        if n not in done:emit(walk(i,n),n)
for n in range(len(S)):
    if n not in done:emit(walk(S[n][0],n),n)
a2,A2,B2=[],[],[]
for q in range(nA):
    if q not in zs:a2.append(arcs[q]);A2.append(A[q]);B2.append(B[q])
a2+=na;A2+=nAa;B2+=nB
# 小さなかけらを、まわりの国にまとめる（アラビア半島のまわり）
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
wn=box_=shapely.box(3300,my(11.5)*100,6050,my(37)*100)
aA=defaultdict(float);reg_=set()
for f in faces:
    pass
al=np.array([np.hypot(*np.diff(np.asarray(p,float),axis=0).T).sum() for p in a2])
ha=defaultdict(float)
gn=set()
for p,x,y in zip(a2,A2,B2):
    m=p[len(p)//2]
    if 3300<m[0]<6050 and my(11.5)*100<m[1]<my(37)*100:gn|={x,y}
gn.discard(-1);gl_=sorted(gn);gi={g:i for i,g in enumerate(gl_)};nn=len(gl_);nT=nG+len(extra)
M_=np.array([ow[TI[g]] if g<nG else extra[g-nG] for g in gl_])
ea=np.zeros((nn));
# 面積は輪をつないで求める
ln=defaultdict(list);fr=np.zeros(nn,bool);e1,e2,ew=[],[],[]
for p,x,y,l in zip(a2,A2,B2,al):
    if x in gi:ln[x].append(p)
    if y in gi and y!=x:ln[y].append(p)
    if x in gi and y in gi:e1.append(gi[x]);e2.append(gi[y]);ew.append(l)
    else:
        for z in(x,y):
            if z in gi and (x==-1 or y==-1)==False:fr[gi[z]]=True
for g,L in ln.items():
    ps=sorted((q.area for q in polygonize([LineString(p) for p in L if len(p)>1])),reverse=True);ea[gi[g]]=sum(ps)
e1,e2,ew=map(np.array,(e1,e2,ew));isea=np.array([g in sea for g in gl_]);ea[fr]+=1e7;fixn=0
for yi in range(nY):
    if Ya[yi]>=1918:break
    for it in range(4):
        o=M_[:,yi];k=(o[e1]==o[e2]);nc,lb=connected_components(coo_matrix((np.ones(k.sum()),(e1[k],e2[k])),shape=(nn,nn)),directed=False)
        ar=np.bincount(lb,ea,nc);co=np.full(nc,-1);co[lb]=o;mx={}
        for c in range(nc):mx[co[c]]=max(mx.get(co[c],0),ar[c])
        nbw=defaultdict(lambda:defaultdict(float))
        for i in np.where(~k)[0]:
            a,b=lb[e1[i]],lb[e2[i]]
            if not isea[e1[i]] and not isea[e2[i]]:nbw[a][o[e2[i]]]+=ew[i];nbw[b][o[e1[i]]]+=ew[i]
        ch_=0;big=np.array([mx[co[c]] for c in range(nc)])
        for c in np.where((ar<26000)&(ar<big*.45)|(ar<900))[0]:
            if c in nbw and nbw[c]:
                w=max(nbw[c].items(),key=lambda q:q[1])[0]
                if w!=co[c] and w>=0:M_[lb==c,yi]=w;ch_+=1
        fixn+=ch_
        if not ch_:break
print('crumbs',fixn,round(time.time()-t0,1));# 確認：どの区画も、線がきちんと輪になっているか
dg=defaultdict(Counter)
for p,x,y in zip(a2,A2,B2):
    for g in(x,y):
        if g>=0 and x!=y:
            for e in(0,-1):dg[g][tuple(int(v) for v in p[e])]+=1
bad_=[(g,n,c) for g,d in dg.items() for n,c in d.items() if c%2]
bn=defaultdict(set)
for g,n,c in bad_:bn[n].add(g)
pr=defaultdict(list)
for n,G in bn.items():pr[tuple(sorted(G))].append(n)
for G,L in pr.items():
    if len(G)==2 and len(L)==2:a2.append(np.array(L));A2.append(G[0]);B2.append(G[1]);print('mend',G,L)
    else:print('ODD',G,L)
enc=lambda p:' '.join(map(str,np.r_[p[:1],np.diff(p,axis=0)].ravel()))
ori={o:i for i,o in enumerate(C['OR'])}
ALL=[(g,M_[gi[g]]) for g in gl_ if g<nG and (M_[gi[g]]!=ow[TI[g]]).any()]+[(None,M_[gi[nG+i]] if nG+i in gi else t) for i,t in enumerate(extra)]
for g_,t in ALL:
    L=[];py=0;pv=None
    for y in range(nY):
        o=int(t[y])
        if o!=pv and not(pv is None and o==-1):
            L+=[y-py,ori[o]];py=y
        pv=o
    s=ev(L);k=TUi.get(s)
    if k is None:k=TUi[s]=len(C['TU']);C['TU'].append(s)
    if g_ is None:TIn.append(k)
    else:TIn[g_]=k
C['a']=[enc(p) for p in a2];C['A']=[int(x) for x in A2];C['B']=[int(x) for x in B2];C['TI']=ev(TIn)
t=json.dumps(C,ensure_ascii=False,separators=(',',':')).replace('\\','\\\\').replace("'",'\\u0027')
open(OUT,'w',encoding='utf8').write("self.CLDATA=JSON.parse('"+t+"');\n");print('arcs',nA,'->',len(a2),'groups',nG,'->',len(TIn),round(time.time()-t0,1))
