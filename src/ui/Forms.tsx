// The same small forms serve first setup and later changes.
import { useState } from 'react';
import type { Equipment, Stress } from '../catalog';
import type { Profile } from '../coach';
import { DAYS, Pick } from './bits';
type Set<T> = (v: T) => void;
const flip = <T,>(a: T[], v: T) => a.includes(v) ? a.filter(x => x !== v) : [...a, v];
const ORDER = [1, 2, 3, 4, 5, 6, 0];
function Weights({ label, value, set, common }: { label: string; value: number[]; set: Set<number[]>; common: number[] }) {
  const [own, type] = useState(''); const n = Number(own.replace(',', '.')), ok = own.trim() !== '' && n > 0 && n <= 100;
  const all = [...new Set([...common, ...value])].sort((a, b) => a - b), put = (v: number[]) => set([...v].sort((a, b) => a - b));
  return <><Pick many label={label} options={all.map(w => [w, `${w}`])} value={value} onChange={w => put(flip(value, w))} />
    <form className="add" onSubmit={e => { e.preventDefault(); if (ok) { const w = Math.round(n * 100) / 100; if (!value.includes(w)) put([...value, w]); type(''); } }}><label>Another weight <input inputMode="decimal" value={own} onChange={e => type(e.target.value)} placeholder="7.5" /></label><button disabled={!ok}>Add</button></form></>;
}
const KIT: [keyof typeof PICS, string][] = [['dumbbells', 'Dumbbells'], ['kettlebells', 'Kettlebell'], ['band', 'Band'], ['bar', 'Pull-up bar'], ['bench', 'Bench'], ['step', 'Sturdy step'], ['chair', 'Chair']];
const PICS = { dumbbells: 1, kettlebells: 1, band: 1, bar: 1, bench: 1, step: 1, chair: 1 };
export type Kit = { has: string[]; e: Equipment };
export const noKit: Kit = { has: [], e: { dumbbells: [], pair: false, kettlebells: [], band: false, anchor: false, bar: false, pullups: 0, bench: false, chair: false, step: false, quiet: false } };
export const kitOf = (e: Equipment): Kit => ({ e, has: [e.dumbbells.length && 'dumbbells', e.kettlebells.length && 'kettlebells', ...(['band', 'bar', 'bench', 'step', 'chair'] as const).map(k => e[k] && k)].filter(Boolean) as string[] });
export function KitGrid({ kit, set }: { kit: Kit; set: Set<Kit> }) {
  const tap = (k: string) => { const on = !kit.has.includes(k), e = { ...kit.e }; if (k === 'dumbbells') { e.dumbbells = []; e.pair = on; } else if (k === 'kettlebells') e.kettlebells = []; else (e as any)[k] = on; if (k === 'band') e.anchor = false; if (k === 'bar') e.pullups = 0; set({ has: flip(kit.has, k), e }); };
  return <div className="kit">{KIT.map(([k, t]) => <button key={k} aria-pressed={kit.has.includes(k)} onClick={() => tap(k)}><img src={`${import.meta.env.BASE_URL}kit/${k}.png`} alt="" width="210" height="160" />{t}</button>)}</div>;
}
export const kitGap = (k: Kit) => k.has.includes('dumbbells') && !k.e.dumbbells.length ? 'Pick at least one dumbbell weight.' : k.has.includes('kettlebells') && !k.e.kettlebells.length ? 'Pick at least one kettlebell weight.' : null;
export const canPull = (k: Kit) => k.e.bar || k.e.band || (k.has.includes('dumbbells') && (k.e.pair || k.e.bench)) || (k.has.includes('kettlebells') && k.e.bench);
export function KitDetails({ kit, set }: { kit: Kit; set: Set<Kit> }) {
  const e = kit.e, up = (p: Partial<Equipment>) => set({ ...kit, e: { ...e, ...p } }), has = (k: string) => kit.has.includes(k);
  return <>{has('dumbbells') && <section><h2>Dumbbells</h2><Pick label="How many of each?" options={[['two', 'Two'], ['one', 'Just one']]} value={e.pair ? 'two' : 'one'} onChange={v => up({ pair: v === 'two' })} /><Weights label="Which weights, in kg? If yours adjust, pick every setting you have." value={e.dumbbells} set={v => up({ dumbbells: v })} common={[2, 3, 4, 5, 6, 8, 10, 12, 14, 16, 18, 20]} /></section>}
    {has('kettlebells') && <section><h2>Kettlebell</h2><Weights label="Which weights, in kg?" value={e.kettlebells} set={v => up({ kettlebells: v })} common={[4, 6, 8, 10, 12, 16, 20, 24]} /></section>}
    {has('band') && <section><h2>Band</h2><Pick label="Can you fix it to something solid at chest height, like a door anchor?" options={[['y', 'Yes'], ['n', 'No']]} value={e.anchor ? 'y' : 'n'} onChange={v => up({ anchor: v === 'y' })} /></section>}
    {has('bar') && <section><h2>Pull-up bar</h2><Pick label="How many pull-ups can you do in a row today?" options={[[0, 'None yet'], [1, '1 or 2'], [3, '3 or more']]} value={e.pullups} onChange={v => up({ pullups: v })} /></section>}
    {!canPull(kit) && <p className="note"><b>One gap: pulling moves.</b> Your back is hard to train without something to pull. A resistance band fixes that cheaply. Until then I use a floor move.</p>}</>;
}
export function Sore({ value, set }: { value: Stress[]; set: Set<Stress[]> }) {
  return <Pick many label="Tap any that are sore right now. I leave out the moves that load them most." options={[['knee', 'Knees'], ['shoulder', 'Shoulders'], ['wrist', 'Wrists'], ['back', 'Lower back']]} value={value} onChange={v => set(flip(value, v))} />;
}
export function When({ p, set }: { p: Pick2; set: Set<Pick2> }) {
  const tap = (d: number) => { const n = flip(p.days, d); if (n.length <= 3) set({ ...p, days: ORDER.filter(x => n.includes(x)) }); };
  return <><Pick many label="Which days? Two is plenty to start. Three is the most." options={ORDER.map(d => [d, DAYS[d]])} value={p.days} onChange={tap} />
    <label className="field">What time?<input type="time" value={p.time} onChange={e => e.target.value && set({ ...p, time: e.target.value })} /></label>
    <label className="field">What will it follow? After I...<input value={p.cue} maxLength={40} placeholder="get home from work" onChange={e => set({ ...p, cue: e.target.value })} /></label>
    <Pick label="How long is a normal workout?" options={[[20, 'About 20 min'], [30, 'About 30 min']]} value={p.minutes} onChange={v => set({ ...p, minutes: v as 20 | 30 })} /></>;
}
type Pick2 = { days: number[]; time: string; cue: string; minutes: 20 | 30 };
export const HEALTH: [Profile['health'], string][] = [['clear', 'I answered no to every question'], ['cleared', 'I had a yes, and a professional cleared me'], ['gentle', 'I had a yes, not cleared yet']];
export function Health({ value, set }: { value?: Profile['health']; set: Set<Profile['health']> }) {
  return <><p>The PAR-Q+ is the standard health check before starting exercise. Read it on its official site, then come back and tap your result. Your answers stay with you.</p><a className="btn line" href="https://eparmedx.com/" target="_blank" rel="noopener noreferrer">Open the PAR-Q+</a><Pick label="Your result" options={HEALTH} value={value} onChange={set} />{value === 'gentle' && <p className="note">Then we start with easy walks. Talk to a doctor or qualified exercise professional, and strength work opens once they clear you.</p>}</>;
}
