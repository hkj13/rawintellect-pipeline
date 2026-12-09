// Scene graphics for DatanerdzAI reels. Each scene owns its motion and its sound effects,
// and no two reels share the same scene, so the animation and sound never repeat.
import React from 'react';
import {AbsoluteFill, Img, interpolate, random, staticFile, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {C, Card, F, Kicker, Seg, Sfx, at, currentLine, ease, pop, wordTime} from './kit';
import {Icon} from './icons';
import {AGENT_SCENES, FollowSaveShare} from './scenes_agents';
import {NETWORK_SCENES, SaveCommentFollow} from './scenes_network';

type P = {seg: Seg};
const useT = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return {f: frame, fps};
};
const H: React.FC<{children: React.ReactNode; size?: number; style?: React.CSSProperties}> = ({children, size = 96, style}) => (
  <div style={{fontFamily: F.head, fontWeight: 900, fontSize: size, color: C.white, lineHeight: 1.05, ...style}}>{children}</div>
);
const Stage: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
  <AbsoluteFill style={{top: 300, height: 1020, ...style}}>{children}</AbsoluteFill>
);

// ---------- Reel 1 ----------
const Title: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const words = seg.data.title.split(' ');
  const bar = ease(f, 0, 10);
  return (
    <Stage style={{alignItems: 'center', justifyContent: 'center'}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 16, transform: `translateX(${(1 - bar) * -200}px)`, opacity: bar}}>
        <div style={{width: 60 * bar, height: 8, background: C.orange}} />
        <Kicker>{seg.data.kicker}</Kicker>
        <div style={{width: 60 * bar, height: 8, background: C.orange}} />
      </div>
      <div style={{marginTop: 40, textAlign: 'center'}}>
        {words.map((w: string, i: number) => {
          const p = pop(f, fps, 4 + i * 4, {damping: 12, stiffness: 240});
          return (
            <H key={i} size={150} style={{transform: `scale(${interpolate(p, [0, 1], [1.8, 1])})`, opacity: Math.min(1, p * 2), color: i === words.length - 1 ? C.orange : C.white}}>
              {w}
            </H>
          );
        })}
      </div>
    </Stage>
  );
};

const Cards3: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const items = seg.lines[0].visual && (seg.lines[0].visual as any).items;
  const active = currentLine(seg, f, fps);
  return (
    <Stage style={{padding: '40px 80px', gap: 36, justifyContent: 'center'}}>
      <Kicker style={{textAlign: 'center'}}>3 things companies check</Kicker>
      {items.map(([n, title, sub]: string[], i: number) => {
        const start = at(seg.lines[i].start, seg.from, fps);
        const enter = pop(f, fps, i === 0 ? 0 : start - 6, {damping: 15, stiffness: 170});
        const on = i === active;
        const done = i < active;
        const glow = ease(f, start, start + 8);
        return (
          <Card
            key={i}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 36,
              padding: '38px 44px',
              transform: `translateX(${(1 - enter) * 900}px) scale(${on ? 1 + 0.04 * glow : 1})`,
              opacity: enter > 0.01 ? (on ? 1 : 0.55) : 0,
              borderColor: on ? C.orange : C.line,
              boxShadow: on ? `0 0 60px ${C.glow}` : undefined,
            }}
          >
            <div style={{fontFamily: F.head, fontWeight: 900, fontSize: 96, color: on ? C.orange : 'rgba(255,255,255,0.25)', width: 140}}>{n}</div>
            <div style={{flex: 1}}>
              <H size={70}>{title}</H>
              <div style={{fontFamily: F.head, fontWeight: 600, fontSize: 38, color: C.dim, marginTop: 8}}>{sub}</div>
            </div>
            <div style={{width: 84, height: 84, borderRadius: 42, background: done || on ? C.orange : 'transparent', border: `4px solid ${done || on ? C.orange : C.line}`, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${on ? pop(f, fps, start + 4) : 1})`}}>
              {(done || on) && <Icon name={['tools', 'folder', 'chat'][i]} size={46} stroke={2.4} />}
            </div>
          </Card>
        );
      })}
    </Stage>
  );
};

const Door: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const line = seg.lines[0];
  const openAt = at(wordTime(line, 'door'), seg.from, fps);
  const walkAt = at(wordTime(line, 'Skills'), seg.from, fps);
  const open = ease(f, openAt - 4, openAt + 14, 0, 1, Easing.inOut(Easing.cubic));
  const walk = pop(f, fps, walkAt, {damping: 14, stiffness: 120});
  const light = ease(f, openAt, openAt + 12);
  const enter = pop(f, fps, 0);
  return (
    <Stage style={{alignItems: 'center', justifyContent: 'center'}}>
      <div style={{position: 'relative', width: 640, height: 900, perspective: 1600, transform: `scale(${0.9 + 0.1 * enter})`, opacity: enter}}>
        <div style={{position: 'absolute', inset: 0, borderRadius: 20, background: `radial-gradient(ellipse at 50% 60%, rgba(255,140,90,${light}), rgba(251,70,37,${light * 0.8}) 40%, #000 100%)`, boxShadow: `0 0 ${200 * light}px rgba(251,70,37,${0.6 * light})`}} />
        <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', opacity: walk, transform: `scale(${0.4 + 0.6 * walk})`}}>
          <Icon name="user" size={220} stroke={1.8} />
          <H size={92} style={{marginTop: 20, letterSpacing: 4}}>SKILLS</H>
        </div>
        {[0, 1].map((side) => (
          <div
            key={side}
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              [side ? 'right' : 'left']: 0,
              width: '50%',
              background: 'linear-gradient(180deg, #2A2A2A, #1C1C1C)',
              border: `3px solid ${C.line}`,
              transformOrigin: side ? 'right center' : 'left center',
              transform: `rotateY(${(side ? 1 : -1) * open * 100}deg)`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: side ? 'flex-start' : 'flex-end',
              padding: 20,
            }}
          >
            <div style={{width: 16, height: 70, borderRadius: 8, background: C.orange}} />
          </div>
        ))}
        <div style={{position: 'absolute', top: -110, width: '100%', textAlign: 'center', opacity: 1 - open * 0.6}}>
          <H size={70} style={{letterSpacing: 6}}>
            MARKS
          </H>
        </div>
      </div>
      <Sfx name="whoosh_low" from={openAt - 4} vol={0.5} />
      <Sfx name="riser" from={Math.max(0, walkAt - 30)} vol={0.2} />
      <Sfx name="impact" from={walkAt} vol={0.45} />
    </Stage>
  );
};

// ---------- CTAs: a different interaction each time ----------
const Cta: React.FC<P & {style: string}> = ({seg}) => {
  const {f, fps} = useT();
  const d = seg.data;
  const enter = pop(f, fps, 0, {damping: 14, stiffness: 160});
  if (d.kind === 'follow') {
    const tap = 22;
    const tapped = f >= tap;
    const cx = interpolate(f, [0, tap - 4, tap, tap + 4], [900, 760, 760, 780], {extrapolateRight: 'clamp'});
    const cy = interpolate(f, [0, tap - 4], [1100, 590], {extrapolateRight: 'clamp'});
    const press = f >= tap && f < tap + 5 ? 0.9 : 1;
    return (
      <Stage style={{alignItems: 'center', justifyContent: 'center'}}>
        <Card style={{width: 900, padding: 50, transform: `translateY(${(1 - enter) * 300}px)`, opacity: enter, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 30}}>
          <div style={{width: 200, height: 200, borderRadius: 100, background: C.bg, border: `6px solid ${C.orange}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <div style={{position: 'relative', width: 150, height: 82}}>
              <Img src={staticFile('dnz-brand/mark-dn-white.png')} style={{position: 'absolute', width: 150}} />
              <Img src={staticFile('dnz-brand/mark-chevron.png')} style={{position: 'absolute', width: 150}} />
            </div>
          </div>
          <H size={64}>datanerdzai</H>
          <div style={{fontFamily: F.head, fontWeight: 600, fontSize: 36, color: C.dim}}>{d.label}</div>
          <div style={{marginTop: 10, width: 600, height: 110, borderRadius: 24, background: tapped ? 'transparent' : C.orange, border: `4px solid ${tapped ? C.dim : C.orange}`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, transform: `scale(${press})`}}>
            {tapped && <Icon name="check" size={52} stroke={3} />}
            <H size={52}>{tapped ? 'Following' : 'Follow'}</H>
          </div>
        </Card>
        <svg width={72} height={100} viewBox="0 0 18 25" style={{position: 'absolute', left: cx - 180, top: cy + 110, transform: `scale(${press})`, transformOrigin: 'top left', opacity: ease(f, 0, 6), filter: 'drop-shadow(0 6px 10px rgba(0,0,0,0.5))'}}>
          <path d="M1 1 L1 19 L5.5 14.8 L8.6 22 L11.6 20.7 L8.5 13.6 L14.5 13.6 Z" fill="#fff" stroke="#111" strokeWidth={1.3} strokeLinejoin="round" />
        </svg>
        <Sfx name="whoosh" from={0} vol={0.3} />
        <Sfx name="click" from={tap} vol={0.6} />
        <Sfx name="success" from={tap + 2} vol={0.3} />
      </Stage>
    );
  }
  if (d.kind === 'fss') return <FollowSaveShare seg={seg} />;
  if (d.kind === 'scf') return <SaveCommentFollow seg={seg} />;
  if (d.kind === 'follow2') {
    const flip = 16;
    const q = pop(f, fps, flip, {damping: 9, stiffness: 220});
    const ring = ease(f, flip, flip + 18);
    return (
      <Stage style={{alignItems: 'center', justifyContent: 'center', gap: 50}}>
        <div style={{position: 'relative', width: 360, height: 360, transform: `scale(${enter})`}}>
          <div style={{position: 'absolute', inset: -20 - ring * 160, borderRadius: '50%', border: `6px solid rgba(251,70,37,${1 - ring})`}} />
          <div style={{position: 'absolute', inset: 0, borderRadius: '50%', background: `conic-gradient(${C.orange}, #ffb199, ${C.orange})`, padding: 12}}>
            <div style={{width: '100%', height: '100%', borderRadius: '50%', background: C.bg, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              <div style={{position: 'relative', width: 230, height: 125}}>
                <Img src={staticFile('dnz-brand/mark-dn-white.png')} style={{position: 'absolute', width: 230}} />
                <Img src={staticFile('dnz-brand/mark-chevron.png')} style={{position: 'absolute', width: 230}} />
              </div>
            </div>
          </div>
          <div style={{position: 'absolute', right: 0, bottom: 0, width: 110, height: 110, borderRadius: 55, background: f >= flip ? C.white : C.orange, border: `8px solid ${C.bg}`, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `rotate(${(f >= flip ? 1 - q : 0) * -180}deg)`}}>
            <Icon name={f >= flip ? 'check' : 'plus'} size={64} color={f >= flip ? C.orange : '#fff'} stroke={3.4} />
          </div>
        </div>
        <H size={60} style={{textAlign: 'center', opacity: enter}}>{d.label}</H>
        <Sfx name="zap" from={0} vol={0.25} />
        <Sfx name="pop" from={flip} vol={0.5} />
        <Sfx name="notif" from={flip + 4} vol={0.3} />
      </Stage>
    );
  }
  if (d.kind === 'stream') {
    const fields = ['B.Com', 'Mechanical', 'HR', 'Marketing', 'CSE', 'Finance', 'Founder'];
    return (
      <Stage style={{alignItems: 'center'}}>
        <H size={70} style={{textAlign: 'center', opacity: enter, marginTop: 20}}>Your field?</H>
        <div style={{fontFamily: F.head, fontWeight: 700, fontSize: 40, color: C.dim, marginTop: 12, opacity: enter}}>We'll suggest one skill</div>
        {fields.map((fl, i) => {
          const st = 4 + i * 5;
          const p = f - st;
          if (p < 0) return null;
          const y = 900 - p * 9;
          const x = [120, 560, 300, 640, 180, 480, 360][i];
          const o = interpolate(y, [250, 380, 800, 900], [0, 1, 1, 0.4], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
          return (
            <div key={fl} style={{position: 'absolute', left: x, top: y, display: 'flex', alignItems: 'center', gap: 14, padding: '18px 30px', borderRadius: 999, background: i === 6 ? C.orange : C.card, border: `2px solid ${i === 6 ? C.orange : C.line}`, opacity: o, transform: `scale(${pop(f, fps, st)})`}}>
              <Icon name="comment" size={40} color={i === 6 ? '#fff' : C.orange} stroke={2.2} />
              <div style={{fontFamily: F.head, fontWeight: 800, fontSize: 42, color: C.white}}>{fl}</div>
            </div>
          );
        })}
        {fields.slice(0, 1).map((_, i) => <Sfx key={i} name="pop2" from={4 + i * 5} vol={0.2} rate={0.8 + i * 0.08} />)}
      </Stage>
    );
  }
  if (d.kind === 'comment' || d.kind === 'tag') {
    const word: string = d.kind === 'tag' ? d.label : d.word;
    const cps = 0.5;
    const n = Math.min(word.length, Math.max(0, Math.floor((f - 8) * cps)));
    const sentAt = 8 + Math.ceil(word.length / cps) + 6;
    const sent = f >= sentAt;
    const reply = pop(f, fps, sentAt + 10);
    return (
      <Stage style={{padding: '0 80px', justifyContent: 'center', gap: 40}}>
        <Kicker style={{textAlign: 'center', opacity: enter}}>{d.kind === 'tag' ? 'Tag them below' : 'Drop a comment'}</Kicker>
        {sent && (
          <div style={{display: 'flex', gap: 24, alignItems: 'flex-start', transform: `scale(${pop(f, fps, sentAt)})`, transformOrigin: 'left center'}}>
            <div style={{width: 96, height: 96, borderRadius: 48, background: '#3A3A3A', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              <Icon name="user" size={56} color={C.dim} />
            </div>
            <div>
              <div style={{fontFamily: F.head, fontWeight: 700, fontSize: 32, color: C.dim}}>you</div>
              <H size={62} style={{color: d.kind === 'tag' ? C.orange : C.white}}>{word}</H>
            </div>
          </div>
        )}
        {sent && d.kind === 'comment' && (
          <div style={{display: 'flex', gap: 24, alignItems: 'flex-start', marginLeft: 120, opacity: reply, transform: `translateY(${(1 - reply) * 40}px)`}}>
            <div style={{width: 80, height: 80, borderRadius: 40, background: C.bg, border: `4px solid ${C.orange}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              <div style={{position: 'relative', width: 56, height: 31}}>
                <Img src={staticFile('dnz-brand/mark-dn-white.png')} style={{position: 'absolute', width: 56}} />
                <Img src={staticFile('dnz-brand/mark-chevron.png')} style={{position: 'absolute', width: 56}} />
              </div>
            </div>
            <div>
              <div style={{fontFamily: F.head, fontWeight: 700, fontSize: 30, color: C.orange}}>datanerdzai</div>
              <div style={{fontFamily: F.head, fontWeight: 700, fontSize: 44, color: C.white}}>Check your DMs 👋</div>
            </div>
          </div>
        )}
        <Card style={{display: 'flex', alignItems: 'center', gap: 20, padding: '30px 36px', borderRadius: 999, opacity: enter, transform: `translateY(${(1 - enter) * 200}px)`}}>
          <Icon name={d.kind === 'tag' ? 'user' : 'comment'} size={56} color={C.dim} />
          <div style={{flex: 1, fontFamily: F.head, fontWeight: 800, fontSize: 52, color: sent ? C.dim : C.white}}>
            {sent ? 'Add a comment...' : word.slice(0, n)}
            {!sent && <span style={{opacity: Math.floor(f / 6) % 2 ? 0 : 1, color: C.orange}}>|</span>}
          </div>
          <div style={{width: 90, height: 90, borderRadius: 45, background: C.orange, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${f >= sentAt - 2 && f < sentAt + 3 ? 0.85 : 1})`}}>
            <Icon name="send" size={48} stroke={2.4} />
          </div>
        </Card>
        {Array.from({length: word.length}).slice(0, 1).map((_, i) => <Sfx key={i} name={`key${i % 3}`} from={8 + Math.floor(i / cps)} vol={0.25} />)}
        <Sfx name="swish" from={sentAt} vol={0.4} />
        {d.kind === 'comment' ? <Sfx name="notif" from={sentAt + 10} vol={0.4} /> : <Sfx name="pop2" from={sentAt} vol={0.4} />}
      </Stage>
    );
  }
  // save
  const fill = ease(f, 14, 22);
  const b = pop(f, fps, 14, {damping: 8, stiffness: 200});
  return (
    <Stage style={{alignItems: 'center', justifyContent: 'center', gap: 50}}>
      <div style={{position: 'relative', transform: `scale(${0.6 + 0.4 * enter + 0.15 * Math.sin(b * Math.PI)})`}}>
        <svg width={300} height={300} viewBox="0 0 24 24">
          <path d="M6 3h12v18l-6-4-6 4z" fill={`rgba(251,70,37,${fill})`} stroke={fill > 0.5 ? C.orange : C.white} strokeWidth={1.4} strokeLinejoin="round" />
        </svg>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const a = (i / 6) * Math.PI * 2;
          const r = 120 + 140 * ease(f, 14, 28);
          return <div key={i} style={{position: 'absolute', left: 150 + Math.cos(a) * r - 10, top: 150 + Math.sin(a) * r - 10, width: 20, height: 20, borderRadius: 10, background: C.orange, opacity: f > 14 ? 1 - ease(f, 18, 30) : 0}} />;
        })}
      </div>
      <H size={64} style={{textAlign: 'center', opacity: enter, maxWidth: 860}}>{d.label}</H>
      <Sfx name="whoosh" from={0} vol={0.3} />
      <Sfx name="pop2" from={14} vol={0.5} />
      <Sfx name="ding" from={16} vol={0.3} />
    </Stage>
  );
};

// ---------- Reel 2 ----------
const Stairs: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const steps = (seg.lines[0].visual as any).steps as string[][];
  const active = currentLine(seg, f, fps);
  const W = 280;
  return (
    <Stage>
      <div style={{position: 'absolute', left: 80, bottom: 60, width: 920, height: 900}}>
        {steps.map(([label, sub], i) => {
          const start = i === 0 ? 0 : at(seg.lines[i].start, seg.from, fps);
          const grow = pop(f, fps, start - (i === 0 ? 0 : 4), {damping: 18, stiffness: 120});
          const h = 260 + i * 230;
          const on = i === active;
          return (
            <div key={i} style={{position: 'absolute', left: i * (W + 40), bottom: 0, width: W, height: h * grow, background: on ? `linear-gradient(180deg, ${C.orange}, #B9301A)` : '#262626', borderRadius: '22px 22px 0 0', boxShadow: on ? `0 0 70px ${C.glow}` : 'none', overflow: 'hidden'}}>
              <div style={{position: 'absolute', top: 26, left: 24, right: 20}}>
                <div style={{fontFamily: F.head, fontWeight: 900, fontSize: 30, letterSpacing: 4, color: on ? 'rgba(255,255,255,0.8)' : C.orange}}>STEP {i + 1}</div>
                <H size={label.length > 6 ? 42 : 54} style={{marginTop: 6}}>{label}</H>
                <div style={{fontFamily: F.head, fontWeight: 600, fontSize: 28, color: 'rgba(255,255,255,0.75)', marginTop: 8}}>{sub}</div>
              </div>
            </div>
          );
        })}
        {(() => {
          // the brand chevron hops up the stairs
          const hopStart = at(seg.lines[active].start, seg.from, fps);
          const p = ease(f, hopStart, hopStart + 10, 0, 1, Easing.inOut(Easing.quad));
          const from = Math.max(0, active - 1);
          const x0 = from * (W + 40) + W / 2 - 60;
          const x1 = active * (W + 40) + W / 2 - 60;
          const y0 = 260 + from * 230;
          const y1 = 260 + active * 230;
          const x = active === 0 ? x1 : x0 + (x1 - x0) * p;
          const y = active === 0 ? y1 : y0 + (y1 - y0) * p + Math.sin(p * Math.PI) * 140;
          return <Img src={staticFile('dnz-brand/mark-chevron.png')} style={{position: 'absolute', left: x - 330, bottom: y + 10, height: 130, opacity: pop(f, fps, 6), filter: 'brightness(1.6)'}} />;
        })()}
      </div>
      {seg.lines.slice(0, 1).map((l, i) => <Sfx key={i} name="boom_soft" from={i === 0 ? 0 : at(l.start, seg.from, fps) - 4} vol={0.45} />)}
      {seg.lines.slice(0, 1).map((l, i) => (i ? <Sfx key={'h' + i} name="pop" from={at(l.start, seg.from, fps) + 2} vol={0.3} rate={0.9 + i * 0.15} /> : null))}
    </Stage>
  );
};

const Equation: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const d = seg.data;
  const line = seg.lines[0];
  const noteAt = at(wordTime(line, 'Business'), seg.from, fps);
  const parts = [d.a, '+', d.b, '=', d.c];
  return (
    <Stage style={{alignItems: 'center', justifyContent: 'center', gap: 26}}>
      {parts.map((p: string, i: number) => {
        const q = pop(f, fps, i * 5, {damping: 12, stiffness: 200});
        const op = p === '+' || p === '=';
        const last = i === 4;
        return (
          <div key={i} style={{transform: `rotateX(${(1 - q) * 90}deg)`, opacity: q > 0.05 ? 1 : 0}}>
            {op ? (
              <H size={110} style={{color: C.orange}}>{p}</H>
            ) : (
              <div style={{padding: '22px 60px', borderRadius: 24, border: `4px solid ${last ? C.orange : C.line}`, background: last ? C.orange : C.card, boxShadow: last ? `0 0 ${60 + 30 * Math.sin(f / 5)}px ${C.glow}` : 'none'}}>
                <H size={last ? 104 : 88} style={{letterSpacing: 4}}>{p}</H>
              </div>
            )}
          </div>
        );
      })}
      <div style={{marginTop: 30, display: 'flex', alignItems: 'center', gap: 20, padding: '20px 36px', borderRadius: 999, background: 'rgba(255,255,255,0.06)', border: `2px solid ${C.line}`, opacity: ease(f, noteAt, noteAt + 8), transform: `translateY(${(1 - ease(f, noteAt, noteAt + 8)) * 40}px)`}}>
        <Icon name="team" size={60} color={C.orange} />
        <div style={{fontFamily: F.head, fontWeight: 800, fontSize: 44, color: C.white}}>{d.note}</div>
      </div>
      {[0, 2, 4].slice(0, 1).map((i) => <Sfx key={i} name={i === 4 ? 'impact' : 'click'} from={i * 5} vol={i === 4 ? 0.4 : 0.45} />)}
      <Sfx name="swish" from={noteAt} vol={0.35} />
    </Stage>
  );
};

// ---------- Reel 3 ----------
const Stamp: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const line = seg.lines[0];
  const gapAt = at(wordTime(line, 'gap'), seg.from, fps);
  const stampAt = 6;
  const s = ease(f, stampAt, stampAt + 5, 0, 1, Easing.in(Easing.quad));
  const shake = f >= stampAt + 5 && f < stampAt + 12 ? (random(f) - 0.5) * 24 : 0;
  const lens = ease(f, gapAt - 10, gapAt + 4, 0, 1, Easing.inOut(Easing.cubic));
  const enter = pop(f, fps, 0);
  return (
    <Stage style={{alignItems: 'center', justifyContent: 'center'}}>
      <div style={{position: 'relative', width: 760, height: 900, background: '#EDEDED', borderRadius: 18, transform: `translate(${shake}px, ${(1 - enter) * 600}px) rotate(-2deg)`, padding: 60, boxShadow: '0 40px 100px rgba(0,0,0,0.6)'}}>
        <div style={{fontFamily: F.head, fontWeight: 900, fontSize: 44, color: '#222'}}>Interview result</div>
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} style={{marginTop: i === 0 ? 40 : 28, height: 22, width: `${[90, 70, 85, 60, 80, 50, 75][i]}%`, borderRadius: 11, background: i === 4 ? (lens > 0.5 ? C.orange : '#CFCFCF') : '#CFCFCF'}} />
        ))}
        <div style={{position: 'absolute', top: 400, left: 90, padding: '16px 40px', border: '10px solid #E0301A', borderRadius: 16, color: '#E0301A', fontFamily: F.head, fontWeight: 900, fontSize: 110, letterSpacing: 6, transform: `rotate(-14deg) scale(${interpolate(s, [0, 1], [3, 1])})`, opacity: s > 0 ? 0.9 : 0}}>
          {seg.data.word}
        </div>
        <div style={{position: 'absolute', left: interpolate(lens, [0, 1], [900, 300]), top: interpolate(lens, [0, 1], [1100, 520]), width: 260, height: 260, borderRadius: 130, border: `14px solid ${C.bg}`, background: 'rgba(251,70,37,0.15)', opacity: lens}}>
          <div style={{position: 'absolute', right: -90, bottom: -50, width: 140, height: 30, background: C.bg, transform: 'rotate(40deg)', borderRadius: 15}} />
        </div>
        <div style={{position: 'absolute', left: 560, top: 470, padding: '10px 24px', borderRadius: 999, background: C.orange, color: 'white', fontFamily: F.head, fontWeight: 900, fontSize: 40, opacity: ease(f, gapAt, gapAt + 6), transform: `scale(${pop(f, fps, gapAt)})`}}>1 GAP</div>
      </div>
      <Sfx name="paper" from={0} vol={0.4} />
      <Sfx name="stamp" from={stampAt + 5} vol={0.7} />
      <Sfx name="whoosh" from={gapAt - 10} vol={0.3} />
      <Sfx name="ding" from={gapAt} vol={0.3} />
    </Stage>
  );
};

const Loop: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const items = seg.data.items as string[];
  const line = seg.lines[0];
  const times = ['Find', 'Fix', 'Try'].map((w) => at(wordTime(line, w), seg.from, fps));
  const R = 330;
  const cx = 540;
  const cy = 500;
  const pts = items.map((_, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 3;
    return [cx + R * Math.cos(a), cy + R * Math.sin(a)];
  });
  const draw = ease(f, times[0], times[2] + 10);
  const circ = 2 * Math.PI * R;
  return (
    <Stage>
      <svg width={1080} height={1000} style={{position: 'absolute', top: 0}}>
        <circle cx={cx} cy={cy} r={R} stroke="rgba(255,255,255,0.08)" strokeWidth={10} fill="none" />
        <circle cx={cx} cy={cy} r={R} stroke={C.orange} strokeWidth={10} fill="none" strokeDasharray={circ} strokeDashoffset={circ * (1 - draw)} transform={`rotate(-90 ${cx} ${cy})`} strokeLinecap="round" />
      </svg>
      <div style={{position: 'absolute', left: cx - 150, top: cy - 150, width: 300, height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `rotate(${f * 4}deg)`}}>
        <svg width={200} height={200} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth={1.4} strokeLinecap="round">
          <path d="M20 12a8 8 0 1 1-3-6.2M20 4v4h-4" />
        </svg>
      </div>
      {items.map((it, i) => {
        const q = pop(f, fps, times[i], {damping: 10, stiffness: 220});
        const on = f >= times[i];
        return (
          <div key={i} style={{position: 'absolute', left: pts[i][0] - 130, top: pts[i][1] - 130, width: 260, height: 260, borderRadius: 130, background: on ? C.orange : C.card, border: `4px solid ${on ? C.orange : C.line}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', transform: `scale(${0.7 + 0.3 * q})`, boxShadow: on ? `0 0 60px ${C.glow}` : 'none'}}>
            <Icon name={['search', 'tools', 'flag'][i]} size={70} />
            <H size={50} style={{marginTop: 6}}>{it}</H>
          </div>
        );
      })}
      {times.slice(0, 1).map((t, i) => <Sfx key={i} name="pop2" from={t} vol={0.35} rate={0.9 + i * 0.2} />)}
    </Stage>
  );
};

const Graph: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const dur = seg.to - seg.from;
  const pts = [
    [60, 700], [200, 520], [300, 760], [420, 480], [520, 640], [660, 340], [760, 450], [940, 120],
  ];
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]},${p[1]}`).join(' ');
  const len = 2400;
  const prog = ease(f, 4, dur - 10, 0, 1, Easing.inOut(Easing.quad));
  const fails = [2, 4, 6];
  return (
    <Stage>
      <Kicker style={{position: 'absolute', top: 10, width: '100%', textAlign: 'center'}}>The real path</Kicker>
      <svg width={1080} height={900} style={{position: 'absolute', top: 100, left: 0}}>
        {[0, 1, 2, 3].map((i) => <line key={i} x1={60} x2={1000} y1={150 + i * 200} y2={150 + i * 200} stroke="rgba(255,255,255,0.06)" strokeWidth={2} />)}
        <path d={d} stroke={C.orange} strokeWidth={14} fill="none" strokeLinejoin="round" strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - prog)} style={{filter: `drop-shadow(0 0 16px ${C.glow})`}} />
        {fails.map((k, i) => {
          const show = prog > (k - 0.2) / (pts.length - 1);
          return show ? (
            <g key={i}>
              <circle cx={pts[k][0]} cy={pts[k][1]} r={34} fill={C.bg} stroke="#fff" strokeWidth={5} />
              <path d={`M${pts[k][0] - 12},${pts[k][1] - 12} L${pts[k][0] + 12},${pts[k][1] + 12} M${pts[k][0] + 12},${pts[k][1] - 12} L${pts[k][0] - 12},${pts[k][1] + 12}`} stroke="#fff" strokeWidth={5} />
            </g>
          ) : null;
        })}
      </svg>
      {prog > 0.97 && (
        <div style={{position: 'absolute', left: 700, top: 60, padding: '16px 30px', borderRadius: 999, background: C.orange, transform: `scale(${pop(f, fps, dur - 14)})`, display: 'flex', alignItems: 'center', gap: 12}}>
          <Icon name="flag" size={50} stroke={2.4} />
          <H size={44}>Kept going</H>
        </div>
      )}
      {fails.slice(0, 1).map((k, i) => <Sfx key={i} name="buzz" from={Math.round(4 + ((k - 0.2) / (pts.length - 1)) * (dur - 14))} vol={0.18} />)}
      <Sfx name="riser" from={Math.max(0, dur - 48)} vol={0.3} />
      <Sfx name="success" from={dur - 14} vol={0.3} />
    </Stage>
  );
};

const Morph: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const fromW: string = seg.data.from_;
  const toW: string = seg.data.to;
  const line = seg.lines[0];
  const swap = at(wordTime(line, 'feedback'), seg.from, fps) - 4;
  const glitch = f > swap - 6 && f < swap + 8;
  const word = f < swap ? fromW : toW;
  const scramble = word
    .split('')
    .map((ch, i) => (glitch && random(`${f}${i}`) > 0.5 ? '#%&01<>'[Math.floor(random(`${i}${f}x`) * 7)] : ch))
    .join('');
  const dx = glitch ? (random(f) - 0.5) * 40 : 0;
  const settled = pop(f, fps, swap + 6);
  return (
    <Stage style={{alignItems: 'center', justifyContent: 'center'}}>
      <div style={{position: 'relative'}}>
        {glitch && <H size={118} style={{position: 'absolute', color: '#2af0ff', transform: `translateX(${-dx}px)`, mixBlendMode: 'screen', letterSpacing: 4}}>{scramble}</H>}
        {glitch && <H size={118} style={{position: 'absolute', color: '#ff2a2a', transform: `translateX(${dx}px)`, mixBlendMode: 'screen', letterSpacing: 4}}>{scramble}</H>}
        <H size={118} style={{position: 'relative', letterSpacing: 4, color: f >= swap ? C.orange : C.white, textShadow: f >= swap ? `0 0 ${50 * settled}px ${C.glow}` : 'none', textDecoration: f < swap - 10 ? 'none' : undefined}}>{scramble}</H>
      </div>
      <div style={{marginTop: 30, height: 10, width: 700 * settled, background: C.orange, borderRadius: 5}} />
      <Sfx name="glitch" from={swap - 6} vol={0.5} />
      <Sfx name="success" from={swap + 6} vol={0.35} />
    </Stage>
  );
};

// ---------- Reel 4 ----------
const Checklist: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const items = (seg.lines[0].visual as any).items as string[];
  const active = currentLine(seg, f, fps);
  const count = active + 1;
  return (
    <Stage style={{padding: '0 70px'}}>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 30}}>
        <div>
          <Kicker>Before you pay fees</Kicker>
          <H size={64} style={{marginTop: 6}}>Ask the college</H>
        </div>
        <div style={{fontFamily: F.head, fontWeight: 900, fontSize: 120, color: C.orange, lineHeight: 1}}>
          {count}
          <span style={{fontSize: 60, color: C.dim}}>/5</span>
        </div>
      </div>
      {items.map((it, i) => {
        const start = i === 0 ? 0 : at(seg.lines[i].start, seg.from, fps);
        const show = f >= start - 6;
        const q = pop(f, fps, start - 6, {damping: 16, stiffness: 200});
        const tick = pop(f, fps, start + 6, {damping: 9, stiffness: 260});
        const on = i === active;
        return (
          <div key={i} style={{display: 'flex', alignItems: 'center', gap: 30, padding: '26px 30px', marginTop: 18, borderRadius: 24, background: on ? 'rgba(251,70,37,0.14)' : C.card, border: `3px solid ${on ? C.orange : C.line}`, opacity: show ? q : 0, transform: `translateY(${(1 - q) * 60}px)`}}>
            <div style={{width: 76, height: 76, borderRadius: 16, border: `5px solid ${C.orange}`, background: f >= start + 6 ? C.orange : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              {f >= start + 6 && <Icon name="check" size={56} stroke={3.4} style={{transform: `scale(${tick})`}} />}
            </div>
            <div style={{fontFamily: F.head, fontWeight: 800, fontSize: 46, color: C.white, flex: 1}}>{it}</div>
          </div>
        );
      })}
      {seg.lines.slice(0, 1).map((l, i) => <Sfx key={i} name="paper" from={i === 0 ? 0 : at(l.start, seg.from, fps) - 6} vol={0.25} />)}
      {seg.lines.slice(0, 1).map((l, i) => <Sfx key={'m' + i} name="check" from={(i === 0 ? 0 : at(l.start, seg.from, fps)) + 6} vol={0.45} rate={1 + i * 0.08} />)}
    </Stage>
  );
};

const Brochure: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const line = seg.lines[0];
  const qAt = at(wordTime(line, 'Questions'), seg.from, fps);
  const shareAt = at(wordTime(line, 'Share'), seg.from, fps);
  const flip = ease(f, qAt - 4, qAt + 10, 0, 1, Easing.inOut(Easing.cubic));
  const plane = ease(f, shareAt, shareAt + 24, 0, 1, Easing.in(Easing.quad));
  const enter = pop(f, fps, 0);
  return (
    <Stage style={{alignItems: 'center', justifyContent: 'center', perspective: 2000}}>
      <div style={{position: 'relative', width: 700, height: 820, transformStyle: 'preserve-3d', transform: `rotateY(${flip * 180}deg) scale(${0.85 + 0.15 * enter}) translateY(${-plane * 120}px)`, opacity: 1 - plane * 0.6}}>
        <div style={{position: 'absolute', inset: 0, opacity: flip < 0.5 ? 1 : 0, borderRadius: 26, background: 'linear-gradient(160deg, #3a3a3a, #222)', padding: 50, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 24, border: `3px solid ${C.line}`}}>
          <div style={{display: 'flex', gap: 10}}>{[0, 1, 2, 3, 4].map((i) => <Icon key={i} name="star" size={60} color="#FFD25A" />)}</div>
          <H size={84} style={{textAlign: 'center'}}>BROCHURE</H>
          <div style={{fontFamily: F.head, fontWeight: 700, fontSize: 40, color: C.dim, textAlign: 'center'}}>glossy photos · big promises</div>
          <div style={{marginTop: 20, fontFamily: F.head, fontWeight: 900, fontSize: 64, color: C.dim}}>sells</div>
        </div>
        <div style={{position: 'absolute', inset: 0, opacity: flip >= 0.5 ? 1 : 0, transform: 'rotateY(180deg)', borderRadius: 26, background: C.orange, padding: 50, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20}}>
          <Icon name="search" size={200} stroke={2} />
          <H size={84} style={{textAlign: 'center'}}>QUESTIONS</H>
          <div style={{fontFamily: F.head, fontWeight: 900, fontSize: 64, color: 'rgba(255,255,255,0.85)'}}>reveal</div>
        </div>
      </div>
      <div style={{position: 'absolute', left: interpolate(plane, [0, 1], [460, 1200]), top: interpolate(plane, [0, 1], [880, -100]), transform: `rotate(-30deg) scale(${f >= shareAt ? 1 : 0})`}}>
        <Icon name="send" size={150} color={C.white} stroke={1.8} />
      </div>
      <Sfx name="whoosh" from={qAt - 4} vol={0.4} />
      <Sfx name="ding" from={qAt + 8} vol={0.25} />
      <Sfx name="whoosh_low" from={shareAt} vol={0.45} />
    </Stage>
  );
};

// ---------- Reel 5 ----------
const ResumeDoc: React.FC<{mistake: number; f: number; fps: number; start: number; fixed?: boolean}> = ({mistake, f, fps, start, fixed}) => {
  const mark = (show: boolean, top: number, label: string) =>
    show && !fixed ? (
      <div style={{position: 'absolute', left: -20, right: -20, top, height: 120, border: '6px solid #E0301A', borderRadius: 16, background: 'rgba(224,48,26,0.12)', transform: `scale(${pop(f, fps, start + 4)})`}}>
        <div style={{position: 'absolute', right: -10, top: -48, padding: '6px 18px', borderRadius: 999, background: '#E0301A', color: '#fff', fontFamily: F.head, fontWeight: 900, fontSize: 32, display: 'flex', gap: 8, alignItems: 'center'}}>
          <Icon name="x" size={30} stroke={3.4} />
          {label}
        </div>
      </div>
    ) : null;
  return (
    <div style={{position: 'relative', width: 640, height: 860, background: '#F3F3F3', borderRadius: 16, padding: 50, boxShadow: '0 40px 100px rgba(0,0,0,0.6)'}}>
      <div style={{display: 'flex', gap: 24, alignItems: 'center'}}>
        <div style={{width: 100, height: 100, borderRadius: 50, background: '#CCC'}} />
        <div>
          <div style={{height: 28, width: 280, background: '#333', borderRadius: 8}} />
          <div style={{height: 18, width: 200, background: '#AAA', borderRadius: 8, marginTop: 12}} />
        </div>
      </div>
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
        <div key={i} style={{height: 18, width: `${[95, 80, 90, 70, 88, 60, 92, 75, 85][i]}%`, background: '#C9C9C9', borderRadius: 9, marginTop: 24}} />
      ))}
      <div style={{position: 'absolute', left: 50, right: 50, top: 560}}>
        <div style={{fontFamily: F.head, fontWeight: 900, fontSize: 30, color: '#333'}}>PROJECTS</div>
        {fixed ? (
          [0, 1].map((i) => <div key={i} style={{marginTop: 14, height: 40, borderRadius: 10, background: C.orange, opacity: 0.9, display: 'flex', alignItems: 'center', paddingLeft: 16, color: '#fff', fontFamily: F.head, fontWeight: 800, fontSize: 24}}>Project {i + 1} · link</div>)
        ) : (
          <div style={{marginTop: 14, fontFamily: F.head, fontWeight: 600, fontSize: 26, color: '#999'}}>(none)</div>
        )}
      </div>
      <div style={{position: 'absolute', left: 50, top: 760, display: 'flex', gap: 14, alignItems: 'center'}}>
        <Icon name="link" size={40} color={fixed ? C.orange : '#BBB'} stroke={2.4} />
        <div style={{fontFamily: F.head, fontWeight: 700, fontSize: 26, color: fixed ? '#333' : '#BBB'}}>{fixed ? 'github · portfolio' : 'no links'}</div>
      </div>
      {mark(mistake === 0, 540, '0 projects')}
      {mark(mistake === 1, 730, 'no links')}
      {!fixed && mistake === 0 && (
        <div style={{position: 'absolute', right: -40, top: -40, padding: '8px 22px', borderRadius: 999, background: '#E0301A', color: '#fff', fontFamily: F.head, fontWeight: 900, fontSize: 34, transform: `scale(${pop(f, fps, start + 10)})`}}>2 pages</div>
      )}
    </div>
  );
};

const Resume: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const active = currentLine(seg, f, fps);
  const start = at(seg.lines[active].start, seg.from, fps) - seg.from * 0;
  const enter = pop(f, fps, 0);
  const localStart = active === 0 ? 0 : at(seg.lines[active].start, seg.from, fps);
  return (
    <Stage style={{alignItems: 'center', justifyContent: 'center'}}>
      <div style={{transform: `translateY(${(1 - enter) * 500}px) rotate(${(1 - enter) * 8}deg)`}}>
        <ResumeDoc mistake={active} f={f} fps={fps} start={localStart} />
      </div>
      <Kicker style={{position: 'absolute', top: 0, width: '100%', textAlign: 'center'}}>Mistake {active + 1}</Kicker>
      <Sfx name="paper" from={0} vol={0.4} />
      {seg.lines.slice(0, 1).map((l, i) => <Sfx key={i} name="buzz" from={(i === 0 ? 0 : at(l.start, seg.from, fps)) + 4} vol={0.3} />)}
      {start < 0 ? null : null}
    </Stage>
  );
};

const Profile: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const enter = pop(f, fps, 0, {damping: 14, stiffness: 150});
  const blink = Math.floor(f / 8) % 2;
  return (
    <Stage style={{alignItems: 'center', justifyContent: 'center'}}>
      <Kicker style={{position: 'absolute', top: 0, width: '100%', textAlign: 'center'}}>Mistake 3</Kicker>
      <Card style={{width: 860, overflow: 'hidden', transform: `scale(${0.8 + 0.2 * enter})`, opacity: enter}}>
        <div style={{height: 200, background: 'linear-gradient(90deg, #333, #2a2a2a)'}} />
        <div style={{padding: '0 50px 50px'}}>
          <div style={{width: 200, height: 200, borderRadius: 100, background: '#3a3a3a', border: `8px solid ${C.card}`, marginTop: -100, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <Icon name="user" size={120} color={C.dim} />
          </div>
          <H size={64} style={{marginTop: 20}}>Your Name</H>
          <div style={{marginTop: 24, padding: '22px 26px', borderRadius: 16, border: `5px dashed ${blink ? '#E0301A' : 'rgba(224,48,26,0.4)'}`, fontFamily: F.head, fontWeight: 700, fontSize: 40, color: C.dim}}>
            Headline: <span style={{color: '#E0301A'}}>(empty)</span>
          </div>
          <div style={{marginTop: 30, display: 'flex', gap: 16}}>
            {[0, 1, 2].map((i) => <div key={i} style={{height: 22, flex: 1, borderRadius: 11, background: '#333'}} />)}
          </div>
        </div>
      </Card>
      <Sfx name="swish" from={0} vol={0.4} />
      <Sfx name="buzz" from={12} vol={0.3} />
      <Sfx name="buzz" from={20} vol={0.25} />
    </Stage>
  );
};

const Fix: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const items = seg.data.items as string[][];
  const line = seg.lines[0];
  const times = ['one', 'two', 'clear'].map((w, i) => at(i === 0 ? wordTime(line, 'one') : i === 1 ? wordTime(line, 'two') : wordTime(line, 'clear'), seg.from, fps));
  return (
    <Stage style={{alignItems: 'center', justifyContent: 'center', gap: 30}}>
      <Kicker>The fix</Kicker>
      {items.map(([n, label], i) => {
        const q = pop(f, fps, times[i] - 2, {damping: 11, stiffness: 220});
        return (
          <div key={i} style={{display: 'flex', alignItems: 'center', gap: 34, width: 860, padding: '26px 40px', borderRadius: 28, background: C.card, border: `3px solid ${C.orange}`, transform: `translateX(${(1 - q) * (i % 2 ? 1 : -1) * 1000}px)`}}>
            <div style={{fontFamily: F.head, fontWeight: 900, fontSize: 150, color: C.orange, lineHeight: 1, width: 120, textAlign: 'center'}}>{n}</div>
            <H size={66}>{label}</H>
            <div style={{marginLeft: 'auto'}}>
              <Icon name="check" size={80} color={C.orange} stroke={3} />
            </div>
          </div>
        );
      })}
      {times.slice(0, 1).map((t, i) => <Sfx key={i} name="whip" from={t - 2} vol={0.35} rate={0.9 + i * 0.15} />)}
      <Sfx name="success" from={times[2] + 6} vol={0.3} />
    </Stage>
  );
};

// ---------- Reel 6 ----------
const CHIP_ICONS = ['chart', 'ai', 'bug', 'cloud', 'shield'];
const Chips: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const items = (seg.lines[0].visual as any).items as string[];
  const first = seg.lines[0];
  const keys = ['Data', 'AI', 'Software', 'Cloud', 'Security'];
  const times = keys.map((k) => at(wordTime(first, k), seg.from, fps));
  const crossLine = seg.lines[1];
  const crossAt = crossLine ? at(crossLine.start, seg.from, fps) : 99999;
  const cross = ease(f, crossAt, crossAt + 12);
  const pos = [[70, 60], [560, 170], [110, 380], [600, 500], [240, 700]];
  return (
    <Stage>
      {items.map((it, i) => {
        const q = pop(f, fps, times[i] - 3, {damping: 10, stiffness: 200});
        const float = Math.sin(f / 15 + i) * 8;
        return (
          <div key={i} style={{position: 'absolute', left: pos[i][0], top: pos[i][1] + float, display: 'flex', alignItems: 'center', gap: 20, padding: '26px 38px', borderRadius: 999, background: C.card, border: `3px solid ${C.orange}`, transform: `scale(${q * (1 - 0.25 * cross)})`, opacity: 1 - cross * 0.6, boxShadow: `0 0 40px rgba(251,70,37,${0.25 * q})`}}>
            <Icon name={CHIP_ICONS[i]} size={64} color={C.orange} stroke={2.2} />
            <H size={52}>{it}</H>
          </div>
        );
      })}
      {cross > 0 && (
        <div style={{position: 'absolute', top: 380, width: '100%', textAlign: 'center', transform: `scale(${pop(f, fps, crossAt + 4, {damping: 10, stiffness: 200})})`}}>
          <div style={{display: 'inline-block', padding: '24px 50px', background: C.orange, borderRadius: 24, transform: 'rotate(-4deg)'}}>
            <H size={84}>NOT ALL 5</H>
          </div>
        </div>
      )}
      {times.slice(0, 1).map((t, i) => <Sfx key={i} name="pop" from={t - 3} vol={0.35} rate={0.8 + i * 0.12} />)}
      <Sfx name="drop" from={crossAt} vol={0.5} />
      <Sfx name="stamp" from={crossAt + 4} vol={0.35} />
    </Stage>
  );
};

const Deep: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const dur = seg.to - seg.from;
  const layers = ['Basics', 'Real tools', 'Projects', 'Real data', 'Depth'];
  const drill = ease(f, 10, dur - 6, 0, 1, Easing.inOut(Easing.quad));
  const enter = pop(f, fps, 0);
  return (
    <Stage style={{alignItems: 'center'}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 20, padding: '26px 44px', borderRadius: 999, background: C.orange, transform: `scale(${0.6 + 0.4 * enter})`, boxShadow: `0 0 70px ${C.glow}`}}>
        <Icon name="chart" size={70} stroke={2.4} />
        <H size={64}>{seg.data.skill}</H>
      </div>
      <div style={{marginTop: 30, fontFamily: F.head, fontWeight: 700, fontSize: 34, color: C.dim}}>(or any one you pick)</div>
      <div style={{position: 'relative', marginTop: 40, width: 760, height: 700, overflow: 'hidden', borderRadius: 30, border: `3px solid ${C.line}`}}>
        {layers.map((l, i) => {
          const lit = drill > (i + 0.5) / layers.length;
          return (
            <div key={i} style={{height: 140, display: 'flex', alignItems: 'center', padding: '0 40px', gap: 24, borderBottom: `2px solid ${C.line}`, background: lit ? `rgba(251,70,37,${0.12 + i * 0.12})` : 'transparent'}}>
              <div style={{fontFamily: F.head, fontWeight: 900, fontSize: 36, color: lit ? C.white : C.dim, width: 70}}>{`L${i + 1}`}</div>
              <H size={50} style={{color: lit ? C.white : 'rgba(255,255,255,0.3)'}}>{l}</H>
            </div>
          );
        })}
        <div style={{position: 'absolute', right: 40, top: 0, width: 16, height: 700 * drill, background: C.orange, borderRadius: 8}} />
        <div style={{position: 'absolute', right: 22, top: 700 * drill - 26, width: 52, height: 52, borderRadius: 26, background: C.white, boxShadow: `0 0 30px ${C.orange}`}} />
      </div>
      <Sfx name="whoosh" from={0} vol={0.35} />
      {layers.slice(0, 1).map((_, i) => <Sfx key={i} name="click" from={Math.round(10 + ((i + 0.5) / layers.length) * (dur - 16))} vol={0.4} rate={1.2 - i * 0.08} />)}
    </Stage>
  );
};

const Team: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const enter = pop(f, fps, 0);
  const line = seg.lines[0];
  const teamAt = at(wordTime(line, 'team'), seg.from, fps);
  return (
    <Stage style={{alignItems: 'center', justifyContent: 'center', gap: 40}}>
      <div style={{width: 220, height: 220, borderRadius: 50, background: C.card, border: `4px solid ${C.orange}`, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${enter}) rotate(${(1 - enter) * -30}deg)`}}>
        <Icon name="briefcase" size={140} color={C.orange} stroke={1.8} />
      </div>
      <H size={76} style={{textAlign: 'center', opacity: enter}}>For founders & teams</H>
      <div style={{display: 'flex', gap: 22}}>
        {[0, 1, 2, 3, 4].map((i) => {
          const on = f >= teamAt - 8 + i * 3;
          const q = pop(f, fps, teamAt - 8 + i * 3, {damping: 9, stiffness: 240});
          return (
            <div key={i} style={{width: 140, height: 140, borderRadius: 70, background: on ? C.orange : C.card, border: `4px solid ${on ? C.orange : C.line}`, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${on ? 0.85 + 0.15 * q : 0.85})`}}>
              <Icon name="user" size={84} color={on ? '#fff' : C.dim} />
            </div>
          );
        })}
      </div>
      <div style={{fontFamily: F.head, fontWeight: 800, fontSize: 44, color: C.white, opacity: ease(f, teamAt + 8, teamAt + 16)}}>
        One skill. <span style={{color: C.orange}}>Whole team.</span>
      </div>
      <Sfx name="boom_soft" from={0} vol={0.4} />
      {[0, 1, 2, 3, 4].slice(0, 1).map((i) => <Sfx key={i} name="pop2" from={teamAt - 8 + i * 3} vol={0.25} rate={0.8 + i * 0.1} />)}
    </Stage>
  );
};

// ---------- Reel 7 ----------
const Table: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const tips = (seg.lines[0].visual as any).tips as string[];
  const active = currentLine(seg, f, fps);
  const cx = 540;
  const cy = 360;
  const R = 280;
  const seats = [0, 1, 2, 3, 4, 5].map((i) => {
    const a = Math.PI / 2 + (i * 2 * Math.PI) / 6;
    return [cx + R * Math.cos(a), cy + R * Math.sin(a)];
  });
  const tipStart = active === 0 ? 0 : at(seg.lines[active].start, seg.from, fps);
  const t = f - tipStart;
  const enter = pop(f, fps, 0);
  return (
    <Stage>
      <div style={{position: 'absolute', left: cx - 190, top: cy - 190, width: 380, height: 380, borderRadius: 190, background: 'radial-gradient(circle, #2a2a2a, #1c1c1c)', border: `3px solid ${C.line}`, transform: `scale(${enter})`}} />
      {seats.map(([x, y], i) => {
        const me = i === 0;
        const speaking = (active === 0 && me) || (active === 1 && i === 2 && t < 18) || (active === 1 && me && t >= 18) || (active === 2 && me);
        const q = pop(f, fps, i * 2);
        return (
          <div key={i} style={{position: 'absolute', left: x - 70, top: y - 70, width: 140, height: 140, borderRadius: 70, background: me ? C.orange : '#2E2E2E', border: `5px solid ${speaking ? C.white : 'transparent'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${q * (speaking ? 1.1 + 0.04 * Math.sin(f / 2) : 1)})`, boxShadow: speaking ? `0 0 50px ${C.glow}` : 'none'}}>
            <Icon name="user" size={80} color={me ? '#fff' : C.dim} />
            {me && <div style={{position: 'absolute', bottom: -48, fontFamily: F.head, fontWeight: 900, fontSize: 32, color: C.white}}>YOU</div>}
          </div>
        );
      })}
      {active === 1 && t < 18 && (
        <div style={{position: 'absolute', left: seats[0][0] + 60, top: seats[0][1] - 40, opacity: ease(t, 0, 6)}}>
          <Icon name="ear" size={90} color={C.orange} stroke={2.2} />
        </div>
      )}
      <div style={{position: 'absolute', top: 800, left: 80, right: 80, display: 'flex', gap: 16, justifyContent: 'center'}}>
        {tips.map((tip, i) => {
          const on = i === active;
          const seen = i <= active;
          const q = pop(f, fps, i === 0 ? 0 : at(seg.lines[i].start, seg.from, fps));
          return (
            <div key={i} style={{flex: 1, padding: '20px 16px', borderRadius: 22, background: on ? C.orange : C.card, border: `3px solid ${on ? C.orange : C.line}`, opacity: seen ? 1 : 0.3, transform: `translateY(${seen ? (1 - q) * 60 : 0}px)`, textAlign: 'center'}}>
              <div style={{fontFamily: F.head, fontWeight: 900, fontSize: 28, color: on ? 'rgba(255,255,255,0.85)' : C.orange}}>TIP {i + 1}</div>
              <div style={{fontFamily: F.head, fontWeight: 800, fontSize: 34, color: C.white, marginTop: 6, lineHeight: 1.15}}>{tip}</div>
            </div>
          );
        })}
      </div>
      {seg.lines.slice(0, 1).map((l, i) => <Sfx key={i} name="notif" from={i === 0 ? 4 : at(l.start, seg.from, fps)} vol={0.25} rate={1 + i * 0.12} />)}
    </Stage>
  );
};

const Pitch: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const line = seg.lines[0];
  const a1 = at(wordTime(line, 'meetings'), seg.from, fps) - 4;
  const a2 = at(wordTime(line, 'pitches'), seg.from, fps) - 4;
  const card = (icon: string, title: string, start: number, dir: number) => {
    const q = pop(f, fps, start, {damping: 13, stiffness: 170});
    return (
      <Card style={{width: 860, padding: '40px 50px', display: 'flex', alignItems: 'center', gap: 40, transform: `translateX(${(1 - q) * dir * 1100}px)`}}>
        <div style={{width: 160, height: 160, borderRadius: 40, background: 'rgba(251,70,37,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <Icon name={icon} size={110} color={C.orange} stroke={1.8} />
        </div>
        <H size={72}>{title}</H>
      </Card>
    );
  };
  return (
    <Stage style={{alignItems: 'center', justifyContent: 'center', gap: 40}}>
      <Kicker>Not just for GDs</Kicker>
      {card('team', 'Team meetings', Math.min(a1, 4), -1)}
      {card('board', 'Client pitches', a2, 1)}
      <Sfx name="whoosh" from={Math.min(a1, 4)} vol={0.35} />
      <Sfx name="whoosh_low" from={a2} vol={0.35} />
    </Stage>
  );
};

const Meter: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const line = seg.lines[0];
  const strike = at(wordTime(line, 'talent'), seg.from, fps) + 6;
  const fillStart = at(wordTime(line, 'practice'), seg.from, fps) - 4;
  const s = ease(f, strike, strike + 8);
  const fill = ease(f, fillStart, fillStart + 22, 0, 1, Easing.out(Easing.quad));
  return (
    <Stage style={{alignItems: 'center', justifyContent: 'center', gap: 50}}>
      <div style={{position: 'relative'}}>
        <H size={120} style={{color: C.dim}}>TALENT</H>
        <div style={{position: 'absolute', left: -20, top: '50%', height: 16, width: `${s * 110}%`, background: C.orange, transform: 'rotate(-6deg)', borderRadius: 8}} />
      </div>
      <H size={140} style={{color: C.orange, opacity: ease(f, fillStart, fillStart + 6), transform: `scale(${pop(f, fps, fillStart)})`}}>PRACTICE</H>
      <div style={{width: 820}}>
        <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: F.head, fontWeight: 800, fontSize: 36, color: C.dim, marginBottom: 14}}>
          <span>Confidence</span>
          <span style={{color: C.white}}>{Math.round(fill * 100)}%</span>
        </div>
        <div style={{height: 46, borderRadius: 23, background: C.card, border: `3px solid ${C.line}`, overflow: 'hidden'}}>
          <div style={{height: '100%', width: `${fill * 100}%`, background: `linear-gradient(90deg, #B9301A, ${C.orange})`, borderRadius: 23}} />
        </div>
        <div style={{display: 'flex', justifyContent: 'space-between', marginTop: 14}}>
          {[1, 2, 3, 4, 5].map((i) => <div key={i} style={{fontFamily: F.head, fontWeight: 800, fontSize: 28, color: fill * 5 >= i ? C.orange : 'rgba(255,255,255,0.25)'}}>rep {i}</div>)}
        </div>
      </div>
      <Sfx name="zap" from={strike} vol={0.35} />
      <Sfx name="counter" from={fillStart} vol={0.3} />
      <Sfx name="ding" from={fillStart + 22} vol={0.3} />
    </Stage>
  );
};

// ---------- Reel 8 ----------
const Cliff: React.FC<{side: 'l' | 'r'; title: string; sub: string; q: number}> = ({side, title, sub, q}) => (
  <div style={{position: 'absolute', [side === 'l' ? 'left' : 'right']: 0, top: 380, width: 380, height: 640, background: 'linear-gradient(180deg, #2A2A2A, #161616)', borderRadius: side === 'l' ? '0 30px 0 0' : '30px 0 0 0', transform: `translateX(${(1 - q) * (side === 'l' ? -400 : 400)}px)`, padding: 30, borderTop: `6px solid ${side === 'l' ? C.white : C.orange}`}}>
    <div style={{position: 'absolute', top: -230, left: 0, right: 0, textAlign: 'center'}}>
      <Icon name={side === 'l' ? 'cap' : 'briefcase'} size={110} color={side === 'l' ? C.white : C.orange} stroke={1.8} />
      <H size={52} style={{marginTop: 4}}>{title}</H>
    </div>
    <div style={{fontFamily: F.head, fontWeight: 700, fontSize: 34, color: C.dim, lineHeight: 1.4, textAlign: 'center'}}>{sub}</div>
  </div>
);

const Gap: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const line = seg.lines[0];
  const ind = at(wordTime(line, 'Industry'), seg.from, fps) - 4;
  return (
    <Stage>
      <Cliff side="l" title="College" sub="theory" q={pop(f, fps, 0)} />
      <Cliff side="r" title="Industry" sub={'tools\nspeed\nproof'.split('\n').join(' · ')} q={pop(f, fps, ind)} />
      <div style={{position: 'absolute', left: 380, right: 380, top: 440, textAlign: 'center', fontFamily: F.head, fontWeight: 900, fontSize: 64, color: C.orange, opacity: ease(f, ind + 10, ind + 18)}}>GAP</div>
      {Array.from({length: 14}).map((_, i) => {
        const y = ((f * (4 + (i % 4)) + i * 70) % 700) + 400;
        return <div key={i} style={{position: 'absolute', left: 400 + random(i) * 270, top: y, width: 10, height: 10, borderRadius: 5, background: 'rgba(255,255,255,0.25)'}} />;
      })}
      <Sfx name="whoosh_low" from={0} vol={0.35} />
      <Sfx name="whoosh" from={ind} vol={0.35} />
      <Sfx name="drop" from={ind + 10} vol={0.3} />
    </Stage>
  );
};

const Bridge: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const dur = seg.to - seg.from;
  const planks = 8;
  const build = ease(f, 4, Math.min(dur - 10, 40));
  const runner = ease(f, 40, dur - 4, 0, 1, Easing.inOut(Easing.cubic));
  return (
    <Stage>
      <Cliff side="l" title="College" sub="theory" q={1} />
      <Cliff side="r" title="Industry" sub="tools · speed · proof" q={1} />
      {Array.from({length: planks}).map((_, i) => {
        const on = build * planks > i;
        const q = pop(f, fps, 4 + (i * Math.min(dur - 14, 36)) / planks, {damping: 10, stiffness: 260});
        return <div key={i} style={{position: 'absolute', left: 380 + i * (320 / planks) + 2, top: 380, width: 320 / planks - 4, height: 34, background: C.orange, borderRadius: 4, opacity: on ? 1 : 0, transform: `translateY(${(1 - q) * -120}px)`}} />;
      })}
      <Img src={staticFile('dnz-brand/mark-chevron.png')} style={{position: 'absolute', left: 120 + runner * 600 - 260, top: 230, height: 140, opacity: f > 38 ? 1 : 0, filter: 'brightness(1.4)'}} />
      <div style={{position: 'absolute', top: 1060 - 300, left: 60, right: 60, display: 'flex', justifyContent: 'center', gap: 16, opacity: ease(f, 20, 30)}}>
        {['Data', 'AI', 'Testing'].map((t, i) => (
          <div key={t} style={{padding: '14px 30px', borderRadius: 999, background: C.bg, border: `3px solid ${C.orange}`, fontFamily: F.head, fontWeight: 900, fontSize: 40, color: C.white, transform: `scale(${pop(f, fps, 20 + i * 4)})`}}>{t}</div>
        ))}
      </div>
      <div style={{position: 'absolute', top: 870, width: '100%', textAlign: 'center', fontFamily: F.head, fontWeight: 800, fontSize: 38, color: C.dim, opacity: ease(f, 30, 40)}}>project-based training</div>
      {Array.from({length: planks}).slice(0, 1).map((_, i) => <Sfx key={i} name="click" from={Math.round(4 + (i * Math.min(dur - 14, 36)) / planks)} vol={0.4} rate={0.8 + i * 0.06} />)}
      <Sfx name="whip" from={40} vol={0.4} />
      <Sfx name="impact" from={Math.round(dur - 6)} vol={0.3} />
    </Stage>
  );
};

const Audience: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const line = seg.lines[0];
  const keys: [string, string, string][] = [['students', 'cap', 'Students'], ['professionals', 'laptop', 'Professionals'], ['business', 'team', 'Business teams']];
  const times = keys.map(([k]) => at(wordTime(line, k), seg.from, fps) - 3);
  const locAt = at(wordTime(line, 'Online'), seg.from, fps) - 3;
  return (
    <Stage style={{alignItems: 'center', gap: 26, paddingTop: 20}}>
      {keys.map(([, icon, label], i) => {
        const q = pop(f, fps, times[i], {damping: 13, stiffness: 190});
        return (
          <Card key={i} style={{width: 860, padding: '28px 40px', display: 'flex', alignItems: 'center', gap: 30, transform: `perspective(1400px) rotateX(${(1 - q) * -80}deg)`, opacity: q > 0.03 ? 1 : 0}}>
            <div style={{width: 120, height: 120, borderRadius: 30, background: C.orange, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              <Icon name={icon} size={80} stroke={2} />
            </div>
            <H size={64}>{label}</H>
          </Card>
        );
      })}
      <div style={{display: 'flex', gap: 18, marginTop: 20, flexWrap: 'wrap', justifyContent: 'center', width: 900}}>
        {[['globe', 'Online'], ['pin', 'Chennai'], ['pin', 'Pondicherry']].map(([ic, t], i) => {
          const q = pop(f, fps, locAt + i * 8);
          return (
            <div key={t} style={{display: 'flex', alignItems: 'center', gap: 10, padding: '14px 26px', borderRadius: 999, border: `3px solid ${C.line}`, background: '#1A1A1A', transform: `scale(${q})`}}>
              <Icon name={ic} size={44} color={C.orange} stroke={2.2} />
              <div style={{fontFamily: F.head, fontWeight: 800, fontSize: 38, color: C.white}}>{t}</div>
            </div>
          );
        })}
      </div>
      {times.slice(0, 1).map((t, i) => <Sfx key={i} name="swish" from={t} vol={0.35} rate={0.9 + i * 0.1} />)}
      {[0, 1, 2].slice(0, 1).map((i) => <Sfx key={'l' + i} name="pop" from={locAt + i * 8} vol={0.25} rate={1 + i * 0.1} />)}
    </Stage>
  );
};

const Counter: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const v = Math.round(ease(f, 0, 34, 0, 1, Easing.out(Easing.cubic)) * seg.data.value);
  const done = f >= 34;
  const burst = ease(f, 34, 50);
  return (
    <Stage style={{alignItems: 'center', justifyContent: 'center'}}>
      <div style={{position: 'absolute', width: 300 + burst * 900, height: 300 + burst * 900, borderRadius: '50%', border: `8px solid rgba(251,70,37,${1 - burst})`}} />
      <H size={250} style={{letterSpacing: -4, color: done ? C.orange : C.white, textShadow: done ? `0 0 60px ${C.glow}` : 'none'}}>
        {v.toLocaleString('en-IN')}
        {done ? '+' : ''}
      </H>
      <H size={64} style={{marginTop: 10}}>{seg.data.label}</H>
      <div style={{display: 'flex', gap: 40, marginTop: 50, opacity: ease(f, 36, 46)}}>
        {[['50+', 'trainers'], ['20+', 'courses']].map(([n, l]) => (
          <div key={l} style={{textAlign: 'center'}}>
            <H size={72} style={{color: C.white}}>{n}</H>
            <div style={{fontFamily: F.head, fontWeight: 700, fontSize: 32, color: C.dim}}>{l}</div>
          </div>
        ))}
      </div>
      <Sfx name="counter" from={0} vol={0.4} />
      <Sfx name="impact" from={34} vol={0.45} />
    </Stage>
  );
};

export const SCENES: Record<string, React.FC<any>> = {
  title: Title,
  cards3: Cards3,
  door: Door,
  cta: Cta,
  stairs: Stairs,
  equation: Equation,
  stamp: Stamp,
  loop: Loop,
  graph: Graph,
  morph: Morph,
  checklist: Checklist,
  brochure: Brochure,
  resume: Resume,
  profile: Profile,
  fix: Fix,
  chips: Chips,
  deep: Deep,
  team: Team,
  table: Table,
  pitch: Pitch,
  meter: Meter,
  gap: Gap,
  bridge: Bridge,
  audience: Audience,
  counter: Counter,
  ...AGENT_SCENES,
  ...NETWORK_SCENES,
};
