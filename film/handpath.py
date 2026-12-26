import numpy as np
from lib import ss,lerp
NFR=271; FL=(.55,1.0,1.42,1.82,2.28)
def tipat(t):                       # where the pad of the thumb is: swipe, swipe, swipe, stop. Then the button, and not quite
    x,z,y=.40,-1.02,-.15
    for f in FL: up=ss(f-.02,f+.15,t)*(1-ss(f+.18,f+.40,t)); x+=.02*up; z+=.52*up; y-=.13*ss(f+.10,f+.17,t)*(1-ss(f+.30,f+.41,t))
    r0=ss(2.75,3.4,t); x=lerp(x,.90,r0); z=lerp(z,-1.30,r0); y=lerp(y,-.34,r0)          # it waits at the edge, so the post can be read
    e=ss(5.55,7.05,t); x=lerp(x,.47,e); z=lerp(z,-1.29,e); y=lerp(y,-.165,ss(6.0,7.1,t)); r=ss(7.55,8.2,t); y=lerp(y,-.30,r); x+=.07*r; z-=.02*r
    q=ss(6.6,7.1,t); return np.array([x+.004*q*np.sin(t*23),y+.006*q*np.sin(t*17+1),z+.004*q*np.sin(t*29)])
