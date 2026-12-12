
/* ------------------------------------------------------------------ */
/*  Timeline, voice, bubbles                                          */
/* ------------------------------------------------------------------ */
const TICKERS=[];
const tl = gsap.timeline({ paused:true, onUpdate:()=>render() });
tl.to({}, {duration:60}, 0);
function render(){ const T=tl.time(); for(const f of TICKERS) f(T); for(const r of RIGS) renderRig(r,T); }
const popIn=(target,t,o)=>tl.fromTo(target,{opacity:0,scale:.6,transformOrigin:(o&&o.origin)||'50% 100%'},{opacity:1,scale:1,duration:(o&&o.d)||.42,ease:'back.out(2.2)'},t);
const fadeOut=(target,t,d)=>tl.to(target,{opacity:0,duration:d||.3,ease:'power1.out'},t);
const B=[0,7,15,24,33,43,52,60];           // scene boundaries (s)

// ---- voiceover lines (Web Speech in the browser; mouth timing estimate for the silent render)
const LINES=[];
const VO_EST=[2.042, 3.07, 2.746, 2.526, 4.003, 3.479, 3.875];
const VOICE={live:false, speaking:null, cps:14.5, f:null, m:null};
function line(t,end,who,text,say){
  const L={t,end,who,text,say:say||text}; L.rate=rateFor(L); L.est=L.say.length/VOICE.cps/L.rate;
  if(VO_EST[LINES.length]) L.est=VO_EST[LINES.length];   // real voice-track durations (Kokoro)
  LINES.push(L);
  tl.call(()=>speak(L),null,t); tl.call(()=>{ if(VOICE.live) stopSpeech(); },null,end-.12);
  return L;
}
function rateFor(L){ const avail=L.end-L.t-.55; return clamp(L.say.length/VOICE.cps/avail,.95,1.5); }
function isTalking(r,T){
  if(VOICE.live) return VOICE.speaking===r;
  for(const L of LINES) if(L.who===r && T>=L.t+.08 && T<L.t+L.est) return true;
  return false;
}
function pickVoices(){
  if(!('speechSynthesis' in window)) return 0;
  const vs=speechSynthesis.getVoices().filter(v=>/^en([-_]|$)/i.test(v.lang));
  const FEM=/female|woman|zira|samantha|karen|veena|aria|jenny|sonia|neerja|heera|serena|moira|tessa|fiona|victoria|susan|hazel|libby|emma|ava|allison|kalpana|swara|natasha|catherine|kate/i;
  const MAL=/\bmale\b|david|daniel|alex\b|ravi|rishi|guy\b|ryan|prabhat|fred|aaron|arthur|george|mark\b|james|thomas|oliver|hemant|madhur|william|liam|christopher|eric|brian/i;
  const score=(v,g)=>{ let s=0; const fem=FEM.test(v.name), mal=MAL.test(v.name)&&!/female/i.test(v.name);
    if(/en[-_]IN/i.test(v.lang)) s+=3; else if(/en[-_](GB|US|AU)/i.test(v.lang)) s+=1;
    if(/natural|neural|online|premium|enhanced|google/i.test(v.name)) s+=2;
    if(g==='f'){ if(fem) s+=4; if(mal) s-=4; } else { if(mal) s+=4; if(fem) s-=4; }
    return s; };
  const best=g=>vs.slice().sort((a,b)=>score(b,g)-score(a,g))[0]||null;
  VOICE.f=best('f'); VOICE.m=best('m'); return vs.length;
}
function stopSpeech(){ try{ speechSynthesis.cancel(); }catch(e){} VOICE.speaking=null; }
function speak(L){
  if(!VOICE.live) return;
  stopSpeech();
  const male=L.who && L.who.kind==='arun';
  const u=new SpeechSynthesisUtterance(L.say), v=male?VOICE.m:VOICE.f, same=VOICE.m===VOICE.f;
  if(v){ u.voice=v; u.lang=v.lang; } else u.lang='en-IN';
  u.rate=rateFor(L); u.pitch= male ? (same?.82:1) : (same?1.22:1.05); u.volume=1;
  let t0=0;
  u.onstart=()=>{ t0=performance.now(); VOICE.speaking=L.who; };
  u.onend=()=>{ if(t0){ const d=(performance.now()-t0)/1000; if(d>.6){ const cps=L.say.length/(d*u.rate); VOICE.cps=clamp(VOICE.cps*.4+cps*.6,9,22); } } if(VOICE.speaking===L.who) VOICE.speaking=null; };
  u.onerror=()=>{ if(VOICE.speaking===L.who) VOICE.speaking=null; };
  speechSynthesis.speak(u);
}

// ---- speech bubbles (wrap, keep inside x 56..930 so they stay clear of the right-side buttons)
function wrapText(text,font,maxW){ const words=text.split(' '), out=[]; let cur='';
  for(const w of words){ const t=cur?cur+' '+w:w; if(cur && textW(t,font)>maxW){ out.push(cur); cur=w; } else cur=t; }
  if(cur) out.push(cur); return out; }
function makeBubble(parent,text,o){
  o=o||{}; const size=o.size||40, font=`800 ${size}px 'Baloo 2'`, lines=wrapText(text,font,o.maxW||600), lh=size*1.18;
  const w=Math.max(...lines.map(l=>textW(l,font)))+64, h=lines.length*lh+size*.72;
  const g=grp(parent,{opacity:0}), box=grp(g), sh=grp(box,{filter:'url(#softS)'});
  el('rect',{x:0,y:0,width:w,height:h,rx:Math.min(40,h/2),fill:'#fff'},sh); const tail=el('path',{fill:'#fff'},sh);
  const tx=add(box,`<text font-family="'Baloo 2'" font-weight="800" font-size="${size}" fill="${C.ink}" text-anchor="middle"></text>`);
  lines.forEach((l,i)=>{ const ts=el('tspan',{x:w/2,y:size*.36+size*.86+lh*i},tx);
    l.split(/(\*[^*]+\*)/).forEach(p=>{ if(!p) return; const sp=el('tspan',/^\*/.test(p)?{fill:C.coralD}:{},ts); sp.textContent=p.replace(/\*/g,''); }); });
  const minX=o.minX||56, maxX=o.maxX||930, frac=o.frac==null?.5:o.frac;
  const b={g,w,h,set(px,py){ const left=clamp(px-frac*w,minX,maxX-w), top=py-28-h;
    box.setAttribute('transform',`translate(${left.toFixed(1)},${top.toFixed(1)})`);
    const lx=clamp(px-left,30,w-30), bx=clamp(lx,46,w-46);
    tail.setAttribute('d',`M${(bx-18).toFixed(1)},${h-4} L${lx.toFixed(1)},${h+28} L${(bx+18).toFixed(1)},${h-4}Z`); }};
  if(o.at) b.set(o.at[0],o.at[1]);
  return b;
}
function followBubble(b,rig,dx,dy){ TICKERS.push(T=>{ const s=rig.plan.eval(T); b.set(s.hip+(dx||0)*s.f, rig.ground-(dy||615)*rig.scale); }); }
function bubbleFor(L,b){ const t1=Math.min(L.end-.45, L.t+L.est+1.7);
  tl.fromTo(b.g,{opacity:0,y:18},{opacity:1,y:0,duration:.35,ease:'back.out(2)'},L.t+.05); tl.to(b.g,{opacity:0,y:-10,duration:.25},t1); }

function holdProp(rig,svg,o){ o=o||{}; const g=add(rig.prop,`<g>${svg}</g>`);
  rig.hooks.push(({hN,hF,s})=>{ const h=o.hand==='F'?hF:hN, sg=o.unflip?(Math.sign(s.fv)||1):1;
    g.setAttribute('transform',`translate(${(h.x+(o.dx||0)).toFixed(1)},${(h.y+(o.dy||0)).toFixed(1)}) scale(${sg},1) rotate(${o.rot||0})`); });
  return g; }
function chip(parent,x,y,text,bg,fg,size){ size=size||34; const w=textW(text,`800 ${size}px Poppins`)+size*1.4, h=size*1.9;
  return add(parent,`<g opacity="0"><g transform="translate(${x},${y})"><g filter="url(#softS)"><rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx="${h/2}" fill="${bg}"/></g><text y="${size*.36}" text-anchor="middle" font-family="Poppins" font-weight="800" font-size="${size}" fill="${fg||'#fff'}" letter-spacing="1">${text}</text></g></g>`); }
function bookSVG(w,h,col,title){ return `<g><rect x="${-w/2}" y="${-h}" width="${w}" height="${h}" rx="6" fill="${col}"/><rect x="${-w/2}" y="${-h}" width="${w}" height="${h*.24}" rx="5" fill="#fff" opacity=".16"/>
  <rect x="${w/2-20}" y="${-h+6}" width="12" height="${h-12}" rx="3" fill="#FFF6E8" opacity=".9"/><path d="M${w/2-17},${-h*.62} h6 M${w/2-17},${-h*.38} h6" stroke="#E2D3BF" stroke-width="2"/>
  <text x="-8" y="${-h*.29}" text-anchor="middle" font-family="Poppins" font-weight="800" font-size="${Math.min(22,h*.5)}" fill="#fff" letter-spacing="1.5">${title}</text></g>`; }
const STUDENT={ green:{shirt:'#2DBE6C',pants:'#3B3F55',shoe:'#2F2B2A'}, mustard:{shirt:'#F2A93B',pants:'#3B4A6B',shoe:'#5B3B2C',skin:'#A86E48'}, teal:{shirt:'#22A699',pants:'#4A3B35',skin:'#C48A5E',hair:'#2B1F1A'} };
const CURSOR=`<path d="M0,0 L0,46 L12,35 L21,55 L30,51 L21,32 L37,32 Z" fill="#fff" stroke="#1d1d1d" stroke-width="3.5" stroke-linejoin="round"/>`;
const SPARK=(r,col)=>`<path d="M0,${-r} C${r*.12},${-r*.3} ${r*.3},${-r*.12} ${r},0 C${r*.3},${r*.12} ${r*.12},${r*.3} 0,${r} C${-r*.12},${r*.3} ${-r*.3},${r*.12} ${-r},0 C${-r*.3},${-r*.12} ${-r*.12},${-r*.3} 0,${-r}Z" fill="${col}"/>`;

/* =================== SCENES 1-2 : STUDY ROOM (0-15) =================== */
function buildRoom(){
  const S=$('sc1'), G=1500;
  add(S,`<rect width="1080" height="${G}" fill="#F5E9D8"/><rect width="1080" height="${G}" fill="url(#dots)" opacity=".55"/>
    <rect y="${G-26}" width="1080" height="26" fill="#E3CDAE"/><rect y="${G}" width="1080" height="${1920-G}" fill="url(#planks)"/>
    <ellipse cx="560" cy="${G+60}" rx="460" ry="70" fill="#F2C9A8" opacity=".45"/>`);
  // wall shelf with upright books (right)
  const cols=['#FF6B57','#22A699','#FFC24B','#3A7BD5','#7A5FCB','#2DBE6C','#E8513D','#F08A4B'];
  let sx=610, sb='';
  for(let i=0;i<13;i++){ const w=22+((i*7)%4)*6, h=74+((i*5)%4)*12; sb+=`<rect x="${sx}" y="${1062-h}" width="${w}" height="${h}" rx="4" fill="${cols[i%8]}" ${i===8?'transform="rotate(10 '+(sx+w)+' 1062)"':''}/>`; sx+=w+5; }
  add(S,`<g>${sb}<g filter="url(#softS)"><rect x="590" y="1060" width="440" height="18" rx="6" fill="#C99A70"/></g></g>`);
  // calendar
  add(S,`<g transform="translate(118,650) scale(.82)"><g filter="url(#soft)"><rect x="-90" y="-90" width="180" height="190" rx="18" fill="#fff"/></g><rect x="-90" y="-90" width="180" height="50" rx="18" fill="${C.coral}"/><rect x="-90" y="-60" width="180" height="20" fill="${C.coral}"/>
    <text y="-54" text-anchor="middle" font-family="Poppins" font-weight="800" font-size="26" fill="#fff" letter-spacing="2">EXAM</text>
    <text y="40" text-anchor="middle" font-family="'Baloo 2'" font-weight="800" font-size="96" fill="${C.ink}">3</text><text y="80" text-anchor="middle" font-family="Poppins" font-weight="700" font-size="20" fill="${C.inkS}">DAYS LEFT</text>
    <circle cx="-50" cy="-96" r="7" fill="${C.ink}"/><circle cx="50" cy="-96" r="7" fill="${C.ink}"/></g>`);
  // plant (back right corner)
  add(S,`<g transform="translate(1000,${G})"><path d="M-40,0 L-34,-90 L34,-90 L40,0Z" fill="#E8513D"/><rect x="-44" y="-102" width="88" height="18" rx="8" fill="#C94434"/>
    <path d="M0,-100 C-30,-180 -80,-200 -90,-250 C-40,-240 -10,-190 0,-100Z M0,-100 C20,-200 60,-230 70,-280 C80,-220 40,-160 0,-100Z M0,-100 C-5,-180 10,-260 0,-320 C30,-260 20,-170 0,-100Z" fill="#5FB36F"/></g>`);
  const charL=grp(S), front=grp(S), fx=grp(S);
  const arun=makeChar(charL,'arun',{x:240,f:1,ground:G,e:EXPR.worried,seed:.3});
  const priya=makeChar(charL,'priya',{x:1340,f:-1,ground:G,e:EXPR.happy,seed:1.7});
  // book pile in front of Arun
  const titles=['MATHS','DSA','DBMS','OS','CN','TOC'];
  let y=G; const pile=[];
  [[270,46,-6,-1],[250,44,10,1.5],[286,42,-2,-2],[236,46,14,2],[262,40,-10,-1.5],[244,44,6,1]].forEach((b,i)=>{
    add(front,`<g transform="translate(${225+b[2]},${y}) rotate(${b[3]})">${bookSVG(b[0],b[1],cols[i%8],titles[i])}</g>`); y-=b[1]-1; });
  const drops=[[230,42,4,2,'COA'],[254,40,-8,-2,'JAVA'],[220,44,12,1.5,'AI']].map((b,i)=>{ const yy=y; y-=b[1]-1;
    return {g:add(front,`<g opacity="0"><g transform="rotate(${b[3]})">${bookSVG(b[0],b[1],cols[(i+6)%8],b[4])}</g></g>`), x:225+b[2], y:yy}; });
  drops.forEach((d,i)=>{ const t0=[.45,1.25,2.15][i];
    tl.fromTo(d.g,{opacity:1,x:d.x+(i%2?60:-50),y:d.y-760,rotation:i%2?-30:24},{x:d.x,y:d.y,rotation:0,duration:.5,ease:'bounce.out',immediateRender:false},t0);
    tl.set(d.g,{opacity:0},0); tl.set(d.g,{opacity:1},t0); });
  const pileTop=y;
  // Arun holds an open book near his face
  arun.p.aN={w:1,x:98,y:-452,sp:0}; arun.p.sweat=1;
  const book=holdProp(arun,`<g transform="rotate(-8)"><path d="M-6,8 L-50,-4 L-50,-104 L-6,-92Z" fill="${C.coralD}"/><path d="M-6,8 L38,-4 L38,-104 L-6,-92Z" fill="${C.coral}"/><path d="M-6,8 V-92" stroke="#B83C2D" stroke-width="4"/><text x="16" y="-44" text-anchor="middle" font-family="Poppins" font-weight="800" font-size="20" fill="#fff" transform="skewY(-14)">DSA</text></g>`,{dx:4,dy:6});
  // words fly from the book through his head and out the back
  const words=['Stack','Queue','Deadlock','Pointers','Paging'];
  words.forEach((w,i)=>{ const t0=[.7,1.65,2.6,3.5,5.5][i]; const wd=textW(w,"800 34px Poppins")+40;
    const e=add(fx,`<g opacity="0"><rect x="${-wd/2}" y="-28" width="${wd}" height="56" rx="28" fill="#fff" stroke="${C.line}" stroke-width="3"/><text y="12" text-anchor="middle" font-family="Poppins" font-weight="800" font-size="34" fill="${C.ink}">${w}</text></g>`);
    const yT=820+(i%3)*44;
    tl.fromTo(e,{x:350,y:950,opacity:0,scale:.5},{x:250,y:930,opacity:1,scale:1,duration:.35,ease:'power2.out',immediateRender:false},t0);
    tl.to(e,{x:90+(i%2)*40,y:yT,duration:.75,ease:'power1.in'},t0+.35);
    tl.to(e,{opacity:0,scale:.3,duration:.3,ease:'power1.in'},t0+.85);
    tl.set(e,{opacity:0},0); });
  // a book bonks his head
  const bonk=add(fx,`<g opacity="0">${bookSVG(180,38,'#7A5FCB','MATHS')}</g>`);
  tl.fromTo(bonk,{opacity:1,x:262,y:150,rotation:-16},{y:906,rotation:-6,duration:.42,ease:'power2.in',immediateRender:false},4.0); tl.set(bonk,{opacity:0},0); tl.set(bonk,{opacity:1},4.0);
  tl.set(arun.p,{e:EXPR.surprised},4.42); tl.to(arun.p,{tilt:-9,duration:.12,yoyo:true,repeat:1},4.42);
  tl.to(bonk,{x:170,y:pileTop-90,rotation:-28,duration:.45,ease:'power2.in'},5.25); tl.to(bonk,{y:pileTop-4,rotation:-8,duration:.25,ease:'bounce.out'},5.7);
  tl.set(arun.p,{e:EXPR.worried},5.4);
  tl.to(arun.p,{tilt:6,duration:.55,ease:'sine.inOut',yoyo:true,repeat:3},.3);
  tl.to(arun.p.aN,{x:104,y:-462,duration:.6,ease:'sine.inOut',yoyo:true,repeat:5},.2);
  line(.6,7,arun,'I keep reading, but nothing stays!');
  const b1=makeBubble(fx,'I keep reading, but *nothing stays!*',{frac:.12,maxW:470}); followBubble(b1,arun,70,640); bubbleFor(LINES[LINES.length-1],b1);

  // ---- Scene 2 (7-15): Priya walks in with a laptop showing Claude
  // laptop held in front with both hands; the screen is un-mirrored so "Claude" always reads correctly
  const lp={x:86,y:-356};
  const lap=add(priya.prop,`<g><g class="in"><rect x="-92" y="-128" width="184" height="128" rx="12" fill="#3A3F4B"/><rect class="scr" x="-82" y="-118" width="164" height="106" rx="7" fill="#FFF7EF"/>
    <g transform="translate(-58,-65)">${SPARK(15,C.coral)}</g><text x="-38" y="-54" text-anchor="start" font-family="Poppins" font-weight="800" font-size="30" fill="${C.ink}" class="ct">Claude</text>
    <rect x="-100" y="-4" width="200" height="14" rx="6" fill="#C9CED6"/></g></g>`);
  const lapIn=lap.querySelector('.in');
  priya.hooks.push(({s})=>{ const sg=Math.sign(s.fv)||1; lap.setAttribute('transform',`translate(${lp.x.toFixed(1)},${lp.y.toFixed(1)}) scale(${sg},1)`); });
  priya.p.aN={w:1,x:lp.x+86,y:lp.y-10,sp:0}; priya.p.aF={w:1,x:lp.x-62,y:lp.y-16,sp:0};
  const tp=priya.plan.walk(7.15,830,.46,165);
  // Arun notices, tosses the book on the pile and steps out
  tl.set(arun.p,{e:EXPR.surprised},7.55); tl.to(arun.p,{sweat:0,tilt:0,duration:.35},7.6);
  const tossed=add(front,`<g opacity="0">${bookSVG(150,34,C.coral,'DSA')}</g>`);
  tl.set(book,{opacity:0},7.8); tl.set(book,{opacity:1},0);
  tl.fromTo(tossed,{opacity:1,x:345,y:1060,rotation:0},{x:250,y:pileTop+2,rotation:-3,duration:.5,ease:'power1.in',immediateRender:false},7.8); tl.set(tossed,{opacity:0},0); tl.set(tossed,{opacity:1},7.8);
  tl.to(arun.p.aN,{w:0,duration:.35,ease:'power2.inOut'},7.8);
  const ta=arun.plan.walk(8.15,440,.46,150);
  tl.set(arun.p,{e:EXPR.think},ta);
  // Priya lifts the laptop toward Arun
  const tr=Math.max(tp,9.5)+.1;
  tl.to(lp,{x:128,y:-372,duration:.45,ease:'sine.inOut'},tr); tl.to(priya.p.aN,{x:214,y:-382,duration:.45,ease:'sine.inOut'},tr); tl.to(priya.p.aF,{x:66,y:-388,duration:.45,ease:'sine.inOut'},tr);
  tl.to(lapIn.querySelector('.scr'),{attr:{fill:'#FFE1D6'},duration:.3,yoyo:true,repeat:1},tr+.45);
  line(7.55,15,priya,'Ask Claude to explain it using things you see daily.');
  const b2=makeBubble(fx,'Ask Claude to explain it using *things you see daily.*',{frac:.78,maxW:560}); followBubble(b2,priya,-40,640); bubbleFor(LINES[LINES.length-1],b2);
  // daily-life icons pop out of the screen
  const icons=[
    `<g>${plateSVG(40,'','#000')}</g>`,
    `<g><path d="M-22,-34 L22,-34 L17,26 L-17,26Z" fill="#E7ECF0" stroke="#AEB7C0" stroke-width="3"/><path d="M-19,-14 L19,-14 L16,22 L-16,22Z" fill="#C8875A"/><path d="M-8,-46 q-6,-8 0,-16 M6,-46 q-6,-8 0,-16" stroke="#D9CFC3" stroke-width="4" fill="none" stroke-linecap="round"/></g>`,
    `<g><rect x="-46" y="-30" width="92" height="52" rx="12" fill="#FFC24B"/><rect x="-38" y="-22" width="22" height="18" rx="4" fill="#BFDDF0"/><rect x="-11" y="-22" width="22" height="18" rx="4" fill="#BFDDF0"/><rect x="16" y="-22" width="22" height="18" rx="4" fill="#BFDDF0"/><circle cx="-26" cy="24" r="9" fill="${C.ink}"/><circle cx="26" cy="24" r="9" fill="${C.ink}"/></g>`,
    `<g><rect x="-22" y="-38" width="44" height="76" rx="9" fill="${C.ink}"/><rect x="-17" y="-30" width="34" height="56" rx="4" fill="#BFE6F6"/><circle cy="32" r="3" fill="#fff"/></g>`];
  const iPos=[[370,636],[510,636],[650,636],[790,636]];
  icons.forEach((ic,i)=>{ const g=add(front,`<g opacity="0"><g filter="url(#softS)"><circle r="48" fill="#fff"/></g>${ic}</g>`); const t0=10.35+i*.32;
    tl.fromTo(g,{opacity:0,x:700,y:1050,scale:.2},{opacity:1,x:iPos[i][0],y:iPos[i][1],scale:1,duration:.5,ease:'back.out(1.8)',immediateRender:false},t0);
    tl.to(g,{y:'-=10',duration:.6,ease:'sine.inOut',yoyo:true,repeat:3},t0+.55);
    tl.set(g,{opacity:0},0); fadeOut(g,14.3,.3); });
  tl.set(arun.p,{e:EXPR.happy},11.4);
  tl.to(arun.p,{tilt:7,duration:.3,ease:'sine.inOut',yoyo:true,repeat:5},11.5);
  tl.to(priya.p,{tilt:-5,duration:.5,ease:'sine.inOut',yoyo:true,repeat:5},8.6);
  // keep Arun alive while listening: small weight shift step
  arun.plan.walk(13.0,410,.5,90); arun.plan.walk(13.9,445,.5,90);
  tl.set($('sc1'),{opacity:0},B[2]); tl.set($('sc1'),{opacity:1},0);
}

/* =================== SCENE 3 : MESS PLATES (15-24) =================== */
function buildMess(){
  const S=$('sc3'), G=1500;
  add(S,`<rect width="1080" height="${G}" fill="url(#tiles)"/><rect y="${G-300}" width="1080" height="300" fill="#EFE3D1"/><rect y="${G-306}" width="1080" height="10" fill="#E1CFB4"/>
    <rect y="${G}" width="1080" height="${1920-G}" fill="#E2CCAE"/>${[0,1,2,3,4,5].map(i=>`<path d="M0,${G+30+i*70} H1080" stroke="#D6BB97" stroke-width="3"/>`).join('')}`);
  // hanging board
  add(S,`<path d="M720,560 L700,628 M900,560 L920,628" stroke="#8B6440" stroke-width="5"/><g filter="url(#soft)"><rect x="660" y="624" width="300" height="96" rx="18" fill="#2F5D50"/></g>
    <text x="810" y="686" text-anchor="middle" font-family="'Baloo 2'" font-weight="800" font-size="50" fill="#FFF3E2" letter-spacing="3">MESS</text>`);
  // table
  const X=560, top=1180;
  add(S,`<g filter="url(#soft)"><rect x="380" y="${top}" width="360" height="26" rx="10" fill="#B8865C"/></g><rect x="404" y="${top+26}" width="22" height="${G-top-26}" fill="#A47450"/><rect x="694" y="${top+26}" width="22" height="${G-top-26}" fill="#A47450"/>`);
  const back=grp(S), charL=grp(S), front=grp(S), fx=grp(S);
  const rx=110, ry=rx*.19, th=rx*.1, restY=i=>top-th-ry+4-15*i;
  const plates=[0,1,2,3].map(i=>add(i===3?front:back,`<g opacity="0">${plateSVG(rx,String(i+1),'#7F8994')}</g>`));
  plates.forEach((pl,i)=>{ const t0=15.6+i*.62, yl=restY(i);
    tl.set(pl,{opacity:0},0); tl.set(pl,{opacity:1},t0);
    tl.fromTo(pl,{x:1200},{x:X,duration:.58,ease:'power1.out',immediateRender:false},t0);
    tl.fromTo(pl,{y:900,rotation:-50},{y:720,rotation:-20,duration:.26,ease:'power2.out',immediateRender:false},t0);
    tl.to(pl,{y:yl,rotation:0,duration:.32,ease:'power2.in'},t0+.26);
    tl.to(pl,{y:yl-10,duration:.08,yoyo:true,repeat:1,ease:'sine.out'},t0+.58); });
  const lastIn=chip(fx,X,restY(3)-96,'LAST IN',C.coral);
  popIn(lastIn,18.3,{origin:'50% 100%'});
  const priya=makeChar(charL,'priya',{x:190,f:1,ground:G,e:EXPR.happy,seed:2.6});
  tl.fromTo(priya.p.aN,{w:0,x:150,y:-470},{w:1,duration:.4,ease:'power2.out'},15.5); tl.to(priya.p.aN,{w:0,duration:.4},19.4);
  tl.to(priya.p,{tilt:-5,duration:.5,ease:'sine.inOut',yoyo:true,repeat:7},15.6);
  const L=line(15.55,24,priya,'The last plate placed is the first one taken.');
  const b=makeBubble(fx,'The *last plate placed* is the *first one taken.*',{frac:.2,maxW:560}); followBubble(b,priya,30,640); bubbleFor(L,b);
  // Arun comes in from the right and takes the top plate
  const arun=makeChar(charL,'arun',{x:1230,f:-1,ground:G,e:EXPR.think,seed:1.1});
  const tE=arun.plan.walk(18.15,806,.45,165);
  const ov=arun.p.aN; ov.sp=1; ov.x=X+rx-18; ov.y=restY(3)+2;
  tl.to(ov,{w:1,duration:.45,ease:'power2.inOut'},tE+.05);
  const tg=tE+.55, hold={v:0};
  tl.to(hold,{v:1,duration:.01},tg); fadeOut(lastIn,tg);
  tl.to(ov,{x:676,y:942,duration:.7,ease:'power2.inOut'},tg+.05);
  tl.to(arun.p,{lean:3,duration:.35,yoyo:true,repeat:1},tg);
  const p4=plates[3];
  arun.hooks.push(({hN,toW})=>{ if(hold.v>0){ const w=toW(hN); p4.setAttribute('transform',`translate(${(w.x-rx+18).toFixed(1)},${w.y.toFixed(1)})`); } });
  const firstOut=chip(fx,520,860,'FIRST OUT',C.ink);
  popIn(firstOut,tg+.75,{origin:'50% 50%'});
  tl.set(arun.p,{e:EXPR.happy},tg+.7);
  tl.to(arun.p,{tilt:6,duration:.4,ease:'sine.inOut',yoyo:true,repeat:3},tg+.8);
  tl.to(ov,{y:922,duration:.45,ease:'sine.inOut',yoyo:true,repeat:2},tg+.9);
  tl.set(priya.p,{e:EXPR.confident},tg+.8);
  priya.plan.walk(21.6,250,.5,90); priya.plan.walk(22.5,210,.5,90);
  tl.set($('sc3'),{opacity:0},0); tl.set($('sc3'),{opacity:1},B[2]); tl.set($('sc3'),{opacity:0},B[3]);
}

/* =================== SCENE 4 : CANTEEN QUEUE (24-33) =================== */
function buildQueue(){
  const S=$('sc4'), G=1480, sc=.74, SL=122;
  add(S,`<rect width="1080" height="${G}" fill="#F6EAD8"/><rect y="${G-330}" width="1080" height="330" fill="url(#tiles)"/><rect y="${G-336}" width="1080" height="10" fill="#E1CFB4"/>
    <rect y="${G}" width="1080" height="${1920-G}" fill="url(#planks)"/>`);
  // serving window + sign + cook
  add(S,`<g filter="url(#soft)"><rect x="34" y="836" width="312" height="70" rx="16" fill="${C.coral}"/></g><text x="190" y="886" text-anchor="middle" font-family="'Baloo 2'" font-weight="800" font-size="50" fill="#fff" letter-spacing="3">CANTEEN</text>
    <rect x="40" y="926" width="300" height="260" rx="14" fill="#B9835A"/><rect x="54" y="940" width="272" height="236" rx="8" fill="#4A3A33"/>
    <rect x="70" y="990" width="240" height="8" fill="#6B544A"/><rect x="84" y="962" width="34" height="28" rx="4" fill="#FFC24B"/><rect x="128" y="966" width="30" height="24" rx="4" fill="#E8513D"/><rect x="240" y="958" width="50" height="32" rx="8" fill="#C3CBD3"/>
    <g transform="translate(190,1090)"><path d="M-62,90 Q-60,10 0,8 Q60,10 62,90Z" fill="#fff"/><rect x="-14" y="-12" width="28" height="24" fill="#9A6440"/><circle cy="-46" r="40" fill="#9A6440"/>
      <path d="M-40,-62 Q-44,-104 -14,-100 Q0,-122 18,-100 Q46,-104 40,-62Z" fill="#fff"/><rect x="-40" y="-70" width="80" height="14" rx="5" fill="#F1ECE4"/>
      <circle cx="-14" cy="-42" r="4.5" fill="${C.ink}"/><circle cx="14" cy="-42" r="4.5" fill="${C.ink}"/><path d="M-12,-24 Q0,-16 12,-24" stroke="${C.ink}" stroke-width="4" fill="none" stroke-linecap="round"/></g>
    <g filter="url(#softS)"><rect x="26" y="1176" width="330" height="26" rx="8" fill="#DCE1E6"/></g>`);
  const cookArm=add(S,`<g><path d="M150,1120 L300,1150" stroke="#9A6440" stroke-width="20" stroke-linecap="round"/></g>`);
  const charL=grp(S), fx=grp(S);
  const Q=[420,575,730,885];
  const s1=makeChar(charL,'arun',{x:Q[0],f:-1,ground:G,scale:sc,e:EXPR.happy,seed:.9,pal:STUDENT.green});
  const arun=makeChar(charL,'arun',{x:Q[1],f:-1,ground:G,scale:sc,e:EXPR.think,seed:2.1});
  const priya=makeChar(charL,'priya',{x:Q[2],f:-1,ground:G,scale:sc,e:EXPR.happy,seed:3.3});
  const s2=makeChar(charL,'priya',{x:Q[3],f:-1,ground:G,scale:sc,e:EXPR.neutral,seed:1.4,pal:STUDENT.mustard});
  const s3=makeChar(charL,'arun',{x:1230,f:-1,ground:G,scale:sc,e:EXPR.happy,seed:2.7,pal:STUDENT.teal});
  const glassSVG=`<g><path d="M-14,-30 L14,-30 L11,12 L-11,12Z" fill="#E7ECF0" stroke="#AEB7C0" stroke-width="2.5"/><path d="M-12,-14 L12,-14 L10,10 L-10,10Z" fill="#C8875A"/></g>`;
  function serve(rig,t){ // cook slides a glass, student takes it and walks off left
    const g=add(fx,`<g opacity="0">${glassSVG}</g>`); const ov=rig.p.aN; ov.sp=1; ov.x=338; ov.y=1150;
    tl.fromTo(cookArm,{x:0},{x:26,duration:.3,yoyo:true,repeat:1,ease:'sine.inOut'},t);
    tl.fromTo(g,{opacity:1,x:250,y:1166},{x:330,duration:.4,ease:'power2.out',immediateRender:false},t); tl.set(g,{opacity:0},0); tl.set(g,{opacity:1},t);
    tl.to(ov,{w:1,duration:.4,ease:'power2.inOut'},t+.1);
    const hold={v:0}; tl.to(hold,{v:1,duration:.01},t+.55);
    rig.hooks.push(({hN,toW})=>{ if(hold.v>0){ const w=toW(hN); g.setAttribute('transform',`translate(${w.x.toFixed(1)},${(w.y+10).toFixed(1)})`); } });
    tl.to(ov,{w:0,duration:.4,ease:'power2.inOut'},t+.6);
    tl.set(rig.p,{e:EXPR.happy},t+.55);
    return rig.plan.walk(t+.9,-180,.42,SL);
  }
  const firstIn=chip(fx,Q[0],G-640*sc,'FIRST IN',C.coral,null,30);
  const firstOut=chip(fx,Q[0],G-640*sc,'FIRST OUT',C.ink,null,30);
  popIn(firstIn,24.6,{origin:'50% 100%'}); fadeOut(firstIn,25.85,.2); popIn(firstOut,25.9,{origin:'50% 50%'}); fadeOut(firstOut,26.9,.25);
  serve(s1,25.2);
  arun.plan.walk(27.0,Q[0],.42,SL); priya.plan.walk(27.1,Q[1],.42,SL); s2.plan.walk(27.2,Q[2],.42,SL);
  s3.plan.walk(28.1,Q[3],.42,SL);
  const back=chip(fx,Q[3]-75,G-640*sc,'BACK OF LINE',C.teal,null,26);
  popIn(back,29.1,{origin:'50% 100%'}); fadeOut(back,30.6,.25);
  serve(arun,29.7);
  priya.plan.walk(31.2,Q[0],.42,SL); s2.plan.walk(31.3,Q[1],.42,SL); s3.plan.walk(31.4,Q[2],.42,SL);
  tl.to(priya.p,{tilt:-5,duration:.5,ease:'sine.inOut',yoyo:true,repeat:5},24.5);
  tl.to(s2.p,{tilt:4,duration:.6,ease:'sine.inOut',yoyo:true,repeat:5},24.8);
  const L=line(24.55,33,priya,'The first to come is the first to be served.');
  const b=makeBubble(fx,'The *first to come* is the *first to be served.*',{frac:.5,maxW:560,minX:360}); followBubble(b,priya,20,640); bubbleFor(L,b);
  tl.set($('sc4'),{opacity:0},0); tl.set($('sc4'),{opacity:1},B[3]); tl.set($('sc4'),{opacity:0},B[4]);
}

/* =================== SCENE 5 : DEADLOCK (33-43) =================== */
function buildDeadlock(){
  const S=$('sc5'), G=1500;
  add(S,`<rect width="1080" height="${G}" fill="#F5E9D8"/><rect width="1080" height="${G}" fill="url(#dots)" opacity=".5"/>
    <g filter="url(#soft)"><rect x="100" y="600" width="880" height="420" rx="22" fill="#B9835A"/></g><rect x="116" y="616" width="848" height="388" rx="12" fill="#2F5D50"/>
    <g stroke="#E8F1EC" stroke-width="5" fill="none" opacity=".22" stroke-linecap="round"><path d="M170,700 h120 M170,740 h80"/><path d="M820,940 l40,-40 l40,40"/><circle cx="880" cy="700" r="36"/></g>
    <rect x="300" y="1004" width="480" height="16" rx="6" fill="#A47450"/>
    <rect y="${G-26}" width="1080" height="26" fill="#E3CDAE"/><rect y="${G}" width="1080" height="${1920-G}" fill="url(#planks)"/>`);
  const charL=grp(S), fx=grp(S);
  const arun=makeChar(charL,'arun',{x:330,f:1,ground:G,e:EXPR.think,seed:.6});
  const priya=makeChar(charL,'priya',{x:750,f:-1,ground:G,e:EXPR.confident,seed:2.2});
  arun.p.aN={w:1,x:58,y:-418,sp:0}; priya.p.aN={w:1,x:58,y:-418,sp:0};
  holdProp(arun,`<g transform="rotate(-62)"><rect x="-6" y="-44" width="12" height="80" rx="5" fill="#3A7BD5"/><rect x="-6" y="-44" width="12" height="18" rx="4" fill="#2E3A57"/><path d="M-6,36 L0,50 L6,36Z" fill="#F4D9B5"/><rect x="5" y="-40" width="4" height="30" rx="2" fill="#C9D3E0"/></g>`,{dx:0,dy:-6});
  holdProp(priya,`<g transform="rotate(8)"><rect x="-34" y="-96" width="68" height="92" rx="6" fill="#fff" stroke="#E2D6C6" stroke-width="2.5"/><path d="M-24,-78 h48 M-24,-64 h48 M-24,-50 h36 M-24,-36 h44" stroke="#C9C0B4" stroke-width="3"/></g>`,{dx:6,dy:10});
  // thought clouds
  const cloud=(x,y,icon)=>add(fx,`<g opacity="0"><g transform="translate(${x},${y})"><g filter="url(#softS)"><circle cx="-26" cy="6" r="34" fill="#fff"/><circle cx="20" cy="-6" r="42" fill="#fff"/><circle cx="34" cy="22" r="30" fill="#fff"/><circle cx="-6" cy="28" r="30" fill="#fff"/></g>${icon}</g></g>`);
  const cA=cloud(150,880,`<g transform="translate(6,10) rotate(-6)"><rect x="-22" y="-30" width="44" height="58" rx="5" fill="#fff" stroke="${C.inkS}" stroke-width="3"/><path d="M-13,-17 h26 M-13,-7 h26 M-13,3 h18" stroke="${C.inkS}" stroke-width="3"/></g>`);
  const cP=cloud(930,880,`<g transform="translate(6,10) rotate(-50)"><rect x="-6" y="-32" width="12" height="56" rx="5" fill="#3A7BD5"/><path d="M-6,24 L0,36 L6,24Z" fill="${C.ink}"/></g>`);
  popIn(cA,34.0,{origin:'80% 100%'}); popIn(cP,34.4,{origin:'20% 100%'});
  // reaching and pulling back (neither lets go)
  const reach=(who,other,t)=>{ tl.to(who.p.aF,{w:1,x:176,y:-404,duration:.45,ease:'power2.out'},t); tl.to(who.p,{lean:6,duration:.45},t);
    tl.to(other.p.aN,{x:4,y:-400,duration:.35,ease:'power2.out'},t+.1); tl.to(other.p,{lean:-5,duration:.35},t+.1);
    tl.to(who.p.aF,{w:0,duration:.45,ease:'power2.inOut'},t+.75); tl.to(who.p,{lean:0,duration:.45},t+.75);
    tl.to(other.p.aN,{x:58,y:-418,duration:.4,ease:'power2.inOut'},t+.85); tl.to(other.p,{lean:0,duration:.4},t+.85); };
  reach(arun,priya,35.0); reach(priya,arun,36.5);
  // both reach at once
  tl.to([arun.p.aF,priya.p.aF],{w:1,x:176,y:-404,duration:.45,ease:'power2.out'},38.2); tl.to([arun.p,priya.p],{lean:5,duration:.45},38.2);
  tl.to([arun.p.aF,priya.p.aF],{w:0,duration:.45},39.1); tl.to([arun.p,priya.p],{lean:0,duration:.45},39.1);
  reach(arun,priya,40.4); reach(priya,arun,41.6);
  tl.set(priya.p,{e:EXPR.worried},38.9); tl.set(arun.p,{e:EXPR.worried},39.4);
  tl.to(arun.p,{tilt:-6,duration:.5,ease:'sine.inOut',yoyo:true,repeat:9},33.4);
  tl.to(priya.p,{tilt:6,duration:.55,ease:'sine.inOut',yoyo:true,repeat:8},33.6);
  // lock + circular arrows + timer
  const lock=add(fx,`<g opacity="0"><g transform="translate(540,1170)"><g class="spin"><path d="M-92,-20 A94,94 0 0 1 60,-72" stroke="${C.coral}" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M48,-90 L72,-70 L44,-58" stroke="${C.coral}" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M92,20 A94,94 0 0 1 -60,72" stroke="${C.coral}" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M-48,90 L-72,70 L-44,58" stroke="${C.coral}" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>
    <g filter="url(#softS)"><path d="M-24,-14 V-34 A24,24 0 0 1 24,-34 V-14" stroke="${C.ink}" stroke-width="10" fill="none"/><rect x="-38" y="-16" width="76" height="62" rx="12" fill="${C.mustard}"/></g><circle cy="10" r="8" fill="${C.ink}"/><rect x="-3" y="12" width="6" height="16" rx="3" fill="${C.ink}"/></g></g>`);
  popIn(lock,37.2,{origin:'50% 50%',d:.5});
  const spin=lock.querySelector('.spin'); TICKERS.push(T=>spin.setAttribute('transform',`rotate(${((T-37)*60).toFixed(1)})`));
  const tmr=add(fx,`<g opacity="0"><g transform="translate(540,1320)"><g filter="url(#softS)"><rect x="-118" y="-34" width="236" height="68" rx="34" fill="#fff"/></g><circle cx="-74" cy="0" r="18" fill="none" stroke="${C.ink}" stroke-width="5"/><path class="hand" d="M-74,0 V-11" stroke="${C.coral}" stroke-width="5" stroke-linecap="round"/><text class="tt" x="16" y="13" text-anchor="middle" font-family="Poppins" font-weight="800" font-size="34" fill="${C.ink}">0:00</text></g></g>`);
  popIn(tmr,37.6,{origin:'50% 50%'});
  const tt=tmr.querySelector('.tt'), hand=tmr.querySelector('.hand');
  TICKERS.push(T=>{ const s=Math.max(0,Math.floor((T-37.6)*2.2)); tt.textContent=`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`; hand.setAttribute('transform',`rotate(${(s*30)%360} -74 0)`); });
  const L=line(33.55,43,arun,'I need your paper, you need my pen, and neither of us lets go.');
  const b=makeBubble(fx,'I need your *paper*, you need my *pen*, and neither of us lets go.',{frac:.22,maxW:600}); followBubble(b,arun,40,640); bubbleFor(L,b);
  tl.set($('sc5'),{opacity:0},0); tl.set($('sc5'),{opacity:1},B[4]); tl.set($('sc5'),{opacity:0},B[5]);
}

/* =================== SCENE 6 : TRY THIS PROMPT (43-52) =================== */
function buildPrompt(){
  const S=$('sc6'), G=1480;
  add(S,`<rect width="1080" height="1920" fill="#FBF6EE"/><circle cx="540" cy="860" r="640" fill="url(#warmGlow)"/><rect y="${G}" width="1080" height="${1920-G}" fill="#F0E2CE"/>`);
  const X0=96, X1=930, Y0=516, Y1=1112;
  add(S,`<g filter="url(#soft)"><rect x="${X0}" y="${Y0}" width="${X1-X0}" height="${Y1-Y0}" rx="36" fill="#fff"/></g>
    <g transform="translate(${X0+52},${Y0+46})">${SPARK(22,C.coral)}</g><text x="${X0+90}" y="${Y0+58}" font-family="Poppins" font-weight="800" font-size="34" fill="${C.ink}">Claude</text>
    <path d="M${X0},${Y0+92} H${X1}" stroke="${C.line}" stroke-width="3"/>`);
  const prompt='Explain this with a hostel example, then quiz me.';
  const pFont="700 34px Poppins", pl=wrapText(prompt,pFont,640);
  const inp=add(S,`<g><rect x="${X0+28}" y="${Y1-138}" width="${X1-X0-56}" height="112" rx="30" fill="#F7F1E8" stroke="${C.line}" stroke-width="2"/>
    <text class="ph" x="${X0+60}" y="${Y1-70}" font-family="Poppins" font-weight="500" font-size="32" fill="#B5A898">Ask anything…</text>
    <text class="ty" font-family="Poppins" font-weight="700" font-size="34" fill="${C.ink}"><tspan class="l0" x="${X0+60}" y="${Y1-92}"></tspan><tspan class="l1" x="${X0+60}" y="${Y1-48}"></tspan></text>
    <rect class="caret" x="0" y="0" width="4" height="38" fill="${C.coral}"/>
    <g class="send" transform="translate(${X1-82},${Y1-82})"><circle r="32" fill="${C.coral}"/><path d="M-12,2 L12,-2 M2,-12 L13,-1 L2,10" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round" transform="rotate(-90) translate(0,0)"/></g></g>`);
  const l0=inp.querySelector('.l0'), l1=inp.querySelector('.l1'), caret=inp.querySelector('.caret'), ph=inp.querySelector('.ph');
  const tA=43.85, cps=17, tSend=47.75;
  TICKERS.push(T=>{ let n=T<tSend? clamp(Math.floor((T-tA)*cps),0,prompt.length) : 0; let a=pl[0].slice(0,n), bb=pl.slice(1).join(' ').slice(0,Math.max(0,n-pl[0].length-1));
    l0.textContent=a; l1.textContent=bb; ph.style.display=(n>0||T>=tSend)?'none':'';
    const onL1=n>pl[0].length; const cx=X0+60+textW(onL1?bb:a,pFont)+4, cy=onL1?Y1-78:Y1-122;
    caret.setAttribute('x',cx.toFixed(1)); caret.setAttribute('y',cy); caret.setAttribute('opacity', T>=tA-.3&&T<tSend&&(Math.floor(T*2.6)%2===0||(T>tA&&n<prompt.length))?1:0); });
  // cursor clicks send
  const cur=add(S,`<g opacity="0">${CURSOR}</g>`), rip=add(S,`<circle r="10" fill="none" stroke="${C.coral}" stroke-width="5" opacity="0"/>`);
  tl.fromTo(cur,{opacity:0,x:720,y:1260},{opacity:1,x:700,y:1230,duration:.2,immediateRender:false},46.9); tl.set(cur,{opacity:0},0);
  tl.to(cur,{x:X1-86,y:Y1-88,duration:.5,ease:'power2.inOut'},47.1);
  tl.to(cur,{scale:.85,transformOrigin:'0 0',duration:.08,yoyo:true,repeat:1},47.65);
  tl.to(inp.querySelector('.send'),{scale:.86,svgOrigin:`${X1-82} ${Y1-82}`,duration:.08,yoyo:true,repeat:1},47.65);
  tl.fromTo(rip,{attr:{cx:X1-82,cy:Y1-82,r:10},opacity:.9},{attr:{r:70},opacity:0,duration:.5,immediateRender:false},47.7);
  tl.to(cur,{opacity:0,duration:.25},48.3);
  tl.to(inp,{opacity:0,y:30,duration:.35,ease:'power2.in'},48.05);
  // sent message (right) + typing dots + reply + quiz
  const mFont="700 30px Poppins", ml=wrapText(prompt,mFont,560), mw=Math.max(...ml.map(l=>textW(l,mFont)))+56, mh=ml.length*42+34;
  const msg=add(S,`<g opacity="0"><rect x="${X1-36-mw}" y="${Y0+118}" width="${mw}" height="${mh}" rx="26" fill="#FFE4DC"/>${ml.map((l,i)=>`<text x="${X1-36-mw+28}" y="${Y0+118+50+i*42}" font-family="Poppins" font-weight="700" font-size="30" fill="${C.ink}">${l}</text>`).join('')}</g>`);
  tl.fromTo(msg,{opacity:0,y:120},{opacity:1,y:0,duration:.45,ease:'power3.out'},47.85);
  const yR=Y0+118+mh+30;
  const dots=add(S,`<g opacity="0"><g transform="translate(${X0+52},${yR+22})">${SPARK(16,C.coral)}</g>${[0,1,2].map(i=>`<circle class="d" cx="${X0+96+i*30}" cy="${yR+22}" r="9" fill="${C.inkS}"/>`).join('')}</g>`);
  tl.to(dots,{opacity:1,duration:.2},48.35); dots.querySelectorAll('.d').forEach((d,i)=>tl.fromTo(d,{y:0},{y:-12,duration:.16,yoyo:true,repeat:3,ease:'sine.inOut'},48.4+i*.1)); tl.to(dots,{opacity:0,duration:.15},49.0);
  const reply='Think of hostel mess plates: the last plate in is the first one out.';
  const rl=wrapText(reply,"700 30px Poppins",700);
  const rep=add(S,`<g opacity="0"><g transform="translate(${X0+52},${yR+22})">${SPARK(16,C.coral)}</g>${rl.map((l,i)=>`<text x="${X0+86}" y="${yR+32+i*42}" font-family="Poppins" font-weight="700" font-size="30" fill="${C.ink}">${l}</text>`).join('')}</g>`);
  tl.fromTo(rep,{opacity:0,y:14},{opacity:1,y:0,duration:.35,ease:'power2.out'},49.05);
  const yQ=yR+32+rl.length*42+8;
  const quiz=add(S,`<g opacity="0"><rect x="${X0+80}" y="${yQ-6}" width="${X1-X0-140}" height="132" rx="22" fill="#FFF6E2"/>
    <text x="${X0+108}" y="${yQ+40}" font-family="Poppins" font-weight="800" font-size="30" fill="${C.ink}"><tspan fill="#D99A12">Quiz:</tspan> Which plate do you take first?</text></g>`);
  tl.fromTo(quiz,{opacity:0,scale:.9,svgOrigin:`540 ${yQ+30}`},{opacity:1,scale:1,duration:.4,ease:'back.out(2)'},49.9);
  const optY=yQ+84;
  const optTop=add(S,`<g opacity="0"><g transform="translate(${X0+190},${optY})"><rect class="bg" x="-82" y="-26" width="164" height="52" rx="26" fill="#fff" stroke="${C.line}" stroke-width="3"/><text y="11" text-anchor="middle" font-family="Poppins" font-weight="800" font-size="28" fill="${C.ink}">Top</text></g></g>`);
  const optBot=add(S,`<g opacity="0"><g transform="translate(${X0+400},${optY})"><rect x="-96" y="-26" width="192" height="52" rx="26" fill="#fff" stroke="${C.line}" stroke-width="3"/><text y="11" text-anchor="middle" font-family="Poppins" font-weight="800" font-size="28" fill="${C.ink}">Bottom</text></g></g>`);
  popIn(optTop,50.3,{origin:'50% 50%'}); popIn(optBot,50.45,{origin:'50% 50%'});
  tl.to(optTop.querySelector('.bg'),{attr:{fill:C.green,stroke:C.green},duration:.2},51.0); tl.to(optTop.querySelector('text'),{attr:{fill:'#fff'},duration:.2},51.0);
  const ok=add(S,`<g opacity="0"><g transform="translate(${X0+270},${optY-22})"><circle r="17" fill="${C.green}"/><path d="M-9,0 l6,6 l11,-12" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g></g>`);
  popIn(ok,51.05,{origin:'50% 50%'});
  // small Arun and Priya watching below
  const charL=grp(S);
  const priya=makeChar(charL,'priya',{x:220,f:1,ground:G,scale:.6,e:EXPR.happy,seed:1.2});
  const arun=makeChar(charL,'arun',{x:840,f:-1,ground:G,scale:.6,e:EXPR.think,seed:2.4});
  tl.fromTo(priya.p.aN,{w:0,x:110,y:-600},{w:1,duration:.4,ease:'power2.out'},43.4); tl.to(priya.p.aN,{y:-560,duration:.5,ease:'sine.inOut',yoyo:true,repeat:5},43.9);
  tl.to(priya.p.aN,{w:0,duration:.4},48.8);
  tl.to(arun.p,{tilt:7,duration:.35,ease:'sine.inOut',yoyo:true,repeat:7},48.2);
  tl.set(arun.p,{e:EXPR.happy},51.0); tl.fromTo(arun.p.aN,{w:0,x:84,y:-545},{w:1,duration:.3,ease:'back.out(2)'},51.0);
  tl.to(priya.p,{tilt:-5,duration:.5,ease:'sine.inOut',yoyo:true,repeat:7},44.5);
  priya.plan.walk(49.3,250,.5,80); priya.plan.walk(50.4,220,.5,80);
  line(43.55,52,priya,'Say: Explain this with a hostel example, then quiz me.');
  tl.set($('sc6'),{opacity:0},0); tl.set($('sc6'),{opacity:1},B[5]); tl.set($('sc6'),{opacity:0},B[6]);
}

/* =================== SCENE 7 : EXAM HALL + CTA (52-60) =================== */
function buildExam(){
  const S=$('sc7'), G=1500;
  add(S,`<rect width="1080" height="${G}" fill="#F3E3CC"/><rect width="1080" height="${G}" fill="url(#dots)" opacity=".45"/><rect y="${G-250}" width="1080" height="250" fill="#E9D3B4"/><rect y="${G-256}" width="1080" height="10" fill="#D9BF99"/>
    <rect y="${G}" width="1080" height="${1920-G}" fill="url(#planks)"/>`);
  // door
  const dx0=660, dx1=900, dy0=850;
  add(S,`<g filter="url(#soft)"><rect x="${dx0-16}" y="${dy0-16}" width="${dx1-dx0+32}" height="${G-dy0+16}" rx="10" fill="#B97A50"/></g>
    <rect x="${dx0}" y="${dy0}" width="${dx1-dx0}" height="${G-dy0}" fill="#FFF4D6"/><circle cx="${(dx0+dx1)/2}" cy="${G-200}" r="240" fill="url(#doorGlow)"/>
    <g opacity=".5">${[0,1,2].map(i=>`<rect x="${dx0+30+i*66}" y="${G-150}" width="48" height="24" rx="4" fill="#D9BF99"/>`).join('')}</g>
    <g filter="url(#softS)"><rect x="${dx0-6}" y="${dy0-104}" width="${dx1-dx0+12}" height="64" rx="14" fill="${C.ink}"/></g>
    <text x="${(dx0+dx1)/2}" y="${dy0-60}" text-anchor="middle" font-family="Poppins" font-weight="800" font-size="34" fill="#fff" letter-spacing="2">EXAM HALL</text>`);
  // logo on the wall
  add(S,`<g filter="url(#softS)"><rect x="70" y="1030" width="200" height="170" rx="18" fill="#fff"/></g><image href="data:image/png;base64,{{LOGO}}" x="90" y="1046" width="160" height="120"/>`);
  const charL=grp(S), inside=grp(S,{}), doors=grp(S), fx=grp(S);
  const half=(dx1-dx0)/2;
  const dL=add(doors,`<g><rect x="${dx0}" y="${dy0}" width="${half}" height="${G-dy0}" fill="#E7B98A"/><rect x="${dx0+16}" y="${dy0+30}" width="${half-32}" height="230" rx="8" fill="#BFDDF0" opacity=".7"/><rect x="${dx0+half-22}" y="${dy0+330}" width="8" height="60" rx="4" fill="#8B6440"/><path d="M${dx0+half},${dy0} V${G}" stroke="#D7A472" stroke-width="4"/></g>`);
  const dR=add(doors,`<g><rect x="${dx0+half}" y="${dy0}" width="${half}" height="${G-dy0}" fill="#E7B98A"/><rect x="${dx0+half+16}" y="${dy0+30}" width="${half-32}" height="230" rx="8" fill="#BFDDF0" opacity=".7"/><rect x="${dx0+half+14}" y="${dy0+330}" width="8" height="60" rx="4" fill="#8B6440"/></g>`);
  tl.to(dL,{scaleX:.1,svgOrigin:`${dx0} ${dy0}`,duration:.55,ease:'power2.out'},55.9); tl.to(dR,{scaleX:.1,svgOrigin:`${dx1} ${dy0}`,duration:.55,ease:'power2.out'},55.9);
  tl.to(dL,{scaleX:1,svgOrigin:`${dx0} ${dy0}`,duration:.5,ease:'power2.inOut'},58.0); tl.to(dR,{scaleX:1,svgOrigin:`${dx1} ${dy0}`,duration:.5,ease:'power2.inOut'},58.0);
  // Arun walks in confidently (with bag)
  const arun=makeChar(charL,'arun',{x:-150,f:1,ground:G,scale:.85,e:EXPR.confident,seed:4.4}); arun.p.bag=1;
  const t1=arun.plan.walk(52.3,420,.42,165);
  tl.to(arun.p.aN,{w:1,x:88,y:-540,duration:.35,ease:'back.out(2)'},t1+.05); tl.to(arun.p.aN,{y:-515,duration:.3,yoyo:true,repeat:1,ease:'sine.inOut'},t1+.45); tl.to(arun.p.aN,{w:0,duration:.35},55.4);
  tl.to(arun.p,{tilt:-5,duration:.35,ease:'sine.inOut',yoyo:true,repeat:3},t1);
  const t2=arun.plan.walk(55.75,782,.42,165);
  // into the hall: clipped by the doorway, gets smaller and fades
  tl.set(arun.root.parentNode,{attr:{'clip-path':'url(#doorClip)'}},t2-.1); tl.set(arun.root.parentNode,{attr:{'clip-path':'none'}},0);
  arun.plan.walk(t2+.05,812,.42,70);
  tl.to(arun,{scale:.66,ground:1452,duration:.9,ease:'power1.in'},t2); tl.to(arun.root,{opacity:0,duration:.5},t2+.45);
  const L=line(52.55,60,arun,'Comment EXAM for 30 examples from different departments.','Comment exam, for 30 examples from different departments.');
  const b=makeBubble(fx,'Comment *EXAM* for 30 examples from different departments.',{frac:.3,maxW:560,size:38,maxX:640}); followBubble(b,arun,40,640); bubbleFor(L,b);
  // comment box CTA
  const cb=add(fx,`<g opacity="0"><g filter="url(#soft)"><rect x="120" y="508" width="790" height="104" rx="52" fill="#fff"/></g>
    <circle cx="178" cy="560" r="32" fill="${C.coral}"/><path d="M162,546 h32 a6,6 0 0 1 6,6 v16 a6,6 0 0 1 -6,6 h-18 l-10,9 v-9 h-4 a6,6 0 0 1 -6,-6 v-16 a6,6 0 0 1 6,-6z" fill="#fff"/>
    <text class="ph" x="234" y="572" font-family="Poppins" font-weight="500" font-size="32" fill="#B5A898">Add a comment…</text>
    <text class="ty" x="234" y="574" font-family="'Baloo 2'" font-weight="800" font-size="48" fill="${C.coralD}" letter-spacing="2"></text>
    <rect class="caret" x="234" y="536" width="4" height="44" fill="${C.coral}" opacity="0"/>
    <g class="send" transform="translate(852,560)"><circle r="30" fill="${C.coral}"/><path d="M-11,1 L13,-9 L4,13 L1,3Z" fill="#fff"/></g>
    <g class="heart" opacity="0" transform="translate(780,560)"><path d="M0,14 C-26,-4 -20,-24 -8,-24 C-2,-24 0,-18 0,-16 C0,-18 2,-24 8,-24 C20,-24 26,-4 0,14Z" fill="${C.coralD}"/></g></g>`);
  tl.fromTo(cb,{opacity:0,y:-30},{opacity:1,y:0,duration:.45,ease:'back.out(1.8)'},52.6);
  const ty=cb.querySelector('.ty'), ph2=cb.querySelector('.ph'), car=cb.querySelector('.caret');
  TICKERS.push(T=>{ const n=clamp(Math.floor((T-53.3)*7),0,4); ty.textContent='EXAM'.slice(0,n); ph2.style.display=n>0?'none':'';
    car.setAttribute('x',(238+textW('EXAM'.slice(0,n),"800 48px 'Baloo 2'")+(n?6:0)).toFixed(1)); car.setAttribute('opacity',T>53.0&&T<54.3&&(n<4||Math.floor(T*2.6)%2===0)?1:0); });
  tl.to(cb.querySelector('.send'),{scale:.85,svgOrigin:'852 560',duration:.1,yoyo:true,repeat:1},54.25);
  tl.fromTo(cb.querySelector('.heart'),{opacity:0,scale:0,svgOrigin:'780 560'},{opacity:1,scale:1.15,duration:.35,ease:'back.out(3)'},54.45);
  // 30 examples + department chips
  const lab=chip(fx,265,676,'30 examples',C.coral,null,30);
  popIn(lab,54.75,{origin:'50% 50%'});
  const depts=['CSE','IT','ECE','EEE','MECH','CIVIL']; let x=440; const dFont="800 26px Poppins";
  depts.forEach((d,i)=>{ const w=textW(d,dFont)+30; if(i===3) x=130; const yy=i<3?676:752;
    const e=add(fx,`<g opacity="0"><g transform="translate(${x},${yy-26})"><g filter="url(#softS)"><rect width="${w}" height="52" rx="14" fill="${['#FFF0EB','#E9F7F5','#FFF6DE'][i%3]}"/></g><text x="${w/2}" y="36" text-anchor="middle" font-family="Poppins" font-weight="800" font-size="26" fill="${C.ink}">${d}</text></g></g>`);
    x+=w+16; tl.fromTo(e,{opacity:0,y:-30},{opacity:1,y:0,duration:.35,ease:'back.out(2)'},54.95+i*.12); });
  tl.to(cb,{scale:1.04,svgOrigin:'515 560',duration:.45,yoyo:true,repeat:3,ease:'sine.inOut'},57.8);
  tl.set($('sc7'),{opacity:0},0); tl.set($('sc7'),{opacity:1},B[6]);
}

/* =========================== CAPTIONS ============================= */
const CAPS=[
  {s:0, lines:['Syllabus too *tough*?']},
  {s:1, lines:['Connect it to','*real life*']},
  {s:2, lines:['Stack =','*Mess plates*']},
  {s:3, lines:['Queue =','*Canteen line*']},
  {s:4, lines:['Deadlock =','*No one gives up*']},
  {s:5, lines:['Try this *prompt*']},
  {s:6, lines:['Comment *EXAM*']},
];
function buildCaptions(){
  const L=$('capLayer'), cx=528, top=330, lh=86, size=76;
  CAPS.forEach(c=>{
    const t0=B[c.s]+(c.s?0.35:0.15), t1=B[c.s+1]-.38;
    const gEl=grp(L,{opacity:0});
    const widths=c.lines.map(l=>textW(l.replace(/\*/g,''),FONT_CAP));
    const w=Math.max(...widths)+96, h=c.lines.length*lh+52;
    add(gEl,`<g filter="url(#soft)"><rect x="${cx-w/2}" y="${top}" width="${w}" height="${h}" rx="40" fill="#fff"/></g>`);
    const txt=add(gEl,`<text font-family="'Baloo 2'" font-weight="800" font-size="${size}" fill="${C.ink}" text-anchor="middle"></text>`);
    c.lines.forEach((l,i)=>{ const parts=l.split('*'); const ln=el('tspan',{x:cx,y:top+26+lh*(i+1)-14},txt);
      parts.forEach((p,j)=>{ if(!p) return; const sp=el('tspan',j%2?{fill:C.coral}:{},ln); sp.textContent=p; }); });
    tl.fromTo(gEl,{opacity:0,y:28,scale:.94,svgOrigin:`${cx} ${top+h/2}`},{opacity:1,y:0,scale:1,duration:.45,ease:'back.out(2)'},t0);
    if(t1<59) tl.to(gEl,{opacity:0,y:-18,duration:.3,ease:'power1.in'},t1);
  });
}

/* =========================== WIPES ================================ */
function buildWipes(){
  const W=$('wipe');
  [B[2],B[3],B[4],B[5],B[6]].forEach((b,i)=>{
    const g=add(W,`<g transform="rotate(${i%2?-12:12} 540 960)"><g class="m"><rect x="-310" y="-400" width="1700" height="2720" fill="${C.coral}"/><rect x="-370" y="-400" width="60" height="2720" fill="${C.mustard}"/><rect x="1390" y="-400" width="40" height="2720" fill="#FFB3A6"/></g></g>`);
    const m=g.querySelector('.m'); const dir=i%2?-1:1;
    tl.fromTo(m,{x:2000*dir},{x:-2050*dir,duration:.84,ease:'power2.inOut',immediateRender:false},b-.42);
    tl.set(m,{x:2000*dir},0); gsap.set(m,{x:2000*dir});
  });
}

/* =========================== BOOT ================================= */
async function boot(){
  await Promise.all([document.fonts.load(FONT_CAP), document.fonts.load("800 30px Poppins"), document.fonts.load("700 30px Poppins"), document.fonts.load("500 30px Poppins"), document.fonts.load("600 30px 'Baloo 2'")]);
  await document.fonts.ready;
  buildRoom(); buildMess(); buildQueue(); buildDeadlock(); buildPrompt(); buildExam(); buildCaptions(); buildWipes();
  const wrap=$('wrap'); const fit=()=>{ const s=Math.min(innerWidth/1080, innerHeight/1920); wrap.style.transform=`translate(-50%,-50%) scale(${s})`; };
  fit(); addEventListener('resize',fit);
  window.__seek=(t)=>{ tl.seek(t,true); render(); };
  window.__lines=LINES.map(L=>({t:L.t,end:L.end,text:L.say,est:+L.est.toFixed(2),rate:+L.rate.toFixed(2)}));
  window.__ready=true;
  tl.seek(0,true); render();
  if(RENDER) return;
  const btn=$('replay'), start=$('start'), hasTTS='speechSynthesis' in window;
  if(hasTTS){ pickVoices(); speechSynthesis.onvoiceschanged=pickVoices; }
  // "Play with voice": the recorded voice track (Arun + Priya, mixed over the music) drives the timeline,
  // so every line lands exactly in its scene. Web Speech is only a fallback if the audio cannot play.
  const au=$('vo'); let mode='silent', raf=0;
  const loop=()=>{ tl.seek(Math.min(60,au.currentTime),false); render(); if(!au.ended && !au.paused) raf=requestAnimationFrame(loop); };
  au.addEventListener('ended',()=>{ cancelAnimationFrame(raf); tl.seek(60,false); render(); btn.classList.add('show'); });
  const go=(m)=>{
    mode=m; start.classList.add('hide'); btn.classList.remove('show'); stopSpeech(); cancelAnimationFrame(raf); VOICE.live=false;
    if(m==='audio'){ tl.pause(); tl.seek(0,true); render(); au.currentTime=0;
      au.play().then(()=>{ raf=requestAnimationFrame(loop); }).catch(()=>go(hasTTS?'speech':'silent')); return; }
    if(m==='speech'){ VOICE.live=true; pickVoices(); try{ const u=new SpeechSynthesisUtterance(' '); u.volume=0; speechSynthesis.speak(u); }catch(e){} }
    tl.restart();
  };
  $('playVoice').addEventListener('click',()=>go('audio'));
  $('silent').addEventListener('click',()=>go('silent'));
  tl.eventCallback('onComplete',()=>{ if(mode!=='audio'){ stopSpeech(); btn.classList.add('show'); } });
  btn.addEventListener('click',()=>go(mode));
}
boot();
</script>
</body>
</html>
