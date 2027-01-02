"""The machine, whole: the one time it is seen from outside, standing on black water. Its name is on the dark beside it."""
import shots; from shots import *
@shot(78,16)
def s3(n):
    reset(); R=machine(True); ZF=-2.92
    for h in R['blades']: h.rotation_euler=(0,IR0,0)
    key(R['A'],'rotation_euler',lambda t:(0,.05*t,0),n); key(R['B'],'rotation_euler',lambda t:(0,-.16*t-.5*ss(.5,1.5,t),0),n)
    key(R['C'],'rotation_euler',lambda t:(0,.22*t+.6*ss(.8,1.9,t),0),n); key(R['D'],'rotation_euler',lambda t:(0,-.3*t,0),n)
    M=R['mats']; on=lambda t:ss(.15,.9,t); key(M['violet'].inputs[1],'default_value',lambda t:1.2+21*on(t),n); key(M['tick'].inputs[1],'default_value',lambda t:.3+3.4*ss(.3,1.3,t),n)
    # black water, a little disturbed
    w,nt,p=mat('water3',color=(.004,.004,.007),metal=0,rough=.055,spec=.9); nz=nt.nodes.new('ShaderNodeTexNoise'); nz.noise_dimensions='4D'; nz.inputs['Scale'].default_value=.9; nz.inputs['Detail'].default_value=4
    tc=nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'],nz.inputs['Vector']); bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.10; bp.inputs['Distance'].default_value=.12; nt.links.new(nz.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],p.inputs['Normal']); key(nz.inputs['W'],'default_value',lambda t:.22*t,n)
    meshobj('floor3',[(-90,-60,ZF),(90,-60,ZF),(90,120,ZF),(-90,120,ZF)],[(0,1,2,3)],w)
    # light from behind it: a slow violet dawn on the haze, and its double in the water
    gm_=bpy.data.materials.new('dawn3'); gm_.use_nodes=True; g=gm_.node_tree; g.nodes.clear(); N=g.nodes; e_=N.new('ShaderNodeEmission'); e_.inputs[0].default_value=(.20,.11,.72,1); o_=N.new('ShaderNodeOutputMaterial'); g.links.new(e_.outputs[0],o_.inputs[0])
    tc2=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1/44,1,1/22); ln=N.new('ShaderNodeVectorMath'); ln.operation='LENGTH'; mr=N.new('ShaderNodeMapRange'); mr.interpolation_type='SMOOTHERSTEP'; mr.inputs['From Min'].default_value=1; mr.inputs['From Max'].default_value=0; mr.inputs['To Max'].default_value=1
    pw=N.new('ShaderNodeMath'); pw.operation='POWER'; pw.inputs[1].default_value=2.2; mu=N.new('ShaderNodeMath'); mu.operation='MULTIPLY'; g.links.new(tc2.outputs['Object'],mp.inputs[0]); g.links.new(mp.outputs[0],ln.inputs[0]); g.links.new(ln.outputs['Value'],mr.inputs['Value']); g.links.new(mr.outputs[0],pw.inputs[0]); g.links.new(pw.outputs[0],mu.inputs[0]); g.links.new(mu.outputs[0],e_.inputs[1])
    dw=meshobj('dawn3',[(-60,0,-20),(60,0,-20),(60,0,30),(-60,0,30)],[(0,1,2,3)],gm_); dw.location=(13,34,ZF+2.5); dw.visible_shadow=False; key(mu.inputs[1],'default_value',lambda t:.15*on(t),n)
    bpy.data.materials['blade'].node_tree.nodes; next(x for x in bpy.data.materials['blade'].node_tree.nodes if x.type=='BSDF_PRINCIPLED').inputs['Base Color'].default_value=(.07,.068,.085,1)
    a=area('back3',(1.5,7,1.5),(0,0,.5),(9,7),0,(.40,.26,1),spread=170); key(a.data,'energy',lambda t:2600*on(t),n); a.visible_camera=False; a.visible_glossy=False
    area('rimL',(-9,2.5,5),(0,0,0),(.7,9),1700,(.80,.74,1)); area('keyR',(7,-7,7),(0,0,0),(1.2,6),1500,(1,.96,.92)); area('low',(0,-6,ZF+.4),(0,0,-1),(8,.3),240,(.6,.5,1))
    k=area('sweep3',(0,-4,7),(0,0,0),(.4,8),900); key(k,'location',lambda t:(8-5.2*t,-5,5),n)
    dust(500,(-12,-14,ZF),(12,8,8),n)
    for o in bpy.data.objects:
        if o.name.startswith(('bore','core','rib')): o.hide_render=True
    def cam(t):
        e=1-(1-clamp((t+.25)/3.75))**2.4; ang=lerp(-.16,-.46,e); r=lerp(9.5,19.5,e); x=lerp(-.2,-4.2,e)
        return dict(loc=(r*math.sin(ang)*1.15,-r*math.cos(ang),lerp(-1.9,-1.35,e)),look=(x,0,lerp(.4,-.55,e)),lens=lerp(33,31,e),fstop=2.0,focus=r*.97,roll=.05*(1-e))
    camera(cam,n)
