# contact sheets of the finished file, n a second, with the time on each: python sheets.py FILE OUT FROM TO STEP COLS
import sys,cv2,numpy as np
F,O,a,b,st,co=sys.argv[1],sys.argv[2],*map(float,sys.argv[3:6]),int(sys.argv[6]); c=cv2.VideoCapture(F); T=[]; t=a
while t<b-1e-6:
    c.set(cv2.CAP_PROP_POS_FRAMES,round(t*24)); ok,f=c.read()
    if not ok: break
    f=cv2.resize(f,(480,270),interpolation=3)[34:266]; cv2.putText(f,f'{t:.2f}',(4,14),0,.42,(0,255,255),1,cv2.LINE_AA); T.append(f); t+=st
while len(T)%co: T.append(np.zeros_like(T[0]))
cv2.imwrite(O,np.vstack([np.hstack(T[i:i+co]) for i in range(0,len(T),co)]),[1,88])
