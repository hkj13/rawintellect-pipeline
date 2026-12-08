// Scenes for the "AI that talks vs AI that acts" explainer reel.
// One soft sound at most per scene; motion is slow and eased.
import React from 'react';
import {AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Icon} from './icons';
import {C, Card, F, Kicker, Seg, Sfx, at, currentLine, ease, pop, wordTime} from './kit';

type P = {seg: Seg};
const useT = () => ({f: useCurrentFrame(), fps: useVideoConfig().fps});
const H: React.FC<{children: React.ReactNode; size?: number; style?: React.CSSProperties}> = ({children, size = 80, style}) => (
  <div style={{fontFamily: F.head, fontWeight: 900, fontSize: size, color: C.white, lineHeight: 1.08, ...style}}>{children}</div>
);
const Stage: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
  <AbsoluteFill style={{top: 300, height: 1020, ...style}}>{children}</AbsoluteFill>
);
const Pill: React.FC<{children: React.ReactNode; on?: boolean; style?: React.CSSProperties}> = ({children, on, style}) => (
  <div style={{display: 'inline-flex', alignItems: 'center', gap: 14, padding: '14px 28px', borderRadius: 999, background: on ? C.orange : 'rgba(31,31,31,0.92)', border: `2px solid ${on ? C.orange : C.line}`, fontFamily: F.head, fontWeight: 800, fontSize: 38, color: C.white, ...style}}>
    {children}
  </div>
);
// on-screen key text (Hk's "Text:" lines), in a glass bar
const KeyText: React.FC<{children: React.ReactNode; delay?: number; top?: number}> = ({children, delay = 0, top = 0}) => {
  const {f, fps} = useT();
  const q = pop(f, fps, delay);
  return (
    <div style={{position: 'absolute', top, left: 70, right: 70, display: 'flex', justifyContent: 'center', opacity: q, transform: `translateY(${(1 - q) * 30}px)`}}>
      <div style={{padding: '18px 34px', borderRadius: 22, background: 'rgba(20,20,20,0.82)', border: `2px solid ${C.orange}`, fontFamily: F.head, fontWeight: 900, fontSize: 46, color: C.white, textAlign: 'center', backdropFilter: 'blur(8px)'}}>{children}</div>
    </div>
  );
};

const Versus: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const line = seg.lines[0];
  const actAt = at(wordTime(line, 'acts'), seg.from, fps) - 6;
  const a = pop(f, fps, 0);
  const b = pop(f, fps, actAt);
  const side = (q: number, icon: string, title: string, sub: string, on: boolean, dir: number) => (
    <Card style={{width: 430, height: 520, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 22, opacity: q, transform: `translateX(${(1 - q) * dir * 200}px) perspective(1200px) rotateY(${(1 - q) * dir * -25}deg)`, borderColor: on ? C.orange : C.line, boxShadow: on ? `0 0 70px ${C.glow}` : undefined, background: on ? 'linear-gradient(160deg, rgba(251,70,37,0.25), rgba(20,20,20,0.9))' : 'rgba(25,25,25,0.85)'}}>
      <Icon name={icon} size={130} color={on ? C.orange : C.white} stroke={1.6} />
      <H size={64}>{title}</H>
      <div style={{fontFamily: F.head, fontWeight: 700, fontSize: 32, color: C.dim}}>{sub}</div>
    </Card>
  );
  return (
    <Stage style={{alignItems: 'center', justifyContent: 'center'}}>
      <div style={{display: 'flex', gap: 40, alignItems: 'center'}}>
        {side(a, 'chat', 'TALKS', 'answers', false, -1)}
        {side(b, 'tools', 'ACTS', 'gets it done', true, 1)}
      </div>
      <div style={{position: 'absolute', top: 470, left: 516, width: 48, height: 48, borderRadius: 24, background: C.bg, border: `2px solid ${C.line}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.head, fontWeight: 900, fontSize: 20, color: C.dim, opacity: b}}>VS</div>
      <Sfx name="whoosh_low" from={actAt} vol={0.25} />
    </Stage>
  );
};

const Chat: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const step = currentLine(seg, f, fps);
  const s1 = seg.lines[1] ? at(seg.lines[1].start, seg.from, fps) : 9999;
  const enter = pop(f, fps, 0);
  const bubble = (mine: boolean, q: number, children: React.ReactNode) => (
    <div style={{alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: 700, transform: `translateY(${(1 - q) * 40}px)`, opacity: q, background: mine ? C.orange : '#262626', borderRadius: mine ? '36px 36px 10px 36px' : '36px 36px 36px 10px', padding: '24px 30px', fontFamily: F.head, fontWeight: 700, fontSize: 36, color: C.white, lineHeight: 1.3}}>
      {children}
    </div>
  );
  const rows = [['plane', 'Flight 6:10 AM', '₹3,450'], ['plane', 'Flight 9:40 AM', '₹3,980'], ['door', 'Hotel near MG Road', '₹2,900']];
  return (
    <Stage style={{alignItems: 'center'}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 16, opacity: enter}}>
        <div style={{width: 96, height: 96, borderRadius: 48, background: 'linear-gradient(135deg, #ff9a7a, #FB4625)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.head, fontWeight: 900, fontSize: 44, color: '#fff'}}>P</div>
        <div>
          <H size={54}>Priya</H>
          <div style={{fontFamily: F.head, fontWeight: 700, fontSize: 30, color: C.dim}}>Chennai → Bangalore</div>
        </div>
      </div>
      <Card style={{marginTop: 34, width: 880, padding: 34, display: 'flex', flexDirection: 'column', gap: 22, background: 'rgba(25,25,25,0.9)', opacity: enter}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 12, fontFamily: F.head, fontWeight: 800, fontSize: 28, color: C.dim}}>
          <Icon name="chat" size={34} color={C.dim} /> AI chatbot
        </div>
        {bubble(true, pop(f, fps, 10), 'Plan my Chennai to Bangalore trip')}
        {step >= 1 &&
          bubble(false, pop(f, fps, s1 + 4), (
            <div style={{display: 'flex', flexDirection: 'column', gap: 12}}>
              <div>Here are some options:</div>
              {rows.map(([ic, t, p], i) => (
                <div key={i} style={{display: 'flex', alignItems: 'center', gap: 14, opacity: ease(f, s1 + 14 + i * 8, s1 + 22 + i * 8)}}>
                  <div style={{width: 12, height: 12, borderRadius: 6, background: C.orange}} />
                  <span style={{flex: 1}}>{t}</span>
                  <span style={{color: C.orange}}>{p}</span>
                </div>
              ))}
            </div>
          ))}
      </Card>
      <Sfx name="pop2" from={10} vol={0.2} />
    </Stage>
  );
};

const Tabs: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const line = seg.lines[0];
  const tabsAt = at(wordTime(line, 'eight'), seg.from, fps) - 4;
  const n = Math.min(8, Math.max(0, Math.floor((f - tabsAt) / 5) + 1));
  const tasks = [['compares', 'Compare'], ['books', 'Book'], ['pays', 'Pay'], ['reminders', 'Reminders']];
  return (
    <Stage style={{alignItems: 'center'}}>
      <div style={{position: 'relative', width: 900, height: 520}}>
        {Array.from({length: 8}).map((_, i) => {
          const q = pop(f, fps, tabsAt + i * 5);
          return (
            <div key={i} style={{position: 'absolute', left: 40 + i * 26, top: 30 + i * 34, width: 640, height: 300, borderRadius: 18, background: '#1E1E1E', border: `2px solid ${C.line}`, boxShadow: '0 20px 50px rgba(0,0,0,0.5)', opacity: q, transform: `translateY(${(1 - q) * 60}px) rotate(${(i - 4) * 0.6}deg)`}}>
              <div style={{height: 44, borderRadius: '18px 18px 0 0', background: '#2A2A2A', display: 'flex', alignItems: 'center', padding: '0 18px', gap: 10}}>
                {[0, 1, 2].map((k) => <div key={k} style={{width: 12, height: 12, borderRadius: 6, background: '#444'}} />)}
                <div style={{marginLeft: 14, height: 18, width: 220, borderRadius: 9, background: '#3a3a3a'}} />
              </div>
              {[0, 1, 2].map((k) => <div key={k} style={{margin: '22px 24px 0', height: 18, width: `${70 - k * 15}%`, borderRadius: 9, background: '#2f2f2f'}} />)}
            </div>
          );
        })}
        <div style={{position: 'absolute', right: 0, top: 0, width: 170, height: 170, borderRadius: 85, background: C.orange, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: n > 0 ? 1 : 0, boxShadow: `0 0 60px ${C.glow}`}}>
          <H size={84}>{n}</H>
          <div style={{fontFamily: F.head, fontWeight: 800, fontSize: 26, color: '#fff', marginTop: -6}}>tabs</div>
        </div>
      </div>
      <div style={{display: 'flex', gap: 14, flexWrap: 'wrap', justifyContent: 'center', width: 920, marginTop: 30}}>
        {tasks.map(([k, label]) => {
          const t = at(wordTime(line, k), seg.from, fps) - 3;
          const q = pop(f, fps, t);
          return (
            <Pill key={k} style={{opacity: q, transform: `scale(${0.8 + 0.2 * q})`}}>
              <Icon name="user" size={34} color={C.orange} /> {label}
            </Pill>
          );
        })}
      </div>
      <div style={{marginTop: 20, fontFamily: F.head, fontWeight: 800, fontSize: 36, color: C.dim, opacity: ease(f, at(wordTime(line, 'herself'), seg.from, fps), at(wordTime(line, 'herself'), seg.from, fps) + 8)}}>…all by herself</div>
      <Sfx name="paper" from={tabsAt} vol={0.2} />
    </Stage>
  );
};

const Advice: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const q = pop(f, fps, 0);
  const line = seg.lines[0];
  const actAt = at(wordTime(line, 'act'), seg.from, fps) - 4;
  const x = ease(f, actAt, actAt + 10);
  return (
    <Stage style={{alignItems: 'center', justifyContent: 'center', gap: 50}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 40, opacity: q}}>
        <div style={{width: 230, height: 230, borderRadius: 60, background: 'rgba(31,31,31,0.9)', border: `3px solid ${C.line}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <Icon name="chat" size={140} stroke={1.5} />
        </div>
        <div style={{position: 'relative', width: 230, height: 230, borderRadius: 60, background: 'rgba(31,31,31,0.9)', border: `3px solid ${C.line}`, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0.6}}>
          <Icon name="tools" size={130} stroke={1.5} color={C.dim} />
          <div style={{position: 'absolute', width: 300 * x, height: 12, background: C.orange, borderRadius: 6, transform: 'rotate(-35deg)'}} />
        </div>
      </div>
      <KeyText delay={10} top={760}>Chatbot = advice only</KeyText>
    </Stage>
  );
};

const Tct: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const l1 = seg.lines[1];
  const nodes: [string, string, string][] = [['plans', 'Think', 'ai'], ['tools', 'Use tools', 'tools'], ['completes', 'Act', 'check']];
  const times = nodes.map(([k]) => (l1 ? at(wordTime(l1, k), seg.from, fps) - 4 : 9999));
  const intro = pop(f, fps, 0);
  return (
    <Stage style={{alignItems: 'center'}}>
      <Kicker style={{opacity: intro}}>What an AI agent does</Kicker>
      <H size={96} style={{marginTop: 10, opacity: intro, transform: `scale(${0.9 + 0.1 * intro})`}}>
        AI <span style={{color: C.orange}}>AGENT</span>
      </H>
      <div style={{marginTop: 60, display: 'flex', flexDirection: 'column', gap: 26, width: 820}}>
        {nodes.map(([, label, icon], i) => {
          const q = pop(f, fps, times[i]);
          const on = f >= times[i];
          return (
            <div key={i} style={{display: 'flex', alignItems: 'center', gap: 28, opacity: 0.25 + 0.75 * q, transform: `perspective(1200px) rotateX(${(1 - q) * 40}deg)`}}>
              <div style={{width: 130, height: 130, borderRadius: 34, background: on ? C.orange : 'rgba(31,31,31,0.9)', border: `3px solid ${on ? C.orange : C.line}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: on ? `0 0 50px ${C.glow}` : 'none'}}>
                <Icon name={icon} size={76} stroke={2} />
              </div>
              <H size={66}>{label}</H>
              {i < 2 && <div style={{marginLeft: 'auto', fontFamily: F.head, fontWeight: 900, fontSize: 60, color: C.orange, opacity: q}}>↓</div>}
            </div>
          );
        })}
      </div>
      <Sfx name="shimmer" from={0} vol={0.2} />
    </Stage>
  );
};

const Workflow: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const l1 = seg.lines[1];
  const steps: [string, string, string][] = [
    ['searches', 'Search flights', 'search'],
    ['compares', 'Compare prices', 'chart'],
    ['books', 'Book the ticket', 'plane'],
    ['calendar', 'Add to calendar', 'cal'],
    ['emails', 'Email the hotel', 'send'],
  ];
  const times = steps.map(([k]) => (l1 ? at(wordTime(l1, k), seg.from, fps) - 3 : 9999));
  const cmd = pop(f, fps, 6);
  return (
    <Stage style={{alignItems: 'center'}}>
      <div style={{alignSelf: 'flex-end', marginRight: 80, maxWidth: 760, background: C.orange, borderRadius: '36px 36px 10px 36px', padding: '24px 32px', fontFamily: F.head, fontWeight: 800, fontSize: 42, color: '#fff', opacity: cmd, transform: `translateY(${(1 - cmd) * 40}px)`}}>
        "Book me the cheapest Friday trip."
      </div>
      <div style={{marginTop: 40, width: 880, display: 'flex', flexDirection: 'column', gap: 16}}>
        {steps.map(([, label, icon], i) => {
          const q = pop(f, fps, times[i]);
          const done = f >= times[i] + 14;
          return (
            <div key={i} style={{display: 'flex', alignItems: 'center', gap: 22, padding: '18px 26px', borderRadius: 22, background: 'rgba(28,28,28,0.9)', border: `2px solid ${done ? C.orange : C.line}`, opacity: f >= times[i] ? 0.3 + 0.7 * q : 0.18}}>
              <div style={{width: 70, height: 70, borderRadius: 18, background: 'rgba(251,70,37,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                {icon === 'plane' || icon === 'cal' ? (
                  <div style={{fontSize: 40}}>{icon === 'plane' ? '✈' : '🗓'}</div>
                ) : (
                  <Icon name={icon} size={44} color={C.orange} stroke={2.2} />
                )}
              </div>
              <div style={{flex: 1, fontFamily: F.head, fontWeight: 800, fontSize: 42, color: C.white}}>{label}</div>
              <div style={{width: 56, height: 56, borderRadius: 28, border: `3px solid ${done ? C.orange : C.line}`, background: done ? C.orange : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                {done && <Icon name="check" size={36} stroke={3} />}
              </div>
            </div>
          );
        })}
      </div>
      <div style={{marginTop: 26, fontFamily: F.head, fontWeight: 800, fontSize: 34, color: C.dim, opacity: l1 ? ease(f, times[4] + 16, times[4] + 26) : 0}}>Agent = Think → Use tools → Act</div>
      <Sfx name="whoosh" from={6} vol={0.2} />
    </Stage>
  );
};

const Manual: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const l1 = seg.lines[1];
  const s1 = l1 ? at(l1.start, seg.from, fps) : 9999;
  const tasks = ['Reports', 'Emails', 'Testing'];
  const stamp = l1 ? at(wordTime(l1, 'manual'), seg.from, fps) - 4 : 9999;
  const st = ease(f, stamp, stamp + 6);
  return (
    <Stage style={{alignItems: 'center'}}>
      <Kicker>Without agents</Kicker>
      <div style={{marginTop: 30, display: 'flex', alignItems: 'center', gap: 20, opacity: pop(f, fps, 4)}}>
        {['AI', 'you', 'AI', 'you', 'AI', 'you'].map((w, i) => (
          <div key={i} style={{padding: '12px 22px', borderRadius: 16, background: w === 'you' ? C.orange : 'rgba(31,31,31,0.9)', fontFamily: F.head, fontWeight: 800, fontSize: 32, color: '#fff', opacity: ease(f, 4 + i * 6, 12 + i * 6)}}>{w}</div>
        ))}
      </div>
      <div style={{marginTop: 18, fontFamily: F.head, fontWeight: 700, fontSize: 34, color: C.dim}}>you're needed at every step</div>
      <div style={{position: 'relative', marginTop: 60, display: 'flex', flexDirection: 'column', gap: 20, width: 760}}>
        {tasks.map((t, i) => {
          const q = pop(f, fps, s1 + i * 8);
          return (
            <Card key={t} style={{padding: '24px 32px', display: 'flex', alignItems: 'center', gap: 24, opacity: f >= s1 ? q : 0, background: 'rgba(28,28,28,0.9)'}}>
              <Icon name={['chart', 'send', 'bug'][i]} size={56} color={C.orange} />
              <H size={52}>{t}</H>
              <div style={{marginLeft: 'auto', fontFamily: F.head, fontWeight: 700, fontSize: 30, color: C.dim}}>repeat ↻</div>
            </Card>
          );
        })}
        <div style={{position: 'absolute', left: 160, top: 90, padding: '10px 34px', border: '8px solid #E0301A', borderRadius: 14, color: '#E0301A', fontFamily: F.head, fontWeight: 900, fontSize: 84, transform: `rotate(-10deg) scale(${interpolate(st, [0, 1], [2.2, 1])})`, opacity: st > 0 ? 0.92 : 0, background: 'rgba(20,20,20,0.6)'}}>MANUAL</div>
      </div>
      <Sfx name="stamp" from={stamp + 6} vol={0.3} />
    </Stage>
  );
};

const Safety: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const line = seg.lines[0];
  const rulesAt = at(wordTime(line, 'safety'), seg.from, fps) - 4;
  const moneyAt = at(wordTime(line, 'wrong'), seg.from, fps) - 4;
  const sh = pop(f, fps, rulesAt);
  const warn = pop(f, fps, moneyAt);
  return (
    <Stage style={{alignItems: 'center'}}>
      <div style={{width: 300, height: 300, borderRadius: 150, background: 'radial-gradient(circle, rgba(251,70,37,0.35), rgba(20,20,20,0) 70%)', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${0.7 + 0.3 * sh})`, opacity: sh}}>
        <Icon name="shield" size={220} color={C.orange} stroke={1.4} />
      </div>
      <H size={72} style={{marginTop: 20, opacity: sh}}>Safety rules</H>
      <div style={{marginTop: 50, display: 'flex', alignItems: 'center', gap: 22, padding: '24px 34px', borderRadius: 24, background: 'rgba(224,48,26,0.14)', border: '3px solid #E0301A', opacity: warn, transform: `translateY(${(1 - warn) * 40}px)`}}>
        <div style={{fontFamily: F.head, fontWeight: 900, fontSize: 60, color: '#E0301A'}}>!</div>
        <div style={{fontFamily: F.head, fontWeight: 800, fontSize: 40, color: '#fff'}}>1 wrong action = real money lost</div>
      </div>
      <KeyText delay={moneyAt + 30} top={760}>No agents = you do the work.<br />Agents without rules = risk.</KeyText>
      <Sfx name="boom_soft" from={rulesAt} vol={0.3} />
    </Stage>
  );
};

const Compare: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const line = seg.lines[0];
  const b = at(wordTime(line, 'Agents'), seg.from, fps) - 4;
  const row = (q: number, icon: string, a: string, c: string, on: boolean) => (
    <div style={{display: 'flex', alignItems: 'center', gap: 30, width: 860, padding: '34px 40px', borderRadius: 30, background: on ? 'linear-gradient(90deg, rgba(251,70,37,0.3), rgba(20,20,20,0.85))' : 'rgba(28,28,28,0.9)', border: `3px solid ${on ? C.orange : C.line}`, opacity: q, transform: `translateX(${(1 - q) * (on ? 300 : -300)}px)`}}>
      <Icon name={icon} size={90} color={on ? C.orange : C.white} stroke={1.8} />
      <div>
        <H size={64}>{a}</H>
        <div style={{fontFamily: F.head, fontWeight: 800, fontSize: 40, color: on ? C.orange : C.dim}}>{c}</div>
      </div>
    </div>
  );
  return (
    <Stage style={{alignItems: 'center', justifyContent: 'center', gap: 34}}>
      {row(pop(f, fps, 0), 'chat', 'Chatbots', 'answer.', false)}
      {row(pop(f, fps, b), 'check', 'Agents', 'get things done.', true)}
      <Sfx name="success" from={b + 8} vol={0.2} />
    </Stage>
  );
};

// Follow · Save · Share
export const FollowSaveShare: React.FC<P> = () => {
  const {f, fps} = useT();
  const items: [string, string][] = [['user', 'Follow'], ['bookmark', 'Save'], ['send', 'Share']];
  return (
    <Stage style={{alignItems: 'center', justifyContent: 'center', gap: 40}}>
      <div style={{position: 'relative', width: 200, height: 110}}>
        <Img src={staticFile('dnz-brand/mark-dn-white.png')} style={{position: 'absolute', width: 200}} />
        <Img src={staticFile('dnz-brand/mark-chevron.png')} style={{position: 'absolute', width: 200}} />
      </div>
      <div style={{display: 'flex', gap: 26}}>
        {items.map(([ic, t], i) => {
          const q = pop(f, fps, 6 + i * 10);
          return (
            <div key={t} style={{width: 250, height: 250, borderRadius: 40, background: i === 0 ? C.orange : 'rgba(31,31,31,0.9)', border: `3px solid ${i === 0 ? C.orange : C.line}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, opacity: q, transform: `translateY(${(1 - q) * 60}px)`}}>
              <Icon name={ic} size={90} stroke={1.8} />
              <H size={46}>{t}</H>
            </div>
          );
        })}
      </div>
      <div style={{fontFamily: F.head, fontWeight: 800, fontSize: 40, color: C.dim, opacity: ease(f, 30, 40)}}>Learn how agents are built</div>
    </Stage>
  );
};

export const AGENT_SCENES: Record<string, React.FC<any>> = {
  versus: Versus,
  chat: Chat,
  tabs: Tabs,
  advice: Advice,
  tct: Tct,
  workflow: Workflow,
  manual: Manual,
  safety: Safety,
  compare: Compare,
};
