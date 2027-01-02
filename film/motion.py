# how each shot moves: average optical flow from frame to frame, and its change. A jerk, a stutter or a dead hold shows as a spike or a flat zero
import cv2,numpy as np; from cut import *
c=cv2.VideoCapture('out/BustedLab-intro-web-720.mp4'); P=None; M=[];B=[]
while 1:
    ok,f=c.read()
    if not ok: break
    g=cv2.resize(cv2.cvtColor(f,cv2.COLOR_BGR2GRAY),(320,134),interpolation=3); B.append(g.mean())
    if P is not None: fl=cv2.calcOpticalFlowFarneback(P,g,None,.5,3,21,3,5,1.1,0); M.append(np.percentile(np.hypot(fl[...,0],fl[...,1]),80))
    P=g
M=np.array([0]+M); np.save('../watch/m.npy',M); np.save('../watch/b.npy',B)
f=0
for k,n in EDIT:
    m=M[f+1:f+n]; 
    if len(m)>3:
        d=np.abs(m[2:]-2*m[1:-1]+m[:-2]); w=np.argsort(d)[-3:][::-1]; still=(m<.03).mean(); print(k.rjust(5),f'at {f/24:5.1f}s motion {m.mean():.2f} max {m.max():.2f} still {still*100:3.0f}%  jerks',[(round(float((f+1+i+1)/24),2),round(float(d[i]),2)) for i in w])
    f+=n
