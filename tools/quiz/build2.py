import json,re
J=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':'))
rd=lambda f:[l.rstrip('\n').split('|') for l in open(f,encoding='utf8') if l.strip()]
C=[]
for a in rd('city.txt'):
    assert len(a) in(6,7),a;r=[a[0],a[1],float(a[2]),float(a[3]),int(a[4]),a[5]]
    if len(a)==7:r.append(1)
    C.append(r)
T=[[a[0],a[1],float(a[2]),float(a[3]),int(a[4]),a[5]] for a in rd('terr.txt')]
R=[[a[0],float(a[1]),float(a[2]),int(a[3]),int(a[4]),a[5]] for a in rd('region.txt')]
B=[[int(a[0]),a[1],float(a[2]),float(a[3]),a[4],a[5],a[6]] for a in rd('battle.txt')]
K=[[a[0],int(a[1]),int(a[2]),a[3],float(a[4]),float(a[5])] for a in rd('cap.txt')]
O=[]
for a in rd('old.txt'):
    e=[]
    for x in a[2].split(';'):
        f,t,n=x.split(',')
        if e and e[-1][2]==n:e[-1][1]=int(t);continue
        e.append([int(f),int(t),n,2])
    O.append([e,float(a[0]),float(a[1])])
E=[[int(a[0]),a[1],a[2],float(a[3]),float(a[4]),a[5],a[6]] for a in rd('ev.txt')]
for r in E:assert len(r)==7
for L in (C,T,R):
    n=[x[0] for x in L];assert len(n)==len(set(n)),[x for x in n if n.count(x)>1]
open('/home/claude/lite/euro-data.js','w').write('/* ヨーロッパの追加データ（地図とクイズの両方で使う） */\nvar EV_EU2=[\n'+',\n'.join(map(J,E))+'\n];\nvar EURO={battles:[\n'+',\n'.join(map(J,B))+'\n],capitals:[\n'+',\n'.join(map(J,K))+'\n],cities:[\n'+',\n'.join(map(J,O))+'\n]};\n')
s=open('/home/claude/lite/quiz-know.js').read()
s+='QZ_CITY.push(\n'+',\n'.join(map(J,C))+'\n);\nQZ_TERR.push(\n'+',\n'.join(map(J,T))+'\n);\nQZ_REGION.push(\n'+',\n'.join(map(J,R))+'\n);\n'
open('/home/claude/lite/quiz-know.js','w').write(s)
print('都市',len(C),'地形',len(T),'地域',len(R),'戦い',len(B),'首都',len(K),'旧名',len(O),'出来事',len(E))
