# pictures of the product, from our own model. feed: the post on the phone (tall). photo: the example on the website (square)
from shots import *
k=sys.argv[1]; T=k=='test'; W0,H0,sm=dict(feed=(852,1902,72),photo=(1080,1080,40))[sys.argv[2]]; kind=sys.argv[2]
sc=reset(); R,D=seated('a',q=.7,shell=(.70,.70,.72)); D['lens'].default_value=5.5; D['turn'].default_value=(.3,.1,.5); D['laser'].default_value=5
if kind=='feed': wc,tc=(.30,.22,.42),(.16,.085,.045)
else: wc,tc=(.16,.15,.20),(.045,.040,.048)
w,_,_=mat('wall',color=wc,rough=.9); box('back',(60,.3,40),(0,6.2,6),w); d,_,_=mat('desk',color=tc,rough=.32,coat=.4,coat_rough=.15); box('desk',(40,26,.3),(0,-6.8,-1.44),d)
R.rotation_euler=(0,0,.34); P=1. if kind=='feed' else .8
o=projector('neb',(.2,1.3,.4),(.3,6,3.0),3900*P,118,1,seed=2.3); o=projector('st',(.2,1.3,.4),(.3,6,3.0),26000*P,122,1,seed=2.3,stars=15,size=.012)
area('key',(-4.2,-4.4,4.2),(0,0,.1),(1.8,2.6),330,(1,.95,.90)); area('fill',(4.6,-3.2,1.2),(0,0,0),(1.2,3),70,(.72,.62,1)); area('rim',(3.6,2.6,2.8),(0,0,.3),(.6,3),230,(.62,.42,1)); area('rim2',(-3.8,2.6,1.6),(0,0,.3),(.5,3),160,(.35,.62,1))
if kind=='feed':
    for i in range(16):            # a string of small lights, far out of focus
        x=-4.6+i*.62; z=4.9-.55*math.sin((i%8)/7*math.pi); m,_=emis(f'l{i}',(1,.62,.28),7); bpy.ops.mesh.primitive_uv_sphere_add(radius=.045,location=(x,5.4,z)); bpy.context.object.data.materials.append(m)
    camera(lambda t:dict(loc=(-.5,-13.2,.95),look=(0,0,.62),lens=76,fstop=1.6,focus=12.6),1)
else: camera(lambda t:dict(loc=(-.4,-11.8,.75),look=(0,0,-.04),lens=108,fstop=2.6,focus=11.2),1)
sc.render.resolution_x,sc.render.resolution_y=W0,H0; run(1,None,f'{S}/{"test" if T else "tex"}/pr_{kind}',scale=30 if T else 100,samples=14 if T else sm)
import cv2; from view import load
r,_=load(f'{S}/{"test" if T else "tex"}/pr_{kind}/0000.exr'); r=r*1.25; r=np.where(r>.7,.7+.3*np.tanh((r-.7)/.6),r); g=np.clip(r,0,1)**(1/2.2); b=cv2.GaussianBlur(np.clip(r-.6,0,1),(0,0),r.shape[1]/60); g=np.clip(g+b*.5,0,1)
cv2.imwrite(f'{S}/{"test" if T else "tex"}/pr_{kind}.png',(g[...,::-1]*255).round().astype('u1')); print('OK',kind)
