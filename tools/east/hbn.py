import geopandas as gpd,glob,re,collections
from shapely.geometry import box
B=box(101.9,-56,180,82);C=collections.defaultdict(list)
for f in glob.glob('hb/geojson/world_*.geojson'):
    y=re.search(r'world_(bc)?(\d+)',f);y=int(y[2])*(-1 if y[1] else 1)
    if y<-3500 or 'qmd' in f:continue
    d=gpd.read_file(f);d['geometry']=d.geometry.buffer(0).intersection(B);d=d[~d.is_empty]
    for _,r in d.iterrows():
        if r.geometry.area>0.3:C[(r.get('NAME') or '∅')].append((y,round(r.geometry.area)))
for n,l in sorted(C.items(),key=lambda x:min(q[0] for q in x[1])):
    l.sort();print(n,'|',' '.join(f'{y}' for y,a in l[:14]),'| a',max(a for y,a in l))
