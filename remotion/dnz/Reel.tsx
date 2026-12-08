import React from 'react';
import {AbsoluteFill, Audio, Img, Loop, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {Field3D, Logo3D} from './three';
import {Line, Timeline} from '../types';
import {Background, Bug, Captions, Transition} from './chrome';
import {Hook} from './hooks';
import {Icon} from './icons';
import {C, F, Logo, Meta, Seg, Sfx, ease, pop} from './kit';
import {SCENES} from './scenes';

export type ReelTimeline = Timeline & {meta: Meta};
export type ReelProps = {id: string; timeline: ReelTimeline | null};

export const OUTRO_SEC = 3.2;
const TRANSITIONS: Record<string, string> = {
  house: 'fade', boombap: 'blur', emotive: 'fade', pop: 'iris', ticking: 'blur', synthwave: 'zoom', lofi: 'fade', cinematic: 'leak', smooth: 'fade', tech: 'blur',
};

// Full-bleed stock footage behind a scene: slow push-in, graded toward the brand, and dimmed
// with gradients so text and captions always read.
const Footage: React.FC<{src: string; dur: number; dim?: number}> = ({src, dur, dim = 0.5}) => {
  const frame = useCurrentFrame();
  const z = interpolate(frame, [0, dur], [1.04, 1.14]);
  const fade = interpolate(frame, [0, 10, dur - 10, dur], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{opacity: fade}}>
      <Loop durationInFrames={236}>
        <OffthreadVideo src={staticFile(`dnz-stock/${src}`)} muted style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${z})`, filter: 'contrast(1.06) saturate(0.8) brightness(0.92)'}} />
      </Loop>
      <AbsoluteFill style={{background: `rgba(20,20,20,${dim})`}} />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(20,20,20,0.85) 0%, rgba(20,20,20,0) 22%, rgba(20,20,20,0) 55%, rgba(20,20,20,0.92) 78%, rgba(20,20,20,0.96) 100%)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(90deg, rgba(251,70,37,0.10), transparent 50%)', mixBlendMode: 'screen'}} />
    </AbsoluteFill>
  );
};

// Every scene fades in and out instead of cutting hard.
const Fade: React.FC<{dur: number; children: React.ReactNode}> = ({dur, children}) => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [0, 9, dur - 9, dur], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const y = interpolate(frame, [0, 12], [18, 0], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  return <AbsoluteFill style={{opacity: o, transform: `translateY(${y}px)`}}>{children}</AbsoluteFill>;
};

const vtype = (l: Line) => (typeof l.visual === 'string' ? l.visual : l.visual.type);

const toSegs = (lines: Line[], fps: number, end: number): Seg[] => {
  const segs: Seg[] = [];
  for (const l of lines) {
    const last = segs.at(-1);
    const type = vtype(l);
    if (last && last.type === type && type !== 'cta') {
      last.lines.push(l);
    } else {
      segs.push({type, data: l.visual, from: Math.round(l.start * fps) - 3, to: end, lines: [l]});
    }
  }
  segs.forEach((s, i) => {
    if (i === 0) s.from = 0;
    if (i + 1 < segs.length) s.to = segs[i + 1].from;
  });
  return segs;
};

// ---------- end card: logo, tagline and contacts, with a different entrance per reel ----------
const Outro: React.FC<{kind: string; dur: number}> = ({kind, dur}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const k = kind.replace(/\d$/, '');
  const alt = /2$/.test(kind);
  let cover: React.ReactNode = null;
  let logoT = 'none';
  let logoO = 1;
  let sfx: React.ReactNode = null;
  const settle = pop(frame, fps, 4, {damping: 14, stiffness: 140});
  if (k === 'wipe') {
    const w = ease(frame, 0, 10, 0, 1, Easing.inOut(Easing.cubic));
    const w2 = ease(frame, 6, 16, 0, 1, Easing.inOut(Easing.cubic));
    cover = alt ? (
      <AbsoluteFill style={{background: `radial-gradient(circle at 50% 45%, transparent ${w2 * 1300}px, ${C.orange} ${w2 * 1300}px, ${C.orange} ${w * 1400}px, transparent ${w * 1400}px)`}} />
    ) : (
      <>
        <AbsoluteFill style={{background: C.orange, transform: `translateX(${(w - 1) * 100 + w2 * 100}%)`}} />
      </>
    );
    logoT = `translateX(${(1 - settle) * -120}px)`;
    logoO = ease(frame, 8, 14);
    sfx = alt ? <><Sfx name="riser" from={0} vol={0.15} /><Sfx name="ding" from={10} vol={0.35} /></> : <><Sfx name="whoosh" from={0} vol={0.45} /><Sfx name="notif" from={12} vol={0.3} /></>;
  } else if (k === 'scale') {
    const s = pop(frame, fps, alt ? 0 : 2, alt ? {damping: 7, stiffness: 160} : {damping: 18, stiffness: 90});
    logoT = alt ? `translateY(${(1 - s) * -900}px)` : `scale(${0.6 + 0.4 * s})`;
    logoO = alt ? 1 : s;
    cover = alt ? null : <AbsoluteFill style={{backdropFilter: `blur(${(1 - s) * 20}px)`}} />;
    sfx = alt ? <><Sfx name="drop" from={0} vol={0.5} /><Sfx name="pop" from={8} vol={0.3} /></> : <><Sfx name="shimmer" from={0} vol={0.4} /><Sfx name="boom_soft" from={2} vol={0.4} /></>;
  } else if (k === 'chevron') {
    const x = ease(frame, 0, 12, -1, 1.2, Easing.inOut(Easing.quad));
    cover = alt ? (
      <AbsoluteFill>
        {[0, 1, 2].map((i) => {
          const xi = ease(frame, i * 3, i * 3 + 12, -1, 1.3, Easing.inOut(Easing.quad));
          return <Img key={i} src={staticFile('dnz-brand/mark-chevron.png')} style={{position: 'absolute', top: 500, height: 700, left: xi * 1400 - 900, opacity: 0.85 - i * 0.2}} />;
        })}
      </AbsoluteFill>
    ) : (
      <Img src={staticFile('dnz-brand/mark-chevron.png')} style={{position: 'absolute', top: 160, height: 1500, left: x * 1600 - 1700}} />
    );
    logoO = ease(frame, alt ? 12 : 8, alt ? 18 : 14);
    logoT = `scale(${0.9 + 0.1 * settle})`;
    sfx = alt ? <>{[0, 3, 6].slice(0, 1).map((f) => <Sfx key={f} name="swish" from={f} vol={0.35} rate={1 + f / 10} />)}<Sfx name="pop2" from={14} vol={0.3} /></> : <><Sfx name="whip" from={2} vol={0.5} /><Sfx name="impact" from={8} vol={0.4} /></>;
  } else if (k === 'split') {
    const s = ease(frame, 0, 12, 0, 1, Easing.inOut(Easing.cubic));
    cover = (
      <>
        <AbsoluteFill style={{background: C.orange, height: 960, transform: `translateY(${-s * 100}%)`}} />
        <AbsoluteFill style={{background: C.orange, top: 960, height: 960, transform: `translateY(${s * 100}%)`}} />
      </>
    );
    logoT = `scale(${1.15 - 0.15 * s})`;
    sfx = <><Sfx name="boom_soft" from={0} vol={0.5} /><Sfx name="success" from={8} vol={0.3} /></>;
  } else {
    // final (reel 8): logo already introduced; build calmly
    logoT = `translateY(${(1 - settle) * 60}px)`;
    logoO = settle;
    sfx = <><Sfx name="shimmer" from={0} vol={0.35} /><Sfx name="impact" from={4} vol={0.3} /></>;
  }
  const rows = [
    ['globe', 'datanerdzai.com'],
    ['phone', '+91 93603 93272'],
  ];
  const fadeOut = interpolate(frame, [dur - 6, dur], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{background: C.bg, opacity: fadeOut}}>
      <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 40%, rgba(251,70,37,0.22), transparent 55%)'}} />
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', gap: 34, paddingBottom: 160}}>
        <div style={{transform: logoT, opacity: logoO, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10}}>
          <div style={{width: 1080, height: 520}}>
            <Logo3D width={1080} height={520} progress={ease(frame, 0, 20)} turn={interpolate(frame, [0, dur], [-0.55, 0.12], {easing: Easing.out(Easing.cubic)})} />
          </div>
          <Img src={staticFile('dnz-brand/wordmark-white.png')} style={{width: 640}} />
        </div>
        <div style={{fontFamily: F.head, fontWeight: 800, fontSize: 44, letterSpacing: 4, color: C.white, opacity: ease(frame, 14, 22)}}>
          LEARN. <span style={{color: C.orange}}>UPSKILL.</span> GROW.
        </div>
        <div style={{display: 'flex', flexDirection: 'column', gap: 16, marginTop: 20}}>
          {rows.map(([ic, t], i) => {
            const q = pop(frame, fps, 18 + i * 4);
            return (
              <div key={t} style={{display: 'flex', alignItems: 'center', gap: 18, padding: '16px 34px', borderRadius: 999, background: C.card, border: `2px solid ${C.line}`, transform: `translateY(${(1 - q) * 40}px)`, opacity: q}}>
                <Icon name={ic} size={44} color={C.orange} stroke={2.2} />
                <div style={{fontFamily: F.head, fontWeight: 800, fontSize: 42, color: C.white}}>{t}</div>
                {ic === 'phone' && <div style={{fontFamily: F.head, fontWeight: 700, fontSize: 28, color: C.dim}}>WhatsApp</div>}
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
      {cover}
      {sfx}
    </AbsoluteFill>
  );
};

export const Reel: React.FC<ReelProps> = ({id, timeline}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  if (!timeline) return null;
  const meta = timeline.meta;
  const final = meta.outro === 'final';
  const lines = timeline.lines;
  const contactLine = final ? lines.find((l) => vtype(l) === 'contact') : undefined;
  const outroFrom = contactLine ? Math.round(contactLine.start * fps) - 3 : Math.round((timeline.duration - 0.35) * fps);
  const segs = toSegs(lines.filter((l) => l !== contactLine), fps, outroFrom);
  const trans = TRANSITIONS[meta.music] ?? 'fade';
  const hookEnd = segs[0].to;
  const bugHidden = frame < hookEnd && meta.hookStyle === 'logo' ? 1 : frame >= outroFrom ? 1 : 0;
  // Gentle camera drift so static frames still breathe.
  const zoom = 1 + 0.01 * Math.sin(frame / 90);
  return (
    <AbsoluteFill style={{background: C.bg}}>
      <AbsoluteFill style={{transform: `scale(${zoom})`}}>
        <Field3D variant={meta.music} dim={0.5} />
        {(() => {
          // Footage is set per line: each clip runs from its line until the next clip (or the end card).
          const cues = lines
            .filter((l) => l !== contactLine)
            .map((l) => ({l, media: typeof l.visual === 'string' ? undefined : ((l.visual as any).media as string | undefined)}))
            .filter((c) => c.media);
          return cues.map((c, i) => {
            const from = Math.max(0, Math.round(c.l.start * fps) - 9);
            const to = i + 1 < cues.length ? Math.round(cues[i + 1].l.start * fps) - 9 + 10 : outroFrom + 8;
            const dur = Math.max(1, to - from);
            return c.media === 'none' ? null : (
              <Sequence key={'m' + i} from={from} durationInFrames={dur}>
                <Footage src={c.media!} dur={dur} dim={c.l === lines[0] ? 0.38 : 0.55} />
              </Sequence>
            );
          });
        })()}
        {segs.map((s, i) => {
          const Scene = s.type === 'hook' ? null : SCENES[s.type];
          const dur = Math.max(1, s.to - s.from);
          return (
            <Sequence key={i} from={s.from} durationInFrames={dur}>
              <Fade dur={dur}>{s.type === 'hook' ? <Hook meta={meta} seg={s} /> : Scene ? <Scene seg={s} /> : null}</Fade>
            </Sequence>
          );
        })}
      </AbsoluteFill>
      {segs.slice(1).map((s, i) => <Transition key={i} kind={trans} at={s.from} />)}
      <Bug tag={meta.tag} hidden={bugHidden} />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, transparent 62%, rgba(10,10,10,0.75) 74%, rgba(10,10,10,0.75) 84%, transparent 92%)', opacity: frame >= hookEnd && frame < outroFrom ? 1 : 0}} />
      {frame >= hookEnd - 2 && frame < outroFrom && <Captions lines={lines.slice(segs[0].lines.length)} top={1390} />}
      <Sequence from={outroFrom}>
        <Outro kind={meta.outro} dur={durationInFrames - outroFrom} />
        {final && <Captions lines={[contactLine!].map((l) => ({...l, words: l.words.map((w) => ({...w, start: w.start - outroFrom / fps, end: w.end - outroFrom / fps}))}))} top={1500} small />}
      </Sequence>
      <Audio src={staticFile(`${id}/voice.wav`)} />
      <Audio
        src={staticFile(`${id}/music.wav`)}
        volume={(f) => interpolate(f, [0, 10, outroFrom - 5, outroFrom + 5], [0, 0.11, 0.11, 0.3], {extrapolateRight: 'clamp'})}
      />
    </AbsoluteFill>
  );
};

// ---------- cover image (pick as the reel cover when posting) ----------
export const Cover: React.FC<ReelProps> = ({timeline}) => {
  if (!timeline) return null;
  const meta = timeline.meta;
  const words = meta.cover.split(' ');
  return (
    <AbsoluteFill style={{background: C.bg}}>
      <Background kind={meta.bg} />
      <AbsoluteFill style={{padding: '0 80px', justifyContent: 'center', gap: 50}}>
        {meta.tag && (
          <div style={{alignSelf: 'flex-start', fontFamily: F.head, fontWeight: 800, fontSize: 36, letterSpacing: 4, color: C.white, padding: '12px 28px', borderRadius: 999, border: `3px solid ${C.orange}`, background: 'rgba(251,70,37,0.14)', textTransform: 'uppercase'}}>{meta.tag}</div>
        )}
        <div style={{fontFamily: F.head, fontWeight: 900, fontSize: meta.cover.length > 30 ? 120 : 150, lineHeight: 1.02, color: C.white}}>
          {words.map((w, i) => (
            <span key={i} style={{color: (meta as any).coverHi?.includes(w) ? C.orange : C.white}}>{w} </span>
          ))}
        </div>
        <div style={{width: 200, height: 16, background: C.orange, borderRadius: 8}} />
      </AbsoluteFill>
      <div style={{position: 'absolute', bottom: 260, left: 80}}>
        <Logo height={90} gap={22} />
      </div>
    </AbsoluteFill>
  );
};
