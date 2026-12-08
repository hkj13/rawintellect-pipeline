// The first 3 to 5 seconds: the Tanglish hook as big on-screen text, a different motion per reel.
import React from 'react';
import {AbsoluteFill, Img, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, F, Meta, Seg, Sfx, ease, pop} from './kit';

const isHi = (w: string, hi: string[] = []) => hi.some((h) => w.toLowerCase().replace(/[^\w]/g, '').startsWith(h.toLowerCase()));

const Word: React.FC<{w: string; hi: boolean; style?: React.CSSProperties}> = ({w, hi, style}) => (
  <span
    style={{
      display: 'inline-block',
      fontFamily: F.head,
      fontWeight: 900,
      color: hi ? C.orange : C.white,
      textShadow: hi ? `0 0 40px ${C.glow}` : '0 10px 40px rgba(0,0,0,0.6)',
      ...style,
    }}
  >
    {w}
  </span>
);

const box: React.CSSProperties = {
  position: 'absolute',
  top: 430,
  left: 80,
  right: 80,
  height: 820,
  display: 'flex',
  flexWrap: 'wrap',
  alignContent: 'center',
  justifyContent: 'center',
  gap: '4px 26px',
  textAlign: 'center',
};

const fontFor = (text: string) => (text.length > 55 ? 92 : text.length > 40 ? 104 : 118);

export const Hook: React.FC<{meta: Meta; seg: Seg}> = ({meta, seg}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const words = meta.hook.split(' ');
  const size = fontFor(meta.hook);
  const dur = seg.to - seg.from;
  const out = ease(frame, dur - 8, dur, 1, 0);
  const s = meta.hookStyle;

  // Slam: words land one by one with a camera shake.
  if (s === 'slam') {
    const step = 5;
    const shake = (n: number) => {
      const p = frame - n * step;
      return p >= 0 && p < 6 ? (random(`s${frame}`) - 0.5) * 22 * (1 - p / 6) : 0;
    };
    const sh = words.reduce((a, _, i) => a + shake(i), 0);
    return (
      <AbsoluteFill style={{opacity: out, transform: `translate(${sh}px, ${sh * 0.6}px)`}}>
        <div style={box}>
          {words.map((w, i) => {
            const p = pop(frame, fps, i * step, {damping: 11, stiffness: 260});
            return <Word key={i} w={w} hi={isHi(w, meta.hookHi)} style={{fontSize: size, opacity: p > 0.02 ? 1 : 0, transform: `scale(${interpolate(p, [0, 1], [2.4, 1])})`}} />;
          })}
        </div>
        <Sfx name="impact" from={0} vol={0.55} />
        {words.slice(1).map((_, i) => <Sfx key={i} name="swish" from={(i + 1) * step} vol={0.18} rate={1 + i * 0.05} />)}
      </AbsoluteFill>
    );
  }

  // Type: typewriter with a blinking orange cursor, then an underline swipe.
  if (s === 'type') {
    const cps = 1.6; // characters per frame
    const shown = Math.min(meta.hook.length, Math.floor(frame * cps));
    const txt = meta.hook.slice(0, shown);
    const done = shown >= meta.hook.length;
    const doneAt = Math.ceil(meta.hook.length / cps);
    const ul = ease(frame, doneAt + 4, doneAt + 14);
    return (
      <AbsoluteFill style={{opacity: out}}>
        <div style={{...box, justifyContent: 'flex-start', textAlign: 'left', left: 90}}>
          <div style={{fontFamily: F.head, fontWeight: 900, fontSize: size, color: C.white, lineHeight: 1.12}}>
            {txt.split(' ').map((w, i) => (
              <span key={i} style={{color: isHi(w, meta.hookHi) ? C.orange : C.white}}>{w} </span>
            ))}
            <span style={{display: 'inline-block', width: 14, height: size * 0.9, background: C.orange, verticalAlign: 'middle', opacity: done && Math.floor(frame / 8) % 2 ? 0 : 1}} />
          </div>
          <div style={{marginTop: 30, height: 14, width: `${ul * 70}%`, background: C.orange, borderRadius: 8}} />
        </div>
        {Array.from({length: Math.ceil(doneAt / 3)}).map((_, i) => <Sfx key={i} name={`key${i % 3}`} from={i * 3} vol={0.22} />)}
        <Sfx name="whoosh" from={doneAt + 3} vol={0.3} />
      </AbsoluteFill>
    );
  }

  // Glitch: RGB-split slices that settle into clean text.
  if (s === 'glitch') {
    const settle = ease(frame, 0, 20, 1, 0);
    const burst = frame % 22 < 3 && frame > 20 ? 0.4 : 0;
    const g = Math.max(settle, burst);
    const layer = (color: string, dx: number, clip: string) => (
      <div style={{...box, color, mixBlendMode: 'screen', transform: `translateX(${dx}px)`, clipPath: clip}}>
        {words.map((w, i) => <Word key={i} w={w} hi={false} style={{fontSize: size, color, textShadow: 'none'}} />)}
      </div>
    );
    const r = random(`g${Math.floor(frame / 2)}`);
    return (
      <AbsoluteFill style={{opacity: out}}>
        {g > 0.02 && layer('#ff2a2a', 18 * g * (r - 0.3), `inset(${r * 60}% 0 ${(1 - r) * 20}% 0)`)}
        {g > 0.02 && layer('#2af0ff', -16 * g, `inset(${(1 - r) * 30}% 0 ${r * 40}% 0)`)}
        <div style={{...box, opacity: 1 - g * 0.5}}>
          {words.map((w, i) => <Word key={i} w={w} hi={isHi(w, meta.hookHi)} style={{fontSize: size}} />)}
        </div>
        <Sfx name="glitch" from={0} vol={0.45} />
        <Sfx name="glitch" from={22} vol={0.25} rate={1.3} />
        <Sfx name="boom_soft" from={4} vol={0.5} />
      </AbsoluteFill>
    );
  }

  // Rise: lines rise out of a mask with a big outlined "12th" behind.
  if (s === 'rise') {
    const lines: string[][] = [];
    let cur: string[] = [];
    words.forEach((w) => {
      cur.push(w);
      if (cur.join(' ').length > 14) {
        lines.push(cur);
        cur = [];
      }
    });
    if (cur.length) lines.push(cur);
    const bigS = pop(frame, fps, 0, {damping: 20, stiffness: 80});
    return (
      <AbsoluteFill style={{opacity: out}}>
        <div style={{position: 'absolute', top: 330, width: '100%', textAlign: 'center', fontFamily: F.head, fontWeight: 900, fontSize: 400, color: 'transparent', WebkitTextStroke: `4px rgba(251,70,37,${0.5 * bigS})`, transform: `scale(${0.8 + 0.2 * bigS})`}}>12th</div>
        <div style={{...box, flexDirection: 'column', flexWrap: 'nowrap', gap: 0}}>
          {lines.map((ln, i) => {
            const p = pop(frame, fps, 4 + i * 4, {damping: 16, stiffness: 160});
            return (
              <div key={i} style={{overflow: 'hidden', paddingBottom: 6}}>
                <div style={{transform: `translateY(${(1 - p) * 130}%)`}}>
                  {ln.map((w, j) => <Word key={j} w={w + ' '} hi={isHi(w, meta.hookHi)} style={{fontSize: size * 0.95, whiteSpace: 'pre'}} />)}
                </div>
              </div>
            );
          })}
        </div>
        <Sfx name="whoosh_low" from={2} vol={0.45} />
        {lines.map((_, i) => <Sfx key={i} name="pop" from={6 + i * 4} vol={0.18} rate={1 + i * 0.12} />)}
      </AbsoluteFill>
    );
  }

  // Timer: a countdown ring from 6 behind the text.
  if (s === 'timer') {
    const secs = Math.max(0, 6 - Math.floor(frame / fps));
    const prog = (frame % fps) / fps;
    const R = 330;
    const circ = 2 * Math.PI * R;
    const p = pop(frame, fps, 0);
    return (
      <AbsoluteFill style={{opacity: out}}>
        <svg width={1080} height={900} style={{position: 'absolute', top: 260}}>
          <circle cx={540} cy={450} r={R} stroke="rgba(255,255,255,0.08)" strokeWidth={26} fill="none" />
          <circle cx={540} cy={450} r={R} stroke={C.orange} strokeWidth={26} fill="none" strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={circ * prog} transform="rotate(-90 540 450)" style={{filter: `drop-shadow(0 0 18px ${C.glow})`}} />
        </svg>
        <div style={{position: 'absolute', top: 400, width: '100%', textAlign: 'center', fontFamily: F.head, fontWeight: 900, fontSize: 460, color: 'rgba(255,255,255,0.08)', transform: `scale(${p})`}}>{secs}</div>
        <div style={{...box, top: 470, height: 760}}>
          {words.map((w, i) => {
            const q = pop(frame, fps, 3 + i * 2);
            return <Word key={i} w={w} hi={isHi(w, meta.hookHi)} style={{fontSize: size * 0.9, opacity: q, transform: `translateY(${(1 - q) * 30}px)`}} />;
          })}
        </div>
        {Array.from({length: Math.ceil(dur / fps) + 1}).map((_, i) => <Sfx key={i} name="tick" from={i * fps} vol={0.45} />)}
        <Sfx name="riser" from={Math.max(0, dur - 40)} vol={0.25} />
      </AbsoluteFill>
    );
  }

  // Scan: letters decode from random glyphs while a radar sweeps.
  if (s === 'scan') {
    const glyphs = '01#%&*<>/AI=+';
    return (
      <AbsoluteFill style={{opacity: out}}>
        <div style={box}>
          {words.map((w, i) => {
            const startF = i * 3;
            return (
              <Word
                key={i}
                hi={isHi(w, meta.hookHi)}
                style={{fontSize: size}}
                w={w
                  .split('')
                  .map((ch, k) => (frame > startF + 6 + k * 1.2 ? ch : frame > startF ? glyphs[Math.floor(random(`${i}${k}${frame}`) * glyphs.length)] : ' '))
                  .join('')}
              />
            );
          })}
        </div>
        <Sfx name="zap" from={0} vol={0.35} />
        <Sfx name="counter" from={2} vol={0.18} rate={1.6} />
        <Sfx name="click" from={28} vol={0.4} />
      </AbsoluteFill>
    );
  }

  // Bubbles: the hook arrives as chat messages after a typing indicator.
  if (s === 'bubbles') {
    const parts = meta.hook.split('? ').map((p, i, a) => (i < a.length - 1 ? p + '?' : p));
    const typing = frame < 12;
    return (
      <AbsoluteFill style={{opacity: out}}>
        <div style={{position: 'absolute', top: 470, left: 90, right: 90, display: 'flex', flexDirection: 'column', gap: 40}}>
          {typing && (
            <div style={{alignSelf: 'flex-start', background: C.card, borderRadius: 40, padding: '30px 40px', display: 'flex', gap: 14}}>
              {[0, 1, 2].map((i) => <div key={i} style={{width: 22, height: 22, borderRadius: 11, background: C.dim, transform: `translateY(${Math.sin(frame / 3 + i) * 6}px)`}} />)}
            </div>
          )}
          {!typing &&
            parts.map((p, i) => {
              const q = pop(frame, fps, 12 + i * 14, {damping: 12, stiffness: 200});
              const mine = i % 2 === 1;
              return (
                <div key={i} style={{alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: 820, transform: `scale(${q})`, transformOrigin: mine ? 'right bottom' : 'left bottom', background: mine ? C.orange : '#262626', borderRadius: mine ? '48px 48px 12px 48px' : '48px 48px 48px 12px', padding: '34px 44px', fontFamily: F.head, fontWeight: 900, fontSize: 80, lineHeight: 1.1, color: C.white}}>
                  {p}
                </div>
              );
            })}
        </div>
        <Sfx name="pop" from={12} vol={0.4} />
        <Sfx name="pop2" from={26} vol={0.4} />
      </AbsoluteFill>
    );
  }

  // Logo: the brand builds itself, the hook question sits above it.
  if (s === 'logo') {
    const q = pop(frame, fps, 0);
    const draw = ease(frame, 18, 42);
    const chev = pop(frame, fps, 38, {damping: 12, stiffness: 140});
    const word = ease(frame, 46, 62);
    const [question, brand] = meta.hook.split('? ');
    return (
      <AbsoluteFill style={{opacity: out}}>
        <div style={{position: 'absolute', top: 340, left: 80, right: 80, textAlign: 'center', fontFamily: F.head, fontWeight: 900, fontSize: 88, color: C.white, opacity: q, transform: `translateY(${(1 - q) * 40}px)`}}>
          {question}?
        </div>
        <div style={{position: 'absolute', top: 640, left: 0, right: 0, height: 430, transform: 'scale(0.85)'}}>
          <div style={{position: 'absolute', left: 540 - 395, width: 790, height: 430}}>
            <Img src={staticFile('dnz-brand/mark-dn-white.png')} style={{position: 'absolute', width: 790, clipPath: `inset(0 ${(1 - draw) * 100}% 0 0)`}} />
            <Img src={staticFile('dnz-brand/mark-chevron.png')} style={{position: 'absolute', width: 790, opacity: chev > 0.02 ? 1 : 0, transform: `translateX(${(1 - chev) * -500}px)`}} />
          </div>
        </div>
        <div style={{position: 'absolute', top: 1060, width: '100%', display: 'flex', justifyContent: 'center', clipPath: `inset(0 ${(1 - word) * 100}% 0 0)`}}>
          <Img src={staticFile('dnz-brand/wordmark-white.png')} style={{width: 790}} />
        </div>
        {brand && <div style={{display: 'none'}}>{brand}</div>}
        <Sfx name="whoosh_low" from={16} vol={0.35} />
        <Sfx name="whip" from={38} vol={0.5} />
        <Sfx name="impact" from={42} vol={0.5} />
        <Sfx name="shimmer" from={48} vol={0.35} />
      </AbsoluteFill>
    );
  }
  return null;
};
