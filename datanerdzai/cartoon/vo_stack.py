import json, numpy as np, soundfile as sf, re, sys
from kokoro_onnx import Kokoro
k=Kokoro('models/kokoro-v1.0.onnx','models/voices-v1.0.bin')
V={'arun':('hm_omega',1.0),'priya':('hf_alpha',1.0),'nar':('af_heart',1.05),'ai':('bf_emma',1.05)}
# {tamil|ipa} segments use given phonemes; other text is phonemized as English
L=[
('A1','arun','{Naalaikku|nˈɑːlaɪkkʊ} exam. {Onnum padikkala!|ˈɔnnʊm pˈʌɖɪkkʌlʌ!}'),
('P1','priya','Full night {vendaam!|vˈeɪndɑːm!}'),
('P2','priya','{Smart-aa padi!|smˈɑːɹʈɑː pˈʌɖi!}'),
('N1','nar','Step one. Syllabus, plus old papers, {upload pannu.|ˈʌploʊd pˈʌnnʊ.}'),
('AI1','ai','Old papers {analyse aagudhu.|ˈænəlaɪz ˈɑːɡʊðʊ.}'),
('AI2','ai','Hostel mess plates {maari yosi!|mˈɑːɾi jˈoʊsi!}'),
('N2','nar','Step two. Stack equals: Last In, First Out.'),
('N2b','nar','Last in.'),
('N2c','nar','First out!'),
('A2','arun','{Ada!|ˈʌɖɑː!}'),
('A3','arun','{Dhinamum|ðˈɪnʌmʊm} plate {edukkuren!|ˈɛɖʊkkʊɾeɪn!}'),
('N3','nar','Step three. Five-mark answer {kelu.|kˈeɪɭʊ.}'),
('N3b','nar','A stack is a linear data structure that follows {LIFO.|lˈaɪfoʊ.}'),
('N3c','nar','Push: add to top.'),
('N3d','nar','Pop: remove from top.'),
('N3e','nar','Peek: view the top.'),
('N4','nar','Step four. {Unnaye|ˈʊnnʌjeɪ} test {pannu.|pˈʌnnʊ.}'),
('P3','priya','Plate A {vei.|vˈeɪ.}'),
('P4','priya','Plate B {vei.|vˈeɪ.}'),
('P5','priya','{Oru|ˈoʊɾʊ} plate {edu.|ˈɛɖʊ.}'),
('P6','priya','{Mela enna irukkum?|mˈeɪlʌ ˈɛnnʌ ˈɪɾʊkkʊm?}'),
('N4a','nar','Three.'),('N4b','nar','Two.'),('N4c','nar','One.'),
('A4','arun','A!'),
('N5','nar','Next morning.'),
('N6','nar','Thirty examples {venumaa?|vˈeɪɳʊmɑː?} Comment EXAM!'),
]
def phon(s):
    out=[]
    for m in re.split(r'(\{[^}]*\})',s):
        if not m: continue
        if m.startswith('{'): out.append(m[1:-1].split('|')[1])
        else:
            t=m.strip()
            if t: out.append(k.tokenizer.phonemize(t,'en-us'))
    return ' '.join(out)
res={}
FAST={'N3':1.12,'N3b':1.1,'N3c':1.12,'N3d':1.12,'N3e':1.12,'N4':1.15}
for id_,who,s in L:
    v,sp=V[who]; sp=FAST.get(id_,sp); ph=phon(s)
    a,sr=k.create(ph,voice=v,speed=sp,lang='en-us',is_phonemes=True)
    loud=np.where(np.abs(a)>0.01)[0]; a=a[max(0,loud[0]-600):loud[-1]+900]
    sf.write(f'lines/{id_}.wav',a,sr)
    text=re.sub(r'\{([^|]*)\|[^}]*\}',r'\1',s)
    res[id_]={'who':who,'text':text,'dur':round(len(a)/sr,3),'ph':ph}
    print(id_,who,res[id_]['dur'],ph)
json.dump(res,open('lines.json','w'),indent=1,ensure_ascii=False)
