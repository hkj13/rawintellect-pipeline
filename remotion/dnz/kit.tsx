// Shared brand kit for DatanerdzAI reels: palette from the logo, fonts, small helpers.
import '@fontsource/montserrat/500.css';
import '@fontsource/montserrat/700.css';
import '@fontsource/montserrat/800.css';
import '@fontsource/montserrat/900.css';
import React from 'react';
import {Audio, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {Line} from '../types';

export const C = {
  bg: '#141414',
  bg2: '#1C1C1C',
  card: '#1F1F1F',
  line: '#2C2C2C',
  orange: '#FB4625',
  orange2: '#FF6A45',
  white: '#FFFFFF',
  dim: 'rgba(255,255,255,0.55)',
  glow: 'rgba(251,70,37,0.45)',
};

export const F = {
  head: 'Montserrat',
};

export type Meta = {
  hook: string;
  hookHi?: string[];
  hookStyle: string;
  music: string;
  outro: string;
  cover: string;
  bg: string;
  tag?: string;
  date?: string;
};

export type Seg = {type: string; data: any; from: number; to: number; lines: Line[]};

// Frames since an absolute time (seconds) inside a Sequence that starts at segFrom.
export const useLocal = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return {frame, fps};
};

export const at = (sec: number, segFrom: number, fps: number) => Math.round(sec * fps) - segFrom;

// Global pacing: every spring and eased move runs SLOW times longer than its nominal length,
// and springs never overshoot much, so motion reads as calm and deliberate.
export const SLOW = 1.6;
export const pop = (frame: number, fps: number, delay = 0, cfg: {damping?: number; stiffness?: number} = {damping: 13, stiffness: 180}) =>
  spring({frame: (frame - delay) / SLOW, fps, config: {damping: Math.max(cfg.damping ?? 13, 18), stiffness: Math.min(cfg.stiffness ?? 180, 150), mass: 1}});

export const ease = (frame: number, a: number, b: number, from = 0, to = 1, e = Easing.inOut(Easing.cubic)) =>
  interpolate(frame, [a, a + Math.max(1, (b - a) * SLOW)], [from, to], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: e});

// A sound effect that starts `from` frames into the current sequence.
export const Sfx: React.FC<{name: string; from: number; vol?: number; rate?: number}> = ({name, from, vol = 0.5, rate = 1}) =>
  from < 0 ? null : (
    <Sequence from={from} durationInFrames={90} layout="none">
      <Audio src={staticFile(`dnz-sfx/${name}.wav`)} volume={vol} playbackRate={rate} />
    </Sequence>
  );

export const Logo: React.FC<{height: number; mark?: boolean; word?: boolean; gap?: number; style?: React.CSSProperties}> = ({
  height,
  mark = true,
  word = true,
  gap = 16,
  style,
}) => (
  <div style={{display: 'flex', alignItems: 'center', gap, ...style}}>
    {mark && (
      <div style={{position: 'relative', height, width: height * (1560 / 850)}}>
        <Img src={staticFile('dnz-brand/mark-dn-white.png')} style={{position: 'absolute', height, left: 0}} />
        <Img src={staticFile('dnz-brand/mark-chevron.png')} style={{position: 'absolute', height, left: 0}} />
      </div>
    )}
    {word && <Img src={staticFile('dnz-brand/wordmark-white.png')} style={{height: height * 0.42}} />}
  </div>
);

export const Kicker: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
  <div
    style={{
      fontFamily: F.head,
      fontWeight: 800,
      fontSize: 34,
      letterSpacing: 6,
      textTransform: 'uppercase',
      color: C.orange,
      ...style,
    }}
  >
    {children}
  </div>
);

export const Card: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
  <div
    style={{
      background: 'linear-gradient(160deg, #232323 0%, #1A1A1A 100%)',
      border: `2px solid ${C.line}`,
      borderRadius: 32,
      boxShadow: '0 30px 80px rgba(0,0,0,0.55)',
      ...style,
    }}
  >
    {children}
  </div>
);

// Which line of the segment is current (by index within seg.lines).
export const currentLine = (seg: Seg, frame: number, fps: number) => {
  const t = (frame + seg.from) / fps;
  let idx = 0;
  seg.lines.forEach((l, i) => {
    if (t >= l.start - 0.05) idx = i;
  });
  return idx;
};

// Time (sec) at which a word containing `needle` is spoken in this segment, or the line start.
export const wordTime = (line: Line, needle: string) => {
  const w = line.words.find((x) => x.word.toLowerCase().replace(/[^a-z0-9]/g, '').startsWith(needle.toLowerCase().replace(/[^a-z0-9]/g, '')));
  return w ? w.start : line.start;
};
