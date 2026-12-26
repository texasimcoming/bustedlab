import cv2,numpy as np
c=cv2.imread('test/pair.png')[:,40:1604].astype(float); k=1240/1448; c=cv2.resize(c,None,fx=k,fy=k,interpolation=cv2.INTER_AREA)
W,H=1420,3170; yy,xx=np.mgrid[0:H,0:W]; g=np.exp(-(((xx-W/2)/900)**2+((yy-1500)/1100)**2)*1.6)
b=np.stack([14+30*g,8+6*g,8+34*g],-1); h,w=c.shape[:2]; x=int(W/2-(26*4+724-40)*k); y=1585-h//2-20; print(x,y,w,h)
b[y:y+h,x:x+w]=np.maximum(b[y:y+h,x:x+w],c)
cv2.imwrite('tex/screenB.png',np.clip(b,0,255).astype('u1')); cv2.imwrite('test/n.png',cv2.resize(b.astype('f4'),(568,1268),interpolation=cv2.INTER_AREA))
