import { test, expect, describe } from 'bun:test';
import { EX, LADDER, type Equipment } from './catalog';
import * as C from './coach';
const none: Equipment = { dumbbells: [], pair: false, kettlebells: [], band: false, anchor: false, bar: false, pullups: 0, bench: false, chair: true, step: false, quiet: false };
const full: Equipment = { ...none, dumbbells: [4, 6, 8, 10, 12.5], pair: true, band: true, anchor: true, bar: true, pullups: 0, bench: true, step: true };
const P = (o: Partial<C.Profile> = {}): C.Profile => ({ off: 'over10', days: [1, 4], time: '18:00', cue: '', minutes: 20, target: 2, extraSet: false, equipment: full, avoid: [], health: 'clear', healthDate: '2027-01-04', started: '2027-01-04', ...o });
const ses = (date: string, pl: C.Plan, f: (i: C.Planned) => Partial<C.MoveLog> = () => ({})): C.Session => ({ date: date + 'T18:00', day: pl.day, quick: pl.quick, moves: pl.items.map(i => ({ id: i.id, slot: i.slot, target: i.target, weight: i.weight, feel: 'right', sets: Array.from({ length: i.sets }, () => ({ reps: i.target })), ...f(i) })) });
test('every ladder move exists', () => { for (const l of Object.values(LADDER)) for (const id of l) expect(EX[id]).toBeDefined(); });
describe('equipment', () => {
  test('nothing owned gives a full session with nothing impossible', () => { const p = P({ equipment: { ...none, chair: false } }); const c = C.newCoach(p); for (const d of ['A', 'B'] as const) { const pl = C.plan(p, { ...c, next: d }, null, '2027-01-04'); expect(pl.items.length).toBe(5); for (const i of pl.items) { expect(EX[i.id].needs?.(p.equipment) ?? true).toBe(true); expect(i.weight).toBeUndefined(); } } });
  test('single dumbbell never gives a two-dumbbell move', () => { const p = P({ equipment: { ...full, pair: false } }); for (const s of Object.keys(LADDER) as (keyof typeof LADDER)[]) for (const id of C.rungs(s, p)) expect(EX[id].load).not.toBe('pair'); });
  test('no pull-ups offered without a bar or ability', () => { expect(C.rungs('pull', P())).not.toContain('pull_up'); expect(C.rungs('pull', P({ equipment: none }))).toEqual(['prone_y_raise']); });
  test('sore areas are left out', () => { const p = P({ avoid: ['knee', 'wrist', 'shoulder', 'back'] }); for (const s of Object.keys(LADDER) as (keyof typeof LADDER)[]) for (const id of C.rungs(s, p)) expect(EX[id].stress).toEqual([]); expect(C.plan(p, C.newCoach(p), null, '2027-01-04').items.length).toBeGreaterThan(2); });
  test('starts light', () => { const p = P(); const c = { ...C.newCoach(p), rung: { squat: 2 } }; expect(C.plan(p, c, null, '2027-01-04').items[0]).toMatchObject({ id: 'goblet_squat', weight: 8, target: 8 }); });
});
describe('ramp', () => {
  const p = P(), sets = (week: number) => C.plan(p, { ...C.newCoach(p), week }, null, '2027-01-04');
  test('sets and effort match the plan', () => { expect(sets(1).items.every(i => i.sets === 1)).toBe(true); expect(sets(1).rir).toBe('4'); expect(sets(2).items.map(i => i.sets)).toEqual([2, 2, 2, 1, 1]); expect(sets(3).items.every(i => i.sets === 2)).toBe(true); expect(sets(3).rir).toBe('3'); expect(sets(5).rir).toBe('2 to 3'); });
  test('start week follows the break', () => { expect(C.newCoach(P({ off: 'never' })).week).toBe(1); expect(C.newCoach(P({ off: '3to10' })).week).toBe(3); });
  test('week advances only when the weekly target is met', () => { let c = C.newCoach(p); const a = ses('2027-01-04', C.plan(p, c, null, '2027-01-04')); c = C.review(p, c, a, []).coach; expect(c.week).toBe(1); expect(c.next).toBe('B'); const b = ses('2027-01-07', C.plan(p, c, a.date, '2027-01-07')); c = C.review(p, c, b, [a]).coach; expect(c.week).toBe(2); });
  test('quick session counts and is three moves', () => { const q = C.plan(p, C.newCoach(p), null, '2027-01-04', true); expect(q.items.length).toBe(3); const c = C.review(p, C.newCoach(p), ses('2027-01-07', q), [ses('2027-01-04', q)]).coach; expect(c.week).toBe(2); });
});
describe('time away', () => {
  const p = P(), c = { ...C.newCoach(p), week: 6 };
  test('normal gap changes nothing', () => expect(C.plan(p, c, '2027-02-01', '2027-02-05').note).toBeUndefined());
  test('7 to 13 days: one lighter session', () => { const x = C.plan(p, c, '2027-02-01', '2027-02-10'); expect(x.items.every(i => i.sets === 1)).toBe(true); expect(x.note).toContain('lighter'); });
  test('longer gaps step back', () => { expect(C.plan(p, c, '2027-02-01', '2027-02-16').rir).toBe('3'); expect(C.plan(p, c, '2027-02-01', '2027-03-05').rir).toBe('3'); expect(C.plan(p, c, '2027-02-01', '2027-04-20').items.every(i => i.sets === 1)).toBe(true); });
  test('the step back sticks after the session', () => { const s = ses('2027-04-20', C.plan(p, c, '2027-02-01', '2027-04-20')); expect(C.review(p, c, s, [ses('2027-02-01', C.plan(p, c, null, '2027-02-01'))]).coach.week).toBe(1); });
});
describe('progress', () => {
  const p = P(), base = { ...C.newCoach(p), week: 4, rung: { squat: 2 } };
  const run = (c0: C.Coach, f: Partial<C.MoveLog>) => { const c = { ...c0, next: 'A' as const }, pl = C.plan(p, c, null, '2027-02-01'); if (!pl.items.some(i => i.slot === 'squat')) throw Error('squat missing from plan'); return C.review(p, c, ses('2027-02-01', pl, i => i.id === 'goblet_squat' ? f : {}), []).coach; };
  test('meeting the target adds a rep', () => expect(run(base, {}).moves.goblet_squat.target).toBe(9));
  test('range is stretched before a big jump, then weight goes up', () => { expect(C.top('goblet_squat', 8, full)).toBe(17); expect(run(base, { sets: [{ reps: 12 }, { reps: 12 }] }).moves.goblet_squat.weight).toBe(8); expect(run(base, { sets: [{ reps: 17 }, { reps: 17 }] }).moves.goblet_squat).toMatchObject({ weight: 10, target: 8 }); });
  test('no weight increase on a hard day or in week 1', () => { expect(run(base, { feel: 'hard', sets: [{ reps: 17 }] }).moves.goblet_squat.weight).toBe(8); expect(run({ ...base, week: 1 }, { sets: [{ reps: 17 }] }).moves.goblet_squat.weight).toBe(8); });
  test('two misses step back', () => { const c = { ...base, moves: { goblet_squat: { weight: 10, target: 8, misses: 0 } } }; const a = run(c, { weight: 10, sets: [{ reps: 6 }] }); expect(a.moves.goblet_squat).toMatchObject({ weight: 10, misses: 1 }); expect(run(a, { weight: 10, sets: [{ reps: 6 }] }).moves.goblet_squat.weight).toBe(8); });
  test('bodyweight ladder climbs', () => { const c = { ...base, rung: { push: 2 } }; const s = ses('2027-02-01', C.plan(p, c, null, '2027-02-01'), i => i.id === 'knee_push_up' ? { sets: [{ reps: 15 }, { reps: 15 }] } : {}); expect(C.review(p, c, s, []).coach.rung.push).toBe(3); });
  test('pain 4 or 5 holds, above 5 steps down, 0 to 3 clears', () => { const h = run(base, { pain: 4, sets: [{ reps: 17 }] }); expect(h.moves.goblet_squat.weight).toBe(8); expect(h.moves.goblet_squat.pain?.level).toBe(4); expect(run(base, { pain: 7 }).rung.squat).toBe(1); expect(run(h, { pain: 1 }).moves.goblet_squat.pain).toBeUndefined(); });
  test('mostly hard session eases the next one', () => { const s = ses('2027-02-01', C.plan(p, base, null, '2027-02-01'), () => ({ feel: 'hard' })); const c = C.review(p, base, s, []).coach; expect(c.ease).toBe(1); expect(C.plan(p, c, s.date, '2027-02-04').items.every(i => i.sets === 1)).toBe(true); });
});
describe('route and step-up', () => {
  const p = P(), c = C.newCoach(p), mk = (w: number[]) => w.flatMap((n, i) => Array.from({ length: n }, (_, k) => ({ date: C.addDays('2027-01-04', i * 7 + k * 3) + 'T18:00', day: 'A' as const, quick: false, moves: [] })));
  test('a missed week is a detour, never a reset', () => expect(C.route(p, mk([2, 1, 0, 2]), '2027-02-02').map(x => x.state)).toEqual(['hit', 'detour', 'rest', 'hit', 'now', 'next']));
  test('offered after 6 steady weeks only', () => { expect(C.stepUp(p, c, mk([2, 2, 2, 2, 2]), '2027-02-08')).toBe(false); expect(C.stepUp(p, c, mk([2, 2, 1, 2, 1, 2]), '2027-02-15')).toBe(true); expect(C.stepUp(p, c, mk([2, 2, 2, 0, 2, 2]), '2027-02-15')).toBe(false); });
  test('not offered with pain, or again within 2 weeks', () => { const g = mk([2, 2, 2, 2, 2, 2]); expect(C.stepUp(p, { ...c, moves: { x: { target: 1, misses: 0, pain: { level: 4, date: '' } } } }, g, '2027-02-15')).toBe(false); expect(C.stepUp(p, { ...c, offered: '2027-02-10' }, g, '2027-02-15')).toBe(false); });
  test('gentle mode plans no strength work', () => expect(C.plan(P({ health: 'gentle' }), c, null, '2027-01-04').items).toEqual([]));
  test('weeks start on Monday', () => { expect(C.monday('2027-01-10')).toBe('2027-01-04'); expect(C.monday('2027-01-11')).toBe('2027-01-11'); });
  test('a first week that starts late only asks for the days left', () => { const q = P({ started: '2027-01-06' }); expect(C.need(q, '2027-01-04')).toBe(1); expect(C.need(q, '2027-01-11')).toBe(2); expect(C.route(q, mk([1, 1]), '2027-01-19').map(x => x.state).slice(0, 2)).toEqual(['hit', 'detour']); expect(C.need(P({ started: '2027-01-10' }), '2027-01-04')).toBe(1); });
  test('a start date after today still gives a route', () => { const r = C.route(P({ started: '2027-03-01' }), mk([1]), '2027-01-12'); expect(r.map(x => x.state)).toEqual(['detour', 'now', 'next']); expect(C.route(P({ started: '2027-03-01' }), [], '2027-01-12').map(x => x.state)).toEqual(['now', 'next']); });
  test('next day and spare day', () => { expect(C.nextDay(p, '2027-01-04', false)).toBe('2027-01-04'); expect(C.nextDay(p, '2027-01-04', true)).toBe('2027-01-07'); expect(C.nextDay(p, '2027-01-08', false)).toBe('2027-01-11'); expect(C.spareDay([1, 3])).toBe(5); });
});
