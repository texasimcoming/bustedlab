# takes her out of a scene: the patch she stands on is rendered again without her and set into the finished frame. python clear.py SHOT from to step
import sys,os,time,math; import shots; from shots import *; import patch; shots.figure=patch.figure; import shots2; shots2.figure=patch.figure; import shots3; shots3.figure=patch.figure; import shots4
import OpenEXR; from view import load; from bpy_extras.object_utils import world_to_camera_view as wc; from mathutils import Vector
k,a0,a1,st=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]); fn,n,sm=SHOTS[k]; upd=fn(n); sc=bpy.context.scene; h=bpy.data.objects['her']; h.hide_render=True; r=sc.render; r.use_border=True; r.use_crop_to_border=True
src,dst=f'{S}/frames/{k}',f'{S}/frames_c/{k}'; os.makedirs(dst,exist_ok=True)
for f in range(a0,min(a1,n),st):
    p=f'{dst}/{f:04d}.exr'
    if os.path.exists(p): continue
    t0=time.time(); sc.frame_set(f)
    if upd: upd(f/FPS)
    c=sc.camera.matrix_world.translation; h.rotation_euler=(0,0,math.atan2(c.x-h.location.x,-(c.y-h.location.y))); bpy.context.view_layer.update()
    rgb,mi=load(f'{src}/{f:04d}.exr'); hh,ww=rgb.shape[:2]; r.resolution_percentage=round(100*ww/1920); R=h.matrix_world.to_3x3()@Vector((1,0,0))
    pts=[wc(sc,sc.camera,h.location+R*x+Vector((0,0,z))) for x in(-.80,.80) for z in(-2.15,2.0)]; x0,x1=min(q.x for q in pts),max(q.x for q in pts); y0,y1=min(q.y for q in pts),max(q.y for q in pts)
    if min(q.z for q in pts)<=0 or x1<=0 or x0>=1 or y1<=0 or y0>=1: os.link(f'{src}/{f:04d}.exr',p); print('OUT',k,f); continue
    x0,y0,x1,y1=[max(0.,min(1.,v)) for v in(x0,y0,x1,y1)]; X0,X1=int(x0*ww),min(ww,int(math.ceil(x1*ww))); Y0,Y1=int(y0*hh),min(hh,int(math.ceil(y1*hh)))
    if X1-X0<4 or Y1-Y0<4: os.link(f'{src}/{f:04d}.exr',p); continue
    r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=X0/ww,X1/ww,Y0/hh,Y1/hh; t_=f'{S}/test/clear_{k}_{a0}.exr'; r.filepath=t_; r.use_file_extension=False; bpy.ops.render.render(write_still=True)
    q,qm=load(t_); ph,pw=q.shape[:2]; top=hh-Y0-ph; w=np.ones((ph,pw),'f4'); e=max(1,min(int(pw*.12),40,ph,pw)); v=(np.arange(e)+.5)/e; v=v*v*(3-2*v)
    if X0>0: w[:,:e]=np.minimum(w[:,:e],v)
    if X0+pw<ww: w[:,-e:]=np.minimum(w[:,-e:],v[::-1])
    if top>0: w[:e]=np.minimum(w[:e],v[:,None])
    if Y0>0: w[-e:]=np.minimum(w[-e:],v[::-1,None])
    sl=np.s_[top:top+ph,X0:X0+pw]; rgb[sl]=rgb[sl]*(1-w[...,None])+q*w[...,None]; mi[sl]=mi[sl]*(1-w)+qm*w; z=lambda v:np.ascontiguousarray(v.astype('f2'))
    OpenEXR.File({'compression':OpenEXR.ZIP_COMPRESSION,'type':OpenEXR.scanlineimage},{'ViewLayer.Combined.R':z(rgb[...,0]),'ViewLayer.Combined.G':z(rgb[...,1]),'ViewLayer.Combined.B':z(rgb[...,2]),'ViewLayer.Mist.Z':np.ascontiguousarray(mi.astype('f4'))}).write(p+'.tmp'); os.rename(p+'.tmp',p); print('CLEAR',k,f,(X0,top,pw,ph),round(time.time()-t0,1),flush=True)
