"""Two scenes made again: the balance (one thing, two prices) and the answer (what sellers say, and what it says back)."""
import shots, shots2; from shots import *; import modern as M_
from shots2 import thing
figure=shots.figure

# ---------- one thing, two prices: the same product on both pans, and the beam does not stay level ----------
REL=1.72                      # the beam is let go
def swing(t,d=0.):
    """the angle of a beam let go at REL+d: it falls, goes a little past, and settles"""
    x=t-REL-d
    if x<=0: return .004*math.sin(1.7*t+d*9)
    return 1-math.exp(-2.6*x)*(math.cos(5.6*x)+.46*math.sin(5.6*x))
def balance(k,y,r,n,d,sc_=1.,tmax=.215,first=False):
    """a hanging balance, the product k on each pan. Returns nothing; everything is keyed"""
    L=4.5*sc_; ZB=6.7*sc_+(1-sc_)*3.2; DROP=3.3*sc_; PR=1.32*sc_
    st,_,_=mat('bal_steel',color=(.012,.012,.016),metal=1,rough=.22,coat=.6,coat_rough=.05) if 'bal_steel' not in bpy.data.materials else (bpy.data.materials['bal_steel'],0,0)
    pn,_,_=mat('bal_pan',color=(.020,.019,.026),metal=.9,rough=.12,coat=1,coat_rough=.03) if 'bal_pan' not in bpy.data.materials else (bpy.data.materials['bal_pan'],0,0)
    wi,_,_=mat('bal_wire',color=(.55,.54,.60),metal=1,rough=.25) if 'bal_wire' not in bpy.data.materials else (bpy.data.materials['bal_wire'],0,0)
    le,_=emis(f'bal_line{y}',LUM,3.2)
    piv=bpy.data.objects.new('piv',None); link(piv); piv.location=(0,y,ZB); th=lambda t:tmax*swing(t,d)
    key(piv,'rotation_euler',lambda t:(0,th(t),0),n)
    for o in (box('beam',(2*L+.5,.16*sc_,.26*sc_),(0,0,0),st,.03*sc_),box('line',(2*L+.3,.02,.016*sc_),(0,-.085*sc_-.006,.07*sc_),le),lathe('hub',ringprof(.001,.34*sc_,-.14*sc_,.14*sc_,.03*sc_),st,96)): o.parent=piv
    box('rod',(.07*sc_,.07*sc_,30),(0,y,ZB+15),st)
    for s in(-1,1):
        h=bpy.data.objects.new('hang',None); link(h)
        key(h,'location',lambda t,s=s:(s*L*math.cos(th(t)),y,ZB-s*L*math.sin(th(t))),n)
        key(h,'rotation_euler',lambda t,s=s:(0,.05*s*math.exp(-1.6*max(0,t-REL-d))*math.sin(4.2*max(0,t-REL-d)),0),n)
        pan=lathe('pan',[(.001,-.05),(PR-.03,-.05),(PR,-.02),(PR,.03),(PR-.02,.05),(PR-.10,.035),(.001,.035)],pn,128,closed=False,smooth_angle=50); pan.rotation_euler=(math.pi/2,0,0); pan.location=(0,0,-DROP); pan.parent=h
        rc=RED if s>0 else LUM; rm,re=emis(f'ring{y}{s}',rc,0 if s>0 else 2.6); rg=lathe('ring',ringprof(PR-.012,PR+.014,-.012,.012,.004),rm,128); rg.rotation_euler=(math.pi/2,0,0); rg.location=(0,0,-DROP-.065*sc_); rg.parent=h
        if s>0:
            wm,we=emis(f'ringw{y}',LUM,2.6); r2=lathe('ringw',ringprof(PR-.012,PR+.014,-.012,.012,.004),wm,128); r2.rotation_euler=(math.pi/2,0,0); r2.location=(0,0,-DROP-.065*sc_); r2.parent=h
            on=lambda t:ss(REL+d+.10,REL+d+.42,t); key(re.inputs[1],'default_value',lambda t:16*on(t),n); key(we.inputs[1],'default_value',lambda t:2.6*(1-on(t)),n)
            a=area(f'red{y}',(L,y,ZB-DROP-.5),(L,y,-2),(PR*1.6,PR*1.6),0,RED,spread=150); a.parent=h; a.location=(0,0,-DROP-.2); a.rotation_mode='XYZ'; a.rotation_euler=(0,0,0); a.visible_glossy=False; key(a.data,'energy',lambda t:(520 if first else 260)*sc_*sc_*on(t),n)
        for i in range(3):
            a_=2*math.pi*(i/3)+math.pi/2; px,py=(PR-.05)*math.cos(a_),(PR-.05)*math.sin(a_); v=Vector((px,py,-DROP)); ln=v.length; w=box('wire',(.014*sc_,.014*sc_,ln),(px/2,py/2,-DROP/2),wi); w.rotation_mode='QUATERNION'; w.rotation_quaternion=v.to_track_quat('Z','Y'); w.parent=h
        e,obs=thing(k,r*sc_); e.parent=h; lo=min((o.matrix_world@v.co).z for o in obs for v in o.data.vertices); e.location=(0,0,-DROP+.04-lo); e.rotation_euler=(0,0,TURN1.get(k,0)-s*math.atan(L/(13.5+y)))
        x=s*L; z=ZB-DROP+r*sc_
        p=PW.get(k,1.)*sc_*sc_
        a=area(f'top{y}{s}',(x-.4*s,y-1.2,z+3.0*sc_),(x,y,z),(2.2*sc_,.9*sc_),105*p,(1,.98,.96),spread=110)
        a=area(f'rim{y}{s}',(x+1.9*sc_,y+2.4*sc_,z+.8),(x,y,z),(.45*sc_,2.6*sc_),760*p,(.52,.40,1)); a.visible_glossy=False
        if first: a=area(f'fill{y}{s}',(x-2.6,y-3.4,z-.2),(x,y,z),(.5,2.8),150*p,(.9,.9,1))
HT=dict(headphones=.86,tumbler=1.0,smartwatch=.98,earbuds=.72,perfume=.98,blender=1.0); TURN1=dict(headphones=.0,smartwatch=.25,mid_century_lounge_chair=.10); PW=dict(mid_century_lounge_chair=1.5,Camera_01=1.8,Ukulele_01=1.6,boombox=1.7,headphones=.20,earbuds=.16,smartwatch=1.2,perfume=.8,tumbler=.26,blender=1.)
ROW=[('mid_century_lounge_chair',0,1.30,1.),('Camera_01',15,1.12,1.),('Ukulele_01',34,1.45,1.)]
def recolour():
    """our own products in the film's colours: black, white, steel"""
    for nm,c in(('tb_coat',(.83,.82,.86)),('hp_shell',(.86,.85,.87)),('b_b',(.05,.05,.06))):
        for m in bpy.data.materials:
            if m.name.startswith(nm): next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED').inputs['Base Color'].default_value=(*c,1)
@shot(114,12)
def s1(n):
    """Everything you buy has two prices: a row of balances down the hall, the same thing on both pans. Let go, each tips the same way"""
    sc=hall(); bpy.data.objects['key'].data.energy=0; bpy.data.objects['rim'].data.energy=0
    se=bpy.data.materials['slit'].node_tree; next(x for x in se.nodes if x.type=='EMISSION').inputs[1].default_value=0
    for i in range(5): bpy.data.objects[f'c{i}'].data.energy=2600
    for x in(-1,1): area('deep',(x*4,52,8),(x*13,63,8),(9,16),9000,(.36,.22,1),spread=140)
    for i,(k,y,r,s_) in enumerate(ROW): balance(k,y,r,n,.20*i,s_,first=i==0)
    for o in bpy.data.objects:
        if o.type=='MESH' and any(m and m.name.startswith('slit') for m in o.data.materials): o.hide_render=True
    recolour(); dust(600,(-9,-14,0),(9,20,10),n)
    def cam(t):
        e=ss(-.6,4.75,t); return dict(loc=(lerp(-1.5,-.35,e),lerp(-12.2,-14.8,e),lerp(3.0,2.7,e)),look=(lerp(-.45,0,e),4,lerp(5.15,5.05,e)),lens=lerp(30,28.5,e),fstop=1.6,focus=lerp(12.2,14.8,e))
    camera(cam,n)

# ---------- what sellers say, and the answer ----------
SAY=[('EXCLUSIVE.',14.7,.10),('LAST ONE.',11.0,.42),('FINAL PRICE.',7.3,.74)]       # the words, their height on the wall, when each is switched on
ANS=1.58                                                                             # the answer is lit
OUT=[1.80,2.02,2.26]                                                                 # the wall goes out, top to bottom
TONGUE=[('Same product. $34.00. Match it.',0,2.90),('El mismo producto. $34.00. Iguálelo.',2.90,3.32),('Le même produit. $34.00. Alignez-vous.',3.32,3.74),('Dasselbe Produkt. $34.00. Ziehen Sie mit.',3.74,4.16),('Same product. $34.00. Match it.',4.16,99)]
OPEN=(4.55,6.6); GONE=(4.25,4.62)                                                                      # the wall parts
def flick(t,a,b):
    """a sign switched on at a, failing at b"""
    if t<a: return 0.
    on=1. if t-a>.09 or t-a<.04 else .25
    if t<b: return on
    x=t-b; return 0. if x>.30 else (.7 if x<.05 else .08 if x<.10 else .5 if x<.15 else .05 if x<.24 else .22)
@shot(170,12)
def s14(n):
    """Three things sellers say, as large as the wall. One line of light answers, in one language after another; the wall goes out, and then it opens"""
    YW=19.; sc=hall(); bpy.data.objects['key'].data.energy=0; bpy.data.objects['rim'].data.energy=0
    op=lambda t:ss(OPEN[0],OPEN[1],t); hope=lambda t:ss(OPEN[0]+.2,OPEN[1],t)
    se=bpy.data.materials['slit'].node_tree; se=next(x for x in se.nodes if x.type=='EMISSION'); se.inputs[1].default_value=0
    pm,pe=emis('day',(.80,.76,1),2.6); box('day',(13,.1,34),(0,YW+5,17),pm)
    for i in range(5): key(bpy.data.objects[f'c{i}'].data,'energy',lambda t:lerp(240,1500,hope(t)),n)
    figure((0,0,0),0)
    wl=pbr('gate','brushed_concrete_03',.16,(.30,.80),(.050,.050,.062),1.4)
    for s in(-1,1): g=box('gate',(18,.9,34),(s*9,YW+.6,17),wl,.04); key(g,'location',lambda t,s=s:(s*(9+2.7*op(t)),YW+.6,17),n)
    for i,(w,z,t0) in enumerate(SAY):
        m,e=emis(f'say{i}',RED,0); o=text3d('say',w,3.55,m,loc=(0,YW,z),extrude=.05); f=lambda t,t0=t0,i=i:flick(t,t0,OUT[i]); key(e.inputs[1],'default_value',lambda t,f=f:7.5*f(t),n); key(o,'hide_render',lambda t,t0=t0,i=i:not(t0<=t<OUT[i]+.30),n)
        a=area(f'sl{i}',(0,YW-.6,z),(0,0,1.0),(15,2.6),0,RED,spread=150); a.visible_glossy=False; key(a.data,'energy',lambda t,f=f:5200*f(t),n)
    # the answer, one line, in one language after another
    am,ae=emis('ans',(.92,.88,1),0); on=lambda t:ss(ANS,ANS+.22,t)*(1 if not ANS+.10<t<ANS+.14 else .35)*(1-ss(GONE[0],GONE[1],t)); key(ae.inputs[1],'default_value',lambda t:4.2*on(t),n); 
    for tx,a_,b_ in TONGUE:
        o=text3d('an',tx,1.22,am,loc=(0,5.2,2.78),font='Archivo-sign',extrude=.02); key(o,'hide_render',lambda t,a_=a_,b_=b_:not(max(a_,ANS-.05)<=t<min(b_,GONE[1])),n)
    a=area('al',(0,4.6,2.78),(0,-2,1.0),(11,1.0),0,(.80,.74,1),spread=160); a.visible_glossy=False; key(a.data,'energy',lambda t:1500*on(t),n)
    a=area('ab',(0,5.8,2.78),(0,16,6.5),(11,1.0),0,(.62,.52,1),spread=150); a.visible_glossy=False; key(a.data,'energy',lambda t:2600*on(t)*(1-.6*hope(t)),n)
    # what comes through the opening
    a=area('thru',(0,YW+2,9),(0,-4,0),(1.,17),0,(.84,.80,1),spread=50); a.visible_glossy=False; key(a.data,'energy',lambda t:60000*op(t),n); key(a.data,'size',lambda t:.3+5.0*op(t),n)
    k=area('beam',(0,-1.5,15),(0,0,0),(1.4,1.4),0,(.90,.88,1),spread=30); key(k.data,'energy',lambda t:1500*hope(t),n)
    dust(800,(-9,-14,0),(9,16,11),n,7)
    def cam(t):
        p=ss(.6,6.8,t); return dict(loc=(lerp(.3,0,p),lerp(-9.6,-13.2,p),lerp(1.15,1.9,p)),look=(0,10,lerp(5.9,6.3,p)),lens=lerp(25,24,p),shift=.0,fstop=4.0,focus=lerp(12,19,p))
    camera(cam,n)
