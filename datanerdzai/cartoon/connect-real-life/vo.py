import numpy as np, soundfile as sf, json, sys
from kokoro_onnx import Kokoro
k=Kokoro('kokoro-v1.0.onnx','voices-v1.0.bin')
SR=24000
lines=[(0.6,7,'A','I keep reading, but nothing stays!'),
(7.55,15,'P','Ask Claude to explain it using things you see daily.'),
(15.55,24,'P','The last plate placed is the first one taken.'),
(24.55,33,'P','The first to come is the first to be served.'),
(33.55,43,'A','I need your paper, you need my pen, and neither of us lets go.'),
(43.55,52,'P','Say: Explain this with a hostel example, then quiz me.'),
(52.55,60,'A','Comment exam, for thirty examples from different departments.')]
V={'A':sys.argv[1],'P':sys.argv[2]}
def trim(a,th=0.01):
    i=np.where(np.abs(a)>th)[0]; p=int(.03*SR); return a[max(0,i[0]-p):i[-1]+p]
out=np.zeros(int(60*SR),dtype=np.float32); est=[]
for t,end,w,txt in lines:
    a,sr=k.create(txt,voice=V[w],speed=0.92,lang='en-us'); a=trim(a)
    d=len(a)/SR; avail=end-t-0.4
    if d>avail:
        a,sr=k.create(txt,voice=V[w],speed=d/avail*1.03,lang='en-us'); a=trim(a); d=len(a)/SR
    i=int(t*SR); out[i:i+len(a)]+=a; est.append(round(d,3))
    print(f'{t:6.2f} {d:5.2f}s (avail {avail:4.2f}) {w}: {txt}')
sf.write('vo.wav',out,SR); json.dump(est,open('est.json','w')); print(est)
