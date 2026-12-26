# the photographed-looking hand (the owner's own generated picture) with our two screens set into its phone. Writes site/ph_a.npy, ph_b.npy (BGR, 0..1) and ph_m.npy (matte), 1920 wide
import cv2,os,numpy as np
P=cv2.imread('site/user_hand.jpg'); K=2; print(P.shape,'bg',P[20:60,20:200].mean((0,1)).round(1))
old=cv2.imread('site/n_b.png',-1).astype('f4')/65535; old=((old[...,:3]*old[...,3:]+np.array([9,4,5])/255*(1-old[...,3:]))*255).astype('u1')
sf=cv2.SIFT_create(6000)
if os.path.exists('site/H_old2photo.npy'): H=np.load('site/H_old2photo.npy')          # found once, on the screens the picture was made with; it holds for any screen
else:
    k1,d1=sf.detectAndCompute(old,None); k2,d2=sf.detectAndCompute(P,None); m=[a for a,b in cv2.BFMatcher().knnMatch(d1,d2,k=2) if a.distance<.7*b.distance]
    s=np.float32([k1[a.queryIdx].pt for a in m]); d=np.float32([k2[a.trainIdx].pt for a in m]); H,I=cv2.findHomography(s,d,cv2.RANSAC,1.5); e=np.linalg.norm(cv2.perspectiveTransform(s[None],H)[0]-d,axis=1)[I.ravel()==1]; print('matches',len(m),'inliers',int(I.sum()),'err px',e.mean().round(2))
    np.save('site/H_old2photo.npy',H)
rd=lambda n:(lambda A:(A[...,:3]*A[...,3:]+np.array([9,4,5])/255*(1-A[...,3:])).astype('f4'))(cv2.imread(f'site/n_{n}.png',-1).astype('f4')/65535)
A,B=rd('a'),rd('b'); df=np.abs(A-B).max(-1); q=(df>.035).astype('u1'); q=cv2.morphologyEx(q,cv2.MORPH_OPEN,np.ones((3,3))); n,l,st,_=cv2.connectedComponentsWithStats(q); c=1+st[1:,4].argmax(); hull=cv2.convexHull(cv2.findNonZero((l==c).astype('u1')))
gm=np.zeros(df.shape,'u1'); cv2.fillConvexPoly(gm,hull,255); gm=cv2.dilate(gm,np.ones((7,7))); print('glass',cv2.boundingRect(hull))
W,HH=1200,1300; S=np.diag([W/960,W/960,1.]); M=S@H; wp=lambda x:cv2.warpPerspective(x,M,(W,HH),flags=cv2.INTER_LANCZOS4)
p=cv2.resize(P,(W,HH),interpolation=cv2.INTER_LANCZOS4).astype('f4')/255; p=np.clip(p+.35*(p-cv2.GaussianBlur(p,(0,0),1.3)),0,1)
g=cv2.GaussianBlur(wp(gm).astype('f4')/255,(0,0),1.2)[...,None]; a,b=np.clip(wp(A),0,1),np.clip(wp(B),0,1)
# the post is a bright picture: its light falls on the fingers beside it
sp=cv2.GaussianBlur(np.maximum(a-b,0)*g,(0,0),70); hand=p*(1-g); pa=hand*(1+sp*1.5)+a*g; pb=hand+b*g
# ---- the cut-out, on a bigger sheet: the picture stops in the middle of the sleeve, an arm does not
CW,CH=1560,1560; pad=lambda x,v=0:cv2.copyMakeBorder(x.astype('f4'),0,CH-HH,0,CW-W,cv2.BORDER_CONSTANT,value=v)
Y,X=np.mgrid[0:CH,0:CW].astype('f4'); q_=lambda L:np.float32([[(560+x/2.4)*1.25,(660+y/2.4)*1.25] for x,y in L])   # points read off a 2.4x enlargement of the picture's lower right corner
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
cuff=[(690,300),(668,250),(640,222),(655,214),(680,210),(705,214),(730,232),(760,258),(820,289),(890,327)]            # the sleeve's upper edge
low=[(235,790),(243,822),(262,846),(292,866),(350,890),(420,914)]                                                     # its lower lip
inner=[(690,300),(700,322),(691,370),(650,450),(590,545),(520,640),(440,725),(360,803),(305,783),(235,790)]           # where it meets the skin
A0,A1=q_([(890,327)])[0],q_([(420,914)])[0]; D=np.array([np.cos(np.radians(30.5)),np.sin(np.radians(30.5))]); N=np.array([-D[1],D[0]])
far=[A0+D*r for r in np.linspace(60,1500,20)]; far2=[A1+D*r+N*6*np.sin(r/90) for r in np.linspace(1500,60,20)]; far=[p_+N*7*np.sin(r/75+.6) for p_,r in zip(far,np.linspace(60,1500,20))]
def smooth(pts,n=600):
    p_=np.array(pts,'f8'); d_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p_,axis=0),axis=1))]; t_=np.linspace(0,d_[-1],n); c_=np.stack([np.interp(t_,d_,p_[:,a_]) for a_ in(0,1)],1); r=cv2.GaussianBlur(np.pad(c_,((40,40),(0,0)),'reflect',reflect_type='odd').astype('f4'),(1,41),0,None,5)[40:-40]; return r
top=smooth(list(q_(cuff[2:]))+far); bot=smooth(far2+list(q_(low)[::-1])); inn=q_(inner)
poly=np.vstack([top,bot,inn[::-1]]); sm=np.zeros((CH*2,CW*2),'u1'); cv2.fillPoly(sm,[np.round(poly*2).astype('i4')],255); sm=cv2.GaussianBlur(cv2.resize(sm,(CW,CH),interpolation=cv2.INTER_AREA).astype('f4')/255,(0,0),.9)
u=(X-A0[0])*D[0]+(Y-A0[1])*D[1]; v=(X-A0[0])*N[0]+(Y-A0[1])*N[1]; wid=float((A1-A0)@N); print('sleeve width px',round(wid))
# the knit: the real ribs, evened out, carried on down the arm (they run along it)
pp=pad(p); gy=pp.mean(-1); base=cv2.GaussianBlur(gy,(0,0),9)+.004; det=np.clip(gy/base,.45,1.8)
rng=np.random.default_rng(3); no=lambda s_:(lambda z:(z-z.mean())/z.std())(cv2.GaussianBlur(rng.standard_normal((CH,CW)).astype('f4'),(0,0),s_)); n1,n2=no(60),no(24)
tri=lambda x,a_,b_:a_+(b_-a_)*np.abs(((x-a_)/(b_-a_)+1)%2-1); um=tri(u+n2*4,-50,4); vm=tri(v+n1*3*ss(0,80,u),32,172)
sx=(A0[0]+um*D[0]+vm*N[0]).astype('f4'); sy=(A0[1]+um*D[1]+vm*N[1]).astype('f4'); knit=cv2.remap(det,sx,sy,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT); knit=1+(np.clip(knit,.5,1.7)-1)*.9
w=np.clip(v/wid,0,1); fold=1+.16*n1*ss(20,200,u)+.10*np.sin(u/46+v/70+n1)*ss(40,220,u)
tone=(.125*np.exp(-w/.13)+.062*np.exp(-((w-.25)/.28)**2)+.026+.050*np.exp(-(1-w)/.05))*fold                       # light from above and behind, as on the hand
slv=(tone*knit)[...,None]*np.array([1.22,.80,.92],'f4')                                                              # BGR: the same violet-black
real=np.maximum(ss(-20,-56,u)*(1-ss(120,176,v)),ss(338,352,v)*ss(-92,-122,u))[...,None]                                                                                      # near the cuff's edge the photograph itself, lifted a little so the knit reads
lift=pp*1.25+.45*slv*ss(.25,.6,w)[...,None]
S_=np.clip(slv*(1-real)+lift*real,0,1)
sk=cv2.GaussianBlur((lambda z:(cv2.fillPoly(z,[np.round(np.vstack([inn,q_([(0,760),(0,0),(560,0),(640,222)])])).astype('i4')],1),z)[1])(np.zeros((CH,CW),'u1')).astype('f4'),(0,0),1.1)
near=cv2.distanceTransform((sk<.5).astype('u1'),cv2.DIST_L2,5); cs=(1-.80*np.exp(-np.maximum(near-3,0)/11))[...,None]; S_=S_*(real+(1-real)*cs)                        # the hand's shadow on the knit
k_=(sm*(1-sk))[...,None]
def sheet(I): return pad(I)*(1-k_)+S_*k_
# hand and phone: what is brighter than the backdrop, plus the phone's own outline (it is dark too), gaps left open
bg=np.median(p[25:75,30:250].reshape(-1,3),0); d=cv2.GaussianBlur(np.abs(p-bg).max(-1),(0,0),1.1); k=(d>.030).astype('u1'); k=cv2.morphologyEx(k,cv2.MORPH_OPEN,np.ones((3,3))); k=cv2.morphologyEx(k,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)))
n_,l_,st_,_=cv2.connectedComponentsWithStats(k); k=np.isin(l_,[z for z in range(1,n_) if st_[z,4]>1500]).astype('u1'); inv=1-k; n_,l_,st_,_=cv2.connectedComponentsWithStats(inv); k[np.isin(l_,[z for z in range(1,n_) if st_[z,4]<500])]=1
ph=np.clip(wp(cv2.imread('site/n_b.png',-1)[...,3].astype('f4')/65535),0,1); hm=cv2.GaussianBlur(k.astype('f4'),(0,0),1.0); hm=np.clip((hm-.35)/.6,0,1); hm=pad(np.maximum(hm,ph)); hm*=1-sm*(1-sk)
fall=1-ss(150,520,u+.12*v); f=np.maximum(hm,sm*(1-sk)*fall); f=np.maximum(f,pad(ph)); f*=np.clip((CW-X)/60,0,1)*np.clip((CH-Y)/60,0,1)
pa,pb=sheet(pa),sheet(pb)
np.save('site/ph_a.npy',np.clip(pa,0,1).astype('f4')); np.save('site/ph_b.npy',np.clip(pb,0,1).astype('f4')); np.save('site/ph_m.npy',f)
for nme,x,(x0,y0),(x1,y1) in(('top',0,(390,92),(825,108)),('bottom',1,(355,1120),(780,1150))):
    t=cv2.perspectiveTransform(np.float32([[[x0,y0],[x1,y1]]]),M)[0]; sl=(t[1,1]-t[0,1])/(t[1,0]-t[0,0]); y_=lambda X:(t[0,1]+(X-t[0,0])*sl)/HH*100; print(nme,'y at left/right %',round(float(y_(0)),2),round(float(y_(W)),2),'deg',round(float(np.degrees(np.arctan(sl))),2),'x %',(t[:,0]/W*100).round(1))
# ---- and what shot0.py needs: the hand and the sleeve without the phone, the phone alone, and the feed's texture to the glass
np.save('site/s0_hand.npy',(pad(p)*(1-k_)+S_*k_).astype('f4')); np.save('site/s0_hm.npy',np.maximum(hm,sm*(1-sk)).astype('f4')); np.save('site/s0_ph.npy',pad(ph).astype('f4')); np.save('site/s0_sl.npy',(sm*(1-sk)).astype('f4')); np.save('site/s0_u.npy',u.astype('f4'))
R0=cv2.imread('site/n_a.png',-1).astype('f4')/65535; np.save('site/n_phone.npy',np.clip(cv2.warpPerspective(np.where(R0[...,3:]>.02,R0[...,:3],0),M,(CW,CH),flags=cv2.INTER_LANCZOS4),0,1)[...,::-1].astype('f4'))
T=cv2.imread('tex/screenF.png'); k1,d1=sf.detectAndCompute(T,None); k2,d2=sf.detectAndCompute((np.clip(A,0,1)*255).astype('u1'),None); m=[a for a,b in cv2.BFMatcher().knnMatch(d1,d2,k=2) if a.distance<.75*b.distance]
Ht,_=cv2.findHomography(np.float32([k1[a.queryIdx].pt for a in m]),np.float32([k2[a.trainIdx].pt for a in m]),cv2.RANSAC,2.); np.save('site/H_tex.npy',M@Ht); np.save('site/rect.npy',cv2.warpPerspective(A,np.linalg.inv(Ht),(852,1902),flags=cv2.INTER_LANCZOS4))
P_='../site/public/film/hero'
for n,I in(('a',pa),('b',pb)):
    R=(np.dstack([np.clip(I,0,1),f])*255).round().astype('u1')
    for w in(560,840,1200): cv2.imwrite(f'{P_}-{n}-{w}.webp',cv2.resize(R,(round(w*CW/W),round(w*CH/W)),interpolation=cv2.INTER_AREA) if w<W else R,[cv2.IMWRITE_WEBP_QUALITY,86])
cv2.imwrite('../site/public/film/chip-want.webp',cv2.resize((np.clip(a,0,1)*255).astype('u1')[395:675,290:710],(264,176),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,86])
v=lambda I:((I*f[...,None]+np.array([60,20,34])/255*(1-f[...,None]))*255).clip(0,255).astype('u1'); cv2.imwrite('test/ph.png',np.hstack([v(pa),v(pb)]))
