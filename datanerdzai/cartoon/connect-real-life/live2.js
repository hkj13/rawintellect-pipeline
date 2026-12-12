const { chromium } = require('playwright');
(async()=>{ const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const p=await b.newPage({viewport:{width:540,height:960}});
const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('file:///tmp/reel2/out.html'); await p.waitForFunction(()=>window.__ready);
await p.click('#playVoice'); await p.waitForTimeout(3000);
console.log('audio t', await p.evaluate(()=>document.getElementById('vo').currentTime.toFixed(2)), 'tl', await p.evaluate(()=>tl.time().toFixed(2)), 'dur', await p.evaluate(()=>document.getElementById('vo').duration));
await p.evaluate(()=>{document.getElementById('vo').currentTime=59.3;}); await p.waitForTimeout(1600);
console.log('replay', await p.evaluate(()=>document.getElementById('replay').classList.contains('show')));
await p.click('#replay'); await p.waitForTimeout(1000); console.log('after replay audio t', await p.evaluate(()=>document.getElementById('vo').currentTime.toFixed(2)),'errors',errs); await b.close(); })();
