from lib import *
from astro import seated,astronaut
import random
SHOTS={}; IR0,IR1=-.80,.14
def shot(n,samples):
    def d(fn): SHOTS[fn.__name__]=(fn,n,samples); return fn
    return d

# ---------- 1. the object, macro ----------
TINTS=dict(shell=(.78,.78,.80)); HALLT=dict(shell=(.20,.20,.22),laser=9)
def studio(sc):
    fl,_,_=mat('floor',color=(.010,.009,.014),rough=.20,coat=.6,coat_rough=.10); box('floor',(60,60,.1),(0,10,-1.35),fl); return fl
@shot(120,16)
def s00(n):
    """the cold open: two of them, identical, and the two prices"""
    sc=reset(); studio(sc); sc.world.mist_settings.start=6; sc.world.mist_settings.depth=40
    for i,(x,t0,col) in enumerate(((-1.52,2.15,(1,.97,.93)),(1.52,3.20,GREEN))):
        R,D=seated(f'a{i}',**TINTS); R.location=(x,0,0); R.rotation_euler=(0,0,.30 if x<0 else -.30); on=lambda t,t0=t0:ss(.12,.75,t)
        key(D['lens'],'default_value',lambda t:5.5*ss(.30,.95,t),n); key(D['turn'],'default_value',lambda t:(.12*t,.05*t,.20*t),n); key(D['laser'],'default_value',lambda t:5*ss(.30,.6,t),n)
        m,e=emis(f'n{i}',col,0); px=x*.80; tx=text3d(f'p{i}',('$59.99','$34.00')[i],.60,m,loc=(px,-3.4,-1.08),rot=(1.35,0,0),font='Archivo-disp',extrude=.02); key(tx,'location',lambda t,t0=t0,px=px:(px,-3.4,-1.08 if t>=t0 else -9),n); k=(3.4,3.0)[i]; key(e.inputs[1],'default_value',lambda t,t0=t0,k=k:k*ss(t0,t0+.30,t)*(1 if not t0+.10<t<t0+.15 else .25),n)
        g=area(f'g{i}',(px,-3.0,-1.0),(x,-1.0,-.9),(1.6,.3),0,col); g.visible_glossy=False; key(g.data,'energy',lambda t,t0=t0:7*ss(t0,t0+.30,t),n)
        projector(f'neb{i}',(x*.93,-.9,.62),(x*3.4,16,7.5) if 0 else (x*.4,14,5.0),2600,95,n,seed=2.3)
    wl=pbr('wall','brushed_concrete_03',.22,(.5,.95),(.30,.30,.34),1.0); box('back',(60,.5,30),(0,9,8),wl)
    for i,x in enumerate((-1.52,1.52)):                 # the same picture from both: it falls on the wall behind them
        o=bpy.data.objects[f'neb{i}']; o.location=(x,1.1,.2); aim(o,(x*2.0,9,2.9)); key(o.data,'energy',lambda t:26000*ss(.45,1.25,t),n)
        o=projector(f'st{i}',(x,1.1,.2),(x*2.0,9,2.9),0,110,n,seed=2.3,stars=17); key(o.data,'energy',lambda t:60000*ss(.55,1.35,t),n)
    k=area('key',(-4.6,-4.6,4.4),(0,0,0),(1.0,3.0),0,(1,.97,.94)); key(k.data,'energy',lambda t:300*ss(.05,.9,t),n); k=area('soft',(3.4,-7.5,2.2),(1.2,0,.1),(1.6,2.4),0,(.90,.88,1)); k.visible_glossy=False; key(k.data,'energy',lambda t:170*ss(.05,.9,t),n); k=area('rim',(4.6,2.6,2.4),(0,0,.2),(.7,3.4),0,(.52,.40,1)); key(k.data,'energy',lambda t:330*ss(.05,.9,t),n); area('rim2',(-4.6,2.4,1.2),(0,0,.2),(.4,3),120,(1,.32,.45)); bpy.data.objects['rim'].visible_glossy=bpy.data.objects['rim2'].visible_glossy=False
    def cam(t):
        e=t/5; return dict(loc=(lerp(-.35,.25,e),lerp(-13.4,-11.9,ss(-1.5,5.5,t)),lerp(1.35,1.0,e)),look=(0,0,-.43),lens=46,fstop=3.2,focus=lerp(12.8,11.3,ss(-1.5,5.5,t)))
    camera(cam,n)
# ---------- 1. the object, macro ----------
@shot(84,16)
def s1(n):
    sc=reset(); studio(sc); R,D=seated('a',q=.62,**TINTS); key(R,'rotation_euler',lambda t:(0,0,.50-.13*t),n)
    key(D['lens'],'default_value',lambda t:1.2+5.2*ss(.1,1.1,t),n); key(D['turn'],'default_value',lambda t:(.12*t,.05*t,.20*t),n)
    area('top',(0,-1.2,4.2),(0,0,0),(5,.5),150,(1,.97,.94)); area('back',(0,3.0,1.2),(0,0,.2),(5,1.6),120,(.60,.46,1))
    k=area('sweep',(-4,-2.6,1),(0,0,.3),(.25,3),130,(1,1,1)); key(k,'location',lambda t:(-4.8+2.6*t,-3.0,1.6),n); area('edge',(3.6,.4,-.4),(0,0,0),(.3,2),75,(1,.25,.3))
    def cam(t):
        e=ss(-1.0,3.8,t); return dict(loc=(lerp(-1.15,.25,e),lerp(-2.05,-8.5,e**1.5),lerp(.80,.62,e)),look=(lerp(-.10,0,e),lerp(-.6,0,e),lerp(.58,-.06,e)),lens=lerp(50,45,e),fstop=lerp(2.0,2.8,e),focus=None)
    camera(cam,n); return None

# ---------- hall and tower ----------
HT,WT=10.7,2.5; ASK,SRC=59.99,34.00; CUT=HT*SRC/ASK      # both read off two shops on 26 December 2026 (evals/results/run-15.json)
def hall(tower=True):
    sc=reset(); sc.world.mist_settings.start=6; sc.world.mist_settings.depth=70
    fl=pbr('floor','concrete_floor_worn_001',.22,(.05,.55),(.16,.155,.18),1,puddle=True); box('floor',(90,130,.2),(0,30,-.1),fl)
    wl=pbr('wall','brushed_concrete_03',.16,(.45,.95),(.105,.108,.135),1.6)
    for s in(-1,1):
        for i in range(9): box('col',(2.4,2.4,34),(s*(10.5),-10+i*8.5,17),wl,.06)
        box('side',(1,130,34),(s*17,30,17),wl)
    box('back',(60,1,34),(0,64,17),wl)
    e,_=emis('slit',(.62,.55,1),9); box('slit',(.5,.1,30),(0,63.3,16),e)
    for i in range(5): area(f'c{i}',(0,-4+i*13,30),(0,-4+i*13,0),(3,1),1500,(.66,.68,1),spread=55)
    area('key',(-6.5,-8,12),(0,0,6.5),(.7,10),1500,(.98,.97,1),spread=60)
    area('rim',(5.6,4.6,7),(0,0,6.5),(.6,11),1900,(.50,.38,1),spread=75)
    return sc
def figure(loc,rz=0):
    """a person in a long coat, seen from behind: signed distance field, then a surface"""
    from skimage.measure import marching_cubes
    d=.0125; xs=np.arange(-.48,.48,d); ys=np.arange(-.36,.36,d); zs=np.arange(-.03,1.90,d); X,Y,Z=np.meshgrid(xs,ys,zs,indexing='ij')
    def cap(a,b,ra,rb,sy=1.0):
        a=np.array(a);b=np.array(b); ab=b-a; px,py,pz=X-a[0],(Y-a[1]),Z-a[2]; h=np.clip((px*ab[0]+py*ab[1]+pz*ab[2])/(ab@ab),0,1); return np.sqrt((px-h*ab[0])**2+((py-h*ab[1])/sy)**2+(pz-h*ab[2])**2)-(ra+(rb-ra)*h)
    def ell(c,r): k=np.sqrt(((X-c[0])/r[0])**2+((Y-c[1])/r[1])**2+((Z-c[2])/r[2])**2); return (k-1)*min(r)
    def un(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
    f=cap((-.158,0,1.425),(.158,0,1.425),.072,.072,.95)                       # shoulders
    f=un(f,cap((0,0,1.36),(0,0,1.02),.170,.140,.70),.07)                    # torso
    f=un(f,cap((0,.0,1.02),(0,.01,.80),.152,.178,.72),.06)                  # coat skirt
    fold=.010*np.sin(np.arctan2(Y,X)*9+2*np.sin(Z*5))*np.clip((1.05-Z)/.4,0,1)*(Z>.70)+.004*np.sin(Z*38+X*20)*np.exp(-((Z-1.02)/.1)**2); f=f+fold
    for s_,fw in((-1,.02),(1,-.02)):
        arm=un(cap((s_*.222,0,1.41),(s_*.262,.02,1.13),.062,.050),cap((s_*.262,.02,1.13),(s_*.250,-.03+fw,.88),.050,.040),.03); arm=un(arm,ell((s_*.243,-.035+fw,.81),(.032,.045,.075)),.02); f=un(f,arm,.025)
        leg=un(cap((s_*.095,0,.75),(s_*.105,.01+fw,.42),.085,.070),cap((s_*.105,.01+fw,.42),(s_*.112,.02+fw,.09),.070,.062),.03); leg=un(leg,cap((s_*.115,.05+fw,.045),(s_*.135,-.12+fw,.035),.050,.040),.03); f=np.minimum(f,leg)
    # collar, neck, head tilted up to look at the tower
    f=un(f,cap((0,.0,1.44),(0,-.005,1.52),.085,.066,.9),.035); f=un(f,ell((0,.012,1.655),(.079,.098,.115)),.03)
    f=un(f,ell((0,-.014,1.683),(.084,.103,.098)),.015); f=un(f,ell((0,-.045,1.61),(.058,.050,.06)),.02)
    v,fc,_,_=marching_cubes(f,0,spacing=(d,)*3); v+=np.array([xs[0],ys[0],zs[0]])
    m,_,_=mat('cloth',color=(.0018,.0018,.0028),rough=.85,spec=.12); o=meshobj('person',v,fc,m,True); o.location=loc; o.rotation_euler=(0,0,rz); return o
def projector(name,loc,target,power,angle,n,seed=0.,stars=0,size=.02):
    """what comes out of the visor: a lamp whose colour changes with direction. A nebula, or a field of green stars"""
    o=spot(name,loc,target,power,angle,blend=.35,size=size); l=o.data; l.use_nodes=True; nt=l.node_tree; N=nt.nodes; L=nt.links; e=next(x for x in N if x.type=='EMISSION'); tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); L.new(tc.outputs['Normal'],mp.inputs[0]); key(mp.inputs['Rotation'],'default_value',lambda t:(.05*t+seed,.07*t,.11*t),n)
    if stars:
        v=N.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=stars; L.new(mp.outputs[0],v.inputs['Vector']); m=N.new('ShaderNodeMapRange'); m.interpolation_type='SMOOTHSTEP'; m.inputs['From Min'].default_value=.115; m.inputs['From Max'].default_value=.06; L.new(v.outputs['Distance'],m.inputs['Value'])
        c=N.new('ShaderNodeSeparateColor'); L.new(v.outputs['Color'],c.inputs[0]); q=N.new('ShaderNodeMath'); q.operation='MULTIPLY'; L.new(m.outputs[0],q.inputs[0]); L.new(c.outputs[0],q.inputs[1]); e.inputs[0].default_value=(.06,1.,.28,1); L.new(q.outputs[0],e.inputs[1]); return o
    w=N.new('ShaderNodeTexNoise'); w.inputs['Scale'].default_value=2.1; w.inputs['Detail'].default_value=7; w.inputs['Roughness'].default_value=.62; w.inputs['Distortion'].default_value=.9; L.new(mp.outputs[0],w.inputs['Vector'])
    cr=N.new('ShaderNodeValToRGB'); el=cr.color_ramp.elements; st=[(.36,(0,0,0)),(.44,(.01,.05,.55)),(.52,(.03,.42,1.)),(.58,(.42,.10,1.)),(.66,(1.,.06,.46)),(.76,(1.,.42,.22))]
    while len(el)<len(st): el.new(.5)
    for q,(a,c) in zip(el,st): q.position=a; q.color=(*c,1)
    L.new(w.outputs[0],cr.inputs[0]); L.new(cr.outputs[0],e.inputs[0]); e.inputs[1].default_value=1.; return o
def dust(n,lo,hi,frames,seed=1,size=.011):
    rnd=np.random.default_rng(seed); c=rnd.uniform(lo,hi,(n,3)); r=size*rnd.uniform(.4,1.3,n); O=np.array([(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)]); T=[(0,2,4),(2,1,4),(1,3,4),(3,0,4),(2,0,5),(1,2,5),(3,1,5),(0,3,5)]
    V=(c[:,None]+O[None]*r[:,None,None]).reshape(-1,3); F=np.concatenate([np.array(T)+6*i for i in range(n)]); m,_,_=mat('dust',color=(.9,.88,1.),rough=.5)
    o=meshobj('dust',V,F,m); o.visible_shadow=False; key(o,'location',lambda t:(.05*t,-.03*t,.045*t+.02*math.sin(t)),frames)
def towermat():
    return pbr('stone','brushed_concrete_03',.21,(.05,.42),(.032,.031,.040),.9,coat=.5)
ASC=1.12
def aura(n,at,on):
    """the nebula it throws over the hall: up at the walls and columns behind, and the ceiling of the shot"""
    for i,(tx,ty,tz,p,ang) in enumerate(((-7,26,17,52000,92),(9,26,17,52000,92))):
        o=projector(f'neb{i}',(0,0,0),(1,0,0),p,ang,n,seed=i*1.7,size=.05); key(o,'location',lambda t:(at(t)[0],at(t)[1]+1.2,at(t)[2]+.9),n); aim(o,(0,0,0)); o.rotation_mode='QUATERNION'; o.rotation_quaternion=quat((at(0)[0],1.2,at(0)[2]+.9),(tx,ty,tz)); key(o.data,'energy',lambda t,p=p:p*on(t),n)
        o=projector(f'st{i}',(0,0,0),(1,0,0),p,ang+10,n,seed=i*1.7,stars=21,size=.01); key(o,'location',lambda t:(at(t)[0],at(t)[1]+1.2,at(t)[2]+.9),n); o.rotation_quaternion=quat((at(0)[0],1.2,at(0)[2]+.9),(tx,ty,tz)); key(o.data,'energy',lambda t,p=p:p*9*on(t),n)
@shot(100,14)
def s2(n):
    hall(); figure((-3.15,-4.2,0),-.28); dust(900,(-9,-22,0),(9,6,14),n); st=towermat(); box('tower',(WT,WT,HT),(0,0,HT/2),st,.05)
    m,e=emis('num',(1,.97,.93),7); text3d('p','$59.99',1.04,m,loc=(0,-WT/2-.012,HT*.78),font='Archivo-disp')
    keysock(e.inputs[1],lambda t: 6*ss(1.7,2.2,t)*(1 if not(1.86<t<1.92 or 2.0<t<2.03) else .25),n)
    o,D=seated('a',glow=9,**HALLT); o.scale=(ASC,)*3; o.location=(0,0,HT+1.3*ASC); key(o,'rotation_euler',lambda t:(0,0,-.42+.13*t),n); key(D['turn'],'default_value',lambda t:(.12*t,.05*t,.20*t),n); aura(n,lambda t:(0,0,HT+1.3*ASC),lambda t:ss(.0,1.2,t))
    area('halo',(0,2.4,HT+1.6),(0,0,HT+1.1),(3,1.5),60,(.7,.6,1)); area('hf',(-1.5,-3.0,HT+4),(0,0,HT+1.1),(3,.5),260,(1,1,1),spread=80)
    def cam(t):
        e=ss(-.4,5.2,t); return dict(loc=(lerp(2.3,-.9,e),lerp(-7,-28,e),lerp(.7,2.4,e)),look=(0,0,lerp(2.4,7.35,e)),lens=lerp(22,27,e))
    camera(cam,n)

# ---------- the machine ----------
def barrel(red,vio,dark,steel,gold,R0=.3585):
    """inside the eye: a machined barrel of armour plates, light rails running to infinity, segmented emitters"""
    rnd=random.Random(11); parts={}
    def blk6(m,a,r0,r1,w,y0,y1):            # a block on the wall at angle a, half width w (radians)
        v,f=parts.setdefault(m.name,(m,([],[])))[1]; b=len(v)
        for y in (y0,y1):
            for r in (r0,r1):
                for d in (-w,w): v.append((r*math.cos(a+d),y,r*math.sin(a+d)))
        f+=[tuple(b+q for q in t) for t in ((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3))]
    T=2*math.pi; y=.62; k=0
    while y<12.6:                               # one bay after another, no two alike
        bay=.62; n=18
        for j in range(n):
            a=T*(j+.5*(k%2))/n; d=rnd.choice((.012,.02,.034,.05)); blk6(dark if rnd.random()<.8 else steel,a,R0-d,R0+.02,T/n*.43,y+.05,y+bay*rnd.choice((.55,.7,.82)))
            if rnd.random()<.32: blk6(gold,a,R0-d-.004,R0-d+.002,T/n*.10,y+.12,y+.12+rnd.choice((.05,.12,.2)))
            if rnd.random()<.42: blk6(vio,a+T/n*.26,R0-d-.003,R0-d+.002,T/n*.028,y+.10,y+.10+rnd.choice((.10,.22,.34)))
        m=red if k%4==3 else vio
        for j in range(72):                   # the ring of each bay is broken into cells, some of them dark
            if (j%12) in (0,) or rnd.random()<.16: continue
            blk6(m,T*j/72,R0-.022,R0-.016,T/72*.34,y+bay-.045,y+bay-.030)
        lathe('rib',ringprof(R0-.016,R0+.02,y+bay-.075,y+bay,.004),steel,96); y+=bay; k+=1
    for j in range(6):                        # three pairs of rails that meet at the vanishing point
        a=T*(j+.5)/6
        for q in (-.022,.022): blk6(vio,a+q,R0-.060,R0-.057,.0035,.7,13.1)
        blk6(dark,a,R0-.055,R0,.05,.7,13.1)
    for nme,(m,(v,f)) in parts.items(): meshobj('bore_'+nme,v,f,m)
def machine(iris=True):
    R={}
    ti,nt,p=mat('ti',color=(.30,.295,.31),metal=1,rough=.24,aniso=.7)
    blk,_,_=mat('blk',color=(.018,.018,.022),metal=.4,rough=.32,coat=.4,coat_rough=.12)
    gold,_,_=mat('gold',color=(.95,.62,.28),metal=1,rough=.18); steel,_,_=mat('steel',color=(.62,.61,.64),metal=1,rough=.13)
    violet,ve=emis('vio',(.34,.20,1),14); red,re=emis('red',RED,0); white,we=emis('tick',LUM,2.2)
    # micro scratches for the metal
    nz=nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=90; nz.inputs['Detail'].default_value=3
    mr=nt.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value=.15; mr.inputs['To Max'].default_value=.36; nt.links.new(nz.outputs[0],mr.inputs['Value']); nt.links.new(mr.outputs[0],p.inputs['Roughness'])
    def grp(name): e=bpy.data.objects.new(name,None); link(e); R[name]=e; return e
    def par(o,g): o.parent=g; return o
    A=grp('A');B=grp('B');C=grp('C');D=grp('D');K=grp('K')
    # housing with stepped grooves
    prof=[(3.02,-.35),(3.12,-.45),(3.20,-.45),(3.22,-.40),(3.27,-.40),(3.29,-.45),(3.48,-.45),(3.60,-.33),(3.60,-.1),(3.54,-.08),(3.54,.08),(3.60,.1),(3.60,.45),(3.02,.45)]
    par(lathe('house',prof,ti,360),A)
    for i in range(24):
        a=2*math.pi*i/24; o=lathe('bolt',[(0.001,-.03),(.030,-.03),(.034,.0),(.055,.0),(.06,.01),(.06,.06),(.001,.06)],steel,24,closed=False); o.location=(3.385*math.cos(a),-.462,3.385*math.sin(a)); par(o,A)
    # tick ring
    par(lathe('tickring',ringprof(2.62,2.99,-.26,.3),blk,300),B)
    v=[];f=[]
    def addbox(a,r0,r1,w,y0,y1,V,F):
        c,s=math.cos(a),math.sin(a); b=len(V)
        for r in(r0,r1):
            for q in(-w,w):
                for y in(y0,y1): V.append((r*c-q*s,y,r*s+q*c))
        F+=[tuple(b+i for i in q) for q in((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3))]
    for i in range(360):
        L=.20 if i%30==0 else .13 if i%10==0 else .07; addbox(2*math.pi*i/360,2.94-L,2.94,.0045 if i%10 else .008,-.268,-.25,v,f)
    par(meshobj('ticks',v,f,white),B)
    for i in range(12):
        a=2*math.pi*i/12; t=text3d('n',f'{i*30:03d}',.085,white,'GeistMono-500',.002,(2.69*math.cos(a),-.265,2.69*math.sin(a)),(math.pi/2,0,0)); t.rotation_euler=(math.pi/2,-a+math.pi/2,0); par(t,B)
    # segmented ring with gold contacts
    par(lathe('seg0',ringprof(2.1,2.58,-.05,.3),blk,300),C)
    for i in range(40):
        a=2*math.pi*i/40; hi=i%5!=0
        o=box('seg',(.36,.30 if hi else .2,.27),(2.36*math.cos(a),-.2 if hi else -.12,2.36*math.sin(a)),ti if hi else gold,.022,(0,-a,0),2); par(o,C)
        if hi:
            for q in(-.07,0,.07):
                g=box('pin',(.10,.03,.028),((2.40)*math.cos(a)-q*math.sin(a),-.355,2.40*math.sin(a)+q*math.cos(a)),gold,.006,(0,-a,0),1); par(g,C)
    # light groove and knurl
    par(lathe('glow',ringprof(2.035,2.065,-.2,-.1,.005),violet,300),D)
    v=[];f=[]
    for i in range(220): addbox(2*math.pi*i/220,1.9,2.0,.016,-.34,.1,v,f)
    par(meshobj('knurl',v,f,steel),D); par(lathe('kn',ringprof(1.76,1.96,-.36,.2),blk,300),D)
    par(lathe('lip',ringprof(1.70,1.80,-.42,.0),steel,300),D)
    R['mats']=dict(violet=ve,red=re,tick=we)
    if iris:
        bl,_,_=mat('blade',color=(.34,.33,.37),metal=1,rough=.22,aniso=.6); R['blades']=[]; nb=11
        for i in range(nb):
            a0=2*math.pi*i/nb; r0,r1=1.10,1.74; span=2.35; N=60; V=[];F=[]
            for y in(0,.018):
                for j in range(N+1):
                    a=span*j/N; tp=math.sin(math.pi*clamp((j/N)*.95+.05))**.35; mid=(r0+r1)/2; hw=(r1-r0)/2*tp
                    for r in(mid-hw,mid+hw): V.append((r*math.cos(a)-1.45,y,r*math.sin(a)))
            m_=2*(N+1)
            for j in range(N):
                b=2*j; F+=[(b,b+1,b+3,b+2),(m_+b,m_+b+2,m_+b+3,m_+b+1),(b,b+2,m_+b+2,m_+b),(b+1,m_+b+1,m_+b+3,b+3)]
            piv=bpy.data.objects.new('piv',None); link(piv); piv.location=(1.45*math.cos(a0),.02,1.45*math.sin(a0)); piv.rotation_euler=(0,-a0,0); piv.parent=K
            hinge=bpy.data.objects.new('h',None); link(hinge); hinge.parent=piv; hinge.rotation_mode='XYZ'
            o=meshobj('blade',V,F,bl); o.parent=hinge; o.rotation_euler=(.075,0,0); R['blades'].append(hinge)
        # glass
        gl,_,_=mat('lens',color=(.006,.005,.012),rough=.16,ior=1.6,coat=.25,coat_rough=.14,spec=.8); gl.node_tree.nodes; next(x for x in gl.node_tree.nodes if x.type=='BSDF_PRINCIPLED').inputs['Specular Tint'].default_value=(.55,.38,1,1)
        def dome(r,y,sag,m,name): return lathe(name,[(.36+(r-.36)*k/40,y-sag*(1-((.36+(r-.36)*k/40)/r)**2)) for k in range(41)],m,200,closed=False,smooth_angle=60)
        dome(1.66,.95,.32,gl,'l1')
        for i,(r,y) in enumerate([(1.70,.25),(1.70,.45),(1.70,.65),(1.70,.82)]): lathe('b',ringprof(r-.05-.03*i,r+.3,y,y+.06,.01),blk if i%2 else steel,200)
        # the eye: a polished bore of light rings running back into the machine
        bore,_,_=mat('bore',color=(.010,.009,.014),metal=0,rough=.42,spec=.12); lathe('bore',[(.365,.60),(.365,14)],bore,200,closed=False)
        lathe('eyelip',ringprof(.335,.385,.56,.64,.008),steel,240)
        inner,ie=emis('inner',(.46,.32,1),0); R['mats']['inner']=ie
        barrel(red,inner,blk,steel,gold)
        lathe('core',[(.0005,13.2),(.16,13.2)],red,64,closed=False)
        for r,w_ in((.50,.004),(.66,.008),(.98,.004)): 
            yy=.95-.32*(1-(r/1.66)**2)-.012; lathe('hair',ringprof(r,r+w_,yy-.004,yy,.001),red,240)
    return R
def mlights(k=1):
    area('m1',(-5,-5,6),(0,0,0),(1.0,7),900*k,(1,.96,.92)); area('m2',(6,-3,-1),(0,0,0),(.6,8),650*k,(.52,.40,1)); area('m3',(0,-7,-6),(0,0,0),(7,.4),260*k,(1,1,1))
@shot(72,16)
def s4(n):
    reset(); R=machine(True); mlights(.8)
    key(R['A'],'rotation_euler',lambda t:(0,.03*t,0),n); key(R['B'],'rotation_euler',lambda t:(0,-.10*t-.35*ss(.9,1.5,t)-.35*ss(2.1,2.6,t),0),n)
    key(R['C'],'rotation_euler',lambda t:(0,.16*t+.5*ss(1.3,2.0,t),0),n); key(R['D'],'rotation_euler',lambda t:(0,-.25*t,0),n)
    for h in R['blades']: h.rotation_euler=(0,IR0,0)
    k=area('sweep',(0,-2,6),(0,0,2.6),(.35,4),500); key(k,'location',lambda t:(-6+3.6*t,-2.4,5),n)
    key(R['mats']['violet'].inputs[1],'default_value',lambda t:16*ss(.3,1.3,t),n); key(R['mats']['tick'].inputs[1],'default_value',lambda t:.15+2.6*ss(.6,1.6,t),n)
    def cam(t):
        a=2.05-.13*t; r=2.40; return dict(loc=(3.45*math.cos(a+.42),-1.75-.10*t,3.45*math.sin(a+.42)),look=(r*math.cos(a),-.25,r*math.sin(a)),lens=40,fstop=2.0,roll=.25-.03*t)
    camera(cam,n)
@shot(108,14)
def s5(n):
    reset(); R=machine(True); mlights()
    key(R['A'],'rotation_euler',lambda t:(0,.04*t,0),n); key(R['B'],'rotation_euler',lambda t:(0,-.12*t-.52*ss(.5,1.3,t),0),n)
    key(R['C'],'rotation_euler',lambda t:(0,.18*t+.78*ss(.7,1.6,t),0),n); key(R['D'],'rotation_euler',lambda t:(0,-.2*t-.4*ss(.9,1.9,t),0),n)
    op=lambda t: lerp(IR0,IR1,ss(.9,2.1,t))
    for h in R['blades']: key(h,'rotation_euler',lambda t:(0,op(t),0),n)
    M=R['mats']; key(M['red'].inputs[1],'default_value',lambda t: 0 if t<2.0 else 3*ss(1.7,1.9,t)*(1 if not 1.95<t<2.01 else .2)+3*ss(2.6,3.6,t),n)
    key(M['inner'].inputs[1],'default_value',lambda t:7.5*ss(2.0,3.2,t),n)
    area('bl',(2.6,-1.6,2.8),(0,0,0),(.2,3),130,(.95,.95,1)).visible_glossy=False
    l=spot('rl',(0,.45,0),(0,-3,0),0,150,RED); key(l.data,'energy',lambda t:220*ss(2.0,2.3,t)+900*ss(2.7,3.7,t),n)
    k=area('sweep',(0,-3,6),(0,0,0),(.5,6),380); key(k,'location',lambda t:(6-3*t,-4,4),n)
    def cam(t):
        e=ss(-.6,3.6,t); g=clamp((t-2.45)/2.05)**2.5; y=lerp(lerp(-10.8,-6.4,e),9.0,g)
        return dict(loc=(lerp(1.7,0,e),y,lerp(-.8,0,e)),look=(0,y+5 if y>-4 else 0+1e-3,0),lens=lerp(42,22,ss(.05,.6,g)),fstop=lerp(1.8,9,ss(0,.3,g)),focus=max(4.0,-y+.15),roll=.6*g)
    camera(cam,n)
def laserplane(size,strength,axis='x'):
    """a sheet of laser light, visible as it cuts through haze"""
    m=bpy.data.materials.new('sheet'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); N=nt.nodes;L=nt.links
    e=N.new('ShaderNodeEmission'); e.inputs[0].default_value=(*RED,1); t=N.new('ShaderNodeBsdfTransparent'); a=N.new('ShaderNodeAddShader'); o=N.new('ShaderNodeOutputMaterial')
    tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); nz=N.new('ShaderNodeTexNoise'); nz.noise_dimensions='4D'; nz.inputs['Scale'].default_value=1.3; nz.inputs['Detail'].default_value=5; nz.inputs['Distortion'].default_value=.8
    L.new(tc.outputs['Object'],nz.inputs['Vector']); r=N.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value=.38; r.inputs['From Max'].default_value=.78; L.new(nz.outputs[0],r.inputs['Value'])
    mu=N.new('ShaderNodeMath'); mu.operation='MULTIPLY'; mu.inputs[1].default_value=strength; L.new(r.outputs[0],mu.inputs[0])
    ln=N.new('ShaderNodeVectorMath'); ln.operation='LENGTH'; L.new(tc.outputs['Object'],ln.inputs[0]); f=N.new('ShaderNodeMapRange'); f.inputs['From Min'].default_value=size*.48; f.inputs['From Max'].default_value=size*.1; L.new(ln.outputs['Value'],f.inputs['Value'])
    m2=N.new('ShaderNodeMath'); m2.operation='MULTIPLY'; L.new(mu.outputs[0],m2.inputs[0]); L.new(f.outputs[0],m2.inputs[1])
    L.new(m2.outputs[0],e.inputs[1]); L.new(e.outputs[0],a.inputs[0]); L.new(t.outputs[0],a.inputs[1]); L.new(a.outputs[0],o.inputs[0]); m.cycles.emission_sampling='NONE'
    h=size/2; ob=meshobj('sheet',[(-h,-h,0),(h,-h,0),(h,h,0),(-h,h,0)],[(0,1,2,3)],m); ob.visible_shadow=False; return ob,mu.inputs[1],nz.inputs['W']
def scanmat(name='gel'):
    """laser line where the sheet meets the gel; contour lines left on everything already measured"""
    nt=bpy.data.materials[name].node_tree; N=nt.nodes; L=nt.links; p=next(x for x in N if x.type=='BSDF_PRINCIPLED')
    def M(op,a,b=None,c=None):
        n=N.new('ShaderNodeMath'); n.operation=op
        for i,x in enumerate((a,b,c)):
            if x is None: continue
            if hasattr(x,'links'): L.new(x,n.inputs[i])
            else: n.inputs[i].default_value=x
        return n.outputs[0]
    g=N.new('ShaderNodeNewGeometry'); sp=N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'],sp.inputs[0]); z=sp.outputs[2]; v=N.new('ShaderNodeValue')
    dz=M('SUBTRACT',z,v.outputs[0]); line=M('LESS_THAN',M('ABSOLUTE',dz),.010); above=M('GREATER_THAN',dz,.010)
    tc=N.new('ShaderNodeTexCoord'); so=N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'],so.inputs[0])
    def lines(c,f,w): return M('LESS_THAN',M('FRACT',M('MULTIPLY',c,f)),w)
    grid=M('MAXIMUM',lines(M('ADD',z,10),17,.075),lines(M('ADD',so.outputs[0],10),17,.055)); fade=M('ADD',.35,M('MULTIPLY',2.2,M('EXPONENT',M('MULTIPLY',dz,-5.0))))
    gr=M('MULTIPLY',M('MULTIPLY',grid,above),fade); mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; L.new(line,mx.inputs[0]); mx.inputs[6].default_value=(*LUM,1); mx.inputs[7].default_value=(*RED,1)
    L.new(mx.outputs[2],p.inputs['Emission Color']); L.new(M('ADD',gr,M('MULTIPLY',line,38)),p.inputs['Emission Strength']); bpy.data.materials[name].cycles.emission_sampling='NONE'; return v.outputs[0]
@shot(90,16)
def s6(n):
    sc=reset(); R=machine(False); mlights(.7)
    key(R['A'],'rotation_euler',lambda t:(0,.05*t,0),n); key(R['B'],'rotation_euler',lambda t:(0,-.5*t,0),n); key(R['C'],'rotation_euler',lambda t:(0,.35*t,0),n); key(R['D'],'rotation_euler',lambda t:(0,-.3*t,0),n)
    o,D=seated('a',glow=3.5,q=.8,shell=(.46,.46,.49)); o.scale=(.84,)*3; key(o,'rotation_euler',lambda t:(0,0,-.75+.16*t),n)
    area('b',(0,3,1),(0,0,0),(4,1.5),160,(.7,.6,1)); area('t',(0,-1,3),(0,0,0),(4,.3),140)
    zp=scanmat(); zq=scanmat('visor'); zt=scanmat('trim'); key(zq,'default_value',lambda t: 1.35-2.7*ss(.5,3.4,t),n); key(zt,'default_value',lambda t: 1.35-2.7*ss(.5,3.4,t),n); pl,st,w=laserplane(4.0,1.0); z=lambda t: 1.35-2.7*ss(.5,3.4,t)
    key(pl,'location',lambda t:(0,0,z(t)),n); key(st,'default_value',lambda t:.75*ss(.25,.6,t)*(1-ss(3.4,3.8,t)),n); key(w,'default_value',lambda t:t*.5,n)
    key(zp,'default_value',z,n)
    # the line where the light meets the object
    lt=area('ll',(0,-1.6,0),(0,0,0),(3.2,.012),60,RED,spread=8); key(lt,'location',lambda t:(0,-1.6,z(t)),n); lt.rotation_mode='XYZ'; lt.rotation_euler=(math.pi/2,0,0); key(lt.data,'energy',lambda t:9*ss(.25,.6,t)*(1-ss(3.4,3.8,t)),n)
    def cam(t):
        e=t/4; a=-1.02+.34*e; r=7.4-1.5*e; return dict(loc=(r*math.sin(a),-r*math.cos(a),1.5-.5*e),look=(0,0,0),lens=40,fstop=1.4)
    camera(cam,n)

# ---------- the search: thousands of candidates, one survivor ----------
K=(.012,.012,.015); W_=(.78,.78,.80); N_=[(.35,(.02,.25,.05)),(.5,(.05,1.,.25)),(.7,(.7,1.,.2))]; O_=[(.35,(.35,.05,.0)),(.5,(1.,.25,.03)),(.7,(1.,.7,.2))]
VAR=[(seated,dict(shell=W_)),(astronaut,dict()),(seated,dict(shell=K,trim=(.75,.02,.03),hue=O_)),(astronaut,dict(shell=(.05,.16,.55),trim=(.9,.9,.9))),(astronaut,dict(wave=False,moon=True)),(seated,dict(shell=(.85,.28,.42),hue=N_)),(astronaut,dict(shell=K,trim=(.9,.55,.05),hue=N_)),(seated,dict(shell=(.10,.34,.72),trim=(.9,.9,.9))),
     (astronaut,dict(shell=(.62,.60,.50),trim=(.05,.35,.6),wave=False)),(seated,dict(shell=W_,visor=(.55,.22,.02),hue=O_)),(astronaut,dict(shell=(.80,.42,.05),trim=(.05,.05,.06))),(seated,dict(shell=W_,star=(1.,.62,.12))),(astronaut,dict(dark=(.75,.05,.06),trim=(.75,.05,.06))),(seated,dict(shell=(.22,.52,.36),hue=N_)),(astronaut,dict(shell=(.42,.20,.66),wave=False)),(seated,dict(shell=(.40,.40,.43),trim=(.05,.3,.9),hue=O_))]
def cardone(k):
    fn,kw=VAR[k]; sc=reset(); sc.render.resolution_x,sc.render.resolution_y=1024,768; R,D=fn('v',glow=4,**kw); R.rotation_euler=(0,0,.34)
    area('top',(0,-1.6,4),(0,0,0),(4,.6),190,(1,.98,.96)); area('back',(0,3.0,1.6),(0,0,0),(5,1.6),110,(.8,.75,1)); area('f',(-4,-4.6,1.8),(0,0,0),(.9,3),260); area('g',(4,-3,.5),(0,0,0),(.4,3),60,(.6,.45,1))
    camera(lambda t:dict(loc=(0,-9.2,.55),look=(0,0,-.02),lens=88),1); run(1,None,f'{S}/tex/w{k}',scale=50,samples=40)
def cardtex():
    import cv2; from view import load
    big=np.zeros((1536,2048,3),'f')
    for k in range(16):
        cardone(k) if not os.path.exists(f'{S}/tex/w{k}/0000.exr') else None
        r,_=load(f'{S}/tex/w{k}/0000.exr'); r=np.clip(r-.004,0,None); r=r/(1+r*.35); y,x=(k//4)*384,(k%4)*512; big[y:y+384,x:x+512]=r[:384,:512]
    yy,xx=np.mgrid[0:384,0:512]; e=np.minimum(np.minimum(xx,511-xx),np.minimum(yy,383-yy)).astype('f'); edge=np.exp(-((e-7)/2.2)**2)*.30
    for k in range(16): y,x=(k//4)*384,(k%4)*512; big[y:y+384,x:x+512]=big[y:y+384,x:x+512]*np.clip((e-10)/40,0,1)[...,None]+edge[...,None]+.004
    big=np.clip(big,0,1)**(1/2.2); cv2.imwrite(f'{S}/tex/cards.png',(big[...,::-1]*255).astype('u1'))
@shot(144,14)
def s7(n):
    if not os.path.exists(f'{S}/tex/cards.png'): cardtex()
    sc=reset(); sc.world.mist_settings.start=3; sc.world.mist_settings.depth=60
    rnd=np.random.default_rng(11); P=[];Q=[]
    # shells of cards round the camera's axis (+Y)
    for r in (3.6,5.4,7.4,9.8,12.6):
        for iy in range(46):
            m_=int(2*math.pi*r/2.05)
            for k in range(m_):
                a=2*math.pi*(k+.5*(iy%2))/m_+r; y=iy*1.55-6+rnd.normal(0,.12); rr=r+rnd.normal(0,.22)
                if rnd.random()<.12: continue
                P.append((rr*math.cos(a),y,rr*math.sin(a))); Q.append(a)
    hero=np.array([0,30.0,0]); P=np.array([p for p in P]); Q=np.array(Q); N=len(P)
    P=np.vstack([P,hero]); 
    V=np.zeros((N+1,4,3)); w,h=.80,.60
    yaw=rnd.normal(0,.12,N+1)
    for i in range(N+1):
        c=P[i]
        # every card turns to face the viewer's path
        tgt=np.array([0,c[1]-(5 if i<N else 9),0]); fz=tgt-c; fz/=np.linalg.norm(fz); up=np.array([0,0,1.]); rx=np.cross(fz,up); rx/=np.linalg.norm(rx)+1e-9; uy=np.cross(rx,fz)
        rx=-rx*-1; s=1.0 if i<N else 1.35
        for j,(sx,sy) in enumerate([(-1,-1),(1,-1),(1,1),(-1,1)]): V[i,j]=c+rx*sx*w*s*-1+uy*sy*h*s
    F=np.arange((N+1)*4).reshape(-1,4)
    m=bpy.data.materials.new('card'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); X=nt.nodes;L=nt.links
    im=X.new('ShaderNodeTexImage'); im.image=bpy.data.images.load(f'{S}/tex/cards.png'); im.image.colorspace_settings.name='sRGB'
    at=X.new('ShaderNodeAttribute'); at.attribute_name='st'; mu=X.new('ShaderNodeVectorMath'); mu.operation='MULTIPLY'; L.new(im.outputs[0],mu.inputs[0]); L.new(at.outputs['Color'],mu.inputs[1])
    p=X.new('ShaderNodeBsdfPrincipled'); p.inputs['Base Color'].default_value=(.012,.011,.018,1); p.inputs['Roughness'].default_value=.12; p.inputs['Specular IOR Level'].default_value=.10; p.inputs['Emission Strength'].default_value=1; L.new(mu.outputs[0],p.inputs['Emission Color'])
    ou=X.new('ShaderNodeOutputMaterial'); L.new(p.outputs[0],ou.inputs[0]); m.cycles.emission_sampling='NONE'
    o=meshobj('cards',V.reshape(-1,3),F,m); me=o.data; uv=me.uv_layers.new(name='u'); kind=rnd.integers(1,25,N+1); kind[-1]=0
    uvs=np.zeros((N+1,4,2))
    for i in range(N+1):
        cx,cy=kind[i]%5,4-kind[i]//5; uvs[i]=[(cx/5,cy/5),((cx+1)/5,cy/5),((cx+1)/5,(cy+1)/5),(cx/5,(cy+1)/5)]
    uv.data.foreach_set('uv',uvs.astype('f').ravel()); ca=me.color_attributes.new('st','FLOAT_COLOR','CORNER')
    ge,gs=emis('gframe',GREEN,0); hw,hh=w*1.35,h*1.35
    for nm,sz,lc in(('t',(2*hw+.04,.03,.022),(0,-.02,hh)),('b',(2*hw+.04,.03,.022),(0,-.02,-hh)),('l',(.022,.03,2*hh),(-hw,-.02,0)),('r',(.022,.03,2*hh),(hw,-.02,0))): box('gf'+nm,sz,(hero[0]+lc[0],hero[1]+lc[1]-.03,hero[2]+lc[2]),ge)
    key(gs.inputs[1],'default_value',lambda t:14*ss(4.35,4.75,t)*(1 if not 4.5<t<4.55 else .3),n)
    area('a',(0,8,20),(0,14,0),(10,40),70,(.6,.5,1)); area('b',(0,-8,3),(0,6,0),(6,1),40,(.8,.75,1))
    dist=P[:,1]; on=.05+dist/30+rnd.random(N+1)*.25; die=2.55+rnd.random(N+1)**.75*1.75; die[-1]=99
    base=np.array([1.5,1.5,1.6]); redc=np.array([7.,.25,.35]); 
    def upd(t):
        lit=np.clip((t-on)*9,0,1); fl=np.exp(-np.clip(t-on,0,9)*7)*lit*3.2
        d=np.clip(t-die,-1,9); k=np.where(d<0,1,0); rf=np.where(d>=0,np.exp(-d*8.5),0)
        c=(lit*k*(1.0)+fl*k)[:,None]*base+ (rf)[:,None]*redc+ .012
        g=ss(4.35,4.9,t); c[-1]=base*(1.2+.9*g)*lit[-1]
        full=np.ones((N+1,4,4)); full[:,:,:3]=c[:,None,:]; ca.data.foreach_set('color',full.astype('f').ravel()); me.update_tag()
    def cam(t):
        y=-4+ 20.5*(1-(1-clamp(t/6.6))**2.1); return dict(loc=(.35*math.sin(t*.6),y,.25*math.cos(t*.5)),look=(0,y+12,0) if t<0 else (0,30,0),lens=lerp(22,50,ss(3.0,6.5,t)),fstop=2.2,focus=max(3,min(30-y,lerp(9,30-y,ss(2.6,4.6,t)))),roll=.10*math.sin(t*.45))
    camera(cam,n); return upd

# ---------- the cut ----------
def fracture(size,center,count,seed=3):
    rnd=random.Random(seed); bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=size,verts=bm.verts); ps=[bm]
    def ext(b): 
        c=[v.co for v in b.verts]; return max((max(v[i] for v in c)-min(v[i] for v in c)) for i in range(3))
    while len(ps)<count:
        ps.sort(key=lambda b:-ext(b)*rnd.uniform(.75,1.25)); b=ps.pop(0)
        co=[v.co for v in b.verts]; c=sum(co,Vector())/len(co); e=[max(v[i] for v in co)-min(v[i] for v in co) for i in range(3)]; ax=e.index(max(e))
        nrm=Vector((rnd.gauss(0,.45),rnd.gauss(0,.45),rnd.gauss(0,.45))); nrm[ax]+=1; nrm.normalize(); pt=c+Vector([rnd.uniform(-.15,.15)*x for x in e])
        for sgn in(1,-1):
            q=b.copy(); g=q.verts[:]+q.edges[:]+q.faces[:]; r=bmesh.ops.bisect_plane(q,geom=g,plane_co=pt,plane_no=nrm*sgn,clear_outer=True)
            ed=[x for x in r['geom_cut'] if isinstance(x,bmesh.types.BMEdge)]
            if ed: bmesh.ops.contextual_create(q,geom=ed)
            if len(q.verts)>3: ps.append(q)
            else: q.free()
        b.free()
    out=[]
    for b in ps:
        bmesh.ops.recalc_face_normals(b,faces=b.faces); co=[v.co for v in b.verts]; c=sum(co,Vector())/len(co); bmesh.ops.translate(b,vec=-c,verts=b.verts); me=bpy.data.meshes.new('sh'); b.to_mesh(me); b.free(); out.append((me,c+Vector(center)))
    return out
@shot(168,14)
def s8(n):
    hall(); figure((-3.15,-4.2,0),-.28); dust(900,(-9,-22,0),(9,6,14),n); st=towermat(); T0=2.35   # the cut
    box('stub',(WT,WT,CUT),(0,0,CUT/2),st,.03)
    m,e=emis('num',(1,.97,.93),6); num=text3d('p','$59.99',1.04,m,loc=(0,-WT/2-.012,HT*.78))
    key(e.inputs[1],'default_value',lambda t: 6*(1-ss(T0+.05,T0+.5,t))*(1 if t<T0-.1 or int(t*24)%3 else .2),n)
    key(num,'location',lambda t:(0,-WT/2-.012,HT*.78 if t<T0+.55 else -9),n)
    g,ge=emis('src',GREEN,0); gt=text3d('g','$34.00',1.04,g,loc=(0,-WT/2-.012,CUT*.52)); key(ge.inputs[1],'default_value',lambda t:0 if t<4.6 else 2.6*ss(4.6,5.0,t)*(1 if not 4.72<t<4.77 else .2),n)
    key(gt,'location',lambda t:(0,-WT/2-.012 if t>4.55 else 0,CUT*.52),n)
    gl=area('gl',(0,-WT/2-1.2,CUT*.5),(0,0,CUT*.5),(1.5,.5),0,GREEN); gl.visible_glossy=False; key(gl.data,'energy',lambda t:26*ss(4.6,5.0,t),n)
    rnd=random.Random(8); hot,he=emis('hot',RED,0)
    for me,c in fracture((WT,WT,HT-CUT),(0,0,CUT+(HT-CUT)/2),620):
        o=bpy.data.objects.new('sh',me); me.materials.append(st); link(o); h=(c.z-CUT)/(HT-CUT)
        d=T0+.12+h*1.15+rnd.uniform(0,.22); out=Vector((c.x,c.y,0))*.55+Vector((rnd.gauss(0,.35),rnd.gauss(0,.35),0)); up=rnd.uniform(1.0,2.6); ax=[rnd.gauss(0,1.1) for _ in range(3)]; life=rnd.uniform(1.0,1.9)
        s0=int((d)*FPS)-1; e0=int((d+life)*FPS)+2
        o.location=c
        for f in [s0]+list(range(s0+1,min(e0,n+3),2)):
            q=max(0,f/FPS-d); o.location=c+out*(q**1.5)*1.1+Vector((0,0,up*q*q*.9)); o.rotation_euler=[a*q*q for a in ax]; o.scale=(max(.0001,1-ss(.15,1,q/life)),)*3
            for pth in('location','rotation_euler','scale'): o.keyframe_insert(pth,frame=f)
        if e0<n+3: o.scale=(.0001,)*3; o.keyframe_insert('scale',frame=e0+1)
    # laser: drops down the tower, stops at the true price
    z=lambda t: lerp(HT+.5,CUT,ss(.15,1.75,t))
    pl,sv,w=laserplane(22,1.0); key(pl,'location',lambda t:(0,0,z(t)),n); I=lambda t: ss(.05,.25,t)*(1+5*math.exp(-((t-T0)/.09)**2))*(1-ss(T0+.7,T0+1.6,t))
    key(sv,'default_value',lambda t:.9*I(t),n); key(w,'default_value',lambda t:t*.6,n)
    lm,le=emis('beam',(1,.12,.14),40,False); hw=WT/2+.012; v=[];f=[]
    for sgn in(-1,1): pass
    b=lathe('beamf',[(0,0)],lm,3) if False else box('beam',(WT+.05,WT+.05,.022),(0,0,0),lm); key(b,'location',lambda t:(0,0,z(t)),n); key(le.inputs[1],'default_value',lambda t:45*I(t),n)
    ll=area('lr',(0,-3.4,5),(0,0,5),(5,.05),0,RED); key(ll,'location',lambda t:(0,-3.6,z(t)),n); key(ll.data,'energy',lambda t:240*I(t),n)
    o,D=seated('a',glow=9,**HALLT); o.scale=(ASC,)*3; key(o,'location',lambda t:(0,0,lerp(HT,CUT,ss(T0+.75,4.7,t))+1.3*ASC),n); key(o,'rotation_euler',lambda t:(0,0,-.10+.03*t),n); key(D['turn'],'default_value',lambda t:(.5+.12*t,.2+.05*t,.8+.20*t),n); aura(n,lambda t:(0,0,lerp(HT,CUT,ss(T0+.75,4.7,t))+1.3*ASC),lambda t:1.)
    a1=area('halo',(0,2.2,0),(0,0,0),(3,1.5),20,(.7,.6,1)); a2=area('hf',(0,-3.0,0),(0,0,0),(3,.5),120,spread=90)
    key(a1,'location',lambda t:(0,2.2,lerp(HT+1.15,CUT+1.0,ss(T0+.75,4.7,t))+.3),n); key(a2,'location',lambda t:(-1.2,-3.2,lerp(HT+1.15,CUT+1.0,ss(T0+.75,4.7,t))+2.6),n); aim(a2,(0,0,a2.location.z-2.6))
    def cam(t):
        e=ss(T0+.5,6.6,t); d=ss(-.5,T0+.5,t); return dict(loc=(lerp(1.6,.6,e),lerp(-28+1.2*d,-16.4,e),lerp(2.4,2.6,e)),look=(lerp(0,1.25,e),0,lerp(7.35,5.3,e)),lens=lerp(27,31,e))
    camera(cam,n)

# ---------- the offer: both prices built to the same scale as the first tower ----------
@shot(164,9)
def s11(n):
    hall(); figure((.05,-1.5,0),-1.15); dust(900,(-9,-14,0),(9,6,12),n,5); bpy.data.objects['key'].visible_glossy=False; sh=area('sheen',(-6.5,-8,12),(-3.4,3,6),(2.2,10),330,(.98,.97,1),spread=60); key(sh.data,'energy',lambda t:330*(1-ss(2.3,3.3,t)),n); sh=area('sheenb',(-6.5,-8,12),(-3.4,3,6),(2.2,10),0,(.98,.97,1),spread=60); sh.visible_glossy=False; key(sh.data,'energy',lambda t:44*ss(2.3,3.3,t),n); st=towermat(); per=HT/25.99; A=25.99*per; B=4.99*per; TX,TY,BX=-3.4,3.0,2.35
    box('tower',(WT,WT,A),(TX,TY,A/2),st,.05); m,e=emis('num',(1,.97,.93),0); text3d('p','$25.99',1.04,m,loc=(TX,TY-WT/2-.012,A*.76)); key(e.inputs[1],'default_value',lambda t:5*ss(.45,.85,t)*(1 if not .62<t<.67 else .2),n)
    # the machine's own price is the one object in the film made of light
    lit,le=emis('lumen',(.80,.74,1.),0); core=box('block',(WT,WT,B),(BX,0,B/2),lit,.04); ink,_,_=mat('ink',color=(.004,.003,.008),rough=.5); tx=text3d('q','$4.99',1.10,ink,loc=(BX,-WT/2-.014,B*.52),font='Archivo-disp')
    key(tx,'location',lambda t:(BX,-WT/2-.014 if t>2.72 else 0,B*.52),n)
    on=lambda t:ss(2.75,3.35,t)*(1 if not 2.95<t<3.0 else .35); key(le.inputs[1],'default_value',lambda t:.004+1.15*on(t),n)
    gl=area('spill',(BX,-WT/2-.3,B*.5),(BX,-6,0),(2.2,2.0),0,(.80,.74,1.)); key(gl.data,'energy',lambda t:150*on(t),n); g2=area('side',(BX-WT/2-.1,-.4,B*.5),(-4,-.8,.8),(1.8,2.0),0,(.80,.74,1.)); key(g2.data,'energy',lambda t:120*on(t),n)
    def cam(t):
        e=ss(1.1,4.6,t); d=t/6.25; return dict(loc=(lerp(-5.2,.7,e),lerp(-11.5,-19.6,e)+.7*d,lerp(1.1,2.1,e)),look=(lerp(-3.3,.35,e),0,lerp(5.0,4.05,e)),lens=lerp(27,30,e))
    camera(cam,n)

# ---------- the reveal: the pillars of the hall were prices all along ----------
Y12=lambda t:-34+28*ss(.85,1.75,t)+218*clamp((t-1.35)/2.75)**2.3          # where the red line is, going away from us
@shot(138,9)
def s12(n):
    sc=reset(); sc.world.mist_settings.start=14; sc.world.mist_settings.depth=210; rnd=random.Random(4); figure((-1.15,-15.2,0),.06)
    fl=pbr('floor','concrete_floor_worn_001',.22,(.05,.50),(.14,.135,.165),1,puddle=True); box('floor',(420,330,.2),(0,130,-.1),fl); st=pbr('stone','brushed_concrete_03',.16,(.12,.55),(.085,.082,.105),1.,coat=.3)
    # the scan: whatever stands on the line burns red for the instant it is measured
    socks=[]
    for m in (fl,st):
        nt=m.node_tree; N=nt.nodes; L=nt.links; p=next(x for x in N if x.type=='BSDF_PRINCIPLED'); g=N.new('ShaderNodeNewGeometry'); sp=N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'],sp.inputs[0])
        d=N.new('ShaderNodeMath'); d.operation='SUBTRACT'; L.new(sp.outputs['Y'],d.inputs[0]); a=N.new('ShaderNodeMath'); a.operation='ABSOLUTE'; L.new(d.outputs[0],a.inputs[0])
        r=N.new('ShaderNodeMapRange'); L.new(a.outputs[0],r.inputs['Value']); r.inputs['To Min'].default_value=1; r.inputs['To Max'].default_value=0; r.inputs['From Min'].default_value=.0; r.inputs['From Max'].default_value=.2
        q=N.new('ShaderNodeMath'); q.operation='POWER'; q.inputs[1].default_value=2.2; L.new(r.outputs[0],q.inputs[0]); k=N.new('ShaderNodeMath'); k.operation='MULTIPLY'; k.inputs[1].default_value=60; L.new(q.outputs[0],k.inputs[0])
        p.inputs['Emission Color'].default_value=(*RED,1); L.new(k.outputs[0],p.inputs['Emission Strength']); m.cycles.emission_sampling='NONE'
        key(d.inputs[1],'default_value',Y12,n); key(r.inputs['From Max'],'default_value',lambda t:.10+max(0,Y12(t))*.014,n)
    lit,_=emis('true',(.05,.85,.52),3.4); V=[];F=[]; when=lambda y:next((f/FPS for f in range(-1,n*4) if Y12(f/FPS)>=y),99)
    def slab(x,y,z,w):
        b=len(V); h=w/2; V.extend([(x-h,y-h,z),(x+h,y-h,z),(x+h,y+h,z),(x-h,y+h,z),(x-h,y-h,z-.10),(x+h,y-h,z-.10),(x+h,y+h,z-.10),(x-h,y+h,z-.10)]); F.extend([tuple(b+i for i in q) for q in ((0,1,2,3),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0))])
    for j in range(34):
        y=-4+j*6.2
        for i in range(-11,12):
            x=i*5.6+rnd.uniform(-.5,.5)+(2.8 if j%2 else 0)
            if abs(x)<2.6 and y<14: continue
            H=rnd.uniform(6.5,17)*(1 if rnd.random()<.85 else 1.35); w=rnd.choice((2.0,2.4,2.4,2.8))
            if rnd.random()<.16: box('fair',(w,w,H),(x,y,H/2),st,.05,seg=1); continue        # a fair price is left standing
            c=H*rnd.uniform(.16,.52); box('true',(w,w,c),(x,y,c/2),st,.04,seg=1); slab(x,y,c+.03,w*.94)
            o=box('false',(w,w,H-c),(x,y,0),st,.05,seg=1); t0=when(y)+.05; v=rnd.uniform(.85,1.25); tilt=(rnd.uniform(-.10,.10),rnd.uniform(-.10,.10)); z0=c+(H-c)/2
            for f in range(-1,n+2):
                u=max(0,f/FPS-t0)*v; 
                if f>-1 and u==0 and (f+1)/FPS<=t0: continue
                o.location=(x,y,z0+.55*ss(0,.5,u)+7.5*u**2.4); o.rotation_euler=(tilt[0]*u*u,tilt[1]*u*u,0); o.keyframe_insert('location',frame=f); o.keyframe_insert('rotation_euler',frame=f)
    meshobj('trues',V,F,lit); dust(700,(-12,-20,0),(12,6,14),n,8)
    e,_=emis('slit',(.62,.55,1),7); box('slit',(.9,.1,70),(0,236,35),e)
    for i in range(6): area(f'c{i}',(0,4+i*34,52),(0,4+i*34,0),(60,2),62000,(.62,.62,1),spread=70)
    area('moon',(-60,-30,60),(0,40,0),(30,30),120000,(.55,.52,1)).visible_glossy=False; area('rim',(10,30,20),(-2,-10,2),(2,18),9000,(.50,.38,1))
    glow=area('glow',(-2.6,-11.6,2.6),(-1.15,-15.2,1.2),(.5,3),150,(.55,.45,1)); glow.visible_glossy=False
    def cam(t):
        e=ss(.75,4.3,t); d=t/5.75
        return dict(loc=(lerp(.35,0,e),lerp(-20.2,-27.5,e)+1.2*d,lerp(1.55,25.5,e)),look=(0,lerp(6,52,e),lerp(3.6,10.15,e)),lens=lerp(27,25,e))
    camera(cam,n)

# ---------- the mark ----------
@shot(234,14)
def s9(n):
    """The same city, still climbing. From high enough the prices that were left standing are the mark:
    the red line opens from the middle, as it did in the first second, and what it passes tells you what it is."""
    sc=reset(); K=10; sc.world.mist_settings.start=20; sc.world.mist_settings.depth=400
    def bez(p0,p1,p2,p3,k=28): return [tuple((1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*c+t**3*d for a,b,c,d in zip(p0,p1,p2,p3)) for t in [i/k for i in range(1,k+1)]]
    outer=[(128,88),(128,312),(240,312)]+bez((240,312),(296,312),(326,280),(326,252))+bez((326,252),(326,228),(310,208),(286,200))+bez((286,200),(306,192),(318,174),(318,152))+bez((318,152),(318,122),(294,88),(244,88))
    h1=[(164,108),(240,108)]+bez((240,108),(278,108),(296,126),(296,152))+bez((296,152),(296,178),(278,192),(240,192))+[(164,192)]
    h2=[(164,212),(246,212)]+bez((246,212),(288,212),(304,230),(304,252))+bez((304,252),(304,274),(286,292),(246,292))+[(164,292)]
    tf=lambda P:np.array([((x-223)/80*K,-(y-200)/80*K) for x,y in P])
    def inside(P,x,y):
        P=tf(P); c=np.zeros(x.shape,bool)
        for (x0,y0),(x1,y1) in zip(P,np.roll(P,-1,0)):
            if y0!=y1: c^=((y0>y)!=(y1>y))&(x<(x1-x0)*(y-y0)/(y1-y0)+x0)
        return c
    rng=np.random.default_rng(9); p=.75; gx,gy=np.meshgrid(np.arange(-82,82,p),np.arange(-52,40,p),indexing='ij'); gx=gx.ravel(); gy=gy.ravel(); m=len(gx)
    isb=inside(outer,gx,gy)&~inside(h1,gx,gy)&~inside(h2,gx,gy); w=np.where(isb,.62,rng.choice((.42,.52,.62),m)); hz=np.where(isb,rng.uniform(3.6,5.2,m),rng.uniform(.5,5.,m)); tall=~isb&(rng.random(m)<.07); hz[tall]=rng.uniform(6,14,tall.sum()); tall|=isb&(rng.random(m)<.07)
    far=np.exp(-(gx/46)**2)*np.where(gy<-15,np.exp(-((gy+15)/5.5)**2),np.exp(-(np.maximum(gy-14,0)/16)**2)); on=(rng.random(m)<.60)&~tall; pre=rng.uniform(.25,1.,m)**1.5*far*on
    br=np.where(isb,rng.uniform(.62,1.0,m)+(rng.random(m)<.10)*.9,pre)
    c=np.array([(-1,-1),(1,-1),(1,1),(-1,1)]); xy=np.stack([gx,gy],1)[:,None]+c[None]*(w/2)[:,None,None]; V=np.concatenate([np.concatenate([xy,np.zeros((m,4,1))],2),np.concatenate([xy,np.repeat(hz[:,None,None],4,1)],2)],1).reshape(-1,3); b=np.arange(m)[:,None]*8
    side=np.concatenate([b+np.array(q) for q in ((0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7))]); top=b+np.array((4,5,6,7)); st,_,_=mat('st',color=(.16,.155,.20),rough=.5,coat=.2)
    # every top knows how bright it is, and whether it belongs to the mark
    tm,nt,pr=mat('tops',color=(.07,.068,.09),rough=.5); N=nt.nodes; L=nt.links
    def mt(op,*a):
        q=N.new('ShaderNodeMath'); q.operation=op
        for i,x in enumerate(a):
            if isinstance(x,(int,float)): q.inputs[i].default_value=x
            else: L.new(x,q.inputs[i])
        return q.outputs[0]
    at=N.new('ShaderNodeAttribute'); at.attribute_name='lit'; se=N.new('ShaderNodeSeparateColor'); L.new(at.outputs['Color'],se.inputs[0]); B_,I_,Q_=se.outputs   # its light once the line has passed, the mark or not, its light before
    ge=N.new('ShaderNodeNewGeometry'); sp=N.new('ShaderNodeSeparateXYZ'); L.new(ge.outputs['Position'],sp.inputs[0]); fr=N.new('ShaderNodeValue'); tv=N.new('ShaderNodeValue')
    key(fr.outputs[0],'default_value',lambda t:-2.4+62*clamp((t-.22)/1.25)**1.7,n); key(tv.outputs[0],'default_value',lambda t:t,n)
    d=mt('SUBTRACT',fr.outputs[0],mt('ABSOLUTE',sp.outputs[1])); ps=N.new('ShaderNodeMapRange'); ps.interpolation_type='SMOOTHSTEP'; L.new(d,ps.inputs[0]); ps.inputs[1].default_value=0; ps.inputs[2].default_value=2.6; P_=ps.outputs[0]
    edge=mt('POWER',mt('MAXIMUM',mt('SUBTRACT',1,mt('ABSOLUTE',mt('DIVIDE',mt('SUBTRACT',d,.5),1.05))),0),2)
    rad=mt('SQRT',mt('ADD',mt('POWER',sp.outputs[0],2),mt('POWER',sp.outputs[1],2))); wave=mt('POWER',mt('MULTIPLY_ADD',mt('SINE',mt('SUBTRACT',mt('MULTIPLY',rad,.16),mt('MULTIPLY',tv.outputs[0],1.9))),.5,.5),5)
    shine=mt('MULTIPLY_ADD',mt('SINE',mt('SUBTRACT',mt('MULTIPLY',mt('ADD',sp.outputs[0],sp.outputs[1]),.20),mt('MULTIPLY',tv.outputs[0],1.5))),.30,1.)
    city=mt('MULTIPLY',mt('SUBTRACT',1,mt('MULTIPLY',P_,mt('SUBTRACT',.86,mt('MULTIPLY',wave,.30)))),1.7); mark=mt('ADD',mt('MULTIPLY',mt('MULTIPLY',mt('SUBTRACT',1,P_),1.7),Q_),mt('MULTIPLY',mt('MULTIPLY',mt('MULTIPLY',P_,shine),2.5),B_))
    stn=mt('ADD',mt('MULTIPLY',mt('MULTIPLY',mt('SUBTRACT',1,I_),city),B_),mt('MULTIPLY',I_,mark))
    def mix(f,a,b_):
        q=N.new('ShaderNodeMix'); q.data_type='RGBA'; L.new(f,q.inputs[0])
        for i,v in ((6,a),(7,b_)): (setattr(q.inputs[i],'default_value',(*v,1)) if isinstance(v,tuple) else L.new(v,q.inputs[i]))
        return q.outputs[2]
    hot=mt('MULTIPLY',mt('MAXIMUM',mt('SUBTRACT',B_,.95),0),1.3); col=mix(mt('MULTIPLY',I_,P_),(.03,.80,.46),mix(hot,(.27,.155,1.),LUM)); e=N.new('ShaderNodeVectorMath'); e.operation='SCALE'; L.new(col,e.inputs[0]); L.new(stn,e.inputs['Scale'])
    r=N.new('ShaderNodeVectorMath'); r.operation='SCALE'; r.inputs[0].default_value=RED; L.new(mt('MULTIPLY',edge,6.5),r.inputs['Scale']); s_=N.new('ShaderNodeVectorMath'); s_.operation='ADD'; L.new(e.outputs[0],s_.inputs[0]); L.new(r.outputs[0],s_.inputs[1]); L.new(s_.outputs[0],pr.inputs['Emission Color']); pr.inputs['Emission Strength'].default_value=1; tm.cycles.emission_sampling='NONE'
    def mesh(name,F,mm,lit=None):
        me=bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set('co',V.astype('f').ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index',F.astype('i').ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(0,F.size,4,dtype='i')); me.update(calc_edges=True); me.materials.append(mm)
        if lit is not None: a=me.attributes.new('lit','FLOAT_COLOR','CORNER'); a.data.foreach_set('color',np.repeat(lit,4,0).astype('f').ravel())
        return link(bpy.data.objects.new(name,me))
    mesh('sides',side,st); mesh('tops',top,tm,np.stack([br,isb*1.,pre,br*0+1],1))
    fm,_,_=mat('fl',color=(.02,.02,.028),rough=.35); box('floor',(260,200,.2),(0,0,-.1),fm)
    # the outline that makes it a mark and not only a shape
    wm,we=emis('edge',LUM,0,False)
    for Q in (outer,h1,h2):
        cu=bpy.data.curves.new('e','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.085; cu.bevel_resolution=2; s=cu.splines.new('POLY'); T=tf(Q); s.points.add(len(T)-1); s.use_cyclic_u=True
        for i,(x,y) in enumerate(T): s.points[i].co=(x,y,5.3,1)
        o=bpy.data.objects.new('e',cu); cu.materials.append(wm); link(o)
        for g,h in ((-1,True),(17,False)): o.hide_render=h; o.keyframe_insert('hide_render',frame=g)
    key(we.inputs[1],'default_value',lambda t:5.5*ss(.58,1.6,t),n)
    lm,le=emis('beam',(1,.10,.12),0,False); ln=box('beam',(K,.17,.17),(0,0,5.9),lm); key(ln,'scale',lambda t:(max(.001,3.75*ss(.25,.85,t)),1,1),n); key(le.inputs[1],'default_value',lambda t:60*ss(.2,.35,t)*(1+1.5*math.exp(-((t-.85)/.12)**2)),n)
    r=area('rl',(0,0,9),(0,0,0),(34,.6),0,RED); key(r.data,'energy',lambda t:5200*ss(.25,.85,t),n)
    k=area('moon',(-60,60,42),(0,-4,0),(90,16),90000,(.60,.55,1)); k2=area('rim',(95,10,34),(10,-6,0),(12,90),34000,(.50,.36,1))
    def cam(t):
        e=eout(t/1.9,3.2); a=math.radians(47*(1-ss(-.7,1.45,t))); D=lerp(62,186,e)+6*t/9.75
        return dict(loc=(0,-D*math.sin(a)-.01,5+D*math.cos(a)),look=(0,0,5),lens=50,shift=-.062)
    camera(cam,n)
def rrect(w,h,r,k=14):
    P=[]
    for cx,cy,a0 in((w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)):
        P+=[(cx+r*math.cos(math.radians(a0+90*i/k)),cy+r*math.sin(math.radians(a0+90*i/k))) for i in range(k+1)]
    return P
def plate(name,w,h,r,y0,y1,m,bev=0):
    c=bpy.data.curves.new(name,'CURVE'); c.dimensions='2D'; c.fill_mode='BOTH'; c.extrude=(y1-y0)/2-bev; c.bevel_depth=bev; c.bevel_resolution=5; c.offset=-bev
    P=rrect(w,h,r); q=c.splines.new('POLY'); q.points.add(len(P)-1); q.use_cyclic_u=True
    for i,p in enumerate(P): q.points[i].co=(*p,0,1)
    o=bpy.data.objects.new(name,c); c.materials.append(m); o.rotation_euler=(math.pi/2,0,0); o.location=(0,(y0+y1)/2,0); return link(o)
# ---------- a phone as they are made now: satin titanium, even borders, the camera pill, the bars that never leave the screen ----------
PW,PH=1.55,3.27; SW,SH=PW-.085,PH-.085; SY=1/(SW*1902/852)              # one page of screen, at its true proportions
def smartphone(screen,status):
    fr,nt,p=mat('titanium',color=(.42,.405,.39),metal=1,rough=.30,aniso=.35); N=nt.nodes; L=nt.links; tc=N.new('ShaderNodeTexCoord'); sx=N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'],sx.inputs[0])
    def mt(op,a,b=None):
        q=N.new('ShaderNodeMath'); q.operation=op; q.inputs[0].default_value=a if isinstance(a,(int,float)) else 0
        if not isinstance(a,(int,float)): L.new(a,q.inputs[0])
        if b is not None:
            if isinstance(b,(int,float)): q.inputs[1].default_value=b
            else: L.new(b,q.inputs[1])
        return q.outputs[0]
    by=mt('LESS_THAN',mt('ABSOLUTE',mt('SUBTRACT',mt('ABSOLUTE',sx.outputs[1]),PH/2-.33)),.0085); ln=N.new('ShaderNodeMix'); ln.data_type='RGBA'; L.new(by,ln.inputs[0]); ln.inputs[6].default_value=(.42,.405,.39,1); ln.inputs[7].default_value=(.13,.125,.12,1); L.new(ln.outputs[2],p.inputs['Base Color']); L.new(mt('SUBTRACT',1,by),p.inputs['Metallic'])
    gn=N.new('ShaderNodeTexNoise'); gn.inputs['Scale'].default_value=260; bu=N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.035; bu.inputs['Distance'].default_value=.002; L.new(tc.outputs['Object'],gn.inputs['Vector']); L.new(gn.outputs[0],bu.inputs['Height']); L.new(bu.outputs[0],p.inputs['Normal'])
    gl,_,_=mat('bezel',color=(.0025,.0025,.003),rough=.04,coat=1,coat_rough=.015); pm,_,_=mat('pill',color=(.0008,.0008,.001),rough=.10,spec=.25)
    O=[plate('body',PW,PH,.292,-.088,.088,fr,.042),plate('face',PW-.026,PH-.026,.279,-.0945,-.05,gl,.006),plate('scr',SW,SH,.250,-.0958,-.0948,screen),plate('pill',.425,.122,.0605,-.0967,-.0952,pm)]; zt=SH/2-.052-.061; O[3].location.z=zt
    lm,_,_=mat('lens',color=(.006,.008,.022),rough=.03,coat=1,coat_rough=.01); l1=plate('lens',.058,.058,.0289,-.0972,-.0960,lm); l1.location.x=.145; l1.location.z=zt; O.append(l1)
    for x,z,h in ((1,.40,.50),(-1,.84,.15),(-1,.50,.29),(-1,.13,.29)): q=plate('btn',.05,h,.024,-.036,.036,fr,.010); q.location=(x*(PW/2-.010),0,z); O.append(q)
    m=bpy.data.materials.new('bars'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); N=nt.nodes; L=nt.links; tc=N.new('ShaderNodeTexCoord'); im=N.new('ShaderNodeTexImage'); im.image=bpy.data.images.load(f'{S}/tex/{status}'); im.extension='CLIP'; L.new(tc.outputs['UV'],im.inputs[0]); e=N.new('ShaderNodeEmission'); e.inputs[1].default_value=1.25; L.new(im.outputs[0],e.inputs[0]); tr=N.new('ShaderNodeBsdfTransparent'); mx=N.new('ShaderNodeMixShader'); L.new(im.outputs[1],mx.inputs[0]); L.new(tr.outputs[0],mx.inputs[1]); L.new(e.outputs[0],mx.inputs[2]); o=N.new('ShaderNodeOutputMaterial'); L.new(mx.outputs[0],o.inputs[0])
    h=SW*.13; z0=zt-h/2-.004; me=bpy.data.meshes.new('bars'); me.from_pydata([(-SW/2,-.0964,z0),(SW/2,-.0964,z0),(SW/2,-.0964,z0+h),(-SW/2,-.0964,z0+h)],[],[(0,1,2,3)]); uv=me.uv_layers.new(); [setattr(uv.data[i],'uv',c) for i,c in enumerate(((0,0),(1,0),(1,1),(0,1)))]; me.materials.append(m); bo=bpy.data.objects.new('bars',me); link(bo); O.append(bo)
    hm,_=emis('home',(.92,.92,.95),1.0,False); hb=plate('home',.50,.0185,.0092,-.0966,-.0960,hm); hb.location.z=-SH/2+.034; O.append(hb); return O
# ---------- a real right hand (WebXR generic hand, MIT), its pose solved in hand.py ----------
# ---------- the moment everyone knows: late, in bed. Only the room comes from here (plate.py); the hand and the phone are a picture (shot0.py) ----------
FL=(.55,1.0,1.42,1.82,2.28)                                             # the flicks of the thumb that move the feed
def feedpos(t): return sum(1-(1-clamp((t-f)/(.34 if i<4 else .62)))**3.2 for i,f in enumerate(FL))
@shot(271,9)
def s0(n):
    sc=reset(); root=bpy.data.objects.new('phone',None); link(root); PX=1.30
    m=bpy.data.materials.new('screen'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); N=nt.nodes; L=nt.links; tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); NP=6; mp.inputs['Scale'].default_value=(1/SW,SY/NP,1); L.new(tc.outputs['Object'],mp.inputs[0])
    i=N.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(f'{S}/tex/feed.png'); i.extension='EXTEND'; L.new(mp.outputs[0],i.inputs[0]); mp.inputs['Location'].default_value=(.5,0,0)
    for f in range(-1,n+2): mp.inputs['Location'].default_value[1]=1-(.5+feedpos(f/FPS))/NP; mp.inputs['Location'].keyframe_insert('default_value',index=1,frame=f)
    P=N.new('ShaderNodeBsdfPrincipled'); P.inputs['Base Color'].default_value=(.004,.004,.006,1); P.inputs['Roughness'].default_value=.12; P.inputs['Coat Weight'].default_value=.5; P.inputs['Coat Roughness'].default_value=.05; L.new(i.outputs[0],P.inputs['Emission Color']); P.inputs['Emission Strength'].default_value=1.5; o=N.new('ShaderNodeOutputMaterial'); L.new(P.outputs[0],o.inputs[0])
    for q in smartphone(m,'status0.png'): q.parent=root
    key(root,'location',lambda t:(PX+.012*math.sin(t*1.7),0,.10+.018*math.sin(t*1.25+.5)+.016*sum(ss(f,f+.1,t)*(1-ss(f+.1,f+.35,t)) for f in FL)),n); key(root,'rotation_euler',lambda t:(-.10+.010*math.sin(t*1.1),.012*math.sin(t*1.5),-.16+.012*math.sin(t*.9)),n)
    # the room: a duvet in the light of the screen, an LED strip, a string of warm bulbs, the city outside
    gx,gy=np.meshgrid(np.linspace(-11,13,260),np.linspace(-3.5,14,190),indexing='ij'); rng=np.random.default_rng(3); h=np.zeros_like(gx)
    for k in range(26): a_=rng.uniform(0,3.14); fr_=rng.uniform(.35,1.5); ph=rng.uniform(0,6.3); w=np.sin((gx*np.cos(a_)+gy*np.sin(a_))*fr_+ph+1.3*np.sin(gx*.5+k)); h+=np.sign(w)*np.abs(w)**1.6*.20/(fr_+.4)**1.1
    h=-2.55+.42*h+.055*np.maximum(gy,0)**1.15; v=np.stack([gx,gy,h],-1).reshape(-1,3); nx,ny=gx.shape; ii=(np.arange(nx-1)[:,None]*ny+np.arange(ny-1)[None]).ravel(); cl,_,cp=mat('duvet',color=(.42,.39,.50),rough=.92); cp.inputs['Sheen Weight'].default_value=.4; meshobj('duvet',v,np.stack([ii,ii+ny,ii+ny+1,ii+1],-1),cl,True)
    wl,_,_=mat('wall',color=(.16,.14,.20),rough=.9); box('wall',(90,.2,50),(0,30,8),wl); led,_=emis('led',(.55,.16,1),16); box('led',(70,.12,.16),(0,29.6,8.2),led); area('ledw',(0,29,8),(0,30,5),(60,1),5200,(.52,.17,1)); pk,_=emis('pink',(1,.12,.42),9); box('led2',(.16,.12,26),(-4.3,29.6,-4),pk)
    wm,_=emis('bulb',(1,.55,.20),26); r_=random.Random(5)
    for k in range(30): x=-24+k*1.75; z=5.2-1.6*abs(math.sin(k*.52))+r_.uniform(-.2,.2); lathe('b',[(.0,-.13),(.10,-.09),(.13,0),(.10,.09),(.0,.13)],wm,10,closed=False).location=(x,27.5,z)
    k=area('k',(-4.2,-3.2,4.5),(PX,0,-1),(1.2,4),260,(.62,.50,1)); area('r',(5.2,3.4,1.8),(PX,0,-.4),(.6,5),330,(.52,.22,1)); area('w',(-3.2,4.5,1.5),(PX,0,0),(.8,4),120,(1,.55,.30))
    TZ=.10+(.5-.4285)/SY
    def cam(t):
        e=ss(-.4,8.6,t); g=clamp((t-9.92)/1.32)**2.7; loc=[lerp(.62,.52,e)+.02*math.sin(t*.8),lerp(-7.3,-5.35,e),lerp(.45,.02,e)+.015*math.sin(t*1.3)]; look=[lerp(.40,.28,e),0,lerp(-.07,-.28,e)]
        tgt=(PX-.02,-.13,TZ); loc=[lerp(l,q,g) for l,q in zip(loc,(tgt[0],-.52,tgt[2]))]; gl_=ss(0,.35,g); look=[lerp(l,q,gl_) for l,q in zip(look,tgt)]
        dist=max(.3,abs(loc[1])-.1); return dict(loc=loc,look=look,lens=lerp(40,34,e),fstop=lerp(.16,.8,ss(0,.6,g)),focus=dist,roll=-.42*ss(.05,.9,g))
    camera(cam,n)
if __name__=='__main__':
    import argparse; a=argparse.ArgumentParser(); a.add_argument('shots'); a.add_argument('--frames'); a.add_argument('--scale',type=int,default=100); a.add_argument('--samples',type=int); a.add_argument('--stride',default='0,1'); a.add_argument('--out',default=S+'/frames'); a=a.parse_args()
    for s in a.shots.split(','):
        fn,n,sm=SHOTS[s]; u=fn(n); run(n,u,f'{a.out}/{s}',[int(x) for x in a.frames.split(',')] if a.frames else list(range(int(a.stride.split(',')[0]),n,int(a.stride.split(',')[1]))),a.scale,a.samples or sm)
