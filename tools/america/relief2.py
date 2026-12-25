import cv2,numpy as np,os
os.chdir('/home/claude/dem')
a=cv2.imread('mpl_toolkits/basemap_data/shadedrelief.jpg');S=30;L0,L1=-206,-18
a=np.concatenate([a[:, (540+L0)*S-0:][:, -(-180-L0)*S:], a[:, :(L1+180)*S]],1);print(a.shape,(L1-L0)*S)
src=open('/home/claude/dem/relief.py').read().split('\n')
i=next(k for k,l in enumerate(src) if l.startswith('b,g,r='));j=next(k for k,l in enumerate(src) if l.startswith('for r_ in'))
exec('\n'.join(src[i:j]))
for r_,cs in((0,(-1,-2,-3)),(1,(-1,-2,-3)),(2,(-1,-2)),(3,(-1,))):
    for c in cs:save(f'w{r_}{-c}',warp(out,-26+60*c,34+60*c,130-62*r_,68-62*r_,1800,1860),62)
ov=warp(cv2.GaussianBlur(out,(0,0),1.6),-206,-26,130,-74,1440,1632);ov=np.clip((ov.astype(np.float32)-127.5)*1.5+127.5,10,245).astype(np.uint8);save('wal',ov,66)
save('wcol',warp(cv2.GaussianBlur(col,(0,0),2),-206,-26,130,-74,1200,1360).astype(np.uint8),72);print(tot)
