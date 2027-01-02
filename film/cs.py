# contact sheet of finished scenes: cs.py out.jpg scene t1,t2,...
import sys,cv2,numpy as np,edit; from cut import *
s=START[sys.argv[2]]; r=[cv2.resize(edit.frame(int(round((s+float(t))*24)))[...,::-1],(960,540),interpolation=3)[69:520] for t in sys.argv[3].split(',')]
while len(r)%2: r.append(r[0]*0)
cv2.imwrite(sys.argv[1],np.vstack([np.hstack(r[i:i+2]) for i in range(0,len(r),2)]),[1,90])
