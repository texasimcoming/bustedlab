"""The $4.99 shot's last moment at one and a half times the size, for the website: python offer_still.py -> test/offer_hd.exr"""
import shots; from shots import *; import patch
shots.figure=patch.figure; F=150; fn,n,sm=SHOTS['s11']; upd=fn(n); sc=bpy.context.scene; r=sc.render; h=bpy.data.objects['her']; bpy.data.objects['sheen'].visible_glossy=False; [setattr(o,'hide_render',True) for o in bpy.data.objects if o.name.startswith('dust')]   # in a still, dust is dirt
sc.frame_set(F); upd and upd(F/FPS); c=sc.camera.matrix_world.translation; h.rotation_euler=(0,0,math.atan2(c.x-h.location.x,-(c.y-h.location.y))); bpy.context.view_layer.update()
h.hide_render=True      # nobody in it: she is in the film twice, at the start and when the wall opens
r.resolution_percentage=150; r.use_motion_blur=False; r.use_border=True; r.use_crop_to_border=False; r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=.42,1,0,1; sc.cycles.samples=24; r.filepath=f'{S}/test/offer_hd.exr'; r.use_file_extension=False; bpy.ops.render.render(write_still=True); print('OFFER2X',flush=True)
