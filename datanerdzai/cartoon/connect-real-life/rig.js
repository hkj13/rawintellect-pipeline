'use strict';
const RENDER = /render=1/.test(location.search);
if (RENDER) document.body.classList.add('render');
const NS = 'http://www.w3.org/2000/svg';
const C = { bg:'#FBF6EE', ink:'#2B2320', inkS:'#6E625A', coral:'#FF6B57', coralD:'#E8513D', teal:'#22A699', mustard:'#FFC24B', green:'#2DBE6C', line:'#E8DCCB' };
const $ = id => document.getElementById(id);
function el(tag, attrs, parent){ const e=document.createElementNS(NS,tag); if(attrs) for(const k in attrs) e.setAttribute(k, attrs[k]); if(parent) parent.appendChild(e); return e; }
function grp(parent, attrs){ return el('g', attrs||{}, parent); }
function add(parent, s){ parent.insertAdjacentHTML('beforeend', s); return parent.lastElementChild; }
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,u)=>a+(b-a)*u;
let seedV=7; const rnd=()=>{ seedV=(seedV*16807)%2147483647; return seedV/2147483647; };
const FONT_CAP = "800 76px 'Baloo 2'";

/* ------------------------------------------------------------------ */
/*  Walk planner: footprints in world space, so planted feet never move */
/* ------------------------------------------------------------------ */
class Plan{
  constructor(x,f){ this.ev=[]; this.place(-99,x,f); }
  place(t,x,f){ this.c={hip:x,L:x-8*f,R:x+8*f,f,t}; this.ev.push({k:'place',t,hip:x,L:x-8*f,R:x+8*f,f}); return t; }
  turn(t,dur){ dur=dur||.3; const c=this.c; t=Math.max(t,c.t); this.ev.push({k:'turn',t0:t,t1:t+dur,from:c.f,to:-c.f}); c.f=-c.f; c.t=t+dur; return c.t; }
  walk(t,toX,sd,sl,lift){
    sd=sd||.46; sl=sl||165; lift=lift||26;
    const c=this.c; t=Math.max(t,c.t); const d=Math.sign(toX-c.hip); if(!d) return t;
    if(d!==c.f) t=this.turn(t)+.05;
    const D=Math.abs(toX-c.hip), m=Math.max(1,Math.round((D-16)/sl)), q=(D-16)/m, vd=sd*(1+16/q);
    let trail=(d*(c.L-c.hip) < d*(c.R-c.hip))?'L':'R', lead=trail==='L'?'R':'L';
    const push=(to,hipTo,dur,ease,lf)=>{ this.ev.push({k:'step',t0:t,t1:t+dur,foot:trail,from:c[trail],to,hipFrom:c.hip,hipTo,ease,lift:lf}); c[trail]=to; c.hip=hipTo; t+=dur; const x=trail; trail=lead; lead=x; };
    push(c[lead]+d*q, c.hip+d*(8+q/2), vd, 'in', lift*.75);
    for(let k=2;k<=m;k++) push(c[lead]+d*q, c.hip+d*q, sd, 'lin', lift);
    push(c[lead]+d*16, c.hip+d*(q/2+8), vd, 'out', lift*.6);
    c.t=t; return t;
  }
  eval(T){
    let s=null;
    for(const e of this.ev){
      if(e.k==='place'){ if(T>=e.t) s={hip:e.hip,L:e.L,R:e.R,f:e.f,fv:e.f,liftL:0,liftR:0,swing:null}; else break; }
      else if(e.k==='turn'){ if(T>=e.t1){ s.f=e.to; s.fv=e.to; } else if(T>=e.t0){ const u=(T-e.t0)/(e.t1-e.t0); s.fv=e.from*Math.cos(Math.PI*u); if(Math.abs(s.fv)<.12) s.fv=.12*Math.sign(s.fv||1); s.f=u<.5?e.from:e.to; break; } else break; }
      else { if(T>=e.t1){ s[e.foot]=e.to; s.hip=e.hipTo; }
        else if(T>=e.t0){ const r=(T-e.t0)/(e.t1-e.t0); const u=e.ease==='in'?r*r:e.ease==='out'?1-(1-r)*(1-r):r;
          s[e.foot]=e.from+(e.to-e.from)*u; s.hip=e.hipFrom+(e.hipTo-e.hipFrom)*u; s['lift'+e.foot]=e.lift*Math.sin(Math.PI*r); s.swing={foot:e.foot,r}; break; }
        else break; }
    }
    return s;
  }
}

function ik(sx,sy,tx,ty,l1,l2,bend){
  let dx=tx-sx, dy=ty-sy, d=Math.hypot(dx,dy); const base=Math.atan2(dy,dx);
  d=clamp(d, Math.abs(l1-l2)+2, l1+l2-.5);
  const A=Math.acos(clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1));
  const ang=base+bend*A;
  return { jx:sx+l1*Math.cos(ang), jy:sy+l1*Math.sin(ang), ex:sx+d*Math.cos(base), ey:sy+d*Math.sin(base) };
}

/* ------------------------------------------------------------------ */
/*  Character rig                                                      */
/* ------------------------------------------------------------------ */
const EXPR = { neutral:0, worried:1, surprised:2, happy:3, confident:4, think:5 };
const RIGS=[];
function shade(hex,k){ const n=parseInt(hex.slice(1),16); let r=n>>16,g=(n>>8)&255,b=n&255; r=Math.round(r*k);g=Math.round(g*k);b=Math.round(b*k); return '#'+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1); }

function makeChar(parent, kind, opt){
  const A = kind==='arun';
  const P = A ? { skin:'#B97A50', hair:'#1E1916', shirt:'#3A7BD5', pants:'#2E3A57', shoe:'#3B3431', sole:'#F4EFE7' }
              : { skin:'#C98C66', hair:'#231B18', shirt:'#7A5FCB', pants:'#EADBC4', shoe:'#7A4E3A', sole:'#F4EFE7' };
  Object.assign(P, opt.pal||{});
  const skD=shade(P.skin,.86), shD=shade(P.shirt,.82), paD=shade(P.pants,.86), hoD=shade(P.shoe,.85);
  const root=grp(parent);
  const shadow=el('ellipse',{cx:0,cy:4,rx:74,ry:12,fill:'#4a3324',opacity:.14},root);
  const flip=grp(root);
  const shoeD='M-16,-12 Q-18,6 -6,7 L42,7 Q52,7 50,-4 Q46,-15 26,-17 L4,-19 Z';
  const sleeveFar = A?shD:shD;
  const farArm=add(flip,`<g><path class="up" fill="none" stroke="${skD}" stroke-width="25" stroke-linecap="round"/><path class="sl" fill="none" stroke="${sleeveFar}" stroke-width="33" stroke-linecap="round"/><path class="lo" fill="none" stroke="${A?skD:skD}" stroke-width="22" stroke-linecap="round"/><circle class="hd" r="14" fill="${skD}"/></g>`);
  const farLeg=add(flip,`<g><path class="lg" fill="none" stroke="${paD}" stroke-width="${A?38:32}" stroke-linecap="round" stroke-linejoin="round"/><g class="sh"><path d="${shoeD}" fill="${hoD}"/><path d="M-14,4 L46,4" stroke="${P.sole}" stroke-width="5" stroke-linecap="round" opacity=".8"/></g></g>`);
  const backPack = A ? add(flip,`<g class="bag" opacity="0"><rect x="-96" y="-165" width="58" height="120" rx="22" fill="#FF6B57"/><rect x="-90" y="-112" width="44" height="40" rx="12" fill="#E8513D"/><path d="M-60,-160 Q-30,-176 -10,-160" stroke="#C94434" stroke-width="8" fill="none"/></g>`) : null;
  const nearLeg=add(flip,`<g><path class="lg" fill="none" stroke="${P.pants}" stroke-width="${A?38:32}" stroke-linecap="round" stroke-linejoin="round"/><g class="sh"><path d="${shoeD}" fill="${P.shoe}"/><path d="M-14,4 L46,4" stroke="${P.sole}" stroke-width="5" stroke-linecap="round" opacity=".8"/></g></g>`);
  const torsoShape = A
    ? `<path d="M-48,10 C-53,-60 -56,-128 -50,-164 Q-44,-191 -14,-193 L18,-193 Q50,-191 55,-164 C60,-128 55,-60 50,10 Z" fill="${P.shirt}"/><path d="M-50,-2 L50,-2" stroke="${shD}" stroke-width="8" opacity=".6"/><path d="M6,-150 l12,-14 l12,14 l-12,14 z" fill="#FFC24B" opacity=".9"/><path d="M-16,-193 Q2,-176 22,-193" fill="none" stroke="${shD}" stroke-width="6"/>`
    : `<path d="M-50,78 C-56,0 -55,-120 -46,-164 Q-40,-191 -12,-193 L16,-193 Q46,-191 51,-164 C60,-120 62,0 60,78 Q5,88 -50,78Z" fill="${P.shirt}"/><path d="M-50,62 Q5,72 60,62" stroke="#FFC24B" stroke-width="9" fill="none"/><path d="M-12,-193 Q2,-168 18,-193" fill="none" stroke="#FFC24B" stroke-width="6"/><path d="M-40,-186 C-10,-150 30,-110 58,-60" stroke="#FF8A70" stroke-width="16" fill="none" opacity=".85" stroke-linecap="round"/>`;
  const hairBack = A
    ? `<path d="M-62,-6 C-70,-60 -30,-88 8,-86 C52,-86 74,-56 66,-18 L54,-36 C40,-52 10,-56 -14,-50 C-34,-44 -46,-28 -48,4 Z" fill="${P.hair}"/>`
    : `<path d="M-66,-4 C-76,-66 -28,-92 10,-88 C56,-86 76,-52 66,-8 L58,26 C40,40 -20,60 -56,96 C-72,60 -72,24 -66,-4Z" fill="${P.hair}"/><path d="M-58,40 C-80,80 -78,140 -60,190 C-50,200 -40,196 -42,180 C-56,130 -50,80 -40,52Z" fill="${P.hair}"/>`;
  const hairFront = A
    ? `<path d="M-60,-12 C-66,-58 -34,-86 6,-84 C46,-84 72,-60 66,-24 C58,-40 46,-44 36,-38 C32,-52 16,-58 4,-48 C-6,-58 -24,-56 -32,-44 C-42,-42 -50,-30 -52,-10 Z" fill="${P.hair}"/><path d="M-6,-84 l8,-14 l6,14 M18,-82 l10,-12 l2,14" fill="${P.hair}" stroke="${P.hair}" stroke-width="6" stroke-linejoin="round"/>`
    : `<path d="M-62,-8 C-64,-60 -28,-88 10,-86 C50,-84 72,-58 66,-22 C50,-46 24,-60 -6,-54 C-28,-50 -46,-32 -50,-2 Z" fill="${P.hair}"/>`;
  const extras = A ? `<path class="sweat" d="M-14,-58 q-9,14 0,18 q9,-4 0,-18z" fill="#7CC6EE" opacity="0"/>`
                   : `<circle cx="-30" cy="24" r="4.5" fill="#FFC24B"/><circle cx="31" cy="-30" r="3.4" fill="#E8513D"/>`;
  const torso=add(flip,`<g>${torsoShape}<rect x="-13" y="-214" width="26" height="32" rx="9" fill="${skD}"/>
    <g class="head">${hairBack}<circle r="64" fill="${P.skin}"/><ellipse cx="-31" cy="6" rx="11" ry="14" fill="${P.skin}"/><path d="M-33,0 q5,6 0,12" stroke="${skD}" stroke-width="3.5" fill="none"/>
      <ellipse cx="47" cy="21" rx="10" ry="5.5" fill="#FF6B57" opacity=".22"/>
      <g transform="translate(16,-2)"><g class="eye"><ellipse rx="${A?6.5:7}" ry="${A?9:10}" fill="${C.ink}"/><circle cx="1.8" cy="-3.2" r="2.3" fill="#fff"/></g></g>
      <g transform="translate(46,-2)"><g class="eye"><ellipse rx="${A?6.5:7}" ry="${A?9:10}" fill="${C.ink}"/><circle cx="1.8" cy="-3.2" r="2.3" fill="#fff"/></g>${A?'':'<path d="M6,-8 l7,-5" stroke="#231B18" stroke-width="3" stroke-linecap="round"/>'}</g>
      <path class="browF" d="M8,-23 L24,-25" stroke="${P.hair}" stroke-width="5.5" stroke-linecap="round"/>
      <path class="browN" d="M38,-25 L54,-23" stroke="${P.hair}" stroke-width="5.5" stroke-linecap="round"/>
      <path d="M58,4 Q69,13 58,20" stroke="${skD}" stroke-width="4" fill="none" stroke-linecap="round"/>
      <g transform="translate(37,35)">
        <path class="m m0" d="M-13,-1 Q0,9 13,-1" stroke="${C.ink}" stroke-width="5" fill="none" stroke-linecap="round"/>
        <path class="m m1" d="M-14,5 Q-7,-3 0,3 Q7,9 14,1" stroke="${C.ink}" stroke-width="5" fill="none" stroke-linecap="round"/>
        <ellipse class="m m2" rx="9" ry="12" fill="#5A2622"/>
        <path class="m m3" d="M-16,-3 L16,-3 Q14,17 0,17 Q-14,17 -16,-3Z" fill="#5A2622"/>
        <path class="m m4" d="M-13,2 Q3,10 16,-5" stroke="${C.ink}" stroke-width="5" fill="none" stroke-linecap="round"/>
        <path class="m m5" d="M-9,3 L11,1" stroke="${C.ink}" stroke-width="5" fill="none" stroke-linecap="round"/>
        <g class="m mt"><path class="mtp" d="M-14,-3 Q0,-5 14,-3 Q12,16 0,16 Q-12,16 -14,-3Z" fill="#5A2622"/><path d="M-11,-3 L11,-3 L10,1 L-10,1Z" fill="#fff"/></g>
        <path class="m m3t" d="M-14,-3 L14,-3 L13,2 L-13,2Z" fill="#fff"/>
      </g>
      ${hairFront}${extras}
    </g></g>`);
  const prop=grp(flip);
  const nearArm=add(flip,`<g><path class="up" fill="none" stroke="${P.skin}" stroke-width="25" stroke-linecap="round"/><path class="sl" fill="none" stroke="${P.shirt}" stroke-width="33" stroke-linecap="round"/><path class="lo" fill="none" stroke="${P.skin}" stroke-width="22" stroke-linecap="round"/><circle class="hd" r="14" fill="${P.skin}"/></g>`);
  const q=(e,s)=>e.querySelector(s);
  const head=q(torso,'.head');
  const rig={ kind, root, flip, shadow, plan:new Plan(opt.x, opt.f), ground:opt.ground, scale:opt.scale||1, prop, backPack,
    p:{ e:opt.e||0, talk:0, lean:0, tilt:0, sweat:0, bag:0,
        aN:{w:0,x:60,y:-420,sp:0}, aF:{w:0,x:60,y:-420,sp:0} },
    seed:opt.seed||0, onRender:null, hooks:[], sleeveLen: A?.5:1,
    els:{ farArm:{up:q(farArm,'.up'),sl:q(farArm,'.sl'),lo:q(farArm,'.lo'),hd:q(farArm,'.hd')},
          nearArm:{up:q(nearArm,'.up'),sl:q(nearArm,'.sl'),lo:q(nearArm,'.lo'),hd:q(nearArm,'.hd')},
          farLeg:{lg:q(farLeg,'.lg'),sh:q(farLeg,'.sh')}, nearLeg:{lg:q(nearLeg,'.lg'),sh:q(nearLeg,'.sh')},
          torso, head, eyes:[...head.querySelectorAll('.eye')], browF:q(head,'.browF'), browN:q(head,'.browN'),
          mouths:[...head.querySelectorAll('.m')], mtp:q(head,'.mtp'), sweat:q(head,'.sweat') } };
  RIGS.push(rig);
  return rig;
}

const LEG_A=118, LEG_B=113, ANK=16, STAND=ANK+.985*(LEG_A+LEG_B), LR=.997*(LEG_A+LEG_B), ARM1=90, ARM2=86;
const BROWS = [ [0,0,0], [-4,-16,16], [-11,-4,4], [-5,4,-4], [0,0,-10], [-3,2,-14] ];
const MOUTH = [ 'm0','m1','m2','m3','m4','m5' ];

function blinkAmt(T, seed){
  const P=3.1; const k=Math.floor((T+seed)/P); const off=((Math.sin(k*12.9898+seed*7.1)*43758.5453)%1+1)%1*2.0+.3;
  const tb=k*P-seed+off; const d=Math.abs(T-tb); return d<.08 ? 1-d/.08 : 0;
}

function renderRig(r, T){
  const s=r.plan.eval(T), s0=r.plan.eval(T-.06), sc=r.scale, f=s.f, p=r.p;
  r.root.setAttribute('transform',`translate(${s.hip.toFixed(2)},${r.ground})`);
  r.flip.setAttribute('transform',`scale(${(s.fv*sc).toFixed(4)},${sc})`);
  r.shadow.setAttribute('rx', 74*sc); r.shadow.setAttribute('ry', 12*sc);
  const fx={L:(s.L-s.hip)*f/sc, R:(s.R-s.hip)*f/sc};
  let md=0; for(const k of ['L','R']) if(s['lift'+k]<5) md=Math.max(md,Math.abs(fx[k]));
  const hipH=Math.min(STAND, ANK+Math.sqrt(Math.max(0,LR*LR-md*md)));
  const v=(s.hip-s0.hip)/.06*f/sc;
  const lean=clamp(v/420,-1,1)*5+p.lean;
  // legs
  const leg=(k,E)=>{ const lift=s['lift'+k]; const ax=fx[k], ay=-ANK-lift;
    const j=ik(0,-hipH,ax,ay,LEG_A,LEG_B,-1);
    E.lg.setAttribute('d',`M0,${(-hipH).toFixed(1)}L${j.jx.toFixed(1)},${j.jy.toFixed(1)}L${j.ex.toFixed(1)},${j.ey.toFixed(1)}`);
    let ang=0; if(s.swing&&s.swing.foot===k){ const u=s.swing.r; ang=Math.sin(Math.PI*u)*(22*(1-u)-16*u); }
    E.sh.setAttribute('transform',`translate(${j.ex.toFixed(1)},${(j.ey).toFixed(1)}) rotate(${ang.toFixed(1)})`);
  };
  leg('L',r.els.farLeg); leg('R',r.els.nearLeg);
  // torso + head
  const lr=lean*Math.PI/180;
  r.els.torso.setAttribute('transform',`translate(0,${(-hipH).toFixed(1)}) rotate(${lean.toFixed(2)})`);
  const hb = Math.sin(T*2.1+r.seed)*1.2;
  r.els.head.setAttribute('transform',`translate(6,${(-266+hb).toFixed(1)}) rotate(${p.tilt.toFixed(2)})`);
  if(r.backPack) r.backPack.setAttribute('transform',`translate(0,${(-hipH).toFixed(1)}) rotate(${lean.toFixed(2)})`), r.backPack.setAttribute('opacity',p.bag);
  const shx=Math.sin(lr)*172, shy=-hipH-Math.cos(lr)*172;
  const arm=(E,ov,swing,back)=>{
    const sx=shx-back, sy=shy;
    let th=clamp(swing,-.5,.5); const L=.93*(ARM1+ARM2);
    let hx=sx+Math.sin(th)*L, hy=sy+Math.cos(th)*L;
    if(ov.w>0){ let tx=ov.x, ty=ov.y; if(ov.sp===1){ tx=(ov.x-s.hip)/(f*sc); ty=(ov.y-r.ground)/sc; } hx=lerp(hx,tx,ov.w); hy=lerp(hy,ty,ov.w); }
    const j=ik(sx,sy,hx,hy,ARM1,ARM2,1);
    E.up.setAttribute('d',`M${sx.toFixed(1)},${sy.toFixed(1)}L${j.jx.toFixed(1)},${j.jy.toFixed(1)}`);
    const sl=r.sleeveLen; E.sl.setAttribute('d',`M${sx.toFixed(1)},${sy.toFixed(1)}L${lerp(sx,j.jx,sl).toFixed(1)},${lerp(sy,j.jy,sl).toFixed(1)}`);
    E.lo.setAttribute('d',`M${j.jx.toFixed(1)},${j.jy.toFixed(1)}L${j.ex.toFixed(1)},${j.ey.toFixed(1)}`);
    E.hd.setAttribute('cx',j.ex.toFixed(1)); E.hd.setAttribute('cy',j.ey.toFixed(1));
    return {x:j.ex,y:j.ey};
  };
  const k=.0046;
  const hF=arm(r.els.farArm,p.aF,k*fx.R,6), hN=arm(r.els.nearArm,p.aN,k*fx.L,0);
  // face
  const e=Math.round(p.e)||0, br=BROWS[e];
  r.els.browF.setAttribute('transform',`translate(0,${br[0]}) rotate(${br[1]},16,-24)`);
  r.els.browN.setAttribute('transform',`translate(0,${br[0]}) rotate(${br[2]},46,-24)`);
  const talking=p.talk>.5||isTalking(r,T); const showM = talking ? 'mt' : MOUTH[e];
  for(const m of r.els.mouths){ const on=m.classList.contains(showM) || (!talking && e===3 && m.classList.contains('m3t')); m.style.display=on?'':'none'; }
  if(talking){ const o=.35+.65*Math.abs(Math.sin(T*10.5+r.seed)); r.els.mouths.find(m=>m.classList.contains('mt')).setAttribute('transform',`scale(1,${o.toFixed(2)})`); }
  const b=blinkAmt(T,r.seed); const ey=1-.9*b*(e===2?.6:1);
  for(const eye of r.els.eyes) eye.setAttribute('transform',`scale(1,${ey.toFixed(2)})`);
  if(r.els.sweat) r.els.sweat.setAttribute('opacity',p.sweat*(.75+.25*Math.sin(T*6)));
  const toW=(pt)=>({x:s.hip+pt.x*s.fv*sc, y:r.ground+pt.y*sc});
  if(r.onRender) r.onRender({hN,hF,toW,s,T});
  for(const h of r.hooks) h({hN,hF,toW,s,T});
}

/* ------------------------------------------------------------------ */
/*  Shared bits                                                        */
/* ------------------------------------------------------------------ */
function plateSVG(rx, label, lc, opts){
  opts=opts||{}; const ry=rx*.19, th=rx*.1;
  return `<g><ellipse cx="0" cy="${th}" rx="${rx}" ry="${ry}" fill="#8d97a2"/><rect x="${-rx}" y="0" width="${2*rx}" height="${th}" fill="url(#steel)"/>
    <ellipse rx="${rx}" ry="${ry}" fill="url(#steel)"/><ellipse rx="${rx*.8}" ry="${ry*.72}" fill="url(#steelIn)" stroke="#aab3bc" stroke-width="2"/>
    <path d="M${-rx*.62},${-ry*.42} Q0,${-ry*.95} ${rx*.55},${-ry*.5}" stroke="#fff" stroke-width="${Math.max(3,rx*.03)}" fill="none" opacity=".85" stroke-linecap="round"/>
    ${label?`<rect x="${-rx*.18}" y="${th*.05}" width="${rx*.36}" height="${th*.9+ry*.2}" rx="6" fill="${lc}" opacity="0"/><text x="0" y="${th+ry*.95}" text-anchor="middle" font-family="Poppins" font-weight="800" font-size="${rx*.3}" fill="${lc}">${label}</text>`:''}
  </g>`;
}
function textW(str,font){ const c=textW.c||(textW.c=document.createElement('canvas').getContext('2d')); c.font=font; return c.measureText(str).width; }
