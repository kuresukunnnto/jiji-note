import re,json,math,numpy as np,geopandas as gpd,shapely
from shapely.geometry import Polygon,box,LineString
from shapely.ops import unary_union,linemerge
RAD=math.pi/180;yy=lambda la:-np.log(np.tan(np.pi/4+la*RAD/2))/RAD*100
m=lambda g:shapely.transform(g,lambda c:np.c_[c[:,0]*100,yy(np.clip(c[:,1],-60,76.0))])
src=open('/tmp/index_base.html',encoding='utf8').read() if False else open('/home/claude/lite/index.html',encoding='utf8').read()
import os
if not os.path.exists('base_west.json'):
    i=src.index('const BASE={');j=src.index('\n',i);B=json.loads(src[i+11:src.rindex('}',i,j)+1]);json.dump(B,open('base_west.json','w'))
B=json.load(open('base_west.json'))
def parse(d):
    out=[];mode='M';n=None;x=y=0
    for a,b in re.findall(r'([MLlz])|(-?\d+)',d):
        if a:
            mode=a;n=None
            if a=='z':out[-1].append(out[-1][0]);x,y=out[-1][0]
            continue
        v=int(b)
        if n is None:n=v;continue
        if mode=='M':x,y=n,v;out.append([(x,y)]);mode='l'
        else:
            x+=n;y+=v;out[-1].append((x,y))
        n=None
    return out
def evenodd(rs):
    ps=sorted([Polygon(r).buffer(0) for r in rs if len(r)>=4],key=lambda p:-p.area);T=[];
    for p in ps:
        if p.is_empty:continue
        c=p.representative_point();d=sum(1 for q in T if q[0].contains(c));T.append((p,d))
    pos=unary_union([p for p,d in T if d%2==0]);neg=[p for p,d in T if d%2==1]
    return pos.difference(unary_union(neg)) if neg else pos
Lw=evenodd(parse(B['land'])).intersection(box(-2700,-20000,10100,6000))
WIN=box(101,-49,214,76);NA=Polygon([(191.4,53),(214,50),(214,77),(191.8,77),(191.0,65)])
L=[]
for fn in('ne_10m_land','ne_10m_minor_islands'):
    for g in gpd.read_file(f'ne/geojson/{fn}.geojson').geometry.buffer(0):
        for sh in(0,360):
            q=shapely.affinity.translate(g,sh) if sh else g
            if q.intersects(WIN):L.append(q.intersection(WIN))
Le=m(unary_union(L).difference(NA))
E=[]
for p in (Le.geoms if hasattr(Le,'geoms') else [Le]):
    if p.geom_type!='Polygon':continue
    lat=(2*math.atan(math.exp(-p.centroid.y/100*RAD))-math.pi/2)/RAD;km=p.area*(1.1132*math.cos(lat*RAD))**2;lon=p.centroid.x/100
    jp=122.5<lon<146.5 and 24<lat<46;pac=lon>144 and lat<30
    if km<(6 if jp else 3 if pac else 25):continue
    p=p.simplify(1.0 if jp else 1.6)
    if km<40 and pac:p=p.buffer(max(0,1.6-math.sqrt(p.area/3.14)))   # 太平洋の小島は、見えるように少しだけ大きく
    if p.is_valid and not p.is_empty:E.append(p)
Le=unary_union(E);edge=Le.intersection(box(10100,-20000,10102,6000))
full=unary_union([Lw.buffer(0),Le,shapely.affinity.translate(edge,-1.5)]).buffer(0)
print('pts west',shapely.get_num_coordinates(Lw),'east',shapely.get_num_coordinates(Le),'full',shapely.get_num_coordinates(full))
def enc(rs,close):
    o=''
    for r in rs:
        r=[(round(x),round(y)) for x,y in r];q=[r[0]]
        for v in r[1:]:
            if v!=q[-1]:q.append(v)
        if close:
            if q[0]==q[-1]:q=q[:-1]
            if len(q)<3:continue
        if len(q)<2:continue
        s=f'M{q[0][0]} {q[0][1]}';p=q[0]
        for v in q[1:]:s+=f'l{v[0]-p[0]} {v[1]-p[1]}';p=v
        o+=s+('z' if close else '')
    return o.replace(' -','-')
rings=[]
for p in (full.geoms if hasattr(full,'geoms') else [full]):rings+=[p.exterior.coords]+[i.coords for i in p.interiors if Polygon(i).area>3]
land=enc(rings,True)
lk=gpd.read_file('ne/geojson/ne_50m_lakes.geojson').geometry.buffer(0);K=[]
for g in lk:
    if g.intersects(box(101,-49,180,76)):
        q=m(g.intersection(box(101,-49,180,76)));
        for p in (q.geoms if hasattr(q,'geoms') else [q]):
            if p.geom_type=='Polygon' and p.area>25:K.append(p)
Kw=evenodd(parse(B['lakes'])).intersection(box(-3000,-20000,10100,6000));Kf=unary_union([Kw]+[p.simplify(1.2) for p in K]+[shapely.affinity.translate(p.intersection(box(10100,-20000,10102,6000)),-1.5) for p in K])
lr=[]
for p in (Kf.geoms if hasattr(Kf,'geoms') else [Kf]):lr+=[p.exterior.coords]+[i.coords for i in p.interiors if Polygon(i).area>6]
lakes=enc(lr,True)
rv=gpd.read_file('ne/geojson/ne_50m_rivers_lake_centerlines.geojson');R=[]
for g in rv.geometry:
    if g is None or not g.intersects(box(101,-49,180,76)):continue
    q=m(g.intersection(box(101,-49,180,76)))
    for p in (q.geoms if hasattr(q,'geoms') else [q]):
        if p.geom_type=='LineString' and p.length>30:R.append(p.simplify(1.3))
# 日本などの主な川（10m版から）
r10=gpd.read_file('ne/geojson/ne_10m_rivers_lake_centerlines.geojson')
for _,r in r10.iterrows():
    if r.geometry is None or r.geometry.is_empty:continue
    c=r.geometry.centroid
    if (128<c.x<146 and 30.5<c.y<45.8 and not(c.x<130.8 and c.y>34.8) and not(c.y>42.2 and c.x<139)) or (120<c.x<122.2 and 21.8<c.y<25.4) or (124.5<c.x<130 and 34<c.y<38):
        q=m(r.geometry)
        for p in (q.geoms if hasattr(q,'geoms') else [q]):
            if p.length>18:R.append(p.simplify(1.0))
rivers=B['rivers']+enc([p.coords for p in R],False)
NB=dict(B);NB.update(land=land,lakes=lakes,rivers=rivers);print({k:len(v) for k,v in NB.items()})
t='const BASE='+json.dumps(NB,separators=(',',':'))+';'
i=src.index('const BASE={');j=src.index('\n',i);src=src[:i]+t+src[j:]
src=src.replace('for(let lon=-20;lon<=100;lon+=10){const a=prj(lon,-3),b=prj(lon,75)','for(let lon=-20;lon<=210;lon+=10){const a=prj(lon,-49),b=prj(lon,75)').replace('for(let lat=0;lat<=70;lat+=10){const a=prj(-26,lat),b=prj(101,lat)','for(let lat=-40;lat<=70;lat+=10){const a=prj(-26,lat),b=prj(214,lat)')
open('/home/claude/lite/index.html','w',encoding='utf8').write(src)
