from shots import *
# the photo on the phone: the object, shot portrait as a buyer would
sc=reset(); sc.render.resolution_x,sc.render.resolution_y=1420,3170; o,p=strip(); o.rotation_euler=(.25,0,-.12)
area('top',(0,-1.2,3),(0,0,0),(5,.35),170,(1,.97,.94)); area('back',(0,2.6,.3),(0,0,0),(5,1.6),75,(.72,.62,1)); area('f',(-2.5,-4,2),(0,0,0),(1.2,1.2),190); area('edge',(3.6,.4,-1.2),(0,0,0),(.3,2),60,(1,.25,.3))
fl,_,_=mat('stone',color=(.02,.018,.03),rough=.22); box('f',(30,30,.1),(0,6,-.80),fl)
camera(lambda t:dict(loc=(0,-9.2,1.9),look=(0,0,0),lens=50,fstop=2.8),1); run(1,None,S+'/tex/a',scale=60,samples=40)
from view import load; import cv2
r,_=load(S+'/tex/a/0000.exr'); r=1-np.exp(-r*1.2); cv2.imwrite(S+'/tex/screenA.png',(np.clip(r,0,1)**(1/2.2)*255)[...,::-1].astype('u1'))
