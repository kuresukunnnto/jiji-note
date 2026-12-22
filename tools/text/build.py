import json,re
rd=lambda f:[l.rstrip('\n') for l in open(f,encoding='utf8') if l.strip()]
D={'ev':{},'pp':{},'st':{}}
for f in('ev1.txt','ev2.txt','ev3.txt','ev4.txt'):
    for l in rd(f):k,v=l.split('|',1);D['ev'][k]=v
for l in rd('pp.txt'):k,v=l.split('|',1);D['pp']['則天武后' if k.startswith('則天武后') else k]=v
for l in rd('st.txt'):
    k,v=l.split('|',1)
    for n in k.split('/'):D['st'][n]=v
open('/home/claude/lite/desc.js','w',encoding='utf8').write('/* 国・人物・出来事のくわしい説明（必要になったときに読み込む） */\nwindow.DESC='+json.dumps(D,ensure_ascii=False,separators=(',',':'))+';\n')
T=[]
for l in rd('topo.txt'):n,k,la,lo,lv,d=l.split('|');T.append([n,k,float(lo),float(la),int(lv),d])
open('/home/claude/lite/topo.js','w',encoding='utf8').write('/* 地形の名前と説明  [名前, 種類, 経度, 緯度, 大きさ1-4, 説明] */\nconst TOPO='+json.dumps(T,ensure_ascii=False,separators=(',',':')).replace('],[','],\n[')+';\n'+open('topo-code.js',encoding='utf8').read())
print({k:len(v) for k,v in D.items()},len(T))
