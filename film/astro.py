"""The product: an astronaut galaxy projector, sculpted as signed distance fields and skinned. Height 2.6, feet at z=-1.3, facing -Y."""
from lib import *
from skimage.measure import marching_cubes
def _grid(lo,hi,d):
    ax=[np.arange(a,b,d,dtype='f') for a,b in zip(lo,hi)]; return np.meshgrid(*ax,indexing='ij'),np.array(lo),d
class F:
    def __init__(s,lo,hi,d): (s.X,s.Y,s.Z),s.lo,s.d=_grid(lo,hi,d)
    def cap(s,a,b,ra,rb):
        a=np.array(a,'f');b=np.array(b,'f'); ab=b-a; x,y,z=s.X-a[0],s.Y-a[1],s.Z-a[2]; h=np.clip((x*ab[0]+y*ab[1]+z*ab[2])/(ab@ab),0,1)
        return np.sqrt((x-h*ab[0])**2+(y-h*ab[1])**2+(z-h*ab[2])**2)-(ra+(rb-ra)*h)
    def ell(s,c,r):
        x,y,z=(s.X-c[0])/r[0],(s.Y-c[1])/r[1],(s.Z-c[2])/r[2]; k=np.sqrt(x*x+y*y+z*z); g=np.sqrt((x/r[0])**2+(y/r[1])**2+(z/r[2])**2)+1e-6; return k*(k-1)/g
    def rbox(s,c,h,r,rz=0,rx=0):
        x,y,z=s.X-c[0],s.Y-c[1],s.Z-c[2]
        if rz: x,y=x*math.cos(rz)+y*math.sin(rz),-x*math.sin(rz)+y*math.cos(rz)
        if rx: y,z=y*math.cos(rx)+z*math.sin(rx),-y*math.sin(rx)+z*math.cos(rx)
        q=[np.abs(v)-k+r for v,k in zip((x,y,z),h)]; return np.sqrt(sum(np.maximum(v,0)**2 for v in q))+np.minimum(np.maximum(np.maximum(q[0],q[1]),q[2]),0)-r
    def cyl(s,c,axis,rad,h,r=.01):
        x,y,z=s.X-c[0],s.Y-c[1],s.Z-c[2]; a=np.array(axis,'f'); a/=np.linalg.norm(a); t=x*a[0]+y*a[1]+z*a[2]; q=np.sqrt(np.maximum(x*x+y*y+z*z-t*t,0))-rad+r; w=np.abs(t)-h+r
        return np.sqrt(np.maximum(q,0)**2+np.maximum(w,0)**2)+np.minimum(np.maximum(q,w),0)-r
    def mesh(s,name,f,m):
        v,fc,_,_=marching_cubes(f,0,spacing=(s.d,)*3); v=v+s.lo
        me=bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set('co',v.astype('f').ravel()); fc=fc[:,::-1]
        me.loops.add(fc.size); me.loops.foreach_set('vertex_index',fc.astype('i').ravel()); me.polygons.add(len(fc)); me.polygons.foreach_set('loop_start',np.arange(0,fc.size,3,dtype='i')); me.update(calc_edges=True); me.validate(); me.shade_smooth(); me.materials.append(m)
        o=bpy.data.objects.new(name,me); return link(o)
def un(a,b,k=.04): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def sub(a,b,k=.012): return -un(-a,b,k)
def inter(a,b,k=.012): return -un(-a,-b,k)
HC=(0,0,.66); HR=(.655,.60,.60); VC=(0,-.17,.665)              # head, visor
def nebula(strength=6,hue=None):
    """what glows behind the lens: faceted plastic lit by three diodes"""
    m=bpy.data.materials.new('lens'); m.use_nodes=True; nt=m.node_tree; N=nt.nodes; L=nt.links; p=next(n for n in N if n.type=='BSDF_PRINCIPLED')
    tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); L.new(tc.outputs['Object'],mp.inputs[0])
    vo=N.new('ShaderNodeTexVoronoi'); vo.feature='F1'; vo.inputs['Scale'].default_value=24; L.new(mp.outputs[0],vo.inputs['Vector'])
    wn=N.new('ShaderNodeTexNoise'); wn.inputs['Scale'].default_value=3.4; wn.inputs['Detail'].default_value=5; wn.inputs['Distortion'].default_value=1.0; mx=N.new('ShaderNodeVectorMath'); mx.operation='MULTIPLY_ADD'; mx.inputs[1].default_value=(.045,)*3
    L.new(vo.outputs['Color'],mx.inputs[0]); L.new(mp.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],wn.inputs['Vector'])
    cr=N.new('ShaderNodeValToRGB'); e=cr.color_ramp.elements; stops=hue or [(.30,(.01,.02,.45)),(.42,(.02,.35,1.)),(.50,(.10,.85,.95)),(.58,(.55,.12,1.)),(.68,(1.,.08,.55)),(.80,(1.,.45,.20))]
    while len(e)<len(stops): e.new(.5)
    for q,(a,c) in zip(e,stops): q.position=a; q.color=(*c,1)
    L.new(wn.outputs[0],cr.inputs[0]); br=N.new('ShaderNodeMath'); br.operation='MULTIPLY'; se=N.new('ShaderNodeSeparateColor'); L.new(vo.outputs['Color'],se.inputs[0]); mr=N.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value=.72; mr.inputs['To Max'].default_value=1.12; L.new(se.outputs[1],mr.inputs['Value'])
    L.new(mr.outputs[0],br.inputs[0]); br.inputs[1].default_value=strength; L.new(cr.outputs[0],p.inputs['Emission Color']); L.new(br.outputs[0],p.inputs['Emission Strength'])
    p.inputs['Base Color'].default_value=(.02,.02,.04,1); p.inputs['Roughness'].default_value=.07; p.inputs['Coat Weight'].default_value=1; p.inputs['Coat Roughness'].default_value=.02
    bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.35; bp.inputs['Distance'].default_value=.02; L.new(vo.outputs['Distance'],bp.inputs['Height']); L.new(bp.outputs[0],p.inputs['Normal'])
    return m,br.inputs[1],mp.inputs['Rotation']
def astronaut(name='astro',q=1.0,shell=(.80,.80,.82),trim=(.95,.26,.03),dark=(.012,.012,.015),glow=6,hue=None,wave=True,moon=False):
    """returns (root empty, dict): every part is a child of the root. q>1 is coarser"""
    R=bpy.data.objects.new(name,None); link(R); parts=[]; add=lambda o:(setattr(o,'parent',R),parts.append(o),o)[2]
    sh,nt,p=mat('gel',color=shell,rough=.30,sss=.06,coat=.35,coat_rough=.10)
    nz=nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=170; tc=nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'],nz.inputs['Vector']); bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.05; bp.inputs['Distance'].default_value=.004; nt.links.new(nz.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],p.inputs['Normal'])
    dk,_,_=mat('dark',color=dark,rough=.34,coat=.4,coat_rough=.1); gl,_,_=mat('visor',color=(.004,.004,.006),rough=.045,coat=1,coat_rough=.015); og,_,_=mat('trim',color=trim,rough=.35,coat=.3); gy,_,_=mat('grey',color=(.30,.30,.33),rough=.4,coat=.2)
    ln,ls,lr=nebula(glow,hue)
    # helmet: a shell with a face opening and a raised rim
    g=F((-.86,-.80,-.06),(.86,.74,1.42),.0105*q); X,Y,Z=g.X,g.Y,g.Z
    face=g.ell((0,-.62,.655),(.50,.42,.40)); hd=g.ell(HC,HR); rim=inter(np.abs(face)-.030,g.ell(HC,tuple(r+.030 for r in HR)),.018); h=sub(hd,face,.02); h=un(h,np.maximum(rim,-g.ell(HC,tuple(r-.10 for r in HR))),.02)
    seam=np.maximum(np.abs(Y-.13)-.006,np.abs(hd)-.012); h=np.maximum(h,-seam)
    for s_ in(-1,1): h=un(h,g.cyl((s_*.655,.03,.655),(1,0,0),.205,.055,.025),.02); h=sub(h,g.cyl((s_*.735,.03,.655),(1,0,0),.150,.040,.01),.008)
    h=un(h,g.cyl((0,.06,1.262),(0,0,1),.075,.045,.02),.03); add(g.mesh('helmet',h,sh))
    ear=np.minimum(g.cyl((.700,.03,.655),(1,0,0),.140,.016,.008),g.cyl((-.700,.03,.655),(1,0,0),.140,.016,.008)); add(g.mesh('ears',ear,og))
    v=inter(g.ell((0,-.02,.655),(.585,.545,.505)),face-.004,.01); add(g.mesh('visor',v,gl))
    # the lens stands proud of the visor, up and to the front, where the light comes out
    lc=(0,-.415,.715); le=g.ell(lc,(.265,.20,.265)); lo=add(g.mesh('lens',le,ln)); ring=np.maximum(np.abs(np.sqrt((X-lc[0])**2+(Z-lc[2])**2)-.272)-.016,np.abs(Y+.470)-.035); add(g.mesh('lensring',ring-.006,dk))
    lz,lze=emis('laser',(.05,1.,.25),5); add(g.mesh('stud',g.ell((0,.06,1.318),(.042,.042,.030)),lz))
    # suit
    g=F((-.92,-.62,-1.34),(.92,.72,.55),.0112*q); X,Y,Z=g.X,g.Y,g.Z
    b=un(g.ell((0,.03,-.22),(.375,.285,.335)),g.ell((0,.03,-.52),(.335,.265,.22)),.12); b=un(b,g.cyl((0,.02,.075),(0,0,1),.31,.055,.03),.05)
    A=[]
    for s_ in(-1,1):
        up=wave and s_>0
        e1,e2,hd_=((.60,.00,-.10),(.71,-.10,.235),(.715,-.12,.335)) if up else ((s_*.52,-.02,-.34),(s_*.47,-.22,-.52),(s_*.44,-.30,-.555))
        arm=un(g.cap((s_*.315,.03,-.06),e1,.150,.130),g.cap(e1,e2,.130,.112),.05); b=un(b,arm,.05); A.append((s_,e1,e2,hd_))
        b=un(b,un(g.cap((s_*.175,.03,-.60),(s_*.195,.01,-.86),.185,.165),g.cap((s_*.195,.01,-.86),(s_*.205,.02,-1.06),.165,.158),.05),.05)
    crease=.0075*np.sin(Z*46+3*np.sin(X*7)+2*np.sin(Y*9))*np.exp(-((np.abs(np.abs(X)-.20)/.24)**2))*(np.exp(-((Z+.86)/.13)**2)+.7*np.exp(-((Z+.44)/.10)**2))
    ac=.0065*np.sin((X*30+Z*24)+2*np.sin(Y*11))*np.clip((np.abs(X)-.40)/.1,0,1); b=b+crease+ac
    groove=np.minimum(np.abs(Z+.055)-.0,9); b=np.where((np.abs(Z+.45)<.007)&(np.abs(X)<.5),b+.010,b); b=np.where((np.abs(X)<.005)&(Y<0)&(Z<-.45)&(Z>-.75),b+.008,b)
    pack=un(g.rbox((0,.36,-.18),(.30,.17,.31),.07),g.rbox((0,.52,-.22),(.20,.06,.19),.04),.03); b=un(b,pack,.015)
    b=un(b,g.rbox((0,-.255,-.175),(.150,.045,.095),.022),.012); add(g.mesh('suit',b,sh))
    dt=np.minimum(g.cyl((-.07,-.303,-.150),(0,1,0),.026,.014,.005),g.cyl((.0,-.303,-.150),(0,1,0),.026,.014,.005)); dt=np.minimum(dt,g.rbox((-.03,-.301,-.215),(.075,.012,.013),.005)); add(g.mesh('knobs',dt,gy))
    tr=g.cyl((.078,-.303,-.170),(0,1,0),.032,.014,.005)
    def band(a,b_,t,w,r):                                             # a stripe round a limb
        a=np.array(a);b_=np.array(b_); c=a+(b_-a)*t; return g.cyl(c,b_-a,r,w,.008)
    ho=dg=None; mn=lambda a,b_: b_ if a is None else np.minimum(a,b_)
    for s_,e1,e2,hd_ in A:
        tr=np.minimum(tr,band((s_*.315,.03,-.06),e1,.72,.020,.147)); dg=mn(dg,band(e1,e2,.98,.028,.128))
        gv=un(g.ell(hd_,(.105,.095,.115)),g.cap((hd_[0]-s_*.055,hd_[1]-.045,hd_[2]),(hd_[0]-s_*.115,hd_[1]-.075,hd_[2]+.055),.040,.034),.02)
        for k in range(4) if (wave and s_>0) else (): gv=un(gv,g.cap((hd_[0]-.062+.042*k,hd_[1]-.01,hd_[2]+.07),(hd_[0]-.085+.058*k,hd_[1]-.012,hd_[2]+.175-.012*abs(k-1.3)),.033,.027),.012)
        ho=mn(ho,gv); tr=np.minimum(tr,g.cyl((s_*.205,.02,-.985),(0,0,1),.172,.014,.006))
        bt=un(g.cyl((s_*.205,.025,-1.12),(0,0,1),.182,.075,.03),g.ell((s_*.215,-.085,-1.205),(.185,.275,.120)),.05); bt=np.maximum(bt,-(Z+1.298)); ho=np.minimum(ho,bt); dg=np.minimum(dg,np.maximum(np.maximum(bt-.012,Z+1.245),-(Z+1.300)))
    fl=g.rbox((-.335,-.16,-.13),(.004,.055,.035),.003); add(g.mesh('stripes',tr,og)); add(g.mesh('boots',ho,sh if dark[0]>.2 else gy)); add(g.mesh('soles',dg,dk))
    if moon:
        ml,mle=emis('moon',(1,.72,.38),3); mo=add(g.mesh('moonball',g.ell((-.40,-.44,-.44),(.19,.19,.19)),ml))
    return R,dict(p=p,lens=ls,turn=lr,laser=lze.inputs[1],parts=parts,lensobj=lo)
def _tube(name,pts,r,m,R):
    cu=bpy.data.curves.new(name,'CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=8; cu.resolution_u=24; cu.use_fill_caps=True; sp=cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts)-1)
    for q,c in zip(sp.bezier_points,pts): q.co=c; q.handle_left_type=q.handle_right_type='AUTO'
    cu.materials.append(m); o=bpy.data.objects.new(name,cu); link(o); o.parent=R; return o
def seated(name='astro',q=1.0,shell=(.80,.80,.82),trim=(.80,.42,.05),visor=(.004,.004,.006),glow=6,hue=None,star=None,laser=5):
    """the figure the prices belong to: seated, hugging a star, 125 by 85 mm in life. Same frame as astronaut()"""
    R=bpy.data.objects.new(name,None); link(R); parts=[]; add=lambda o:(setattr(o,'parent',R),parts.append(o),o)[2]
    sh,nt,p=mat('gel',color=shell,rough=.27,sss=.06,coat=.4,coat_rough=.08)
    nz=nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=170; tc=nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'],nz.inputs['Vector']); bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.05; bp.inputs['Distance'].default_value=.004; nt.links.new(nz.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],p.inputs['Normal'])
    dk,_,_=mat('dark',color=(.012,.012,.015),rough=.34,coat=.4,coat_rough=.1); gl,_,_=mat('visor',color=visor,rough=.035,coat=1,coat_rough=.012); og,_,_=mat('trim',color=trim,rough=.28,metal=.55,coat=.4)
    ln,ls,lr=nebula(glow,hue); lz,lze=emis('laser',(.05,1.,.25),laser)
    g=F((-.92,-.90,-.30),(.92,.88,1.40),.0108*q); X,Y,Z=g.X,g.Y,g.Z; C=(0,0,.545); r=(.770,.745,.735)
    hd=g.ell(C,r); th=np.arctan2(X,-Y)*.75; w=.655; h_=.285+.03*np.cos(th*2.2); dz=Z-.505-.045*np.cos(th*1.9)
    qx=np.abs(th)-w+.17; qz=np.abs(dz)-h_+.17; face=np.sqrt(np.maximum(qx,0)**2+np.maximum(qz,0)**2)+np.minimum(np.maximum(qx,qz),0)-.17; face=np.where(Y>.35,1.,face)
    h=sub(hd,np.maximum(face,-(hd+.075)),.014); lip=inter(np.abs(face-.012)-.016,np.abs(hd-.004)-.016,.014); h=un(h,lip,.016)
    band=np.maximum(np.abs(np.sqrt((Y-.02)**2+(Z-.545)**2)-.0)*0+np.abs(X)-9,0); seam=np.maximum(np.abs(Y-.10-.05*np.cos((Z-.5)*2))-.0055,np.abs(hd)-.011); h=np.maximum(h,-seam)
    for s_ in(-1,1): h=un(h,g.cyl((s_*.760,.02,.500),(1,0,0),.175,.045,.024),.02); h=np.maximum(h,-(np.abs(g.cyl((s_*.80,.02,.500),(1,0,0),.125,.03,.004))-.0085))
    h=un(h,g.ell((0,-.455,1.075),(.120,.120,.095)),.05); add(g.mesh('helmet',h,sh))
    tr=np.maximum(np.abs(np.sqrt((X/.55)**2+((Z-.98)/.30)**2)*0+Z-1.262+.25*(X**2))-.0135,np.abs(hd-.002)-.010); tr=np.maximum(tr,np.maximum(np.abs(X)-.20,Y+.02)); add(g.mesh('crest',tr,og))
    v=inter(g.ell((0,0,.545),tuple(a-.030 for a in r)),face-.003,.008); add(g.mesh('visor',v,gl))
    lc=(0,-.640,.560); lo=add(g.mesh('lens',g.ell(lc,(.210,.118,.210)),ln)); ring=np.maximum(np.abs(np.sqrt((X-lc[0])**2+(Z-lc[2])**2)-.222)-.018,np.abs(Y+.672)-.030); add(g.mesh('lensring',ring-.006,dk))
    st=np.maximum(np.abs(np.sqrt(X**2+(Z-1.095)**2*1.2)-.062)-.010,np.abs(Y+.560)-.030); add(g.mesh('studring',st-.004,dk)); add(g.mesh('stud',g.ell((0,-.545,1.095),(.050,.040,.050)),lz))
    g=F((-1.0,-1.08,-1.34),(1.0,.92,.10),.0114*q); X,Y,Z=g.X,g.Y,g.Z
    b=un(g.ell((0,.06,-.62),(.455,.400,.560)),g.ell((0,.08,-1.02),(.500,.430,.300)),.12); b=un(b,g.cyl((0,.02,-.165),(0,0,1),.335,.055,.03),.05); bt=[]
    for s_ in(-1,1):
        leg=un(g.cap((s_*.250,-.08,-1.05),(s_*.340,-.46,-1.045),.235,.205),g.cap((s_*.340,-.46,-1.045),(s_*.395,-.74,-1.055),.200,.195),.05); fold=.017*np.sin(Y*38+2.2*np.sin(X*8))*np.exp(-((Y+.52)/.16)**2); b=un(b,leg+fold,.06)
        ft=un(g.ell((s_*.405,-.800,-1.010),(.222,.185,.290)),g.cap((s_*.400,-.70,-1.05),(s_*.405,-.80,-1.04),.205,.215),.05); ft=inter(ft,-(Y+.915),.03); ft=np.where(np.abs(Y+.845)<.0075,ft+.011,ft); u=(Z+1.01+.35*np.abs(X-s_*.405))*11; ft=np.where((Y<-.80)&(np.sqrt(((X-s_*.405)/.150)**2+((Z+1.01)/.215)**2)<1)&(np.abs(u%1-.5)<.15),np.maximum(ft,-(Y+.893)),ft); b=un(b,ft,.03)
        a1=g.cap((s_*.375,.02,-.34),(s_*.590,-.17,-.66),.165,.150); a2=g.cap((s_*.590,-.17,-.66),(s_*.385,-.520,-.665),.150,.122); cr=.014*np.sin((Z*30-Y*26)+2*np.sin(X*9)); arm=un(a1+cr,a2+cr*np.clip((-Y-.1)/.1,0,1)*np.clip((.45+Y)/.1,0,1),.05); b=un(b,arm,.045)
        hn=un(g.ell((s_*.330,-.605,-.640),(.125,.110,.120)),g.cap((s_*.31,-.63,-.56),(s_*.235,-.685,-.535),.048,.040),.03)
        for k in range(3): hn=un(hn,g.cap((s_*.31,-.645,-.625-.058*k),(s_*(.205+.012*k),-.705,-.625-.055*k),.042,.036),.012)
        b=un(b,hn,.014)
    b=np.where((np.abs(Z+.90-.05*np.cos(X*3))<.0065)&(Y>-.3),b+.009,b)
    pk=un(g.rbox((0,.500,-.58),(.345,.215,.360),.075),g.rbox((0,.715,-.58),(.235,.035,.235),.030),.025); b=un(b,pk,.014); waist=.012*np.sin(Z*44+2.5*np.sin(X*6)+Y*8)*np.exp(-((Z+.40)/.13)**2)*(Y>-.6); b=b+waist; add(g.mesh('suit',b,sh))
    c0,ct,s0=(0,-.545,-.665),math.cos(.30),math.sin(.30); x=X; y=(Y-c0[1])*ct+(Z-c0[2])*s0; z=-(Y-c0[1])*s0+(Z-c0[2])*ct; rho=np.sqrt(x*x+z*z)+1e-6; an=np.arctan2(x,z); R_=.375*(1+.175*np.cos(5*an)+.03*np.cos(10*an)); sd=(np.sqrt((rho/R_)**2+(y/.175)**2)-1)*.14
    if star: sm,se=emis('starglow',star,1.6)
    add(g.mesh('star',sd,sm if star else sh))
    fr=lambda px,pz,rr:np.maximum(np.sqrt((x-px)**2+(z-pz)**2)-rr,np.abs(sd)-.006); ey=np.minimum(fr(-.075,.015,.017),fr(.075,.015,.017)); sm_=np.maximum(np.maximum(np.abs(np.sqrt(x*x+(z-.005)**2)-.070)-.0085,z+.035),np.abs(sd)-.006); f_=np.where(y<0,np.minimum(ey,sm_),1.); add(g.mesh('face',f_,dk))
    rh=np.sqrt((x-.085)**2+(z-.170)**2)+1e-6; a5=np.arctan2(x-.085,z-.170); g5=np.where(y<0,np.maximum(rh-.042*(1+.32*np.cos(5*a5)),np.abs(sd)-.006),1.); add(g.mesh('spark',g5,og))
    tr=9.
    for s_ in(-1,1):
        a=np.array((s_*.375,.02,-.34)); e=np.array((s_*.590,-.17,-.66)); c=a+(e-a)*.30; tr=np.minimum(tr,g.cyl(c,e-a,.178,.018,.008))
    add(g.mesh('stripes',tr,og))
    _tube('hose',[(.80,.06,.40),(.985,.24,.16),(.93,.47,-.22),(.62,.60,-.46),(.33,.60,-.52)],.036,sh,R); _tube('boom',[(-.805,.0,.50),(-.86,-.10,.57),(-.905,-.24,.69)],.024,dk,R)
    k=bpy.data.meshes.new('m'); add(g.mesh('knobs',np.minimum(g.cyl((-.10,.755,-.52),(0,1,0),.030,.014,.005),np.minimum(g.cyl((.0,.755,-.52),(0,1,0),.030,.014,.005),g.cyl((.10,.755,-.52),(0,1,0),.030,.014,.005))),dk))
    return R,dict(p=p,lens=ls,turn=lr,laser=lze.inputs[1],parts=parts,lensobj=lo)
if __name__=='__main__':
    sc=reset(); sc.render.resolution_x,sc.render.resolution_y=1500,1000; R,D=seated(q=1.2); R2,_=seated('b',q=1.2); R2.location=(2.1,.6,0); R2.rotation_euler=(0,0,2.4); R.rotation_euler=(0,0,.35); R.location=(-.75,0,0)
    fm,_,_=mat('fl',color=(.02,.018,.03),rough=.16); box('floor',(30,30,.1),(0,0,-1.35),fm)
    area('key',(-3,-3.5,3.2),(0,0,0),(1.2,2.4),230,(1,.97,.94)); area('rim',(3,2.6,1.6),(0,0,.2),(.7,3),260,(.55,.42,1)); area('rim2',(-3,2.4,1),(0,0,.2),(.5,3),120,(1,.3,.45)); area('fill',(3,-4,0),(0,0,0),(3,3),30,(.7,.75,1))
    camera(lambda t:dict(loc=(.4,-8.2,.8),look=(.55,0,-.02),lens=62,fstop=5),1); import time; t=time.time(); run(1,None,f'{S}/test/astro',scale=60,samples=40)
    from view import load; import cv2; r,_=load(f'{S}/test/astro/0000.exr'); r=np.clip(r,0,None); r=r/(1+r*.35); cv2.imwrite(f'{S}/test/astro.png',(np.clip(r,0,1)**(1/2.2)*255)[...,::-1].astype('u1')); print(time.time()-t)
