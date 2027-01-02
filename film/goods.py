"""Everyday products for the film: photoscanned models from Poly Haven (CC0), brought to one size and turned to face us."""
from lib import *
import mathutils
# name: turn about the vertical (deg), tilt, size factor
G=dict(Camera_01=(-20,0,1),gamepad=(0,62,1),gaming_console=(-30,0,1),round_spectacles=(-28,0,1.05),digital_wrist_watch=(-25,0,.95),plastic_thermos=(-10,0,1),desk_lamp_arm_01=(-35,0,1.1),boombox=(-25,0,1.1),portable_cassette_player=(-20,60,1),
 classic_laptop=(-28,0,1.05),television_02=(-25,0,1),vintage_pocket_watch=(0,70,.95),football=(20,0,.85),Ukulele_01=(-10,0,1.15),mid_century_lounge_chair=(-35,0,1.1),modern_arm_chair_01=(-30,0,1.05),modern_ceiling_lamp_01=(0,0,1),alarm_clock_01=(-20,0,.95),
 ceramic_vase_02=(0,0,1),vintage_electric_kettle=(-60,0,1),throw_pillows_01=(-15,0,1),fishermans_hat=(-20,0,1),vintage_suitcase=(-25,0,1.05),binoculars=(-20,40,1),vintage_video_camera=(-60,0,1.1),sofa_03=(-30,0,1.15),rubber_duck_toy=(-45,0,.9),
 ceramic_vase_04=(0,0,1),leather_cleaner_can=(-15,0,1),chess_set=(-25,0,1.1))
_c={}
DROP={}
def goods(name,r=1.0,turn=None,tilt=None):
    """one product, its largest measure 2r, centred on an empty that can be moved and turned"""
    a,b,k=G.get(name,(0,0,1)); a=a if turn is None else turn; b=b if tilt is None else tilt
    if name in _c:                      # a second one shares the meshes
        obs=[]
        for me,mw in _c[name]: o=bpy.data.objects.new(name,me); link(o); o.matrix_world=mw; obs.append(o)
    else:
        old=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{S}/m2/{name}/{name}.gltf'); bpy.context.view_layer.update(); new=[o for o in bpy.data.objects if o not in old]; obs=[o for o in new if o.type=='MESH']; W_=[o.matrix_world.copy() for o in obs]
        for o,w in zip(obs,W_): o.parent=None; o.matrix_world=w
        for o in new:
            if o not in obs: bpy.data.objects.remove(o)
        if name in DROP:
            keep=[]
            for o in obs:
                ps=np.array([o.matrix_world@v.co for v in o.data.vertices]).mean(0); (keep.append(o) if DROP[name](o,ps) else bpy.data.objects.remove(o))
            obs=keep
        _c[name]=[(o.data,o.matrix_world.copy()) for o in obs]
    pts=np.array([o.matrix_world@v.co for o in obs for v in o.data.vertices]); lo,hi=pts.min(0),pts.max(0); c=(lo+hi)/2; s=2*r*k/max(hi-lo); s=min(s,2.5*r*k/np.linalg.norm(hi-lo))
    T=Matrix.Rotation(math.radians(b),4,'X')@Matrix.Rotation(math.radians(a),4,'Z')@Matrix.Scale(s,4)@Matrix.Translation(-Vector(c)); e=bpy.data.objects.new(name+'_e',None); link(e)
    for o in obs: o.matrix_world=T@o.matrix_world; mw=o.matrix_world.copy(); o.parent=e; o.matrix_world=mw
    return e,obs
def studio():
    area('top',(0,-1.6,4),(0,0,0),(4,.6),260,(1,.98,.96)); area('back',(0,3.0,1.6),(0,0,0),(5,1.6),170,(.8,.75,1)); area('f',(-4,-4.6,1.8),(0,0,0),(.9,3),420); area('g',(4,-3,.5),(0,0,0),(.4,3),90,(.6,.45,1))
if __name__=='__main__':
    n=int(sys.argv[1]); st=int(sys.argv[2]); q=int(sys.argv[3]); L=list(G)[n::st]
    for k in L:
        _c.clear(); sc=reset(); sc.render.resolution_x,sc.render.resolution_y=1024,768; goods(k,1.32); studio(); camera(lambda t:dict(loc=(0,-9.2,.9),look=(0,0,-.02),lens=88),1); run(1,None,f'{S}/tex/g_{k}',scale=q,samples=int(sys.argv[4]))
