"""The website's picture beside the offer: the machine with its price, built like the film's own scene but framed for a page. python offer6.py wide|tall -> test/offer6_*.exr"""
import sys; from shots import *; import patch, shots2, shots5, shots6
W_=dict(wide=(2400,1206,dict(loc=(4.05,-16.6,-.55),look=(4.9,0,-.10),lens=34.5)),tall=(1000,1351,dict(loc=(.5,-17.5,-.2),look=(.0,0,-.55),lens=62)))
k=sys.argv[1]; w,h,c=W_[k]; F=142; q=int(sys.argv[2]) if len(sys.argv)>2 else 100
cm=shots6.camera; shots6.camera=lambda fn,n:cm(lambda t:dict(fstop=4.,focus=16.,**c),n)
fn,n,sm=SHOTS['s11']; upd=fn(n); sc=bpy.context.scene; r=sc.render; [setattr(o,'hide_render',True) for o in bpy.data.objects if o.name.startswith('dust')]
r.resolution_x,r.resolution_y=w,h; r.resolution_percentage=q; sc.frame_set(F); upd and upd(F/FPS); r.use_motion_blur=False; sc.cycles.samples=40 if q==100 else 8; r.filepath=f'{S}/test/offer6_{k}.exr'; r.use_file_extension=False; bpy.ops.render.render(write_still=True); print('OFFER6',k,flush=True)
