from kokoro_onnx import Kokoro; import soundfile as sf, numpy as np, time, sys
k=Kokoro('kokoro-v1.0.onnx','voices-v1.0.bin'); print(sorted(k.get_voices()))
T="Everything you buy has two prices. The one you are shown. And the one you are not. So we built a machine, to find the second one."
for v in ['bm_george','am_onyx','am_michael','bm_lewis','am_fenrir','bm_fable']:
    t=time.time(); a,sr=k.create(T,voice=v,speed=.86,lang='en-gb' if v[0]=='b' else 'en-us'); sf.write(f'k_{v}.wav',a,sr)
    # pitch by autocorrelation
    f=[];w=int(.04*sr)
    for i in range(0,len(a)-w,w):
        x=a[i:i+w]
        if np.sqrt((x**2).mean())<.03: continue
        x=x-x.mean(); c=np.correlate(x,x,'full')[w-1:]; lo,hi=int(sr/300),int(sr/60); j=lo+np.argmax(c[lo:hi]); 
        if c[j]>.5*c[0]: f.append(sr/j)
    print(v,round(len(a)/sr,1),'s pitch',round(np.median(f)),'spread',round(np.std(f)),round(time.time()-t,1),flush=True)
# the reference the takes are spoken from: a blend of two synthetic voices, so it is no real person's voice
R="We have spent years learning how the world puts a price on things. Tonight, for the first time, we want to show you what is underneath. Listen closely, because this changes how you see everything you own."
a,sr=k.create(R,voice=k.voices['am_michael']*.55+k.voices['am_onyx']*.45,speed=.92,lang='en-us'); sf.write('refA.wav',a,sr)
