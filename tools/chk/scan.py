from lib import *
import shapely
from shapely.geometry import LineString
C,Y,ow,TI,arcs=load();N=C['N'];ST=C['ST'];nT=len(TI)
g=json.load(open('/home/claude/build/ga.json'));ar=np.array([a[0] for a in g]);px=np.array([a[1] for a in g]) if len(g[0])>2 else None;py=np.array([a[2] for a in g]) if len(g[0])>2 else None
O=ow[TI];sea=set(C['SEA'])
S=np.zeros((len(N)+1,len(Y)))
for t in range(len(Y)):np.add.at(S[:,t],O[:,t],ar)
def where(i,t):
    m=np.where(O[:,t]==i)[0];
    if not len(m):return ''
    k=m[ar[m].argmax()];return '%.0f,%.0f'%(px[k]/100,ilat(py[k])) if px is not None else ''
print('ppl after 1925:')
for t in [int(np.searchsorted(Y,y,'right')-1) for y in(1925,1950,2000)]:
    print(Y[t],[(N[i],round(S[i,t]/1e4,2),where(i,t)) for i in range(len(N)) if ST[i]=='ppl' and S[i,t]>0])
print('tails:')
for i in range(len(N)):
    if ST[i]=='ppl' or S[i].max()<3e4:continue
    pk=S[i].max();a=np.where(S[i]>0)[0];big=np.where(S[i]>pk*.06)[0];
    d1=Y[a[-1]]-Y[big[-1]];d0=Y[big[0]]-Y[a[0]]
    if d1>25:print(N[i],'後',Y[big[-1]],'→',Y[a[-1]],where(i,a[-1]),round(S[i,a[-1]]/pk*100,2),end=' | ')
    if d0>60:print(N[i],'前',Y[a[0]],'→',Y[big[0]],where(i,a[0]),round(S[i,a[0]]/pk*100,2),end=' | ')
print('\ngaps:')
for i in range(len(N)):
    if ST[i]=='ppl':continue
    a=np.where(S[i]>0)[0]
    for x,y in zip(a[:-1],a[1:]):
        if y-x>1 and Y[y]-Y[x+1]<90:print(N[i],Y[x+1],Y[y],end=' | ')
