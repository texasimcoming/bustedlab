# every frame the edit needs is there, opens, and has a picture in it
import os,sys,numpy as np
from concurrent.futures import ProcessPoolExecutor
from cut import *
from view import load
def ok(p):
    if p.endswith('.png'): return None if os.path.exists(p) else p+' missing'
    try: a=load(p)[0]; return None if np.isfinite(a).all() and a.shape[1]>800 and (a.max()>.01 or (p.split('/')[1]=='s7' and int(p[-8:-4])<8)) else p+' empty'
    except Exception as e: return f'{p} {e}'
need=[]
for s,n in EDIT:                       # a scene that is cut in two reads the second half further in; the phone and the black are made in edit.py
    if s in('opn','blk','s10','sA'): continue
    d,o=SRC.get(s,(s,0)); need+=[f'frames/{d}/{i+o:04d}.exr' for i in range(n)]
need+=['test/offer_hd.exr']+[f'tex/argue/{i:02d}.png' for i in range(24)]
if len(sys.argv)>1: need=[p for p in need if p.split('/')[1] in sys.argv[1].split(',')]
if __name__=='__main__':
    with ProcessPoolExecutor(3) as x: bad=[b for b in x.map(ok,need) if b]
    print(len(need),'frames,',len(bad),'bad',bad[:12]); sys.exit(bool(bad))
