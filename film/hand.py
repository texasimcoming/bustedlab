# solves how a real right hand holds the phone, and how its thumb gets to where the shot needs it. Writes tex/hand.npz
import numpy as np,math,bpy,sys
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as Ro
S='/tmp/claude-0/s/678273789145/scratchpad/film'; K=21.7
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f'{S}/models/hand_right.glb')
A=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]; M=[o for o in bpy.data.objects if o.name.startswith('r_hand')][0]
H={b.name:np.array(A.matrix_world@b.head_local) for b in A.data.bones}; V=np.array([M.matrix_world@v.co for v in M.data.vertices])
FI=['index-finger','middle-finger','ring-finger','pinky-finger']; J=['metacarpal','phalanx-proximal','phalanx-intermediate','phalanx-distal','tip']; TH=['thumb-metacarpal','thumb-phalanx-proximal','thumb-phalanx-distal','thumb-tip']
u=lambda v:v/np.linalg.norm(v)
def frame(d,t,g):                                    # along the finger, across the nail, out of the nail
    a=u(t-d); q=V[(np.abs((V-d)@a-.012)<.010)&(np.linalg.norm(V-d-((V-d)@a)[:,None]*a,axis=1)<.016)]; c=q.mean(0); w=q-c; w-=np.outer(w@a,a); e,E=np.linalg.eigh(w.T@w); n=E[:,1]; n=n if n@g>0 else -n; return a,np.cross(n,a),n
NF={f:frame(H[f+'-phalanx-distal'],H[f+'-tip'],np.array([1.,0,0])) for f in FI}
a=u(H['thumb-tip']-H['thumb-phalanx-distal']); NF['thumb']=frame(H['thumb-phalanx-distal'],H['thumb-tip'],np.array([.75,.65,0])); print({k:np.round(v[2],2) for k,v in NF.items()})
rot=lambda ax,an,c:(lambda R:(R,c-R@c))(Ro.from_rotvec(u(ax)*an).as_matrix())
mul=lambda P,Q:(P[0]@Q[0],P[0]@Q[1]+P[1]); app=lambda P,x:x@P[0].T+P[1]
def finger(f,p):
    ab,m,i=p; h=[H[f'{f}-{j}'] for j in J]; ax=u(np.cross(h[2]-h[1],np.array([-1.,0,0]))); T=mul(rot(np.array([1.,0,0]),ab,h[1]),rot(ax,m,h[1])); T2=mul(T,rot(ax,i,h[2])); T3=mul(T2,rot(ax,.62*i,h[3])); return T,T2,T3
def thumb(p):
    h=[H[j] for j in TH]; n=NF['thumb'][2]; ax=u(np.cross(h[2]-h[1],-n)); T=(lambda R:(R,h[0]-R@h[0]))(Ro.from_rotvec(p[:3]).as_matrix()); T1=mul(T,rot(ax,p[3],h[1])); T2=mul(T1,rot(ax,p[4],h[2])); return T,T1,T2
root=lambda q:(Ro.from_rotvec(q[:3]).as_matrix()*K,q[3:6]); R0=Ro.from_euler('y',-38,degrees=True).as_matrix()@np.array([[0,1,0],[1,0,0],[0,0,-1.]]); 
def sd(p): q=np.abs(p-np.array([0,.0,0]))-np.array([.775,.0975,1.65]); return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)
seg=lambda a,b,n=5:[a+(b-a)*i/(n-1) for i in range(n)]
def pts(q,fp,tp):
    G=root(q); P=[];r=[];tips=[]
    for k,f in enumerate(FI):
        h=[H[f'{f}-{j}'] for j in J]; T=finger(f,fp[3*k:3*k+3]); w=[app(G,app(T[i],np.array(seg(h[i+1],h[i+2])))) for i in range(3)]; P+=w; r+=[[.0088]*5,[.0080]*5,[.0072]*5]; P.append(app(G,np.array(seg(h[0],h[1])))); r.append([.0125]*5); tips.append(w[2][-1])
    return np.concatenate(P),np.concatenate(r)*K,np.array(tips),G
def th(G,tp):
    h=[H[j] for j in TH]; T=thumb(tp); P=np.concatenate([app(G,app(T[i],np.array(seg(h[i],h[i+1])))) for i in range(3)]); n=G[0]@T[2][0]@NF['thumb'][2]/K; ax=G[0]@T[2][0]@NF['thumb'][0]/K; pad=app(G,app(T[2],H['thumb-tip']-NF['thumb'][2]*.0062-NF['thumb'][0]*.002)); return P,n,ax,pad
TT=np.array([[-.93,-.06,-.22],[-.95,-.08,-.62],[-.95,-.08,-1.0],[-.93,-.06,-1.34]]); BT=np.array([.50,-.17,-1.25])
TM=np.array([0,0,0,.2,.35])
def loss(x):
    q,fp,tp=x[:6],x[6:18],x[18:]; P,r,tips,G=pts(q,fp,tp); Pt,n,ax,pad=th(G,tp); W=app(G,H['wrist']); rt=np.repeat([.0125,.0095,.0085],5)*K; rt[:5]*=.8
    return np.concatenate([(tips-TT).ravel()*3,(pad-BT)*7,np.minimum(sd(P)-r,0)*12,np.minimum(sd(Pt)-rt,0)*4,fp[0::3]*.6,(fp[1::3]-.9)*.12,(fp[2::3]-.9)*.12,np.minimum(fp[1::3]+.2,0)*5,np.minimum(fp[2::3],0)*5,(tp-TM)*np.array([.35,.35,.35,.3,.3]),np.minimum(tp[3:],-.1)+.1,(n-u(np.array([.35,-.85,.15])))*.8,[min(W[1]-.45,0)*2]])
best=None
for a0 in(-25,-45,-62):
    x0=np.concatenate([Ro.from_matrix(Ro.from_euler('y',a0,degrees=True).as_matrix()@np.array([[0,1,0],[1,0,0],[0,0,-1.]])).as_rotvec(),[.6,.2,-1.0],[0,.7,.8]*4,TM]); s=least_squares(loss,x0,max_nfev=120); print(a0,round(s.cost,3)); best=s if best is None or s.cost<best.cost else best
x=best.x; P,r,tips,G=pts(x[:6],x[6:18],0); Pt,n,ax,pad=th(G,x[18:]); print('tips',np.round(tips-TT,2).tolist(),'pad',np.round(pad-BT,2),'pen',round(float((sd(P)-r).min()),2),'nail',np.round(n,2),'fp',np.round(np.degrees(x[6:18])).tolist(),'tp',np.round(np.degrees(x[18:])).tolist(),'wrist',np.round(app(G,H['wrist']),2))
# ---- the thumb, frame by frame
from handpath import tipat,NFR
tp=x[18:].copy(); TP=[]; E=[]
def lt(p,t,prev): Pt,n,ax,pad=th(G,p); return np.concatenate([(pad-t)*7,np.minimum(sd(Pt)[5:]-np.repeat([.0095,.0085],5)*K*.9,0)*6,(p-TM)*np.array([.25,.25,.25,.25,.25]),(p-prev)*.5,(np.minimum(p[3:],-.1)+.1),(n-u(np.array([.35,-.85,.15])))*.5])
for f in range(-1,NFR+2): s=least_squares(lt,tp,args=(tipat(f/24),tp),max_nfev=25); tp=s.x; TP.append(tp.copy()); E.append(np.linalg.norm(th(G,tp)[3]-tipat(f/24)))
TP=np.array(TP); print('thumb err max',round(max(E),3),'mean',round(float(np.mean(E)),3),'step',round(float(np.degrees(np.abs(np.diff(TP,axis=0)).max())),1))
D={}
for k,f in enumerate(FI):
    for j,T in zip(J[1:4],finger(f,x[6+3*k:9+3*k])): D[f'{f}-{j}']=np.vstack([np.c_[T[0],T[1]],[0,0,0,1]])
    D[f+'-tip']=D[f+'-phalanx-distal']
F4=lambda T:np.vstack([np.c_[T[0],T[1]],[0,0,0,1]]); TD=np.array([[F4(T) for T in thumb(p)] for p in TP]); g=np.eye(4); g[:3,:3]=G[0]; g[:3,3]=G[1]
np.savez(f'{S}/tex/hand.npz',G=g,TD=TD,fk=list(D),fv=np.array(list(D.values())),**{'n_'+k:np.array([H[k+('-phalanx-distal')],*v]) for k,v in NF.items()})
