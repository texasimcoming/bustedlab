import subprocess, sys, json; from grade import *; from cut import *
FR=os.environ.get('FR',f'{S}/frames'); VOD=json.load(open('audio/vo.json')) if os.path.exists('audio/vo.json') else {k:2. for k in VO}
BOT=(np.clip((yy-520)/190,0,1)**1.3*np.clip(1.25-np.abs(cxn)*.55,0,1))[...,None]
def cap(o,T,txt,t0,t1,**k):
    a=ss(t0,t0+.35,T)*(1-ss(t1-.35,t1,T))
    k={**dict(size=43,fn='Geist-400',track=.012,x=W/2,y=712),**k}
    sh=k.get('shade',.35); k['shade']=sh*.6; o=o*(1-BOT*a*sh*.80)
    return word(o,txt,a*.96,blur=5*(1-ss(t0,t0+.4,T)),**k)
C=[('Everything you buy has two prices.','L01',{}),('The one you are shown.','L02',{}),('And the one you are not.','L03',dict(y=418,size=50)),('So we built a machine to find the second one.','L04',dict(shade=.75)),
   ('Show it what you are about to buy. A screenshot, or a link.','L05',dict(shade=.75)),('It identifies what it sees.','L06',dict(shade=.8)),('It searches the market.','L07',dict(shade=.93)),('It doubts every match.','L08',dict(shade=.93)),('And it would rather stay silent than be wrong.','L09',dict(shade=.93)),('This is what they ask.','L10',dict(shade=0,y=290,x=1085,anchor='l',size=40))]
def frame(i,avail=None):
    T=i/FPS; s=[k for k,_ in EDIT if START[k]<=T+1e-6][-1]; t=T-START[s]; n=dict(EDIT)[s]; f=round(t*FPS)
    if s=='blk': o=np.zeros((H,W,3),'f')
    else:
        last=dict(s9=119).get(s,n-1); q=min(f,last); p=f'{FR}/{s}/{q:04d}.exr'
        if not os.path.exists(p): 
            c=[int(x[:4]) for x in os.listdir(f'{FR}/{s}')] if os.path.isdir(f'{FR}/{s}') else []
            if not c: return np.zeros((H,W,3),'u1')
            p=f'{FR}/{s}/{min(c,key=lambda x:abs(x-q)):04d}.exr'
        ex=1.; sun=(W*.52,H*.42)
        if s=='s1': ex=ss(0,.7,t)
        if s=='s2': ex=ss(-.1,.35,t)
        if s=='s4': ex=.10+.90*ss(.0,.7,t)
        if s=='s5': ex=1+1.6*ss(4.15,4.5,t); sun=(W/2,H/2)
        if s=='s7': ex=1+1.5*(1-ss(0,.3,t))
        if s=='s8': ex=(1+1.3*math.exp(-((t-2.35)/.07)**2))
        if s=='s10': ex=ss(-.1,.35,t)*(1-ss(4.95,5.24,t))
        o=look(p,s,t,i,sun,ex)
        if s=='s5' and t>4.2: o=o+(ss(4.25,4.5,t)**2*.85)*np.array([1.,.55,.62])
        if s=='s7' and t<.3: o=o+(1-ss(0,.3,t))**2*.6*np.array([1.,.55,.62])
        if s=='s9':
            if t<.0: o*=0
    for txt,k,kw in C:
        kw=dict(kw); t0=VO[k]-.05; t1=t0+VOD[k]+.45
        nx=[VO[z]-.05 for z in VO if VO[z]>VO[k]]; t1=min([t1]+[z for z in nx if z>t0]); sh=kw.pop('shade',.35)
        if t0<=T<=t1: o=cap(o,T,txt,t0,t1,shade=sh,**kw)
    if s=='s8' and t>4.7:
        R=(1.,.30,.36); G_=(.12,.88,.62); D=(.62,.60,.70); a=ss(4.9,5.3,t); b=ss(5.4,5.8,t); x=1310
        o=word(o,'ASKED',a,D,size=19,fn='GeistMono-400',track=.16,anchor='l',x=x,y=330); o=word(o,'$22.99',a,size=46,fn='Geist-400',anchor='l',x=x+170,y=338)
        o=word(o,'SOURCE',a,D,size=19,fn='GeistMono-400',track=.16,anchor='l',x=x,y=396); o=word(o,'$4.30',a,G_,size=46,fn='Geist-400',anchor='l',x=x+170,y=404)
        o=word(o,'435%',b,R,size=128,fn='Geist-600',track=-.03,anchor='l',x=x-6,y=546,blur=6*(1-b)); o=word(o,'MARKUP',b,R,size=22,fn='GeistMono-500',track=.2,anchor='l',x=x,y=588)
        o=word(o,'EXAMPLE',b*.8,D,size=14,fn='GeistMono-400',track=.18,anchor='l',x=x,y=634)
    if s=='s10':
        g=ss(VO['L18']-START['s10'],VO['L18']-START['s10']+.35,t); g2=ss(1.25,1.6,t); z0=1-ss(2.15,2.5,t)
        o=word(o,'See it.',g*z0,size=86,fn='Geist-500',track=-.022,anchor='l',x=170,y=400,blur=6*(1-g)); o=word(o,'Scan it.',g2*z0,(.72,.62,1.),size=86,fn='Geist-500',track=-.022,anchor='l',x=170,y=500,blur=6*(1-g2))
        t0=VO['L12']-START['s10']; a=ss(t0,t0+.4,t); b=ss(t0+.95,t0+1.4,t); z=1-ss(4.95,5.24,t)
        o=word(o,'The real price.',a*z,size=86,fn='Geist-500',track=-.022,anchor='l',x=170,y=400,blur=6*(1-a)); o=word(o,'Before you pay.',b*z,(.72,.62,1.),size=86,fn='Geist-500',track=-.022,anchor='l',x=170,y=500,blur=6*(1-b))
    if s=='s11':
        D=(.66,.64,.74); a=ss(.75,1.15,t)*(1-ss(6.0,6.24,t)); o=word(o,'The gap on one product',a,size=32,fn='Geist-400',anchor='l',x=150,y=252,blur=5*(1-ss(.75,1.15,t))); o=word(o,'EXAMPLE',a*.85,D,size=15,fn='GeistMono-400',track=.18,anchor='l',x=152,y=286)
        for j,(tx,t0) in enumerate((('Unlimited scans.',4.05),('One payment.',4.45),('No subscription.',4.85))): b=ss(t0,t0+.35,t); o=word(o,tx,b*(1-ss(6.0,6.24,t)),(.93,.91,1.),size=36,fn='Geist-500',track=-.01,anchor='l',x=1325,y=604+j*52,blur=5*(1-b))
    if s=='s9':
        a=ss(1.15,1.7,t); t2=VO['L13a']-START['s9']; t3=VO['L13b']-START['s9']; t4=VO['L17']-START['s9']; q=1-ss(t4-.40,t4-.05,t); b=ss(t2,t2+.4,t)*q; c=ss(t3,t3+.4,t)*q; d=ss(t4,t4+.4,t); u=ss(t4+.45,t4+.95,t)
        o=word(o,'BustedLab',a,size=60,fn='Geist-600',track=-.025,x=W/2,y=634,blur=5*(1-a))
        o=word(o,'They built the price.',b*.92,(.80,.78,.88),size=31,fn='Geist-400',track=.004,anchor='r',x=W/2-9,y=694); o=word(o,'We built the scanner.',c,size=31,fn='Geist-400',track=.004,anchor='l',x=W/2+9,y=694)
        o=word(o,'Your first scan is free.',d,size=31,fn='Geist-400',track=.004,x=W/2,y=688,blur=5*(1-d)); o=word(o,'bustedlab.com',u,(.80,.72,1.),size=40,fn='Geist-600',track=-.005,x=W/2,y=750,blur=6*(1-u))
        o=o*(1-ss(9.25,9.72,t))
    return finish(o,i)
if __name__=='__main__':
    if sys.argv[1]=='still':
        ims=[cv2.resize(frame(int(float(x)*FPS))[...,::-1],(960,402),interpolation=cv2.INTER_AREA) for x in sys.argv[3:]]
        while len(ims)%2: ims.append(ims[-1]*0)
        cv2.imwrite(sys.argv[2],np.vstack([np.hstack(ims[i:i+2]) for i in range(0,len(ims),2)]))
    else:   # part a b out : one slice of the film, near-lossless
        a,b,out=int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]; cv2.setNumThreads(1)
        p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','24','-i','-','-c:v','libx264','-preset','veryfast','-crf','6','-pix_fmt','yuv444p',out],stdin=subprocess.PIPE)
        for i in range(a,min(b,TOTAL)): p.stdin.write(frame(i).tobytes())
        p.stdin.close(); p.wait()
