# the website's own files: the caption track (the page draws it, see src/content/film.ts) and the cover
import edit,cv2,sys,os; from cut import *
f=lambda s:f'{int(s//3600):02}:{int(s//60%60):02}:{s%60:06.3f}'
D=sys.argv[1]; os.makedirs(D,exist_ok=True); L=sorted((*edit.span(k),t) for t,k in edit.C)
open(f'{D}/intro-v3.en.vtt','w').write('WEBVTT\n\n'+'\n'.join(f'{f(a)} --> {f(b)}\n{t}\n' for a,b,t in L)); print(len(L),'cues; overlap:',[t for (a,b,t),(c,*_) in zip(L,L[1:]) if c<b])
c=edit.frame(int(round((START['s0']+(float(sys.argv[2]) if len(sys.argv)>2 else 30.25))*FPS)))[138:942,:,::-1]
for w in (640,1080,1920): cv2.imwrite(f'{D}/intro-v3-cover-{w}.webp',cv2.resize(c,(w,round(w*804/1920)),interpolation=cv2.INTER_AREA) if w<1920 else c,[cv2.IMWRITE_WEBP_QUALITY,84])
