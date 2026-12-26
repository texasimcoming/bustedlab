# Late, scrolling. The owner's picture of a hand and a phone (photo.py) in a room made in 3D (plate.py), the feed running on its glass
import numpy as np,cv2,math
from grade import ss,clamp,W,H,xx,yy,look
FL=(.55,1.0,1.42,1.82,2.28); _d={}
lin=lambda x:np.clip(x,0,1)**2.2
def feedpos(t): return sum(1-(1-clamp((t-f)/(.34 if i<4 else .62)))**3.2 for i,f in enumerate(FL))
def D():
    if _d: return _d
    n=lambda f:np.load(f'site/s0_{f}.npy'); hand=n('hand')[...,::-1]; hm,ph,sl,u=n('hm'),n('ph'),n('sl'),n('u')
    er=lambda m,k:np.clip((cv2.GaussianBlur(m,(0,0),1.0)-k)/(1-k),0,1)
    hm=np.maximum(er(np.clip(hm-ph,0,1),.45),0); sleeve=lin(hand)*1.5+np.array([.011,.006,.020])*sl[...,None]; col=np.where(sl[...,None]>.5,sleeve,lin(hand)*np.array([.86,.80,1.0]))
    # the thumb, a layer of its own: it is what moves the feed
    Y,X=np.mgrid[0:hm.shape[0],0:hm.shape[1]].astype('f4'); _d['tw']=np.clip((760-Y)/330,0,1)**1.35*np.clip((X-690)/30,0,1)*np.clip((1010-X)/120,0,1)
    _d['X'],_d['Y']=X,Y; _d['hand']=np.dstack([col*hm[...,None],hm]).astype('f4'); _d['ph']=np.dstack([lin(np.load('site/n_phone.npy'))*ph[...,None],ph]).astype('f4')
    _d['feed']=lin(cv2.imread('tex/feed.png')[...,::-1]/255.).astype('f4'); R=np.clip(np.load('site/rect.npy')[...,::-1],0,1)[:140]; bg=np.median(R[:,200:280],1)[:,None]; df=np.abs(R-bg).max(-1); a=np.clip((df-.05)/.30,0,1); a[:46]=0; a[:, :100]=0; a[:,790:]=0; a[:,300:552]=np.where(R[:,300:552].max(-1)<.2,1,a[:,300:552]*(R[:,300:552].max(-1)<.35)); _d['bar']=(lin(R/np.maximum(1,1)).astype('f4'),a.astype('f4')[...,None])
    yy_,xx_=np.mgrid[0:1902,0:852].astype('f4'); r=158.; x0,x1,y0,y1=3,849,25,1877; dx=np.maximum(np.maximum(x0+r-xx_,xx_-(x1-r)),0); dy=np.maximum(np.maximum(y0+r-yy_,yy_-(y1-r)),0); _d['gl']=np.clip(r-np.hypot(dx,dy)+.5,0,1)*(xx_>x0)*(xx_<x1)*(yy_>y0)*(yy_<y1)
    _d['Ht']=np.load('site/H_tex.npy'); P=look('plate/0060.exr','s0',2.5,60); _d['bg']=np.clip(P,0,1).astype('f4')**2.2; return _d
def screen(t):         # the feed at this instant, with the exact blur of its own movement
    d=D(); F=d['feed']; n=F.shape[0]//6; N=F.shape[0]
    if 'cum' not in d: d['cum']=np.concatenate([np.zeros((1,)+F.shape[1:]),np.cumsum(F.astype('f8'),0)],0)
    q0,q1=[feedpos(t+k*.25/24)*n for k in(-1,1)]; w=max(1.,q1-q0); c=(q0+q1)/2+np.arange(n)+.5; C=d['cum']
    def at(y): y=np.clip(y,0,N-1e-3); i=y.astype(int); f=(y-i)[:,None,None]; return C[i]*(1-f)+C[i+1]*f
    if w<=1.0:
        q=(q0+q1)/2; i=min(int(q),N-n); f=q-i; o=F[i:i+n] if f<1e-3 or i+n+1>N else F[i:i+n]*(1-f)+F[i+1:i+n+1]*f
    else: lo,hi=np.clip(c-w/2,0,N-1e-3),np.clip(c+w/2,0,N-1e-3); o=((at(hi)-at(lo))/np.maximum(hi-lo,1e-3)[:,None,None]).astype('f4')
    b,a=d['bar']; o=np.array(o,'f4'); o[:140]=o[:140]*(1-a)+b*a; return o
def cam(t):            # a hand-held drift in, then through the glass
    e=ss(-.4,9.2,t); g=clamp((t-9.92)/1.32)**2.5; s=.90+.27*e; cx,cy=495.,lerp_(700.,772.,e); px,py=1216+22*e,H/2; b=sum(ss(f,f+.09,t)*(1-ss(f+.09,f+.36,t)) for f in FL)
    s=s*math.exp(2.25*g); q=ss(0,.45,g); cx+=(548-495)*q; cy+=(545-cy)*q; px+=(W/2-px)*q; py+=(H/2-py)*q; w=1-q
    yaw=math.radians((-5+3.2*e+1.1*math.sin(t*.9))*w); pit=math.radians((2.2+.8*math.sin(t*1.25+.5)+.5*b)*w); rol=math.radians((-1.2+.9*math.sin(t*.8)+.35*b)*w-20*ss(.1,1,g)); F=2600
    R=lambda a,ax:{'x':np.array([[1,0,0],[0,math.cos(a),-math.sin(a)],[0,math.sin(a),math.cos(a)]]),'y':np.array([[math.cos(a),0,math.sin(a)],[0,1,0],[-math.sin(a),0,math.cos(a)]]),'z':np.array([[math.cos(a),-math.sin(a),0],[math.sin(a),math.cos(a),0],[0,0,1]])}[ax]; Q=R(rol,'z')@R(yaw,'y')@R(pit,'x'); c=np.float32([[0,0],[1200,0],[1200,1300],[0,1300]]); o=[]
    for x,y in c: v=Q@np.array([x-cx,y-cy,0.]); k=F/(F+v[2]); o.append([px+(5*math.sin(t*1.7)+2*math.sin(t*3.1))*w+v[0]*k*s,py+(6*math.sin(t*1.25+.5)+5*b)*w+v[1]*k*s])
    return cv2.getPerspectiveTransform(c,np.float32(o)).astype('f8'),s,g
lerp_=lambda a,b,x:a+(b-a)*x
def thumb(t): return sum(ss(f-.16,f+.02,t)*(1-ss(f+.02,f+.30,t)) for f in FL)
def comp(t):
    d=D(); M,s,g=cam(t); S=screen(t); gl=d['gl'][...,None]; mean=cv2.resize(S,(12,24),interpolation=cv2.INTER_AREA)
    hand=d['hand']; a=thumb(t); fx=0
    if a>.002:          # the thumb presses on the edge and rolls up it
        ang=math.radians(-3.6*a); px,py=905.,775.; w=d['tw']*1.0; ca,sa=np.cos(ang*w),np.sin(ang*w); X,Y=d['X'],d['Y']; dx,dy=X-px,Y-py; sx=px+dx*ca+dy*sa; sy=py-dx*sa+dy*ca+9*a*w; hand=cv2.remap(hand,sx.astype('f4'),sy.astype('f4'),cv2.INTER_CUBIC); hand=np.clip(hand,0,None)
    # light of the screen on the skin beside it
    lay=cv2.warpPerspective(S*gl,d['Ht'],(1560,1560)); sm=cv2.resize(cv2.GaussianBlur(cv2.resize(lay,(195,195),interpolation=cv2.INTER_AREA),(0,0),8),(1560,1560)); hand=hand.copy(); hand[...,:3]*=(.62+3.0*sm)
    wr=lambda x,A:cv2.warpPerspective(x,A,(W,H),flags=cv2.INTER_AREA if s<.4 else cv2.INTER_CUBIC); hw,pw=np.clip(wr(hand,M),0,None),np.clip(wr(d['ph'],M),0,None); A=M@d['Ht']; sw=np.clip(cv2.warpPerspective(np.dstack([S*gl,gl]),A,(W,H),flags=cv2.INTER_AREA if s*.545<1 else cv2.INTER_CUBIC),0,None)
    # the room, far out of focus, moves less than the hand
    k=1.12+.10*ss(-.4,9.2,t)+.9*g; bM=np.float32([[k,0,W/2*(1-k)-26*ss(-.4,9.2,t)+6*math.sin(t*.7)],[0,k,H/2*(1-k)+4*math.sin(t*1.1)]]); bg=cv2.warpAffine(d['bg'],bM,(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT); amb=mean.mean((0,1)); gw=np.exp(-(((xx-1240)/760)**2+((yy-430)/420)**2))[...,None]; bg=bg*(.80+.35*gw*amb/max(.05,amb.max()))
    wrap=cv2.resize(cv2.GaussianBlur(cv2.resize(bg,(W//4,H//4),interpolation=cv2.INTER_AREA),(0,0),5),(W,H))
    ha=np.clip(hw[...,3:],0,1); e=np.clip(1-cv2.GaussianBlur(ha[...,0],(0,0),4*s),0,1)[...,None]*ha
    o=bg*(1-ha)+hw[...,:3]+wrap*e*.55                                   # hand over the room
    pa=np.clip(pw[...,3:],0,1); o=o*(1-pa)+pw[...,:3]; sa_=np.clip(sw[...,3:],0,1); o=o*(1-sa_)+sw[...,:3]*1.02
    return o
def shot(t):
    if t>10.0: n=int(4+14*ss(10.1,10.7,t)); o=sum(comp(t+((j+.5)/n-.5)*.5/24) for j in range(n))/n
    else: o=comp(t)
    G=lambda x,s:cv2.resize(cv2.GaussianBlur(cv2.resize(x.astype('f4'),(W//4,H//4),interpolation=cv2.INTER_AREA),(0,0),s/4),(W,H)); br=np.clip(o-.35,0,1.5); o=o+G(br,9)*.12+G(br,46)*.10
    ex=.35+.65*ss(0,.5,t)+1.6*ss(10.86,11.27,t)**2; o=o*ex; o=np.where(o>.8,.8+.2*np.tanh((o-.8)/.35),o); return np.clip(o,0,1)**(1/2.2)
