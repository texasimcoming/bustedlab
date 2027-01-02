# renders the scenes of shots3 (s1, s14). python r5.py SHOT [--frames 1,2] [--stride a,b] [--scale] [--samples] [--out]
import argparse,math; import shots; from shots import *; import patch; shots.figure=patch.figure; import shots2; shots2.figure=patch.figure; import shots3; shots3.figure=patch.figure
a=argparse.ArgumentParser(); a.add_argument('shots'); a.add_argument('--frames'); a.add_argument('--scale',type=int,default=100); a.add_argument('--samples',type=int); a.add_argument('--stride',default='0,1'); a.add_argument('--out',default=S+'/frames'); a=a.parse_args()
for s in a.shots.split(','):
    t0=time.time(); fn,n,sm=SHOTS[s]; u=fn(n); h=bpy.data.objects.get('her'); print('BUILT',s,round(time.time()-t0,1),flush=True)
    def upd(t):
        if u: u(t)
        if h: c=bpy.context.scene.camera.matrix_world.translation; h.rotation_euler=(0,0,math.atan2(c.x-h.location.x,-(c.y-h.location.y)))
    i,j=map(int,a.stride.split(',')); run(n,upd,f'{a.out}/{s}',[int(x) for x in a.frames.split(',')] if a.frames else list(range(i,n,j)),a.scale,a.samples or sm)
