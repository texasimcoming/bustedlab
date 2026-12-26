# the phone alone, with a screen on it, for photo.py to set into the hand: hero.py screenF.png <dir>/site/n_a.png 1200 1300 20, and screenB.png to n_b.png
import sys; from shots import *; import bpy
tex,out,W,H,sp=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5])
sc=reset(); root=bpy.data.objects.new('phone',None); link(root)
m=bpy.data.materials.new('screen'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); N=nt.nodes; L=nt.links; tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1/SW,SY,1); mp.inputs['Location'].default_value=(.5,.5,0); L.new(tc.outputs['Object'],mp.inputs[0])
i=N.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(f'{S}/tex/{tex}'); i.extension='EXTEND'; i.interpolation='Cubic'; L.new(mp.outputs[0],i.inputs[0]); P=N.new('ShaderNodeBsdfPrincipled'); P.inputs['Base Color'].default_value=(.004,.004,.006,1); P.inputs['Roughness'].default_value=.14; P.inputs['Coat Weight'].default_value=.35; P.inputs['Coat Roughness'].default_value=.04; L.new(i.outputs[0],P.inputs['Emission Color']); P.inputs['Emission Strength'].default_value=1.0; o=N.new('ShaderNodeOutputMaterial'); L.new(P.outputs[0],o.inputs[0])
for q in smartphone(m,'status0.png' if 'F' in tex else 'status1.png'): q.parent=root
root.rotation_euler=(-.05,.055,-.20)
area('k',(-4.5,-5,4.5),(0,0,-.4),(2.4,3.2),330,(.86,.82,1)); area('r',(5.0,2.6,1.6),(.6,0,-.6),(.7,5),620,(.50,.30,1)); area('l',(-4.2,2.4,.4),(0,0,0),(.6,5),420,(.66,.45,1)); area('w',(3.2,-3.5,-3.5),(1,0,-1),(2,1),60,(1,.62,.42))
camera(lambda t:dict(loc=(-.25,-11.2,.35),look=(.34,0,-.10),lens=99,fstop=8,focus=11.1),111)
sc.camera.data.shift_x=-.0692; r=sc.render; r.film_transparent=True; r.resolution_x,r.resolution_y,r.resolution_percentage=W,H,100; r.use_motion_blur=False; sc.cycles.samples=sp; sc.use_nodes=False; sc.view_settings.view_transform='Standard'; r.image_settings.media_type='IMAGE'; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'; r.use_file_extension=True; sc.frame_set(0); r.filepath=out
bpy.ops.render.render(write_still=True); print('OK',out)
