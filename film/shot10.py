# See it. Scan it. The verdict, in a hand. The owner's picture with our screens in it (photo.py), given a camera, a line and the line's light
import numpy as np,cv2,math
from grade import ss,clamp,W,H,xx,yy,cxn,cyn
_d={}
def L():
    if not _d:
        f=lambda n:np.load(f'site/ph_{n}.npy')
        a,b,m=f('a')[...,::-1],f('b')[...,::-1],f('m')[...,None]; lin=lambda x:np.clip(x,0,1)**2.2; _d.update(a=np.dstack([lin(a)*m,m]).astype('f4'),b=np.dstack([lin(b)*m,m]).astype('f4'))
        Y,X=np.mgrid[0:a.shape[0],0:a.shape[1]].astype('f4'); u=X/1200; _d['u'],_d['Y']=u,Y/1300
        r=np.random.default_rng(5); _d['dust']=[(r.uniform(0,1),r.uniform(0,1),r.uniform(.5,2.2),r.uniform(0,6.3),r.uniform(.2,1)) for _ in range(70)]
    return _d
def plane(t):          # a picture of a phone, turning a few degrees toward us as the camera comes in
    e=ss(-.8,5.4,t); q=1-(1-clamp(t/2.6))**3; yaw=math.radians(-15*(1-q)+1.2*math.sin(t*.55)); pit=math.radians(2.0*(1-q)+.5*math.sin(t*.8+1)); s=.800+.115*e; rol=math.radians(-1.6*(1-q)+.35*math.sin(t*.7)); F=2600
    Rx=lambda a:np.array([[1,0,0],[0,math.cos(a),-math.sin(a)],[0,math.sin(a),math.cos(a)]]); Ry=lambda a:np.array([[math.cos(a),0,math.sin(a)],[0,1,0],[-math.sin(a),0,math.cos(a)]]); Rz=lambda a:np.array([[math.cos(a),-math.sin(a),0],[math.sin(a),math.cos(a),0],[0,0,1]]); R=Rz(rol)@Ry(yaw)@Rx(pit)
    c=np.float32([[0,0],[1200,0],[1200,1300],[0,1300]]); o=[]
    for x,y in c: v=R@np.array([(x-495),(y-(660-45*e)),0.]); k=F/(F+v[2]); o.append([1200+3*math.sin(t*.9)+v[0]*k*s,H/2+3*math.sin(t*1.2+.6)+v[1]*k*s])
    return cv2.getPerspectiveTransform(c,np.float32(o))
def shot(t):
    d=L(); p=-.08+1.30*ss(.85,2.35,t); lo=(6.24+p*78.47)/100; hi=(9.62+p*81.61)/100; ln=lo+(hi-lo)*d['u']; v=(d['Y']-ln)*1300; vis=ss(-.07,0,p)*(1-ss(1.0,1.08,p))
    k=np.clip(.5-v/2,0,1)[...,None]; im=d['a']*(1-k)+d['b']*k; m=im[...,3:]
    near=(np.exp(-(v/38)**2)*.9+np.exp(-np.abs(v)/150)*.55)[...,None]*vis; hand=np.clip((np.abs(d['u']-.425)-.19)/.03,0,1)[...,None]
    im=im.copy(); im[...,:3]=im[...,:3]*(1+near*hand*np.array([3.4,.25,.35],'f4'))+near*m*np.array([.030,.002,.004],'f4')*(1+hand)
    xo=.445-.03*p; w=np.clip((.232-np.abs(d['u']-xo))/.05,0,1); core=(np.exp(-(v/1.7)**2)*2.6+np.exp(-np.abs(v)/6)*.7)*w*vis+np.exp(-np.abs(v)/26)*.13*np.clip((.33-np.abs(d['u']-xo))/.2,0,1)*vis
    M=plane(t).astype('f8'); wr=lambda x:cv2.warpPerspective(x.astype('f4'),M,(W,H),flags=cv2.INTER_AREA if 0 else cv2.INTER_CUBIC); im=np.clip(wr(im),0,None); core=np.clip(wr(core),0,None)[...,None]
    bg=(np.exp(-(((xx-1230)/620)**2+((yy-H*.46)/430)**2))[...,None]*np.array([.020,.012,.052])+np.array([.0016,.0012,.0032]))*(.75+.25*ss(0,1.2,t)); o=bg*(1-np.clip(im[...,3:],0,1))+im[...,:3]
    for x,y,r,f,g in d['dust']:
        X=(x+.012*t*g)%1*W; Y_=(y-.010*t*g+.004*math.sin(t+f))%1*H; q=int(r*3)+2; a0,b0=int(Y_),int(X)
        if q<a0<H-q and q<b0<W-q: Yy,Xx=np.mgrid[-q:q+1,-q:q+1]; o[a0-q:a0+q+1,b0-q:b0+q+1]+=(np.exp(-((Yy-(Y_-a0))**2+(Xx-(X-b0))**2)/r**2)*.05*g*(.6+.4*math.sin(t*1.7+f)))[...,None]*np.array([.8,.7,1.])
    hot=core*np.array([1.,.13,.18]); o=o+hot+np.exp(-((core[...,0]-2.4)/1.0)**2)[...,None]*(core>.9)*.8
    G=lambda x,s:cv2.resize(cv2.GaussianBlur(cv2.resize(x.astype('f4'),(W//4,H//4),interpolation=cv2.INTER_AREA),(0,0),s/4),(W,H)); br=np.clip(o-.30,0,1.6); o=o+G(br,10)*.17+G(br,44)*.11
    hz=cv2.resize(cv2.GaussianBlur(cv2.resize(hot.astype('f4'),(W//4,H//4),interpolation=cv2.INTER_AREA),(0,0),sigmaX=52,sigmaY=.8),(W,H)); o=o+hz*.55
    pop=math.exp(-((t-2.35)/.10)**2)*.22; return np.clip(o*(1+pop),0,1.0)**(1/2.2)
