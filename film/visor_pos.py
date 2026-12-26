# where the lens is in each frame of the two shots, so visor.py renders only that patch again
from grade import *; import json,math
def visor(r):
    """Two studio lamps cross in the dark visor beside the lens and read as a letter T. Paints out what stands alone there, never the lens or the shell."""
    R_,G_,B_=r[...,0],r[...,1],r[...,2]; hot=r.max(-1); H,W=hot.shape
    cy=((B_>1.0)&(B_>R_*1.15)&(G_>R_*1.08)&(B_>G_*.88)).astype('u1'); cy[:,:int(.42*W)]=0; cy[:,int(.60*W):]=0
    n,lab,st,ce=cv2.connectedComponentsWithStats(cv2.dilate(cy,np.ones((5,5),'u1')))
    for i in sorted(range(1,n),key=lambda i:-st[i,4])[:3]:
        if st[i,2]>2.2*st[i,3] or st[i,3]>2.2*st[i,2] or (cy[lab==i]).sum()<12: continue
        u,v=ce[i]; q=max(st[i,2],st[i,3])*2+14; x0,y0,x1,y1=max(int(u-q),0),max(int(v-q),0),min(int(u+q),W),min(int(v+q),H); m=hot[y0:y1,x0:x1]
        lit=(m>.5).astype('u1'); l2,la=cv2.connectedComponents(lit,connectivity=4); at=la[(lab[y0:y1,x0:x1]==i)&(cy[y0:y1,x0:x1]>0)]
        if not len(at) or not at.any(): continue
        one=(la==np.bincount(at[at>0]).argmax()).astype('u1'); k=max(5,int(min(st[i,2],st[i,3])*.5)|1); disc=cv2.morphologyEx(np.pad(one,k,mode='edge'),cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(k,k)))[k:-k,k:-k]
        if disc.sum()<30: continue
        yy_,xx_=np.nonzero(disc); rad=(xx_.max()-xx_.min()+1)/2; cx,cyy=(xx_.max()+xx_.min())/2,(yy_.max()+yy_.min())/2
        if rad>60 or rad<5 or one.sum()>2.2*math.pi*rad*rad: continue
        a0,a1,b0,b1=max(int(cx-3.0*rad),0),int(cx),max(int(cyy-1.22*rad),0),int(cyy+1.28*rad)
        c=r[y0:y1,x0:x1]; keep=cv2.dilate(disc,np.ones((3,3),'u1')); w=((m>.16)&(keep==0)).astype('u1')[b0:b1,a0:a1]; w[:, :0]=0
        n2,l3,s3,_=cv2.connectedComponentsWithStats(w); bad=np.zeros_like(disc)
        for h in range(1,n2):
            X,Y,A,B_h,ar=s3[h]
            if X>0 and Y>0 and Y+B_h<b1-b0 and m[b0:b1,a0:a1][l3==h].max()>.3: bad[b0:b1,a0:a1][l3==h]=1
        if not bad.any(): return r,('clean',x0+cx,y0+cyy,rad)
        d=m[b0:b1,a0:a1]; dark=np.median(c[b0:b1,a0:a1][d<np.percentile(d,45)],0); f=cv2.dilate(bad,np.ones((3,3),'u1'))*(1-disc); f=np.maximum(cv2.GaussianBlur(f.astype('f'),(0,0),.6)*(1-disc),f)[...,None]
        out=r.copy(); out[y0:y1,x0:x1]=c+(np.minimum(c,dark)-c)*f; return out,('fixed',x0+cx,y0+cyy,rad)
    return r,None
P={}
for s,n in (('s2',100),('s8',168)):
    q={}
    for i in range(64 if s=='s2' else 0,n):
        r=np.clip(load(f'frames/{s}/{i:04d}.exr')[0],0,60); b=visor(r)[1]
        if b: q[i]=b[1:]
    k=np.array(sorted(q)); v=np.array([q[i] for i in k]); good=np.ones(len(k),bool)
    for c in range(3):
        for z in range(len(k)):
            nb=[j for j in range(max(0,z-4),min(len(k),z+5)) if j!=z]; good[z]&=abs(v[z,c]-np.median(v[nb,c]))<(14 if c<2 else 4)
    k,v=k[good],v[good]; print(s,len(k),'kept; rad',v[:,2].min(),v[:,2].max(),'dropped',sorted(set(q)-set(k)))
    P[s]={int(i):[float(np.interp(i,k,v[:,c])) for c in range(3)] for i in range(k[0] if s=='s2' else 0,n)}
json.dump(P,open('visor.json','w'))
