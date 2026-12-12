import numpy as np, soundfile as sf, wave
from scipy.signal import resample_poly
vo,sr=sf.read('/tmp/kok/vo.wav'); vo=resample_poly(vo,147,80)  # 24k -> 44.1k
mu,sr2=sf.read('/tmp/reel2/audio.wav'); mu=mu[:,0]
n=len(mu); vo=np.pad(vo,(0,max(0,n-len(vo))))[:n]
vo=vo/np.max(np.abs(vo))*0.9
# duck music under voice (smoothed envelope)
e=np.abs(vo)>0.01; k=int(.25*44100); env=np.convolve(e.astype(float),np.ones(k)/k,'same'); env=np.clip(env*4,0,1)
duck=1-0.62*env
mix=vo*1.0+mu*0.42*duck
mix=mix/np.max(np.abs(mix))*0.92
sf.write('/tmp/reel2/audio_vo.wav',np.stack([mix,mix],1),44100,subtype='PCM_16'); print('ok')
