import cv2,numpy as np   # the found product, larger, on a warm lilac set like a creator's shot
a=cv2.imread('tex/screenA.png').astype('f')/255; h,w=a.shape[:2]; o=a.copy(); y=np.linspace(0,1,h)[:,None,None]
bg=np.array([.80,.60,.72])*(1-.55*np.abs(y-.42)**.8); m=np.zeros((h,w),'f'); g=a.max(-1)-a.min(-1); m[812:1078]=(g[812:1078]>.22); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((25,25)));
n,l,st,_=cv2.connectedComponentsWithStats((m>0).astype('u1')); k=1+np.argmax(st[1:,4]); L_=cv2.erode((l==k).astype('u1'),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9))); L_[:,:14]=0; L_[:,-14:]=0; L_=cv2.morphologyEx(L_,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(91,91))); m=cv2.GaussianBlur((L_>0).astype('f'),(0,0),1.1)
M=cv2.getRotationMatrix2D((w/2,945),-24,.80); M[1,2]-=130; s=cv2.warpAffine(a,M,(w,h),flags=cv2.INTER_CUBIC); mm=cv2.warpAffine(m,M,(w,h))[...,None]; sh=cv2.GaussianBlur(np.roll(mm[...,0],(70,20),(0,1)),(0,0),34)[...,None]
o=bg*(1-.45*sh); o=o*(1-mm)+np.clip(s*1.25,0,1)*mm; cv2.imwrite('tex/strip.png',(np.clip(o,0,1)*255).astype('u1'))
