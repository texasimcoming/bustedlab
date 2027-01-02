# s8 once the price is broken off: the far light stands exactly behind the tower and reads as a stick on top of it. Its strip again, with the lamp out of sight and its glow kept.
# python slit.py i,n ; python slit.py top does the first frames, where the line has not lit yet and its bar reads as a lid
import sys,os,time; import shots; from shots import *; import patch; shots.figure=patch.figure; import shots2; shots2.figure=patch.figure
from bpy_extras.object_utils import world_to_camera_view as wc
fn,n,sm=SHOTS['s8']; u=fn(n); sc=bpy.context.scene; r=sc.render; r.resolution_percentage=100; sc.cycles.samples=12; W,H=1920,804
TOP=sys.argv[1]=='top'; bpy.data.objects['slit'].hide_render=True; bpy.data.objects['beam'].hide_render=TOP; r.use_border=True; r.use_crop_to_border=True; D='frames_v/s8slit'; os.makedirs(D,exist_ok=True); i,k=(0,1) if TOP else map(int,sys.argv[1].split(','))
for f in (range(2) if TOP else range(52+i,n,k)):
    p=f'{D}/{f:04d}.exr'
    if os.path.exists(p+'.txt'): continue
    t=time.time(); sc.frame_set(f)
    if u: u(f/FPS)
    bpy.context.view_layer.update(); q=[wc(sc,sc.camera,Vector((x,63.3,z))) for x in(-.3,.3) for z in(1,31)]
    x0,x1=int(min(v.x for v in q)*W)-64,int(max(v.x for v in q)*W)+64; y0,y1=max(int((1-max(v.y for v in q))*H)-40,0),min(int((1-min(v.y for v in q))*H)+20,H)
    if TOP: x0,x1,y0,y1=860,1050,160,250
    r.border_min_x=x0/W; r.border_max_x=x1/W; r.border_min_y=1-y1/H; r.border_max_y=1-y0/H; r.filepath=p; r.use_file_extension=False; bpy.ops.render.render(write_still=True); open(p+'.txt','w').write(f'{x0} {y0}'); print('SLIT',f,x0,x1,y0,y1,round(time.time()-t,1),flush=True)
