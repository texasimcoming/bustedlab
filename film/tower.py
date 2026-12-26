# the website's scroll scene: the price tower, graded like the film but with no words in it (the page writes them), wide and tall
import edit,sys,cv2,numpy as np,os; from cut import *
edit.word=lambda o,*a,**k:o; edit.finish=lambda o,i:(np.clip(o,0,1)*255).astype('u1')
A=round(START['s8']*FPS); t=np.concatenate([np.linspace(0,54,20),np.linspace(56,84,15),np.linspace(87,160,21)]).round().astype(int)
def go(a):
    k,i=a; cv2.setNumThreads(1); f=edit.frame(A+int(i))[138:942,:,::-1]
    w=f; x=1010; c=f[:,x-300:x+300]; m=cv2.resize(c,(540,724),interpolation=cv2.INTER_AREA)
    for n,z,q in(('w',w,54),('t',m,56)): cv2.imwrite(f'{sys.argv[1]}/{n}{k:02}.webp',z,[cv2.IMWRITE_WEBP_QUALITY,q])
os.makedirs(sys.argv[1],exist_ok=True); n=int(sys.argv[2])
for a in list(enumerate(t))[n::3]: go(a)
