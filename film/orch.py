"""The orchestra: real recorded instruments (MuseScore General, MIT and CC0), played note by note to the picture.
One idea runs through it, four rising notes, A D E F sharp. It is broken off when you are about to pay, and only completed once the price is honest."""
import struct,subprocess,os,random,numpy as np,soundfile as sf
from cut import *
R=random.Random(4); EV=[]; TPS=1920          # ticks a second
SFD='../sf/usr'; SF2=f'{SFD}/share/sounds/sf2/MuseScore_General_Full.sf2'
CH=dict(cb=(0,51,49),vc=(1,41,49),va=(2,31,49),v1=(3,21,49),v2=(4,26,49),tr=(5,17,44),pz=(6,0,45),vs=(7,40,48),sp=(8,20,48),dr=(9,128,48),hn=(10,17,60),tb=(11,17,57),tu=(12,17,58),ch=(13,17,52),pn=(14,8,0),ti=(15,0,47))
PAN=dict(cb=78,vc=84,va=72,v1=40,v2=52,tr=60,pz=66,vs=80,sp=44,dr=64,hn=46,tb=80,tu=74,ch=64,pn=58,ti=70)
GAIN=dict(cb=104,vc=100,va=92,v1=92,v2=84,tr=86,pz=100,vs=96,sp=84,dr=100,hn=100,tb=92,tu=90,ch=84,pn=112,ti=104)
NAME={n:i for i,n in enumerate('C Db D Eb E F Gb G Ab A Bb B'.split())}; NAME.update({'F#':6,'C#':1,'G#':8,'D#':3,'A#':10})
def N(s): i=-1; return NAME[s[:i]]+12*(int(s[i:])+1)
def ev(t,*b): EV.append((max(0,int(t*TPS)),len(EV),bytes(b)))
def note(c,t,d,n,v,hum=.010):
    k=CH[c][0]; n=N(n) if isinstance(n,str) else n; t=t+R.uniform(-hum,hum); v=max(1,min(127,int(v+R.uniform(-4,4)))); ev(t,0x90|k,n,v); ev(t+d,0x80|k,n,0)
def swell(c,t,pts):                          # loudness drawn by hand: (seconds, level 0..127)
    k=CH[c][0]
    for (a,x),(b,y) in zip(pts,pts[1:]):
        m=max(1,int((b-a)/.04))
        for i in range(m): u=i/m; u=u*u*(3-2*u); ev(t+a+(b-a)*i/m,0xB0|k,2,int(x+(y-x)*u)); ev(t+a+(b-a)*i/m,0xB0|k,11,int(70+57*(x+(y-x)*u)/127))
    ev(t+pts[-1][0],0xB0|k,2,int(pts[-1][1]))
def chord(c,t,d,ns,pts,v=80):
    swell(c,t,pts)
    for i,n in enumerate(ns.split()): note(c,t+.012*i,d,n,v)
def strings(t,d,lo,mid,hi,pts):              # the whole section, divided
    chord('cb',t,d,lo,pts); chord('vc',t,d,mid.split()[0]+' '+mid.split()[1],pts); chord('va',t,d,' '.join(mid.split()[1:]),pts); chord('v2',t,d,hi.split()[0],pts); chord('v1',t,d,' '.join(hi.split()[1:]) or hi,pts)
def mel(c,t,seq,v,pts=None):                 # (seconds, length, note)
    if pts: swell(c,t,pts)
    for a,d,n in seq: note(c,t+a,d,n,v)
def hit(t,g=1.,cym=True):
    for n,q in(('D2',1.),('D3',.8)): note('ti',t,1.6,n,118*g*q,.003)
    note('dr',t,2.,36,120*g,.003); note('dr',t,2.,35,112*g,.003)
    if cym: note('dr',t,4.,49,80*g,.003); note('dr',t,4.,57,70*g,.003)
def roll(t,d,n,v0,v1,rate=17):
    m=int(d*rate)
    for i in range(m): note('ti',t+i/rate,.2,n,v0+(v1-v0)*(i/m)**1.6,.004)
def write():
    a=lambda s,t=0: START[s]+t
    # I. the eyes: a cluster nobody asked for, and a drum that gets closer
    z=a('s13'); tn=z+4.15
    chord('tr',z-.1,4.2,'D2 Eb3 A3',[(0,10),(2.6,52),(4.1,104)]); chord('v1',z+.3,3.8,'A5 Bb5',[(0,4),(3.,38),(3.8,74)]); chord('cb',z-.1,4.2,'D1 D2',[(0,40),(4.1,100)]); roll(z+1.6,2.5,'D2',14,104)
    # every one of them turns round
    hit(tn+.05,1.); chord('tb',tn+.05,1.7,'D2 A2 D3',[(0,112),(.5,80),(1.7,20)],100); chord('tu',tn+.05,1.7,'D1',[(0,110),(1.7,20)],100)
    strings(tn+.55,2.75,'D2','D3 A3 D4','F#4 A4 D5',[(0,16),(1.2,84),(2.0,92),(2.75,18)]); chord('ch',tn+.6,2.6,'D4 F#4 A4',[(0,10),(1.3,70),(2.6,12)])
    mel('hn',tn+.55,[(0,.55,'A3'),(.52,.55,'D4'),(1.04,.5,'E4'),(1.5,1.2,'F#4')],96,[(0,50),(1.5,100),(2.0,96),(2.7,20)])
    # the bedroom: a piano nobody is playing for anyone. The four notes start, and do not finish
    e=a('s0'); chord('vc',e+.3,8.3,'D3 A3',[(0,0),(2.,34),(7.2,30),(8.3,0)]); chord('va',e+.6,4.,'F4',[(0,0),(1.5,26),(4.,10)]); chord('va',e+4.76,4.2,'D4',[(0,10),(2,30),(4.2,0)])
    for t,n,v in((.35,'D2',44),(.38,'A2',38),(.9,'F4',42),(1.5,'A4',50),(2.1,'E4',40),(2.72,'D5',52),(3.5,'A4',46),(4.11,'Bb1',46),(4.14,'F2',38),(4.66,'D4',40),(5.21,'A4',52),(5.76,'D5',50),(6.3,'E5',54)): note('pn',e+t,2.4,n,v)
    chord('tr',e+4.86,5.88,'D3 A3',[(0,0),(2.6,24),(4.6,58),(5.88,112)]); chord('tr',e+8.24,2.5,'Bb3 C#4',[(0,24),(2.5,112)]); chord('v2',e+8.54,2.2,'A4 Bb4',[(0,10),(2.2,96)])
    # two prices: everything lands on one low note, then the scale goes
    s=a('s1'); hit(s,.9,False); chord('cb',s,4.6,'D1 D2',[(0,118),(1.,64),(2.2,70),(2.3,118),(4.5,44)]); chord('vc',s,2.2,'D3 F3',[(0,96),(.8,52),(2.2,64)])
    hit(s+2.25,.72,False); chord('tb',s+2.25,2.2,'Bb1 F2',[(0,104),(.6,64),(2.2,26)],96); chord('vc',s+2.25,2.35,'D3 F3',[(0,92),(2.35,58)]); chord('va',s+2.25,2.35,'Bb3 D4',[(0,80),(2.35,56)])
    for k in range(8): note('pz',s+2.45+.2*k,.5,['D5','A4','F4','D4','Bb3','F3','D3','A2'][k],96-8*k)
    b=a('blk'); note('pn',b+.16,3.,'D1',64); note('pn',b+.17,3.,'D2',52); note('pn',b+.98,2.,'A4',46)
    # the ages: a march under everything that was ever sold, and it speeds up
    h=a('sH'); AT=(0,30/24,54/24,73/24,88/24); OFF=112/24-.03
    chord('cb',h,OFF,'D1 D2',[(0,70),(2.,74),(OFF-.1,122)]); chord('vc',h+.05,OFF-.05,'D3 A3',[(0,30),(2.4,66),(OFF-.15,116)]); chord('ch',h+1.2,OFF-1.2,'D4 A4',[(0,6),(2.,62),(OFF-1.3,112)]); roll(h+2.5,OFF-2.5,'D2',16,112,18)
    for i,(x,ns) in enumerate(zip(AT,('D3','D3 F3','D3 F3 A3','D3 F3 A3 C4','D3 F#3 A3 D4'))):
        hit(h+x,.52+.10*i,i==4); e_=(AT+(OFF,))[i+1]-x; chord('hn',h+x,e_,ns,[(0,78+9*i),(e_*.6,64+10*i),(e_,90+7*i)],92+6*i); chord('tu',h+x,min(e_,.9),'D1',[(0,96),(min(e_,.9),40)],96)
    t=h; i=0
    while t<h+OFF: u=(t-h)/OFF; note('vs',t,.11,('D3','D3','A3','D3','F3','D3','A3','C4')[i%8],58+48*u+(12 if i%4==0 else 0)); t+=.27-.155*u; i+=1
    # II. the machine wakes: bows, short and even, and more of them each bar
    st=60/112/4; t=a('s4'); i=0; end=a('s7',4.3); S3=a('s3'); S6=a('s6'); S5=a('s5')-SRC['s5'][1]/FPS; S7=a('s7')
    while t<end:
        u=(t-a('s4'))/(end-a('s4')); ba=('D3 A3 D4 A3' if t<S3 else 'Bb2 F3 D4 F3' if t<S6-1.2 else 'C3 G3 E4 G3' if t<S6 else 'D3 A3 F4 A3' if t<S5 else 'Bb2 F3 D4 F3' if t<S5+2.9 else 'C3 G3 E4 G3' if t<S7 else 'G2 D3 Bb3 D3').split()
        note('vs',t,st*.8,ba[i%4],44+58*u+(16 if i%4==0 else 0))
        if t>S6: note('sp',t,st*.8,N(ba[(i*3)%4])+12,34+56*u+(12 if i%8==0 else 0))
        t+=st; i+=1
    # its name
    hit(S3+.05,.92); strings(S3+.05,3.1,'Bb1','Bb2 F3 D4','F4 Bb4 D5',[(0,70),(1.2,96),(2.0,104),(3.1,60)]); chord('ch',S3+.1,3.,'D4 F4 Bb4',[(0,30),(1.3,88),(3.,30)]); chord('tu',S3+.05,2.8,'Bb1',[(0,100),(2.8,40)],96); chord('tb',S3+.05,2.8,'F2 Bb2 D3',[(0,92),(1.3,86),(2.8,30)],92)
    mel('hn',S3+.15,[(0,.55,'F3'),(.55,.5,'Bb3'),(1.05,.5,'C4'),(1.5,1.5,'D4')],104,[(0,70),(1.5,116),(2.2,104),(3.,40)])
    chord('cb',S6,3.9,'D2',[(0,50),(3.9,64)]); chord('vc',S6,3.9,'D3',[(0,34),(3.9,52)]); chord('va',S6+1.8,2.1,'A3',[(0,10),(2.1,56)])
    chord('cb',a('s5'),2.9-SRC['s5'][1]/FPS,'Bb1',[(0,64),(2.05,84)]); chord('hn',S5+1.75,1.2,'F3 Bb3',[(0,20),(1.2,76)]); strings(S5+2.9,1.55,'C2','C3 G3 E4','G4 C5 E5',[(0,40),(1.5,118)]); roll(S5+2.9,1.55,'C2',20,112,18)
    # III. inside
    hit(S7,1.); chord('tb',S7,2.,'G1 D2 G2',[(0,116),(.7,70),(2.,20)],104); chord('tu',S7,2.,'G1',[(0,112),(2.,26)],100); strings(S7+.05,4.2,'G1','G2 D3 Bb3','D4 G4 Bb4',[(0,92),(1.2,54),(2.8,60),(4.1,104)]); chord('ch',S7+.1,4.1,'G3 Bb3 D4',[(0,76),(1.6,40),(4.,96)])
    strings(S7+4.42,1.7,'D2','D3 A3 D4','A4 D5 A5',[(0,84),(.5,44),(1.7,10)])
    # the proof: one figure on the piano, and then the same figure again. They are identical
    q=a('s00')
    for d in(.50,1.18):
        for j,(n,v) in enumerate((('D4',54),('A4',58),('E5',62))): note('pn',q+d+.16*j,1.6,n,v)
    chord('va',q+.4,6.,'A3 D4',[(0,10),(1.6,46),(2.6,58),(4.5,42),(6.,62)]); chord('vc',q+1.94,4.5,'D3 A3',[(0,60),(1.,40),(4.5,64)]); chord('cb',q+1.94,4.5,'D2',[(0,62),(4.5,50)])
    for j,n in enumerate(('F#5','A5','D6')): note('pn',q+2.04+.22*j,1.8,n,52)
    note('pn',q+3.86,2.5,'D3',62); note('pn',q+3.87,2.5,'D4',56); note('pn',q+4.66,2.5,'A3',62); note('pn',q+4.67,2.5,'A4',58)
    # IV. the cut. A breath, nothing at all, and then everyone
    c=a('s8'); k0=c+2.35; chord('tr',c,1.98,'D2 Eb3 A3',[(0,24),(1.2,64),(1.95,120)]); chord('v1',c+.2,1.78,'Eb5 A5',[(0,8),(1.75,110)]); roll(c+.5,1.46,'D2',24,116,18)
    hit(k0,1.06); note('dr',k0+.02,4.,55,100); chord('tu',k0,2.6,'D1',[(0,124),(1.,80),(2.6,16)],118); chord('tb',k0,2.5,'D2 A2 D3',[(0,124),(.9,76),(2.5,14)],116); chord('hn',k0,2.5,'D3 F3 A3',[(0,120),(1.,70),(2.5,14)],112); strings(k0,1.7,'D1','D2 A2 D3','F3 A3 D4',[(0,122),(.8,70),(1.7,18)]); chord('ch',k0,2.2,'D4 F4 A4',[(0,104),(.9,54),(2.2,6)])
    strings(c+4.0,3.1,'D2','D3 A3 D4','F#4 A4 D5',[(0,6),(1.45,70),(3.1,44)]); mel('hn',c+4.62,[(0,.5,'A3'),(.48,1.6,'D4')],84,[(0,54),(.8,80),(2.2,16)])
    # V. in your hand: light on its feet
    p=a('s10'); v=p+2.33; t=p+.2; i=0
    while t<a('s14')-.25: note('pz',t,.4,['D3','A3','F#4','A3','D4','A3','F#4','A3'][i%8] if t<v else ['G3','D4','B4','D4','A3','E4','C#5','E4'][(i%8)],62+(14 if i%4==0 else 0)); t+=60/112/2; i+=1
    hit(v,.5,False); strings(v,2.75,'G1','G2 D3 B3','D4 G4 B4',[(0,54),(1.3,76),(2.75,62)])
    for t,n,w in((.27,'A4',66),(.62,'D5',70),(1.0,'E5',74),(1.40,'F#5',80)): note('pn',v+t,2.2,n,w)
    # what they say: three blows, each a step higher
    w=a('s14')
    for j,t in enumerate((.10,.42,.74)): hit(w+t,.55+.12*j,False); r=('D2 A2 D3','Eb2 Bb2 Eb3','F2 C3 F3')[j]; chord('tb',w+t,.26,r,[(0,112),(.25,90)],112); chord('hn',w+t,.26,('D3 A3','Eb3 Bb3','F3 C4')[j],[(0,112),(.25,90)],112); [note('vs',w+t,.2,n,112) for n in r.split()]
    # what you say: quiet, quick, sure of itself
    x=a('sA'); t=x+.28; i=0; bass=['D2','D2','A2','D2','F2','D2','C2','C#2']
    while t<a('s14b')-.9:
        if i%2==0 or i%8 in(5,): note('pz',t,.3,N(bass[(i//2)%8])+12,78 if i%8==0 else 60); 
        t+=60/112/2; i+=1
    for q_,ns in((1.42,'D4 F4 A4 D5'),(4.42,'D4 F#4 A4 D5')):
        for j,n in enumerate(ns.split()): note('pn',x+q_+.03*j,2.,n,70)
        chord('va',x+q_,1.9,'A3 D4',[(0,64),(1.9,18)]); note('pz',x+q_,.6,'D3',104)
    # and the wall opens
    o=a('s14b'); strings(o-.5,2.95,'Bb1','Bb2 F3 D4','F4 Bb4 D5',[(0,6),(1.,62),(1.9,104),(2.9,116)]); chord('ch',o-.1,2.5,'D4 F4 Bb4',[(0,10),(2.4,108)]); roll(o+.6,1.75,'D2',18,104,18); mel('hn',o+.35,[(0,.45,'F3'),(.45,.45,'Bb3'),(.9,.4,'C4'),(1.3,.85,'D4')],104,[(0,56),(1.4,112),(2.1,90)])
    # the offer: one cello, and then the warm light
    f=a('s11'); l=f+3.92; hit(f,.8); chord('cb',f,3.85,'D1 D2',[(0,110),(1.6,60),(3.8,92)]); chord('tu',f,2.4,'D1',[(0,108),(2.4,24)],100); chord('tb',f,1.8,'D2 A2',[(0,96),(1.8,18)],96); mel('vc',f+.5,[(0,1.15,'D3'),(1.1,1.1,'F3'),(2.15,1.2,'E3')],92,[(0,64),(1.6,88),(3.3,96)]); chord('tr',f+1.6,2.25,'A3 D4',[(0,6),(2.2,92)])
    hit(l,.72,False); strings(l,2.85,'D2','D3 A3 D4','F#4 A4 D5',[(0,76),(.7,92),(1.8,80),(2.85,30)]); [note('pn',l+.02*j,3.5,n,76) for j,n in enumerate('D3 A3 F#4 A4 D5'.split())]; [note('pn',l+d_,2.,n,62) for d_,n in((1.60,'F#5'),(2.22,'A5'),(2.66,'D6'))]
    # VI. every price in the world: the four notes, whole, by everyone
    g=a('s12')-SRC['s12'][1]/FPS; g0=g+1.5; s9=a('s9'); d=s9+.84-g0; strings(g,1.5,'G1','G2 D3 B3','D4 G4 B4',[(0,20),(1.5,104)]); roll(g+.4,1.08,'D2',20,110,18)
    hit(g0,.95); T3=d/3
    for j,(lo,mi,hi,br) in enumerate((('D2','D3 A3 D4','F#4 A4 D5','D2 A2 D3'),('G1','G2 D3 B3','D4 G4 B4','G2 D3 G3'),('A1','A2 E3 C#4','E4 A4 C#5','A2 E3 A3'))):
        strings(g0+j*T3,T3+.03,lo,mi,hi,[(0,88+10*j),(T3*.6,96+10*j),(T3,100+9*j)]); chord('tb',g0+j*T3,T3,br,[(0,88+10*j),(T3,96+10*j)],96+6*j); chord('tu',g0+j*T3,T3,lo,[(0,92),(T3,104)],98); note('ti',g0+j*T3,.8,('D2','G2','A2')[j],92+8*j); note('dr',g0+j*T3,1.,36,88+10*j)
    u=T3/2
    for c_,oc in(('v1',12),('hn',0)):
        swell(c_,g0,[(0,98),(d*.6,112),(d,126)])
        for j,n in enumerate(('A3','D4','E4','G4','F#4','E4')): note(c_,g0+.02+u*j,u*1.02,N(n)+oc,108)
    chord('ch',g0,d,'D4 A4',[(0,70),(d,118)]); t=g0; i=0
    while t<s9+.8: note('sp',t,st*.8,['D5','A4','F#5','A4'][i%4],66+34*(t-g0)/d); note('vs',t,st*.8,['D3','A3','D4','A3'][i%4],76+30*(t-g0)/d); t+=st; i+=1
    roll(s9+.1,.72,'A2',60,120,19)
    m=s9+.84; hit(m,1.08); note('dr',m+.02,5.,55,96); chord('tu',m,3.2,'D1',[(0,122),(1.,88),(3.2,10)],116); chord('tb',m,3.,'D2 A2 D3',[(0,122),(1.,84),(3.,8)],114)
    strings(m,7.2,'D1','D2 A2 D3','F#3 A3 D4',[(0,120),(1.1,80),(3.,50),(5.2,54),(7.2,0)]); chord('ch',m,5.2,'D4 F#4 A4',[(0,112),(1.2,70),(5.2,0)]); swell('hn',m,[(0,122),(1.2,80),(3.4,0)]); note('hn',m,3.4,'F#4',116); note('hn',m,3.4,'D4',110)
    for t,n,w in((1.55,'A4',60),(2.10,'D5',62),(2.95,'E5',64),(3.45,'F#5',70),(4.62,'D3',58),(4.64,'A3',52),(4.66,'D5',66),(5.1,'A5',60),(5.55,'D6',56)): note('pn',m+t,3.,n,w)
def render(dur):
    EV.clear(); R.seed(4)
    for c,(k,b,p) in CH.items(): ev(0,0xB0|k,0,min(b,127)) ; ev(0,0xB0|k,32,0); ev(0,0xC0|k,p); ev(0,0xB0|k,7,GAIN[c]); ev(0,0xB0|k,10,PAN[c]); ev(0,0xB0|k,91,58); ev(0,0xB0|k,2,0 if c not in('pz','vs','sp','dr','pn','ti') else 100); ev(0,0xB0|k,11,127)
    write(); EV.sort(key=lambda e:(e[0],e[1])); vl=lambda n:(lambda o:bytes(o))([((n>>s)&127)|(128 if s else 0) for s in(21,14,7,0) if s==0 or n>>s])
    tr=b'\x00\xff\x51\x03'+(500000).to_bytes(3,'big'); last=0
    for t,_,b in EV: tr+=vl(t-last)+b; last=t
    tr+=vl(TPS*3)+b'\xff\x2f\x00'; os.makedirs('audio',exist_ok=True)
    open('audio/orch.mid','wb').write(b'MThd'+struct.pack('>IHHH',6,0,1,960)+b'MTrk'+struct.pack('>I',len(tr))+tr)
    subprocess.run([f'{SFD}/bin/fluidsynth','-ni','-q','-g','.55','-r','48000','-O','float','-T','wav','-o','synth.midi-bank-select=gs','-o','synth.polyphony=512','-o','synth.reverb.active=1','-o','synth.reverb.room-size=.85','-o','synth.reverb.level=.5','-o','synth.reverb.width=60','-o','synth.chorus.active=0','-F','audio/orch.wav',SF2,'audio/orch.mid'],env={**os.environ,'LD_LIBRARY_PATH':f'{SFD}/lib/x86_64-linux-gnu'},check=True,stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL)
    x,_=sf.read('audio/orch.wav',always_2d=True); return x[:int(dur*48000)]
if __name__=='__main__':
    import sys; x=render(DUR); print(x.shape,abs(x).max()); w=24000
    print('rms dB each half second:',' '.join(f'{20*np.log10(np.sqrt((x[i:i+w]**2).mean())+1e-6):.0f}' for i in range(0,len(x),w)))
