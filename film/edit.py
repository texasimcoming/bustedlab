import subprocess, sys, json; from grade import *; from cut import *
FR=os.environ.get('FR',f'{S}/frames'); VOD=json.load(open('audio/vo.json')) if os.path.exists('audio/vo.json') else {k:2. for k in VO}
# SUBTITLES. The picture is 2.39:1 inside a 16:9 frame; every spoken line that is not already
# set as a title in the picture sits on one fixed baseline on the black band below it, never on the image.
HOR=283; OH=1080; TOP=(OH-H)//2; BASE=1024; SUBSIZE=42
ENDS=dict(L23=1.42)   # the rest of this line is the title
C=[("It's late. You're scrolling. And then you find it.",'L21'),('Everyone has it. Only three left.','L22'),('And a quiet voice asks:','L23'),('Everything you buy has two prices.','L01'),('The one you are shown.','L02'),('So we built a machine to find the second one.','L04'),('Show it what you are about to buy. A screenshot, or a link.','L05'),('It identifies what it sees.','L06'),
   ('It searches the market.','L07'),('It doubts every match.','L08'),('And it would rather stay silent than be wrong.','L09'),('This is what they ask.','L10'),('And this is what it sells for at the source.','L11'),('The gap is over $18.','L15'),('The machine costs $4.99. Once.','L16'),('Now look at everything else you buy.','L19'),('They hope you never do.','L20')]
_f=ImageFont.truetype(f'{S}/tex/Geist-500.ttf',SUBSIZE*2); _s={}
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
TX_=pair('They built the price.','We built the scanner.',38,'Geist-400',20)
def line(o,off,a,r):
    v=np.abs(np.abs(yy-HOR)-off); x=np.clip((r-np.abs(cxn))/.10,0,1); g=(np.exp(-(v/1.6)**2)*1.5+np.exp(-v/9)*.22+np.exp(-v/60)*.035)*a*x*(1-.35*np.clip(np.abs(cxn),0,1.2))
    return o+g[...,None]*np.array([1.,.16,.20])+(np.exp(-v**2)*.5*a*x)[...,None]
def frame(i,avail=None):
    T=i/FPS; s=[k for k,_ in EDIT if START[k]<=T+1e-6][-1]; t=T-START[s]; n=dict(EDIT)[s]; f=round(t*FPS)
    if s in('blk','opn'): o=np.zeros((H,W,3),'f')
    else:
        last=dict(s9=119).get(s,n-1); q=min(f,last); p=f'{FR}/{s}/{q:04d}.exr'
        if not os.path.exists(p): 
            c=[int(x[:4]) for x in os.listdir(f'{FR}/{s}')] if os.path.isdir(f'{FR}/{s}') else []
            if not c: return deliver(np.zeros((H,W,3),'u1'),T)
            p=f'{FR}/{s}/{min(c,key=lambda x:abs(x-q)):04d}.exr'
        ex=1.; sun=(W*.52,H*.42)
        if s=='s1': ex=1+.9*(1-ss(0,.3,t))**2
        if s=='s0': ex=.35+.65*ss(0,.5,t)+.9*ss(10.92,11.27,t)**2
        if s=='s2': ex=ss(-.1,.35,t)
        if s=='s4': ex=.10+.90*ss(.0,.7,t)
        if s=='s5': ex=1+1.6*ss(4.15,4.5,t); sun=(W/2,H/2)
        if s=='s7': ex=1+1.5*(1-ss(0,.3,t))
        if s=='s8': ex=(1+1.3*math.exp(-((t-2.35)/.07)**2))
        if s=='s12': ex=ss(-.1,.45,t)
        if s=='s10': ex=ss(-.1,.35,t)*(1-ss(4.95,5.24,t))
        o=look(p,s,t,i,sun,ex)
        if s=='s5' and t>4.2: o=o+(ss(4.25,4.5,t)**2*.85)*np.array([1.,.55,.62])
        if s=='s7' and t<.3: o=o+(1-ss(0,.3,t))**2*.6*np.array([1.,.55,.62])
        # the horizon of the last shot is the line through the mark: it holds, unbroken, across the cut
        h=ss(5.25,5.72,t) if s=='s12' else (1-ss(.24,.62,t) if s=='s9' else 0)
        if h>0: v=np.abs(yy-HOR); g=(np.exp(-(v/1.6)**2)*1.5+np.exp(-v/9)*.22+np.exp(-v/60)*.035)[...,None]*h*(1-.35*np.clip(np.abs(cxn),0,1.2))[...,None]; o=o+g*np.array([1.,.16,.20])+(np.exp(-(v/1.0)**2)*.5*h)[...,None]
    # the entrance: one line draws itself across the dark, then opens like an eye
    if s=='opn': r=1.35*ss(.42,1.12,t)**1.6; o=line(o,0,ss(.40,.55,t)*(1+.9*ss(1.30,1.5,t)),r)
    if s=='s0' and t<1.0:
        q=ss(0,.95,t); gap=640*(clamp(t/.95)**2.2); y=np.abs(yy-HOR); lens=gap*(1.-.42*np.clip(np.abs(cxn),0,1.3)**2*(1-q)); o=o*np.clip((lens-y)/(1.5+gap*.10),0,1)[...,None]
        o=line(o,lens,1.9*(1-ss(.25,.95,t)),1.35)
    if START['blk']<=T<START['s4']:                       # the lights are out: this line is the whole picture
        t0=VO['L03']-.05; a=ss(t0,t0+.4,T)*(1-ss(START['s4']-.30,START['s4']-.04,T)); o=word(o,'And the one you are not.',a,size=58,fn='Geist-400',track=-.008,x=W/2,y=420,blur=5*(1-ss(t0,t0+.45,T)))
    if s=='s0' and t>8:                                   # the question. The film answers it later, in this same place
        t0=VO['L23']-START['s0']+1.50; a=ss(t0,t0+.3,t); b=ss(t0+.42,t0+.72,t); z=1-ss(10.38,10.66,t)
        o=word(o,'Am I being',a*z,size=86,fn='Geist-500',track=-.022,anchor='l',x=170,y=400,shade=.5,blur=5*(1-a)); o=word(o,'ripped off?',b*z,(1.,.36,.42),size=86,fn='Geist-500',track=-.022,anchor='l',x=170,y=500,shade=.5,blur=5*(1-b))
    if s=='s8' and t>4.7:
        R=(1.,.30,.36); G_=(.12,.88,.62); D=(.62,.60,.70); a=ss(4.9,5.3,t); b=ss(5.4,5.8,t); x=1310
        o=word(o,'ASKED',a,D,size=25,fn='GeistMono-400',track=.10,anchor='l',x=x,y=330); o=word(o,'$22.99',a,size=46,fn='Geist-400',anchor='l',x=x+170,y=338)
        o=word(o,'SOURCE',a,D,size=25,fn='GeistMono-400',track=.10,anchor='l',x=x,y=396); o=word(o,'$4.30',a,G_,size=46,fn='Geist-400',anchor='l',x=x+170,y=404)
        o=word(o,'435%',b,R,size=128,fn='Geist-600',track=-.03,anchor='l',x=x-6,y=546,blur=6*(1-b)); o=word(o,'MARKUP',b,R,size=28,fn='GeistMono-500',track=.14,anchor='l',x=x,y=598)
        o=word(o,'EXAMPLE',b*.8,D,size=24,fn='GeistMono-400',track=.12,anchor='l',x=x,y=650)
    if s=='s10':
        g=ss(VO['L18']-START['s10'],VO['L18']-START['s10']+.35,t); g2=ss(1.25,1.6,t); z0=1-ss(2.15,2.5,t)
        o=word(o,'See it.',g*z0,size=86,fn='Geist-500',track=-.022,anchor='l',x=170,y=400,blur=6*(1-g)); o=word(o,'Scan it.',g2*z0,(.72,.62,1.),size=86,fn='Geist-500',track=-.022,anchor='l',x=170,y=500,blur=6*(1-g2))
        t0=VO['L12']-START['s10']; a=ss(t0,t0+.4,t); b=ss(t0+.95,t0+1.4,t); z=1-ss(4.95,5.24,t)
        o=word(o,'The real price.',a*z,size=86,fn='Geist-500',track=-.022,anchor='l',x=170,y=400,blur=6*(1-a)); o=word(o,'Before you pay.',b*z,(.72,.62,1.),size=86,fn='Geist-500',track=-.022,anchor='l',x=170,y=500,blur=6*(1-b))
    if s=='s11':
        D=(.66,.64,.74); out=1-ss(6.5,6.8,t); a=ss(.35,.7,t)*out; b=ss(.60,.95,t)*out; e=ss(.85,1.2,t)*out      # where the number comes from
        o=word(o,'$22.99',a,size=46,fn='Geist-500',anchor='l',x=150,y=236); o=word(o,'asked',a,D,size=36,fn='Geist-400',anchor='l',x=322,y=236)
        o=word(o,'$4.30',b,(.12,.88,.62),size=46,fn='Geist-500',anchor='l',x=150,y=298); o=word(o,'at the source',b,D,size=36,fn='Geist-400',anchor='l',x=322,y=298); o=word(o,'EXAMPLE',e*.85,D,size=24,fn='GeistMono-400',track=.12,anchor='l',x=152,y=356)
        for j,(tx,t0) in enumerate((('Unlimited scans.',4.05),('One payment.',4.45),('No subscription.',4.85))): b=ss(t0,t0+.35,t); o=word(o,tx,b*out,(.93,.91,1.),size=36,fn='Geist-500',track=-.01,anchor='l',x=1325,y=604+j*52,blur=5*(1-b))
    if s=='s9':
        a=ss(1.15,1.7,t); t2=VO['L13a']-START['s9']; t3=VO['L13b']-START['s9']; t4=VO['L17']-START['s9']; q=1-ss(t4-.40,t4-.05,t); b=ss(t2,t2+.4,t)*q; c=ss(t3,t3+.4,t)*q; d=ss(t4,t4+.4,t); u=ss(t4+.45,t4+.95,t)
        o=word(o,'BustedLab',a,size=66,fn='Geist-600',track=-.025,x=W/2,y=624,blur=5*(1-a))
        o=word(o,'They built the price.',b*.92,(.80,.78,.88),size=38,fn='Geist-400',track=.004,anchor='r',x=TX_[0]-TX_[1],y=694); o=word(o,'We built the scanner.',c,size=38,fn='Geist-400',track=.004,anchor='l',x=TX_[0]+TX_[1],y=694)
        o=word(o,'Your first scan is free.',d,size=38,fn='Geist-400',track=.004,x=W/2,y=688,blur=5*(1-d)); o=word(o,'bustedlab.com',u,(.80,.72,1.),size=48,fn='Geist-600',track=-.01,x=W/2,y=752,blur=6*(1-u))
        o=o*(1-ss(9.25,9.72,t))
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
