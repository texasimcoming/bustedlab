# When they argue: our own screen (the real page, v/argue.cjs), in the same hand, close enough to read
import numpy as np,cv2,math,json
from grade import ss,clamp,W,H,xx,yy
_d={}
IN=(11,13,830,1876)          # where the lit glass begins and ends in the 852 x 1902 screen
def L():
    if not _d:
        f=lambda n:np.load(f'site/ph_{n}.npy').astype('f4'); lin=lambda x:np.clip(x,0,1)**2.2; b,m=f('b')[...,::-1],f('m')[...,None]; Ht=np.load('site/H_tex.npy'); _d['Ht']=Ht
        x0,y0,w,h=IN; tw,th=1560,round(1560*h/w); _d['S']=Ht@np.array([[w/tw,0,x0],[0,h/th,y0],[0,0,1.]]); a=np.zeros((th,tw),'u1'); r=250
        cv2.rectangle(a,(r,0),(tw-r,th),255,-1); cv2.rectangle(a,(0,r),(tw,th-r),255,-1); [cv2.circle(a,(x,y),r,255,-1,cv2.LINE_AA) for x in(r,tw-r) for y in(r,th-r)]; _d['a']=a.astype('f4')/255
        g=cv2.warpPerspective(_d['a'],_d['S'],(b.shape[1],b.shape[0]),flags=cv2.INTER_AREA); _d['g']=g; sp=(cv2.GaussianBlur(g,(0,0),60)*1.5+cv2.GaussianBlur(g,(0,0),18)*.6)[...,None]
        hand=lin(b)*(1-g[...,None]); hand=hand*.80+hand.mean(-1,keepdims=True)*.20; _d['hand']=np.dstack([hand*(1+sp*np.array([.62,.66,.80],'f4'))*m,m]).astype('f4')
        pg=[]
        for n,k in json.load(open('tex/argue/list.json')):
            im=cv2.imread('tex/argue/'+n)[...,::-1]; im=cv2.resize(im,(tw,th),interpolation=cv2.INTER_AREA).astype('f4')/255; pg.append((k,lin(im)))
        _d['pg']=pg
        r=np.random.default_rng(8); _d['dust']=[(r.uniform(0,1),r.uniform(0,1),r.uniform(.6,2.4),r.uniform(0,6.3),r.uniform(.2,1)) for _ in range(60)]
    return _d
TA,WA,SA=.30,1.02,1.42; TB,WB,SB=3.62,4.10,4.42; N=150
def page(t):
    pg=L()['pg']; ix=lambda k:[i for i,(q,_) in enumerate(pg) if q==k]; a,b=ix('atype'),ix('btype'); wait=lambda i,u:bar(pg[i][1],u,i)
    if t<TA: return pg[0][1]
    if t<WA: return pg[a[min(len(a)-1,int((t-TA)/(WA-.10-TA)*len(a)))]][1]
    if t<SA: return wait(ix('await')[0],(t-WA)/(SA-WA))
    if t<SA+MV: return move(pg[ix('await')[0]][1],pg[ix('asaid')[0]][1],t-SA)
    if t<TB: return pg[ix('asaid')[0]][1]
    if t<WB: return pg[b[min(len(b)-1,int((t-TB)/(WB-.08-TB)*len(b)))]][1]
    if t<SB: return wait(ix('bwait')[0],(t-WB)/(SB-WB))
    if t<SB+MV: return move(pg[ix('bwait')[0]][1],pg[ix('bsaid')[0]][1],t-SB)
    return pg[ix('bsaid')[0]][1]
MV=.42
def parts(im):         # where the question and the box you type in stand on this page
    dk=np.where((im[200:2940,70:1490].min((1,2))<.5))[0]+200; return dk[0]-8,dk[-1]+12
def move(a,b,t):       # the answer arrives the way the page does it: what stays slides to its new place, what was there leaves first, nothing is ever double
    (ha,ia),(hb,ib)=parts(a),parts(b); HH,IH=330,262; e=1-(1-clamp(t/.34))**3; o=b.copy(); o[190:2960]=1.; out=1-ss(0,.10,t); inn=ss(.14,.36,t); dy=int(round(34*(1-(1-(1-clamp((t-.14)/.28))**3))))
    mix=lambda y0,y1,src,sy,k: o.__setitem__(slice(y0,y1),o[y0:y1]*(1-k)+src[sy:sy+y1-y0]*k)
    sh=int(round((hb-ha)*e))
    if out>0: y0,y1=ha+HH,ia-IH; mix(y0+sh,y1+sh,a,y0,out)
    if inn>0: y0,y1=hb+HH,ib-IH; q=o[y0+dy:y1]; o[y0+dy:y1]=q*(1-inn)+b[y0:y1-dy]*inn
    y=ha+sh; o[y:y+HH]=b[hb:hb+HH]; y=int(round(ia-IH+(ib-ia)*e)); k=ss(.10,.26,t); o[y:y+IH]=a[ia-IH:ia]*(1-k)+b[ib-IH:ib]*k; return o
def bar(im,u,i):       # the thinking line runs across while it works
    k='bar%d'%i
    if k not in _d:
        dk=(im[...,1]<.06); ys=np.where(dk[:,120:1440].mean(1)>.97)[0]; ys=ys[(ys>600)&(ys<2800)]; _d[k]=(ys.min()-3,ys.max()+4) if len(ys) else None
    if _d[k] is None: return im
    y0,y1=_d[k]; o=im.copy(); x=int(86+(1474-86)*(1-(1-clamp(u))**2)*.94); o[y0:y1,x:]=im[y0-12:y0-11,x:]; return o
def plane(t):
    e=ss(-1.2,7.2,t); q=1-(1-clamp((t+.6)/3.2))**3; yaw=math.radians(13*(1-q)-5*e+.9*math.sin(t*.55)); pit=math.radians(-2.5*(1-q)+.5*math.sin(t*.8+1)); s=1.56+.17*e; rol=math.radians(2.0*(1-q)+1.6+.3*math.sin(t*.7)); F=2600
    Rx=lambda a:np.array([[1,0,0],[0,math.cos(a),-math.sin(a)],[0,math.sin(a),math.cos(a)]]); Ry=lambda a:np.array([[math.cos(a),0,math.sin(a)],[0,1,0],[-math.sin(a),0,math.cos(a)]]); Rz=lambda a:np.array([[math.cos(a),-math.sin(a),0],[math.sin(a),math.cos(a),0],[0,0,1]]); R=Rz(rol)@Ry(yaw)@Rx(pit)
    c=np.float32([[0,0],[1560,0],[1560,1560],[0,1560]]); o=[]
    for x,y in c: v=R@np.array([(x-500),(y-(470+38*ss(.9,1.8,t)+64*ss(1.75,2.65,t)-70*ss(WB-.02,SB+.5,t))),0.]); k=F/(F+v[2]); o.append([905+4*math.sin(t*.9)+v[0]*k*s,H*.50+4*math.sin(t*1.2+.6)+v[1]*k*s])
    return cv2.getPerspectiveTransform(c,np.float32(o)).astype('f8')
G=lambda x,s:cv2.resize(cv2.GaussianBlur(cv2.resize(x.astype('f4'),(W//4,H//4),interpolation=cv2.INTER_AREA),(0,0),s/4),(W,H))
def shot(t):
    d=L(); M=plane(t); K=np.array([[2,0,.5],[0,2,.5],[0,0,1.]])            # the page is small type: drawn at twice the size, then brought down
    im=np.clip(cv2.warpPerspective(d['hand'],M,(W,H),flags=cv2.INTER_CUBIC),0,None); im=cv2.GaussianBlur(im,(0,0),1.15)*.75+im*.25
    pg=page(t); MS=K@M@d['S']; a=cv2.resize(cv2.warpPerspective(d['a'],MS,(W*2,H*2),flags=cv2.INTER_LINEAR),(W,H),interpolation=cv2.INTER_AREA)[...,None]; p=cv2.resize(cv2.warpPerspective(pg,MS,(W*2,H*2),flags=cv2.INTER_LINEAR),(W,H),interpolation=cv2.INTER_AREA)
    sh=(.72+.10*np.clip(1-yy/H,0,1)-.05*np.clip((xx-900)/700,-1,1))[...,None]; p=p*sh*np.array([.97,.965,1.03],'f4')+.010*a*np.array([.7,.6,1.])
    bg=(np.exp(-(((xx-900)/900)**2+((yy-H*.46)/560)**2))[...,None]*np.array([.017,.010,.046])+np.array([.0016,.0012,.0032]))
    o=bg*(1-np.clip(im[...,3:],0,1))+im[...,:3]; o=o*(1-a)+p
    for x,y,r,f,g in d['dust']:
        X=(x+.012*t*g)%1*W; Y_=(y-.010*t*g+.004*math.sin(t+f))%1*H; q=int(r*3)+2; a0,b0=int(Y_),int(X)
        if q<a0<H-q and q<b0<W-q and a[a0,b0,0]<.01: Yy,Xx=np.mgrid[-q:q+1,-q:q+1]; o[a0-q:a0+q+1,b0-q:b0+q+1]+=(np.exp(-((Yy-(Y_-a0))**2+(Xx-(X-b0))**2)/r**2)*.06*g*(.6+.4*math.sin(t*1.7+f)))[...,None]*np.array([.8,.7,1.])
    br=np.clip(o-.30,0,1.2); gl=G(br,16)*.07+G(br,70)*.06; im_=0; o=o+gl*np.array([.85,.75,1.25])*(1-.8*a)
    return np.clip(o,0,1.0)**(1/2.2)
