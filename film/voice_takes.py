import sys,time,torch,soundfile as sf,torchaudio as ta
torch.set_num_threads(2)
_l=torch.load; torch.load=lambda *a,**k:_l(*a,**{**k,'map_location':'cpu'})
from chatterbox.tts import ChatterboxTTS; from lines import LINES
m=ChatterboxTTS.from_pretrained('cpu'); print('loaded',flush=True); import os
os.makedirs('cb',exist_ok=True)
jobs=sys.argv[1].split(','); ref=sys.argv[2]; m.prepare_conditionals(ref+'.wav',exaggeration=.38)
for sd in range(int(sys.argv[3]),int(sys.argv[4])):
    for k in (LINES if jobs==['all'] else jobs):
        p=f'cb/{k}_{ref}_{sd}.wav'
        if os.path.exists(p): continue
        torch.manual_seed(sd*100+7); t=time.time(); w=m.generate(LINES[k],exaggeration=.38,cfg_weight=.22,temperature=.65); sf.write(p,w[0].numpy(),m.sr); print(p,round(w.shape[1]/m.sr,1),'s took',round(time.time()-t),flush=True)
