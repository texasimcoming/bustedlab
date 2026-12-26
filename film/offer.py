"""The picture beside the offer: the end of the $4.99 shot, without its words. offer_still.py, then offer.py <out dir>"""
import sys, cv2, numpy as np, grade
from view import load
from grade import *
D=sys.argv[1]; F=150; P=f'{S}/test/offer_hd.exr'; h,w=load(P)[0].shape[:2]; K=w/1920
# the same grade as the film, on a bigger sheet
grade.W,grade.H=w,h; grade.yy,grade.xx=np.mgrid[0:h,0:w].astype('f'); grade.cxn=(grade.xx-w/2)/(w/2); grade.cyn=(grade.yy-h/2)/(h/2); grade.VIG=1-.34*np.clip((grade.cxn**2*.75+grade.cyn**2*.35),0,1.2)**1.3
g0=grade.G; grade.G=lambda im,s,ds:g0(im,s*K,ds)
o=np.clip(look(P,'s11',F/FPS,F,sun=(w*.52,h*.42)),0,1); im=(o*255+np.random.default_rng(3).random((h,w,1))*.99).astype('u1')[...,::-1]
c=lambda y0,y1,x0,x1: im[round(y0*K):round(y1*K),round(x0*K):round(x1*K)]
wide=c(0,804,840,1900); tall=c(250,804,880,1290)
cv2.imwrite(f'{D}/offer-v1-wide.webp',wide,[cv2.IMWRITE_WEBP_QUALITY,86]); cv2.imwrite(f'{D}/offer-v1-tall.webp',cv2.resize(tall,(820,1108),interpolation=cv2.INTER_LANCZOS4),[cv2.IMWRITE_WEBP_QUALITY,84]); print(wide.shape,tall.shape)
