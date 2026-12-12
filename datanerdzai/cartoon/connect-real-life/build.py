import base64
d='/tmp/reel2/'
src=open(d+'src/head.html').read()+open(d+'src/rig.js').read()+open(d+'src/scenes.js').read()
b=lambda p: base64.b64encode(open(d+p,'rb').read()).decode()
rep={'{{BALOO}}':b('baloo.woff2'),'{{POP500}}':b('pop500.woff2'),'{{POP700}}':b('pop700.woff2'),'{{POP800}}':b('pop800.woff2'),'{{LOGO}}':b('logo-dark.png'),'{{VOAUDIO}}':b('vo_mix.mp3'),'{{GSAP}}':open(d+'package/dist/gsap.min.js').read()}
open(d+'src.html','w').write(src)
for k,v in rep.items(): src=src.replace(k,v)
open(d+'out.html','w').write(src); print(len(src))
