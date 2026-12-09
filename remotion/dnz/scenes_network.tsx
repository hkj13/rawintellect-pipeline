// Scenes for "The Friday 6 PM network outage" reel. Calm motion, one soft sound per scene at most.
import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {Icon} from './icons';
import {C, Card, F, Kicker, Seg, Sfx, at, currentLine, ease, pop, wordTime} from './kit';

type P = {seg: Seg};
const useT = () => ({f: useCurrentFrame(), fps: useVideoConfig().fps});
const RED = '#E0301A';
const H: React.FC<{children: React.ReactNode; size?: number; style?: React.CSSProperties}> = ({children, size = 80, style}) => (
  <div style={{fontFamily: F.head, fontWeight: 900, fontSize: size, color: C.white, lineHeight: 1.08, ...style}}>{children}</div>
);
const Stage: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
  <AbsoluteFill style={{top: 290, height: 1040, ...style}}>{children}</AbsoluteFill>
);
const KeyText: React.FC<{children: React.ReactNode; show: number; top: number}> = ({children, show, top}) => (
  <div style={{position: 'absolute', top, left: 70, right: 70, display: 'flex', justifyContent: 'center', opacity: show, transform: `translateY(${(1 - show) * 30}px)`}}>
    <div style={{padding: '18px 34px', borderRadius: 22, background: 'rgba(20,20,20,0.85)', border: `2px solid ${C.orange}`, fontFamily: F.head, fontWeight: 900, fontSize: 46, color: C.white, textAlign: 'center'}}>{children}</div>
  </div>
);
const mono = '"DejaVu Sans Mono", "Courier New", monospace';

// Incoming call from the boss, then the messages.
const Call: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const l0 = seg.lines[0];
  const downAt = at(wordTime(l0, 'Internet'), seg.from, fps) - 4;
  const compAt = at(wordTime(l0, 'Customers'), seg.from, fps) - 4;
  const qLine = seg.lines[1];
  const qAt = qLine ? at(qLine.start, seg.from, fps) : 9999;
  const enter = pop(f, fps, 0);
  const ring = Math.sin(f / 3) * (f < downAt ? 4 : 0);
  return (
    <Stage style={{alignItems: 'center'}}>
      <Card style={{width: 820, padding: '40px 46px', background: 'rgba(24,24,24,0.92)', opacity: enter, transform: `translateY(${(1 - enter) * 60}px) rotate(${ring * 0.3}deg)`}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 26}}>
          <div style={{width: 120, height: 120, borderRadius: 60, background: '#3a3a3a', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: f < downAt ? `0 0 0 ${10 + 8 * Math.abs(Math.sin(f / 8))}px rgba(251,70,37,0.25)` : 'none'}}>
            <Icon name="user" size={72} color={C.white} />
          </div>
          <div style={{flex: 1}}>
            <H size={56}>Boss</H>
            <div style={{fontFamily: F.head, fontWeight: 700, fontSize: 32, color: C.dim}}>{f < downAt ? 'Incoming call…' : 'On call · 00:0' + Math.min(9, Math.floor((f - downAt) / fps))}</div>
          </div>
          <div style={{width: 96, height: 96, borderRadius: 48, background: f < downAt ? '#2fbf5b' : RED, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <Icon name="phone" size={52} color="#fff" stroke={2.2} />
          </div>
        </div>
        <div style={{display: 'flex', flexDirection: 'column', gap: 18, marginTop: 34}}>
          {[
            ['Internet is down.', downAt],
            ['Customers are complaining.', compAt],
          ].map(([t, a]) => {
            const q = pop(f, fps, a as number);
            return (
              <div key={t as string} style={{alignSelf: 'flex-start', padding: '20px 28px', borderRadius: '30px 30px 30px 8px', background: '#2b2b2b', fontFamily: F.head, fontWeight: 800, fontSize: 42, color: '#fff', opacity: q, transform: `translateY(${(1 - q) * 30}px)`}}>
                {t as string}
              </div>
            );
          })}
        </div>
      </Card>
      <KeyText show={pop(f, fps, compAt + 20)} top={620}>Friday 6 PM. Network down.</KeyText>
      {f >= qAt && <H size={230} style={{position: 'absolute', top: 700, color: C.orange, opacity: 0.25 * pop(f, fps, qAt), transform: `scale(${0.8 + 0.2 * pop(f, fps, qAt)})`}}>?</H>}
      <Sfx name="notif" from={2} vol={0.2} />
    </Stage>
  );
};

// The panic: restarting devices one after another while the clock runs.
const Restart: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const idx = currentLine(seg, f, fps);
  const l1 = seg.lines[1];
  const l2 = seg.lines[2];
  const devs: [string, string][] = [['router', 'Router'], ['switch', 'Switch'], ['firewall', 'Firewall']];
  const times = devs.map(([k]) => (l1 ? at(wordTime(l1, k), seg.from, fps) - 4 : 9999));
  const nothing = l1 ? at(wordTime(l1, 'nothing'), seg.from, fps) : 9999;
  const minAt = l2 ? at(l2.start, seg.from, fps) : 9999;
  const logsAt = l2 ? at(wordTime(l2, 'logs'), seg.from, fps) - 4 : 9999;
  const mins = Math.round(interpolate(f, [times[0], minAt + 30], [0, 15], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
  const panic = pop(f, fps, 6);
  return (
    <Stage style={{alignItems: 'center'}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 20, opacity: panic}}>
        <div style={{padding: '12px 26px', borderRadius: 999, background: 'rgba(224,48,26,0.18)', border: `2px solid ${RED}`, fontFamily: F.head, fontWeight: 900, fontSize: 36, color: '#fff'}}>Junior engineer · panic mode</div>
      </div>
      <div style={{display: 'flex', gap: 22, marginTop: 50}}>
        {devs.map(([, label], i) => {
          const q = pop(f, fps, times[i]);
          const spinning = f >= times[i] && f < (i < 2 ? times[i + 1] : nothing);
          const failed = f >= (i < 2 ? times[i + 1] : nothing);
          return (
            <Card key={label} style={{width: 280, height: 300, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20, background: 'rgba(26,26,26,0.92)', opacity: f >= times[i] ? 0.35 + 0.65 * q : 0.3, borderColor: failed ? RED : spinning ? C.orange : C.line}}>
              <div style={{width: 150, height: 70, borderRadius: 14, background: '#2c2c2c', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12}}>
                {[0, 1, 2, 3].map((k) => (
                  <div key={k} style={{width: 14, height: 14, borderRadius: 7, background: failed ? RED : spinning && Math.floor(f / 6 + k) % 2 ? C.orange : '#555'}} />
                ))}
              </div>
              <H size={46}>{label}</H>
              <div style={{fontFamily: F.head, fontWeight: 800, fontSize: 28, color: failed ? RED : C.dim}}>{failed ? '✕ still down' : spinning ? '↻ restarting…' : ''}</div>
            </Card>
          );
        })}
      </div>
      <div style={{display: 'flex', gap: 26, marginTop: 50, alignItems: 'center'}}>
        <div style={{padding: '20px 34px', borderRadius: 24, background: 'rgba(24,24,24,0.9)', border: `2px solid ${C.line}`, display: 'flex', alignItems: 'center', gap: 16, opacity: idx >= 1 ? 1 : 0.3}}>
          <div style={{fontFamily: mono, fontWeight: 700, fontSize: 64, color: mins >= 15 ? RED : '#fff'}}>{String(mins).padStart(2, '0')}:00</div>
          <div style={{fontFamily: F.head, fontWeight: 700, fontSize: 28, color: C.dim}}>min lost</div>
        </div>
        <div style={{padding: '20px 30px', borderRadius: 24, background: 'rgba(224,48,26,0.14)', border: `2px solid ${RED}`, fontFamily: F.head, fontWeight: 800, fontSize: 34, color: '#fff', opacity: pop(f, fps, logsAt), transform: `scale(${0.85 + 0.15 * pop(f, fps, logsAt)})`}}>
          Logs: <span style={{color: RED}}>cleared</span>
        </div>
      </div>
      <Sfx name="buzz" from={nothing} vol={0.15} />
    </Stage>
  );
};

// The senior's one line, and the network layers lighting up from the bottom.
const Senior: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const l = seg.lines[0];
  const quoteAt = at(wordTime(l, 'Stop'), seg.from, fps) - 4;
  const layerAt = at(wordTime(l, 'layer'), seg.from, fps) - 4;
  const layers = ['Physical', 'Link', 'Network (IP)', 'Transport', 'DNS / Application'];
  const q = pop(f, fps, quoteAt);
  return (
    <Stage style={{alignItems: 'center'}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 20, opacity: pop(f, fps, 0)}}>
        <div style={{width: 96, height: 96, borderRadius: 48, background: C.orange, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <Icon name="user" size={60} />
        </div>
        <H size={48}>The senior</H>
      </div>
      <div style={{marginTop: 30, maxWidth: 860, padding: '30px 40px', borderRadius: 30, background: 'rgba(24,24,24,0.9)', borderLeft: `10px solid ${C.orange}`, opacity: q, transform: `translateY(${(1 - q) * 30}px)`}}>
        <H size={64}>"Stop guessing.<br />Go layer by layer."</H>
      </div>
      <div style={{marginTop: 40, display: 'flex', flexDirection: 'column-reverse', gap: 10, width: 700}}>
        {layers.map((t, i) => {
          const on = f >= layerAt + i * 6;
          return (
            <div key={t} style={{padding: '14px 24px', borderRadius: 14, background: on ? `rgba(251,70,37,${0.25 + i * 0.12})` : 'rgba(30,30,30,0.85)', border: `2px solid ${on ? C.orange : C.line}`, fontFamily: F.head, fontWeight: 800, fontSize: 32, color: '#fff', transform: `translateX(${on ? 0 : -20}px)`, opacity: on ? 1 : 0.4}}>
              {t}
            </div>
          );
        })}
      </div>
      <KeyText show={pop(f, fps, layerAt + 14)} top={830}>Panic = guessing. Pro = process.</KeyText>
      <Sfx name="whoosh_low" from={quoteAt} vol={0.2} />
    </Stage>
  );
};

// The five steps, one line at a time, with a terminal showing each check.
const STEPS = ['One user or everyone?', 'Ping the IP', 'Ping the name (DNS)', 'Traceroute', 'What changed today?'];
const Term: React.FC<{lines: [string, string?][]; start: number}> = ({lines, start}) => {
  const {f} = useT();
  return (
    <div style={{width: 900, height: 330, borderRadius: 22, background: 'rgba(8,8,8,0.92)', border: `2px solid ${C.line}`, overflow: 'hidden'}}>
      <div style={{height: 40, background: '#1d1d1d', display: 'flex', alignItems: 'center', gap: 10, padding: '0 18px'}}>
        {['#ff5f57', '#febc2e', '#28c840'].map((c) => <div key={c} style={{width: 14, height: 14, borderRadius: 7, background: c}} />)}
        <div style={{marginLeft: 14, fontFamily: mono, fontSize: 22, color: '#888'}}>terminal</div>
      </div>
      <div style={{padding: '18px 24px', display: 'flex', flexDirection: 'column', gap: 8}}>
        {lines.map(([t, col], i) => {
          const showAt = start + i * 9;
          const typed = i === 0 ? Math.max(0, Math.floor((f - start) * 1.4)) : 999;
          return f >= showAt ? (
            <div key={i} style={{fontFamily: mono, fontSize: 28, color: col ?? '#d8d8d8', whiteSpace: 'pre'}}>
              {t.slice(0, typed)}
            </div>
          ) : null;
        })}
      </div>
    </div>
  );
};

const Steps: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const idx = currentLine(seg, f, fps);
  const n = (seg.lines[idx].visual as any).n as number;
  const start = at(seg.lines[idx].start, seg.from, fps);
  const G = '#7CD992';
  let demo: React.ReactNode = null;
  if (n === 0) {
    const all = f >= at(wordTime(seg.lines[idx], 'everyone'), seg.from, fps) - 2;
    demo = (
      <div style={{width: 900, height: 330, display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 14, alignContent: 'center'}}>
        {Array.from({length: 12}).map((_, i) => (
          <div key={i} style={{height: 110, borderRadius: 20, background: 'rgba(28,28,28,0.9)', border: `3px solid ${i === 4 || all ? RED : C.line}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <Icon name="user" size={56} color={i === 4 || all ? RED : C.dim} />
          </div>
        ))}
      </div>
    );
  } else if (n === 1) {
    demo = <Term start={start + 6} lines={[['$ ping 142.250.183.14'], ['64 bytes from 142.250.183.14: time=12 ms', G], ['64 bytes from 142.250.183.14: time=11 ms', G], ['✓ connection is fine', G]]} />;
  } else if (n === 2) {
    demo = <Term start={start + 6} lines={[['$ ping google.com'], ['ping: cannot resolve google.com', RED], ['   unknown host', RED], ['→ IP works, name fails = DNS', C.orange]]} />;
  } else if (n === 3) {
    demo = <Term start={start + 6} lines={[['$ traceroute google.com'], [' 1  192.168.1.1     2 ms', G], [' 2  10.0.0.1        6 ms', G], [' 3  * * *   ← breaks here', RED]]} />;
  } else if (n >= 4) {
    demo = <Term start={start + 6} lines={[['$ cat change-log --today'], ['09:10  firewall rule review   ok', '#aaa'], ['14:32  DNS server changed     !', C.orange], ['16:05  printer driver update  ok', '#aaa']]} />;
  } else {
    demo = (
      <div style={{width: 900, height: 330, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 20}}>
        <Icon name="search" size={160} color={C.orange} stroke={1.4} />
        <H size={64}>Layer by layer</H>
      </div>
    );
  }
  return (
    <Stage style={{alignItems: 'center'}}>
      <div style={{width: 900, display: 'flex', flexDirection: 'column', gap: 12}}>
        {STEPS.map((t, i) => {
          const on = i === Math.min(n, 4);
          const seen = i <= n;
          const lineI = seg.lines.findIndex((l) => (l.visual as any).n === i);
          const appear = lineI >= 0 ? at(seg.lines[lineI].start, seg.from, fps) : 0;
          const q = pop(f, fps, appear);
          return (
            <div key={t} style={{display: 'flex', alignItems: 'center', gap: 20, padding: '16px 24px', borderRadius: 20, background: on ? C.orange : 'rgba(26,26,26,0.9)', border: `2px solid ${on ? C.orange : C.line}`, opacity: seen ? 0.45 + 0.55 * (on ? 1 : 0.6) * q : 0.12, transform: `translateX(${seen ? (1 - q) * -40 : 0}px)`}}>
              <div style={{width: 54, height: 54, borderRadius: 27, background: on ? '#fff' : 'rgba(251,70,37,0.2)', color: on ? C.orange : C.orange, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.head, fontWeight: 900, fontSize: 32}}>{i + 1}</div>
              <div style={{fontFamily: F.head, fontWeight: 900, fontSize: 42, color: '#fff'}}>{t}</div>
            </div>
          );
        })}
      </div>
      <div style={{marginTop: 26, opacity: ease(f, start, start + 8)}}>{demo}</div>
      <Sfx name="click" from={0} vol={0.15} />
    </Stage>
  );
};

// Result: guessing vs process.
const Result: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const l1 = seg.lines[1];
  const backAt = l1 ? at(l1.start, seg.from, fps) : 9999;
  const grow = ease(f, 10, 40);
  const bar = (label: string, mins: number, color: string, w: number) => (
    <div style={{width: 880}}>
      <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: F.head, fontWeight: 800, fontSize: 38, color: '#fff', marginBottom: 10}}>
        <span>{label}</span>
        <span style={{color}}>{mins} min</span>
      </div>
      <div style={{height: 54, borderRadius: 27, background: 'rgba(30,30,30,0.9)', overflow: 'hidden'}}>
        <div style={{height: '100%', width: `${w * grow * 100}%`, background: color, borderRadius: 27}} />
      </div>
    </div>
  );
  const ok = pop(f, fps, backAt);
  return (
    <Stage style={{alignItems: 'center', gap: 34}}>
      <Kicker>Found in 5 minutes</Kicker>
      <Card style={{padding: '24px 34px', display: 'flex', alignItems: 'center', gap: 20, background: 'rgba(24,24,24,0.9)'}}>
        <div style={{fontFamily: mono, fontSize: 32, color: '#fff'}}>DNS setting changed at 14:32</div>
        <div style={{width: 60, height: 60, borderRadius: 30, background: f >= backAt ? C.orange : 'transparent', border: `3px solid ${C.orange}`, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${0.8 + 0.2 * ok})`}}>
          {f >= backAt && <Icon name="check" size={38} stroke={3} />}
        </div>
      </Card>
      {bar('Guessing', 15, RED, 1)}
      {bar('Process', 5, C.orange, 0.33)}
      <div style={{fontFamily: F.head, fontWeight: 900, fontSize: 56, color: '#fff', opacity: ok, transform: `translateY(${(1 - ok) * 20}px)`}}>
        Everything back online ✓
      </div>
      <KeyText show={pop(f, fps, backAt + 30)} top={760}>15 minutes of guessing vs 5 minutes of process</KeyText>
      <Sfx name="success" from={backAt} vol={0.2} />
    </Stage>
  );
};

// CTA: Save · Comment NETWORK · Follow, each lit as it is said.
export const SaveCommentFollow: React.FC<P> = ({seg}) => {
  const {f, fps} = useT();
  const l = seg.lines[0];
  const keys: [string, string, string][] = [['Save', 'bookmark', 'Save'], ['Comment', 'comment', 'Comment NETWORK'], ['Follow', 'user', 'Follow']];
  const times = keys.map(([k]) => at(wordTime(l, k), seg.from, fps) - 4);
  const active = times.reduce((a, t, i) => (f >= t ? i : a), -1);
  return (
    <Stage style={{alignItems: 'center', justifyContent: 'center', gap: 26}}>
      {keys.map(([, icon, label], i) => {
        const q = pop(f, fps, times[i]);
        const on = i === active;
        return (
          <div key={label} style={{width: 820, display: 'flex', alignItems: 'center', gap: 28, padding: '30px 40px', borderRadius: 30, background: on ? C.orange : 'rgba(26,26,26,0.9)', border: `3px solid ${on ? C.orange : C.line}`, opacity: f >= times[i] ? 0.4 + 0.6 * q : 0.25, transform: `scale(${on ? 1 : 0.94})`}}>
            <Icon name={icon} size={76} stroke={2} />
            <H size={58}>{label}</H>
          </div>
        );
      })}
      <div style={{fontFamily: F.head, fontWeight: 800, fontSize: 36, color: C.dim, marginTop: 10}}>Get the full troubleshooting checklist</div>
      <Sfx name="pop2" from={times[1]} vol={0.15} />
    </Stage>
  );
};

export const NETWORK_SCENES: Record<string, React.FC<any>> = {
  call: Call,
  restart: Restart,
  senior: Senior,
  steps: Steps,
  result: Result,
};
