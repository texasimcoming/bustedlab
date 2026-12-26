import shots; from shots import *
# ---- the person: the picture from her.py on a card that always faces the camera, rendered only where she stands and set into the finished frame
PXM=1.70/((1540-255)*1.5); CWD,CHT=432*1.5*PXM,1312*1.5*PXM
def figure(loc,rz=0):
    m=bpy.data.materials.new('her'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); N=nt.nodes; L=nt.links; im=N.new('ShaderNodeTexImage'); im.image=bpy.data.images.load(f'{S}/tex/her.png'); im.image.colorspace_settings.name='sRGB'; im.extension='CLIP'
    e=N.new('ShaderNodeEmission'); L.new(im.outputs[0],e.inputs[0]); tr=N.new('ShaderNodeBsdfTransparent'); mx=N.new('ShaderNodeMixShader'); L.new(im.outputs[1],mx.inputs[0]); L.new(tr.outputs[0],mx.inputs[1]); L.new(e.outputs[0],mx.inputs[2]); o=N.new('ShaderNodeOutputMaterial'); L.new(mx.outputs[0],o.inputs[0])
    q=bpy.data.meshes.new('her'); z0=-(1548-1540)*1.5*PXM; q.from_pydata([(-CWD/2,0,z0),(CWD/2,0,z0),(CWD/2,0,z0+CHT),(-CWD/2,0,z0+CHT)],[],[(0,1,2,3)]); u=q.uv_layers.new(); 
    for k,c in enumerate(((0,0),(1,0),(1,1),(0,1))): u.data[k].uv=c
    q.materials.append(m); o=bpy.data.objects.new('her',q); link(o); o.location=loc; return o
if __name__=='__main__':
    import OpenEXR,sys; from view import load; from bpy_extras.object_utils import world_to_camera_view as wc; from mathutils import Vector
    k,a0,a1,st=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]); shots.figure=figure; fn,n,sm=SHOTS[k]; upd=fn(n); sc=bpy.context.scene; h=bpy.data.objects['her']; src=f'{S}/frames_man/{k}'; dst=f'{S}/frames/{k}'; r=sc.render; r.use_border=True; r.use_crop_to_border=True; print('SAMPLES',sm)
    for f in range(a0,min(a1,n),st):
        p=f'{dst}/{f:04d}.exr'
        if os.path.exists(p): continue
        t0=time.time(); sc.frame_set(f)
        if upd: upd(f/FPS)
        c=sc.camera.matrix_world.translation; h.rotation_euler=(0,0,math.atan2(c.x-h.location.x,-(c.y-h.location.y))); bpy.context.view_layer.update()
        rgb,mi=load(f'{src}/{f:04d}.exr'); hh,ww=rgb.shape[:2]; r.resolution_percentage=round(100*ww/1920); R=h.matrix_world.to_3x3()@Vector((1,0,0)); pts=[wc(sc,sc.camera,h.location+R*x+Vector((0,0,z))) for x in(-.62,.62) for z in(-1.75,1.86)]
        x0,x1=min(q.x for q in pts),max(q.x for q in pts); y0,y1=min(q.y for q in pts),max(q.y for q in pts)
        if min(q.z for q in pts)<=0 or x1<=0 or x0>=1 or y1<=0 or y0>=1: os.link(f'{src}/{f:04d}.exr',p); continue
        x0,y0,x1,y1=[max(0.,min(1.,v)) for v in(x0,y0,x1,y1)]; X0,X1=int(x0*ww),min(ww,int(math.ceil(x1*ww))); Y0,Y1=int(y0*hh),min(hh,int(math.ceil(y1*hh)))
        if X1-X0<4 or Y1-Y0<4: os.link(f'{src}/{f:04d}.exr',p); continue
        r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=X0/ww,X1/ww,Y0/hh,Y1/hh; t_=f'{S}/test/patch_{k}_{a0}_{st}.exr'; r.filepath=t_; r.use_file_extension=False; bpy.ops.render.render(write_still=True)
        q,qm=load(t_); ph,pw=q.shape[:2]; top=hh-Y0-ph; w=np.ones((ph,pw),'f4'); e=min(10,ph,pw)
        for i in range(e):
            v=(i+.5)/e
            if X0>0: w[:,i]=np.minimum(w[:,i],v)
            if X0+pw<ww: w[:,pw-1-i]=np.minimum(w[:,pw-1-i],v)
            if top>0: w[i]=np.minimum(w[i],v)
            if Y0>0: w[ph-1-i]=np.minimum(w[ph-1-i],v)
        sl=np.s_[top:top+ph,X0:X0+pw]; rgb[sl]=rgb[sl]*(1-w[...,None])+q*w[...,None]; mi[sl]=mi[sl]*(1-w)+qm*w; z=lambda v:v.astype('f2')
        OpenEXR.File({'compression':OpenEXR.ZIP_COMPRESSION,'type':OpenEXR.scanlineimage},{'ViewLayer.Combined.R':z(rgb[...,0]),'ViewLayer.Combined.G':z(rgb[...,1]),'ViewLayer.Combined.B':z(rgb[...,2]),'ViewLayer.Mist.Z':mi.astype('f4')}).write(p+'.tmp'); os.replace(p+'.tmp',p); print(f'PATCH {k} {f} {pw}x{ph} {time.time()-t0:.1f}s',flush=True)
