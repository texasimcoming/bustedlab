# the room behind the first shot, with the phone taken out: one frame, far out of focus. shot0.py puts the hand in front of it
from shots import *
fn,n,sm=SHOTS['s0']; fn(n)
for o in [o for o in bpy.data.objects if o.name.startswith('phone') or o.parent is not None]:
    if o.type in('MESH','CURVE','EMPTY'): bpy.data.objects.remove(o,do_unlink=True)
run(n,None,f'{S}/plate',[60],75,24)
