import { EX, LADDER, DAY, QUICK, type Equipment, type Slot, type Stress } from './catalog';
export type Break = 'under3' | '3to10' | 'over10' | 'never';
export type Feel = 'easy' | 'right' | 'hard';
export interface Profile { off: Break; days: number[]; time: string; cue: string; minutes: 20 | 30; target: number; extraSet: boolean; equipment: Equipment; avoid: Stress[]; health: 'clear' | 'cleared' | 'gentle'; healthDate: string; started: string }
export interface MoveState { weight?: number; target: number; misses: number; pain?: { level: number; date: string } }
export interface Coach { rung: Partial<Record<Slot, number>>; moves: Record<string, MoveState>; week: number; weekDone: string; next: 'A' | 'B'; offered?: string; locked?: boolean; ease?: number }
export interface Planned { slot: Slot; id: string; sets: number; target: number; weight?: number }
export interface Plan { day: 'A' | 'B'; quick: boolean; gentle: boolean; rir: string; items: Planned[]; note?: string; minutes: number }
export interface SetLog { reps: number }
export interface MoveLog { id: string; slot: Slot; target: number; weight?: number; sets: SetLog[]; feel?: Feel; pain?: number }
export interface Session { id?: number; date: string; day: 'A' | 'B'; quick: boolean; gentle?: boolean; moves: MoveLog[] }

const DAYMS = 864e5;
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const at = (s: string) => new Date(s.slice(0, 10) + 'T12:00:00');
export const gap = (a: string, b: string) => Math.round((at(b).getTime() - at(a).getTime()) / DAYMS);
export const monday = (s: string) => { const d = at(s); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return iso(d); };
export const addDays = (s: string, n: number) => { const d = at(s); d.setDate(d.getDate() + n); return iso(d); };

const START_WEEK: Record<Break, number> = { never: 1, over10: 1, '3to10': 3, under3: 5 };
export const newCoach = (p: Profile): Coach => ({ rung: {}, moves: {}, week: START_WEEK[p.off], weekDone: '', next: 'A' });

/** Rungs this person can really do: equipment owned, sore areas skipped. Falls back to the easiest move that needs nothing. */
export function rungs(slot: Slot, p: Profile): string[] {
  const own = LADDER[slot].filter(id => EX[id].needs?.(p.equipment) ?? true);
  const ok = own.filter(id => !EX[id].stress.some(s => p.avoid.includes(s)));
  return ok;
}
function firstRung(slot: Slot, p: Profile, n: number) {
  if (slot === 'carry' || slot === 'row' || slot === 'side') return n - 1 > 0 && slot !== 'side' ? Math.min(1, n - 1) : 0;
  if (slot === 'pull') { const l = rungs(slot, p); const up = l.indexOf('pull_up'); if (p.equipment.pullups >= 3 && up >= 0) return up; const h = l.indexOf('dead_hang'); return h >= 0 ? h : Math.min(1, n - 1); }
  return p.off === 'never' ? 0 : Math.min(1, n - 1);
}
export function weights(id: string, e: Equipment): number[] {
  const l = EX[id].load; const w = l === 'pair' ? e.dumbbells : l === 'db' ? [...e.dumbbells, ...e.kettlebells] : [];
  return [...new Set(w)].sort((a, b) => a - b);
}
const startWeight = (id: string, e: Equipment) => { const w = weights(id, e); return w.length ? w.filter(x => x <= (EX[id].start ?? 6)).pop() ?? w[0] : undefined; };
/** Top of the rep range. Stretched by 5 when the next weight is more than 10% heavier. */
export function top(id: string, weight: number | undefined, e: Equipment) {
  const hi = EX[id].range[1]; if (weight === undefined) return hi;
  const nx = weights(id, e).find(w => w > weight); return nx && (nx - weight) / weight > .1 ? hi + 5 : hi;
}
const current = (slot: Slot, p: Profile, c: Coach) => { const l = rungs(slot, p); if (!l.length) return null; const i = Math.max(0, Math.min(l.length - 1, c.rung[slot] ?? firstRung(slot, p, l.length))); return { list: l, i, id: l[i] }; };
const state = (id: string, p: Profile, c: Coach): MoveState => c.moves[id] ? { ...c.moves[id] } : { weight: startWeight(id, p.equipment), target: EX[id].range[0], misses: 0 };

export function plan(p: Profile, c: Coach, last: string | null, today: string, quick = false): Plan {
  const day = c.next;
  if (p.health === 'gentle') return { day, quick: false, gentle: true, rir: '', items: [], minutes: 10, note: 'Easy walk until a professional clears you.' };
  const away = last ? gap(last, today) : 0; let week = c.week, light = false, note: string | undefined;
  if (away >= 70) { week = Math.min(week, 1); note = 'Good to have you back. We start fresh and easy.'; }
  else if (away >= 28) { week = Math.min(week, 3); note = 'Good to have you back. We ease in again.'; }
  else if (away >= 14) { week = Math.max(1, Math.min(week, week >= 5 ? 3 : week - 1)); note = 'A bit lighter after your break.'; }
  else if (away >= 7) { light = true; note = 'One lighter session, then back to normal.'; }
  if ((c.ease ?? 0) > 0) { light = true; note = 'Easier this time, so you can recover.'; }
  const base = week === 1 ? 1 : 2, slots = quick ? QUICK[day] : DAY[day].slice(0, p.minutes === 30 ? 6 : 5);
  const items: Planned[] = []; const used = new Set<string>();
  slots.forEach((slot, n) => {
    const cur = current(slot, p, c); if (!cur) return;
    let id = cur.id; if (used.has(id)) { const other = cur.list.find(x => !used.has(x)); if (!other) return; id = other; }
    used.add(id); const m = state(id, p, c);
    let sets = quick ? 1 : week === 2 ? (n < 3 ? 2 : 1) : base;
    if (!quick && week >= 5 && (p.extraSet || p.minutes === 30) && n < 2) sets = 3;
    if (light) sets = Math.max(1, sets - 1);
    if ((m.pain?.level ?? 0) > 5) sets = Math.max(1, Math.floor(sets / 2));
    if (slot === 'carry') sets = 1;
    items.push({ slot, id, sets, target: m.target, weight: m.weight });
  });
  const lvl = Math.min(4, (week === 1 ? 4 : week === 2 ? 3.5 : week <= 4 ? 3 : 2.5) + (light ? 1 : 0));
  const rir = ({ 4: '4', 3.5: '3 to 4', 3: '3', 2.5: '2 to 3' } as Record<number, string>)[lvl];
  return { day, quick, gentle: false, rir, items, note, minutes: quick ? 10 : estimate(items) };
}
export function estimate(items: Planned[]) { let s = 180; for (const i of items) { const x = EX[i.id], one = x.unit === 'sec' ? i.target : i.target * 4; s += i.sets * (one * (x.oneSided ? 2 : 1) + 65) + 25; } return Math.max(10, Math.round(s / 60)); }

/** Update targets after a session. Returns the new coach state and plain-language changes. */
export function review(p: Profile, c0: Coach, s: Session, sessions: Session[]): { coach: Coach; changes: string[]; names: string[] } {
  const c: Coach = structuredClone(c0), changes: string[] = [], names: string[] = [], day = s.date.slice(0, 10);
  if (s.gentle) return { coach: c, changes, names };
  const prev = sessions.filter(x => x.date < s.date && !x.gentle).sort((a, b) => a.date < b.date ? 1 : -1)[0];
  const away = prev ? gap(prev.date, day) : 0;
  if (away >= 70) c.week = Math.min(c.week, 1); else if (away >= 28) c.week = Math.min(c.week, 3); else if (away >= 14) c.week = Math.max(1, Math.min(c.week, c.week >= 5 ? 3 : c.week - 1));
  const say = (id: string, t: string) => { names.push(id); changes.push(t); };
  let hard = 0;
  for (const m of s.moves) {
    if (!m.sets.length) continue;
    const x = EX[m.id], st = state(m.id, p, c); if (m.weight !== undefined) st.weight = m.weight;
    const l = rungs(m.slot, p), i = l.indexOf(m.id), lo = x.range[0], hi = top(m.id, st.weight, p.equipment), min = Math.min(...m.sets.map(q => q.reps));
    const ws = weights(m.id, p.equipment), up = ws.find(w => w > (st.weight ?? Infinity)), down = ws.filter(w => w < (st.weight ?? -1)).pop();
    const step = (d: number) => { if (i < 0 || !l[i + d]) return false; c.rung[m.slot] = i + d; return true; };
    if (m.feel === 'hard') hard++;
    if (m.pain !== undefined && m.pain > 3) {
      st.pain = { level: m.pain, date: st.pain?.date ?? day }; st.target = Math.min(st.target, Math.max(lo, min));
      if (m.pain > 5) { if (step(-1)) say(l[i - 1], 'easier version next time, because of the pain'); else if (down !== undefined) { st.weight = down; say(m.id, `down to ${down} kg, because of the pain`); } else say(m.id, 'fewer sets next time, because of the pain'); }
      else say(m.id, 'staying the same until the pain settles');
      c.moves[m.id] = st; continue;
    }
    if (m.pain !== undefined) delete st.pain;
    if (min < lo) {
      st.misses++;
      if (st.misses >= 2 || min < lo * .6) { st.misses = 0; st.target = lo; if (down !== undefined) { st.weight = down; say(m.id, `down to ${down} kg to build back up`); } else if (step(-1)) say(l[i - 1], 'an easier version to build up from'); }
      c.moves[m.id] = st; continue;
    }
    st.misses = 0;
    const farPast = min >= hi + 5, may = (c.week >= 3 || farPast) && !s.quick && m.feel !== 'hard';
    if (may && min >= hi) {
      if (up !== undefined) { st.weight = up; st.target = lo; say(m.id, `up to ${up} kg`); }
      else if (step(1)) { say(l[i + 1], 'a harder version unlocked'); st.target = hi; }
      else { st.target = Math.min(x.unit === 'sec' ? 60 : 30, min + (x.unit === 'sec' ? 5 : 1)); say(m.id, x.load === 'none' ? 'pause for a second at the hardest point' : 'slow the lowering to 3 seconds'); }
    } else if (may && min >= m.target) { st.target = Math.min(hi, Math.max(m.target, min) + (x.unit === 'sec' ? 5 : 1)); if (st.target > m.target) say(m.id, `aim for ${st.target}${x.unit === 'sec' ? ' seconds' : ' reps'}`); }
    c.moves[m.id] = st;
  }
  c.ease = Math.max(0, (c.ease ?? 0) - 1);
  if (s.moves.length >= 3 && hard > s.moves.length / 2 && !s.quick) c.ease = 1;
  c.next = s.day === 'A' ? 'B' : 'A';
  const wk = monday(day), done = [...sessions.filter(x => x.date !== s.date), s].filter(x => monday(x.date) === wk).length;
  if (done >= p.target && c.weekDone !== wk) { c.weekDone = wk; c.week++; }
  return { coach: c, changes, names };
}
/** Workouts that make a full week. The first week only asks for the chosen days that were still ahead. */
export function need(p: Profile, week: string) {
  if (week !== monday(p.started)) return p.target;
  const from = (at(p.started).getDay() + 6) % 7;
  return Math.max(1, Math.min(p.target, p.days.filter(d => (d + 6) % 7 >= from).length));
}
export type Stop = { start: string; done: number; state: 'hit' | 'detour' | 'rest' | 'now' | 'next' };
export function route(p: Profile, sessions: Session[], today: string, ahead = 1): Stop[] {
  const now = monday(today), out: Stop[] = [], first = [now, monday(p.started), ...sessions.map(s => monday(s.date))].sort()[0];
  for (let w = first; w <= addDays(now, 7 * ahead); w = addDays(w, 7)) {
    const done = sessions.filter(s => monday(s.date) === w).length;
    out.push({ start: w, done, state: w > now ? 'next' : w === now ? 'now' : done >= need(p, w) ? 'hit' : done ? 'detour' : 'rest' });
  }
  return out;
}
/** Offer one increase only after 6 steady weeks: 80% done, no empty week in the last 4, no open pain. */
export function stepUp(p: Profile, c: Coach, sessions: Session[], today: string): boolean {
  if (p.health === 'gentle' || (c.offered && gap(c.offered, today) < 14)) return false;
  if (p.target >= 3 && p.minutes === 30 && p.extraSet) return false;
  if (Object.values(c.moves).some(m => m.pain)) return false;
  const w = route(p, sessions, today, 0).slice(0, -1).slice(-6); if (w.length < 6) return false;
  return w.reduce((a, x) => a + Math.min(x.done, p.target), 0) >= .8 * 6 * p.target && w.slice(-4).every(x => x.done > 0);
}
export const healthExpired = (p: Profile, today: string) => gap(p.healthDate, today) > 365;

/** Next chosen training day, today included unless already trained. */
export function nextDay(p: Profile, today: string, doneToday: boolean) {
  for (let i = doneToday ? 1 : 0; i < 8; i++) { const d = addDays(today, i); if (p.days.includes(at(d).getDay())) return d; }
  return addDays(today, 1);
}
/** The day furthest from the ones already chosen. */
export function spareDay(days: number[]) {
  const far = (d: number) => Math.min(...days.map(x => Math.min((d - x + 7) % 7, (x - d + 7) % 7)));
  return [1, 2, 3, 4, 5, 6, 0].filter(d => !days.includes(d)).sort((a, b) => far(b) - far(a))[0];
}
