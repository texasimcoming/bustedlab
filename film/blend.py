"""The last shot climbs so slowly after frame 56 that every third frame is rendered and the two between
are mixed from their neighbours: they differ by less than a third of a pixel. python blend.py <rendered> <out>"""
import sys, os, shutil, OpenEXR
from view import load
a,b=sys.argv[1:3]; os.makedirs(b,exist_ok=True); have=sorted(int(f[:4]) for f in os.listdir(a)); z=lambda v:v.astype('f2')
for f in range(have[-1]+1):
    p=f'{b}/{f:04d}.exr'
    if f in have: shutil.copy(f'{a}/{f:04d}.exr',p); continue
    i=max(h for h in have if h<f); j=min(h for h in have if h>f); assert j-i<=3,(i,j); k=(f-i)/(j-i); (r0,m0),(r1,m1)=load(f'{a}/{i:04d}.exr'),load(f'{a}/{j:04d}.exr'); r=r0*(1-k)+r1*k; m=m0*(1-k)+m1*k
    OpenEXR.File({'compression':OpenEXR.ZIP_COMPRESSION,'type':OpenEXR.scanlineimage},{'ViewLayer.Combined.R':z(r[...,0]),'ViewLayer.Combined.G':z(r[...,1]),'ViewLayer.Combined.B':z(r[...,2]),'ViewLayer.Mist.Z':m.astype('f4')}).write(p)
print('BLENDED',have[-1]+1)
