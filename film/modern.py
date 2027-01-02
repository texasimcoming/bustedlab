"""Products people buy now, our own generic models (no maker's shape or mark): headphones, tumbler, watch, earbuds, perfume, blender, trainer light."""
from lib import *
def _pm(n,**k): return mat(n,**k)[0]
def tube(name,pts,r,m,seg=24,cyc=False):
    c=bpy.data.curves.new(name,'CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=8; c.resolution_u=16; s=c.splines.new('NURBS'); s.points.add(len(pts)-1)
    for p,q in zip(s.points,pts): p.co=(*q,1)
    s.use_endpoint_u=True; s.order_u=4; s.use_cyclic_u=cyc; o=bpy.data.objects.new(name,c); link(o); c.materials.append(m); return o
def rbox(name,size,rad,m,loc=(0,0,0),rot=(0,0,0),seg=12):
    """a box with round corners seen from the front (XZ) and a softer edge"""
    x,y,z=size; o=box(name,size,loc,m,0,rot); bv=o.modifiers.new('b','BEVEL'); bv.width=rad; bv.segments=seg; bv.limit_method='ANGLE'
    for p in o.data.polygons: p.use_smooth=True
    return o
def slab(name,w,h,d,r,m,edge=.02,loc=(0,0,0)):
    """a rounded rectangle, d thick along Y, with a fine edge"""
    v=[];n=12
    for cx,cz,a0 in((w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)):
        for i in range(n+1): a=math.radians(a0+90*i/n); v.append((cx+r*math.cos(a),cz+r*math.sin(a)))
    N=len(v); V=[(x,-d/2,z) for x,z in v]+[(x,d/2,z) for x,z in v]; F=[tuple(range(N)),tuple(range(2*N-1,N-1,-1))]+[(i,i+N,(i+1)%N+N,(i+1)%N) for i in range(N)]
    o=meshobj(name,V,F,m); b=o.modifiers.new('b','BEVEL'); b.width=edge; b.segments=5; b.limit_method='ANGLE'; b.angle_limit=math.radians(50); o.location=loc
    for p in o.data.polygons: p.use_smooth=True
    return o
def headphones():
    sh=_pm('hp_shell',color=(.78,.76,.72),rough=.34,coat=.25,coat_rough=.2); cu=_pm('hp_cush',color=(.055,.05,.05),rough=.75); al=_pm('hp_al',color=(.80,.76,.70),metal=1,rough=.2); O=[]
    for s in(-1,1):
        g=bpy.data.objects.new('cup',None); link(g); g.location=(s*.80,0,-.30); g.rotation_euler=(0,0,s*math.pi/2); g.scale=(.86,1,1.08); O.append(g)     # the lathe turns about Y: outward is -Y
        for o in (lathe('c1',[(.001,-.30),(.30,-.295),(.44,-.26),(.52,-.19),(.55,-.09),(.55,-.03),(.52,.0),(.001,.0)],sh,120,closed=False,smooth_angle=60),lathe('c2',ringprof(.36,.385,-.285,-.262,.004),al,120),
                  lathe('c3',[(.26+.145*(1+math.cos(a))-.02,.10+.115*math.sin(a)) for a in np.linspace(0,2*math.pi,24,endpoint=False)],cu,96,smooth_angle=80),lathe('c4',[(.001,.05),(.30,.05)],cu,64,closed=False)): o.parent=g; O.append(o)
        O.append(tube('arm',[(s*.93,0,-.28),(s*.98,0,.0),(s*.965,0,.30),(s*.92,0,.52)],.030,al))
    P=[(.93*math.cos(a),0,.46+.78*math.sin(a)) for a in np.linspace(-.02,math.pi+.02,15)]
    b=tube('band',P,.045,sh); b.scale=(1,2.5,1); O.append(b); P=[(.865*math.cos(a),0,.46+.715*math.sin(a)) for a in np.linspace(.55,math.pi-.55,11)]; b=tube('pad',P,.055,cu); b.scale=(1,2.2,1); O.append(b); return O
def tumbler():
    p,_n,_p=mat('tb_coat',color=(.30,.034,.075),rough=.50,coat=.30,coat_rough=.22); _N=_n.nodes; _L=_n.links; _z=_N.new('ShaderNodeTexNoise'); _z.inputs['Scale'].default_value=95; _z.inputs['Detail'].default_value=3; _t=_N.new('ShaderNodeTexCoord'); _L.new(_t.outputs['Object'],_z.inputs['Vector']); _b=_N.new('ShaderNodeBump'); _b.inputs['Strength'].default_value=.38; _b.inputs['Distance'].default_value=.012; _L.new(_z.outputs[0],_b.inputs['Height']); _L.new(_b.outputs[0],_p.inputs['Normal']); _r=_N.new('ShaderNodeMapRange'); _r.inputs['To Min'].default_value=.36; _r.inputs['To Max'].default_value=.70; _L.new(_z.outputs[0],_r.inputs['Value']); _L.new(_r.outputs[0],_p.inputs['Roughness']); _p.inputs['Sheen Weight'].default_value=.10; st=_pm('tb_steel',color=(.82,.81,.80),metal=1,rough=.16); li,_,lp=mat('tb_lid',color=(.92,.90,.92),rough=.05,trans=.85,ior=1.45); wh=_pm('tb_straw',color=(.95,.9,.88),rough=.25); O=[]
    def up(o): o.rotation_euler=(math.pi/2,0,0); return o
    O.append(up(lathe('body',[(.001,-1.12),(.33,-1.12),(.355,-1.09),(.36,-1.02),(.375,-.62),(.40,-.48),(.50,-.40),(.52,-.36),(.56,.66),(.56,.70),(.53,.70),(.001,.70)],p,160,closed=False,smooth_angle=50)))
    O.append(up(lathe('foot',ringprof(.25,.352,-1.135,-1.10,.008),st,120))); O.append(up(lathe('rim',ringprof(.50,.572,.695,.76,.012),st,160))); O.append(up(lathe('lid',[(.001,.80),(.50,.80),(.53,.78),(.53,.72),(.001,.72)],li,120,closed=False)))
    O.append(tube('straw',[(.12,0,.6),(.12,0,1.0),(.14,0,1.42)],.052,wh)); h=tube('handle',[(.50,0,.50),(.74,0,.52),(.97,0,.42),(.99,0,.10),(.95,0,-.20),(.74,0,-.30),(.48,0,-.27)],.062,p); h.scale=(1,1.5,1); O.append(h); return O
def watch():
    al=_pm('w_al',color=(.36,.36,.39),metal=1,rough=.16); gl=_pm('w_gl',color=(.003,.003,.004),rough=.03,coat=1,coat_rough=.02); st=_pm('w_strap',color=(.012,.012,.016),rough=.52); O=[slab('case',1.02,1.22,.26,.30,al,.07),slab('glass',.95,1.15,.05,.27,gl,.02,(0,-.125,0))]
    m,_=emis('w_a',(.42,.26,1.),4.); O.append(tube('arc',[(.36*math.sin(a),-.156,.36*math.cos(a)-.02) for a in np.linspace(-2.2,1.1,40)],.020,m)); m,_=emis('w_b',(.10,.09,.16),1.); O.append(tube('arc2',[(.36*math.sin(a),-.155,.36*math.cos(a)-.02) for a in np.linspace(1.2,2.2,16)],.020,m))
    m,_=emis('w_t',(1,1,1),3); O.append(text3d('wt','10',.27,m,'Archivo-disp',.002,(0,-.156,.10))); O.append(text3d('wt','09',.27,m,'Archivo-disp',.002,(0,-.156,-.14))); k=box('crown',(.09,.10,.17),(.54,0,.22),al,.03); O.append(k)
    for s in(-1,1):
        P=[(0,.02+.0*i,s*.56) for i in range(1)]; V=[];F=[];n=26
        for i in range(n+1):
            a=i/n; y=.02+1.15*(a**1.8); z=s*(.55+.95*math.sin(a*1.75)*(1-.25*a)); w=.41-.07*a
            for q,e in((-w,0),(w,0),(w,.075),(-w,.075)): V.append((q,y+e,z+s*e*.55*a))
        for i in range(n):
            for j in range(4): F.append((4*i+j,4*i+(j+1)%4,4*i+4+(j+1)%4,4*i+4+j))
        F.append((4*n,4*n+1,4*n+2,4*n+3)); o=meshobj('strap',V,F,st); b=o.modifiers.new('b','BEVEL'); b.width=.022; b.segments=4; b.limit_method='ANGLE'; O.append(o)
        for p in o.data.polygons: p.use_smooth=True
    return O
def earbuds():
    w=_pm('e_w',color=(.86,.86,.88),rough=.07,coat=.6,coat_rough=.03); d=_pm('e_d',color=(.02,.02,.024),rough=.5); g,_=emis('e_g',(.1,1.,.35),6); O=[slab('e1',1.36,.74,.62,.30,w,.13,(0,0,-.36))]; l=slab('e2',1.36,.44,.62,.21,w,.13,(0,.52,.42)); l.rotation_euler=(-1.05,0,0); O.append(l); O.append(slab('e3',1.18,.10,.46,.045,d,.02,(0,0,.02))); O.append(box('led',(.05,.02,.05),(0,-.315,-.22),g,.012))
    for s in(-1,1):
        O.append(tube('stem',[(s*.30,-.02,.0),(s*.30,-.02,.22),(s*.29,-.03,.42)],.072,w)); b=lathe('bud',[(.001,-.17),(.08,-.16),(.145,-.10),(.165,0),(.14,.10),(.07,.155),(.001,.165)],w,64,closed=False,smooth_angle=80); b.location=(s*.25,-.06,.50); b.rotation_euler=(0,0,s*.7); O.append(b); t=lathe('tip',[(.001,-.23),(.055,-.23),(.088,-.19),(.075,-.12),(.001,-.12)],d,48,closed=False,smooth_angle=80); t.location=(s*.25,-.06,.50); t.rotation_euler=(0,0,s*.7); O.append(t)
    return O
def perfume():
    g,_,_=mat('p_g',color=(1,.93,.90),rough=.0,trans=1.,ior=1.48); q,_,_=mat('p_q',color=(1.,.60,.42),rough=.0,trans=1.,ior=1.34); c=_pm('p_c',color=(.92,.66,.34),metal=1,rough=.12); k=_pm('p_k',color=(.01,.01,.012),rough=.15,coat=.6)
    O=[slab('p1',1.10,1.34,.52,.16,g,.05,(0,0,-.32)),slab('p2',.94,.98,.36,.10,q,.04,(0,0,-.42))]; up=lambda o:(setattr(o,'rotation_euler',(math.pi/2,0,0)),o)[1]
    O.append(up(lathe('p3',ringprof(.02,.17,.36,.50,.01),c,96))); O.append(slab('p4',.46,.52,.44,.05,k,.03,(0,0,.77))); O.append(box('p5',(.44,.012,.20),(0,-.268,-.25),c,.004)); return O
def blender():
    g,_,_=mat('b_g',color=(1,1,1),rough=.0,trans=1.,ior=1.47); b=_pm('b_b',color=(.30,.62,.52),rough=.3,coat=.4); w=_pm('b_w',color=(.88,.88,.88),rough=.3); s=_pm('b_s',color=(.8,.8,.82),metal=1,rough=.14); l,_=emis('b_l',(.5,1.,.85),7); f=_pm('b_f',color=(.75,.06,.12),rough=.35,coat=.6); O=[]; up=lambda o:(setattr(o,'rotation_euler',(math.pi/2,0,0)),o)[1]
    O.append(up(lathe('b1',[(.001,-1.15),(.42,-1.15),(.46,-1.10),(.47,-.30),(.45,-.26),(.001,-.26)],b,140,closed=False))); O.append(up(lathe('b2',ringprof(.40,.482,-.30,-.20,.012),w,140)))
    O.append(up(lathe('b3',[(.43,-.20),(.46,-.10),(.47,.80),(.44,.80),(.43,-.06),(.40,-.18)],g,140))); O.append(up(lathe('b4',[(.001,.98),(.40,.98),(.47,.93),(.49,.80),(.001,.80)],b,140,closed=False))); h=tube('b5',[(-.30,0,.95),(-.27,0,1.18),(0,0,1.25),(.27,0,1.18),(.30,0,.95)],.042,w); O.append(h)
    o=lathe('b6',ringprof(.10,.125,-.475,-.455,.004),l,64); o.location=(0,0,-.70); O.append(o); rnd=random.Random(3)
    for i in range(9):
        o=lathe('fr',[(.001,-.13),(.09,-.10),(.13,0),(.10,.09),(.001,.13)],f if i%3 else w,32,closed=False,smooth_angle=80); o.location=(rnd.uniform(-.24,.24),rnd.uniform(-.24,.24),.02+.075*i); o.rotation_euler=[rnd.uniform(0,3) for _ in range(3)]; O.append(o)
    for i in range(4): o=box('bl',(.26,.05,.012),(.09*math.cos(i*1.57),.09*math.sin(i*1.57),-.08),s,.003,(.0,-.5,i*1.57)); O.append(o)
    return O
MOD=dict(headphones=(headphones,28,0,.98),tumbler=(tumbler,-22,0,1),smartwatch=(watch,-32,0,1.0),earbuds=(earbuds,24,8,.92),perfume=(perfume,-24,0,.95),blender=(blender,-20,0,1.02))
def modern(name,r=1.,turn=None):
    fn,a,b,k=MOD[name]; a=a if turn is None else turn; O=fn(); bpy.context.view_layer.update(); e=bpy.data.objects.new(name+'_e',None); link(e); dg=bpy.context.evaluated_depsgraph_get(); P=[]
    for o in O:
        if o.type=='EMPTY': continue
        ev=o.evaluated_get(dg); q=ev.to_mesh(); mw=ev.matrix_world.copy(); P+=[mw@v.co for v in q.vertices]; ev.to_mesh_clear()
    P=np.array(P); lo,hi=P.min(0),P.max(0); c=(lo+hi)/2; s=min(2*r*k/max(hi-lo),2.5*r*k/np.linalg.norm(hi-lo)); T=Matrix.Rotation(math.radians(b),4,'X')@Matrix.Rotation(math.radians(a),4,'Z')@Matrix.Scale(s,4)@Matrix.Translation(-Vector(c))
    for o in O:
        if o.parent: continue
        mw=T@o.matrix_world; o.parent=e; o.matrix_world=mw
    return e,O
if __name__=='__main__':
    from goods import studio
    for k in list(MOD)[int(sys.argv[1])::int(sys.argv[2])]:
        sc=reset(); sc.render.resolution_x,sc.render.resolution_y=1024,768; modern(k,1.32); studio(); camera(lambda t:dict(loc=(0,-9.2,.9),look=(0,0,-.02),lens=88),1); run(1,None,f'{S}/tex/g_{k}',scale=int(sys.argv[3]),samples=int(sys.argv[4]))
