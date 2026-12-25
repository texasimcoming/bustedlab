"""Score and sound design, synthesised from nothing. 48 kHz stereo."""
import numpy as np, scipy.signal as sg, json
SR=48000; rng=np.random.default_rng(5)
def T(d): return np.arange(int(d*SR))/SR
def env(n,a,r): e=np.ones(n); a=int(a*SR); r=int(r*SR); e[:a]*=np.linspace(0,1,a)**2 if a else 1; e[n-r:]*=np.linspace(1,0,r)**2 if r else 1; return e
def bp(x,lo,hi,o=2): return sg.sosfilt(sg.butter(o,[lo,hi],'band',fs=SR,output='sos'),x,axis=0)
def lp(x,f,o=2): return sg.sosfilt(sg.butter(o,f,'low',fs=SR,output='sos'),x,axis=0)
def hp(x,f,o=2): return sg.sosfilt(sg.butter(o,f,'high',fs=SR,output='sos'),x,axis=0)
def st(x,w=.0): return np.stack([x,x],-1) if not w else np.stack([x,np.roll(x,int(w*SR))],-1)
def noise(n): return rng.normal(0,1,(n,2))
class Mix:
    def __init__(s,d): s.n=int(d*SR); s.b={k:np.zeros((s.n,2)) for k in('music','fx','sub','send','vo')}
    def add(s,bus,x,t,g=1.,send=0.,pan=0.):
        if x.ndim==1: x=st(x)
        x=x*np.array([np.cos((pan+1)*np.pi/4),np.sin((pan+1)*np.pi/4)])*1.414
        i=int(t*SR); j=max(0,-i); i=max(0,i); m=min(len(x)-j,s.n-i)
        if m<=0: return
        s.b[bus][i:i+m]+=x[j:j+m]*g
        if send: s.b['send'][i:i+m]+=x[j:j+m]*g*send
def hall(d=5.,bright=5200,pre=.03):
    t=T(d); n=noise(len(t)); o=np.zeros_like(n)
    for lo,hi,rt in((60,250,d*.95),(250,1200,d*.85),(1200,bright,d*.5)): o+=bp(n,lo,hi)*np.exp(-6.9*t/rt)[:,None]
    o*=np.minimum(1,t/.02)[:,None]; o=np.vstack([np.zeros((int(pre*SR),2)),o]); return o/np.sqrt((o**2).sum(0))
def conv(x,ir): return np.stack([sg.fftconvolve(x[:,c],ir[:,c])[:len(x)] for c in(0,1)],-1)
def drone(d,f,cut=400,det=.004,n=7):
    t=T(d); o=np.zeros((len(t),2))
    for i in range(n):
        a=1+det*(i-n//2)/n*2; ph=rng.random()*6.28; dr=.0012*np.sin(2*np.pi*(.07+.03*i)*t+ph); p=2*np.pi*np.cumsum(f*a*(1+dr))/SR+ph
        w=sum(np.sin(p*k)/k**1.25 for k in range(1,14)); pan=(i/(n-1))*1.6-.8; o+=w[:,None]*np.array([np.cos((pan+1)*np.pi/4),np.sin((pan+1)*np.pi/4)])
    return lp(o/n,cut)
def boom(d=4.,f0=95,f1=31,k=7.,drive=2.2):
    t=T(d); f=f1+(f0-f1)*np.exp(-t*k); x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*1.35); x=np.tanh(x*drive)*.8; c=bp(noise(len(t)),60,900)*np.exp(-t*16)[:,None]*.5; return st(x)+c+hp(noise(len(t)),2500)*np.exp(-t*55)[:,None]*.10
def braam(d,f):
    t=T(d); o=np.zeros((len(t),2))
    for i,a in enumerate((.994,1,1.006,.5,.502,1.498)):
        p=2*np.pi*f*a*t+rng.random()*6; w=sum(np.sin(p*k)/k for k in range(1,22)); o[:,i%2]+=w; o[:,1-i%2]+=w*.5
    cut=180+1500*np.exp(-((t-.25)/.55)**2); y=np.zeros_like(o); B=2048
    zi=None
    for i in range(0,len(t),B):
        s=sg.butter(2,cut[min(i,len(t)-1)],'low',fs=SR,output='sos'); zi=np.zeros((s.shape[0],2,2)) if zi is None else zi; y[i:i+B],zi=sg.sosfilt(s,o[i:i+B],axis=0,zi=zi)
    return np.tanh(y*.5)*(np.minimum(1,t/.05)*np.exp(-t*1.1))[:,None]
def riser(d,lo=200,hi=7000,tone=None):
    t=T(d); u=t/d; n=noise(len(t)); o=np.zeros_like(n); B=1024; zi=None
    for i in range(0,len(t),B):
        c=lo*(hi/lo)**u[i]; s=sg.butter(1,[c*.7,min(c*1.4,20000)],'band',fs=SR,output='sos'); zi=np.zeros((s.shape[0],2,2)) if zi is None else zi; o[i:i+B],zi=sg.sosfilt(s,n[i:i+B],axis=0,zi=zi)
    o*=(u**2.6)[:,None]
    if tone: p=2*np.pi*np.cumsum(tone*(1+u**2))/SR; o+=st(np.sin(p)+.5*np.sin(2.01*p)+.3*np.sin(3.02*p))*(u**3)[:,None]*.35
    return o
def whoosh(d=1.2,c=900): t=T(d); u=t/d; e=np.exp(-((u-.45)/.2)**2); return bp(noise(len(t)),c*.35,c*2.2)*e[:,None]
def tick(f=3200,d=.05): t=T(d); return (np.sin(2*np.pi*f*t)*np.exp(-t*160)+.7*np.sin(2*np.pi*f*2.41*t)*np.exp(-t*260)+rng.normal(0,.6,len(t))*np.exp(-t*900))
def servo(d,f0,f1): t=T(d); u=t/d; f=f0+(f1-f0)*np.sin(u*np.pi)**.7; p=2*np.pi*np.cumsum(f)/SR; x=np.sign(np.sin(p))*.25+np.sin(p*2.01)*.3+np.sin(p*5.03)*.12; return bp(st(x,.0007)+noise(len(t))*.12,250,5200)*env(len(t),.05,.08)[:,None]
def clunk(): t=T(.7); x=sum(a*np.sin(2*np.pi*f*t)*np.exp(-t*k) for f,a,k in((82,1.2,14),(214,.6,20),(533,.4,28),(1180,.3,38),(2630,.16,60),(4210,.1,80))); return x+rng.normal(0,.5,len(t))*np.exp(-t*220)
def bell(f,d=5.): t=T(d); return sum(a*np.sin(2*np.pi*f*r*t+rng.random()*6)*np.exp(-t*k) for r,a,k in((1,1,.9),(2.0,.45,1.3),(2.76,.28,2.2),(5.4,.14,3.6),(8.9,.06,6)))*np.minimum(1,t/.004)
def laser(d,f=110): t=T(d); p=2*np.pi*f*t; m=1+.3*np.sin(2*np.pi*7.3*t); x=np.sin(p+2.2*np.sin(p*2.003)*m)+.4*np.sin(p*6.01+np.sin(p*3)*1.5); return bp(st(x,.0011),90,4200)*env(len(t),.12,.12)[:,None]
def shards(d,n):
    o=np.zeros((int(d*SR),2))
    for _ in range(n):
        q=rng.beta(1.3,2.4)*(d-.7); f=rng.uniform(1400,7800); l=rng.uniform(.06,.4); t=T(l); x=(np.sin(2*np.pi*f*t)+.6*np.sin(2*np.pi*f*1.71*t)+.3*rng.normal(0,1,len(t))*np.exp(-t*90))*np.exp(-t*rng.uniform(14,50)); i=int(q*SR); p=rng.uniform(-.9,.9); o[i:i+len(t)]+=x[:,None]*np.array([np.cos((p+1)*np.pi/4),np.sin((p+1)*np.pi/4)])*rng.uniform(.15,1)
    return o
def rumble(d): t=T(d); return lp(noise(len(t)),90,3)*3.5*(np.minimum(1,t/.08)*np.exp(-t*1.1))[:,None]
