const { chromium } = require('playwright');
(async()=>{
  const times=process.argv.slice(2).map(Number);
  const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1080,height:1920}});
  const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{ if(m.type()==='error') errs.push(m.text()); });
  await p.goto('file:///tmp/reel2/out.html?render=1'); await p.waitForFunction(()=>window.__ready,null,{timeout:15000}).catch(()=>{});
  console.log(JSON.stringify(await p.evaluate(()=>window.__lines)));
  for(const t of times){ await p.evaluate(t=>window.__seek(t),t); await p.screenshot({path:`/tmp/reel2/shot_${t}.png`}); }
  console.log('errors:',errs.join('\n'));
  await b.close();
})();
