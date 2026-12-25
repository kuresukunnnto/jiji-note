# 旧大陸の地図（borders_fix.js）に、アフリカ南部（s）と南北アメリカ（a）をぬい合わせて borders_fix2.js を作る
import sys,json,math,struct,pickle,collections,numpy as np,shapely
sys.path.insert(0,'/home/claude/chk');from lib import load,ilat
import geo
C,Y,ow,TI,arcs0=load('/home/claude/east/borders_fix.js');N,SV,ST,EN,SP=C['N'],C['SV'],C['ST'],C['EN'],C['S'];n0=len(TI)
TU=[]
for i in range(len(ow)):
    o=ow[i];t=[];p=-1
    for k in range(len(Y)):
        if o[k]!=p:t+=[int(Y[k]),int(o[k])];p=o[k]
    TU.append(t)
T=[list(TU[i]) for i in TI]
def add(n,sv,st):
    for i in range(len(N)):
        if N[i]==n and SV[i]==sv and ST[i]==st:return i
    if st=='ppl':
        for i in range(len(N)):
            if N[i]==n and ST[i]=='ppl':return i
    if st!='dep':
        for i in range(len(N)):
            if N[i]==n and ST[i]=='' and sv==n:return i
    N.append(n);SV.append(sv);ST.append(st);EN.append('@%s|%s|%s'%(n,sv,st));SP.append([9999,-9999]);return len(N)-1
# ---- いまある地図のアフリカ：植民地を国ごとの名前に ----
arcs=[(a*[1,-1],A,B) for a,A,B in zip(arcs0,C['A'],C['B'])]       # 画面と同じ向き（南がプラス）
s_=collections.defaultdict(list)
for a,A,B in arcs:
    for g in(A,B):
        if g>=0:s_[g].append(a)
GC={};GT={}
import re
for g,l in s_.items():
    b=np.concatenate(l);GT[g]=ilat(-b[:,1].min());GC[g]=((b[:,0].min()+b[:,0].max())/200,ilat(-(b[:,1].min()+b[:,1].max())/2))
_ga=json.load(open('/home/claude/build/ga.json')) if False else None
UK,FR,DE,IT,PT,BE,ES='イギリス','フランス','ドイツ帝国','イタリア','ポルトガル海上帝国','ベルギー王国','スペイン帝国'
K={'NGA':[('イギリス領ナイジェリア',UK)],'GHA':[('イギリス領黄金海岸',UK)],'SLE':[('シエラレオネ（イギリス領）',UK)],'GMB':[('ガンビア（イギリス領）',UK)],'KEN':[('ケニア（イギリス領東アフリカ）',UK)],'UGA':[('ウガンダ（イギリス保護領）',UK)],'SDN':[('スーダン（英・エジプト共同統治）',UK)],'SDS':[('スーダン（英・エジプト共同統治）',UK)],'SOM':[('イギリス領ソマリランド',UK)],'SOL':[('イギリス領ソマリランド',UK)],'TZA':[('タンガニーカ（イギリス委任統治領）',UK)],'CMR':[('カメルーン（イギリス委任統治領）',UK)],'LBY':[('リビア（英仏の占領下）',UK)],'ERI':[('エリトリア（イギリスの管理下）',UK)]}
F={**{k:'フランス領西アフリカ' for k in 'SEN MRT MLI NER BFA CIV GIN BEN'.split()},'TGO':'トーゴ（フランス委任統治領）','CMR':'カメルーン（フランス委任統治領）','TCD':'E','CAF':'E','COG':'E','GAB':'E','DJI':'仏領ソマリランド','MAR':'モロッコ（フランス保護国）','TUN':'チュニジア（フランス保護国）','DZA':'フランス領アルジェリア'}
G_={'CMR':'ドイツ領カメルーン','TGO':'ドイツ領トーゴ','TZA':'ドイツ領東アフリカ','RWA':'ドイツ領東アフリカ','BDI':'ドイツ領東アフリカ','NGA':'ドイツ領カメルーン','TCD':'ドイツ領カメルーン','CAF':'ドイツ領カメルーン','COG':'ドイツ領カメルーン','GHA':'ドイツ領トーゴ'}
I_={'LBY':'イタリア領リビア','SOM':'イタリア領ソマリランド','ERI':'エリトリア（イタリア領）','ETH':'イタリア領東アフリカ'}
P_={'GNB':'ポルトガル領ギニア','AGO':'ポルトガル領アンゴラ','STP':'サントメ・プリンシペ（ポルトガル領）','CPV':'カボヴェルデ（ポルトガル領）'}
af=geo.a1.cx[-26:52,-6:38];cc=af.adm0_a3.values;tr=shapely.STRtree(af.geometry.values)
chg=collections.Counter();un=collections.Counter()
UKN={'イギリス領アフリカ','イギリス領東アフリカ','英領東アフリカ','イギリス領西アフリカ'};
def ren(n,st,c,la,y,o,lo):
    if n in UKN or n in('大英帝国','イギリス植民地帝国') and 1880<=y<1965:
        if c=='CMR' and y<1919:return None
        if c=='KEN' and y>=1963:return('ケニア','ケニア','')
        if c=='UGA' and y>=1962:return('ウガンダ','ウガンダ','')
        if c=='TZA' and y>=1961:return('タンガニーカ','タンザニア','')
        if c=='TZA' and y<1919:return('ザンジバル（イギリス保護国）',UK,'dep')
        if c=='LBY' and y<1940:c='EGY'
        if c=='SOM' and la<5:return('ケニア（イギリス領東アフリカ）',UK,'dep') if y<1940 else ('ソマリア（イギリスの占領下）',UK,'dep')
        if c in K:return(K[c][0][0],UK,'dep')
        if n in UKN and c=='EGY':return('エジプト（イギリスの支配下）',UK,'dep')
        if n in UKN and c=='ETH':return('イギリス領ソマリランド',UK,'dep') if y<1930 else ('エチオピア帝国','エチオピア帝国','')
        if n in UKN and c in('LBN','SYR','ISR','PSX','IRN','JOR','IRQ','SAU'):return('イギリスの占領地（旧オスマン帝国領）',UK,'dep')
    if n in('フランス領アフリカ','フランス領西アフリカ') and c in F:
        q=F[c]
        if q=='E':q='フランス領赤道アフリカ' if y>=1910 else 'フランス領コンゴ'
        if c in('CMR','TGO') and y<1914:return None
        return(q,FR,'dep')
    if n=='フランス領アフリカ' and c=='LBY':return('リビア（英仏の占領下）',UK,'dep') if y>=1940 else ('フランス領西アフリカ',FR,'dep')
    if n=='フランス領アフリカ' and c=='NGA':return('フランス領西アフリカ',FR,'dep')
    if n=='ポルトガル領アフリカ' and c=='GHA':return('ポルトガル領黄金海岸',PT,'dep')
    if n=='ポルトガル領アフリカ' and c=='MAR':return('ポルトガル領のモロッコ沿岸都市',PT,'dep')
    if n=='イタリア領アフリカ' and c=='SOL':return('イタリア領東アフリカ',IT,'dep')
    if n=='ドイツ領アフリカ' and c in G_:return(G_[c],DE,'dep')
    if n=='イタリア領アフリカ' and c in I_:return(I_[c],IT,'dep')
    if n in('ポルトガル領アフリカ','ポルトガル植民地') and c in P_:return(P_[c],PT,'dep')
    if n in UKN:return('シエラレオネ（イギリス領）' if c in('GIN','LBR') else 'ガンビア（イギリス領）',UK,'dep') if lo<-8 else ('イギリス領ナイジェリア' if lo<15 else 'スーダン（英・エジプト共同統治）' if 3.5<la<24 else 'イギリスの占領地（旧オスマン帝国領）' if la>=24 else 'ウガンダ（イギリス保護領）',UK,'dep')
    if n=='フランス領アフリカ':return('フランス領西アフリカ' if lo<9 else 'フランス領赤道アフリカ' if y>=1910 else 'フランス領コンゴ',FR,'dep') if lo<38 else ('仏領ソマリランド',FR,'dep')
    if n=='ドイツ領アフリカ':return('ドイツ領トーゴ' if lo<4 else 'ドイツ領カメルーン' if lo<20 else 'ドイツ領東アフリカ',DE,'dep')
    if n=='イタリア領アフリカ':return('イタリア領東アフリカ',IT,'dep')
    if (n.startswith('フランス第') or n in('自由フランス','ブルボン朝フランス王国','フランス共和国臨時政府（自由フランス）','フランス')) and y>=1815 and c in F:
        q=F[c]
        if q=='E':q='フランス領赤道アフリカ' if y>=1910 else 'フランス領コンゴ'
        if q=='フランス領西アフリカ' and y<1895:q='フランス領セネガル' if c in('SEN','MRT') else 'フランスの交易拠点（西アフリカ）'
        if c in('CMR','TGO') and y<1914:return None
        return(q,FR,'dep')
    if ('スペイン' in n) and n!='スペイン領サハラ':
        if c=='SAH' and y>=1884:return('スペイン領サハラ','スペイン帝国','dep')
        if c=='GNQ' and y>=1778:return('スペイン領ギニア','スペイン帝国','dep')
        if c=='MAR' and 1912<=y<1956 and la>34:return('スペイン領モロッコ','スペイン帝国','dep')
    if (n.startswith('ポルトガル') or 'エスタド' in n) and y>=1600 and c in P_:return(P_[c],PT,'dep')
    if n=='ベルギー領コンゴ' and c in('RWA','BDI'):return('ルワンダ・ブルンジ（ベルギー委任統治領）',BE,'dep')
    if n=='ベルギー領コンゴ' and y<1908:return('コンゴ自由国',BE,'dep')
    if n=='コンゴ民主共和国' and 1971<=y<1997:return('ザイール共和国','コンゴ民主共和国','')
    if n=='タンザニア' and y<1964:return('タンガニーカ','タンザニア','') if y>=1961 else ('タンガニーカ（イギリス委任統治領）',UK,'dep')
    if n in('ヤアーリバ朝','オマーン領奴隷海岸') and la<5:return('オマーン領東アフリカ（ザンジバルなど）','オマーン（ブーサイード朝）','dep')
    if st=='ppl' and n in('アフリカの諸部族','バントゥー系') and la<4.6 and c in('CMR','GAB','COG','COD','GNQ','AGO','UGA','RWA','BDI','TZA','KEN','CAF'):return('バントゥー系の人々','バントゥー系の人々','ppl') if y>=-800 else ('中央アフリカの森の狩猟採集民','中央アフリカの森の狩猟採集民','ppl')
    if st=='ppl' and n=='コイサン人' and la<5:return('サン人（狩猟採集民）','サン人（狩猟採集民）','ppl')
    return None
CUTY=sorted([-800,1600,1778,1815,1884,1895,1912,1914,1940,1956,1885,1908,1910,1916,1919,1961,1962,1963,1964,1971,1997])
for g,(lo,la) in GC.items():
    if not(-26<lo<52 and -4.5<la<38):continue
    pt=shapely.points(lo,la);h=tr.query(pt,predicate='intersects');c=cc[h[0]] if len(h) else cc[tr.nearest(pt)]
    t=T[g];r=[];
    for i in range(0,len(t),2):
        o=t[i+1];e=t[i+2] if i+2<len(t) else 2030
        for y in [t[i]]+[v for v in CUTY if t[i]<v<e]:
            q=ren(N[o],ST[o],c,la,y,o,lo) if o>=0 else None
            if q:chg[q[0]]+=1
            elif o>=0 and N[o] in UKN|{'フランス領アフリカ','ドイツ領アフリカ','イタリア領アフリカ','ポルトガル領アフリカ'}:un[N[o],c,y]+=1
            r.append((y,add(*q) if q else o))
    t=[];p=-1
    for y,o in r:
        if o!=p:t+=[y,o];p=o
    T[g]=t
_p=lambda n:add(n,n,'ppl')
_gl=[-2500,_p('古極北小道具文化'),-800,_p('ドーセット文化'),1150,_p('イヌイット'),1921,add('グリーンランド（デンマーク領）','デンマーク','dep'),1941,add('アメリカ合衆国（占領下）','アメリカ合衆国（占領下）',''),1946,add('グリーンランド（デンマーク領）','デンマーク','dep'),1979,add('グリーンランド（デンマーク自治領）','デンマーク','dep')]
for g,(lo,la) in GC.items():
    if lo<-17 and la>67:T[g]=list(_gl)
# ---- 唐の羈縻支配：直接おさめた所と、都護府を通したゆるい支配を分ける ----
def _at(t,y):
    o=-1
    for i in range(0,len(t),2):
        if t[i]<=y:o=t[i+1]
        else:break
    return o
def _set(t,y0,y1,f):          # y0〜y1年の持ち主を f(年,持ち主) で書きかえる
    ys=sorted({v for v in t[0::2]}|{y0,y1+1});r=[];p=-1
    for y in ys:
        o=_at(t,y);o=f(y,o) if y0<=y<=y1 else o
        if o!=p:r+=[y,o];p=o
    return r
_n=lambda n:next(i for i in range(len(N)) if N[i]==n)
_ta=_n('唐');_et=_n('東突厥');_t2=_n('突厥（第二可汗国）');_xy=add('薛延陀','薛延陀','')
_jn,_jw,_je=[add('唐の羈縻支配地（%s）'%x,SV[_ta] or '唐','dep') for x in('安北・単于都護府など','安西・北庭都護府など','安東都護府など')];_c=collections.Counter()
for g,(lo,la) in GC.items():
    if not(55<lo<135 and 30<la<56):continue
    t=T[g]
    if _ta not in t[1::2] and _t2 not in t[1::2]:continue
    ste=_at(t,629)==_et and _at(t,632)==_et or lo<104 and la>43.2 and lo>=88
    if ste:
        t=_set(t,630,646,lambda y,o:(_xy if la>=44.6 or la>=44 and GT[g]>45.1 else _jn) if o in(_ta,_et) else o);t=_set(t,647,681,lambda y,o:_jn if o==_ta else o);_c['北']+=1
    if _at(t,700)==_t2:t=_set(t,682,699,lambda y,o:_t2 if o<0 or ST[o]=='ppl' or o in(_ta,_jn) else o)
    if lo<93.3 and la>35:
        q=_at(t,669);t=_set(t,620,790,lambda y,o:(q if lo<66 and q!=_ta and y<668 else _jw) if o==_ta else o);_c['西']+=1
    if lo>123.6 and la<43.5:t=_set(t,655,755,lambda y,o:_je if o==_ta else o);_c['東']+=1
    T[g]=t
print('唐',_c)
print('植民地の名前',len(chg),sum(chg.values()));print('のこり',un.most_common(25))
def dp(P,tol):
    n=len(P);keep=np.zeros(n,bool);keep[0]=keep[-1]=True;st=[(0,n-1)]
    while st:
        i,j=st.pop()
        if j<=i+1:continue
        a,b=P[i],P[j];s=P[i+1:j]-a;d=b-a;L=math.hypot(*d);ds=np.abs(d[0]*s[:,1]-d[1]*s[:,0])/L if L else np.hypot(s[:,0],s[:,1]);k=int(ds.argmax())
        if ds[k]>tol:m=i+1+k;keep[m]=True;st+=[(i,m),(m,j)]
    return P[keep]
for R,ax,val in(('s',1,400),('a',0,-2600)):
    d='/home/claude/am/'+R+'/';W,H,X0,Y0,U=json.load(open(d+'grid.json'));D=pickle.load(open(d+'tl.pkl','rb'));base=len(T)
    M=[add(e[3:].split('|')[0],e[3:].split('|')[1],'ppl') if e.startswith('@S:') else add(*e.split('|')) for e in D['NL']]
    for k in range(D['fin'].shape[1]):
        t=[];p=-1
        for i,y in enumerate(D['Y']):
            o=int(D['fin'][i,k]);o=M[o] if o>=0 else -1
            if o!=p:t+=[int(y),o];p=o
        T.append(t);GC[base+k]=(float(D['lon'][k]),float(D['la'][k]))
    if R=='a':     # アゾレス諸島は、すでにある島と同じ持ち主に
        ref=min((g for g in range(n0) if g in GC and -26<GC[g][0]<-24 and 36<GC[g][1]<39),key=lambda g:abs(GC[g][1]-37.7))
        for k in range(D['fin'].shape[1]):
            if D['lon'][k]>-32 and 36<D['la'][k]<41:T[base+k]=list(T[ref])
    sO,sN=[],[];out=[]
    def split(p,A,B,store):
        cur=[p[0]]
        for a,b in zip(p[:-1],p[1:]):
            if a[ax]==val and b[ax]==val:
                if len(cur)>1:out.append((np.array(cur),A,B))
                store.append((min(a[1-ax],b[1-ax]),max(a[1-ax],b[1-ax]),A if A>=0 else B));cur=[b]
            else:cur.append(b)
        if len(cur)>1:out.append((np.array(cur),A,B))
    for a,A,B in arcs:
        if (A<0)!=(B<0) and ((a[:-1,ax]==val)&(a[1:,ax]==val)).any() and (a[:,0].max()<10200):split([tuple(map(int,q)) for q in a],A,B,sO)
        else:out.append((a,A,B))
    bf=open(d+'arcs.bin','rb').read();o=0
    while o<len(bf):
        a,b,n=struct.unpack_from('<3i',bf,o);o+=12;p=np.frombuffer(bf,np.int32,2*n,o).reshape(n,2);o+=8*n
        Q=np.c_[p[:,0]*U+X0,p[:,1]*U+Y0];A=a+base if a>=0 else -1;B=b+base if b>=0 else -1
        z=[]
        if (A<0)!=(B<0) and ((Q[:-1,ax]==val)&(Q[1:,ax]==val)).any():
            tmp=out;out=[];split([tuple(map(int,q)) for q in Q],A,B,sN);z=out;out=tmp
        else:z=[(Q,A,B)]
        for P,A,B in z:
            P=P.astype(float);cl=(P[0]==P[-1]).all()
            for _ in range(3):
                if len(P)<4:break
                q=P.copy();q[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4;P=q
            if cl and len(P)>8:m=len(P)//2;P=np.r_[dp(P[:m+1],.9),dp(P[m:],.9)[1:]]
            else:P=dp(P,.9)
            r=[]
            for x,y in P:
                v=(int(round(x)),int(round(y)))
                if not r or r[-1]!=v:r.append(v)
            if len(r)>=2:out.append((np.array(r),A,B))
    br=sorted({v for a in sO+sN for v in a[:2]});f=lambda L,y:next((g for a,b,g in L if a<=y<b),-1);run=[];sO.sort();sN.sort()
    for u,w in zip(br[:-1],br[1:]):
        a,b=f(sO,u),f(sN,u)
        if a<0 and b<0:continue
        if run and run[-1][2:]==[a,b] and run[-1][1]==u:run[-1][1]=w
        else:run.append([u,w,a,b])
    for u,w,a,b in run:out.append((np.array([(u,val),(w,val)] if ax else [(val,u),(val,w)]),a if a>=0 else b,b if a>=0 else -1))
    print(R,'区画',len(T)-base,'継ぎ目',len(run),'つながり',sum(r[2]>=0 and r[3]>=0 for r in run));arcs=out
# 陸地側の年
AL="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_"
def ev(n):
    r=''
    while True:
        b=n&31;n>>=5
        if n:r+=AL[b|32]
        else:return r+AL[b]
SP=[[9999,-9999] for _ in N]
for t in T:
    for i in range(0,len(t),2):
        o=t[i+1]
        if o>=0:e=t[i+2]-1 if i+2<len(t) else 2024;SP[o]=[min(SP[o][0],t[i]),max(SP[o][1],e)]
Ys=sorted({y for t in T for y in t[0::2]});YI={y:i for i,y in enumerate(Ys)};cnt=collections.Counter(o for t in T for o in t[1::2]);OR=[int(o) for o,_ in cnt.most_common()];oi={o:i for i,o in enumerate(OR)}
us={};TU=[];ti=[]
for t in T:
    k=tuple(t)
    if k not in us:
        us[k]=len(TU);p=0;r=''
        for i in range(0,len(t),2):y=YI[t[i]];r+=ev(y-p)+ev(oi[t[i+1]]);p=y
        TU.append(r)
    ti.append(us[k])
def enc(p):
    r=[int(p[0][0]),-int(p[0][1])]
    for a,b in zip(p[:-1],p[1:]):r+=[int(b[0]-a[0]),-int(b[1]-a[1])]
    return ' '.join(map(str,r))
CL=dict(a=[enc(p) for p,_,_ in arcs],A=[int(a) for _,a,_ in arcs],B=[int(b) for _,_,b in arcs],E=[],H=[],N=N,SV=SV,ST=ST,EN=EN,S=SP,Y=Ys,SEA=C['SEA'],TU=TU,TI=''.join(map(ev,ti)),OR=OR)
t=json.dumps(CL,ensure_ascii=False,separators=(',',':')).replace('\\','\\\\').replace("'","\\u0027")
open('/home/claude/east/borders_fix2.js','w',encoding='utf8').write("self.CLDATA=JSON.parse('"+t+"');\n");json.dump(n0,open('n0.json','w'))
print('groups',len(T),'names',len(N),'years',len(Ys),'arcs',len(arcs),'MB',len(t)/1e6)
