// The opening hook: the spoken English line as large kinetic subtitles, each word landing
// exactly when it is said. The entrance style differs per reel; the words always match the voice.
import React from 'react';
import {AbsoluteFill, Img, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Word as W} from '../types';
import {C, F, Meta, Seg, Sfx, ease} from './kit';

const clean = (s: string) => s.replace(/[^\w'+]/g, '').toLowerCase();

export const Hook: React.FC<{meta: Meta; seg: Seg}> = ({meta, seg}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const words: (W & {hi: boolean})[] = seg.lines.flatMap((l) => l.words.map((w) => ({...w, hi: l.emphasis.some((e) => clean(e) === clean(w.word))})));
  const n = words.reduce((a, w) => a + w.word.length + 1, 0);
  const size = n > 70 ? 84 : n > 48 ? 96 : 112;
  const dur = seg.to - seg.from;
  const out = interpolate(frame, [dur - 12, dur], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const s = meta.hookStyle;
  const startF = (w: W) => Math.round(w.start * fps) - 2;

  const style = (w: W, i: number): React.CSSProperties => {
    const p = spring({frame: frame - startF(w), fps, config: {damping: 200, stiffness: 120}, durationInFrames: 10});
    const seen = frame >= startF(w);
    const base: React.CSSProperties = {opacity: seen ? Math.min(1, p * 1.4) : 0.0};
    if (s === 'slam') return {...base, transform: `scale(${interpolate(p, [0, 1], [1.35, 1])})`, filter: `blur(${(1 - p) * 8}px)`};
    if (s === 'type') return {...base, transform: `translateY(${(1 - p) * 18}px)`};
    if (s === 'glitch') {
      const g = seen && frame - startF(w) < 4 ? (random(`${i}${frame}`) - 0.5) * 16 : 0;
      return {...base, transform: `translateX(${g}px)`, textShadow: g ? `${g}px 0 #2af0ff, ${-g}px 0 #ff2a2a` : '0 6px 30px rgba(0,0,0,0.85)'};
    }
    if (s === 'rise') return {...base, transform: `translateY(${(1 - p) * 60}px)`, clipPath: `inset(0 0 ${(1 - p) * 100}% 0)`};
    if (s === 'scan') return {...base, letterSpacing: interpolate(p, [0, 1], [18, 0]), filter: `blur(${(1 - p) * 6}px)`};
    if (s === 'bubbles') return {...base, transform: `scale(${interpolate(p, [0, 1], [0.7, 1])})`};
    if (s === 'timer') return {...base, transform: `translateX(${(1 - p) * -40}px)`};
    return {...base, transform: `translateY(${(1 - p) * 30}px)`, filter: `blur(${(1 - p) * 10}px)`};
  };

  // A quiet supporting element behind the words, different per reel.
  let accent: React.ReactNode = null;
  if (s === 'timer') {
    const R = 360;
    const circ = 2 * Math.PI * R;
    const prog = Math.min(1, frame / (6 * fps));
    accent = (
      <svg width={1080} height={1000} style={{position: 'absolute', top: 360, opacity: 0.55}}>
        <circle cx={540} cy={500} r={R} stroke="rgba(255,255,255,0.08)" strokeWidth={18} fill="none" />
        <circle cx={540} cy={500} r={R} stroke={C.orange} strokeWidth={18} fill="none" strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={circ * prog} transform="rotate(-90 540 500)" />
      </svg>
    );
  } else if (s === 'logo') {
    const q = ease(frame, 4, 30);
    accent = (
      <div style={{position: 'absolute', top: 470, width: '100%', display: 'flex', justifyContent: 'center', opacity: 0.16 * q, transform: `scale(${1.15 - 0.15 * q})`}}>
        <Img src={staticFile('dnz-brand/mark-dn-white.png')} style={{width: 900}} />
      </div>
    );
  } else {
    const line = ease(frame, 2, 22);
    accent = <div style={{position: 'absolute', top: 640, left: 90, width: 160 * line, height: 10, borderRadius: 5, background: C.orange}} />;
  }

  return (
    <AbsoluteFill style={{opacity: out}}>
      {accent}
      <div style={{position: 'absolute', top: 690, left: 90, right: 150, display: 'flex', flexWrap: 'wrap', gap: '0 24px', alignContent: 'flex-start'}}>
        {words.map((w, i) => (
          <span
            key={i}
            style={{
              display: 'inline-block',
              fontFamily: F.head,
              fontWeight: 900,
              fontSize: size,
              lineHeight: 1.12,
              color: w.hi ? C.orange : C.white,
              textShadow: '0 6px 30px rgba(0,0,0,0.85)',
              ...style(w, i),
            }}
          >
            {w.word}
          </span>
        ))}
      </div>
      <Sfx name={({slam: 'boom_soft', type: 'whoosh', glitch: 'glitch', rise: 'whoosh_low', timer: 'tick', scan: 'shimmer', bubbles: 'pop', logo: 'shimmer'} as Record<string, string>)[s] ?? 'whoosh'} from={0} vol={0.3} />
    </AbsoluteFill>
  );
};
