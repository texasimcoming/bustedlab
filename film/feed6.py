"""The posts on the phone: each product photographed in a real room (Poly Haven, CC0), the way a shop's post looks. python feed6.py NAME scale samples"""
import sys; from shots import *; from shots2 import thing
# name: picture of the room, where the room is turned, its light, table, product size, turn, height of the eye
P=dict(desk_lamp_arm_01=('lythwood_room',200,1.1,'wood_table_001',1.45,-25,.25),round_spectacles=('comfy_cafe',60,1.75,'marble_01',.84,-28,1.5),potted_plant_04=('hotel_room',150,1.2,'wood_table_worn',1.25,0,.45),
  alarm_clock_01=('wooden_lounge',30,1.5,'wood_table_001',1.05,-18,.40),boombox=('brown_photostudio_02',110,1.2,'wood_table_worn',1.28,-22,.35),headphones=('christmas_photo_studio_04',80,1.1,'dark_wood',1.10,None,.45))
k=sys.argv[1]; h,rz,st,tb,r,tn,ez=P[k]; sc=reset(); w=sc.world; w.use_nodes=True; N=w.node_tree.nodes; L=w.node_tree.links; N.clear()
e=N.new('ShaderNodeTexEnvironment'); e.image=bpy.data.images.load(f'{S}/hdr/{h}.hdr'); b=N.new('ShaderNodeBackground'); b.inputs[1].default_value=st; o=N.new('ShaderNodeOutputWorld'); m=N.new('ShaderNodeMapping'); m.inputs['Rotation'].default_value=(0,0,math.radians(rz)); t=N.new('ShaderNodeTexCoord')
L.new(t.outputs['Generated'],m.inputs[0]); L.new(m.outputs[0],e.inputs[0]); L.new(e.outputs[0],b.inputs[0]); L.new(b.outputs[0],o.inputs[0])
import goods as g_
en,obs=(None,None) if k=='potted_plant_04' else g_.goods(k,r,tn,-82) if k=='digital_wrist_watch' else thing(k,r,tn)
if k=='potted_plant_04':
    import goods as g_; import os
    if not os.path.exists(f'{S}/m2/{k}'): os.symlink(f'{S}/models/{k}',f'{S}/m2/{k}')
    en,obs=g_.goods(k,r,0)
bpy.context.view_layer.update(); lo=min((o.matrix_world@v.co).z for o in obs if getattr(o.data,"vertices",None) for v in o.data.vertices); en.location.z-=lo
tm=pbr('table',tb,.16,(.5,1.),(.62,.62,.62),1.,coat=.15); q=box('table',(16,7.5,.3),(0,-1.2,-.151),tm,.05)
area('key',(-3.6,-3.2,4.6),(0,0,r*.8),(1.4,2.),230,(1,.97,.93)); area('rim',(3.2,2.6,3.),(0,0,r*.8),(.5,2.4),170,(.85,.9,1.))
H_=r*.92 if ez<1 else .5
camera(lambda t:dict(loc=(-.5,-11.,H_+ez*2.2),look=(0,0,H_-.15),lens=92,fstop=.55,focus=11.),1); sc.render.resolution_x,sc.render.resolution_y=852,1902
import shutil; shutil.rmtree(f'{S}/tex/f6_{k}',ignore_errors=True); run(1,None,f'{S}/tex/f6_{k}',scale=int(sys.argv[2]),samples=int(sys.argv[3]))
import cv2; from view import load
r,_=load(f'{S}/tex/f6_{k}/0000.exr'); r=r*1.15; r=np.where(r>.65,.65+.35*np.tanh((r-.65)/.7),r); g=np.clip(r,0,1)**(1/2.2); y=g.mean(-1,keepdims=True); g=np.clip(y+(g-y)*1.18,0,1); cv2.imwrite(f'{S}/tex/f6_{k}.png',(g[...,::-1]*255).round().astype('u1')); print('OK',k)
