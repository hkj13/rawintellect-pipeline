# Music-only bed for "Connect it to real life" (no SFX, no voice). Different chords/tempo from the Stack reel.
import numpy as np, wave
SR=44100; DUR=60.0; N=int(SR*DUR); out=np.zeros(N); rng=np.random.default_rng(11)
def mtof(m): return 440*2**((m-69)/12)
def env(n,a,r):
    e=np.ones(n); ai=int(a*SR); ri=int(r*SR)
    if ai: e[:ai]=np.linspace(0,1,ai)
    if ri: e[-ri:]*=np.linspace(1,0,ri)
    return e
def add(sig,t,g=1.0):
    i=int(t*SR); j=min(N,i+len(sig))
    if 0<=i<N: out[i:j]+=sig[:j-i]*g
def pad(notes,dur,g):
    n=int(dur*SR); t=np.arange(n)/SR; s=np.zeros(n)
    for m in notes:
        f=mtof(m)
        for det in (-0.08,0.08): ff=f*2**(det/12); s+=np.sin(2*np.pi*ff*t)+0.18*np.sin(4*np.pi*ff*t)
    return s*env(n,.5,.7)*(1+.05*np.sin(2*np.pi*.3*t))*g/len(notes)
def keys(m,dur,g):  # soft mellow piano-ish, slow attack so it is not plucky
    n=int(dur*SR); t=np.arange(n)/SR; f=mtof(m)
    s=np.sin(2*np.pi*f*t)+.3*np.sin(4*np.pi*f*t)*np.exp(-t*3)+.1*np.sin(6*np.pi*f*t)*np.exp(-t*5)
    return s*np.exp(-t*1.1)*env(n,.025,.3)*g
def bass(m,dur,g):
    n=int(dur*SR); t=np.arange(n)/SR; f=mtof(m)
    return (np.sin(2*np.pi*f*t)+.15*np.sin(4*np.pi*f*t))*env(n,.03,.2)*g
def kick(g):
    n=int(.3*SR); t=np.arange(n)/SR; f=48+60*np.exp(-t*28); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*11)*g
def brush(g,d=.12):
    x=rng.standard_normal(int(d*SR)); y=np.diff(x,prepend=0); return y*np.exp(-np.arange(len(y))/SR*28)*g
bpm=88; beat=60/bpm; bar=4*beat
prog=[[65,69,72,76],[64,67,71,74],[62,65,69,72],[58,62,65,69]]   # Fmaj7  Em7(/C feel)  Dm7  Bbmaj7
roots=[41,40,38,34]
# 0-7 s: thoughtful intro (pads + low keys only)
for k in range(3): add(pad([62,65,69],bar*.9+.5,.14),k*bar*.82)
for k,m in enumerate([62,65,69,72,69,65]): add(keys(m+12,1.6,.05),.4+k*1.1)
t=7.0-beat*.0; k=0
while t<DUR:
    ch=prog[k%4]; r=roots[k%4]; lift=1.25 if t>=52 else 1.0
    add(pad(ch,bar+.5,.12*lift),t)
    for b in range(4):
        tb=t+b*beat
        if tb>=DUR: break
        add(bass(r if b!=2 else r+7, beat*.95, .15), tb)
        if b in (0,2): add(kick(.16),tb)
        add(brush(.035),tb+beat/2); add(brush(.02),tb)
        if t>=15: add(brush(.018,.06),tb+beat*.75)
    # gentle broken chord, legato
    for i,n in enumerate([ch[0],ch[2],ch[1],ch[3],ch[2],ch[1]]):
        add(keys(n+12,beat*1.6,.032*lift), t+i*beat*2/3)
    t+=bar; k+=1
fade=np.ones(N); fi=int(1.8*SR); fade[-fi:]=np.linspace(1,0,fi); fade[:int(.3*SR)]=np.linspace(0,1,int(.3*SR))
mix=out*fade; mix=np.tanh(mix*1.2)/np.tanh(1.2); mix=mix/np.max(np.abs(mix))*0.8
st=np.stack([mix,mix],1)
with wave.open('/tmp/reel2/audio.wav','wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st*32767).astype('<i2').tobytes())
print('ok')
