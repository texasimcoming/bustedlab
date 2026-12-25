import sys,numpy as np,OpenEXR,cv2,glob
def load(p):
    f=OpenEXR.File(p,separate_channels=True); ch=f.parts[0].channels
    g=lambda s:[ch[k].pixels for k in ch if k.endswith(s)][0]
    rgb=np.stack([g('Combined.R'),g('Combined.G'),g('Combined.B')],-1).astype('f'); mi=[c[k].pixels for q in f.parts for c in [q.channels] for k in c if 'Mist' in k]; mist=mi[0] if mi else np.zeros(rgb.shape[:2]); return np.nan_to_num(rgb),mist.astype('f')
if __name__=='__main__':
    ims=[]
    for p in sys.argv[2:]:
        r,m=load(p); r=1-np.exp(-r*1.3); r=np.clip(r,0,1)**(1/2.2); ims.append(cv2.resize((r[...,::-1]*255).astype('u1'),(960,402),interpolation=cv2.INTER_AREA))
    while len(ims)%2: ims.append(ims[-1]*0)
    cv2.imwrite(sys.argv[1],np.vstack([np.hstack(ims[i:i+2]) for i in range(0,len(ims),2)]))
