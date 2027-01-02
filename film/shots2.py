"""The scenes of the recut: the eyes, the things we buy, the scan that changes product, the market, the proof, the words."""
import shots; from shots import *; import goods as G_, modern as M_
from goods import goods; from modern import modern
G_.DROP.update(Camera_01=lambda o,p:'strap' not in o.name,football=lambda o,p:'inflated' in o.name,vintage_suitcase=lambda o,p:'_01_' in o.name,portable_cassette_player=lambda o,p:'casette' not in o.name)
G_.G.update(digital_wrist_watch=(0,78,1),vintage_pocket_watch=(-10,0,.95),portable_cassette_player=(-24,8,1),fishermans_hat=(-20,18,1),gamepad=(0,62,1.5))
def thing(k,r=1.,turn=None): return modern(k,r,turn) if k in M_.MOD else goods(k,r,turn)

# ---------- every eye ----------
def eye():
    """one watching eye, r 1, looking along -Y; its back carries the other light"""
    k,_,_=mat('e_body',color=(.020,.019,.026),metal=.3,rough=.26,coat=.7,coat_rough=.07); st,_,_=mat('e_steel',color=(.60,.58,.66),metal=1,rough=.17); dk,_,_=mat('e_dark',color=(.004,.004,.006),rough=.5); gl,_,_=mat('e_glass',color=(.010,.003,.008),rough=.03,coat=1,coat_rough=.015,spec=.8)
    rd,_=emis('e_red',RED,4.2); hot,_=emis('e_hot',(1.,.16,.10),9); vi,_=emis('e_vio',(.40,.24,1.),5.5); wh,_=emis('e_white',(.80,.74,1.),4.5)
    a=np.linspace(-.93,.93,40); body=[(max(.001,math.sqrt(max(0,1-y*y))) if y>-.80 else .60,y) for y in a if y>-.80]
    O=[lathe('eb',[(.001,-.62),(.58,-.62),(.60,-.80)]+body+[(.001,1.0)],k,96,closed=False,smooth_angle=40),lathe('e1',ringprof(.555,.665,-.90,-.72,.018),st,128),lathe('e2',ringprof(.44,.55,-.84,-.62,.012),dk,96),lathe('e3',ringprof(.485,.507,-.853,-.835,.003),rd,128),
       lathe('e4',ringprof(.37,.44,-.80,-.62,.012),st,96),lathe('e5',[(.44*q/14,-.77-.13*(1-(q/14)**2)) for q in range(15)][1:],gl,96,closed=False,smooth_angle=80),lathe('e6',ringprof(.17,.20,-.915,-.895,.003),rd,96),lathe('e7',[(.001,-.925),(.055,-.922),(.075,-.900)],hot,48,closed=False),
       lathe('e8',ringprof(.60,.635,.775,.80,.004),vi,128),lathe('e9',ringprof(.20,.225,.976,.99,.003),wh,96),lathe('ea',ringprof(.63,.70,.70,.765,.01),st,128)]
    v=[];f=[]
    for i in range(48):
        t=2*math.pi*i/48; b=len(v)
        for r in(.675,.712):
            for q in(-.016,.016):
                for y in(-.80,-.70): v.append((r*math.cos(t)-q*math.sin(t),y,r*math.sin(t)+q*math.cos(t)))
        f+=[tuple(b+x for x in q) for q in((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3))]
    O.append(meshobj('ek',v,f,st)); bpy.context.view_layer.update()
    dg=bpy.context.evaluated_depsgraph_get(); bpy.ops.object.select_all(action='DESELECT')
    for o in O: o.select_set(True)
    bpy.context.view_layer.objects.active=O[0]; bpy.ops.object.join(); return O[0]
fn0=shots.SHOTS['s0'][0]
TURN=4.15
@shot(186,12)
def s13(n):
    """every shop you open is looking back at you; then they are turned round"""
    sc=reset(); sc.world.mist_settings.start=8; sc.world.mist_settings.depth=60; rnd=random.Random(5)
    fl=pbr('floor','concrete_floor_worn_001',.22,(.05,.45),(.10,.097,.12),1,puddle=True); box('floor',(120,120,.2),(0,20,-.1),fl); figure((0,0,0),0)
    e0=eye(); C=np.array([0,0,3.2]); P=[]
    # an amphitheatre: rows on the inside of a dome, all facing the one who stands in the middle
    HE=10.6; H=None
    for j in range(15):
        el=math.radians(HE+5.35*(j-1)); R=19.5+(.0,.55,-.35)[j%3]; m=int(2*math.pi*R*math.cos(el)/1.92); m+=m%2
        for i in range(m):
            az=2*math.pi*(i+.5*((j+1)%2))/m; x,y,z=R*math.cos(el)*math.sin(az),R*math.cos(el)*math.cos(az),R*math.sin(el)+.6
            if y<-4.5: continue
            if j==1 and i==0: H=(x,y,z); P.append((x,y,z,.98,.5)); continue
            P.append((x,y,z,rnd.choice((.62,.74,.80,.86,.93)),rnd.random()))
    for i,(x,y,z,s,u) in enumerate(P):
        o=e0 if i==0 else bpy.data.objects.new('eye',e0.data)
        if i: link(o)
        o.location=(x,y,z); o.scale=(s,)*3; o.rotation_mode='QUATERNION'
        d=Vector((0,-1.5,2.2))-Vector((x,y,z)); az=math.atan2(d.x,-d.y); el=math.atan2(d.z,math.hypot(d.x,d.y)); base=Euler((-el,0,az),'XYZ')
        ang=math.degrees(math.acos(max(-1,min(1,y/math.hypot(x,y,z-3.2))))); td=TURN+.012*ang+.12*u; prev=None; jx,jz=rnd.gauss(0,.05),rnd.gauss(0,.05)
        look=lambda t:(jx*(1-ss(.3+.5*u,.55+.5*u,t))+.02*math.sin(2.1*t+u*9),jz*(1-ss(.3+.5*u,.55+.5*u,t)))
        T=[k/FPS for k in range(-1,n+2) if k%4==0 or td-.1<k/FPS<td+1.0 or k<26]
        for t in T:
            a,b=look(t); k=clamp((t-td)/.80); w=k*k*(3-2*k); w=w+.045*math.sin(math.pi*clamp((t-td-.62)/.42))
            q=(Euler((-el*(1-w)+a+el*w*.0,0,az+b+math.pi*w*(1 if x>=0 else -1)),'XYZ')).to_quaternion()
            if prev and q.dot(prev)<0: q.negate()
            prev=q.copy(); o.rotation_quaternion=q; o.keyframe_insert('rotation_quaternion',frame=t*FPS)
    print('EYES',len(P),flush=True)
    # what they give off, as a room would feel it
    w=lambda t:ss(TURN+.2,TURN+1.5,t)
    for nm,loc,sz,p,c0 in(('ra',(0,9,15),(16,6),900,0),('rb',(-13,3,6),(3,9),420,0),('rc',(13,3,6),(3,9),420,0)):
        a=area(nm,loc,(0,1,1),sz,p,RED); a.visible_glossy=False; key(a.data,'energy',lambda t,p=p:p*ss(.2,1.2,t)*(1-w(t)),n)
        a=area(nm+'v',loc,(0,1,1),sz,p,(.50,.40,1)); a.visible_glossy=False; key(a.data,'energy',lambda t,p=p:p*2.6*w(t),n)
    k=area('top',(0,6,26),(0,10,0),(10,5),2600,(.62,.60,1),spread=100); kk=area('kick',(0,-9,14),(0,14,6),(22,6),2600,(.86,.86,1),spread=120); kk.visible_glossy=False; [area(f'kg{q}',(q*13,0,13),(0,12,6),(.5,9),500,(.9,.88,1),spread=120) for q in(-1,1)]; k=area('beam',(0,2.5,16),(0,0,0),(1.2,1.2),0,(.86,.82,1),spread=26); key(k.data,'energy',lambda t:5200*w(t),n)
    dust(700,(-9,-12,0),(9,14,13),n,4)
    def cam(t):
        e=ss(.75,3.7,t); f=ss(3.4,8.6,t); dh=Vector(H)-Vector((0,-1.5,2.2)); s_=Vector(H)-dh.normalized()*2.05; y=lerp(s_.y,-9.4,e)-2.2*f; z=lerp(s_.z,1.75,e)-.35*f
        return dict(loc=(.0+.25*math.sin(.5*t)*e,y,z),look=(0,H[1],lerp(H[2],5.1,e)+1.0*f),lens=lerp(40,23,ss(.7,3.0,t))-.8*f,fstop=lerp(2.2,5.6,e),focus=max(1.0,lerp(1.15,14,e)),roll=.05*(1-e))
    camera(cam,n)

# ---------- the things we buy ----------
FIELD=[('headphones',(-6.4,-3.2,2.5),1.35),('tumbler',(-2.2,-5.4,1.75),1.10),('mid_century_lounge_chair',(3.0,-2.2,2.0),1.65),('smartwatch',(6.6,-4.6,3.0),1.20),('Camera_01',(-3.6,3.2,5.2),1.55),('earbuds',(1.0,2.2,5.35),1.25),('round_spectacles',(6.1,3.0,5.9),1.6),('desk_lamp_arm_01',(-8.8,5.5,3.4),2.0),('perfume',(-.4,7.5,2.6),1.5),('Ukulele_01',(6.0,9.0,3.0),2.0),('blender',(-4.9,10.5,2.9),1.7),('vintage_suitcase',(2.6,14.0,2.5),1.8)]
@shot(114,12)
def s1(n):
    """what we buy, hanging in the hall. Then every one of them turns out to be two"""
    sc=hall(); bpy.data.objects['key'].data.energy=700; bpy.data.objects['rim'].data.energy=1200; dust(700,(-9,-16,0),(9,14,10),n); rnd=random.Random(8); T2=1.50
    for i,(k,(x,y,z),r) in enumerate(FIELD):
        ph=rnd.uniform(0,6); sp=.13*(1 if i%2 else -1); d=1.0*r*{'round_spectacles':1.05,'Camera_01':1.0,'tumbler':.72,'smartwatch':.62,'perfume':.62,'blender':.5,'Ukulele_01':.42,'desk_lamp_arm_01':.75}.get(k,.95); t0=T2+.045*(y+5.4)/2
        for sgn in(-1,1):
            e,obs=thing(k,r*.92); key(e,'location',lambda t,sgn=sgn,x=x,y=y,z=z,ph=ph,d=d,t0=t0:(x+sgn*d*ss(t0,t0+.80,t),y+.05*sgn*ss(t0,t0+.75,t),z+.06*math.sin(1.1*t+ph)),n); key(e,'rotation_euler',lambda t,sp=sp:(0,0,sp*(t-2.2)),n)
            if sgn>0:
                for o in obs: key(o,'hide_render',lambda t,t0=t0:t<t0-.02,n)
        lo={'earbuds':.30,'tumbler':.42,'mid_century_lounge_chair':.62,'headphones':.42,'Camera_01':1.5,'smartwatch':1.2,'round_spectacles':.8}.get(k,.8)
        a=area(f'l{i}',(x-1.5*r,y-1.6*r,z+2.2*r),(x,y,z),(1.6*r,.7*r),105*r*r*lo,(1,.97,.94),spread=100)
        a=area(f'v{i}',(x+1.6*r,y+1.8*r,z+.9*r),(x,y,z),(.4*r,2.2*r),150*r*r*lo,(.50,.36,1)); a.visible_glossy=False
        a=area(f'p{i}',(x,y,z+3.2*r),(x,y,0),(1.2,.8),45,(.72,.66,1),spread=60); a.visible_glossy=False
    def cam(t):
        e=t/4.75; return dict(loc=(lerp(-1.6,1.2,ss(-.35,1.25,e)),lerp(-18.2,-14.2,max(e,0)),lerp(2.2,2.7,e)),look=(lerp(-.2,.3,e),0,3.45),lens=lerp(29,28,e),fstop=2.0,focus=lerp(14.5,10.6,e))
    camera(cam,n)

# ---------- the tower, with nothing on it ----------
def bare(fn):
    """the tower shots without the product that used to sit on top, and without the light it threw"""
    def f(n):
        s0,a0=shots.seated,shots.aura
        def none(*a,**k): o=bpy.data.objects.new('a',None); link(o); d=bpy.data.materials.new('x'); d.use_nodes=True; return o,dict(turn=d.node_tree.nodes.new('ShaderNodeMapping').inputs['Rotation'])
        shots.seated,shots.aura=none,lambda *a,**k:None
        try: r=fn(n)
        finally: shots.seated,shots.aura=s0,a0
        for k in('halo','hf'):
            o=bpy.data.objects.get(k)
            if o: bpy.data.objects.remove(o)
        # the hall answers in its own colour: a violet depth behind the stone
        for x,p in((-9,2600),(9,2600)): area('deep',(x*.55,30,9),(x*1.6,44,8),(9,16),p,(.36,.22,1),spread=140)
        area('crown',(-1.2,-3.0,HT+4),(0,0,HT),(2.2,.6),300,(.9,.88,1),spread=80); return r
    return f
for k in('s2','s8'): fn,n,sm=SHOTS[k]; SHOTS[k]=(bare(fn),n,12)

# ---------- the scan: the line passes, and it is already something else ----------
def clip(obs,lo,hi,zl):
    """shows only what lies between two heights (sockets); burns where the line is, and keeps contour lines for a moment after"""
    done=set()
    for o in obs:
        if o.type=='EMPTY': continue
        for sl in o.material_slots:
            m=sl.material
            if not m or m.name in done: continue
            done.add(m.name); nt=m.node_tree; N=nt.nodes; L=nt.links; out=next(x for x in N if x.type=='OUTPUT_MATERIAL' and x.is_active_output); src=out.inputs[0].links[0].from_socket
            def Mt(op,a,b=None):
                q=N.new('ShaderNodeMath'); q.operation=op
                for i,x in enumerate((a,b)):
                    if x is None: continue
                    if hasattr(x,'links'): L.new(x,q.inputs[i])
                    else: q.inputs[i].default_value=x
                return q.outputs[0]
            g=N.new('ShaderNodeNewGeometry'); sp=N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'],sp.inputs[0]); z=sp.outputs[2]; vs=[]
            for fn in(lo,hi,zl): v=N.new('ShaderNodeValue'); vs.append(v.outputs[0]); key(v.outputs[0],'default_value',fn,clip.n)
            vis=Mt('MULTIPLY',Mt('GREATER_THAN',z,vs[0]),Mt('LESS_THAN',z,vs[1])); dz=Mt('ABSOLUTE',Mt('SUBTRACT',z,vs[2])); em=N.new('ShaderNodeEmission')
            line=Mt('LESS_THAN',dz,.013); gz=Mt('LESS_THAN',Mt('FRACT',Mt('MULTIPLY',Mt('ADD',z,10),19)),.09); glow=Mt('MULTIPLY',gz,Mt('MULTIPLY',2.4,Mt('EXPONENT',Mt('MULTIPLY',dz,-4.2))))
            cm=N.new('ShaderNodeMix'); cm.data_type='RGBA'; L.new(line,cm.inputs[0]); cm.inputs[6].default_value=(*LUM,1); cm.inputs[7].default_value=(*RED,1); L.new(cm.outputs[2],em.inputs[0]); L.new(Mt('ADD',glow,Mt('MULTIPLY',line,30)),em.inputs[1])
            ad=N.new('ShaderNodeAddShader'); L.new(src,ad.inputs[0]); L.new(em.outputs[0],ad.inputs[1]); tr=N.new('ShaderNodeBsdfTransparent'); mx=N.new('ShaderNodeMixShader'); L.new(vis,mx.inputs[0]); L.new(tr.outputs[0],mx.inputs[1]); L.new(ad.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],out.inputs[0]); m.cycles.emission_sampling='NONE'
SCAN=[('headphones',1.20,.30),('Camera_01',1.12,-.30),('boombox',1.04,-.28),('mid_century_lounge_chair',1.30,-.45),('smartwatch',1.24,-.40)]; SW=[(.42,1.10),(1.12,1.76),(1.78,2.40),(2.42,3.06)]     # when each sweep starts and ends
def sz(t):
    z=1.5
    for i,(a,b) in enumerate(SW):
        if t>=a: z=lerp(1.5,-1.5,ss(a,b,t)) if i%2==0 else lerp(-1.5,1.5,ss(a,b,t))
    return z
@shot(96,14)
def s6(n):
    sc=reset(); R=machine(False); mlights(.7); clip.n=n
    key(R['A'],'rotation_euler',lambda t:(0,.05*t,0),n); key(R['B'],'rotation_euler',lambda t:(0,-.5*t,0),n); key(R['C'],'rotation_euler',lambda t:(0,.35*t+.5*sum(ss(a,b,t) for a,b in SW),0),n); key(R['D'],'rotation_euler',lambda t:(0,-.3*t,0),n)
    area('b',(0,3,1),(0,0,0),(4,1.5),190,(.7,.6,1)); area('t',(0,-1,3),(0,0,0),(4,.3),170); area('f2',(-4,-5,2),(0,0,0),(.8,3),230,(1,.98,.95))
    for i,(k,r,tn) in enumerate(SCAN):
        e,obs=thing(k,r); e.rotation_mode='XYZ'; key(e,'rotation_euler',lambda t,tn=tn:(0,0,tn*.3-.35+.20*t),n)
        # arrives with sweep i-1 on the side the line has passed, leaves with sweep i
        def lo(t,i=i):
            if i>0 and t<SW[i-1][1]: return (sz(t) if (i-1)%2==0 else -9) if t>=SW[i-1][0] else 9
            if i<len(SW) and t>=SW[i][0]: return (-9 if i%2==0 else sz(t)) if t<SW[i][1] else 9
            return -9
        def hi(t,i=i):
            if i>0 and SW[i-1][0]<=t<SW[i-1][1]: return 9 if (i-1)%2==0 else sz(t)
            if i<len(SW) and SW[i][0]<=t<SW[i][1]: return sz(t) if i%2==0 else 9
            return 9
        clip(obs,lo,hi,sz)
        for o in obs: key(o,'hide_render',lambda t,i=i:(i>0 and t<SW[i-1][0]-.05) or (i<len(SW) and t>SW[i][1]+.05),n)
    on=lambda t:ss(.25,.45,t)*(1-ss(3.05,3.35,t)); pl,st,w=laserplane(4.0,1.0); key(pl,'location',lambda t:(0,0,sz(t)),n); key(st,'default_value',lambda t:.75*on(t),n); key(w,'default_value',lambda t:t*.5,n)
    lt=area('ll',(0,-1.6,0),(0,0,0),(3.2,.012),60,RED,spread=8); key(lt,'location',lambda t:(0,-1.6,sz(t)),n); lt.rotation_mode='XYZ'; lt.rotation_euler=(math.pi/2,0,0); key(lt.data,'energy',lambda t:9*on(t),n)
    def cam(t):
        e=t/4; a=-.80+.42*e; r=7.3-1.1*e; return dict(loc=(r*math.sin(a),-r*math.cos(a),1.2-.5*e),look=(0,0,0),lens=40,fstop=1.8)
    camera(cam,n)

# ---------- the market ----------
CARDS=['headphones','tumbler','smartwatch','earbuds','perfume','blender','Camera_01','round_spectacles','desk_lamp_arm_01','boombox','classic_laptop','Ukulele_01','mid_century_lounge_chair','modern_arm_chair_01','modern_ceiling_lamp_01','alarm_clock_01','vintage_electric_kettle','throw_pillows_01','fishermans_hat','vintage_suitcase','rubber_duck_toy','ceramic_vase_04','sofa_03','gaming_console']
def card(i):
    """one listing: the product on its own coloured backdrop, as a shop shows it"""
    G_._c.clear(); sc=reset(); sc.render.resolution_x,sc.render.resolution_y=1024,768
    if i==0: R,D=seated('v',glow=5); R.rotation_euler=(0,0,.30); R.scale=(.98,)*3
    else: thing(CARDS[i-1],1.16 if CARDS[i-1]!='modern_ceiling_lamp_01' else 1.24)
    import colorsys; c=colorsys.hsv_to_rgb(((i*.382+.62)%1),.62,.20) if i else (.05,.04,.12); m,_,_=mat('bk',color=c,rough=.7); V=[];F=[]                # a backdrop that curves into its floor
    for j in range(25): a=math.pi/2*j/24; V+=[(-9,3.2+2.2*math.sin(a)-0,-1.42+2.2*(1-math.cos(a))),(9,3.2+2.2*math.sin(a),-1.42+2.2*(1-math.cos(a)))]
    V=[(-9,-9,-1.42),(9,-9,-1.42)]+V+[(-9,5.4,9),(9,5.4,9)]; F=[(2*j,2*j+1,2*j+3,2*j+2) for j in range(len(V)//2-1)]; meshobj('bk',V,F,m,True)
    area('top',(-1.4,-2.6,4.6),(0,0,0),(3.4,1.8),330,(1,.98,.96)); area('back',(2.8,2.2,2.6),(0,0,0),(.6,2.6),200,(.8,.75,1)); area('f',(3.6,-4.6,1.2),(0,0,0),(1.2,2.6),90); area('w',(0,1.0,4.4),(0,5,1.5),(5,.8),160,(.9,.88,1))
    camera(lambda t:dict(loc=(0,-9.2,.85),look=(0,0,-.05),lens=82),1); run(1,None,f'{S}/tex/c{i}',scale=60,samples=32)
def cardtex():
    import cv2; from view import load; w,h=614,460; big=np.zeros((5*h,5*w,3),'f'); yy,xx=np.mgrid[0:h,0:w]; e=np.minimum(np.minimum(xx,w-1-xx),np.minimum(yy,h-1-yy)).astype('f')
    for i in range(25):
        r,_=load(f'{S}/tex/c{i}/0000.exr'); r=np.clip(r[:h,:w],0,None); r=r/(1+r*.35); r=r*np.clip((e[:r.shape[0],:r.shape[1]]-2)/3,0,1)[...,None]; y,x=(i//5)*h,(i%5)*w; big[y:y+r.shape[0],x:x+r.shape[1]]=r
    cv2.imwrite(f'{S}/tex/cards.png',(np.clip(big,0,1)[...,::-1]**(1/2.2)*255).astype('u1'))

# ---------- the proof: the same thing twice, down to every part ----------
OFF=dict(crest=(0,.35,.60),helmet=(0,.45,.52),visor=(0,-.55,.40),lensring=(0,-1.02,.36),lens=(0,-1.38,.36),studring=(0,-.45,.70),stud=(0,-.85,.70),board=(0,.10,.45),gobo=(0,-.22,.42),suit=(0,.25,-.18),stripes=(0,.25,-.18),star=(0,-.80,-.30),face=(0,-1.10,-.30),spark=(0,-1.10,-.30),hose=(.0,1.15,.05),boom=(-.35,-.65,.62),knobs=(0,1.35,-.18))
def twin(name,n,x,yaw,X):
    R,D=seated(name,**TINTS); R.location=(x,0,0); key(R,'rotation_euler',lambda t:(0,0,yaw+.035*(t-3)),n)
    bd,_,_=mat('pcb',color=(.012,.05,.035),rough=.35,coat=.6); gd,_,_=mat('pads',color=(.95,.62,.28),metal=1,rough=.2); st,_,_=mat('steel2',color=(.6,.6,.64),metal=1,rough=.18); wh,_=emis('leds'+name,(.8,.75,1),6); dk,_,_=mat('dk2',color=(.02,.02,.025),rough=.4)
    P=[('board',lathe('board',ringprof(.02,.46,-.02,.02,.004),bd,96))]
    for i in range(8): a=2*math.pi*i/8; P.append(('board',box('led',(.055,.02,.055),(.30*math.cos(a),-.03,.30*math.sin(a)),wh,.006))); P.append(('board',box('pad',(.05,.012,.10),(.40*math.cos(a+.39),-.024,.40*math.sin(a+.39)),gd,.004,(0,-(a+.39),0))))
    P.append(('board',box('chip',(.16,.03,.16),(0,-.03,0),dk,.008))); P.append(('gobo',lathe('gobo',ringprof(.42,.50,-.03,.03,.006),st,128))); P.append(('gobo',lathe('gobo2',ringprof(.10,.16,-.03,.03,.006),st,96)))
    for i in range(48): a=2*math.pi*i/48; P.append(('gobo',box('tooth',(.03,.05,.022),(.51*math.cos(a),0,.51*math.sin(a)),st,.003,(0,-a,0),1)))
    for i in range(6): a=2*math.pi*i/6; P.append(('gobo',box('spoke',(.30,.03,.03),(.29*math.cos(a),0,.29*math.sin(a)),st,.004,(0,-a,0),1)))
    for k,o in P: o.parent=R; o.location=o.location+Vector((0,-.10,.55)) if k=='board' else o.location+Vector((0,-.30,.555))
    for k,o in [(o.name.split('.')[0],o) for o in D['parts'] if o.type!='EMPTY']+P:
        d=Vector(OFF.get(k,(0,0,0))); b=o.location.copy(); j=(hash(k)%7)*.02 if 0 else len(k)*.012; key(o,'location',lambda t,d=d,b=b,j=j:b+d*X(t-j),n)
        if k in('board','gobo'): key(o,'hide_render',lambda t:X(t)<.06,n)
    return R,D
@shot(166,14)
def s00(n):
    """two of them come apart, part for part, and every part has its twin. Then the two prices"""
    sc=reset(); studio(sc); sc.world.mist_settings.start=6; sc.world.mist_settings.depth=40; X=lambda t:ss(.55,1.65,t)*(1-ss(3.05,3.75,t)); pos={}
    for i,(x,t0,col) in enumerate(((-2.25,3.62,(1,.97,.93)),(2.25,4.50,GREEN))):
        R,D=twin(f'a{i}',n,x,-.62,X); key(D['lens'],'default_value',lambda t:3.4,n); key(D['laser'],'default_value',lambda t:4,n)
        m,e=emis(f'n{i}',col,0); px=x*.80; tx=text3d(f'p{i}',('$59.99','$34.00')[i],.66,m,loc=(px,-3.4,-1.05),rot=(1.35,0,0),font='Archivo-disp',extrude=.02); key(tx,'location',lambda t,t0=t0,px=px:(px,-3.4,-1.05 if t>=t0 else -9),n); k=(3.4,3.0)[i]; key(e.inputs[1],'default_value',lambda t,t0=t0,k=k:k*ss(t0,t0+.30,t)*(1 if not t0+.10<t<t0+.15 else .25),n)
        g=area(f'g{i}',(px,-3.0,-1.0),(x,-1.0,-.9),(1.6,.3),0,col); g.visible_glossy=False; key(g.data,'energy',lambda t,t0=t0:7*ss(t0,t0+.30,t),n)
        area(f'k{i}',(x-3.0,-3.6,4.0),(x,0,.2),(1.0,2.6),210,(1,.97,.94)); a=area(f's{i}',(x+1.6,-6.5,1.6),(x,0,.1),(1.4,2.2),90,(.90,.88,1)); a.visible_glossy=False; a=area(f'r{i}',(x+2.6,2.4,2.2),(x,0,.2),(.6,3.2),260,(.52,.38,1)); a.visible_glossy=False
    # a thread of light from every part to the same part
    gl,ge=emis('thread',GREEN,0,False); key(ge.inputs[1],'default_value',lambda t:3.2*ss(1.55,1.75,t)*(1-ss(2.95,3.2,t)),n)
    c,s_=math.cos(-.62),math.sin(-.62)
    for q,(k,(bx,by,bz)) in enumerate((('crest',(0,0,1.26)),('helmet',(0,.0,.95)),('lens',(0,-.66,.56)),('gobo',(0,-.3,.30)),('star',(0,-.55,-.62)),('suit',(0,0,-1.0)),('hose',(.6,.45,-.1)))):
        o=OFF[k]; lx,ly,lz=bx+o[0],by+o[1],bz+o[2]; wx,wy=lx*c-ly*s_,lx*s_+ly*c
        b=box('th',(1,.009,.009),(0,0,0),gl); t0=1.60+.09*q; key(b,'scale',lambda t,t0=t0:(max(1e-4,4.5*ss(t0,t0+.42,t)),1,1),n); key(b,'location',lambda t,t0=t0,wx=wx,wy=wy,lz=lz:(-2.25+wx+2.25*ss(t0,t0+.42,t),wy,lz),n); key(b,'hide_render',lambda t,t0=t0:t<t0 or t>3.2,n)
        for sx in(-2.25,2.25): d=lathe('dot',[(.001,-.004),(.030,-.004),(.030,.004),(.001,.004)],gl,32,closed=False); d.location=(sx+wx,wy-.02,lz); key(d,'hide_render',lambda t,t1=t0+(0 if sx<0 else .40):t<t1 or t>3.15,n)
    wl=pbr('wall','brushed_concrete_03',.22,(.5,.95),(.30,.30,.34),1.0); box('back',(60,.5,30),(0,9,8),wl)
    for q in(-1,1): area('wash',(q*5.5,7.2,-1.0),(q*5.0,9,6),(3,.3),420,(.40,.26,1))
    def cam(t):
        e=t/6.9; return dict(loc=(lerp(-.55,.35,e),lerp(-13.6,-12.0,ss(-.1,1.1,e)),lerp(1.5,.95,e)),look=(0,0,lerp(.16,-.34,ss(2.6,4.2,t))),lens=44,fstop=3.6,focus=lerp(13.0,11.6,ss(-.1,1.1,e)))
    camera(cam,n)

# ---------- the words: what they say, and what is left of it ----------
WORDS=[('EXCLUSIVE',-5.5,1.02,.30),('NUR HEUTE',.5,1.92,-.26),('\\u00daLTIMAS UNIDADES'.encode().decode('unicode_escape'),6.5,2.82,.22)]
def slab(word,y,tc,sl,mst,n,rnd):
    hot,_,hp_=mat('hot',color=(.13,.12,.13),rough=.85); hp_.inputs['Emission Color'].default_value=(1.,.10,.06,1); he=[0,hp_.inputs['Emission Strength']]; key(he[1],'default_value',lambda t:0 if t<tc-.02 else 26*math.exp(-(t-tc)*3.4)+1.5*math.exp(-(t-tc)*1.1),n)
    o=text3d('w',word,3.4,mst,extrude=.42,loc=(0,0,0)); o.data.resolution_u=5; o.data.bevel_depth=.02; bpy.context.view_layer.update(); w=max(v[0] for v in o.bound_box)-min(v[0] for v in o.bound_box); k=11.6/w; H0=max(v[1] for v in o.bound_box)-min(v[1] for v in o.bound_box); sy=3.5/H0
    me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); lo=min(v.co.y for v in me.vertices); bpy.data.objects.remove(o)
    bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-4)
    for v in bm.verts: x,yy_,zz=v.co; v.co=(x*k,-zz,(yy_-lo)*sy)
    left=set(bm.verts); groups=[]
    while left:
        s=[left.pop()]; g=set(s)
        while s:
            for e in s.pop().link_edges:
                for u in e.verts:
                    if u in left: left.discard(u); g.add(u); s.append(u)
        groups.append(g)
    nrm=Vector((-math.sin(sl),0,math.cos(sl))); cuts=[Vector((0,0,1.12)),Vector((0,0,2.30))]
    for g in groups:
        idx={v:i for i,v in enumerate(g)}; b0=bmesh.new(); vs=[b0.verts.new(v.co) for v in g]
        for f in bm.faces:
            if f.verts[0] in idx: 
                try: b0.faces.new([vs[idx[v]] for v in f.verts])
                except ValueError: pass
        for part in range(3):
            q=b0.copy()
            for ci,sg in(((0,1),) if part==0 else ((0,-1),(1,1)) if part==1 else ((1,-1),)):
                r=bmesh.ops.bisect_plane(q,geom=q.verts[:]+q.edges[:]+q.faces[:],plane_co=cuts[ci],plane_no=nrm*sg,clear_outer=True); ed=[x for x in r['geom_cut'] if isinstance(x,bmesh.types.BMEdge)]
                if ed:
                    fr=bmesh.ops.triangle_fill(q,edges=ed,use_beauty=True,use_dissolve=False)
                    for x in fr['geom']:
                        if isinstance(x,bmesh.types.BMFace): x.material_index=1
            if len(q.verts)<4: q.free(); continue
            bmesh.ops.recalc_face_normals(q,faces=q.faces); co=[v.co for v in q.verts]; c=Vector([(max(v[i] for v in co)+min(v[i] for v in co))/2 for i in range(3)]); bmesh.ops.translate(q,vec=-c,verts=q.verts)
            m2=bpy.data.meshes.new('pc'); q.to_mesh(m2); q.free(); m2.materials.append(mst); m2.materials.append(hot); ob=bpy.data.objects.new('pc',m2); link(ob)
            t0=tc+(.06,.05,.0)[2-part]*1.5+ (.42 if part==0 else 0)+rnd.uniform(0,.10); dn=-1 if sl>0 else 1; slide=(.0,.75,1.25)[part]; rest=.50+rnd.uniform(-.06,.1); drop=max(.05,c.z-rest); tf=math.sqrt(2*drop/5.2)+.05; fwd=rnd.uniform(.5,1.7)*(1 if part else .6); rx=(math.pi/2)*(1 if rnd.random()<.8 else -1)*rnd.uniform(.86,1.08); rz=rnd.uniform(-.5,.5); ry=rnd.uniform(-.25,.25); C=c+Vector((0,y,0))
            F=[x for x in range(-1,n+2) if t0-.09<x/FPS<t0+.55+tf+.35 or x==-1]
            for x in F:
                q_=max(0,x/FPS-t0); s=slide*(1-math.exp(-0) if 0 else min(1,(q_/.62)**2)); u=clamp((q_-(.42 if part else .0))/tf); bn=.05*math.sin(math.pi*clamp((q_-(.42 if part else 0)-tf)/.28))
                ob.location=C+Vector((dn*s*math.cos(sl)+dn*.5*u,-fwd*u,-abs(s*math.sin(sl))*(1-u)))+Vector((0,0,-drop*u*u+bn)); ob.rotation_euler=(rx*u**1.6,ry*u,rz*u); ob.keyframe_insert('location',frame=x); ob.keyframe_insert('rotation_euler',frame=x)
        b0.free()
    bm.free()
    # the blade of light that does it
    for ci,dt in((1,-.02),(0,.10)):
        bl,be=emis('bl',(1,.10,.12),0,False); bx=box('blade',(17,2.2,.016),(0,y,cuts[ci].z),bl,0,(0,-sl,0)); I=lambda t,T=tc+dt:ss(T-.12,T-.02,t)*(1-ss(T+.10,T+.30,t)); key(be.inputs[1],'default_value',lambda t,I=I:46*I(t),n); key(bx,'scale',lambda t,T=tc+dt:(max(.001,ss(T-.16,T,t)),1,1),n); key(bx,'hide_render',lambda t,I=I:I(t)<.01,n)
        ll=area('bll',(0,y-2.4,cuts[ci].z+.3),(0,y,cuts[ci].z),(12,.1),0,RED); ll.visible_glossy=False; key(ll.data,'energy',lambda t,I=I:700*I(t),n)
@shot(170,12)
def s14(n):
    """what sellers say, as tall as a wall. One after another it is cut down, and behind the last one stands the answer"""
    sc=hall(); bpy.data.objects['key'].data.energy=900; bpy.data.objects['rim'].data.energy=1400; rnd=random.Random(12); st=pbr('concrete','brushed_concrete_03',.30,(.45,.95),(.62,.60,.64),1.4)
    for (w,y,tc,sl) in WORDS: slab(w,y,tc,sl,st,n,rnd)
    for i,(w,y,tc,sl) in enumerate(WORDS):
        a=area(f'wl{i}',(-6,y-4.2,8.5),(0,y,1.6),(7,1.2),900,(1,.97,.95),spread=90); a.visible_glossy=False; pv=WORDS[i-1][2] if i else -9; key(a.data,'energy',lambda t,pv=pv:820*ss(pv-.1,pv+.8,t),n)
        a=area(f'wr{i}',(7,y+2.2,6.0),(0,y,2),(.8,6),500,(.5,.36,1)); a.visible_glossy=False
    # the answer: the light at the end of the hall goes down, and the words are the light
    se=bpy.data.materials['slit'].node_tree; se=next(x for x in se.nodes if x.type=='EMISSION'); key(se.inputs[1],'default_value',lambda t:9*(1-ss(2.9,3.35,t)),n)
    L1,l1=emis('ans',(.92,.88,1),0); T0=3.35
    for j,(tx,sz,z) in enumerate((('Same product.',2.05,4.75),('$34.00. Match it.',2.05,2.65))): an=text3d('an',tx,sz,L1,loc=(0,10.6,z),font='Archivo-sign',extrude=.03); key(an,'hide_render',lambda t:t<T0,n)
    on=lambda t:ss(T0,T0+.5,t)*(1 if not T0+.12<t<T0+.17 else .3); key(l1.inputs[1],'default_value',lambda t:3.0*on(t),n)
    a=area('al',(0,10.0,3.4),(0,0,1.2),(12,3.4),0,(.74,.66,1)); a.visible_glossy=False; key(a.data,'energy',lambda t:2600*on(t),n)
    a=area('ab',(0,11.6,.3),(0,17,9),(16,.5),0,(.46,.30,1)); key(a.data,'energy',lambda t:3200*on(t),n)
    dust(900,(-9,-16,0),(9,14,8),n)
    def cam(t):
        e=t/7.1; return dict(loc=(lerp(-1.1,.0,ss(0,1,e)),lerp(-19.2,-9.0,ss(-.15,1.12,e)),lerp(1.5,2.9,ss(0,1,e))),look=(0,lerp(-5.5,13.6,ss(.05,.72,e)),lerp(2.0,3.35,ss(.1,.75,e))),lens=lerp(28,33,e),fstop=2.8,focus=lerp(13.5,22,ss(.2,.62,e)))
    camera(cam,n)

# ---------- late, in bed: the phone on its own, scrolling the way people scroll ----------
import shots as _s
FLK=[(.50,1.,.42),(.98,1.,.40),(1.36,1.,.38),(1.70,1.,.40),(2.16,1.34,.60),(3.02,-.34,.55)]     # when, how far, how long it runs on: the last one goes past it, stops, and comes back
def feedpos(t): return sum(a*(1-(1-clamp((t-f)/d))**3.4) for f,a,d in FLK)
@shot(271,10)
def s0(n):
    fp,rh=_s.feedpos,getattr(_s,'righthand',None); _s.feedpos=feedpos; _s.righthand=lambda *a,**k:None
    try: fn0(n)
    finally: _s.feedpos=fp; _s.righthand=rh
