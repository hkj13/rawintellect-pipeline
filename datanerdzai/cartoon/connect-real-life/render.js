const { chromium } = require('playwright'); const { spawn } = require('child_process');
(async()=>{
  const FPS=30, N=60*FPS;
  const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1080,height:1920}});
  await p.goto('file:///tmp/reel2/out.html?render=1'); await p.waitForFunction(()=>window.__ready);
  const ff=spawn('ffmpeg',['-y','-f','image2pipe','-framerate',String(FPS),'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','/tmp/reel2/video_noaudio.mp4'],{stdio:['pipe','ignore','inherit']});
  for(let i=0;i<N;i++){ await p.evaluate(t=>window.__seek(t), i/FPS); const buf=await p.screenshot({type:'jpeg',quality:93}); if(!ff.stdin.write(buf)) await new Promise(r=>ff.stdin.once('drain',r)); if(i%300===0) console.log('frame',i, new Date().toISOString()); }
  ff.stdin.end(); await new Promise(r=>ff.on('close',r)); await b.close(); console.log('done');
})();
