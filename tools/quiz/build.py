import json,collections
Q=[];seen=set()
for f in 'abcd':
    for n,l in enumerate(open(f+'.txt',encoding='utf8'),1):
        a=l.rstrip('\n').split('|');assert len(a)==8,(f,n,l)
        w=a[6].split(';');assert len(w)==3 and a[5] not in w and len(set(w))==3,(f,n,a[5],w)
        assert a[4] not in seen,a[4];seen.add(a[4]);assert a[3] in 'hc' and a[1] in '1234'
        for x in [a[5]]:
            k=x.split('（')[0]
            if k in a[4]:print('答えが問題文に',f,n,a[4],x)
        lo,la=map(float,a[2].split());Q.append([int(a[0]),int(a[1]),lo,la,a[3],a[4],a[5],w,a[7]])
s='/* クイズ用の一問一答（ヨーロッパ中心） [年, レベル, 経度, 緯度, h歴史/c文化, 問題, 正解, [誤答3つ], 解説] */\nvar QZ_KNOW=[\n'+',\n'.join(json.dumps(q,ensure_ascii=False,separators=(',',':')) for q in Q)+'\n];\n'+open('essay.js',encoding='utf8').read()
open('/home/claude/lite/quiz-know.js','w').write(s)
print(len(Q),collections.Counter(q[4] for q in Q),collections.Counter(q[1] for q in Q))
