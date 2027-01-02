import subprocess, sys, json; from grade import *; from cut import *
import shot10, shotA
FR=os.environ.get('FR',f'{S}/frames'); VOD=json.load(open('audio/vo.json')) if os.path.exists('audio/vo.json') else {k:2. for k in VO}
# SUBTITLES. The picture is 2.39:1 inside a 16:9 frame; every spoken line that is not already
# set as a title in the picture sits on one fixed baseline on the black band below it, never on the image.
HOR=283; OH=1080; TOP=(OH-H)//2; BASE=1024; SUBSIZE=42
ENDS=dict(L23=1.70)
NEW={'s0','s8','s11','sH'}; N6=f'{S}/frames6'          # the scenes made again for this cut; s6 has some of its frames there   # the rest of this line is the title
C=[('Sellers pointed all of their technology at you.','L30'),('These two are identical.','L24'),('One costs almost $26 more.','L25'),("It's late. You're scrolling. And then you find it.",'L21'),('Everyone has it. Only three left.','L22'),('And a quiet voice asks:','L23'),('Everything you buy has two prices.','L01'),('The one you are shown.','L02'),('For five thousand years, only the seller knew both.','L43'),('So we built a machine to find the second one.','L04'),('Show it what you are about to buy. A screenshot, or a link.','L05'),('It identifies what it sees.','L06'),
   ('It searches the market.','L07'),('And it would rather stay silent than be wrong.','L09'),('The rest was never the product.','L37'),('When the seller argues, it has an answer.','L33'),('In any language.','L34'),('For once, the machine is on your side.','L38'),('A machine like this should cost a fortune.','L35'),('It costs $4.99.','L36'),('Like we said: it is time to use technology right.','L44'),('Now every price has to be honest.','L42')]
_f=ImageFont.truetype(f'{S}/tex/Archivo-600.ttf',SUBSIZE*2); _s={}
def submask(txt):
    if txt not in _s:
        im=Image.new('L',(W*2,276),0); ImageDraw.Draw(im).text((W,(BASE-TOP-H)*2),txt,font=_f,fill=255,anchor='ms'); _s[txt]=np.asarray(im.resize((W,138),Image.LANCZOS)).astype('f')/255
    return _s[txt]
def span(k):
    if k in ENDS: return VO[k]-.04,VO[k]+ENDS[k]
    t0=VO[k]-.04; v=VO[k]+VOD[k]-.13; t1=t0+VOD[k]+.50; nx=[VO[z]-.04 for z in VO if VO[z]>VO[k]]; return t0,min([t1]+[z-.04 for z in nx]+[c for c in START.values() if v<=c])
def deliver(o,T):
    out=np.zeros((OH,W,3),'u1'); out[TOP:TOP+H]=o
    for txt,k in C:
        t0,t1=span(k)
        if t0<=T<=t1: a=ss(t0,t0+.16,T)*(1-ss(t1-.16,t1,T)); out[TOP+H:]=np.maximum(out[TOP+H:],(submask(txt)[...,None]*a*np.array([236,234,242])).astype('u1'))
    return out
def pair(a,b,size,fn,gap):   # where two halves of one line meet, so the whole line is centred
    f=ImageFont.truetype(f'{S}/tex/{fn}.ttf',size*4); w=lambda t:f.getlength(t)/4; return W/2+(w(a)-w(b))/2,gap/2
TX_=pair('They built the price.','We built the scanner.',62,'Archivo-disp',22)
def line(o,off,a,r):
    v=np.abs(np.abs(yy-HOR)-off); x=np.clip((r-np.abs(cxn))/.10,0,1); g=(np.exp(-(v/1.6)**2)*1.5+np.exp(-v/9)*.22+np.exp(-v/60)*.035)*a*x*(1-.35*np.clip(np.abs(cxn),0,1.2))
    return o+g[...,None]*np.array([1.,.16,.20])+(np.exp(-v**2)*.5*a*x)[...,None]
def frame(i,avail=None):
    T=i/FPS; s=[k for k,_ in EDIT if START[k]<=T+1e-6][-1]; t=T-START[s]; n=dict(EDIT)[s]
    if s in SRC: k_=SRC[s]; s,t,n=k_[0],t+k_[1]/FPS,n+k_[1]
    f=round(t*FPS); 
    if s in('blk','opn'): o=np.zeros((H,W,3),'f')
    elif s=='sA': o=shotA.shot(t)*(ss(-.06,.10,t)*(1-ss(6.02,6.25,t)))
    elif s=='s10': o=shot10.shot(t)*(ss(-.1,.35,t)*(1-ss(4.95,5.24,t)))
    else:
        last=n-1; q=min(f,last); d_=N6 if s in NEW or os.path.exists(f'{N6}/{s}/{q:04d}.exr') else FR; p=f'{d_}/{s}/{q:04d}.exr'
        if not os.path.exists(p): 
            c=[int(x[:4]) for x in os.listdir(f'{d_}/{s}')] if os.path.isdir(f'{d_}/{s}') else []
            if not c: return deliver(np.zeros((H,W,3),'u1'),T)
            p=f'{d_}/{s}/{min(c,key=lambda x:abs(x-q)):04d}.exr'
        ex=1.; sun=(W*.52,H*.42)
        if s=='s13': ex=1-ss(7.38,7.75,t)
        if s=='s00': ex=ss(-.05,.45,t)
        if s=='s14': ex=ss(-.05,.5,t)*(1-ss(6.75,7.08,t))
        if s=='s1': ex=1+.9*(1-ss(0,.3,t))**2
        if s=='s0': ex=.10+.90*ss(0,.6,t)+2.2*ss(10.49,10.89,t)**2
        if s=='s2': ex=ss(-.1,.35,t)
        if s=='s4': ex=.10+.90*ss(.0,.7,t)
        if s=='s5': ex=1+1.6*ss(4.15,4.5,t); sun=(W/2,H/2)
        if s=='sH': ex=ss(-.05,.5,t)
        if s=='s8': ex=(1+1.3*math.exp(-((t-2.35)/.07)**2))
        if s=='s12': ex=ss(-.1,.45,t)
        if s=='s10': ex=ss(-.1,.35,t)*(1-ss(4.95,5.24,t))
        o=look(p,s,t,i,sun,ex)
        if s=='s5' and t>4.1: k=ss(4.12,4.44,t)**2.2; o=o*(1-k)+k*np.array([1.,.985,1.])                    # the light fills the eye...
        if s=='s7' and t<.62:                                                                              # ...and falls shut into the line of the sea
            q=t/.5; yc=402+(800-402)*clamp(q)**1.5; h_=max(2.2,1100*(1-clamp(q))**3.2); v=np.abs(yy-yc)/h_; k=np.clip(1.25-v,0,1)**1.2*(1-ss(.34,.60,t)); k=np.maximum(k,np.exp(-np.abs(yy-yc)/(40+h_*.5))*.42*(1-ss(.2,.6,t)))[...,None]; o=o*(ss(.0,.45,t))*(1-k)+k*np.array([1.,.97,1.])
        if s=='s1' and t>3.0: k=ss(3.10,3.60,t); o=o*(1-.90*k*(1/(1+np.exp((xx-900)/34)))[...,None])   # the one you are shown stays lit; the other goes into the dark
        # the horizon of the last shot is the line through the mark: it holds, unbroken, across the cut
        h=ss(5.25,5.72,t) if s=='s12' else (1-ss(.24,.62,t) if s=='s9' else 0)
        if h>0: v=np.abs(yy-HOR); g=(np.exp(-(v/1.6)**2)*1.5+np.exp(-v/9)*.22+np.exp(-v/60)*.035)[...,None]*h*(1-.35*np.clip(np.abs(cxn),0,1.2))[...,None]; o=o+g*np.array([1.,.16,.20])+(np.exp(-(v/1.0)**2)*.5*h)[...,None]
    # the entrance: one line draws itself across the dark, then opens like an eye
    if s=='opn': r=1.35*ss(.02,.74,t)**1.5; o=line(o,0,ss(0,.14,t)*(1+.9*ss(.82,1.0,t)),r)
    if s=='s13' and t<1.0:
        q=ss(0,.95,t); gap=640*(clamp(t/.95)**2.2); y=np.abs(yy-HOR); lens=gap*(1.-.42*np.clip(np.abs(cxn),0,1.3)**2*(1-q)); o=o*np.clip((lens-y)/(1.5+gap*.10),0,1)[...,None]
        o=line(o,lens,1.9*(1-ss(.25,.95,t)),1.35)
    if START['blk']<=T<START['s4']:                       # the lights are out: this line is the whole picture
        t0=VO['L03']-.05; a=ss(t0,t0+.4,T)*(1-ss(START['sH']-.24,START['sH']-.02,T)); o=word(o,'And the one you are not.',a,size=86,fn='Archivo-disp',track=-.004,x=W/2,y=420,blur=5*(1-ss(t0,t0+.45,T)))
    if s=='s13' and t>4.4:                                # they are all turned round, and the line has the wall to itself
        t0=VO['L31']-START['s13']; o=o*(1-.46*ss(t0-.15,t0+.45,t)); q=ss(t0-.15,t0+.45,t); o=o*(1-.72*q*np.exp(-np.clip(np.abs((xx-960)/470),0,9)**4-np.clip(np.abs((yy-372)/190),0,9)**4))[...,None]; z=1-ss(7.38,7.70,t); a=ss(t0,t0+.4,t); b=ss(t0+1.10,t0+1.5,t)
        o=word(o,'It is time to use',a*z,size=112,fn='Archivo-disp',track=-.006,x=W/2,y=330,blur=6*(1-a)); o=word(o,'technology right.',b*z,(.78,.70,1.),size=112,fn='Archivo-disp',track=-.006,x=W/2,y=446,blur=6*(1-b))
    if s=='s00':                                          # what was checked by hand on the two real ones
        z=1-ss(2.92,3.12,t)
        if t>3.8:                                          # the two prices, mirrored in the glass, are too small to read there and only look like dust
            for X_,Y_,w_ in(((530,519,510,507),(267,266,261,260),30),((1383,1384,1391,1394),(266,266,262,262),28)):
                x0=int(round(np.interp(t,(4.0,4.9,6.0,6.85),X_)))-4; y0=int(round(np.interp(t,(4.0,4.9,6.0,6.85),Y_)))-5; p_=o[y0:y0+25,x0:x0+w_+6]; u=np.linspace(0,1,25)[:,None,None]; o[y0:y0+25,x0:x0+w_+6]=np.minimum(p_,(p_[:2].mean(0,keepdims=True)*(1-u)+p_[-2:].mean(0,keepdims=True)*u)*1.02)
        for j,(tx,t0) in enumerate((('Same mold',2.04),('Same 125 by 85 mm',2.26),('Same photos',2.48))): b=ss(t0,t0+.25,t); o=word(o,tx,b*z,(.80,1.,.90),size=52,fn='Archivo-disp',track=0,anchor='l',x=1270+14*(1-b),y=430+j*68,blur=4*(1-b))
    if s=='s0' and t>7:                                   # the question. The film answers it later, in this same place
        t0=VO['L23']-START['s0']+1.84; a=ss(t0,t0+.3,t); b=ss(t0+.52,t0+.82,t); z=1-ss(10.12,10.42,t)
        o=o*(1-.62*a*z*np.exp(-np.clip(np.abs((xx-400)/400),0,9)**4-np.clip(np.abs((yy-440)/200),0,9)**4))[...,None]
        o=word(o,'Am I being',a*z,size=132,fn='Archivo-disp',track=-.006,anchor='l',x=170,y=400,shade=.5,blur=5*(1-a)); o=word(o,'ripped off?',b*z,(1.,.36,.42),size=132,fn='Archivo-disp',track=-.006,anchor='l',x=170,y=530,shade=.5,blur=5*(1-b))
    if s=='s8' and t>4.7:
        R=(1.,.30,.36); D=(.80,.78,.88); b=ss(5.2,5.6,t); x=1310          # both prices are in the picture already: only the distance is written
        o=word(o,'76%',b,R,size=216,fn='Archivo-disp',track=-.008,anchor='l',x=x+1,y=470,blur=6*(1-b)); o=word(o,'markup',b,R,size=44,fn='Archivo-600',track=-.005,anchor='l',x=x,y=524)
        o=word(o,'Real scan, 26 December 2026',b*.9,D,size=25,fn='Archivo-500',track=0,anchor='l',x=x,y=580); o=word(o,'Prices before shipping',b*.9,D,size=25,fn='Archivo-500',track=0,anchor='l',x=x,y=612)
    if s=='s3':                                           # its name, on the dark beside it
        t0=VO['L40']-START['s3']+.50; a=ss(t0,t0+.5,t); o=word(o,'BustedLab',a,size=166,fn='Archivo-disp',track=-.008,anchor='l',x=118,y=446,blur=9*(1-a))
    if s=='s10':
        t0=VO['L12']-START['s10']; a=ss(t0,t0+.4,t); b=ss(t0+1.10,t0+1.5,t); z=1-ss(4.95,5.24,t)
        o=word(o,'The real price.',a*z,size=118,fn='Archivo-disp',track=-.006,anchor='l',x=132,y=400,blur=6*(1-a)); o=word(o,'Before you pay.',b*z,(.72,.62,1.),size=118,fn='Archivo-disp',track=-.006,anchor='l',x=132,y=518,blur=6*(1-b))
    if s=='s11':                                          # the reason is what is written large; the terms are small print that hides nothing
        out=1-ss(7.50,7.80,t); t0=VO['L39']-START['s11']; a=ss(t0,t0+.35,t); b=ss(t0+.62,t0+.97,t); c=ss(t0+1.10,t0+1.5,t)
        o=word(o,'So that everyone',a*out,size=112,fn='Archivo-disp',track=-.006,anchor='l',x=1120,y=356,blur=6*(1-a)); o=word(o,'can have it.',b*out,(.78,.70,1.),size=112,fn='Archivo-disp',track=-.006,anchor='l',x=1120,y=474,blur=6*(1-b))
        o=word(o,'One payment. Unlimited scans. No subscription.',c*out*.95,(.86,.84,.93),size=30,fn='Archivo-500',track=0,anchor='l',x=1124,y=548)
    if s=='s9':
        a=ss(1.15,1.7,t); t2=VO['L13a']-START['s9']; t3=VO['L13b']-START['s9']; t4=VO['L17']-START['s9']; q=1-ss(t4-.40,t4-.05,t); b=ss(t2,t2+.4,t)*q; c=ss(t3,t3+.4,t)*q; d=ss(t4,t4+.4,t); u=ss(t4+.45,t4+.95,t)
        o=word(o,'BustedLab',a,size=92,fn='Archivo-disp',track=-.004,x=W/2,y=604,blur=5*(1-a))
        o=word(o,'They built the price.',b*.96,(.86,.84,.93),size=62,fn='Archivo-disp',track=-.002,x=W/2,y=674); o=word(o,'We built the scanner.',c,size=62,fn='Archivo-disp',track=-.002,x=W/2,y=744)
        o=word(o,'Your first scan is free.',d,size=62,fn='Archivo-disp',track=-.002,x=W/2,y=674,blur=5*(1-d)); o=word(o,'bustedlab.com',u,(.80,.72,1.),size=62,fn='Archivo-disp',track=-.002,x=W/2,y=744,blur=6*(1-u))
        o=o*(1-ss(7.85,8.30,t))
    return deliver(finish(o,i),T)
if __name__=='__main__':
    if sys.argv[1]=='still':
        ims=[cv2.resize(frame(int(float(x)*FPS))[...,::-1],(960,540),interpolation=cv2.INTER_AREA) for x in sys.argv[3:]]
        while len(ims)%2: ims.append(ims[-1]*0)
        cv2.imwrite(sys.argv[2],np.vstack([np.hstack(ims[i:i+2]) for i in range(0,len(ims),2)]))
    else:   # part a b out : one slice of the film, near-lossless
        a,b,out=int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]; cv2.setNumThreads(1)
        p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{OH}','-r','24','-i','-','-c:v','libx264','-preset','veryfast','-crf','6','-pix_fmt','yuv444p',out],stdin=subprocess.PIPE)
        for i in range(a,min(b,TOTAL)): p.stdin.write(frame(i).tobytes())
        p.stdin.close(); p.wait()
