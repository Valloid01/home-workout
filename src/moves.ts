import { EX, type Equipment, type Slot } from './catalog';
export interface Move { id: string; name: string; primary: string[]; secondary: string[]; view: { yaw: number; target: number; distance: number; pitch?: number }; cues: { until: number; text: string }[]; steps: string[]; avoid: string[]; sources: string[] }
const files = import.meta.glob<Move>('./data/moves/*.json', { eager: true, import: 'default' });
const all = Object.fromEntries(Object.values(files).map(m => [m.id, m]));
export const move = (id: string): Move | undefined => all[id];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
export const nameOf = (id: string) => all[id]?.name ?? cap(id.replace(/_/g, ' ').replace(/\bdb\b/, 'dumbbell'));
export const muscle = (m: string) => m.replace('_', ' ');
export const GROUPS: [string, Slot[]][] = [['Legs', ['squat', 'lunge']], ['Hips', ['bridge', 'hinge']], ['Push', ['push', 'press']], ['Pull', ['row', 'pull']], ['Core', ['core', 'side']], ['Finish', ['carry']]];
const NEED: Record<string, string> = { chair_squat: 'a chair', goblet_squat: 'a dumbbell or kettlebell', step_up: 'a step', bulgarian_split_squat: 'two dumbbells and a bench', db_romanian_deadlift: 'two dumbbells', incline_push_up: 'a bench or step', db_floor_press: 'two dumbbells', db_overhead_press: 'two dumbbells', band_row: 'a band you can anchor', band_pull_apart: 'a band', one_arm_db_row: 'a weight and a bench', db_bent_over_row: 'two dumbbells', dead_hang: 'a pull-up bar', pull_up_negative: 'a bar and a step', pull_up: 'a bar, and your first pull-up', pallof_press: 'a band you can anchor', suitcase_carry: 'a dumbbell or kettlebell' };
export const missing = (id: string, e: Equipment) => (EX[id].needs?.(e) ?? true) ? null : NEED[id];
