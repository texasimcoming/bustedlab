import bpy, bmesh, math, random, os, time, sys
import numpy as np
from mathutils import Vector, Matrix, Euler
S='/tmp/claude-0/s/678273789145/scratchpad/film'
FPS=24; W,H=1920,804
VIOLET=(0.254,0.159,0.871); RED=(1.0,0.045,0.07); GREEN=(0.02,0.70,0.36); LUM=(0.86,0.81,1.0)
def clamp(x,a=0,b=1): return max(a,min(b,x))
def ss(a,b,x):
    x=clamp((x-a)/(b-a)); return x*x*x*(x*(6*x-15)+10)
def eout(x,p=3): return 1-(1-clamp(x))**p
def lerp(a,b,t): return a+(b-a)*t
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene; sc.render.engine='CYCLES'; c=sc.cycles; c.device='CPU'
    c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.denoising_input_passes='RGB_ALBEDO_NORMAL'
    try: c.denoising_prefilter='FAST'
    except Exception as e: print(e)
    try: c.denoising_quality='BALANCED'
    except Exception as e: print(e)
    c.use_adaptive_sampling=True; c.adaptive_threshold=0.03; c.samples=32
    c.max_bounces=6; c.diffuse_bounces=2; c.glossy_bounces=4; c.transmission_bounces=6; c.transparent_max_bounces=12
    c.caustics_reflective=False; c.caustics_refractive=False; c.sample_clamp_indirect=4; c.blur_glossy=0.5
    c.use_light_tree=True
    r=sc.render; r.resolution_x,r.resolution_y=W,H; r.fps=FPS; r.use_persistent_data=True
    r.use_motion_blur=True; r.motion_blur_shutter=0.5
    r.image_settings.media_type='MULTI_LAYER_IMAGE' if hasattr(r.image_settings,'media_type') else None
    r.image_settings.file_format='OPEN_EXR_MULTILAYER'; r.image_settings.color_depth='16'; r.image_settings.exr_codec='DWAA'
    sc.view_layers[0].use_pass_mist=True
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True
    bg=[n for n in w.node_tree.nodes if n.type=='BACKGROUND']
    if not bg:
        b=w.node_tree.nodes.new('ShaderNodeBackground'); o=w.node_tree.nodes.new('ShaderNodeOutputWorld'); w.node_tree.links.new(b.outputs[0],o.inputs[0]); bg=[b]
    bg[0].inputs[0].default_value=(0.0006,0.0005,0.0014,1); bg[0].inputs[1].default_value=1
    w.mist_settings.start=2; w.mist_settings.depth=60; w.mist_settings.falloff='LINEAR'
    return sc
def link(o): bpy.context.scene.collection.objects.link(o); return o
def mat(name,**k):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree
    p=next((n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'),None)
    M={'color':'Base Color','metal':'Metallic','rough':'Roughness','ior':'IOR','trans':'Transmission Weight','coat':'Coat Weight','coat_rough':'Coat Roughness','emit':'Emission Color','estr':'Emission Strength','aniso':'Anisotropic','film':'Thin Film Thickness','film_ior':'Thin Film IOR','sss':'Subsurface Weight','spec':'Specular IOR Level','alpha':'Alpha'}
    for a,v in k.items():
        s=p.inputs[M[a]]
        s.default_value=(*v,1) if isinstance(v,tuple) and len(v)==3 else v
    return m,nt,p
def emis(name,col,s,sample=True):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear()
    e=nt.nodes.new('ShaderNodeEmission'); o=nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0],o.inputs[0])
    e.inputs[0].default_value=(*col,1); e.inputs[1].default_value=s
    if not sample: m.cycles.emission_sampling='NONE'
    return m,e
def pbr(name,tex,scale,rmul=(0,1),tint=(1,1,1),bump=1.0,coat=0,puddle=False):
    m,nt,p=mat(name,coat=coat,coat_rough=.08); N=nt.nodes; L=nt.links
    tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(scale,)*3
    L.new(tc.outputs['Object'],mp.inputs[0])
    def img(k,cs):
        i=N.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(f'{S}/tex/{tex}_{k}.jpg',check_existing=True); i.image.colorspace_settings.name=cs
        i.projection='BOX'; i.projection_blend=.2; L.new(mp.outputs[0],i.inputs[0]); return i
    d=img('Diffuse','sRGB'); mx=N.new('ShaderNodeVectorMath'); mx.operation='MULTIPLY'; mx.inputs[1].default_value=tint
    L.new(d.outputs[0],mx.inputs[0]); L.new(mx.outputs[0],p.inputs['Base Color'])
    r=img('Rough','Non-Color'); mr=N.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value=rmul[0]; mr.inputs['To Max'].default_value=rmul[1]
    L.new(r.outputs[0],mr.inputs['Value']); out=mr.outputs[0]
    bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.35*bump; bp.inputs['Distance'].default_value=.02
    L.new(d.outputs[0],bp.inputs['Height'])
    if puddle:
        nz=N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=.22; nz.inputs['Detail'].default_value=4; L.new(tc.outputs['Object'],nz.inputs['Vector'])
        cr=N.new('ShaderNodeMapRange'); cr.inputs['From Min'].default_value=.42; cr.inputs['From Max'].default_value=.60; L.new(nz.outputs[0],cr.inputs['Value'])
        mu=N.new('ShaderNodeMath'); mu.operation='MULTIPLY_ADD'; L.new(out,mu.inputs[0]); L.new(cr.outputs[0],mu.inputs[1]); mu.inputs[2].default_value=.035; out=mu.outputs[0]
        ms=N.new('ShaderNodeMath'); ms.operation='MULTIPLY'; ms.inputs[1].default_value=.35*bump; L.new(cr.outputs[0],ms.inputs[0]); L.new(ms.outputs[0],bp.inputs['Strength'])
    L.new(out,p.inputs['Roughness']); L.new(bp.outputs[0],p.inputs['Normal'])
    return m
def meshobj(name,v,f,m=None,smooth=False):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(map(float,a)) for a in v],[],[tuple(map(int,a)) for a in f]); me.update()
    if smooth: me.shade_smooth()
    o=bpy.data.objects.new(name,me)
    if m: me.materials.append(m)
    return link(o)
def box(name,size,loc=(0,0,0),m=None,bevel=0,rot=(0,0,0),seg=3):
    x,y,z=[s/2 for s in size]
    v=[(a*x,b*y,c*z) for a in(-1,1) for b in(-1,1) for c in(-1,1)]
    f=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    o=meshobj(name,v,f,m); o.location=loc; o.rotation_euler=rot
    if bevel:
        b=o.modifiers.new('b','BEVEL'); b.width=bevel; b.segments=seg; b.harden_normals=False
        for p in o.data.polygons: p.use_smooth=False
    return o
def lathe(name,prof,m,segs=256,closed=True,smooth_angle=30):
    """prof: [(r,y)] revolved about the Y axis"""
    n=len(prof); v=[];f=[]
    for i in range(segs):
        a=2*math.pi*i/segs; c,s=math.cos(a),math.sin(a)
        v+=[(r*c,y,r*s) for r,y in prof]
    for i in range(segs):
        j=(i+1)%segs
        for k in range(n if closed else n-1):
            l=(k+1)%n; f.append((i*n+k,i*n+l,j*n+l,j*n+k))
    o=meshobj(name,v,f,m)
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    for e in bm.edges:
        e.smooth = len(e.link_faces)==2 and e.calc_face_angle(0)<math.radians(smooth_angle)
    for x in bm.faces: x.smooth=True
    bm.to_mesh(o.data); bm.free(); return o
def ringprof(r0,r1,y0,y1,c=.02):
    return [(r0+c,y0),(r1-c,y0),(r1,y0+c),(r1,y1-c),(r1-c,y1),(r0+c,y1),(r0,y1-c),(r0,y0+c)]
def text3d(name,s,size,m,font='Archivo-disp',extrude=.01,loc=(0,0,0),rot=(math.pi/2,0,0),align='CENTER'):
    c=bpy.data.curves.new(name,'FONT'); c.body=s; c.size=size; c.extrude=extrude
    c.font=bpy.data.fonts.load(f'{S}/tex/{font}.ttf',check_existing=True); c.align_x=align; c.align_y='CENTER'
    o=bpy.data.objects.new(name,c); c.materials.append(m); o.location=loc; o.rotation_euler=rot; return link(o)
def area(name,loc,target,size,power,col=(1,1,1),cam=False,spread=180):
    l=bpy.data.lights.new(name,'AREA'); l.shape='RECTANGLE'; l.size,l.size_y=size; l.energy=power; l.color=col; l.spread=math.radians(spread)
    o=bpy.data.objects.new(name,l); link(o); o.location=loc; aim(o,target); o.visible_camera=cam; return o
def spot(name,loc,target,power,angle,col=(1,1,1),blend=.6,size=.3):
    l=bpy.data.lights.new(name,'SPOT'); l.energy=power; l.spot_size=math.radians(angle); l.spot_blend=blend; l.color=col; l.shadow_soft_size=size
    o=bpy.data.objects.new(name,l); link(o); o.location=loc; aim(o,target); return o
def quat(loc,target,roll=0):
    d=Vector(target)-Vector(loc); q=d.to_track_quat('-Z','Y'); return q @ Euler((0,0,roll)).to_quaternion()
def aim(o,t): o.rotation_mode='QUATERNION'; o.rotation_quaternion=quat(o.location,t)
def camera(fn,n):
    """fn(t)-> dict(loc,look,lens,focus,fstop,roll,shift)"""
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); link(o); bpy.context.scene.camera=o; o.rotation_mode='QUATERNION'
    c.sensor_width=36; c.clip_start=.01; c.clip_end=500; prev=None
    for f in range(-1,n+2):
        k=fn(f/FPS); o.location=k['loc']; q=quat(k['loc'],k['look'],k.get('roll',0))
        if prev and q.dot(prev)<0: q.negate()
        prev=q.copy(); o.rotation_quaternion=q
        o.keyframe_insert('location',frame=f); o.keyframe_insert('rotation_quaternion',frame=f)
        c.lens=k.get('lens',35); c.keyframe_insert('lens',frame=f)
        c.shift_y=k.get('shift',0); c.keyframe_insert('shift_y',frame=f)
        if k.get('fstop'):
            c.dof.use_dof=True; c.dof.aperture_fstop=k['fstop']; c.dof.keyframe_insert('aperture_fstop',frame=f)
            c.dof.focus_distance=k.get('focus') or (Vector(k['look'])-Vector(k['loc'])).length; c.dof.keyframe_insert('focus_distance',frame=f)
    return o
def key(target,path,fn,n,step=1):
    for f in range(-1,n+2,step):
        setattr(target,path,fn(f/FPS)); target.keyframe_insert(path,frame=f)
def keysock(sock,fn,n): key(sock,'default_value',fn,n)
def strip(name='strip',L=3.2,Ht=.95,res=(700,220),col=(.20,.05,.72),ribs=34,pw=6,rh=.046,trans=.62):
    """translucent violet gel strip with a ribbed comb, after the real product"""
    nu,nv=res; u=np.linspace(-1,1,nu); v=np.linspace(-1,1,nv); U,V=np.meshgrid(u,v,indexing='ij')
    half=np.power(np.clip(1-np.abs(U)**pw,0,1),.5); half=np.maximum(half,.02)
    X=U*L/2; Z=V*Ht/2*half*(1+.05*np.sin(U*5+1))
    band=1/(1+np.exp((np.abs(U)-.62)*40)); upper=1/(1+np.exp(-(V+.05)*22))*1/(1+np.exp((V-.82)*30))
    rib=(0.5+0.5*np.cos(U*math.pi*ribs))**1.6
    th=.024+.014*np.exp(-((V+.45)/.30)**2)+rh*rib*band*upper
    edge=np.clip((1-np.abs(V))*9,0,1)*np.clip((1-np.abs(U))*30,0,1); th=th*np.sqrt(1-(1-edge)**2)+.0015
    mid=.16*U**2+.015*np.sin(U*3+V)+.035*V**2
    wob=.0012*np.sin(U*23+V*7)*np.cos(V*11+U*6)
    F=np.stack([X,mid-th-wob,Z],-1).reshape(-1,3); B=np.stack([X,mid+th*.6,Z],-1).reshape(-1,3)
    ii,jj=np.meshgrid(np.arange(nu-1),np.arange(nv-1),indexing='ij'); a=(ii*nv+jj).ravel(); q=np.stack([a,a+nv,a+nv+1,a+1],-1); n=nu*nv
    fs=[q,(q[:,::-1]+n)]
    def side(idx,flip):
        s=np.stack([idx[:-1],idx[1:],idx[1:]+n,idx[:-1]+n],-1); return s[:,::-1] if flip else s
    fs+=[side(np.arange(nu)*nv,True),side(np.arange(nu)*nv+nv-1,False),side(np.arange(nv),False),side((nu-1)*nv+np.arange(nv),True)]
    verts=np.concatenate([F,B]); faces=np.concatenate(fs)
    m,nt,p=mat('gel',color=col,rough=.16,ior=1.36,trans=trans,coat=.8,coat_rough=.045)
    nz=nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=26; nz.inputs['Detail'].default_value=6; tc=nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'],nz.inputs['Vector'])
    bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.09; bp.inputs['Distance'].default_value=.02; nt.links.new(nz.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],p.inputs['Normal'])
    me=bpy.data.meshes.new(name); me.vertices.add(len(verts)); me.vertices.foreach_set('co',verts.astype('f').ravel())
    me.loops.add(faces.size); me.loops.foreach_set('vertex_index',faces.astype('i').ravel()); me.polygons.add(len(faces)); me.polygons.foreach_set('loop_start',np.arange(0,faces.size,4,dtype='i')); 
    me.update(calc_edges=True); me.validate(); me.shade_smooth(); me.materials.append(m)
    o=bpy.data.objects.new(name,me); return link(o),p
def run(n,update=None,out=None,frames=None,scale=100,samples=None):
    sc=bpy.context.scene; sc.render.resolution_percentage=scale
    if samples: sc.cycles.samples=samples
    os.makedirs(out,exist_ok=True)
    for f in (frames if frames is not None else range(n)):
        p=f'{out}/{f:04d}.exr'
        if os.path.exists(p) and os.path.getsize(p)>10000: continue
        t0=time.time(); sc.frame_set(f)
        if update: update(f/FPS)
        sc.render.filepath=p; sc.render.use_file_extension=False
        bpy.ops.render.render(write_still=True); print(f'FRAME {out[-3:]} {f}/{n} {time.time()-t0:.1f}s',flush=True)
