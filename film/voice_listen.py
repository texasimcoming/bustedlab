# how each take sounds to a listener: two models trained on people's ratings (DNSMOS, 1 to 5), beside the take in use
import glob,sys,numpy as np,librosa,re; from speechmos import dnsmos
U=sys.argv[1:]; R={}
for p in sorted(glob.glob('cb/L*.wav'))+sorted(glob.glob('../audio/vo_L*.wav')):
    k=re.search('L[0-9]+[ab]?',p).group(); 
    if k not in U: continue
    x,_=librosa.load(p,sr=16000); x=x/max(1e-6,abs(x).max())*.7; n=int(16000*9.2); x=np.pad(x,(1600,1600)); y=np.tile(x,int(np.ceil(n/len(x))))[:n]
    r=dnsmos.run(y,16000); R.setdefault(k,[]).append((round(float(r['p808_mos']),2),round(float(r['sig_mos']),2),round(float(r['ovrl_mos']),2),'USED' if 'vo_' in p else p.split('_')[-1][:-4]))
for k in R: print(k,' '.join(f"{t[3]}:{t[0]}/{t[1]}/{t[2]}" for t in R[k]))
print('mean used',np.mean([t[:3] for k in R for t in R[k] if t[3]=='USED'],0))
