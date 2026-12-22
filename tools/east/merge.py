# 東と西を東経102度でぬい合わせ、borders.js（全体）を書き出す
import numpy as np,json,math,pickle,collections,struct,sys
from data_e import JA,START
W,Hh,X0,Y0,U=json.load(open('grid.json'));D=pickle.load(open('tl.pkl','rb'))
s=open('/home/claude/east/borders_west.js',encoding='utf8').read();C=json.loads(s[s.find('{'):s.rfind('}')+1])
AL="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_";MM={c:i for i,c in enumerate(AL)}
def dv(st):
    o=[];n=sh=0
    for c in st:
        b=MM[c];n|=(b&31)<<sh;sh+=5
        if not b&32:o.append(n);n=sh=0
    return o
def ev(n):
    r=''
    while True:
        b=n&31;n>>=5
        if n:r+=AL[b|32]
        else:return r+AL[b]
UT=[]
for st in C['TU']:
    v=dv(st);y=0;a=[]
    for k in range(0,len(v),2):y+=v[k];a+=[C['Y'][y],C['OR'][v[k+1]]]
    UT.append(a)
N,SV,ST,EN,SP=C['N'],C['SV'],C['ST'],C['EN'],C['S'];ix={e:i for i,e in enumerate(EN)};nW=len(dv(C['TI']))
def add(e,n,sv,st):
    if e not in ix:ix[e]=len(N);N.append(n);SV.append(sv);ST.append(st);EN.append(e);SP.append([9999,-9999])
    return ix[e]
add('Eastern Jin','東晋','東晋','');miss=set()
# 西側の年も、東と同じ手直し
q=0;QI=ix['Qing Dynasty']
def fixw(a):
    global q
    r=[]
    for i in range(0,len(a),2):
        y,o=a[i],a[i+1]
        if o>=0 and (EN[o],y) in START:
            ny=START[(EN[o],y)]
            if (not r or ny>r[-1][0]) and (i+2>=len(a) or ny<a[i+2]):y=ny;q+=1
        nx=a[i+2] if i+2<len(a) else 9999
        if o>=0 and EN[o]=='Western Jin' and nx>317:
            if y<317:r.append([y,o]);r.append([317,ix['Eastern Jin']])
            else:r.append([y,ix['Eastern Jin']])
        elif o>=0 and EN[o]=='Later Jin Dynasty' and nx>1636:
            if y<1636:r.append([y,o])
            r.append([max(y,1636),QI])
        else:r.append([y,o])
    t=[];p=None
    for y,o in r:
        if o!=p:t+=[y,o];p=o
    return t
for i,e in enumerate(EN):
    if e.startswith('@S:東南アジアの諸勢力'):N[i]=SV[i]='東南アジアの諸民族';ST[i]='ppl'
UT=[fixw(a) for a in UT];print('west year fixes',q)
T=[UT[i] for i in dv(C['TI'])]
# 継ぎ目の近く：西側で「となりの国」が空白を埋めていた所は、東側と同じく人々の名前に戻す（小さな隙間はそのまま）
RD=json.load(open('/home/claude/build/tl.json'));RT=RD['TL'];assert len(RT)==len(T)
GA=json.load(open('/home/claude/build/groups.json'))['gArea'];RAD=math.pi/180
cxs=[[0,0,0] for _ in T];adjw=collections.defaultdict(set)
for i,a in enumerate(C['a']):
    v=list(map(int,a.split()));A,B=C['A'][i],C['B'][i]
    if A>=0 and B>=0:adjw[A].add(B);adjw[B].add(A)
    for g in (A,B):
        if g>=0:cxs[g][0]+=v[0];cxs[g][1]+=v[1];cxs[g][2]+=1
def at(t,y):
    o=-1
    for i in range(0,len(t),2):
        if t[i]<=y:o=t[i+1]
        else:break
    return o
ctr={g:(c[0]/c[2]/100,(2*math.atan(math.exp(c[1]/c[2]/100*RAD))-math.pi/2)/RAD) for g,c in enumerate(cxs) if c[2] and c[0]/c[2]>9300}
def pn(n):
    i=[k for k in range(len(N)) if N[k]==n and ST[k]=='ppl'];return i[0] if i else add('@S:'+n+'|'+n+'|ppl',n,n,'ppl')
PT,PS,PA,PB,PI=map(pn,('チベット高原の人々','東南アジアの諸民族','アルタイ系遊牧民','シベリアの諸民族','イラン系遊牧民'))
isl={g for g in ctr if g in C['SEA']};chg=0
ysw=sorted({y for g in ctr for y in T[g][0::2]}|{y for g in ctr for y in RT[g][0::2]});ysw=[y for y in ysw if y<1850]
new={g:[] for g in ctr}
for j,y in enumerate(ysw):
    cur={g:at(T[g],y) for g in ctr};sus={g for g in ctr if g not in isl and cur[g]>=0 and ST[cur[g]]!='ppl' and at(RT[g],y)<0};seen=set()
    for g in list(sus):
        if g in seen:continue
        comp=[g];seen.add(g);q_=[g];A=0
        while q_:
            x=q_.pop();A+=GA[x]
            for z in adjw[x]:
                if z in sus and z not in seen:seen.add(z);comp.append(z);q_.append(z)
        if A>9000:
            for x in comp:
                lo,la=ctr[x];cur[x]=PB if la>=54 else (PI if y<400 else PA) if la>=39.5 else PT if la>=27.5 else PS;chg+=1
    for g in ctr:new[g].append((y,cur[g]))
for g,L in new.items():
    tail=[(T[g][i],T[g][i+1]) for i in range(0,len(T[g]),2) if T[g][i]>=1850];L=L+([(1850,at(T[g],1850))]+tail);t=[];p=-1
    for y,o in L:
        if o!=p:t+=[y,o];p=o
    T[g]=t
print('seam band refills',chg,'cells',len(ctr))
OI=[]
for e in D['NL']:
    if e.startswith('@S:') or e.startswith('@'):
        n,sv,st=e[1:].split('|');n=n[2:] if n.startswith('S:') else n
        same=[i for i in range(len(N)) if N[i]==n and ST[i]==st and SV[i]==(sv or n)]
        OI.append(same[0] if same else add(e,n,sv or n,st))
    else:
        if e not in ix:
            if e not in JA:miss.add(e)
            j=JA.get(e,e);same=[i for i in range(len(N)) if N[i]==j and ST[i]=='' and SV[i]==j];OI.append(same[0] if same else add(e,j,j,''))
        else:OI.append(ix[e])
print('no ja',miss)
Y=D['Y'];fin=D['fin'];nE=fin.shape[1]
for k in range(nE):
    t=[];p=-1
    for i,y in enumerate(Y):
        o=int(fin[i,k]);o=OI[o] if o>=0 else -1
        if o!=p:t+=[y,o];p=o
    T.append(t)
# 中世以後に、昔の民族名が残ってしまう所を直す
_g=json.load(open('/home/claude/build/ga_w.json'))
_ix=lambda n,st:next((i for i in range(len(N)) if N[i]==n and ST[i]==st),None)
_sa=_ix('サーミ人','ppl');_in=add('@S:イヌイット','イヌイット','イヌイット','ppl');_fx=0
for k in range(min(len(_g),nW)):
    t=T[k];lo=_g[k][1]/100;la=(2*math.atan(math.exp(_g[k][2]/100*math.pi/180))-math.pi/2)*180/math.pi
    if la<40:continue
    for i in range(0,len(t),2):
        o=t[i+1];e=t[i+2] if i+2<len(t) else 2025
        if o>=0 and lo<-17 and la>67 and ST[o]=='ppl' and t[i]<2025:t[i+1]=_in;_fx+=1;continue
        if o<0 or ST[o]!='ppl' or N[o] not in('ゲルマン人','スラヴ人','ケルト人','諸部族') or t[i]>=2025:continue
        if lo<-17 and la>67:t[i+1]=_in;_fx+=1
        elif lo>4 and la>63 and lo<32:t[i+1]=_sa;_fx+=1
        elif lo<-1.5 and la>55.2 and 1000<t[i]<1660:t[i+1]=_ix('スコットランド王国','');_fx+=1
        elif t[i]>=1100 and i>=2 and t[i-1]>=0 and ST[t[i-1]]!='ppl' and e-t[i]<=160:t[i+1]=t[i-1];_fx+=1
print('old names fixed',_fx)
DU={}
for i in range(len(N)):DU.setdefault((N[i],SV[i],ST[i]),i)
for k,t in enumerate(T):
    u=[];p=None
    for i in range(0,len(t),2):
        o=t[i+1] if t[i+1]<0 else DU[(N[t[i+1]],SV[t[i+1]],ST[t[i+1]])]
        if o!=p:u+=[t[i],o];p=o
    T[k]=u
for t in T:
    for i in range(0,len(t),2):
        o=t[i+1]
        if o>=0:
            e=t[i+2]-1 if i+2<len(t) else 2024;SP[o]=[min(SP[o][0],t[i]),max(SP[o][1],e)] if SP[o][0]<9000 or True else SP[o]
# 線
arcs=[];seamW=[];seamE=[];NQ=[]
def split(p,g,out,store):
    cur=[p[0]]
    for a,b in zip(p[:-1],p[1:]):
        if a[0]==10200 and b[0]==10200:
            if len(cur)>1:out.append((cur,g,-1))
            store.append((min(a[1],b[1]),max(a[1],b[1]),g));cur=[b]
        else:cur.append(b)
    if len(cur)>1:out.append((cur,g,-1))
PG=len(T);T.append(list(T[9550]));notch=0   # 西側の線が少し欠けている所をふさぐ小さな区画
for i,a in enumerate(C['a']):
    v=list(map(int,a.split()));x,y=v[0],-v[1];p=[(x,y)]
    for k in range(2,len(v),2):x+=v[k];y-=v[k+1];p.append((x,y))
    A,B=C['A'][i],C['B'][i]
    if (A<0)!=(B<0) and all(10140<=q_[0]<=10200 and -3230<=q_[1]<=-3050 for q_ in p) and any(q_[0]<10200 for q_ in p):
        tmp=[];split(p,A if A>=0 else B,tmp,seamW)
        for c_,g_,_ in tmp:arcs.append((c_,g_,PG));notch+=1;ys_=[c_[0],c_[-1]];
        NP=[q_ for c_,_,_ in tmp for q_ in (c_[0],c_[-1]) if q_[0]==10200]
        for q_ in NP:NQ.append(q_[1])
    elif (A<0)!=(B<0) and sum(q_[0]==10200 for q_ in p)>=2:split(p,A if A>=0 else B,arcs,seamW)
    else:arcs.append((p,A,B))
print('notch',notch,NQ);seamW.append((min(NQ),max(NQ),PG))
def dp(P,tol):
    n=len(P);keep=np.zeros(n,bool);keep[0]=keep[-1]=True;st=[(0,n-1)]
    while st:
        i,j=st.pop()
        if j<=i+1:continue
        a,b=P[i],P[j];s_=P[i+1:j]-a;d=b-a;L=math.hypot(*d)
        ds=np.abs(d[0]*s_[:,1]-d[1]*s_[:,0])/L if L else np.hypot(s_[:,0],s_[:,1])
        k=int(ds.argmax())
        if ds[k]>tol:m=i+1+k;keep[m]=True;st+=[(i,m),(m,j)]
    return P[keep]
bf=open('arcs.bin','rb').read();o=0;pts=0
while o<len(bf):
    a,b,n=struct.unpack_from('<3i',bf,o);o+=12;p=np.frombuffer(bf,np.int32,2*n,o).reshape(n,2);o+=8*n
    P=np.c_[p[:,0]*U+X0,p[:,1]*U+Y0].astype(float);A=a+nW if a>=0 else -1;B=b+nW if b>=0 else -1
    if (p[:,0]==0).all():
        for u,w in zip(P[:-1],P[1:]):seamE.append((int(min(u[1],w[1])),int(max(u[1],w[1])),A if A>=0 else B))
        continue
    closed=(p[0]==p[-1]).all()
    for _ in range(3):
        if len(P)<4:break
        Q=P.copy();Q[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4;P=Q
    if closed and len(P)>8:
        m=len(P)//2;P=np.r_[dp(P[:m+1],.9),dp(P[m:],.9)[1:]]
    else:P=dp(P,.9)
    R=[];
    for x,y in P:
        v=(int(round(x)),int(round(y)))
        if not R or R[-1]!=v:R.append(v)
    if len(R)<2:R=[tuple(map(int,P[0])),tuple(map(int,P[-1]))]
    arcs.append((R,A,B));pts+=len(R)
print('east pts',pts,'seam',len(seamW),len(seamE))
br=sorted({v for a in seamW+seamE for v in a[:2]});n0=len(arcs)
def own_at(L):
    m={}
    for a,b,g in L:m.setdefault(None,[]).append((a,b,g))
    return m.get(None,[])
sw=sorted(own_at(seamW));se=sorted(own_at(seamE))
def fnd(L,y):
    for a,b,g in L:
        if a<=y<b:return g
    return -1
run=[]
for u,w in zip(br[:-1],br[1:]):
    a,b=fnd(sw,u),fnd(se,u)
    if run and run[-1][2:]==[a,b] and run[-1][1]==u:run[-1][1]=w
    else:run.append([u,w,a,b])
for u,w,a,b in run:
    if a>=0 or b>=0:arcs.append(([(10200,u),(10200,w)],a if a>=0 else b,b if a>=0 else -1))
print('seam arcs',len(arcs)-n0,'joined',sum(1 for r in arcs[n0:] if r[2]>=0))
Ys=sorted({y for t in T for y in t[0::2]});YI={y:i for i,y in enumerate(Ys)}
cnt=collections.Counter(o for t in T for o in t[1::2]);OR=[o for o,_ in cnt.most_common()];oi={o:i for i,o in enumerate(OR)}
us={};TU=[];ti=[]
for t in T:
    k=tuple(t)
    if k not in us:
        us[k]=len(TU);p=0;r=''
        for i in range(0,len(t),2):y=YI[t[i]];r+=ev(y-p)+ev(oi[t[i+1]]);p=y
        TU.append(r)
    ti.append(us[k])
def enc(p):
    r=[p[0][0],-p[0][1]]
    for a,b in zip(p[:-1],p[1:]):r+=[b[0]-a[0],-(b[1]-a[1])]
    return ' '.join(map(str,r))
CL=dict(a=[enc(p) for p,_,_ in arcs],A=[a for _,a,_ in arcs],B=[b for _,_,b in arcs],E=[],H=[],N=N,SV=SV,ST=ST,EN=EN,S=SP,Y=Ys,SEA=C['SEA'],TU=TU,TI=''.join(map(ev,ti)),OR=OR)
t=json.dumps(CL,ensure_ascii=False,separators=(',',':')).replace('\\','\\\\').replace("'","\\u0027")
open('/home/claude/lite/borders.js','w',encoding='utf8').write("self.CLDATA=JSON.parse('"+t+"');\n")
print('groups',len(T),'names',len(N),'years',len(Ys),'uniq T',len(TU),'MB',len(t)/1e6)
