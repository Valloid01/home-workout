import { useRef, useState } from 'react';
import { ArrowLeft } from '@phosphor-icons/react';
import type { Stress } from '../catalog';
import { iso, newCoach, plan, type Break, type Coach, type Profile } from '../coach';
import { unpack, type Data } from '../store';
import { Pick, LONG } from './bits';
import { canPull, Health, KitDetails, kitGap, KitGrid, noKit, Sore, When } from './Forms';
import { Demo } from './Demo';
import { SCENES } from './Scene';
export function Setup({ done, restore }: { done: (p: Profile, c: Coach, quick: boolean) => void; restore: (d: Data) => void }) {
  const [step, go] = useState(0), [health, setHealth] = useState<Profile['health']>(), [off, setOff] = useState<Break>(), [kit, setKit] = useState(noKit), [avoid, setAvoid] = useState<Stress[]>([]), [err, setErr] = useState('');
  const [when, setWhen] = useState<{ days: number[]; time: string; cue: string; minutes: 20 | 30 }>({ days: [1, 4], time: '18:00', cue: '', minutes: 20 }); const file = useRef<HTMLInputElement>(null);
  const detail = kit.has.some(k => ['dumbbells', 'kettlebells', 'band', 'bar'].includes(k)) || !canPull(kit);
  const today = iso(new Date()), profile = (): Profile => ({ off: off!, ...when, cue: when.cue.trim(), target: when.days.length, extraSet: false, equipment: kit.e, avoid, health: health!, healthDate: today, started: today });
  const move = (d: number) => { let n = step + d; if (n === 4 && !detail) n += d; go(n); scrollTo(0, 0); };
  if (step === 0) return <main className="screen welcome" style={{ background: SCENES[0].sky, color: SCENES[0].text }}><h1 className="big">Home<br />workout</h1><Demo id="goblet_squat" scene={0} cue={false} plain /><div className="foot"><p>Two minutes of setup, then a 10-minute workout.</p><button className="btn go" onClick={() => move(1)}>Set me up</button><button className="btn plain" onClick={() => file.current?.click()}>I have a backup</button><p role="alert" className="err">{err}</p>
    <input ref={file} hidden type="file" accept=".json,application/json" onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) try { restore(unpack(await f.text())); } catch (x) { setErr((x as Error).message); } }} /></div></main>;
  const pages: [string, React.ReactNode, string | null | false][] = [
    ['Safe to start?', <Health value={health} set={setHealth} />, !health && ''],
    ['How long since you trained?', <Pick label="Regular strength training, at least weekly" options={[['under3', 'Less than 3 weeks'], ['3to10', '3 to 10 weeks'], ['over10', 'More than 10 weeks'], ['never', 'I never have']]} value={off} onChange={v => setOff(v as Break)} />, !off && ''],
    ['What do you have at home?', <><p>Tap everything you can use. Nothing is fine too.</p><KitGrid kit={kit} set={setKit} /></>, null],
    ['A bit more detail', <KitDetails kit={kit} set={setKit} />, kitGap(kit)],
    ['Anything sore?', <><Sore value={avoid} set={setAvoid} /><p>Nothing sore? Just carry on.</p></>, null],
    ['When will you train?', <When p={when} set={setWhen} />, when.days.length < 1 && 'Pick at least one day.'],
  ];
  if (step === 7) { const p = profile(), q = plan(p, newCoach(p), null, today); return <main className="screen form"><header><button className="icon" aria-label="Back" onClick={() => move(-1)}><ArrowLeft weight="bold" /></button></header><h1>You are set</h1>
    <p className="lead">{when.days.map(d => LONG[d]).join(' and ').replace(/ and (?=.* and )/, ', ')} at {when.time}.</p>{p.cue && <p className="lead">After I {p.cue}, I start my workout.</p>}
    {q.gentle ? <p>We begin with easy 10-minute walks.</p> : <p>Your first workouts are one easy set of each move{p.off === 'under3' || p.off === '3to10' ? ', plus a second set because you trained recently' : ''}. On a rough day, 10 minutes counts as a full workout.</p>}
    <div className="inset"><Demo id="march" scene={0} cue={false} plain /></div>
    <div className="end"><button className="btn go" onClick={() => done(p, newCoach(p), true)}>{q.gentle ? 'Go to my plan' : 'Do 10 minutes now'}</button>{!q.gentle && <button className="btn plain" onClick={() => done(p, newCoach(p), false)}>Not now</button>}</div></main>; }
  const [title, body, block] = pages[step - 1], stuck = block !== null && block !== false;
  return <main className="screen form"><header><button className="icon" aria-label="Back" onClick={() => move(-1)}><ArrowLeft weight="bold" /></button><div className="track" role="progressbar" aria-label="Setup" aria-valuemin={0} aria-valuemax={7} aria-valuenow={step}><i style={{ width: `${step / 7 * 100}%` }} /></div></header><h1>{title}</h1>{body}<div className="end">{stuck && block && <p className="err" role="alert">{block}</p>}<button className="btn go" disabled={stuck} onClick={() => move(1)}>Next</button></div></main>;
}
