"""The market, the proof and the bedroom, built again."""
import shots, shots2; import shots as _s; from shots2 import fn0; from shots2 import *; import goods as G_
from shots2 import CARDS, OFF, FLK, feedpos, twin, thing

# ---------- one listing: the product alone in the dark, drawn by its own edges ----------
def dcard(i):
    G_._c.clear(); sc=reset(); sc.render.resolution_x,sc.render.resolution_y=640,768
    if i==0: R,D=seated('v',glow=5); R.rotation_euler=(0,0,.30); R.scale=(.98,)*3
    else: thing(CARDS[i-1],1.10)
    fl,_,_=mat('fl',color=(.004,.004,.006),rough=.16,coat=.5,coat_rough=.06); box('fl',(40,40,.1),(0,6,-1.42),fl)
    bk,bn,bp=mat('bk',color=(.004,.004,.006),rough=1); box('bk',(40,.1,30),(0,7,6),bk)
    area('glow',(0,5.2,-1.0),(0,7,1.0),(4.5,.5),130,(.36,.24,1))                                # a low violet dawn behind it
    area('top',(-.6,-.6,4.4),(0,0,0),(2.6,1.0),190,(1,.98,.96)); area('el',(-3.4,1.4,1.2),(0,0,0),(.35,3.4),230,(.90,.90,1)); area('er',(3.4,1.2,1.0),(0,0,0),(.35,3.4),230,(.72,.62,1)); area('f',(2.0,-5.2,1.6),(0,0,0),(2.4,2.4),62,(1,.98,.96))
    camera(lambda t:dict(loc=(0,-9.2,.75),look=(0,0,-.02),lens=88),1); run(1,None,f'{S}/tex/d{i}',scale=60,samples=32)
def dtex():
    import cv2; from view import load; w,h=384,460; big=np.zeros((5*h,5*w,3),'f')
    for i in range(25):
        r,_=load(f'{S}/tex/d{i}/0000.exr'); r=np.clip(r[:h,:w],0,None); r=np.power(r,1.28)*1.75; r=r/(1+r*.22); big[(i//5)*h:(i//5)*h+r.shape[0],(i%5)*w:(i%5)*w+r.shape[1]]=r
    cv2.imwrite(f'{S}/tex/dcards.png',(np.clip(big,0,1)[...,::-1]**(1/2.2)*255).astype('u1'))

# ---------- the market: everything for sale, standing on black water to the horizon ----------
HERO=np.array([0.,74.,.03])
def rise(t): return ss(.55,2.65,t)
@shot(144,12)
def s7(n):
    """a wave of light runs out across every listing there is. Then all that is not it goes dark"""
    sc=reset(); sc.world.mist_settings.start=20; sc.world.mist_settings.depth=260; rnd=np.random.default_rng(4); P=[];Z=[]
    w,h=1.28,1.53
    def clear(x,y,z,m=0):                                                                        # nothing on the way to the one, or in front of it
        return y<HERO[1]+6 and abs(x)<3.4+.055*y+m and z<4.6+.05*y
    while len(P)<8200:                                                                           # as many near as far, as in any night sky
        y=520*rnd.random()**(1/2.8); x=rnd.uniform(-1.25,1.25)*(y+8); z=(y+6)*.62*rnd.random()**1.25
        if y<26 or clear(x,y,z): continue
        P.append((x,y,max(.02,z-.8),rnd.choice((.8,1.,1.,1.25,1.5)))); Z.append(rnd.normal(0,.10)-.45*np.clip(x/(y+1),-1,1))
    for y in np.linspace(4,60,60):
        for q in range(90):
            x=rnd.uniform(-1.1,1.1)*(y+7); z=(y+3)*.60*rnd.random()
            if not clear(x,y,z,.6) and all(max(abs(x/(y+7)-p[0]/(p[1]+7))/(1.35/(y+7)+1.35*p[3]/(p[1]+7)),abs(z/(y+7)-p[2]/(p[1]+7))/(3.2/(min(y,p[1])+7)))>1.02 for p in P if p[1]<64): break
        else: continue
        P.append((x,y,max(.02,z-.5),rnd.choice((.8,.95,1.1)))); Z.append(rnd.normal(0,.08)-.5*np.clip(x/(y+4),-1,1))
    P.append((*HERO,1.9)); Z.append(0); P=np.array(P); Z=np.array(Z); N=len(P); print('PANELS',N,flush=True)
    # a slab of glass: face, back, four edges
    c,s_=np.cos(Z),np.sin(Z); sc_=P[:,3]; ax=np.stack([c,s_,0*c],-1); ay=np.stack([-s_,c,0*c],-1); up=np.array([0,0,1.]); th=.035
    base=P[:,:3].copy()
    C=lambda sx,sy,sz_:base+ax*(sx*w*sc_)[:,None]+ay*(sy*th*sc_)[:,None]+up*(sz_*2*h*sc_)[:,None]
    V=np.stack([C(-1,-1,0),C(1,-1,0),C(1,-1,1),C(-1,-1,1),C(-1,1,0),C(1,1,0),C(1,1,1),C(-1,1,1)],1)
    fq=np.array([(0,1,2,3),(5,4,7,6),(1,5,6,2),(4,0,3,7),(3,2,6,7),(4,5,1,0)]); F=(np.arange(N)[:,None,None]*8+fq[None]).reshape(-1,4)
    m=bpy.data.materials.new('panel'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); X=nt.nodes; L=nt.links
    im=X.new('ShaderNodeTexImage'); im.image=bpy.data.images.load(f'{S}/tex/dcards.png'); at=X.new('ShaderNodeAttribute'); at.attribute_name='st'; ed=X.new('ShaderNodeAttribute'); ed.attribute_name='ed'
    mu=X.new('ShaderNodeVectorMath'); mu.operation='MULTIPLY'; L.new(im.outputs[0],mu.inputs[0]); L.new(at.outputs['Color'],mu.inputs[1]); ad=X.new('ShaderNodeVectorMath'); ad.operation='ADD'; L.new(mu.outputs[0],ad.inputs[0]); L.new(ed.outputs['Color'],ad.inputs[1])
    p=X.new('ShaderNodeBsdfPrincipled'); p.inputs['Base Color'].default_value=(.006,.006,.010,1); p.inputs['Roughness'].default_value=.10; p.inputs['Specular IOR Level'].default_value=.45; p.inputs['Emission Strength'].default_value=1; L.new(ad.outputs[0],p.inputs['Emission Color']); ou=X.new('ShaderNodeOutputMaterial'); L.new(p.outputs[0],ou.inputs[0]); m.cycles.emission_sampling='NONE'
    o=meshobj('panels',V.reshape(-1,3),F,m); me=o.data; uv=me.uv_layers.new(name='u'); kind=rnd.integers(1,25,N); near=np.argsort(np.where(P[:,1]<64,P[:,1],1e9))[:(P[:,1]<64).sum()]; order=np.concatenate([rnd.permutation(np.arange(1,25)) for _ in range(12)]); kind[near]=order[:len(near)]; kind[-1]=0
    cx,cy=kind%5,4-kind//5; U=np.zeros((N,6,4,2)); e=.004
    U[:,0]=np.stack([np.stack([(cx+e)/5,(cy+e)/5],-1),np.stack([(cx+1-e)/5,(cy+e)/5],-1),np.stack([(cx+1-e)/5,(cy+1-e)/5],-1),np.stack([(cx+e)/5,(cy+1-e)/5],-1)],1); uv.data.foreach_set('uv',U.astype('f').ravel())
    st=me.color_attributes.new('st','FLOAT_COLOR','CORNER'); eg=me.color_attributes.new('ed','FLOAT_COLOR','CORNER')
    # water: black, almost still
    fl,fn_,fp=mat('water',color=(.002,.002,.004),rough=.045,coat=0); N_=fn_.nodes; tc=N_.new('ShaderNodeTexCoord'); mp=N_.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(.55,.16,1); nz=N_.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=1.0; nz.inputs['Detail'].default_value=3; bp=N_.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.10; bp.inputs['Distance'].default_value=.10
    fn_.links.new(tc.outputs['Object'],mp.inputs[0]); fn_.links.new(mp.outputs[0],nz.inputs[0]); fn_.links.new(nz.outputs[0],bp.inputs['Height']); fn_.links.new(bp.outputs[0],fp.inputs['Normal']); key(mp.inputs['Location'],'default_value',lambda t:(.05*t,.04*t,.1*t),n); box('water',(1400,1400,.1),(0,500,-.05),fl)
    # the wave: a line of light that runs from the eye to the horizon
    # the far end: a violet dawn that comes up as the wave gets there, and goes out with the rest
    dm=bpy.data.materials.new('dawn'); dm.use_nodes=True; dn=dm.node_tree; dn.nodes.clear(); dx=dn.nodes; dl=dn.links; tc2=dx.new('ShaderNodeTexCoord'); sp2=dx.new('ShaderNodeSeparateXYZ'); dl.new(tc2.outputs['Generated'],sp2.inputs[0])
    def Mt(op,a,b=None):
        q=dx.new('ShaderNodeMath'); q.operation=op
        for i,x in enumerate((a,b)):
            if x is None: continue
            if hasattr(x,'links'): dl.new(x,q.inputs[i])
            else: q.inputs[i].default_value=x
        return q.outputs[0]
    ex=Mt('EXPONENT',Mt('MULTIPLY',sp2.outputs[2],-9.)); cx_=Mt('SUBTRACT',sp2.outputs[0],.5); ex=Mt('MULTIPLY',ex,Mt('EXPONENT',Mt('MULTIPLY',Mt('MULTIPLY',cx_,cx_),-26.))); dv=dx.new('ShaderNodeValue'); de=dx.new('ShaderNodeEmission'); de.inputs[0].default_value=(.30,.20,1.,1); dl.new(Mt('MULTIPLY',ex,dv.outputs[0]),de.inputs[1]); do=dx.new('ShaderNodeOutputMaterial'); dl.new(de.outputs[0],do.inputs[0]); dm.cycles.emission_sampling='NONE'; box('dawn',(2400,.1,420),(0,560,209),dm)
    key(dv.outputs[0],'default_value',lambda t:.36*ss(.5,2.7,t)*(1-ss(3.0,4.5,t)),n)
    T0,T1=.30,2.75; wy=lambda t:-3+440*clamp((t-T0)/(T1-T0))**2.1
    we,wn=emis('wave',(.74,.66,1.),0,False); wb=box('wave',(900,.05,.05),(0,0,.05),we); key(wb,'location',lambda t:(0,wy(t),.06+.0015*max(0,wy(t))),n); key(wb,'scale',lambda t:(1,1+max(0,wy(t))*.05,1+max(0,wy(t))*.035),n); key(wn.inputs[1],'default_value',lambda t:26*ss(T0,T0+.08,t)*(1-ss(2.45,2.75,t)),n); key(wb,'hide_render',lambda t:t<T0 or t>2.75,n)
    dist=P[:,1]+rnd.random(N)*2; on=T0+(T1-T0)*np.clip((dist+3)/440,0,1)**(1/2.1)
    far=np.hypot(P[:,0]-HERO[0],P[:,1]-HERO[1]); far/=far.max(); die=2.95+(1-far**.55)*1.15+rnd.random(N)*.55; die[-1]=99
    ge,gn=emis('gline',GREEN,0,True); hw,hh=w*1.9,2*h*1.9
    for nm,sz_,lc in(('t',(2*hw+.05,.05,.035),(0,hh)),('b',(2*hw+.05,.05,.035),(0,0)),('l',(.035,.05,hh),(-hw,hh/2)),('r',(.035,.05,hh),(hw,hh/2))): box('g'+nm,sz_,(HERO[0]+lc[0],HERO[1]-.10,HERO[2]+lc[1]),ge)
    gon=lambda t:ss(4.30,4.62,t)*(1 if not 4.42<t<4.47 else .35); key(gn.inputs[1],'default_value',lambda t:11*gon(t),n)
    g=area('gl',(0,HERO[1]-3.0,.3),(0,HERO[1]-9,0),(5,.6),0,GREEN); g.visible_glossy=False; key(g.data,'energy',lambda t:90*gon(t),n)
    B=np.array([2.5,2.45,2.5]); E=np.array([.62,.50,1.]); R_=np.array([1.,.05,.08]); shade=(.70+.45*rnd.random(N))*(1+1.5*np.clip((P[:,1]-60)/300,0,1))
    def upd(t):
        a=np.clip((t-on)*8,0,1); fl_=np.exp(-np.clip(t-on,0,9)*4.5)*a; d=t-die; k=np.where(d<0,1.,0.); rf=np.where(d>=0,np.exp(-np.clip(d,0,9)*7),0.)
        c=((a*k*shade)[:,None]+(fl_*k*1.2)[:,None])*B+rf[:,None]*R_*3.2; q=((a*k*.30)+(fl_*k*5.5))[:,None]*E+rf[:,None]*R_*4.5+.0010
        c[-1]=B*(a[-1]*.62+fl_[-1]*.6+.10*gon(t)); q[-1]=E*(a[-1]*.3+fl_[-1]*5)
        f=np.ones((N,6,4,4)); f[...,:3]=0; f[:,0,:,:3]=c[:,None]; st.data.foreach_set('color',f.astype('f').ravel()); f[:,0,:,:3]=0; f[:,2:5,:,:3]=q[:,None,None]; eg.data.foreach_set('color',f.astype('f').ravel()); me.update_tag()
    def cam(t):
        u=ss(.2,3.3,t); v=ss(2.7,6.3,t); y=-7+11*clamp(t/6)+u*7; y=lerp(y,53.,v); z=lerp(lerp(1.15,3.6,u),2.9,v)
        return dict(loc=(lerp(1.3,0,ss(0,3,t)),y,z),look=(0,HERO[1],lerp(lerp(10.5,8.2,u),3.15,v)),lens=lerp(21,lerp(25,44,v),ss(0,1.6,t)),fstop=2.0,focus=lerp(12,HERO[1]-y,ss(.5,1.9,t)),roll=.05*(1-ss(0,2.4,t)))
    camera(cam,n).data.clip_end=3000; return upd

# ---------- the proof: two of them come apart, slide into each other, and there is one ----------
@shot(166,13)
def s00(n):
    """part into part: where they meet there is only one. Then the two prices"""
    sc=reset(); studio(sc); sc.world.mist_settings.start=6; sc.world.mist_settings.depth=40
    X=lambda t:ss(.45,1.25,t)*(1-ss(3.12,3.84,t)); D_=lambda t:2.25*(1-ss(1.18,2.02,t)+ss(2.94,3.78,t)); hit=lambda t:(math.exp(-(t-1.94)*3.2) if t>1.94 else ss(1.82,1.94,t))
    for i,(sg,t0,col) in enumerate(((-1,3.86,(1,.97,.93)),(1,4.66,GREEN))):
        x=sg*2.25; R,D=twin(f'a{i}',n,x,-.62,X); key(R,'location',lambda t,sg=sg:(sg*D_(t),0,0),n); key(D['lens'],'default_value',lambda t:3.4,n); key(D['laser'],'default_value',lambda t:4,n)
        if i==0:                                                                                   # while they are one, one is enough
            for o in bpy.data.objects:
                if o.parent==R or (o.parent and o.parent.parent==R): 
                    if not (o.animation_data and o.animation_data.action and any(f.data_path=='hide_render' for f in getattr(o.animation_data.action,'fcurves',[]) or [])): pass
        m,e=emis(f'n{i}',col,0); px=x*.80; tx=text3d(f'p{i}',('$59.99','$34.00')[i],.70,m,loc=(px,-3.4,-1.05),rot=(1.35,0,0),font='Archivo-disp',extrude=.02); key(tx,'location',lambda t,t0=t0,px=px:(px,-3.4,-1.05 if t>=t0 else -9),n); k=(3.4,3.0)[i]; key(e.inputs[1],'default_value',lambda t,t0=t0,k=k:k*ss(t0,t0+.30,t)*(1 if not t0+.10<t<t0+.15 else .25),n)
        g=area(f'g{i}',(px,-3.0,-1.0),(x,-1.0,-.9),(1.6,.3),0,col); g.visible_glossy=False; key(g.data,'energy',lambda t,t0=t0:7*ss(t0,t0+.30,t),n)
        # each carries its own light with it, so the shape is drawn the same wherever it stands
        for nm,off,to,sz_,p,c,gl in(('k',(-3.0,-3.6,4.0),(0,0,.2),(.7,2.6),105,(1,.97,.94),True),('r',(2.4,2.6,2.0),(0,0,.2),(.35,3.4),430,(.58,.46,1),True),('l',(-2.6,2.6,1.4),(0,0,.1),(.25,3.2),300,(.92,.92,1),True),('s',(1.6,-6.5,1.6),(0,0,.1),(1.4,2.2),16,(.90,.88,1),False)):
            a=area(nm+str(i),(x+off[0],off[1],off[2]),(x+to[0],to[1],to[2]),sz_,p,c); a.visible_glossy=gl and nm in('k',); key(a,'location',lambda t,sg=sg,off=off:(sg*D_(t)+off[0],off[1],off[2]),n); key(a.data,'energy',lambda t,p=p:p*(1-.42*(1-D_(t)/2.25)),n)
    # the moment they are one
    a=area('hit',(0,3.2,.6),(0,0,.4),(.5,3.4),0,GREEN); a.visible_glossy=False; key(a.data,'energy',lambda t:1500*hit(t)*(t<2.9),n)
    e_,en=emis('hl',GREEN,0,False); hb=box('hl',(24,.02,.012),(0,.9,.35),e_); key(en.inputs[1],'default_value',lambda t:22*hit(t),n); key(hb,'scale',lambda t:(max(.001,ss(1.82,2.17,t)),1,1),n); key(hb,'hide_render',lambda t:not 1.82<t<2.80,n)
    wl=pbr('wall','brushed_concrete_03',.16,(.55,.95),(.20,.20,.24),1.0); box('back',(80,.5,30),(0,11,8),wl); area('dawn',(0,9.6,-1.2),(0,11,3.5),(22,.3),520,(.36,.26,1))
    def cam(t):
        e=t/6.9; c=ss(1.1,2.0,t)*(1-ss(2.9,3.8,t)); return dict(loc=(lerp(-.55,.35,e),lerp(-13.4,-12.0,ss(-.1,1.1,e))+2.4*c,lerp(1.5,.95,e)),look=(0,0,lerp(.20,-.34,ss(2.9,4.2,t))+.06*c),lens=44,fstop=3.2,focus=lerp(12.8,11.6,ss(-.1,1.1,e))-2.4*c)
    camera(cam,n)

# ---------- late, the city outside, and the phone ----------
@shot(271,10)
def s0(n):
    fp,rh=_s.feedpos,getattr(_s,'righthand',None); cm=_s.camera; _s.feedpos=feedpos; _s.righthand=lambda *a,**k:None; got={}
    def cam_(fn,n): got['f']=fn
    _s.camera=cam_
    try: fn0(n)
    finally: _s.feedpos=fp; _s.righthand=rh; _s.camera=cm
    for o in list(bpy.data.objects):
        if o.name.split('.')[0] in('wall','led','ledw','led2','b','duvet','w'): bpy.data.objects.remove(o)
    r_=random.Random(21); G=np.random.default_rng(8)
    # the window: frames, a sill, and a city that is still awake
    fr,_,_=mat('frame',color=(.012,.012,.016),rough=.5)
    pass
    sk,_=emis('sky',(.016,.022,.070),1.0); box('sky',(400,.1,160),(0,150,30),sk)
    bld,_,_=mat('bld',color=(.010,.012,.022),rough=.8); cols=[((1,.62,.28),26),((1,.76,.46),20),((.72,.82,1),16),((1,.40,.16),18)]; LM=[emis(f'win{q}',c,p,False)[0] for q,(c,p) in enumerate(cols)]; red,_=emis('air',(1,.05,.05),60,False)
    x=-78.
    while x<84:
        w_=r_.uniform(6,12); H_=r_.uniform(6,34)*(1.25 if r_.random()<.25 else 1); y=r_.uniform(88,120); box('bl',(w_,8,H_+40),(x+w_/2,y,H_/2-26),bld)
        for a in range(int(w_/1.15)):
            for b in range(int((H_+8)/1.7)):
                if r_.random()<.20: box('wn',(.42,.1,.62),(x+.7+a*1.15,y-4.1,H_-6-1.2-b*1.7-1),LM[min(3,int(r_.random()**1.4*4))])
        if H_>26: box('air',(.5,.5,.5),(x+w_/2,y-4,H_-5),red)
        x+=w_+r_.uniform(-.5,3)
    # rain on the glass: every drop carries the whole city upside down
    WY=3.3; wm_,_,wp=mat('rain',color=(1,1,1),rough=.0,ior=1.33,trans=1.); base=[]
    for q in range(7):
        P_=[]; F_=[]; nu,nv=20,9; a1,a2=G.uniform(0,6.3),G.uniform(0,6.3)
        for j in range(nv+1):
            th=math.pi/2*j/nv
            for i in range(nu):
                f=2*math.pi*i/nu; rr=1+.16*math.sin(f*2+a1)+.09*math.sin(f*3+a2); P_.append((rr*math.sin(th)*math.cos(f),-.46*math.cos(th),rr*math.sin(th)*math.sin(f)*1.12))
        for j in range(nv):
            for i in range(nu): F_.append((j*nu+i,j*nu+(i+1)%nu,(j+1)*nu+(i+1)%nu,(j+1)*nu+i))
        F_.append(tuple(nv*nu+i for i in range(nu))[::-1]); o=meshobj('drop',P_,F_,wm_,True); o.location=(0,-60,0); base.append(o)
    D=[]; cell={}
    def free(x,z,r):
        cx_,cz=int(x*2),int(z*2)
        for i in(-1,0,1):
            for k in(-1,0,1):
                for (u,v,w) in cell.get((cx_+i,cz+k),()):
                    if (u-x)**2+(v-z)**2<(r+w)**2*1.15: return False
        cell.setdefault((cx_,cz),[]).append((x,z,r)); return True
    tr=[(r_.uniform(-9,11),r_.uniform(.0,7)) for _ in range(26)]                                 # tracks that drops have already run down
    for _ in range(9000):
        x,z=r_.uniform(-10,12),r_.uniform(-3.6,6.6); r=min(.16,math.exp(r_.gauss(-3.10,.62)))
        if any(abs(x-u-.10*math.sin(z*1.7+u))<.13 and z<v for u,v in tr): r=min(r,.022)
        if r>.012 and free(x,z,r): D.append((x,z,r))
        if len(D)>3000: break
    for (x,z,r) in D: o=bpy.data.objects.new('dr',r_.choice(base).data); link(o); o.location=(x,WY,z); o.scale=(r,r*.9,r)
    for q,(u,v) in enumerate(tr[:9]):                                                            # and a few that are running now
        o=bpy.data.objects.new('run',base[q%7].data); link(o); r=r_.uniform(.085,.125); o.scale=(r,r*.9,r*1.35); t0=r_.uniform(-3,8); sp=r_.uniform(.35,.8); u+=.0
        key(o,'location',lambda t,u=u,v=v,t0=t0,sp=sp,q=q:(u+.10*math.sin((v-sp*max(0,t-t0)-.25*math.sin(3*max(0,t-t0)+q))*1.7+u),WY-.01,v-sp*max(0,t-t0)-.12*math.sin(3*max(0,t-t0)+q)),n)
    for o in base: o.hide_render=True
    # the frame of the window, and the sill the light of the screen falls on
    for x in(-6.2,9.0): box('mu',(.34,.34,26),(x,WY+.2,2),fr,.04)
    sl,_,_=mat('sill',color=(.030,.026,.030),rough=.22,coat=.5,coat_rough=.08); box('sill2',(60,3.6,.3),(0,WY-1.7,-3.05),sl,.05)
    m=area('moon',(-9,17,9),(0,2,-3),(10,8),700,(.46,.60,1)); m.visible_glossy=False
    for nm,(p,c) in dict(k=(210,(.86,.90,1)),r=(230,(.62,.72,1))).items(): l=bpy.data.objects[nm].data; l.energy=p; l.color=c
    old=got['f']; PX=1.30
    def cam(t):
        d=old(t); g=clamp((t-9.92)/1.32)**2.7; q=1-ss(3.1,6.2,t); L_=d['loc']; 
        # the whole phone first, the way it sits in the dark; the lens comes closer when the thing is found
        d['loc']=(L_[0]+.10*q,L_[1]-1.3*q,L_[2]+.10*q); lk=d['look']; d['look']=(lk[0]+.22*q,lk[1],lk[2]+.17*q); d['lens']=lerp(d['lens'],26.5,q); d['fstop']=lerp(d['fstop'],.30,(1-ss(0,.6,g))); d['focus']=max(.3,abs(d['loc'][1])-.1); return d
    camera(cam,n)
