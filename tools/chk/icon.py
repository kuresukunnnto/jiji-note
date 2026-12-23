import cv2,numpy as np
m=cv2.imread('/tmp/m.png');S=2048
def make(r,bg_round,name,sizes):
    cx,cy,R=1175,835,640;c=m[cy-R:cy+R,cx-R:cx+R];d=int(2*r*S);c=cv2.resize(c,(d,d),interpolation=cv2.INTER_AREA)
    im=np.zeros((S,S,3),np.uint8);im[:]=(95,58,31);o=(S-d)//2
    k=np.zeros((S,S),np.uint8);cv2.circle(k,(S//2,S//2),d//2,255,-1,cv2.LINE_AA)
    cv2.circle(im,(S//2,S//2),d//2+int(.022*S),(228,240,246),-1,cv2.LINE_AA)
    f=im.copy();f[o:o+d,o:o+d]=c;a=(k/255.)[...,None];im=(f*a+im*(1-a)).astype(np.uint8)
    bx=by=int(S/2+r*S*.66);br=int(r*S*.30)
    cv2.circle(im,(bx,by),br+int(.018*S),(228,240,246),-1,cv2.LINE_AA);cv2.circle(im,(bx,by),br,(74,38,122),-1,cv2.LINE_AA)
    t=br*.5;cv2.fillPoly(im,[np.array([[bx-t*.7,by-t],[bx-t*.7,by+t],[bx+t*1.05,by]],int)],(255,255,255),cv2.LINE_AA)
    al=np.full((S,S),255,np.uint8)
    if bg_round:
        al[:]=0;q=int(.2*S);cv2.rectangle(al,(q,0),(S-q,S),255,-1);cv2.rectangle(al,(0,q),(S,S-q),255,-1)
        for x in(q,S-q-1):
            for y in(q,S-q-1):cv2.circle(al,(x,y),q,255,-1,cv2.LINE_AA)
    for s,n in sizes:
        z=cv2.resize(im,(s,s),interpolation=cv2.INTER_AREA)
        if bg_round:z=np.dstack([z,cv2.resize(al,(s,s),interpolation=cv2.INTER_AREA)])
        cv2.imwrite(n,z)
make(.42,True,'any',[(192,'icon-192.png'),(512,'icon-512.png')])
make(.35,False,'mask',[(192,'icon-m192.png'),(512,'icon-m512.png')]);make(.42,False,'ap',[(180,'icon-apple.png')])
