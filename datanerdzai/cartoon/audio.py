import numpy as np, json, wave
SR=44100; DUR=60.0; N=int(SR*DUR)
rng=np.random.default_rng(3)
out=np.zeros(N)
def mtof(m): return 440*2**((m-69)/12)
def env(n,a,r):
    e=np.ones(n); ai=int(a*SR); ri=int(r*SR)
    if ai: e[:ai]=np.linspace(0,1,ai)
    if ri: e[-ri:]*=np.linspace(1,0,ri)
    return e
def add(sig,t,g=1.0):
    i=int(t*SR); j=min(N,i+len(sig))
    if i<N: out[i:j]+=sig[:j-i]*g
def lp(x,a):  # one-pole lowpass
    y=np.zeros_like(x); s=0.0
    for i in range(len(x)): s+=a*(x[i]-s); y[i]=s
    return y
def pad(notes,dur,g,bright=1.0):
    n=int(dur*SR); t=np.arange(n)/SR; s=np.zeros(n)
    for m in notes:
        f=mtof(m)
        for det in (-0.12,0.12):
            ff=f*2**(det/12)
            s+=np.sin(2*np.pi*ff*t)+0.25*bright*np.sin(4*np.pi*ff*t)+0.08*bright*np.sin(6*np.pi*ff*t)
    s*=env(n,min(.6,dur*.3),min(.8,dur*.4))*(1+0.04*np.sin(2*np.pi*.5*t))
    return s*g/len(notes)
def ep(m,dur,g):   # soft electric-piano-ish tone
    n=int(dur*SR); t=np.arange(n)/SR; f=mtof(m)
    s=(np.sin(2*np.pi*f*t+0.6*np.sin(2*np.pi*f*t)*np.exp(-t*6)))*np.exp(-t*2.2)
    return s*env(n,.01,.2)*g
def bass(m,dur,g):
    n=int(dur*SR); t=np.arange(n)/SR; f=mtof(m)
    return (np.sin(2*np.pi*f*t)+.2*np.sin(4*np.pi*f*t))*env(n,.02,.15)*np.exp(-t*.8)*g
def noise(dur): return rng.standard_normal(int(dur*SR))
def shaker(g):
    n=int(.07*SR); x=noise(.07); x=x-lp(x,.3); return x*np.exp(-np.arange(n)/SR*60)*g
def kick(g):
    n=int(.25*SR); t=np.arange(n)/SR; f=55+70*np.exp(-t*30)
    return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*14)*g

# --- Night section 0-11.6: tense, sparse
for i,ch in enumerate([[57,60,64],[53,57,60],[57,60,64],[52,56,59]]):
    add(pad(ch,3.2,0.16,0.6),i*2.9)
for i in range(6): add(bass([45,41,45,40][i%4],1.4,0.10), i*1.95)
# --- Bright section from 11.6: 96 bpm, I-V-vi-IV in C (warm)
bpm=96; beat=60/bpm; bar=4*beat; t0=11.6
prog=[[60,64,67,71],[55,59,62,66],[57,60,64,67],[53,57,60,64]]
roots=[36,43,45,41]
t=t0; k=0
while t<DUR:
    ch=prog[k%4]; r=roots[k%4]
    add(pad([n+0 for n in ch],bar+.4,0.13),t)
    for b in range(4):
        tb=t+b*beat
        if tb>=DUR: break
        add(bass(r if b%2==0 else r+7, beat*.9, 0.16), tb)
        add(kick(0.18 if b%2==0 else 0.0), tb)
        add(shaker(0.05),tb+beat/2); add(shaker(0.03),tb)
    # gentle EP chord stabs on beats 2 and 4 (offbeat, soft, not plucky melody)
    for b in (1,3):
        tb=t+b*beat
        for n in ch[1:]: add(ep(n+12, beat*1.4, 0.035), tb)
    t+=bar; k+=1
# tail fade
fade=np.ones(N); fi=int(1.5*SR); fade[-fi:]=np.linspace(1,0,fi)
music=out.copy()*fade
out[:]=0

# --- SFX
def tone(f,dur,g,dec=8):
    n=int(dur*SR); t=np.arange(n)/SR; return np.sin(2*np.pi*f*t)*np.exp(-t*dec)*g
def M(*xs):
    n=max(len(x) for x in xs); o=np.zeros(n)
    for x in xs: o[:len(x)]+=x
    return o
def S(name):
    if name=='tick': x=noise(.03); x=x-lp(x,.5); return M(x*np.exp(-np.arange(len(x))/SR*150)*.5, tone(2400,.03,.2,120))
    if name=='door': x=lp(noise(.35),.05); return M(x*env(len(x),.02,.25)*1.4, tone(140,.2,.4,20))
    if name in('swish','whoosh','zoom','rise','flick'):
        d={'swish':.35,'whoosh':.5,'zoom':.7,'rise':.9,'flick':.18}[name]; n=int(d*SR); x=noise(d); tt=np.arange(n)/SR
        a=np.linspace(.02,.25,n) if name in('zoom','rise') else .02+.2*np.sin(np.pi*tt/d)
        y=np.zeros(n); s=0
        for i in range(n): s+=a[i]*(x[i]-s); y[i]=s
        return y*np.sin(np.pi*tt/d)**1.5*1.6
    if name=='done': return M(tone(1318,.4,.25,9),tone(1760,.4,.15,9))
    if name=='analyse': n=int(.8*SR); tt=np.arange(n)/SR; f=500+600*tt; return np.sin(2*np.pi*np.cumsum(f)/SR)*env(n,.1,.3)*.12
    if name=='list': return sum(tone(f,.25,.12,14) for f in (880,1108))
    if name=='click': x=noise(.02); return (x-lp(x,.4))*np.exp(-np.arange(len(x))/SR*200)*.6
    if name=='blip': return tone(990,.12,.18,30)
    if name=='clink':
        d=1.0; n=int(d*SR); tt=np.arange(n)/SR; s=np.zeros(n)
        for f,a,dc in ((2310,1,5),(3420,.6,7),(4870,.4,9),(6120,.25,12),(1530,.3,4)):
            s+=a*np.sin(2*np.pi*f*tt)*np.exp(-tt*dc)
        x=noise(.01); s[:len(x)]+=x*np.linspace(1,0,len(x))*.6
        return s*.22
    if name=='scrape': x=noise(.3); y=x-lp(x,.2); return M(lp(y,.4)*env(len(y),.05,.15)*.3, S('clink')[:int(.6*SR)]*.4)
    if name=='marker': x=noise(.4); return lp(x-lp(x,.3),.5)*env(len(x),.03,.1)*.25
    if name=='thud': return M(tone(90,.3,.7,14),lp(noise(.08),.1)*.5)
    if name=='count': return tone(660,.18,.3,14)
    if name=='ding': return tone(1568,1.2,.35,3.5)+tone(2093,1.2,.25,3.5)+tone(1046,1.2,.2,3)
    if name=='success': return sum(tone(f,1.2,.18,3) for f in (784,988,1175,1568))
    return np.zeros(10)
for e in json.load(open('/tmp/reel/sfx.json')):
    add(S(e['name']), e['t'], e['gain'])
sfx=out.copy()
import soundfile as sf
voice=np.zeros(N); mask=np.zeros(N)
for v in json.load(open('/tmp/reel/vo.json')):
    a,sr=sf.read(f"/tmp/tts/l44/{v['id']}.wav"); a=a/ (np.max(np.abs(a))+1e-9)*0.9
    i=int(v['t']*SR); j=min(N,i+len(a)); voice[i:j]+=a[:j-i]
    mask[max(0,i-int(.12*SR)):min(N,j+int(.25*SR))]=1
# smooth duck envelope: music drops to 35% under speech
k=int(.15*SR); ker=np.ones(k)/k; duck=np.convolve(mask,ker,'same')
mgain=0.55*(1-0.65*duck)
mix=music*mgain+sfx*0.6+voice*1.0
mix=np.tanh(mix*1.1)/np.tanh(1.1)
mix=mix/np.max(np.abs(mix))*0.89
st=np.stack([mix,mix],1)
with wave.open('/tmp/reel/audio.wav','wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st*32767).astype('<i2').tobytes())
print('ok')
