import warnings;warnings.filterwarnings("ignore")
import numpy as np,shapely,geopandas as gpd,math,pickle,os
from shapely.geometry import Polygon,box,LineString
from shapely.ops import unary_union
NE='/home/claude/east/ne/geojson/'
if os.path.exists('/tmp/adm.pkl'):a1=pickle.load(open('/tmp/adm.pkl','rb'))
else:
    a1=gpd.read_file(NE+'ne_10m_admin_1_states_provinces.geojson')[['adm0_a3','name','iso_3166_2','geometry']].copy();a1['geometry']=a1.geometry.buffer(0);pickle.dump(a1,open('/tmp/adm.pkl','wb'))
def ST(c,l):return unary_union(a1[(a1.adm0_a3==c)&a1.iso_3166_2.isin([f'{ {"USA":"US","CAN":"CA"}[c]}-{x}' for x in l.split()])].geometry.buffer(.02))
US=lambda l:ST('USA',l);CA=lambda l:ST('CAN',l)
def CT(l):return unary_union(a1[a1.adm0_a3.isin(l.split())].geometry.buffer(.02))
G=lambda *p:Polygon(p).buffer(0)
B=lambda a,b,c,d:box(a,b,c,d)
def wob(g,a=.4):
    def f(c):
        x,y=c[:,0],c[:,1]
        return np.c_[x+a*(np.sin(1.7*y+.6*x)+.6*np.sin(3.9*y-1.3*x+1)+.35*np.sin(8.1*y+2.1*x+2)),y+a*.8*(np.sin(1.5*x-.7*y+.5)+.6*np.sin(3.5*x+1.1*y+2)+.35*np.sin(7.7*x-1.9*y))]
    return shapely.transform(shapely.segmentize(g,.12),f).buffer(0)
