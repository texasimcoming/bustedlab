import numpy as np, cv2, os, sys, math, json
from view import load
from PIL import Image, ImageDraw, ImageFont
S=os.path.dirname(os.path.abspath(__file__)); W,H=1920,804; FPS=24
def clamp(x,a=0.,b=1.): return max(a,min(b,x))
def ss(a,b,x): x=clamp((x-a)/(b-a)); return x*x*(3-2*x)
yy,xx=np.mgrid[0:H,0:W].astype('f'); cxn=(xx-W/2)/(W/2); cyn=(yy-H/2)/(H/2)
VIG=1-.34*np.clip((cxn**2*.75+cyn**2*.35),0,1.2)**1.3
def G(im,s,ds):
    q=cv2.resize(im,(W//ds,H//ds),interpolation=cv2.INTER_AREA); q=cv2.GaussianBlur(q,(0,0),s/ds); return cv2.resize(q,(W,H),interpolation=cv2.INTER_LINEAR)
def rays(b,cx,cy,n=5,k=.35):
    """light scattering through haze: repeated zoom blur toward the source"""
    q=cv2.resize(b,(W//4,H//4),interpolation=cv2.INTER_AREA); cx/=4; cy/=4; st=k
    for i in range(n):
        s=1+st; M=np.float32([[s,0,cx*(1-s)],[0,s,cy*(1-s)]]); q=.5*(q+cv2.warpAffine(q,M,(W//4,H//4),flags=cv2.INTER_LINEAR)); st*=.55
    return cv2.resize(cv2.GaussianBlur(q,(0,0),2),(W,H))
def tone(x):
    a,b,c,d,e=2.51,.03,2.43,.59,.14; f=lambda v:np.clip((v*(a*v+b))/(v*(c*v+d)+e),0,1)
    per=f(x*.72); m=x.max(-1,keepdims=True)+1e-6; hue=x/m*f(m*.72); wh=np.clip((m-1.2)/9,0,.75)     # keep hue, let only the hottest core go white
    return (.45*per+.55*hue)*(1-wh)+wh
LETTERS=('s00','s2')
LOOK=dict(s3=dict(ex=1.0,bloom=.10,streak=.05,haze=.008),sH=dict(ex=1.05,bloom=.09,streak=.03,haze=.012),s13=dict(ex=1.05,bloom=.09,streak=.035,haze=.010),s14=dict(ex=1.05,bloom=.10,streak=.05,haze=.016),s00=dict(ex=1.05,bloom=.10,streak=.03),s1=dict(ex=1.05,bloom=.10,streak=.05),s2=dict(ex=1.15,bloom=.12,streak=.10,haze=.018,ray=.0),s4=dict(ex=.80,bloom=.10,streak=.06),s5=dict(ex=.95,bloom=.13,streak=.07,ray=.16),
 s6=dict(ex=.85,bloom=.12,streak=.07),s7=dict(ex=.92,bloom=.09,streak=.03,haze=-1),s8=dict(ex=1.05,bloom=.14,streak=.12,haze=.018,ray=.0),s10=dict(ex=1.35,bloom=.06,streak=.03),s0=dict(ex=1.0,bloom=.11,streak=.02,haze=.0),s12=dict(ex=1.05,bloom=.12,streak=.09,haze=.014),s11=dict(ex=1.05,bloom=.12,streak=.0,haze=.018),s9=dict(ex=.95,bloom=.20,streak=.16))
rng=np.random.default_rng(1); GR=[cv2.GaussianBlur(rng.normal(0,1,(H+64,W+64)).astype('f'),(0,0),.75)*1.9 for _ in range(7)]
VISOR=json.load(open(f'{S}/visor.json')) if os.path.exists(f'{S}/visor.json') else {}
def visor(r,p):
    """Two studio lamps cross in the dark visor and read as a letter T. visor.py rendered that patch again without them: it is laid in, and only darkens."""
    s,i=p.replace('.exr','').split('/')[-2:]; v=VISOR.get(s,{}).get(str(int(i)))
    if not v: return r
    cx,cy,R=v; q=f'{S}/frames_v/{s}/{int(i):04d}.exr'; c=load(q)[0]; x0,y0=map(int,open(q+'.txt').read().split()); h,w=c.shape[:2]
    yy_,xx_=np.mgrid[y0:y0+h,x0:x0+w].astype('f'); f=np.clip(np.minimum(np.minimum(xx_-(cx-2.95*R),cx-.2*R-xx_),np.minimum(yy_-(cy-1.3*R),cy+1.4*R-yy_)),0,1)[...,None]
    o=r.copy(); a=o[y0:y0+h,x0:x0+w]; o[y0:y0+h,x0:x0+w]=a+(np.minimum(a,c[:a.shape[0]])-a)*f[:a.shape[0]]; return o
def noslit(r,m,p):
    """The strip slit.py rendered again, laid in with soft sides."""
    i=p.replace('.exr','').split('/')[-1]; q=f'{S}/frames_v/s8slit/{i}.exr'
    if not i.isdigit() or not os.path.exists(q+'.txt'): return r,m
    c,d=load(q); c=np.clip(c,0,60); x0,y0=map(int,open(q+'.txt').read().split()); h,w=c.shape[:2]; x=np.arange(w)+.5; y=np.arange(h)+.5
    f=np.clip(np.minimum(x,w-x)/44,0,1)[None]*(np.clip((h-y)/14,0,1) if y0+h<H else np.ones(h))[:,None]*(np.clip(y/14,0,1) if y0>0 else np.ones(h))[:,None]
    o=r.copy(); a=o[y0:y0+h,x0:x0+w]; o[y0:y0+h,x0:x0+w]=a+(c-a)*f[...,None]; n=m.copy(); b=n[y0:y0+h,x0:x0+w]; n[y0:y0+h,x0:x0+w]=b+(d-b)*f; return o,n
def sign(r,lost,p):
    """Lays in the far numbers as sign.py rendered them: an open cut, twice the size of the frame, brought down to white before it is made small."""
    s,i=p.replace('.exr','').split('/')[-2:]
    if not i.isdigit(): return r,lost      # the website's own large still
    q=f'{S}/frames_n/{s}/{int(i):04d}.exr'
    if not os.path.exists(q): return r,lost
    x0,y0,x1,y1=[v//2 for v in json.load(open(q+'.txt'))]; raw,l=lettering(np.clip(load(q)[0],0,60)); c=raw; k=lambda z:cv2.resize(z,(x1-x0,y1-y0),interpolation=cv2.INTER_AREA); c,l=k(c),k(l); c=np.exp(cv2.bilateralFilter(np.log(c+.02).astype('f'),7,.28,2.2))-.02      # the stone as soft as the rest of the frame
    if s=='s00':      # the cold open: the numbers stand on a floor that gives them back, so the strip goes in whole, with a soft edge
        h_,w_=y1-y0,x1-x0; u=np.minimum(np.arange(w_)+.5,np.arange(w_)[::-1]+.5); v=np.arange(h_)+.5; soft=lambda d:(lambda q:q*q*(3-2*q))(np.clip(d/25,0,1)); f=np.outer(soft(v),soft(u)).astype('f')[...,None]
        r=r.copy(); r[y0:y1,x0:x1]=r[y0:y1,x0:x1]*(1-f)+k(raw)*f; big=np.zeros_like(r); big[y0:y1,x0:x1]=l; return r,big
    yy_,xx_=np.mgrid[0:y1-y0,0:x1-x0].astype('f'); e=lambda d,edge: np.ones_like(d) if edge else np.clip(d/7,0,1)
    f=(e(xx_+.5,x0==0)*e(x1-x0-.5-xx_,x1==W)*e(yy_+.5,y0==0)*e(y1-y0-.5-yy_,y1==H))[...,None]
    def dif(z):      # letters, lit or dark, stand apart from the stone they are on: a sloping plane, fitted without them
        g=np.log(z.max(-1)+.02).astype('f'); A=np.stack([np.ones_like(g),xx_/60,yy_/60],-1).reshape(-1,3); b=g.ravel(); k=np.abs(b-np.median(b))<.8
        for _ in range(5): m=np.linalg.lstsq(A[k],b[k],rcond=None)[0]; e_=np.abs(b-A@m); k=e_<max(.12,np.percentile(e_,55))
        return cv2.GaussianBlur(e_.reshape(g.shape).astype('f'),(0,0),.8)
    ink=((dif(c)>.3)|(dif(r[y0:y1,x0:x1])>.3)).astype('u1'); ink=cv2.morphologyEx(ink,cv2.MORPH_CLOSE,np.ones((15,15),'u1')); near=cv2.GaussianBlur(cv2.dilate(ink,np.ones((15,15),'u1')).astype('f'),(0,0),3)
    f=f*near[...,None]
    r=r.copy(); r[y0:y1,x0:x1]=r[y0:y1,x0:x1]*(1-f)+c*f; big=np.zeros_like(r); big[y0:y1,x0:x1]=l; return r,big
def lettering(r):
    """The lit numbers are several times brighter than white, so a pixel they only touch burns out and the holes in a 9 close.
    Finds them by their own warm white and brings them down to just over white, edges in proportion. Returns the picture and the light removed."""
    hot=r.max(-1); q=r[...,2]/(r[...,0]+1e-6); t=((hot>2.2)&(q>.89)&(q<.965)&(r[...,1]<r[...,0])).astype('u1')
    n,lab,st,_=cv2.connectedComponentsWithStats(cv2.dilate(t,np.ones((9,9),'u1'))); out=r; lost=np.zeros_like(r)
    for i in range(1,n):
        x,y,w,h,a=st[i]; g=lab==i; k=(t>0)&g
        if k.sum()<60: continue
        E=np.percentile(hot[k],92); s=TEXT_WHITE/E
        if s>=.95: continue
        x0,y0,x1,y1=max(x-3,0),max(y-3,0),x+w+3,y+h+3; c=out[y0:y1,x0:x1]; m=hot[y0:y1,x0:x1]; bg=np.median(c[m<np.percentile(m,35)],0)
        new=np.where(c>bg,bg+(c-bg)*s,c); f=cv2.GaussianBlur(g[y0:y1,x0:x1].astype('f'),(0,0),1.)[...,None]; new=c+(new-c)*f
        if out is r: out=r.copy()
        lost[y0:y1,x0:x1]=c-new; out[y0:y1,x0:x1]=new
    return out,lost
TEXT_WHITE=1.7
def look(p,shot,t,fi,sun=(W*.52,H*.42),ex=1.):
    L=LOOK[shot]; r,m=load(p); r=np.clip(r,0,60); r,lost=lettering(r) if shot in LETTERS else (r,None)
    if r.shape[1]!=W: r=np.exp(cv2.resize(np.log(r+1e-3),(W,H),interpolation=cv2.INTER_LANCZOS4))-1e-3; m=cv2.resize(m,(W,H)); r=np.clip(r+.35*(r-cv2.GaussianBlur(r,(0,0),1.1))*(r<3),0,60)
    if shot in LETTERS: r,lost=sign(r,lost,p)
    h=L.get('haze',0)
    if h>0:
        pool=np.exp(-((cxn-.02)/.42)**2)*(.55+.45*np.exp(-((cyn+.5)/.8)**2)); r=r+(m**1.15*pool)[...,None]*np.array([.66,.58,1.])*h*2.2+(m**1.4)[...,None]*np.array([.5,.5,1.])*h*.35
    elif h<0: r=r*np.exp(-np.clip(m,0,1)*1.5)[...,None]
    r=r*L['ex']*ex
    b=np.clip(r-.75,0,14); b=np.minimum(b,9)
    glow=G(b,5,2)*.42+G(b,18,4)*.30+G(b,60,8)*.20+G(b,150,16)*.10
    if lost is not None and lost.any():
        e=np.minimum(cv2.resize(np.clip(lost,0,14),(W,H),interpolation=cv2.INTER_AREA if lost.shape[1]>W else cv2.INTER_LINEAR)*L['ex']*ex,9); b=b+e*.5; glow=glow+G(e,22,4)*.26+G(e,60,8)*.20+G(e,150,16)*.10
    r=r+glow*L['bloom']*2.6
    if L['streak']:
        q=np.clip(b-2.0,0,7); q=np.clip(q-1.7*cv2.blur(q,(1,27)),0,7) if shot=='s8' else q          # the beam draws a line across the lens; the lit price would draw a slab
        q=cv2.resize(q,(W//4,H//4),interpolation=cv2.INTER_AREA); q=cv2.GaussianBlur(q,(0,0),sigmaX=62,sigmaY=.7); q=cv2.resize(q,(W,H)); r=r+q*L['streak']*3.2*np.array([.85,.75,1.15])
    if L.get('ray'):
        q=np.repeat(np.clip(b,0,5).min(-1,keepdims=True),3,-1); r=r+rays(q,*sun)*L['ray']*(np.array([1,.2,.16]) if shot=='s5' else np.array([.8,.72,1.]))
    hal=G(np.clip(r-1.1,0,3),9,2); r=r+hal*np.array([.10,.018,.01])
    out=tone(r)
    k=1.0011; 
    for c,s in((0,k),(2,1/k)): out[...,c]=cv2.warpAffine(out[...,c],np.float32([[s,0,W/2*(1-s)],[0,s,H/2*(1-s)]]),(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    out=np.clip(out,0,1)**(1/2.2)
    # film curve: seat the blacks, cool shadows, slight warm highlights
    l=out.mean(-1,keepdims=True); out=out+(out*out*(3-2*out)-out)*.32; out=out+np.array([-.002,-.002,.008])*(1-l)**4+np.array([.008,.003,-.006])*l**2
    return out*VIG[...,None]
def finish(o,fi):
    l=o.mean(-1); g=GR[fi%7]; oy,ox=(fi*37)%64,(fi*53)%64; o=o+(g[oy:oy+H,ox:ox+W]*(.006+.020*np.clip(l,0,1)*(1-np.clip(l,0,1))*2.2))[...,None]
    return (np.clip(o,0,1)*255+rng.random((H,W,1)).astype('f')*.99).astype('u1')
_f={}
def font(n,s):
    if (n,s) not in _f: _f[n,s]=ImageFont.truetype(f'{S}/tex/{n}.ttf',s)
    return _f[n,s]
def textmask(txt,size,fn='Geist-400',track=0.,anchor='c',x=W/2,y=H/2):
    """subpixel tracking, 2x supersampled"""
    k=2; f=font(fn,int(size*k)); im=Image.new('L',(W*k,H*k),0); d=ImageDraw.Draw(im); adv=[]; tot=0
    for i,ch in enumerate(txt): a=f.getlength(txt[:i+1])-f.getlength(txt[:i]); adv.append(tot); tot+=a+track*size*k
    tot-=track*size*k; x0=x*k-(tot/2 if anchor=='c' else tot if anchor=='r' else 0)
    for ch,a in zip(txt,adv): d.text((x0+a,y*k),ch,font=f,fill=255,anchor='ls')
    return np.asarray(im.resize((W,H),Image.LANCZOS)).astype('f')/255.
_c={}
def word(o,txt,a,col=(.97,.96,1.),shade=.0,blur=0,**k):
    if a<=.002: return o
    key=(txt,tuple(sorted(k.items())))
    if key not in _c: m=textmask(txt,**k); _c[key]=(m,cv2.GaussianBlur(m,(0,0),14),cv2.GaussianBlur(cv2.resize(m,(W//8,H//8)),(0,0),7))
    m,g,s=_c[key]
    if shade: q=cv2.resize(s,(W,H)); o=o*(1-np.clip(q*3.4,0,1)*shade*a)[...,None]
    if blur>.3: m=cv2.GaussianBlur(m,(0,0),blur)
    A=(m*a)[...,None]; o=o*(1-A)+np.array(col)*A; return o+(g*a*.10)[...,None]*np.array(col)
