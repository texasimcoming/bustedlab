import math
from mix import *; from cut import *; import soundfile as sf, os, sys
ORG=1.35; M=Mix(DUR+.0); a=lambda s,t=0: START[s]+t; ad=M.add
def pad(t,d,notes,g,cut=700,at=1.2,rl=1.5,send=.5,bus='music'):
    for f in notes: x=drone(d,f,cut)*env(int(d*SR),min(at,d*.45),min(rl,d*.45))[:,None]; ad(bus,x,t,g/len(notes)**.6,send)
# I. two prices: almost nothing, a low D and air
A1=a('s1')
# the entrance: black, one line, and then it opens
ad('fx',tick(620,.3),.42,.55,1.3); ad('fx',laser(1.25,73.42),.42,.17,.5); ad('fx',riser(1.05,180,3000),.45,.16,.4); pad(.42,1.3,[36.71,73.42],.22,200,.9,.2)
# the eyes: something very large is looking at you. Then every one of them turns round
Z0=a('s13'); ad('sub',boom(3.5,90,30,6,1.8),Z0,.80,.3); ad('fx',whoosh(1.4,520),Z0-.42,.34,.6); pad(Z0,5.4,[36.71,73.42,77.78],.40,420,.6,.5,.6); pad(Z0+.4,4.6,[311.13,329.63],.05,1500,1.6,.4,1.4)
ad('fx',servo(.7,140,300),Z0+.25,.16,.6); ad('fx',servo(.45,320,210),Z0+1.05,.10,.6)
for i in range(70): u=(i/70)**1.5; ad('fx',servo(.16+.12*rng.random(),rng.uniform(180,420),rng.uniform(300,800)),Z0+.7+2.6*u,.030+.02*rng.random(),.6,rng.uniform(-.9,.9)); ad('fx',tick(rng.uniform(1200,3800),.04),Z0+.85+2.6*u,rng.uniform(.02,.06),.6,rng.uniform(-.9,.9))
ad('fx',riser(2.2,110,3800,73.42),Z0+1.95,.34,.3)
TN=Z0+4.15; ad('sub',boom(4.5,110,29,5,2.6),TN+.05,1.0,.3); ad('music',braam(4.,36.71),TN+.05,.34,.5); ad('fx',whoosh(1.6,700),TN-.25,.42,.5)
for i in range(110): u=(i/110)**.8; ad('fx',servo(.55,rng.uniform(160,300),rng.uniform(420,900)),TN+.95*u,.028,.6,(-1)**i*u*.9); ad('fx',clunk(),TN+.75+.95*u,.05,.7,(-1)**i*u*.9)
pad(TN+.7,3.1,[73.42,146.83,220.,293.66,369.99],.34,2200,.7,.35,.9); [ad('music',bell(f,6),TN+1.0+d,g,1.3,p) for f,d,g,p in((587.33,0,.10,0),(880.,.10,.07,-.5),(1108.73,.22,.05,.5),(1479.98,.4,.035,0))]
# the proof: both come apart, both parts meet, both go back
Q0=a('s00'); ad('sub',boom(3,84,33,6,1.6),Q0,.55,.3); pad(Q0,6.6,[73.42,146.83,220.,293.66],.24,1100,.6,.4,.8); pad(Q0+.5,5.6,[587.33,880.],.05,3000,1.2,.4,1.2)
for i in range(16): ad('fx',servo(.5,170+18*i,520+30*i),Q0+.42+.04*i,.06,.4,-.6+.08*i); ad('fx',clunk(),Q0+.50+.045*i,.10,.5,.6-.08*i)
ad('fx',whoosh(.9,520),Q0+1.18,.30,.4,-.7); ad('fx',whoosh(.9,560),Q0+1.18,.30,.4,.7); ad('fx',riser(.72,220,3800,146.83),Q0+1.22,.18,.2)
ad('fx',clunk(),Q0+1.94,.60,1.); ad('sub',boom(2.8,96,36.7,7,1.8),Q0+1.94,.80,.3); ad('fx',laser(.9,293.66),Q0+1.94,.10,.6)
for i,t in enumerate((1.94,2.04,2.26,2.48)): ad('music',bell([587.33,739.99,880.,1174.66][i],5),Q0+t,(.13,.07,.07,.07)[i],1.2,(0,.4,.4,.4)[i])
for i in range(16): ad('fx',servo(.4,520-14*i,180),Q0+3.10+.03*i,.05,.4,.6-.08*i); ad('fx',clunk(),Q0+3.58+.018*i,.12,.5,-.5+.07*i)
for t,f,g in((3.86,293.66,.13),(4.66,440.,.15)): ad('fx',clunk(),Q0+t,.42,.8); ad('sub',boom(2.2,74,36.7,7,1.4),Q0+t,.48,.25); ad('music',bell(f,5),Q0+t,g,1.2,-.35 if f<300 else .35); ad('music',bell(f*2,4),Q0+t+.02,g*.55,1.2,-.35 if f<300 else .35)
# the words: each one falls
WD=a('s14'); ad('sub',boom(3,70,31,5,1.6),WD,.5,.3); pad(WD,1.6,[36.71,73.42,110.],.34,520,.1,.35,.5)
# three signs slam on over her: each one a lie, each one louder
for k,tc in enumerate((.10,.42,.74)): ad('sub',boom(1.6,112+8*k,32,9,2.2),WD+tc,.62+.12*k,.3); ad('fx',clunk(),WD+tc,.5+.08*k,.9,(-.5,.5,0)[k]); ad('fx',laser(.34,110*(1+.12*k)),WD+tc,.20,.4,(-.5,.5,0)[k]); z=T(.2); ad('fx',rng.normal(0,1,(len(z),2))*np.exp(-z*34)[:,None],WD+tc,.22,.5)
ad('fx',rumble(.9),WD+.8,.14,.2)
SA_=a('sA'); ad('fx',whoosh(.5,900),SA_-.22,.26,.4)
for k in range(11): ad('fx',tick(1900+60*(k%3),.02),SA_+.32+.056*k,.11,.15,.1)            # typing
for k in range(8): ad('fx',tick(1900+60*(k%3),.02),SA_+3.64+.050*k,.11,.15,.1)
for q,g in((1.0,1.),(4.08,1.)): ad('fx',tick(900,.08),SA_+q,.22,.3); ad('fx',riser(.36,500,3800),SA_+q+.03,.08,.2)
for q in(1.42,4.42): ad('sub',boom(1.5,96,40,10,1.6),SA_+q,.42,.25); ad('fx',clunk(),SA_+q,.22,.5)
WD=a('s14b')-SRC['s14b'][1]/FPS
# and the wall itself opens
ad('fx',rumble(2.5),WD+4.45,.34,.3); ad('sub',boom(4,58,29,2.5,1.8),WD+4.55,.85,.4); ad('fx',servo(1.9,70,120),WD+4.55,.15,.6); ad('fx',whoosh(2.2,620),WD+4.5,.30,.6); ad('fx',riser(1.7,120,3600,73.42),WD+4.75,.18,.5)
pad(WD+4.5,3.0,[73.42,146.83,220.,293.66,369.99,587.33],.40,3000,1.1,.7,1.0); [ad('music',bell(f,6),WD+5.3+d,g,1.4,p) for f,d,g,p in((1174.66,0,.09,0),(1479.98,.12,.05,-.5),(1760.,.26,.04,.5))]
RN=int(11.2*SR); rn=bp(noise(RN),700,6500); rn=rn*(.8+.2*np.sin(2*np.pi*.13*np.arange(RN)/SR))[:,None]; ad('fx',(rn+.7*bp(noise(RN),120,480))*env(RN,.5,.35)[:,None],a('s0')-.05,.030,.15)
for _ in range(420): ad('fx',tick(rng.uniform(900,3600),.03),a('s0')+10.6*rng.random(),rng.uniform(.004,.022),.25,rng.uniform(-.95,.95))
E0=a('s0'); ad('sub',boom(2.0,70,34,7,1.2),E0,.35,.3)
# the bedroom: warm, small, half asleep. The feed ticks by under the thumb
pad(E0+.1,8.2,[146.83,220.,261.63,329.63],.20,620,1.6,1.0,.7); pad(E0+.1,8.2,[73.42],.16,300,1.6,.6,.2); ad('fx',lp(noise(int(9*SR)),900,2)*env(int(9*SR),1.2,.8)[:,None],E0,.05,.2)
for q,f in enumerate((.42,.88,1.26,1.58,2.00,2.80)): ad('fx',whoosh(.26,1500-120*q),E0+f-.05,.10,.25,.2); ad('fx',tick(1900-130*q,.03),E0+f+(.24 if q<4 else .45),.24,.35,.25)
ad("music",bell(587.33,4),E0+3.26,.075,1.1); ad("music",bell(880.,4),E0+3.38,.05,1.1)
# only three left: the pulse in your ears, quicker, then it stops with the question
t=E0+4.36; g=.62
while t<E0+8.12: ad('sub',boom(.42,78,42,20,1.3),t,.34+.05*(t-E0-4.6),.08); ad('sub',boom(.36,70,40,24,1.1),t+.17,.20+.04*(t-E0-4.6),.08); t+=g; g=max(.40,g*.945)
[ad('fx',tick(2600,.02),E0+4.46+.25*k,.05+.006*k,.3,-.4 if k%2 else .4) for k in range(15)]
ad('fx',riser(1.35,140,7000,73.42),E0+9.56,.55,.3); ad('fx',whoosh(1.0,900),E0+10.15,.34,.4)
ad('sub',boom(4.5,100,29,5,2.4),A1,1.05,.3); ad('music',braam(3.4,36.71),A1,.24,.5); ad('music',bell(293.66,6),A1+.02,.07,1.4)
# the scales are let go: a held breath, a click, and the dear one drops like a stone. Then the next pair, and the next, down the hall
ad('fx',servo(.5,90,60),A1+1.20,.07,.6); ad('fx',clunk(),A1+1.72,.30,.6); ad('fx',whoosh(.62,700),A1+1.76,.30,.4)
ad('sub',boom(2.6,108,31,6,2.2),A1+2.25,.95,.35); ad('fx',clunk(),A1+2.25,.55,.9); ad('music',bell(146.83,6),A1+2.26,.16,1.3); ad('music',bell(293.66,6),A1+2.26,.10,1.4); ad('fx',laser(.5,110),A1+2.27,.14,.5)
for k in range(8): d=.72**(k+1); ad('fx',clunk(),A1+2.45+.2*k,.50*d,1.1,(-.5,.5)[k%2]); ad('sub',boom(1.1,90,36,9,1.5),A1+2.45+.2*k,.42*d,.4); ad('music',bell([369.99,440.,587.33,659.25,739.99,880.,987.77,1174.66][k],4),A1+2.46+.2*k,.07*d**.5,1.4,(-.5,.5)[k%2])
pad(A1-.4,8.0,[36.71,73.42],.42,260,1.6,.12); pad(A1+1.0,6.6,[146.83,220.],.13,900,2.4,.10,.9)
ad('fx',bp(noise(int(7.6*SR)),300,2400)*env(int(7.6*SR),2,.1)[:,None],A1,.012,.6)
ad('fx',whoosh(3.2,1500),A1+.1,.10,.6); [ad('music',bell(f,5),A1+t,.030,1.4,p) for f,t,p in((880,.5,-.4),(1174.7,1.7,.5),(1318.5,2.7,-.2))]
ad('fx',clunk(),a('blk')-.02,.6,1.6)                                    # the lights go out; only the room answers
# before all this: one blow for every age, each sooner than the last, and then somebody switches it off
AG=a('sH'); AT=(0,30/24,54/24,73/24,88/24); OFF=112/24
pad(AG-.05,OFF-.05,[36.71,73.42,110.],.34,420,.5,.05,.4); pad(AG+1.2,OFF-1.25,[146.83,220.,293.66],.20,1500,2.6,.03,.8); ad('fx',riser(OFF-.9,90,5200,73.42),AG+.9,.30,.2)
for i,t in enumerate(AT): ad('sub',boom(2.6-.3*i,88+6*i,31,6,1.9),AG+t,.62+.07*i,.3); ad('fx',whoosh(.34,1100+260*i),AG+t-.20,.20+.03*i,.35,(-.4,.4)[i%2]); ad('music',bell((146.83,174.61,220.,261.63,293.66)[i],6),AG+t,.11,1.2,(-.3,.3)[i%2]); ad('fx',clunk(),AG+t,.26+.05*i,.9)
for k in range(46): ad('fx',tick(rng.uniform(3800,7600),.10),AG+AT[1]+.03+.55*rng.random()**1.6,rng.uniform(.03,.10),.6,rng.uniform(-.8,.8))      # the coins
[ad('music',bell(f,3),AG+AT[2]+.03,g,1.1) for f,g in((2093.,.10),(2637.,.06),(4186.,.03))]; ad('fx',clunk(),AG+AT[2]+.14,.30,.5)                          # the till
q=T(.10); [ad('fx',st(np.sign(np.sin(2*np.pi*f*q))*np.exp(-q*18))*.5,AG+AT[3]+d,.05,.3) for f,d in((880,.03),(1318,.13))]                            # the first computer in the house
ad('music',bell(1174.66,3),AG+AT[4]+.05,.09,.9); ad('music',bell(1760.,3),AG+AT[4]+.15,.07,.9)                                                     # and the thing in your hand
ad('fx',tick(420,.10),AG+OFF,.60,1.6); ad('sub',boom(1.4,60,30,8,1.4),AG+OFF,.40,.5)
# II. the machine wakes
P0=a('s4'); ad('sub',boom(3.5,80,33,7),P0,.6,.2); pad(P0,10.1,[73.42,110.],.26,420,.6,1.2); pad(P0+3,11.6,[146.83,174.61,220.],.15,900,2.,.5,.8)
for t,d,f0,f1,g in((.25,1.1,130,260,.10),(.9,.62,180,520,.20),(1.3,.72,140,390,.17),(2.1,.52,210,640,.20)): ad('fx',servo(d,f0,f1),P0+t,g,.35); ad('fx',clunk(),P0+t+d-.05,.42,.45)
for i in range(26): ad('fx',tick(2600+500*(i%3)),P0+.92+i*.0235,.13,.2,-.6+i*.045)
for i in range(20): ad('fx',tick(3300),P0+2.12+i*.024,.12,.2,.6-i*.05)
ad('fx',st(np.sin(2*np.pi*np.cumsum(np.linspace(90,440,int(1.4*SR)))/SR))*env(int(1.4*SR),.9,.3)[:,None],P0+.2,.045,.6)
S3=a('s3'); ad('fx',whoosh(1.5,420),S3-.5,.34,.5); ad('sub',boom(4.5,104,29,5,2.4),S3+.05,.95,.35); ad('fx',laser(2.9,73.42),S3+.2,.16,.4); ad('fx',servo(1.0,110,240),S3+.5,.16,.5); ad('fx',servo(1.0,150,360),S3+.85,.12,.5); ad('sub',boom(3,84,36.7,6,1.6),S3+1.26,.6,.3); [ad('music',bell(f,6),S3+1.26+d,g,1.3,p) for f,d,g,p in((587.33,0,.10,-.3),(880.,.04,.07,.3),(1174.66,.1,.04,0))]
# pulse: sixteenths that open up as the machine works
BPM=112; st16=60/BPM/4; seq=[73.42,73.42,146.83,73.42,110,73.42,174.61,146.83]; t=P0; i=0; e0=a('s7',4.35)
while t<e0:
    u=(t-P0)/(e0-P0); d=.2; q=T(d); f=seq[i%8]*(1 if t<a('s5') else (.7937*1.0 if t<a('s7') else 1.)); p=2*np.pi*f*q; x=sum(np.sin(p*k)/k for k in range(1,16)); x=lp(x,220+2600*u**1.8)*np.exp(-q*(20-8*u))*np.minimum(1,q/.003)
    ad('music',x,t,(.06+.20*u)*(1 if i%4==0 else .7),.22,.35*np.sin(i*1.3)); 
    if i%4==0 and t>a('s6'): ad('sub',boom(.5,105,44,22,1.6),t,.18+.34*u)
    if i%2==1 and t>a('s5',1.5): ad('fx',hp(rng.normal(0,1,int(.05*SR)),7000)*np.exp(-T(.05)*90),t,.035+.03*u,.2,.4 if i%4==1 else -.4)
    t+=st16; i+=1
# scan
S6=a('s6'); ad('fx',whoosh(.9,700),S6-.4,.22,.4); ad('fx',tick(900,.2),S6+.27,.5,.9); [(ad('fx',laser(.64,146.83*(1+.12*k)),S6+q,.20,.4),ad('fx',clunk(),S6+q+.64,.22,.5),ad('sub',boom(.9,96,44,14,1.5),S6+q+.64,.25,.2)) for k,q in enumerate((.42,1.12,1.78,2.42))]
for i in range(46): ad('fx',tick(1900+60*i,.03),S6+.6+i*.06,.045,.5,-.7+i*.03)
ad('music',bell(587.33,4),S6+3.35,.07,1.); ad('music',bell(880,4),S6+3.45,.05,1.)
# the eye
S5=a('s5')-SRC['s5'][1]/FPS; ad('sub',boom(3,76,32,6),a('s5'),.5,.2); blade=bp(noise(int(1.35*SR)),1800,9000)*(np.sin(np.pi*T(1.35)/1.35)**1.5*(1+.8*np.sign(np.sin(2*np.pi*34*T(1.35)))))[:,None]; ad('fx',blade,S5+.82,.085,.5); ad('fx',servo(1.25,120,330),S5+.88,.16,.4); ad('fx',clunk(),S5+2.1,.6,.6)
ad('sub',boom(3,70,36,5),S5+1.78,.6,.3); ad('fx',laser(2.6,73.42),S5+1.75,.26,.35); pad(S5+1.7,2.8,[58.27,116.54,174.61,233.08],.24,1500,1.6,.06,.7)
ad('fx',riser(2.75,150,9500,110),S5+1.72,.62,.35)
for k in range(12): u=(k/11)**.55; ad('fx',whoosh(.28,1300+90*k),S5+2.9+1.55*u-.12,.14+.02*k,.3,-.7 if k%2 else .7)
# III. inside: the search
S7=a('s7'); ad('fx',whoosh(.9,3200)[::-1],S7-.42,.30,.5); ad('fx',tick(6400,.10),S7+.46,.22,1.2); ad('music',bell(1174.66,3),S7+.46,.07,1.3); ad('sub',boom(4.5,100,30,5,2.6),S7,1.,.3); ad('music',braam(4.,48.99),S7,.30,.5); ad('fx',rumble(3),S7,.26,.2); ad('fx',whoosh(2.4,420),S7-.3,.34,.4); ad('fx',laser(2.5,98.),S7+.30,.16,.5); ad('fx',riser(2.3,120,2600,98.),S7+.30,.20,.3)
pad(S7,4.4,[98.,146.83,196.,233.08],.26,1700,.3,.10,.7)
for i in range(260): u=rng.random()**.7; ad('fx',tick(rng.uniform(1600,6200),.03),S7+.32+2.4*u,rng.uniform(.02,.055)*(1.2-.6*u),.4+.8*u,rng.uniform(-.95,.95))
kill=np.sort(S7+2.95+rng.random(170)**.8*1.55)
for i,t in enumerate(kill): q=T(.16); x=np.sin(2*np.pi*(rng.uniform(150,420)*np.exp(-q*9)+50)*q)*np.exp(-q*34)+rng.normal(0,.25,len(q))*np.exp(-q*120); ad('fx',x,t,rng.uniform(.05,.17),.35,rng.uniform(-.9,.9))
ad('fx',riser(1.45,300,5200),S7+2.92,.24,.3)
[ad('music',bell(f,6),S7+4.42+d,g,1.2,p) for f,d,g,p in((293.66,0,.16,0),(587.33,.03,.12,-.3),(880.,.06,.08,.3),(1318.5,.10,.045,0))]; ad('sub',boom(3,64,36,6,1.3),S7+4.42,.5,.3); pad(S7+4.5,2.6,[73.42,146.83],.16,420,.5,.8)
# IV. the cut
S8=a('s8'); T0=S8+2.35; ad('sub',boom(3,60,31,5,1.4),S8,.45,.3); pad(S8,2.02,[36.71,73.42,77.78],.34,480,.7,.02,.3); ad('fx',laser(2.02,55),S8+.06,.34,.4)
x=laser(1.95,220); ad('fx',x*np.linspace(1,.35,len(x))[:,None],S8+.1,.08,.4); ad('fx',riser(1.95,200,4200,73.42),S8+.05,.40,.0)
# then nothing at all for a third of a second
ad('sub',boom(6,130,27,5,3.),T0,1.35,.35); ad('music',braam(5.,36.71),T0,.52,.5); ad('music',braam(4.,73.42),T0,.20,.5); ad('fx',rumble(4.5),T0,.6,.25); z=T(.35); ad('fx',(rng.normal(0,1,(len(z),2)))*np.exp(-z*26)[:,None],T0,.55,.8)
ad('fx',shards(3.6,420),T0+.10,.13,.6); ad('fx',bp(noise(int(2.6*SR)),180,1600)*env(int(2.6*SR),.25,1.9)[:,None],T0+.1,.10,.5)
R=S8+4.6; ad('fx',clunk(),R,.40,.9); [ad('music',bell(f,6),R+d,g,1.2,p) for f,d,g,p in((369.99,0,.14,-.2),(587.33,.02,.11,.3),(880.,.05,.07,0))]; ad('sub',boom(3,66,36.7,6,1.2),R,.55,.3)
pad(S8+3.6,6.4,[73.42,110.,146.83,185.],.27,1100,2.2,1.6,.8)
ad('sub',boom(2,84,38,9,1.8),S8+5.42,.45,.3)
# V. in your hand
S10=a('s10'); ad('fx',whoosh(1.3,600),S10-.45,.26,.5); ad('fx',laser(1.5,293.66),S10+.9,.085,.4); [ad('fx',tick(2400+70*i,.03),S10+.95+i*.055,.05,.5,.4) for i in range(24)]
V=S10+2.33; ad('sub',boom(2.6,110,37,8,2.4),V,.70,.25); ad('fx',clunk(),V,.55,.5); ad('music',braam(2.4,73.42),V,.10,.5)
pad(S10+.4,5.2,[73.42,110.,185.,220.],.26,1300,1.4,.5,.8); ad('fx',riser(1.5,200,6000,73.42),a('s9')-1.42,.26,.3)
# the offer: the dark weight of the loss, then the one warm light in the film
SB=a('s11'); LT=SB+3.92; ad('sub',boom(4.5,92,29,5,2.4),SB,.95,.35); ad('music',braam(3.6,36.71),SB,.24,.5); ad('fx',servo(3.2,46,74),SB+.1,.20,.6); ad('fx',whoosh(2.4,380),SB+.9,.34,.5); pad(SB,3.8,[36.71,73.42,110.],.34,460,.5,.10,.5)
for i in range(22): ad('fx',clunk(),SB+.35+.145*i,.07+.002*i,.6,.8*math.sin(i*.7))
ad('fx',servo(.7,120,330),SB+3.02,.16,.4); ad('fx',riser(1.5,140,3600,73.42),SB+2.36,.24,.3); ad('fx',tick(5200,.05),LT+.21,.14,.5)
ad('fx',clunk(),LT,.55,1.); ad('sub',boom(3.4,104,36.7,6,2.2),LT,.95,.35); pad(LT-.05,3.5,[73.42,146.83,185.,220.,293.66],.36,2100,.25,1.0,.9); [ad('music',bell(f,6),LT+d,g,1.2,p) for f,d,g,p in((369.99,0,.14,0),(587.33,.04,.11,-.3),(880.,.10,.07,.3))]; [ad('fx',tick(1200,.06),SB+q,.22,.7,.35) for q in(6.58,)]
# the reveal: the whole hall. The line passes behind you, then every price in the world lets go
SC=a('s12')-SRC['s12'][1]/FPS; pad(SC-.1,5.9,[36.71,73.42,110.],.34,520,1.0,.5,.5); pad(SC+1.6,4.3,[146.83,220.,293.66,369.99,440.],.40,2600,2.6,.4,1.); ad('fx',laser(4.6,73.42),SC+1.0,.22,.4); ad('fx',whoosh(1.5,420),SC+.75,.42,.5); ad('sub',boom(5,92,29,5,2.2),SC+1.5,.95,.35); ad('music',braam(4.2,36.71),SC+1.5,.30,.5); ad('fx',rumble(4.2),SC+1.5,.42,.25)
sc=[293.66,369.99,440.,554.37,587.33,739.99,880.,1108.73,1174.66,1479.98]
for i in range(150):
    u=(i/150)**.62; t=SC+1.65+3.4*u; ad('fx',clunk() if i%9==0 else tick(rng.uniform(900,3600),.05),t,.10*(1-.6*u) if i%9==0 else rng.uniform(.03,.07),.7,rng.uniform(-.9,.9))
    if i%4==0: ad('music',bell(sc[min(9,int(u*10))]*(1 if i%8 else 2),3.5),t,.026+.02*u,1.3,rng.uniform(-.8,.8))
# VI. the mark
S9=a('s9'); ad('fx',tick(700,.25),S9+.24,.7,1.); ad('fx',laser(1.2,220),S9+.24,.22,.4); ad('sub',boom(6,110,29,5,2.4),S9+.84,1.05,.35); ad('music',braam(5,36.71),S9+.84,.26,.5)
pad(S9+.7,7.5,[36.71,73.42,110.,146.83,185.],.44,1500,.5,2.6,.8); pad(S9+1.2,7.0,[293.66,369.99,440.,659.25],.13,3200,1.8,2.6,1.2)
[ad('music',bell(f,6),S9+t,g,1.3,p) for f,t,g,p in((587.33,.86,.13,0),(739.99,1.9,.05,-.4),(880.,2.25,.05,.4),(1174.7,3.80,.05,-.3),(1479.98,5.45,.05,.3),(880.,5.9,.05,-.2))]; ad('sub',boom(2,70,36.7,8,1.2),S9+3.80,.35,.3)
# ---- voice
import json; VOD={}
for k,t in VO.items():
    p=f'audio/vo_{k}.wav'
    if not os.path.exists(p): continue
    x,_=sf.read(p); VOD[k]=len(x)/SR; M.b['vo'][int(max(0,t)*SR):][:len(x)]+=st(x)[:max(0,M.n-int(max(0,t)*SR))]
json.dump(VOD or {k:2. for k in VO},open('audio/vo.json','w'))
import orch; OR=orch.render(DUR)[:M.n]; OR=np.pad(OR,((0,M.n-len(OR)),(0,0))); e_=np.sqrt(lp((OR**2).mean(1),2.5,1).clip(1e-9)); g_=(e_/.09).clip(.06,6)**-.42; OR=OR*np.roll(g_,-int(.05*SR))[:,None]*.9; M.b['music']*=.50; M.b['orch']=OR; M.b['send']+=OR*.16
wet=conv(M.b['send'],hall())*.55
def gate(x):   # the held breath before the cut
    g=np.ones(M.n); i0,i1=int((T0-.36)*SR),int((T0-.002)*SR); r=int(.05*SR); g[i0-r:i0]=np.linspace(1,.0,r); g[i0:i1]=0; return x*g[:,None]
v=M.b['vo']; e=np.sqrt(lp(v.mean(1)**2,5,1).clip(0)); duck=1-.60*np.clip(e/.05,0,1); duck=np.minimum(duck,np.roll(duck,-int(.08*SR))); duck=lp(duck,6,1)
sb=np.abs(M.b['sub']).max(1); pump=1-.40*np.clip(lp(sb,9,1)/.5,0,1)
bed=(M.b['music']*1.15*pump[:,None]+OR*ORG*(1-.35*(1-pump))[:,None]+M.b['fx']+wet*pump[:,None])*duck[:,None]+M.b['sub']*.74*(1-.35*(1-duck)[:,None])
vw=conv(v,hall(1.5,4200,.018))*.085+conv(v,hall(3.2,3000,.06))*.030
for k_,g_ in(('L42',.42),('L40',.66),('L38',.80),('L36',.82),('L39',.80),('L44',.62)):      # the lines spoken over everyone playing: the room leans back for them
    i_,j_=int((VO[k_]-.18)*SR),int((VO[k_]+VOD[k_]+.02)*SR); q_=np.ones(M.n); q_[i_:j_]=g_; r_=int(.12*SR); q_=1-sg.fftconvolve(1-q_,np.hanning(r_*2)/np.hanning(r_*2).sum(),'same'); bed*=q_[:,None]
out=gate(bed*.62)+v*1.22+vw; out=hp(out,24); out*=np.linspace(1,1,M.n)[:,None]; r=int(.5*SR); out[-r:]*=np.linspace(1,0,r)[:,None]**1.5
out=np.tanh(out*.92)/.92; out*=.89/np.abs(out).max(); sf.write('audio/raw.wav',out,SR,subtype='PCM_24')
sf.write('audio/bed.wav',gate(bed*.62)*.8/np.abs(bed*.62).max(),SR)
for k in M.b: print(k,round(float(np.abs(M.b[k]).max()),2),end=' ')
print('peak',np.abs(out).max(),DUR)
# ---- how it sits: each part, scene by scene (dB), and the voice over everything under it in the band where words live
_r=lambda x:20*np.log10(np.sqrt((x**2).mean())+1e-6); P_=dict(orch=OR*ORG,synth=M.b['music']*1.15,fx=M.b['fx'],sub=M.b['sub'],wet=wet)
for k_,n_ in EDIT: i_,j_=int(START[k_]*SR),int((START[k_]+n_/FPS)*SR); print(k_.rjust(5),' '.join(f'{q} {_r(x[i_:j_]):.0f}' for q,x in P_.items()))
B_=bp(gate(bed*.62),300,4000); V_=bp(v,300,4000); print('voice over bed:',' '.join(f"{k_} {_r(V_[int(t_*SR):int((t_+VOD[k_])*SR)])-_r(B_[int(t_*SR):int((t_+VOD[k_])*SR)]):.0f}" for k_,t_ in VO.items() if k_ in VOD))
