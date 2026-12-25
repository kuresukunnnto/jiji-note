# 海岸線・湖・川に、アフリカ南部と南北アメリカを足す（index.html の BASE）
import re,json,math,os,sys;from geo import *
RAD=math.pi/180;yy=lambda la:-np.log(np.tan(np.pi/4+la*RAD/2))/RAD*100
m=lambda g:shapely.transform(g,lambda c:np.c_[c[:,0]*100,yy(np.clip(c[:,1],-60,76.0))])
F='/home/claude/lite/index.html';src=open(F,encoding='utf8').read();i=src.index('const BASE={');j=src.index('\n',i)
if not os.path.exists('base_old.json'):open('base_old.json','w').write(src[i+11:src.rindex('}',i,j)+1])
B0=json.load(open('base_old.json'));s=open('/home/claude/east/base.py').read();exec(s[s.index('def parse(d):'):s.index("Lw=evenodd")]);exec(s[s.index('def enc(rs,close):'):s.index('rings=[]')])
old=evenodd(parse(B0['land'])).buffer(0);print('old',[round(v) for v in old.bounds])
import data_a,data_s
L={'a':[],'s':[]}
for f in('ne_10m_land','ne_10m_minor_islands'):
    for g in gpd.read_file(NE+f+'.geojson').geometry.buffer(0):
        for k,D in(('a',data_a),('s',data_s)):
            b_=box(-26,-57,102,-2.9) if k=='s' else D.BOX
            if g.intersects(b_):q=g.intersection(b_);L[k].append(q.difference(D.CUT) if D.CUT is not None else q)
N=[]
for k,cl in(('a',box(-17200,-12026,-2597,7000)),('s',box(-2600,298,10200,7000))):
    g=m(unary_union(L[k])).intersection(cl)
    for p in g.geoms:
        if p.geom_type!='Polygon':continue
        lat=(2*math.atan(math.exp(-p.centroid.y/100*RAD))-math.pi/2)/RAD;lon=p.centroid.x/100;km=p.area*(1.1132*math.cos(lat*RAD))**2
        car=(-86<lon<-58 and 10<lat<28) or lon>35 or (lat<30 and lon<-95) or lat<0 and -40<lon<15
        if km<(6 if car else 60):continue
        p=p.simplify(1.0 if car else 1.6)
        if km<60:p=p.buffer(max(0,1.6-math.sqrt(p.area/3.14)))
        if p.is_valid and not p.is_empty:N.append(p)
new=unary_union(N);full=unary_union([old.intersection(box(-2600,-13000,30000,300)).union(old.intersection(box(10100,-13000,30000,9000))),new]).buffer(0)
rings=[]
for p in full.geoms:rings+=[p.exterior.coords]+[i_.coords for i_ in p.interiors if Polygon(i_).area>3]
land=enc(rings,True)
R1=unary_union([box(-172,-57,-26,76),box(-26,-57,60,-3)])
def geoms(q):return list(q.geoms) if hasattr(q,'geoms') else [q]
lr=[]
for g in gpd.read_file(NE+'ne_50m_lakes.geojson').geometry.buffer(0):
    if g.intersects(R1):
        for p in geoms(m(g)):
            if p.geom_type=='Polygon' and p.area>40:lr.append(p.simplify(1.2))
ol=evenodd(parse(B0['lakes'])).buffer(0);lk=unary_union([ol]+lr);r2=[]
for p in geoms(lk):r2+=[p.exterior.coords]+[i_.coords for i_ in p.interiors if Polygon(i_).area>6]
R=[]
for g in gpd.read_file(NE+'ne_50m_rivers_lake_centerlines.geojson').geometry:
    if g is None or not g.intersects(R1):continue
    for p in geoms(m(g.intersection(R1))):
        if p.geom_type=='LineString' and p.length>60:R.append(p.simplify(1.4))
B0.update(land=land,lakes=enc(r2,True),rivers=B0['rivers']+enc([p.coords for p in R],False));print({k:len(v) for k,v in B0.items()})
src=src[:i]+'const BASE='+json.dumps(B0,separators=(',',':'))+';'+src[j:]
for a,b in(("for(let lon=-20;lon<=210;lon+=10){const a=prj(lon,-49)","for(let lon=-170;lon<=210;lon+=10){const a=prj(lon,-57)"),("for(let lat=-40;lat<=70;lat+=10){const a=prj(-26,lat)","for(let lat=-50;lat<=70;lat+=10){const a=prj(-172,lat)")):src=src.replace(a,b)
open(F,'w',encoding='utf8').write(src)
