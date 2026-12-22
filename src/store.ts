import Dexie, { type EntityTable } from 'dexie';
import { EX } from './catalog';
import type { Coach, MoveLog, Plan, Profile, Session } from './coach';
export interface Draft { plan: Plan; logs: MoveLog[]; item: number; set: number; phase: 'work' | 'rest' | 'feel'; restEnd: number; started: string }
export interface Data { profile?: Profile; coach?: Coach; draft?: Draft; backup?: string; sessions: Session[] }
const db = new Dexie('home-fitness') as Dexie & { kv: EntityTable<{ k: string; v: unknown }, 'k'>; sessions: EntityTable<Session, 'id'> };
db.version(1).stores({ kv: 'k', sessions: '++id, date' });
/** True where the browser forbids storage outright, such as an embedded preview. Real read errors still surface as errors. */
export const blocked = (() => { try { const q = indexedDB.open('home-fitness-probe'); q.onsuccess = () => { q.result.close(); indexedDB.deleteDatabase('home-fitness-probe'); }; return false; } catch { return true; } })();
export async function load(): Promise<Data> {
  if (blocked) return { sessions: [] };
  const kv = Object.fromEntries((await db.kv.toArray()).map(r => [r.k, r.v]));
  return { ...kv, sessions: await db.sessions.orderBy('date').toArray() } as Data;
}
type Patch = Partial<Omit<Data, 'sessions'>>;
export const save = async (patch: Patch, add?: Session) => blocked ? undefined : db.transaction('rw', db.kv, db.sessions, async () => {
  for (const [k, v] of Object.entries(patch)) v === undefined ? await db.kv.delete(k) : await db.kv.put({ k, v });
  if (add) await db.sessions.add(add);
});
export const wipe = async () => blocked ? undefined : db.transaction('rw', db.kv, db.sessions, async () => { await db.kv.clear(); await db.sessions.clear(); });
export const keep = () => navigator.storage?.persist?.().catch(() => false) ?? Promise.resolve(false);

export const pack = (d: Data) => JSON.stringify({ app: 'home-fitness', version: 1, saved: new Date().toISOString(), profile: d.profile, coach: d.coach, sessions: d.sessions });
const day = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d\d-\d\d/.test(s) && !isNaN(Date.parse(s.slice(0, 10)));
const num = (n: unknown): n is number => typeof n === 'number' && isFinite(n);
/** Reads a backup file. Throws a plain message if anything in it is wrong, so a bad file never replaces good data. */
export function unpack(text: string): Data {
  let j: any; try { j = JSON.parse(text); } catch { throw Error('This file is not a backup from this app.'); }
  if (j?.app !== 'home-fitness') throw Error('This file is not a backup from this app.');
  if (j.version !== 1) throw Error('This backup comes from a newer version of the app.');
  const p = j.profile, c = j.coach, bad = () => Error('This backup is damaged, so nothing was changed.');
  if (!p || !Array.isArray(p.days) || !p.days.length || !p.days.every((d: unknown) => num(d) && d >= 0 && d < 7) || !num(p.target) || !p.equipment || !Array.isArray(p.equipment.dumbbells) || !Array.isArray(p.equipment.kettlebells) || !Array.isArray(p.avoid) || !day(p.started) || !day(p.healthDate)) throw bad();
  if (!c || !num(c.week) || !['A', 'B'].includes(c.next) || typeof c.moves !== 'object' || !c.moves || typeof c.rung !== 'object' || !c.rung) throw bad();
  if (!Array.isArray(j.sessions) || !j.sessions.every((s: any) => day(s?.date) && Array.isArray(s.moves) && s.moves.every((m: any) => EX[m?.id] && Array.isArray(m.sets) && m.sets.every((q: any) => num(q?.reps))))) throw bad();
  return { profile: p, coach: c, sessions: j.sessions.map(({ id, ...s }: any) => s) };
}
export const restore = (d: Data) => db.transaction('rw', db.kv, db.sessions, async () => {
  await db.kv.clear(); await db.sessions.clear();
  await db.kv.bulkPut([{ k: 'profile', v: d.profile }, { k: 'coach', v: d.coach }, { k: 'backup', v: new Date().toISOString() }]); await db.sessions.bulkAdd(d.sessions);
});
/** iPhone share sheet when it is there, a normal download when it is not. Returns false if the person cancelled. */
export async function hand(name: string, type: string, text: string): Promise<boolean> {
  const f = new File([text], name, { type });
  if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ files: [f] }); return true; } catch (e) { if ((e as Error).name === 'AbortError') return false; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return true;
}
/** Weekly reminders for the phone's own calendar, in local time. */
export function calendar(p: Profile, today: string, first: string) {
  const D = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'], t = p.time.replace(':', '') + '00', d = first.replaceAll('-', '');
  const esc = (s: string) => s.replace(/[\\;,]/g, m => '\\' + m).replace(/\r?\n/g, ' ');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Home Workout//EN', 'BEGIN:VEVENT', `UID:home-workout-${today}-${t}@local`, `DTSTAMP:${today.replaceAll('-', '')}T000000Z`, `DTSTART:${d}T${t}`, `DURATION:PT${p.minutes}M`, `RRULE:FREQ=WEEKLY;BYDAY=${p.days.map(x => D[x]).join(',')}`, 'SUMMARY:Workout', `DESCRIPTION:${esc(p.cue ? `After I ${p.cue}, I start my workout. 10 minutes counts too.` : '10 minutes counts too.')}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Workout', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}
