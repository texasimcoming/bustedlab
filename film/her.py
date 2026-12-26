# the owner's picture of a woman seen from behind, cut out, her legs carried on to the floor, lit like the hall. Writes tex/her.png, which patch.py stands in the shots
import cv2,numpy as np,onnxruntime as ort
I=cv2.imread('pictures/woman.jpg'); h,w=I.shape[:2]; E=np.clip((cv2.bilateralFilter(I,7,12,5)/255.)**.42,0,1)
out=[]
for f,sz in(('isnet',1024),('u2h',320)):
    S=ort.InferenceSession(f'models/{f}.onnx',providers=['CPUExecutionProvider'])
    x=cv2.resize(E.astype('f4'),(sz,sz),interpolation=cv2.INTER_AREA)[...,::-1]; x=x/x.max(); x=(x-.5) if f=='isnet' else (x-np.array([.485,.456,.406]))/np.array([.229,.224,.225])
    m=S.run(None,{S.get_inputs()[0].name:x.transpose(2,0,1)[None].astype('f4')})[0][0,0]; m=(m-m.min())/(m.max()-m.min()); out.append(cv2.resize(m,(w,h),interpolation=cv2.INTER_CUBIC).clip(0,1))
np.save('tex/her_m2.npy',np.array(out)); cv2.imwrite('test/her_m.png',np.hstack([(np.dstack([m]*3)*255).astype('u1') for m in out]))
a_h,a_s=out; Y,X=np.mgrid[0:h,0:w].astype('f4'); st=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
al=np.maximum(np.clip((a_h-.04)/.9,0,1),np.clip((cv2.GaussianBlur(a_s,(0,0),.8)-.35)/.5,0,1)*st(462,492,Y))
lin=(I/255.).astype('f4')**2.2
# legs: the trousers go on down to the floor (the picture stops above the knee), narrowing a little, with a break over the shoe
H2=1556; L=np.zeros((H2,w,3),'f4'); A=np.zeros((H2,w),'f4'); L[:h]=lin; A[:h]=al; Y2,X2=np.mgrid[0:H2,0:w].astype('f4'); b0=1128
d=np.clip(Y2-b0,0,None); src=b0-np.abs((d+0)%180-90)*0-np.where((d//90)%2==0,d%90,90-d%90); mid=432.
c=np.where(X2<mid,367.,499.); tp=1+.10*st(0,300,d)-.05*st(300,390,d); sx=(X2-c-np.where(X2<mid,4,-4)*st(0,380,d))*tp+c
low=cv2.remap(lin,sx.astype('f4'),src.astype('f4'),cv2.INTER_LINEAR); lw=cv2.remap(al,sx.astype('f4'),np.full(sx.shape,1140.,'f4'),cv2.INTER_LINEAR); fo=1+.35*np.sin(d*.19+X2*.05)*st(300,350,d)
t=(d>0)[...,None]; L=np.where(t,low*fo[...,None],L); A=np.where(d>0,lw*(1-st(1508+4*np.sin(X2*.09),1516+4*np.sin(X2*.09),Y2)),A)
for cx in(371,494):          # shoes, from behind
    e=1-np.sqrt(((X2-cx)/31)**2+((Y2-1520)/22)**2); e=np.clip(e*14,0,1)*(Y2<1540); L=L*(1-e[...,None]*(1-A[...,None]))+np.array([.004,.0035,.004])*(e*(1-A))[...,None]; L=L+(e*np.exp(-((Y2-1507)/5)**2)*np.exp(-((X2-cx-8)/9)**2)*.02)[...,None]; A=np.maximum(A,e)
hair=np.zeros_like(A); hair[:h]=np.clip(a_h,0,1)
# the hall's light on her: the picture's own light turned down, a cool edge from the lamp on the left, violet on the right
suit=L.mean(-1,keepdims=True)*np.array([1.15,.95,1.0])*2.6; col=suit*(1-hair[...,None])+L*np.array([1.22,.92,.82])*.34*hair[...,None]
sk=(np.clip((X2-560)/8,0,1)*np.clip((Y2-900)/12,0,1)*(Y2<1000))[...,None]; col=col*(1-sk)+L*.38*sk
bl=lambda dx,s:cv2.GaussianBlur(cv2.warpAffine(A,np.float32([[1,0,dx],[0,1,4]]),(w,H2)),(0,0),s)
rl=np.clip(A-bl(9,4),0,1)*A; rr=np.clip(A-bl(-9,4),0,1)*A; tex=.6+.4*np.clip(L.mean(-1)/(cv2.GaussianBlur(L.mean(-1),(0,0),6)+1e-4),0,2)
col=col+(rl*tex)[...,None]*np.array([.15,.135,.13])*(.62+1.2*hair[...,None])+(rr*tex)[...,None]*np.array([.30,.10,.17])*(.55+1.0*hair[...,None])
rgb=np.clip(col,0,1)**(1/2.2); y0,y1,x0,x1=236,1548,216,648; P=np.dstack([rgb,A])[y0:y1,x0:x1]; P=cv2.resize(P,None,fx=1.5,fy=1.5,interpolation=cv2.INTER_CUBIC); cv2.imwrite('tex/her.png',(np.clip(P,0,1)*65535).astype('u2')); print(P.shape)
B=np.array([42,36,38])/255.; cv2.imwrite('test/her.png',((P[...,:3]**.8*P[...,3:]+B*(1-P[...,3:]))*255).clip(0,255).astype('u1'))
