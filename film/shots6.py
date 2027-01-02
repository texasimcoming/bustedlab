"""Three scenes made again after the film was watched frame by frame: the price, the cut, and the night feed."""
import shots, shots2, shots4, shots5; from shots import *
# ---------- what it costs: the machine at the scale of a building, and then its price on its own face ----------
@shot(188,12)
def s11(n):
    got={}; m0,c0=shots5.machine,shots5.camera
    def m_(iris=True): got['R']=m0(iris); return got['R']
    shots5.machine=m_; shots5.camera=lambda fn,n:None
    try: SHOTS['s3'][0](n)
    finally: shots5.machine,shots5.camera=m0,c0
    R=got['R']; M=R['mats']; P0=3.92                                   # when the price is there
    key(R['B'],'rotation_euler',lambda t:(0,.3-.07*t-.5*ss(P0-.5,P0+.4,t),0),n); key(R['C'],'rotation_euler',lambda t:(0,.10*t+.7*ss(P0-.4,P0+.5,t),0),n)
    for i,h in enumerate(R['blades']): key(h,'rotation_euler',lambda t:(0,IR0+.13*ss(P0-.9,P0-.2,t)*(1-ss(P0-.2,P0+.15,t)),0),n)      # the eye tightens, as if it were about to speak
    key(M['violet'].inputs[1],'default_value',lambda t:16+9*ss(P0-.1,P0+.1,t)-5*ss(P0+.1,P0+1.2,t),n); key(M['tick'].inputs[1],'default_value',lambda t:3.2,n)
    bl=next(x for x in bpy.data.materials['blade'].node_tree.nodes if x.type=='BSDF_PRINCIPLED'); dk=lambda t:ss(P0-.85,P0-.05,t); [key(bl.inputs['Base Color'],'default_value',lambda t:tuple(lerp(c,.012,dk(t)) for c in(.34,.33,.37))+(1,),n),key(bl.inputs['Roughness'],'default_value',lambda t:lerp(.22,.55,dk(t)),n)]      # the eye goes dark behind it, so the figure stands alone
    nu,ne=emis('price',(1,.985,1),0,False); tx=text3d('q','$4.99',1.92,nu,loc=(0,-.62,.02),font='Archivo-disp',extrude=.02)
    on=lambda t:ss(P0,P0+.16,t)*(1 if not P0+.20<t<P0+.25 else .35); key(ne.inputs[1],'default_value',lambda t:2.7*on(t),n); key(tx,'location',lambda t:(0,-.62 if t>=P0-.02 else 9,.02),n)
    a=area('pl',(0,-.9,0),(0,0,0),(2.6,1.2),0,(.90,.86,1)); a.visible_camera=False; key(a.data,'energy',lambda t:9*on(t),n)
    for o in bpy.data.objects:
        if o.name.startswith('sweep3'): o.animation_data_clear(); key(o,'location',lambda t:(lerp(-7,8,ss(-.3,3.0,t)),-5,4.5),n); key(o.data,'energy',lambda t:800-250*ss(2.4,3.4,t),n)
    ZF=-2.92
    def cam(t):
        e=1-(1-clamp((t-1.55)/1.9))**3.2 if t>1.55 else 0.; e=ss(1.35,3.35,t)**.85; d=t/6.8
        return dict(loc=(lerp(3.5-.55*t,1.3,e),lerp(-5.4,-16.6+1.2*d,e),lerp(ZF+.34+.10*t,-1.05,e)),look=(lerp(.55-.20*t,3.25,e),0,lerp(1.25,-.10,e)),lens=lerp(21,32,e),fstop=2.4,focus=lerp(5.2,15.6,e),roll=.06*(1-e))
    camera(cam,n)
# ---------- the cut: near enough to fill the picture, one clean sheet of light, the number in the film's own letters ----------
_s8=SHOTS['s8'][0]
@shot(168,13)
def s8(n):
    c0,t0_,l0=shots.camera,shots.text3d,shots.laserplane; d=_s8.__closure__
    def tx(name,s,size,m,**k):
        k['font']='Archivo-disp'; return t0_(name,s,1.34 if s=='$59.99' else 1.22,m,**k)
    def lp(size,st,axis='x'):
        o,sv,w=l0(30,st); nt=o.data.materials[0].node_tree; nz=next(x for x in nt.nodes if x.type=='TEX_NOISE'); nz.inputs['Scale'].default_value=.16; nz.inputs['Detail'].default_value=2; nz.inputs['Distortion'].default_value=.3
        r=next(x for x in nt.nodes if x.type=='MAP_RANGE' and x.inputs['Value'].is_linked and x.inputs['Value'].links[0].from_node==nz); r.inputs['From Min'].default_value=.05; r.inputs['From Max'].default_value=.95; r.inputs['To Min'].default_value=.02; r.inputs['To Max'].default_value=.075
        f=next(x for x in nt.nodes if x.type=='MAP_RANGE' and x is not r); f.interpolation_type='SMOOTHERSTEP'; f.inputs['From Min'].default_value=11.; f.inputs['From Max'].default_value=0.; return o,sv,w
    shots.camera=lambda fn,n:None; shots.text3d=tx; shots.laserplane=lp
    try: _s8(n)
    finally: shots.camera,shots.text3d,shots.laserplane=c0,t0_,l0
    for o in list(bpy.data.objects):
        if o.name.split('.')[0] in('her','figure','shadow','slit'): bpy.data.objects.remove(o)
    T0=2.35; area('face',(-5.5,-9,9),(0,-1.2,7.2),(1.2,7),150,(.95,.94,1),spread=70)
    def cam(t):
        e=ss(T0+.55,5.4,t); d=ss(-1.2,T0+.6,t); k=.05*math.exp(-max(0,t-T0)*7)*math.sin(70*(t-T0)) if t>T0 else 0
        return dict(loc=(lerp(2.5-.5*d,1.0,e),lerp(-20.5+1.7*d,-13.2+.5*(t-5.4)/1.6*(-1),e),lerp(1.5,2.3,e)+k),look=(lerp(.15,1.75,e),0,lerp(7.05,4.25,e)+k),lens=lerp(28,29,e))
    camera(cam,n)
# ---------- the night feed: seven posts now, so the thumb can run past the right one and come back to it ----------
NP_=7; FLK=[(.42,1.,.42),(.88,1.,.40),(1.26,1.,.38),(1.58,1.,.40),(2.00,1.36,.62),(2.80,-.36,.50)]
def feedpos(t): return sum(a*(1-(1-clamp((t-f)/d))**3.4) for f,a,d in FLK)
_s0=SHOTS['s0'][0]; OUT=9.54
@shot(262,10)
def s0(n):
    k0=shots4.feedpos; shots4.feedpos=feedpos; cm=shots4.camera; got={}
    shots4.camera=lambda fn,n:got.setdefault('f',fn)
    try: _s0(n)
    finally: shots4.feedpos=k0; shots4.camera=cm
    nt=bpy.data.materials['screen'].node_tree; nt.nodes; i=next(x for x in nt.nodes if x.type=='TEX_IMAGE'); i.image=bpy.data.images.load(f'{S}/tex/feed7.png'); mp=next(x for x in nt.nodes if x.type=='MAPPING')
    s=list(mp.inputs['Scale'].default_value); mp.inputs['Scale'].default_value=(s[0],s[1]*6/NP_,1)
    for f in range(-1,n+2): mp.inputs['Location'].default_value[1]=1-(.5+feedpos(f/FPS))/NP_; mp.inputs['Location'].keyframe_insert('default_value',index=1,frame=f)
    f0=got['f']
    def cam(t): return f0(t+(9.92-OUT)*ss(3.0,OUT,t))                   # the same move, closed up: it never stands still
    camera(cam,n)
def amphora(h=2.2):
    """what the first merchants shipped in: wheel-thrown clay, two handles, the marks of the fingers still on it"""
    m,nt,p=mat('clay',color=(.42,.17,.075),rough=.82); N=nt.nodes; L=nt.links; tc=N.new('ShaderNodeTexCoord')
    def nz(sc,dt,ds=0,st=(1,1,1)):
        mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=st; L.new(tc.outputs['Object'],mp.inputs[0]); z=N.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value=sc; z.inputs['Detail'].default_value=dt; z.inputs['Distortion'].default_value=ds; L.new(mp.outputs[0],z.inputs['Vector']); return z.outputs[0]
    big,fine,ring=nz(1.7,8,.6),nz(26,6),nz(9,2,0,(.05,2.2,.05)); cr=N.new('ShaderNodeValToRGB'); el=cr.color_ramp.elements; el[0].position,el[1].position=.34,.70; el[0].color=(.15,.055,.026,1); el[1].color=(.58,.30,.155,1); e=el.new(.52); e.color=(.40,.155,.066,1); L.new(big,cr.inputs[0]); L.new(cr.outputs[0],p.inputs['Base Color'])
    def add(a,b,k):
        q=N.new('ShaderNodeMath'); q.operation='MULTIPLY_ADD'; L.new(a,q.inputs[0]); q.inputs[1].default_value=k; (L.new(b,q.inputs[2]) if b else None); return q.outputs[0]
    bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.55; bp.inputs['Distance'].default_value=.05; L.new(add(fine,add(ring,add(big,None,.5),.9),.35),bp.inputs['Height']); L.new(bp.outputs[0],p.inputs['Normal'])
    R=[(0,.02),(.13,.02),(.17,.06),(.15,.11),(.24,.22),(.45,.52),(.60,.86),(.655,1.15),(.62,1.40),(.48,1.62),(.30,1.76),(.20,1.86),(.175,2.00),(.18,2.14),(.25,2.17),(.265,2.22),(.24,2.26),(.16,2.24),(.13,2.0)]
    from numpy import interp,linspace
    T_=linspace(0,len(R)-1,120); P=[]                                              # a smooth curve through the profile
    for t in T_:
        i=min(int(t),len(R)-2); u=t-i; a,b,c,d=[R[min(max(j,0),len(R)-1)] for j in(i-1,i,i+1,i+2)]; P.append(tuple(max(.001 if k==0 else 0,.5*((2*b[k])+(c[k]-a[k])*u+(2*a[k]-5*b[k]+4*c[k]-d[k])*u*u+(3*b[k]-a[k]-3*c[k]+d[k])*u**3)) for k in(0,1)))
    o=lathe('amphora',P,m,128,closed=False); o.rotation_euler=(math.pi/2,0,0); O=[o]
    for sd in(-1,1):
        c=bpy.data.curves.new('handle','CURVE'); c.dimensions='3D'; c.bevel_depth=.052; c.bevel_resolution=6; c.resolution_u=24; q=c.splines.new('NURBS'); H=[(.17,2.02),(.30,2.12),(.50,2.06),(.56,1.86),(.52,1.64),(.47,1.56),(.44,1.56)]; q.points.add(len(H)-1); q.use_endpoint_u=True; q.order_u=4
        for i,(x,z) in enumerate(H): q.points[i].co=(sd*x,0,z,1)
        c.materials.append(m); u=bpy.data.objects.new('handle',c); link(u); O.append(u)
    en=bpy.data.objects.new('am',None); link(en); [setattr(x,'parent',en) for x in O]; k=h/2.26; en.scale=(k,)*3; return en,O,h
# ---------- before all this: five thousand years of selling, in one turn of the camera. The place is the same; only the century changes ----------
from goods import goods as _g
AGES=[('amphora',2.15,0,(1,.46,.16),0,30),('treasure_chest',1.42,-30,(1,.58,.22),30,54),('CashRegister_01',1.36,-32,(1,.74,.42),54,73),('classic_laptop',1.30,-34,(.50,.74,1),73,88),('phone',1.5,0,(.46,.36,1),88,999)]   # the frames each one holds: 30, 24, 19, 15, and then ours
@shot(120,12)
def sH(n):
    sc=reset(); sc.world.mist_settings.start=6; sc.world.mist_settings.depth=40
    w,nt,p=mat('water3',color=(.004,.004,.006),metal=0,rough=.05,spec=.9); nz=nt.nodes.new('ShaderNodeTexNoise'); nz.noise_dimensions='4D'; nz.inputs['Scale'].default_value=.9; nz.inputs['Detail'].default_value=4; tc=nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'],nz.inputs['Vector'])
    bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.09; bp.inputs['Distance'].default_value=.10; nt.links.new(nz.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],p.inputs['Normal']); key(nz.inputs['W'],'default_value',lambda t:.3*t,n)
    meshobj('sea',[(-60,-40,0),(60,-40,0),(60,90,0),(-60,90,0)],[(0,1,2,3)],w)
    gold,_,_=mat('coin',color=(.95,.62,.22),metal=1,rough=.20); r_=random.Random(3)
    def only(o,a,b):
        for f in range(-1,n+2): o.hide_render=not a<=f<b; o.keyframe_insert('hide_render',frame=f)
    # the light behind, which takes the colour of each age
    hz,hn,_=mat('haze',color=(.15,.15,.17),rough=1.); box('wall',(90,.2,40),(0,15,12),hz)
    at=lambda t:next(i for i,a in enumerate(AGES) if a[4]<=max(0,t*FPS)+.01<a[5])
    for i,(k,r,tn,col,a,b) in enumerate(AGES):
        on=lambda t,i=i,a=a:(at(t)==i)*(1+1.5*math.exp(-max(0,t-a/FPS)*13)*(i>0))*(ss(-.05,.9,t) if i==0 else 1)
        if k=='phone':
            m=bpy.data.materials.new('scr'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); N=nt.nodes; L=nt.links; tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1/SW,SY,1); mp.inputs['Location'].default_value=(.5,.5,0); L.new(tc.outputs['Object'],mp.inputs[0])
            im=N.new('ShaderNodeTexImage'); im.image=bpy.data.images.load(f'{S}/tex/post.png'); im.extension='EXTEND'; L.new(mp.outputs[0],im.inputs[0]); e=N.new('ShaderNodeEmission'); L.new(im.outputs[0],e.inputs[0]); o=N.new('ShaderNodeOutputMaterial'); L.new(e.outputs[0],o.inputs[0]); key(e.inputs[1],'default_value',lambda t:1.35*(1-ss(4.62,4.74,t)),n)
            en=bpy.data.objects.new('ph',None); link(en); Q=smartphone(m,'status0.png')
            for q in Q: q.parent=en; only(q,a,112 if q.name.startswith(('bars','home')) else b)
            en.scale=(.635,)*3; en.location=(0,0,PH*.3175+.03); en.rotation_euler=(-.06,0,.10); top=PH*.635
        elif k=='amphora':
            en,obs,top=amphora(r); en.rotation_euler=(.0,.035,-.30); en.location.z=-.02; [only(o,a,b) for o in obs]
        else:
            en,obs=_g(k,r,tn); bpy.context.view_layer.update(); V=[(o.matrix_world@v.co) for o in obs for v in o.data.vertices]; en.location=(0,0,-min(v.z for v in V)-.01); top=max(v.z for v in V)-min(v.z for v in V); [only(o,a,b) for o in obs]; print('AGE',k,round(top,2),round(max(v.x for v in V)-min(v.x for v in V),2))
        if k=='classic_laptop':
            bpy.context.view_layer.update()
            def hit(zx,zz):
                best=None
                for o in obs:
                    iv=o.matrix_world.inverted(); ok,p,nr,_=o.ray_cast(iv@Vector((zx,-6,zz)),(iv.to_3x3()@Vector((0,1,0))).normalized())
                    if ok:
                        q=o.matrix_world@p
                        if best is None or q.y<best[0].y: best=(q,(o.matrix_world.to_3x3()@nr).normalized())
                return best
            c,nr=hit(.18,1.16); rt=Vector((0,0,1)).cross(nr).normalized(); up=nr.cross(rt).normalized(); rt=rt if rt.x>0 else -rt; w=h=None
            def edge(d):                                                            # out from the middle until the glass ends
                u=0
                while u<1.2:
                    q=c+d*u; a_=hit(q.x,q.z)
                    if a_ is None or abs((a_[0]-q).dot(nr))>.006: break
                    u+=.004
                return u
            l_,r__,t_,b_=edge(-rt),edge(rt),edge(up),edge(-up); print('SCREEN',[round(float(v),3) for v in(*c,*nr,l_,r__,t_,b_)])
            em=bpy.data.materials.new('crt'); em.use_nodes=True; nt=em.node_tree; nt.nodes.clear(); it=nt.nodes.new('ShaderNodeTexImage'); it.image=bpy.data.images.load(f'{S}/tex/web95.png'); e=nt.nodes.new('ShaderNodeEmission'); e.inputs[1].default_value=1.15; o_=nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(it.outputs[0],e.inputs[0]); nt.links.new(e.outputs[0],o_.inputs[0])
            me=bpy.data.meshes.new('crt'); z=.012; P=[c+nr*.006+rt*x_+up*y_ for x_,y_ in((-l_+z,-b_+z),(r__-z,-b_+z),(r__-z,t_-z),(-l_+z,t_-z))]; me.from_pydata([tuple(q) for q in P],[],[(0,1,2,3)]); uv=me.uv_layers.new(); [setattr(uv.data[a_],'uv',q) for a_,q in enumerate(((0,0),(1,0),(1,1),(0,1)))]; me.materials.append(em); q=bpy.data.objects.new('crt',me); link(q); only(q,a,b)
        if k=='treasure_chest':                                                     # what spilled out of it
            for j in range(230):
                q=r_.uniform(0,6.28); d=abs(r_.gauss(0,1))*1.1+.8; cx,cy=d*math.cos(q)*1.25,-.5+d*math.sin(q)*.9
                if abs(cx)<1.25 and -.75<cy<1: continue
                R_=r_.uniform(.085,.115); c=lathe('coin',[(.001,-.011),(R_*.80,-.011),(R_*.84,-.016),(R_,-.014),(R_,.014),(R_*.84,.016),(R_*.80,.011),(.001,.011)],gold,40,closed=False); c.location=(cx,cy,.018+.03*r_.random()); c.rotation_euler=(math.pi/2+r_.gauss(0,.12),r_.gauss(0,.10),r_.uniform(0,6)); only(c,a,b)
        c2=tuple(.5*c+.5 for c in col); q=(1.,.8,.62,.44,.14)[i]
        k1=area(f'k{i}',(-3.4,-2.6,top+1.9),(0,0,top*.5),(.8,2.8),0,c2,spread=110); key(k1.data,'energy',lambda t,on=on,q=q:420*q*on(t),n)
        k2=area(f'r{i}',(2.7,2.3,top*.9),(0,0,top*.5),(.45,3.4),0,col); k2.visible_glossy=i==4; key(k2.data,'energy',lambda t,on=on,q=q:900*max(q,.5)*on(t),n)
        k3=area(f'l{i}',(-2.9,2.5,top*.9),(0,0,top*.5),(.35,3.4),0,col); k3.visible_glossy=i==4; key(k3.data,'energy',lambda t,on=on,q=q:520*max(q,.5)*on(t),n)
        if k=='phone':                                                              # a light only the phone can see: it draws the edge of the metal and leaves the water black
            lc=bpy.data.collections.new('phonelit'); [lc.objects.link(q_) for q_ in Q]
            for L_ in(k1,k2,k3): L_.light_linking.receiver_collection=lc
        g=area(f'b{i}',(0,9,-.4),(0,15,3.2),(5,3),0,col,spread=150); g.visible_glossy=False; key(g.data,'energy',lambda t,on=on:1500*on(t)*(1-.75*ss(4.6,4.75,t)),n)
    dust(600,(-7,-2.5,0),(7,7,6),n)
    only(next(o for o in bpy.data.objects if o.name.startswith('dust')),-9,88)      # against the lit wall of the last age it is dark, and reads as dirt
    def cam(t):
        u=t/5; a=lerp(-.46,.30,u-.10*math.sin(2*math.pi*u)/2); d=lerp(8.3,6.3,u); return dict(loc=(d*math.sin(a),-d*math.cos(a),lerp(.62,1.35,u)),look=(0,0,lerp(1.02,1.02,u)),lens=42,fstop=1.6,focus=d-.3)
    camera(cam,n)
_s6=SHOTS['s6'][0]
def _shot(k,r=1.,turn=None):
    """the advert from the night before, as a screenshot: a thin sheet with a cut edge"""
    if k!='screenshot': return _th(k,r,turn)
    m=bpy.data.materials.new('sht'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); N=nt.nodes; L=nt.links; W_,H_=1.14*r,1.14*r*1902/852; tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1/W_,1/H_,1); mp.inputs['Location'].default_value=(.5,.5,0); L.new(tc.outputs['Object'],mp.inputs[0])
    im=N.new('ShaderNodeTexImage'); im.image=bpy.data.images.load(f'{S}/tex/shot.png'); im.extension='EXTEND'; L.new(mp.outputs[0],im.inputs[0]); e=N.new('ShaderNodeEmission'); e.inputs[1].default_value=1.25; L.new(im.outputs[0],e.inputs[0]); o=N.new('ShaderNodeOutputMaterial'); L.new(e.outputs[0],o.inputs[0])
    ed,_,_=mat('shte',color=(.75,.72,.80),metal=1,rough=.18); E=bpy.data.objects.new('sh',None); link(E); O=[plate('she',W_+.022,H_+.022,.101,-.016,.016,ed,.006),plate('sh_',W_,H_,.09,-.0185,-.0165,m)]
    for q in O: q.parent=E
    return E,O
_th=shots2.thing; shots2.thing=_shot; shots2.SCAN[4]=('screenshot',.78,-2.05)
@shot(96,14)
def s6(n): _s6(n); bpy.context.scene.cycles.transparent_max_bounces=96      # what has been scanned away is many clear skins deep

import shots3; _s14,_n14,_k14=SHOTS['s14']
@shot(170,12)
def s14(n):
    import shots3; c0=shots3.camera
    def c_(fn,n): return c0(lambda t:dict(fn(t),shift=-.044 if t>=4.7 else 0.),n)
    shots3.camera=c_
    try: return _s14(n)
    finally: shots3.camera=c0
