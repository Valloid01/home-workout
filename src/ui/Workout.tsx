import { useEffect, useRef, useState } from 'react';
import NumberFlow from '@number-flow/react';
import { FirstAid, Info, Minus, Plus, X } from '@phosphor-icons/react';
import { EX } from '../catalog';
import { weights, type Feel, type MoveLog, type Profile, type Session } from '../coach';
import type { Draft } from '../store';
import { nameOf } from '../moves';
import { Demo, HowTo } from './Demo';
import { Sheet } from './bits';
import { SCENES } from './Scene';
let audio: AudioContext | undefined;
/** iPhone only allows sound after a tap, so this runs from the first button press. */
export const wakeSound = () => { try { audio ??= new AudioContext(); void audio.resume(); } catch { /* no sound on this device */ } };
const beep = (n = 2) => { if (!audio || audio.state !== 'running') return; for (let i = 0; i < n; i++) { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * .22; o.frequency.value = i === n - 1 ? 990 : 740; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.3, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + .18); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .2); } };
/** Seconds left until a clock time, so it stays right even if the app was in the background. */
function useLeft(end: number, done: () => void) {
  const [now, tick] = useState(Date.now()), fired = useRef(0);
  useEffect(() => { if (!end) return; tick(Date.now()); const i = setInterval(() => tick(Date.now()), 200); return () => clearInterval(i); }, [end]);
  const left = end ? Math.max(0, Math.ceil((end - now) / 1000)) : 0;
  useEffect(() => { if (end && Date.now() >= end && fired.current !== end) { fired.current = end; done(); } });
  return left;
}
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
export function Workout({ p, draft, scene, last, save, finish, discard }: { p: Profile; draft: Draft; scene: number; last: (id: string) => number | undefined; save: (d: Draft) => void; finish: (s: Session, unwell: boolean) => void; discard: () => void }) {
  const [d, set] = useState(draft), [sheet, open] = useState<'' | 'how' | 'leave' | 'unwell'>('');
  const items = d.plan.items, it = items[d.item], x = EX[it.id], log = d.logs[d.item], next = items[d.item + 1], sec = x.unit === 'sec';
  const [reps, setReps] = useState(it.target), [hold, setHold] = useState(0), [side, setSide] = useState(0), [best, setBest] = useState(Infinity);
  const put = (n: Partial<Draft>) => { const v = { ...d, ...n }; set(v); save(v); };
  const logs = (f: Partial<MoveLog>) => d.logs.map((l, i) => i === d.item ? { ...l, ...f } : l);
  useEffect(() => { setReps(log.sets.at(-1)?.reps ?? it.target); setHold(0); setSide(0); setBest(Infinity); }, [d.item, d.set]);
  useEffect(() => { let l: WakeLockSentinel | undefined, off = false; const on = () => { if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').then(w => { if (off) void w.release(); else l = w; }).catch(() => {}); }; on(); document.addEventListener('visibilitychange', on); return () => { off = true; document.removeEventListener('visibilitychange', on); void l?.release(); }; }, []);
  const end = (unwell = false) => { const moves = d.logs.filter(l => l.sets.length); finish({ date: d.started, day: d.plan.day, quick: d.plan.quick, moves }, unwell); };
  const doneSet = (n: number) => { wakeSound(); const sets = [...log.sets, { reps: n }], lastSet = d.set + 1 >= it.sets; put({ logs: logs({ sets }), phase: lastSet ? 'feel' : 'rest', restEnd: lastSet && !next ? 0 : Date.now() + (it.weight !== undefined ? 90 : 60) * 1000 }); };
  const goOn = () => { if (d.phase === 'rest') put({ phase: 'work', set: d.set + 1, restEnd: 0 }); else if (next) put({ phase: 'work', item: d.item + 1, set: 0, restEnd: 0 }); else end(); };
  const skip = () => { if (next) put({ phase: 'work', item: d.item + 1, set: 0, restEnd: 0 }); else if (d.logs.some(l => l.sets.length)) end(); else open('leave'); };
  const rest = useLeft(d.restEnd, () => { beep(3); if (d.phase === 'rest') goOn(); });
  const sideDone = (n: number) => { const b = Math.min(best, n); beep(2); setHold(0); if (x.oneSided && !side) { setSide(1); setBest(b); } else doneSet(b); };
  const held = useLeft(hold, () => sideDone(it.target));
  const ws = weights(it.id, p.equipment), wi = ws.indexOf(log.weight ?? -1), sc = SCENES[scene], some = d.logs.some(l => l.sets.length), before = last(it.id);
  const showNext = d.phase === 'feel' && next, demoId = showNext ? next.id : it.id;
  return <main className="screen workout" style={{ background: sc.sky }}>
    <header style={{ color: sc.text }}><div className="bar"><button className="icon" aria-label="Leave workout" onClick={() => open('leave')}><X weight="bold" /></button><div className="pips" aria-label={`Move ${d.item + 1} of ${items.length}`} role="img">{items.map((_, i) => <i key={i} className={i < d.item || (i === d.item && d.phase === 'feel') ? 'on' : i === d.item ? 'now' : ''} />)}</div><button className="icon" aria-label="I feel unwell" onClick={() => open('unwell')}><FirstAid weight="bold" /></button></div>
      <div className="title"><div><h1>{nameOf(demoId)}</h1><p>{showNext ? 'Up next' : `Set ${d.set + 1} of ${it.sets}`}</p></div><button className="icon" aria-label="How to do it" onClick={() => open('how')}><Info weight="bold" /></button></div></header>
    <Demo key={demoId} id={demoId} scene={scene} />
    {d.phase === 'work' && <section className="panel">
      <div className="count">{sec ? <div><b className="huge">{hold ? held : it.target}</b> sec{x.oneSided && <span className="sub">{side ? 'Second side' : 'First side'}</span>}</div> : <div><NumberFlow className="huge" value={reps} /> {reps === 1 ? 'rep' : 'reps'}{x.oneSided && <span className="sub">each side</span>}</div>}
        <div className="right">{log.weight !== undefined && <div className="weight"><button className="icon" aria-label="Lighter" disabled={wi <= 0} onClick={() => put({ logs: logs({ weight: ws[wi - 1] }) })}><Minus weight="bold" /></button><b>{log.weight} kg</b><button className="icon" aria-label="Heavier" disabled={wi < 0 || wi >= ws.length - 1} onClick={() => put({ logs: logs({ weight: ws[wi + 1] }) })}><Plus weight="bold" /></button></div>}{before !== undefined && <p>Last time: {before}{sec ? ' sec' : ''}</p>}</div></div>
      {!sec && <div className="two"><button className="btn dark" onClick={() => setReps(Math.max(1, reps - 1))}>1 less</button><button className="btn dark" onClick={() => setReps(Math.min(99, reps + 1))}>1 more</button></div>}
      <p className="tip">{sec ? 'Stop early if your form slips.' : `Stop with about ${d.plan.rir} good reps left.`}</p>
      {sec ? hold ? <button className="btn go" onClick={() => sideDone(Math.max(1, it.target - held))}>Stop here</button> : <button className="btn go" onClick={() => { wakeSound(); setHold(Date.now() + it.target * 1000); }}>Start {it.target} seconds</button> : <button className="btn go" onClick={() => doneSet(reps)}>Done</button>}
    </section>}
    {d.phase === 'rest' && <section className="panel"><Clock left={rest} label="Rest" more={() => put({ restEnd: Math.max(Date.now(), d.restEnd) + 15000 })} /><p className="tip">Next: set {d.set + 2} of {it.sets}</p><button className="btn go" onClick={goOn}>Start next set</button></section>}
    {d.phase === 'feel' && <section className="panel">{next && <Clock left={rest} label="Rest" more={() => put({ restEnd: Math.max(Date.now(), d.restEnd) + 15000 })} />}
      <div className="pick"><p className="label" id="feel">How was {nameOf(it.id).toLowerCase()}?</p><div className="seg" role="group" aria-labelledby="feel">{([['easy', 'Easy'], ['right', 'Just right'], ['hard', 'Too hard']] as [Feel, string][]).map(([v, t]) => <button key={v} aria-pressed={log.feel === v} onClick={() => put({ logs: logs({ feel: v }) })}>{t}</button>)}</div></div>
      {log.pain === undefined ? <button className="btn plain" onClick={() => put({ logs: logs({ pain: 3 }) })}>Something hurt</button> : <div className="pain"><label>Pain: <b>{log.pain}</b> of 10<input type="range" min={0} max={10} value={log.pain} onChange={e => put({ logs: logs({ pain: +e.target.value }) })} /></label><p>{log.pain > 5 ? 'I will make this easier next time. See a professional if it does not settle.' : log.pain > 3 ? 'I will hold this level until it settles.' : 'Mild. We carry on as planned.'}</p><button className="btn plain" onClick={() => put({ logs: logs({ pain: undefined }) })}>It does not hurt</button></div>}
      <button className="btn go" onClick={goOn}>{next ? 'Next move' : 'Finish'}</button></section>}
    <Sheet open={sheet === 'how'} close={() => open('')} title={nameOf(demoId)}>{sheet === 'how' && <><Demo id={demoId} scene={scene} controls /><HowTo id={demoId} />{d.phase === 'work' && <button className="btn line" onClick={() => { open(''); skip(); }}>Skip this move today</button>}</>}</Sheet>
    <Sheet open={sheet === 'leave'} close={() => open('')} title="Leave this workout?"><div className="stack"><button className="btn go" onClick={() => open('')}>Keep going</button>{some && <button className="btn dark" onClick={() => end()}>Finish here, it still counts</button>}<button className="btn line" onClick={discard}>Throw this workout away</button></div></Sheet>
    <Sheet open={sheet === 'unwell'} close={() => open('')} title="Feeling unwell?"><p><b>Get emergency help now</b> for chest pain, fainting, or being far more breathless than the effort explains.</p><p><b>See a doctor today</b> for dark urine, or muscle pain or weakness that feels extreme.</p><p><b>Fever or illness:</b> rest today. Your route will wait.</p><div className="stack"><button className="btn dark" onClick={() => end(true)}>I had one of the serious signs. Stop.</button><button className="btn line" onClick={() => open('leave')}>I just want to stop early</button></div></Sheet>
  </main>;
}
const Clock = ({ left, label, more }: { left: number; label: string; more: () => void }) => <div className="count"><div><b className="huge" role="timer">{mmss(left)}</b><span className="sub">{left ? label : 'Ready when you are'}</span></div><button className="btn dark small" onClick={more}>15 sec more</button></div>;
