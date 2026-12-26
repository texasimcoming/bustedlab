# the visor's patch again, with the studio lamps hidden from reflections (two of them crossed in it and read as a T). python visor.py SHOT [frames]
import sys,json,os,time; import shots; from shots import *; import patch; shots.figure=patch.figure
s=sys.argv[1]; P={int(k):v for k,v in json.load(open('visor.json'))[s].items()}; fr=[int(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else sorted(P)
fn,n,sm=SHOTS[s]; u=fn(n); sc=bpy.context.scene; r=sc.render; r.resolution_percentage=78; W=1497; H=627
for o in bpy.data.objects:
    if o.type=='LIGHT': o.visible_glossy=False
r.use_border=True; r.use_crop_to_border=True; os.makedirs(f'frames_v/{s}',exist_ok=True)
for f in fr:
    p=f'frames_v/{s}/{f:04d}.exr'
    if os.path.exists(p): continue
    t=time.time(); cx,cy,R=P[f]; x0,x1,y0,y1=int(cx-3.3*R),int(cx+1.6*R),max(int(cy-1.7*R),0),int(cy+1.8*R)
    sc.frame_set(f); r.border_min_x=x0/W; r.border_max_x=x1/W; r.border_min_y=1-y1/H; r.border_max_y=1-y0/H
    if u: u(f/FPS)
    r.filepath=p; r.use_file_extension=False; bpy.ops.render.render(write_still=True); open(p+'.txt','w').write(f'{x0} {y0}'); print('VISOR',s,f,round(time.time()-t,1),flush=True)
