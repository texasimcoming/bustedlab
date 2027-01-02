# the far numbers again, in a more open cut of the same type and at twice the sharpness: from that distance the holes in the black cut's 9s close.
# python sign.py SHOT [i,n | f,f,f=]
import sys,os,time,json; import shots; from shots import *; import patch; shots.figure=patch.figure; import shots2; shots2.figure=patch.figure
from bpy_extras.object_utils import world_to_camera_view as wc
s=sys.argv[1]; fn,n,sm=SHOTS[s]; u=fn(n); sc=bpy.context.scene; r=sc.render; r.resolution_percentage=150 if s=='s00' else 200; W,H=3840,1608
F=bpy.data.fonts.load(f'{S}/tex/Archivo-sign.ttf'); T=[o for o in bpy.data.objects if o.name in('p','g','p0','p1')]
for o in T: o.data.font=F; o.data.size*=.87
r.use_border=True; r.use_crop_to_border=True; D=f'frames_n/{s}'; os.makedirs(D,exist_ok=True)
a=sys.argv[2] if len(sys.argv)>2 else '0,1'; fr=[int(x) for x in a[:-1].split(',')] if a.endswith('=') else range(int(a.split(',')[0]),n,int(a.split(',')[1]))
for f in fr:
    p=f'{D}/{f:04d}.exr'
    if os.path.exists(p+'.txt'): continue
    t0=time.time(); sc.frame_set(f)
    if u: u(f/FPS)
    bpy.context.view_layer.update(); best=None; two=[]
    for o in T:
        if s=='s8' and (o.name=='p')!=(f/FPS<2.9): continue
        if o.name=='g' and f/FPS<4.55: continue
        if s=='s00' and o.location.z<-3: continue
        q=[wc(sc,sc.camera,o.matrix_world@Vector(c)) for c in o.bound_box]; x=[v.x*W for v in q]; y=[(1-v.y)*H for v in q]
        m=.22*(max(y)-min(y))+14; b=[max(int(min(x)-m)//2*2,0),max(int(min(y)-m)//2*2,0),min(int(max(x)+m)//2*2,W),min(int(max(y)+m)//2*2,H)]
        if b[2]-b[0]>40 and b[3]-b[1]>30: best=b; two.append(b)
    if s=='s00' and two:      # both prices and what the floor gives back of them
        h=max(b[3]-b[1] for b in two); best=[max(min(b[0] for b in two)-60,0)//4*4,max(min(b[1] for b in two)-30,0)//4*4,min(max(b[2] for b in two)+60,W)//4*4,H]
    if not best: open(p+'.txt','w').write('none'); continue
    x0,y0,x1,y1=best; r.border_min_x=x0/W; r.border_max_x=x1/W; r.border_min_y=1-y1/H; r.border_max_y=1-y0/H
    r.filepath=p; r.use_file_extension=False; bpy.ops.render.render(write_still=True); open(p+'.txt','w').write(json.dumps(best)); print('SIGN',s,f,best,round(time.time()-t0,1),flush=True)
