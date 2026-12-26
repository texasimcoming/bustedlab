# takes the mirrored helper lights out of the stone: hides them from reflections and renders only the stone again. python clean.py SHOT start end stride [test]
import shots; from shots import *; import patch, OpenEXR; from view import load; from bpy_extras.object_utils import world_to_camera_view as wc; from mathutils import Vector
shots.figure=patch.figure; k,a0,a1,st=sys.argv[1],*map(int,sys.argv[2:5]); tst=len(sys.argv)>5; fn,n,sm=SHOTS[k]; upd=fn(n); sc=bpy.context.scene; r=sc.render; r.use_border=r.use_crop_to_border=True; h=bpy.data.objects['her']
box_,hide={'s8':('stub',['gl']),'s11':('tower',['sheen'])}[k]; P=.10
if tst and sys.argv[5]!='0': hide=sys.argv[5].split(',')
for q in hide: bpy.data.objects[q].visible_glossy=False
o=bpy.data.objects[box_]; src=f'{S}/frames_v1/{k}'; dst=f'{S}/frames/{k}'
for f in range(a0,min(a1,n),st):
    mark=f'{S}/test/clean_{k}_{f}.ok'
    if os.path.exists(mark) and not tst: continue
    t0=time.time(); sc.frame_set(f)
    if upd: upd(f/FPS)
    c=sc.camera.matrix_world.translation; h.rotation_euler=(0,0,math.atan2(c.x-h.location.x,-(c.y-h.location.y))); bpy.context.view_layer.update()
    rgb,mi=load(f'{src}/{f:04d}.exr'); hh,ww=rgb.shape[:2]; r.resolution_percentage=round(100*ww/1920); pts=[wc(sc,sc.camera,o.matrix_world@(Vector(v)*(1+P))) for v in o.bound_box]
    x0,x1=min(q.x for q in pts),max(q.x for q in pts); y0,y1=min(q.y for q in pts),max(q.y for q in pts); x0,y0,x1,y1=[max(0.,min(1.,v)) for v in(x0,y0,x1,y1)]; X0,X1=int(x0*ww),min(ww,math.ceil(x1*ww)); Y0,Y1=int(y0*hh),min(hh,math.ceil(y1*hh))
    r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=X0/ww,X1/ww,Y0/hh,Y1/hh; t_=f'{S}/test/clean_{k}_{a0}_{st}.exr'; r.filepath=t_; r.use_file_extension=False; bpy.ops.render.render(write_still=True)
    q,qm=load(t_); ph,pw=q.shape[:2]; top=hh-Y0-ph; w=np.ones((ph,pw),'f4'); e=8
    for i in range(e):
        v=(i+.5)/e
        if X0>0: w[:,i]=np.minimum(w[:,i],v)
        if X0+pw<ww: w[:,pw-1-i]=np.minimum(w[:,pw-1-i],v)
        if top>0: w[i]=np.minimum(w[i],v)
        if Y0>0: w[ph-1-i]=np.minimum(w[ph-1-i],v)
    if k=='s11': w*=ss(2.4,3.2,f/FPS)          # the sheen is part of the look until the light drops
    sl=np.s_[top:top+ph,X0:X0+pw]; rgb[sl]=rgb[sl]*(1-w[...,None])+q*w[...,None]; mi[sl]=mi[sl]*(1-w)+qm*w; z=lambda v:v.astype('f2'); p=f'{S}/test/clean_{k}_t.exr' if tst else f'{dst}/{f:04d}.exr'
    OpenEXR.File({'compression':OpenEXR.ZIP_COMPRESSION,'type':OpenEXR.scanlineimage},{'ViewLayer.Combined.R':z(rgb[...,0]),'ViewLayer.Combined.G':z(rgb[...,1]),'ViewLayer.Combined.B':z(rgb[...,2]),'ViewLayer.Mist.Z':mi.astype('f4')}).write(p+'.tmp'); os.replace(p+'.tmp',p); print(f'CLEAN {k} {f} {pw}x{ph} {time.time()-t0:.1f}s',flush=True)
    if not tst: open(mark,'w').close()
