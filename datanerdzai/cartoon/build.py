import base64,sys
src=open('/tmp/reel/src.html').read()
b=lambda p: base64.b64encode(open(p,'rb').read()).decode()
rep={'{{BALOO}}':b('/tmp/reel/baloo2_v23_wXKrE3kTposypRyd51jcAA.woff2'),
 '{{POP500}}':b('/tmp/reel/poppins_v24_pxiByp8kv8JHgFVrLGT9Z1xlFQ.woff2'),
 '{{POP700}}':b('/tmp/reel/poppins_v24_pxiByp8kv8JHgFVrLCz7Z1xlFQ.woff2'),
 '{{POP800}}':b('/tmp/reel/poppins_v24_pxiByp8kv8JHgFVrLDD4Z1xlFQ.woff2'),
 '{{LOGO}}':b('/tmp/reel/logo-dark.png'),
 '{{GSAP}}':open('/tmp/reel/dl/package/dist/gsap.min.js').read()}
for k,v in rep.items(): src=src.replace(k,v)
open('/tmp/reel/out.html','w').write(src)
print(len(src))
