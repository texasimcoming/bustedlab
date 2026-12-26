import sys; from lib import *; import bpy
CF=dict(desk_lamp_arm_01=((.12,.35,.95),(8,0,28)),ceramic_vase_02=((.92,.28,.55),(8,0,20)),alarm_clock_01=((.98,.72,.15),(10,0,24)),potted_plant_04=((.92,.28,.55),(8,0,20)),round_spectacles=((.10,.72,.55),(18,0,25)))
for nme,(col,rot) in CF.items():
    sc=reset(); bpy.ops.import_scene.gltf(filepath=f'{S}/models/{nme}/{nme}.gltf'); obs=[o for o in bpy.context.scene.objects if o.type=='MESH']; bpy.context.view_layer.update()
    P=[o.matrix_world@v.co for o in obs for v in o.data.vertices]; lo=[min(p[i] for p in P) for i in range(3)]; hi=[max(p[i] for p in P) for i in range(3)]; k=(1.35 if nme=='round_spectacles' else 1.45 if nme in('alarm_clock_01','desk_lamp_arm_01') else 1.75)/max(b-a for a,b in zip(lo,hi))
    r=bpy.data.objects.new('r',None); link(r)
    for o in bpy.context.scene.objects:
        if o.parent is None and o is not r: o.parent=r; 
    q=bpy.data.objects.new('q',None); link(q); r.parent=q; r.location=[-k*(a+b)/2 for a,b in zip(lo,hi)]; r.scale=(k,)*3; q.rotation_euler=[math.radians(a) for a in rot]
    bg,_,_=mat('bg',color=col,rough=.7); box('bk',(30,.1,30),(0,4,0),bg); area('k',(-3,-4,4),(0,0,0),(2,2),420,(1,.97,.94)); area('f',(4,-3,1),(0,0,0),(1,4),220); area('b',(0,1,4),(0,4,0),(6,1),200)
    camera(lambda t:dict(loc=(0,-9,.6),look=(.10,0,-.12),lens=78),1); sc.render.resolution_x=852; sc.render.resolution_y=1902
    sc.cycles.samples=24; sc.view_settings.view_transform='AgX'; sc.render.resolution_percentage=60; sc.render.image_settings.media_type='IMAGE' if hasattr(sc.render.image_settings,'media_type') else None
    sc.render.image_settings.file_format='PNG'; sc.use_nodes=False; sc.frame_set(0); sc.render.filepath=f'{S}/tex/p_{nme}.png'; sc.render.use_file_extension=True; bpy.ops.render.render(write_still=True); print('OK',nme)
