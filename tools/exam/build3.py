import json,re,sys
J=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':'));rd=lambda f:[l.rstrip('\n').split('|') for l in open(f,encoding='utf8') if l.strip()]
from extra import *
old=set()
for f in('index.html','events-more.js','east-events.js','euro-data.js'):
    s=open('/home/claude/lite/'+f,encoding='utf8').read();old|={m for m in re.findall(r'^\[-?\d+,"([^"]+)","',s,re.M)}
E=[];T=set()
for f in('ev_am.txt','ev_af.txt','ev_ex.txt'):
    for a in rd(f):
        assert len(a) in(8,9),(f,a);y,t,pl,lo,la,c,d,r=a[:8];lo,la=float(lo),float(la)
        assert c in('pol','war','dip','cul','soc'),a;assert r in('na','la','af','eu','me','ca','in','ea','se','oc'),a
        if t in old:print('すでにある',t);continue
        assert t not in T,t;T.add(t);assert d.endswith('。')
        E.append([int(y),t,pl,lo,la,c,d,(a[8] or None) if len(a)>8 else None,r])
pj=open('/home/claude/lite/people.js',encoding='utf8').read()+open('/home/claude/lite/east-events.js',encoding='utf8').read()+open('/home/claude/lite/events-more.js',encoding='utf8').read()
P=[]
for a in rd('pp.txt'):
    assert len(a)==6,a
    if f'["{a[0]}",' in pj:print('いる人',a[0]);continue
    P.append([a[0],int(a[1]),int(a[2]),float(a[3]),float(a[4]),a[5]])
B=[[int(a[0]),a[1],float(a[2]),float(a[3]),a[4],a[5],a[6]] for a in rd('battle.txt')];K=[[a[0],int(a[1]),int(a[2]),a[3],float(a[4]),float(a[5])] for a in rd('cap.txt')]
O=[[[(lambda x:[int(x[0]),int(x[1]),x[2],int(x[3])])(e.split(',')) for e in a[2].split(';')],float(a[0]),float(a[1])] for a in rd('city.txt')]
L=lambda n,x:'%s:[\n%s\n]'%(n,',\n'.join(map(J,x)))
s='/* 南北アメリカ・アフリカ南部と、難関大入試レベルの追加データ */\nvar EV_AM=[\n'+',\n'.join(map(J,E))+'\n];\nvar PEOPLE_AM=[\n'+',\n'.join(map(J,P))+'\n];\nvar AMER={'+',\n'.join([L('battles',B),L('capitals',K),L('cities',O),L('themes',TH),L('trade',TR),L('moves',MV)])+'};\n'
s+='''/* 地図が大西洋の西まで広がったので、途中で切れていた道すじをつなぐ */
AMER.patch=(M,T)=>{const m=n=>M.find(o=>o.n.includes(n)),t=n=>T.find(o=>o.n.includes(n));let o;
 if(o=m("コロンブス"))o.p=[[-6.89,37.23,1492.59],[-10,33,1492.62],[-15.4,28.1,1492.66],[-30,27.5,1492.7],[-50,27,1492.74],[-65,25.5,1492.77],[-74.5,24.1,1492.78],[-76,20.9,1492.83],[-72,19.9,1492.93]];
 if(o=m("ヴァイキング（北大西洋）"))o.p=[[5.3,60.4,860],[-7,62,870],[-14,64,872],[-21.9,64.1,874],[-36,64.5,982],[-43.5,59.7,984],[-46,60.9,985],[-52,64.2,990],[-60,62,998],[-60,55,999],[-55.6,51.6,1000]];
 if(o=t("大西洋三角貿易"))o.p=[[-2.98,53.4],[-6,48],[-10,40],[-15,28],[-17.4,14.67],[-13.5,9.5],[-8,4.8],[-1.35,5.08],[2.4,6.3],null,[2.4,6.3],[-8,3],[-26,6],[-45,11],[-59.5,13.2],[-72,17],[-76.8,17.9],null,[2.4,6.3],[-5,-2],[-25,-7],[-38.5,-13],null,[-76.8,17.9],[-81,24],[-75,31],[-55,40],[-30,47],[-10,50],[-2.98,53.4]];
 if(o=t("アカプルコ貿易"))o.p=o.p.concat([null,[-146,14],[-125,15.5],[-108,16.5],[-99.9,16.85]]);
 if(o=M.find(q=>/ガマ/.test(q.n)))o.p=[[-9.14,38.72,1497.52],[-15.4,28.1,1497.56],[-23.5,15,1497.6],[-20,0,1497.65],[-22,-15,1497.75],[-8,-30,1497.83],[18,-33.5,1497.86],[20,-35.2,1497.9],[31,-30.5,1497.98],[36,-22,1498.05],[40.9,-15,1498.17],[40.3,-3.5,1498.28],[50,5,1498.33],[65,10,1498.37],[75.78,11.25,1498.4]];
 if(o=t("インド航路"))o.p=[[-9.14,38.72],[-15.4,28],[-20,14],[-20,0],[-22,-15],[-8,-30],[17.5,-34.3],[20,-35.2],[31,-30.8],[36.5,-23],[40.9,-15],[40.4,-4],[50,3],[63,10],[73.8,15.4]];
};
'''
open('/home/claude/lite/am-data.js','w',encoding='utf8').write(s);print('出来事',len(E),'人物',len(P),'戦い',len(B),'首都',len(K),'都市',len(O))
# クイズ
top=[l.rstrip('\n').split('|') for l in open('topo.txt',encoding='utf8') if l.strip()];kind={'山脈','山','高原','平原','砂漠','川','湖','海','湾','海峡','半島','島'}
C=[[a[0],a[1],float(a[2]),float(a[3]),int(a[4]),a[5]]+([1] if len(a)>6 else []) for a in rd('qcity.txt')];R=[[a[0],float(a[1]),float(a[2]),int(a[3]),int(a[4]),a[5]] for a in rd('qregion.txt')]
q='/* クイズ：南北アメリカ・アフリカ南部 */\nQZ_CITY.push(\n'+',\n'.join(map(J,C))+'\n);\nQZ_REGION.push(\n'+',\n'.join(map(J,R))+'\n);\nQZ_TERR.push(\n'+',\n'.join(J([a[0],a[1],float(a[2]),float(a[3]),int(a[4]),a[5]]) for a in top)+'\n);\n'
open('/home/claude/lite/quiz-am.js','w',encoding='utf8').write(q)
t=open('/home/claude/txt/topo.txt',encoding='utf8').read();add=[l for l in open('topo.txt',encoding='utf8') if l.split('|')[0] not in {x.split('|')[0] for x in t.split('\n')}]
open('/home/claude/txt/topo.txt','w',encoding='utf8').write(t.rstrip('\n')+'\n'+''.join(add));print('地形',len(add))
