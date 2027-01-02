import soundfile as sf,numpy as np,scipy.signal as sg,json,cv2; from cut import *
x,r=sf.read('audio/master_tp.wav'); m=x.mean(1); x3=sg.resample_poly(m,1,3); r=16000; V=json.load(open('audio/vo.json')); W=2500; out=[]
f,t,S=sg.stft(x3,r,nperseg=1024,noverlap=768); S=20*np.log10(abs(S)+1e-6); fm=np.geomspace(40,7900,230); idx=np.searchsorted(f,fm).clip(0,len(f)-1); S=S[idx][::-1]; S=((S+95)/65).clip(0,1)
L=3; seg=DUR/L
for i in range(L):
    a=int(i*seg*r/256); b=int((i+1)*seg*r/256); im=cv2.applyColorMap((cv2.resize(S[:,a:b].astype('f4'),(W,230))*255).astype('u1'),cv2.COLORMAP_INFERNO)
    w=np.zeros((110,W,3),'u1'); n=int(seg*r/W); y=x3[int(i*seg*r):int((i+1)*seg*r)][:n*W].reshape(-1,n); rms=20*np.log10(np.sqrt((y**2).mean(1))+1e-5)
    for q,v in enumerate(rms): cv2.line(w,(q,109),(q,109-int(max(0,(v+60)/60*109))),(150,220,120),1)
    px=lambda s:int((s-i*seg)/seg*W)
    lab=np.zeros((44,W,3),'u1')
    for k,s in START.items():
        if i*seg<=s<(i+1)*seg: cv2.line(im,(px(s),0),(px(s),229),(255,255,255),1); cv2.putText(lab,k,(px(s)+3,14),0,.45,(255,255,255),1)
    for k,s in VO.items():
        if i*seg<=s<(i+1)*seg: cv2.rectangle(lab,(px(s),22),(px(s+V[k]),40),(200,140,90),-1); cv2.putText(lab,k,(px(s)+3,36),0,.42,(255,255,255),1)
    out+=[lab,im,w]
cv2.imwrite('../watch/sound.jpg',np.vstack(out),[1,88])
