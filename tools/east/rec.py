import geopandas as gpd, shapely, pickle
from shapely.geometry import box
df=gpd.read_file('/home/claude/ext/cliopatria/data/cliopatria.geojson')
print(df.Type.value_counts().to_dict(),len(df))
B=box(101.9,-56,180,82)
d=df[df.intersects(B)].copy()
d['geometry']=d.geometry.buffer(0).intersection(B)
d=d[~d.is_empty];d['ae']=d.to_crs(6933).area/1e6
d.to_pickle('clio_e.pkl')
g=d.groupby('Name').agg(f=('FromYear','min'),t=('ToYear','max'),n=('Name','size'),a=('ae','max'),mem=('MemberOf','first'),comp=('Components','first'),x=('geometry',lambda s:round(s.iloc[0].centroid.x)),y=('geometry',lambda s:round(s.iloc[0].centroid.y)))
print(len(d),len(g))
for n,r in g.sort_values('f').iterrows():print(f"{n}|{r.f}|{r.t}|{r.n}|{r.a/1000:.0f}|{r.x},{r.y}|{r.mem or ''}")
