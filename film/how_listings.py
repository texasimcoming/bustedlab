"""Eleven shop photos for the page's "How it works": one chair, its copy at another shop, and what only looks like it.
Models: Poly Haven, CC0. python how_listings.py <which> <of> <scale> <samples>"""
from goods import *
import bmesh, glob
from goods import _c
OUT=f'{S}/how'; os.makedirs(OUT,exist_ok=True); C='mid_century_lounge_chair'
def islands(me):
    b=bmesh.new(); b.from_mesh(me); seen=set(); out=[]
    for v in b.verts:
        if v.index in seen: continue
        st=[v]; c=set(); seen.add(v.index)
        while st:
            q=st.pop(); c.add(q.index)
            for e in q.link_edges:
                w=e.other_vert(q)
                if w.index not in seen: seen.add(w.index); st.append(w)
        out.append(c)
    b.free(); return out
def recolour(obs,leather=None,wood=None,shine=None):
    """leather: the two cushions. wood: everything in the picture that has colour in it"""
    def tone(m,c,g,lift,masked):
        nt=m.node_tree; N=nt.nodes; L=nt.links; p=next(n for n in N if n.type=='BSDF_PRINCIPLED'); s=p.inputs['Base Color'].links[0].from_socket
        h=N.new('ShaderNodeSeparateColor'); h.mode='HSV'; L.new(s,h.inputs[0]); q=N.new('ShaderNodeMath'); q.operation='MULTIPLY_ADD'; q.inputs[1].default_value=g; q.inputs[2].default_value=lift; q.use_clamp=True; L.new(h.outputs[2],q.inputs[0])
        x=N.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; x.inputs[6].default_value=(*c,1); L.new(q.outputs[0],x.inputs[7]); o=x.outputs[2]
        if masked:
            k=N.new('ShaderNodeMapRange'); k.inputs[1].default_value=.28; k.inputs[2].default_value=.40; L.new(h.outputs[1],k.inputs[0]); u=N.new('ShaderNodeMix'); u.data_type='RGBA'; L.new(k.outputs[0],u.inputs[0]); L.new(s,u.inputs[6]); L.new(o,u.inputs[7]); o=u.outputs[2]
        L.new(o,p.inputs['Base Color'])
    for o in obs:
        o.data=o.data.copy(); me=o.data; base=me.materials[0].copy(); me.materials[0]=base
        if leather:
            m=base.copy(); me.materials.append(m); soft_={v for c in islands(me) if len(c) in(602,389) for v in c}
            for f in me.polygons: f.material_index=1 if f.vertices[0] in soft_ else 0
            tone(m,leather,1.1,.55,False)
        if wood: tone(base,wood,1.2,.35,True)
def keep(obs,f):
    """f(centre, size) of each loose part, in the chair's own box from 0 to 1"""
    for o in obs:
        o.data=o.data.copy(); b=bmesh.new(); b.from_mesh(o.data); P=np.array([v.co for v in o.data.vertices]); lo,hi=P.min(0),P.max(0); seen=set(); dead=[]
        for v in b.verts:
            if v in seen: continue
            st=[v]; c=[]; seen.add(v)
            while st:
                q=st.pop(); c.append(q)
                for e in q.link_edges:
                    w=e.other_vert(q)
                    if w not in seen: seen.add(w); st.append(w)
            A=(np.array([w.co for w in c])-lo)/(hi-lo)
            if not f((A.min(0)+A.max(0))/2,A.max(0)-A.min(0),len(c)): dead+=c
        bmesh.ops.delete(b,geom=dead,context='VERTS'); b.to_mesh(o.data); b.free()
def room(wall,floor,z,rough=.5):
    """a seamless studio: floor and wall in one, the corner rounded"""
    pts=[(-9,z)]+[(y,z) for y in (3.2,)]+[(3.2+1.6*math.sin(a),z+1.6-1.6*math.cos(a)) for a in np.linspace(.1,math.pi/2,14)]+[(4.8,9)]
    v=[(x,y,zz) for y,zz in pts for x in(-14,14)]; me=bpy.data.meshes.new('r'); me.from_pydata(v,[],[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(pts)-1)]); o=bpy.data.objects.new('r',me); link(o); [setattr(q,'use_smooth',True) for q in me.polygons]
    m=mat('room',color=(*wall,1),rough=rough)[0]; me.materials.append(m)
def soft(power=1.,warm=0):
    c=(1,1-.12*warm,1-.3*warm); area('k',(-3.6,-4,5),(0,0,0),(3.5,3.5),620*power,c); area('f',(4.6,-3.4,2.2),(0,0,0),(3,3),190*power,(1,1,1)); area('t',(0,1.5,5.5),(0,0,0),(5,2),240*power,c)
def shot(name,make,wall,lens=104,eye=.5,power=1.,warm=0,turn=-35,r=1.3,shift=0,samples=40,scale=100):
    if os.path.exists(f'{OUT}/{name}.png'): return
    _c.clear(); sc=reset(); sc.render.resolution_x=sc.render.resolution_y=480; sc.view_settings.view_transform='AgX'
    e,obs=make(turn,r); bpy.context.view_layer.update(); z=min((o.matrix_world@v.co).z for o in obs for v in o.data.vertices); room(wall,wall,z); soft(power,warm)
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(*[.5+.5*x for x in wall],1); w.node_tree.nodes['Background'].inputs[1].default_value=.35*power
    camera(lambda t:dict(loc=(shift,-9.2,eye+.9),look=(shift,0,-.06),lens=lens),1)
    setattr(sc.render.image_settings,'media_type','IMAGE'); sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_depth='8'; sc.render.resolution_percentage=scale; sc.cycles.samples=samples; sc.render.filepath=f'{OUT}/{name}.png'; sc.frame_set(0); bpy.ops.render.render(write_still=True); print('SHOT',name,flush=True)
chair=lambda **k:(lambda a,r:(lambda g:(k and recolour(g[1],**k),g)[1])(goods(C,r,turn=a)))
def cut(f,**k):
    def go(a,r):
        g=goods(C,r,turn=a); keep(g[1],f); k and recolour(g[1],**k); return g
    return go
def stretch(x,**k):
    def go(a,r):
        g=goods(C,r,turn=a); k and recolour(g[1],**k); g[0].scale=x; return g
    return go

W=(.93,.93,.92)
LIST=dict(
 same=lambda q:shot('same',chair(),(.80,.79,.77),turn=-35,**q),
 white=lambda q:shot('white',chair(leather=(.95,.86,.72)),W,turn=-28,**q),
 noarm=lambda q:shot('noarm',cut(lambda c,s,n:n not in(289,266,30,60,51)),(.55,.50,.45),turn=-40,warm=1,**q),
 tan=lambda q:shot('tan',stretch((.84,.84,1.06),leather=(.035,.035,.04)),(.62,.66,.68),turn=-22,**q),
 cushion=lambda q:shot('cushion',cut(lambda c,s,n:n in(602,77)),W,turn=-30,r=1.15,**q),
 nohead=lambda q:shot('nohead',cut(lambda c,s,n:c[2]<.93,wood=(.16,.085,.05)),(.72,.74,.78),turn=-46,**q),
 arm=lambda q:shot('arm',lambda a,r:goods('modern_arm_chair_01',r,turn=a),(.86,.84,.80),turn=-30,**q),
 sofa=lambda q:shot('sofa',lambda a,r:goods('sofa_03',r,turn=a),(.42,.46,.44),turn=-30,**q),
 want=lambda q:shot('want',chair(),(.045,.036,.038),turn=-35,power=.9,warm=1,**q))
if __name__=='__main__':
    n,st,sc_,sm=map(int,sys.argv[1:5]); sz=dict(scale=sc_,samples=sm)
    for k in list(LIST)[n::st]: LIST[k](dict(sz,scale=200) if k=='want' and sc_==100 else sz)
