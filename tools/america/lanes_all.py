import re, json, math, collections, numpy as np
s=open('/home/claude/lite/borders.js',encoding='utf8').read()
import subprocess
CL=json.loads(subprocess.run(['node','-e',"const m={};new Function('self',require('fs').readFileSync('/home/claude/lite/borders.js','utf8'))(m);process.stdout.write(JSON.stringify(m.CLDATA))"],capture_output=True,text=True).stdout)
N,SV,ST=CL['N'],CL['SV'],CL['ST']
AL="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_";MM={c:i for i,c in enumerate(AL)}
def dv(st):
    o=[];n=sh=0
    for c in st:
        q=MM[c];n|=(q&31)<<sh;sh+=5
        if not q&32:o.append(n);n=sh=0
    return o
UU=[]
for st in CL['TU']:
    v=dv(st);yi=0;u=[]
    for k in range(0,len(v),2):yi+=v[k];u+=[CL['Y'][yi],CL['OR'][v[k+1]]]
    UU.append(u)
TI=dv(CL['TI']);NG=len(TI);TL=[UU[i] for i in TI];T2=TL
arcs=[]
for t,ga_,gb_ in zip(CL['a'],CL['A'],CL['B']):
    v=list(map(int,t.split()));x,y=v[0],v[1];r=[(x,y)]
    for k in range(2,len(v),2):x+=v[k];y+=v[k+1];r.append((x,y))
    arcs.append((r,ga_,gb_))
RAD=math.pi/180
def lat_of(y):return (2*math.atan(math.exp(y/100*RAD))-math.pi/2)/RAD
# segments
X1=[];Y1=[];X2=[];Y2=[];GA=[];GB=[]
for r,a,b in arcs:
    for i in range(len(r)-1):
        X1.append(r[i][0]);Y1.append(r[i][1]);X2.append(r[i+1][0]);Y2.append(r[i+1][1]);GA.append(a);GB.append(b)
X1,Y1,X2,Y2,GA,GB=map(np.array,(X1,Y1,X2,Y2,GA,GB))
print('segs',len(X1))
# group centroid (lon/lat) via signed shoelace in merc
cr=X1*Y2-X2*Y1
def acc(idx,w):
    out=np.zeros(NG+1);np.add.at(out,idx,w);return out
ia=np.where(GA>=0,GA,NG);ib=np.where(GB>=0,GB,NG)
Ar=acc(ia,cr)-acc(ib,cr)
Cx=acc(ia,cr*(X1+X2))-acc(ib,cr*(X1+X2))
Cy=acc(ia,cr*(Y1+Y2))-acc(ib,cr*(Y1+Y2))
with np.errstate(all='ignore'):
    gx=Cx[:NG]/(3*Ar[:NG]);gy=Cy[:NG]/(3*Ar[:NG])
_g=np.array(json.load(open('ga.json')),float);gx,gy=_g[:,1],_g[:,2]
gA=_g[:,0]*1.11195**2*np.cos(np.array([lat_of(v) for v in gy])*RAD)**2
print('total km2',gA.sum()/1e6)
def contain(px,py):
    m=((Y1<=py)&(Y2>py))|((Y2<=py)&(Y1>py))
    xs=X1[m]+(py-Y1[m])*(X2[m]-X1[m])/(Y2[m]-Y1[m])
    k=xs>px
    sg=np.ones(k.sum(),int)
    w=collections.Counter()
    for a,b,v in zip(GA[m][k],GB[m][k],sg):
        if a>=0:w[a]+=v
        if b>=0:w[b]+=v
    c=[g for g,v in w.items() if v%2]
    return c
def owner(g,y):
    t=TL[g];o=-1
    for i in range(0,len(t),2):
        if t[i]<=y:o=t[i+1]
        else:break
    return o
def lanekey(o):
    if o<0:return None
    return SV[o] or N[o]
# events
EVs=json.load(open('ev_e.json'));evo=[]
for e in EVs:
    y,t,lon,lat=e[0],e[1],e[3],e[4]
    py=round(math.log(math.tan(math.pi/4+lat*RAD/2))/RAD*100);px=round(lon*100)
    gs=contain(px,py);k=None
    for g in gs:
        k=lanekey(owner(g,y))
        if k:break
    if not k:
        for g in gs:
            t2=T2[g];o=-1
            for i in range(0,len(t2),2):
                if t2[i]<=y:o=t2[i+1]
            k=lanekey(o)
            if k:break
    evo.append(k)
print('events mapped',sum(1 for k in evo if k),'/',len(evo))
# lane area timelines
delta=collections.defaultdict(lambda:collections.defaultdict(float))
core=collections.defaultdict(lambda:[0.0,0.0,0.0])
for g in range(NG):
    t=TL[g];a=float(gA[g])
    if not math.isfinite(gx[g]):continue
    for i in range(0,len(t),2):
        o=t[i+1];k=lanekey(o)
        if not k:continue
        y0=t[i];y1=t[i+2] if i+2<len(t) else 2030
        delta[k][y0]+=a;delta[k][y1]-=a
        w=a*(min(y1,2026)-y0);c=core[k];c[0]+=w;c[1]+=w*gx[g];c[2]+=w*gy[g]
kind={}
for i,n in enumerate(N):
    k=SV[i] or n
    if ST[i]=='ppl':kind.setdefault(k,'p')
    else:kind[k]='s'
def region(lon,lat):
    if lon<-26 or lon<-24 and lat<30:return 'lam' if lat<24 or lat<32.5 and lon<-97.2 and lat<31.6-(lon+106.5)*.62 else 'nam'
    if lon>=131 and lat<23 or lon>=112 and lat<-10.5 or lon>=190:return 'oc'
    if lon>=88 and lat>=52:return 'ee'
    if lon>=117 and lat>=21.5 or 108<lon<111.5 and 18<lat<20.3:return 'ea'
    if lon>=92.5 and lat<22.5 or 94<lon<100 and lat<27:return 'se2'
    if lon>=88 and lat>=18:return 'ea'
    if lat>=50 and lon>=20:return 'ee'
    if lon>=60 and lat<37:return 'sa'
    if lon>=48 and lat>=36:return 'ca'
    if lat<16:return 'af'
    if lat<35.5 and lon<33:return 'na'
    if lon>=27.5 and lat<42:return 'me'
    if lon>=36 and lat<47:return 'me'
    if lon<8 and lat>=43.5:return 'we'
    if lat>=54.5 and lon<32:return 'nr'
    if lat>=45.6 and lon<20:return 'ce'
    if lat>=44 and lon>=20:return 'ee'
    return 'se'
OVR=[(r'領|委任|保護|東インド会社','__keep'),(r'^(フランス|イギリス|大英帝国|イングランド|グレートブリテン|連合王国)','we'),(r'神聖ローマ','ce'),(r'ビザンツ|東ローマ|ローマ帝国|ローマ共和|西ローマ','se')]
MEM={}
FAM=[(r'^(ヤマト政権（飛鳥時代）|日本（奈良時代）|日本（平安時代）|鎌倉幕府|建武の新政|室町幕府|豊臣政権|江戸幕府|大日本帝国|日本帝国|日本)$','日本','ea'),
(r'^(朝鮮（李氏）|大韓帝国)$','朝鮮・大韓帝国','ea'),(r'^(新羅|新羅（統一新羅）)$','新羅','ea'),
(r'^(中山（琉球）|琉球王国)$','琉球王国','ea'),
(r'^(後金|清)$','清（後金）','ea'),
(r'^(呉朝（ベトナム）|大越（ベトナム）|黎朝大越国|阮朝越南国|ベトナム民主共和国（北ベトナム）|ベトナム社会主義共和国)$','ベトナム（大越・阮朝）','se2'),
(r'^(カンボジア王国|カンボジア|民主カンプチア（ポル・ポト政権）|カンプチア人民共和国)$','カンボジア','se2'),
(r'^(ニュージーランド植民地|ニュージーランド)$','ニュージーランド','oc'),
(r'^(西フランク王国|フランス王国|ブルボン朝フランス王国|フランス第一共和政|フランス（総裁政府）|フランス（統領政府）|フランス第一帝政|フランス第二共和政|フランス第二帝政|フランス第三共和政|自由フランス|フランス第四共和政|フランス第五共和政)$','フランス','we'),
(r'^(ノルマン朝イングランド|イングランド王国|イングランド共和国|グレートブリテン王国|イギリス|大英帝国)$','イギリス（イングランド）','we'),
(r'^(モスクワ大公国|ロシア・ツァーリ国|ロシア帝国|ロシア臨時政府|ソ連|ソ連構成共和国|ロシア連邦)$','ロシア・ソ連','ee'),
(r'^(東フランク王国|ドイツ王国|北ドイツ連邦|ドイツ帝国|ヴァイマル共和国|ナチス・ドイツ|ドイツ連邦共和国|ドイツ連邦共和国（西ドイツ）)$','ドイツ','ce'),
(r'^(ハプスブルク家|ハプスブルク君主国|オーストリア帝国|オーストリア＝ハンガリー帝国|オーストリア|オーストリア共和国)$','オーストリア（ハプスブルク）','ce'),
(r'^(ブランデンブルク辺境伯領|ブランデンブルク選帝侯領|ブランデンブルク＝プロイセン|プロイセン公国|プロイセン王国|プロイセン)$','プロイセン（ブランデンブルク）','ce'),
(r'^(共和政ローマ|ローマ帝国|西ローマ帝国)$','ローマ','se'),
(r'^(東ローマ帝国|ビザンツ帝国)$','ビザンツ帝国（東ローマ）','se'),
(r'^(スペイン王国|スペイン帝国|スペイン・ポルトガル同君連合|スペイン第一共和政|スペイン|スペイン第二共和政|フランコ体制のスペイン)$','スペイン','se'),
(r'^(イタリア王国|イタリア共和国)$','イタリア','se'),
(r'^(ポーランド王国|ポーランド＝リトアニア共和国|ワルシャワ公国|ポーランド第二共和国|ポーランド)$','ポーランド','ee'),
(r'^(スウェーデン王国|スウェーデン帝国（バルト帝国）|スウェーデン)$','スウェーデン','nr'),
(r'^(オスマン帝国|トルコ共和国)$','オスマン帝国・トルコ','me'),
(r'^(ハンガリー大公国|ハンガリー王国|ハンガリー|ハンガリー人民共和国)$','ハンガリー','ce'),
(r'^(イギリス東インド会社|英領インド帝国)$','イギリス領インド','sa'),
(r'^アメリカ合衆国$','アメリカ合衆国','nam'),(r'^(メロヴィング朝フランク王国|フランク王国)$','フランク王国','we')]
def famof(k):
    for pat,f,r in FAM:
        if re.search(pat,k):return f,r
    return None,None
raw={}
for k,d in delta.items():
    cur=0;pts=[]
    for y in sorted(d):
        cur+=d[y];v=max(0,cur/1000)
        if pts and pts[-1][0]==y:pts[-1][1]=v
        else:pts.append([y,v])
    raw[k]=pts
def at(pts,y):
    v=0
    for yy,vv in pts:
        if yy<=y:v=vv
        else:break
    return v
fams=collections.defaultdict(list)
for k in list(raw):
    f,r=famof(k)
    if f:fams[f].append(k)
famreg={f:r for pat,f,r in FAM}
series={}   # name -> (pts, labels, members)
for f,mem in fams.items():
    ys=sorted(set(y for m in mem for y,v in raw[m]))
    first={m:min([y for y,v in raw[m] if v>0] or [9999]) for m in mem}
    pts=[];lab=[]
    for y in ys:
        vals=[(at(raw[m],y),m) for m in mem];tot=sum(v for v,m in vals)
        pts.append([y,tot]);best=max(vals)
        nm=best[1] if best[0]>0 else None
        if nm and lab and not f.startswith('ベトナム') and first[nm]<first[lab[-1][1]]:nm=None
        if nm and (not lab or lab[-1][1]!=nm):lab.append([y,nm])
    series[f]=(pts,lab,mem)
inf=set(m for mem in fams.values() for m in mem)
for k,p in raw.items():
    if k not in inf:series[k]=(p,[],[k])
lanes=[]
for k,(pts0,lab,mem) in series.items():
    pts=[]
    for y,v in pts0:
        v=round(v)
        if pts and pts[-1][1]==v:continue
        pts.append([y,v])
    sp=[]
    for y,v in pts:
        if sp and v>0 and sp[-1][1]>0 and abs(v-sp[-1][1])<=max(1,0.03*sp[-1][1]):continue
        sp.append([y,v])
    if sp and sp[-1][1]!=0:sp.append([2030,0])
    mx=max(v for y,v in sp) if sp else 0
    if mx<5:continue
    w=[0,0,0]
    for m in mem:
        c=core[m];w=[w[0]+c[0],w[1]+c[1],w[2]+c[2]]
    lon=w[1]/w[0]/100;lat=lat_of(w[2]/w[0])
    rg=famreg.get(k) or region(lon,lat)
    if k not in famreg:
        for pat,r2 in OVR:
            if re.search(pat,k):
                if r2!='__keep':rg=r2
                break
    lanes.append({'n':k,'r':rg,'k':kind.get(mem[0],'s'),'mx':mx,'p':sp,'lab':[[y,n] for y,n in lab] if len(lab)>1 or (lab and lab[0][1]!=k) else []})
    for m in mem:MEM[m]=k
print('lanes',len(lanes),collections.Counter(l['r'] for l in lanes))
lanes.sort(key=lambda l:-l['mx'])
LI={l['n']:i for i,l in enumerate(lanes)}
for m,f in MEM.items():
    if f in LI:LI[m]=LI[f]
out={'L':[[l['n'],l['r'],l['k'],[x for p in l['p'] for x in p]]+([[x for p in l['lab'] for x in p]] if l['lab'] else []) for l in lanes],
     'E':{e[1]:LI[k] for e,k in zip(EVs,evo) if k and k in LI}}
O=open('chrono_west.js',encoding='utf8').read();O=json.loads(O[O.find('{'):O.rfind('}')+1]);miss=set()
for t,i in O['E'].items():
    n=O['L'][i][0]
    if n in LI:out['E'][t]=LI[n]
    else:miss.add(n)
print('lost lanes',miss)
inv=[l['n'] for l in lanes]
json.dump([[e[0],e[1],inv[out['E'][e[1]]] if e[1] in out['E'] else None] for e in EVs],open('evmap.json','w'),ensure_ascii=False)
oldR={l[0]:l[1] for l in O['L']}
for l in out['L']:
    if l[0] in oldR and oldR[l[0]]!='ea' and l[1] not in('se2','nam','lam'):l[1]=oldR[l[0]]
    elif l[1]=='se2':l[1]='sea'
print(collections.Counter(l[1] for l in out['L']))
js='const CHR='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n'
open('/home/claude/lite/chrono-data.js','w',encoding='utf8').write(js)
print('size KB',len(js.encode())/1000)
for l in lanes[:40]:print(l['n'],l['r'],l['mx'])
