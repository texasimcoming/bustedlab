# the subtitle file (for YouTube, search and accessibility) and the cover image
import edit,cv2,json; from cut import *
import re
src=dict((k,t) for t,k in edit.C) if hasattr(edit,'C') and len(edit.C[0])==2 else {}
FULL=dict(L39='So that everyone can have it.',L43='For five thousand years, only the seller knew both.',L31='It is time to use technology right.',L03='And the one you are not.',L23='And a quiet voice asks: am I being ripped off?',L12='The real price. Before you pay.',L40='We call it BustedLab.',L13a='They built the price.',L13b='We built the scanner.',L17='Your first scan is free. bustedlab.com',L16='The machine costs $4.99. Once.'); src.update({k:v for k,v in FULL.items()})
f=lambda s:f'{int(s//3600):02}:{int(s//60%60):02}:{int(s%60):02},{round(s%1*1000)%1000:03}'
K=sorted(VO,key=VO.get); out=[]
for i,k in enumerate(K):
    a=VO[k]; b=min(a+edit.VOD[k]+.45,(VO[K[i+1]]-.05) if i+1<len(K) else DUR); out.append(f'{i+1}\n{f(a)} --> {f(b)}\n{src[k]}\n')
open('out/BustedLab-intro.srt','w').write('\n'.join(out)); print(len(out),[k for k in K if k not in src])
