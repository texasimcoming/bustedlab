"""The same grade as the film on the page's picture: python offer6_out.py <out dir>"""
import sys,cv2,numpy as np,grade; from view import load; from grade import *
for k in('wide','tall'):
    P=f'{S}/test/offer6_{k}.exr'; h,w=load(P)[0].shape[:2]; K=h/804
    grade.W,grade.H=w,h; grade.yy,grade.xx=np.mgrid[0:h,0:w].astype('f'); grade.cxn=(grade.xx-w/2)/(w/2); grade.cyn=(grade.yy-h/2)/(h/2); grade.VIG=np.ones((h,w),'f')
    g0=grade.G; grade.G=lambda im,s,ds:g0(im,s*K,ds); o=np.clip(look(P,'s11',5.9,142,(w*.5,h*.4),1.),0,1); grade.G=g0
    im=(o*255+np.random.default_rng(3).random((h,w,1))*.99).astype('u1')[...,::-1]; cv2.imwrite(f'{sys.argv[1]}/offer-v4-{k}.webp',im,[cv2.IMWRITE_WEBP_QUALITY,86]); cv2.imwrite(f'../watch/offer_{k}.jpg',im); print(k,im.shape)
