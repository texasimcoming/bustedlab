# the website's scroll scene: the price tower, graded like the film but with no words in it (the page writes them), wide and tall
from grade import *; import edit,sys,cv2,numpy as np,os; from cut import *
edit.word=lambda o,*a,**k:o; edit.finish=lambda o,i:(np.clip(o,0,1)*255).astype('u1')
A=round(START['s8']*FPS); t=np.concatenate([np.linspace(0,54,20),np.linspace(56,84,15),np.linspace(87,160,21)]).round().astype(int)
lerp=lambda a,b,t:a+(b-a)*t
def centre(t):   # where the middle of the tower is in the picture, from the camera of shots.s8 and the push in edit.py, so the tall version follows it
    e=ss(2.85,6.6,t); d=ss(-.5,2.85,t); lx,ly,kx,lens=lerp(1.6,.6,e),lerp(-28+1.2*d,-16.4,e),lerp(0,1.25,e),lerp(27,31,e); fx,fy=kx-lx,-ly; k=1+.062*ss(3.4,5.15,t)
    return 905+k*(960+1920*lens/36*((-lx)*fy-(-ly)*fx)/((-lx)*fx+(-ly)*fy)-905)
def go(a):
    k,i=a; cv2.setNumThreads(1); f=edit.frame(A+int(i))[138:942,:,::-1]
    w=f; x=round(centre(i/FPS)); c=f[:,x-300:x+300]; m=cv2.resize(c,(540,724),interpolation=cv2.INTER_AREA)
    for n,z,q in(('w',w,54),('t',m,56)): cv2.imwrite(f'{sys.argv[1]}/{n}{k:02}.webp',z,[cv2.IMWRITE_WEBP_QUALITY,q])
os.makedirs(sys.argv[1],exist_ok=True); n=int(sys.argv[2])
for a in list(enumerate(t))[n::3]: go(a)
