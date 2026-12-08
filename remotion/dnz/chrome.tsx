// Backgrounds, captions, logo bug and scene transitions for DatanerdzAI reels.
import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {Line, Word} from '../types';
import {C, F, Logo} from './kit';

// ---------- backgrounds: one per reel, all on the logo's near-black ----------
export const Background: React.FC<{kind: string}> = ({kind}) => {
  const frame = useCurrentFrame();
  const drift = frame * 0.6;
  const glowX = 50 + 18 * Math.sin(frame / 90);
  const glowY = 38 + 10 * Math.cos(frame / 110);
  const base = (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at ${glowX}% ${glowY}%, rgba(251,70,37,0.20) 0%, rgba(251,70,37,0.0) 45%), ${C.bg}`,
      }}
    />
  );
  let layer: React.ReactNode = null;
  if (kind === 'grid' || kind === 'grid2') {
    const size = kind === 'grid' ? 90 : 60;
    layer = (
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(rgba(255,255,255,0.05) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,0.05) 2px, transparent 2px)`,
          backgroundSize: `${size}px ${size}px`,
          backgroundPosition: kind === 'grid' ? `0 ${drift}px` : `${drift * 0.5}px 0`,
          maskImage: 'radial-gradient(ellipse at 50% 45%, black 20%, transparent 75%)',
        }}
      />
    );
  } else if (kind === 'lines') {
    layer = (
      <AbsoluteFill
        style={{
          backgroundImage: 'repeating-linear-gradient(-35deg, rgba(255,255,255,0.045) 0 3px, transparent 3px 70px)',
          backgroundPosition: `${drift}px 0`,
          maskImage: 'linear-gradient(180deg, transparent, black 30%, black 70%, transparent)',
        }}
      />
    );
  } else if (kind === 'dots') {
    layer = (
      <AbsoluteFill
        style={{
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.12) 2.5px, transparent 3px)',
          backgroundSize: '48px 48px',
          backgroundPosition: `0 ${-drift * 0.4}px`,
          maskImage: 'radial-gradient(ellipse at 50% 40%, black 10%, transparent 70%)',
        }}
      />
    );
  } else if (kind === 'radar') {
    layer = (
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              top: 760 - i * 170,
              width: i * 340,
              height: i * 340,
              borderRadius: '50%',
              border: '2px solid rgba(255,255,255,0.05)',
            }}
          />
        ))}
        <div
          style={{
            position: 'absolute',
            top: 760 - 850,
            width: 1700,
            height: 1700,
            borderRadius: '50%',
            background: `conic-gradient(from ${frame * 3}deg, rgba(251,70,37,0.16), transparent 60deg)`,
          }}
        />
      </AbsoluteFill>
    );
  } else if (kind === 'noise') {
    layer = (
      <AbsoluteFill>
        <div
          style={{
            position: 'absolute',
            left: -200 + 120 * Math.sin(frame / 50),
            top: 1100,
            width: 900,
            height: 900,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(255,255,255,0.06), transparent 65%)',
          }}
        />
        <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,0.35), transparent 30%, transparent 70%, rgba(0,0,0,0.5))'}} />
      </AbsoluteFill>
    );
  } else if (kind === 'soft') {
    layer = (
      <AbsoluteFill>
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: 540 + 380 * Math.sin(frame / (70 + i * 20) + i * 2) - 350,
              top: 900 + 500 * Math.cos(frame / (90 + i * 15) + i) - 350,
              width: 700,
              height: 700,
              borderRadius: '50%',
              background: `radial-gradient(circle, ${i === 1 ? 'rgba(255,255,255,0.05)' : 'rgba(251,70,37,0.10)'}, transparent 65%)`,
            }}
          />
        ))}
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill>
      {base}
      {layer}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(0,0,0,0.6) 100%)'}} />
    </AbsoluteFill>
  );
};

// ---------- logo bug and series tag ----------
export const Bug: React.FC<{tag?: string; hidden: number}> = ({tag, hidden}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const enter = spring({frame: frame - 6, fps, config: {damping: 16}});
  return (
    <>
    <div style={{position: 'absolute', top: 0, left: 0, right: 0, height: 320, background: 'linear-gradient(180deg, rgba(10,10,10,0.7), transparent)', opacity: 1 - hidden}} />
    <div style={{position: 'absolute', top: 150, left: 64, right: 64, display: 'flex', justifyContent: 'space-between', alignItems: 'center', opacity: enter * (1 - hidden)}}>
      <div style={{transform: `translateX(${(1 - enter) * -40}px)`}}>
        <Logo height={50} gap={14} />
      </div>
      {tag && (
        <div
          style={{
            fontFamily: F.head,
            fontWeight: 800,
            fontSize: 24,
            letterSpacing: 3,
            color: C.white,
            padding: '10px 20px',
            borderRadius: 999,
            border: `2px solid ${C.orange}`,
            background: 'rgba(251,70,37,0.12)',
            transform: `translateX(${(1 - enter) * 40}px)`,
            textTransform: 'uppercase',
          }}
        >
          {tag}
        </div>
      )}
    </div>
    </>
  );
};

// ---------- captions: up to 4 words, spoken word in an orange pill ----------
type Chunk = {words: Word[]; emphasis: string[]; start: number; end: number};
const toChunks = (lines: Line[]): Chunk[] => {
  const chunks: Chunk[] = [];
  for (const line of lines) {
    let cur: Word[] = [];
    line.words.forEach((w, i) => {
      cur.push(w);
      const last = i === line.words.length - 1;
      if (cur.length === 4 || /[,.!?:]$/.test(w.word) || last) {
        chunks.push({words: cur, emphasis: line.emphasis, start: cur[0].start, end: cur.at(-1)!.end});
        cur = [];
      }
    });
  }
  return chunks;
};
const clean = (s: string) => s.replace(/[^\w'+]/g, '').toLowerCase();

export const Captions: React.FC<{lines: Line[]; top: number; small?: boolean}> = ({lines, top, small}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const chunks = toChunks(lines);
  const chunk = chunks.find((c, i) => t >= c.start - 0.03 && t < (chunks[i + 1]?.start ?? c.end + 0.4));
  if (!chunk) return null;
  const enter = spring({frame: frame - Math.round(chunk.start * fps), fps, config: {damping: 14, stiffness: 260}});
  const size = small ? 50 : 66;
  return (
    <div
      style={{
        position: 'absolute',
        top,
        left: 70,
        right: 130,
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: '6px 14px',
        transform: `translateY(${(1 - enter) * 24}px)`,
        opacity: enter,
      }}
    >
      {chunk.words.map((w, i) => {
        const nextStart = chunk.words[i + 1]?.start ?? w.end + 0.3;
        const active = t >= w.start && t < nextStart;
        const strong = chunk.emphasis.some((e) => clean(e) === clean(w.word));
        return (
          <span
            key={i}
            style={{
              fontFamily: F.head,
              fontWeight: 900,
              fontSize: size,
              lineHeight: 1.15,
              padding: '2px 14px 6px',
              borderRadius: 14,
              color: active ? C.white : strong ? C.orange : C.white,
              background: active ? C.orange : 'rgba(0,0,0,0.0)',
              textShadow: active ? 'none' : '0 4px 18px rgba(0,0,0,0.95)',
              transform: `scale(${active ? 1.06 : 1})`,
              textTransform: 'uppercase',
            }}
          >
            {w.word}
          </span>
        );
      })}
    </div>
  );
};

// ---------- transitions between scenes: one kind per reel ----------
export const Transition: React.FC<{kind: string; at: number}> = ({kind, at}) => {
  const frame = useCurrentFrame();
  const p = frame - at; // frames relative to the cut
  if (p < -14 || p > 16) return null;
  if (kind === 'whip') {
    const x = interpolate(p, [-8, 0, 10], [1200, 0, -1200], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
    return <AbsoluteFill style={{background: `linear-gradient(90deg, transparent, rgba(251,70,37,0.85) 45%, rgba(20,20,20,0.95) 55%, transparent)`, transform: `translateX(${x}px) skewX(-15deg)`, width: 1600, left: -260}} />;
  }
  if (kind === 'push') {
    const y = interpolate(p, [-8, 0, 10], [1920, 0, -1920], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
    return <AbsoluteFill style={{background: C.bg2, borderTop: `8px solid ${C.orange}`, borderBottom: `8px solid ${C.orange}`, height: 700, top: 610, transform: `translateY(${y}px)`}} />;
  }
  if (kind === 'blur') {
    const o = interpolate(Math.abs(p), [0, 14], [0.6, 0], {extrapolateRight: 'clamp'});
    return <AbsoluteFill style={{backdropFilter: `blur(${o * 30}px)`, background: `rgba(20,20,20,${o * 0.5})`}} />;
  }
  if (kind === 'iris') {
    const r = interpolate(p, [-14, 0, 16], [0, 1300, 1300], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
    const o = interpolate(p, [0, 16], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
    return <AbsoluteFill style={{background: `radial-gradient(circle at 50% 50%, rgba(251,70,37,${0.35 * o}) ${r * 0.9}px, transparent ${r}px)`}} />;
  }
  if (kind === 'flash') {
    const o = interpolate(p, [0, 1, 6], [0, 0.85, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
    return <AbsoluteFill style={{background: `rgba(255,255,255,${o})`}} />;
  }
  if (kind === 'zoom') {
    const s = interpolate(p, [-14, 0, 16], [0, 0.5, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
    return (
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{position: 'absolute', width: 300 + i * 500 * s, height: 300 + i * 500 * s, border: `${6 - i * 2}px solid rgba(251,70,37,${s * (0.8 - i * 0.2)})`, borderRadius: 40, transform: `rotate(${p * 4}deg)`}} />
        ))}
      </AbsoluteFill>
    );
  }
  if (kind === 'fade') {
    const o = interpolate(Math.abs(p), [0, 14], [0.55, 0], {extrapolateRight: 'clamp'});
    return <AbsoluteFill style={{background: `rgba(20,20,20,${o})`}} />;
  }
  if (kind === 'leak') {
    const x = interpolate(p, [-14, 16], [-900, 1300], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
    return <AbsoluteFill style={{background: `radial-gradient(ellipse 500px 1400px at ${x}px 50%, rgba(255,120,70,0.55), transparent 70%)`, mixBlendMode: 'screen'}} />;
  }
  return null;
};
