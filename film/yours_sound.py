"""The ten seconds of sound under "your film" (src/lib/your-film.ts), made from the film's own instruments.
Every hit is timed to that file: laser on .95, cut 3.2, the word 3.62, the figure 4.2, the honest price 4.55, the last line 8.15.
python yours_sound.py OUT.mp3"""
import sys,subprocess,numpy as np,soundfile as sf
from mix import *
D=10.; M=Mix(D); ad=M.add
def pad(t,d,notes,g,cut=700,at=1.2,rl=1.5,send=.5):
    for f in notes: x=drone(d,f,cut); ad('music',x*env(len(x),at,rl)[:,None],t,g/len(notes)**.5,send)
ad('sub',boom(3,84,32,6,1.6),.05,.55,.3); pad(0,3.3,[36.71,73.42,110.],.42,460,.3,.15); ad('fx',clunk(),.12,.30,.8); ad('fx',clunk(),.22,.18,.8)
ad('fx',whoosh(.9,900),.45,.22,.4); ad('fx',laser(2.0,146.83),.92,.26,.4); ad('fx',riser(2.1,120,5200,73.42),1.02,.42,.3)
for i in range(26): u=(i/26)**.85; ad('fx',tick(1100+900*u,.03),1.05+1.8*u,.10+.06*u,.3,rng.uniform(-.5,.5))
ad('sub',boom(5,130,29,5,2.8),3.2,1.1,.35); ad('music',braam(4.2,36.71),3.2,.42,.6); z=T(.25); ad('fx',rng.normal(0,1,(len(z),2))*np.exp(-z*26)[:,None],3.2,.42,.7)
ad('fx',shards(2.6,520),3.22,.26,.7); ad('fx',whoosh(1.5,2400),3.1,.26,.6)
for k in(0,.12): ad('fx',laser(.26,220),3.62+k,.22,.5)
ad('fx',clunk(),3.80,.45,.9); ad('sub',boom(2,88,36.7,8,1.8),3.80,.6,.3)
for t,f,g in((4.25,293.66,.12),(4.62,587.33,.16),(4.70,880.,.10),(4.80,1174.66,.07)): ad('music',bell(f,5),t,g,1.2,rng.uniform(-.4,.4))
z=T(1.9); w=lp(rng.normal(0,1,(len(z),2)),1500,1)*(np.exp(-z*3.1)*(1-np.exp(-z*60)))[:,None]; ad('fx',w/np.abs(w).max(),4.52,.42,.6)    # the cut part goes under
ad('sub',boom(2.4,70,30,6,1.5),4.52,.7,.4); ad('fx',rumble(1.8),4.6,.22,.3)
pad(4.4,5.6,[73.42,146.83,220.,293.66,369.99],.38,1900,.9,1.0,.9)
ad('fx',whoosh(1.5,900),7.45,.26,.6); ad('fx',riser(.7,160,3200,73.42),7.45,.14,.4)
for t,f,g in((8.15,587.33,.14),(8.2,739.99,.09),(8.5,1174.66,.09)): ad('music',bell(f,4),t,g,1.3,rng.uniform(-.5,.5))
ad('sub',boom(1.8,72,36.7,8,1.3),8.15,.5,.3)
wet=conv(M.b['send'],hall())*.5; gate=np.ones(M.n); a,b=int(2.92*SR),int(3.198*SR); r=int(.05*SR); gate[a-r:a]=np.linspace(1,0,r); gate[a:b]=0    # the held breath
pump=1-.4*np.clip(lp(np.abs(M.b['sub']).max(1),9,1)/.5,0,1)
o=((M.b['music']*1.15+wet)*pump[:,None]+M.b['fx']+M.b['sub'])*gate[:,None]; o=hp(o,26); r=int(.6*SR); o[-r:]*=np.linspace(1,0,r)[:,None]**1.4
o=np.tanh(o*.8)/.8; sf.write('/tmp/claude-0/s/678273789145/scratchpad/yf/s.wav',o*.9/np.abs(o).max(),SR)
subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/claude-0/s/678273789145/scratchpad/yf/s.wav','-af','loudnorm=I=-14:TP=-1.2:LRA=11','-ar','44100','-c:a','libmp3lame','-b:a','160k',sys.argv[1]],check=True)
