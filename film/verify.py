# every frame the edit needs is there, opens, and has a picture in it
import os,sys,numpy as np
from concurrent.futures import ProcessPoolExecutor
from cut import *
from view import load
def ok(p):
    try: a=load(p)[0]; return None if np.isfinite(a).all() and a.shape[1]>800 and (a.max()>.01 or (p.split('/')[1]=='s7' and int(p[-8:-4])<8)) else p+' empty'
    except Exception as e: return f'{p} {e}'
need=[]
for s in 's00 s0 s1 s2 s4 s5 s6 s7 s8 s11 s12 s13 s14'.split():
    for i in range(dict(EDIT)[s]): need.append(f'frames/{s}/{i:04d}.exr')
need+=[f'frames/s9/{i:04d}.exr' for i in range(234)]+['test/offer_hd.exr']
if len(sys.argv)>1: need=[p for p in need if p.split('/')[1] in sys.argv[1].split(',')]
if __name__=='__main__':
    with ProcessPoolExecutor(3) as x: bad=[b for b in x.map(ok,need) if b]
    print(len(need),'frames,',len(bad),'bad',bad[:12]); sys.exit(bool(bad))
