export type Stress = 'knee' | 'shoulder' | 'wrist' | 'back';
export type Load = 'none' | 'db' | 'pair' | 'band';
export interface Equipment { dumbbells: number[]; pair: boolean; kettlebells: number[]; band: boolean; anchor: boolean; bar: boolean; pullups: number; bench: boolean; chair: boolean; step: boolean; quiet: boolean }
export interface Exercise { id: string; needs?: (e: Equipment) => boolean; load: Load; unit: 'reps' | 'sec'; range: [number, number]; oneSided?: boolean; stress: Stress[]; start?: number; kit?: string }
const db = (e: Equipment) => e.dumbbells.length > 0 || e.kettlebells.length > 0;
const pair = (e: Equipment) => e.dumbbells.length > 0 && e.pair;
const X = (id: string, load: Load, range: [number, number], stress: Stress[] = [], o: Partial<Exercise> = {}): Exercise => ({ id, load, range, stress, unit: 'reps', ...o });
export const EX: Record<string, Exercise> = Object.fromEntries([
  X('chair_squat', 'none', [8, 15], [], { needs: e => e.chair, kit: 'Chair' }),
  X('air_squat', 'none', [8, 20], ['knee']),
  X('goblet_squat', 'db', [8, 12], ['knee'], { needs: db, start: 8 }),
  X('split_squat', 'none', [6, 15], ['knee'], { oneSided: true }),
  X('reverse_lunge', 'none', [6, 15], ['knee'], { oneSided: true }),
  X('step_up', 'none', [6, 15], ['knee'], { oneSided: true, needs: e => e.step, kit: 'Step' }),
  X('bulgarian_split_squat', 'pair', [6, 12], ['knee'], { oneSided: true, needs: e => pair(e) && e.bench, start: 4, kit: 'Bench' }),
  X('glute_bridge', 'none', [10, 20], []),
  X('single_leg_glute_bridge', 'none', [6, 15], [], { oneSided: true }),
  X('db_romanian_deadlift', 'pair', [8, 12], ['back'], { needs: pair, start: 8 }),
  X('wall_push_up', 'none', [8, 20], []),
  X('incline_push_up', 'none', [6, 15], ['wrist'], { needs: e => e.bench || e.step, kit: 'Bench or step' }),
  X('knee_push_up', 'none', [6, 15], ['wrist']),
  X('push_up', 'none', [5, 20], ['wrist', 'shoulder']),
  X('db_floor_press', 'pair', [8, 12], [], { needs: pair, start: 6 }),
  X('db_overhead_press', 'pair', [8, 12], ['shoulder'], { needs: pair, start: 4 }),
  X('prone_y_raise', 'none', [6, 15], ['shoulder']),
  X('band_row', 'band', [10, 20], [], { needs: e => e.band && e.anchor }),
  X('band_pull_apart', 'band', [10, 20], ['shoulder'], { needs: e => e.band }),
  X('one_arm_db_row', 'db', [8, 12], [], { oneSided: true, needs: e => db(e) && e.bench, start: 8, kit: 'Bench' }),
  X('db_bent_over_row', 'pair', [8, 12], ['back'], { needs: pair, start: 6 }),
  X('dead_hang', 'none', [10, 40], ['shoulder'], { needs: e => e.bar, unit: 'sec' }),
  X('pull_up_negative', 'none', [2, 6], ['shoulder'], { needs: e => e.bar && e.step, kit: 'Step' }),
  X('pull_up', 'none', [2, 10], ['shoulder'], { needs: e => e.bar && e.pullups > 0 }),
  X('dead_bug', 'none', [6, 12], []),
  X('plank', 'none', [15, 45], ['shoulder'], { unit: 'sec' }),
  X('bird_dog', 'none', [6, 12], ['wrist']),
  X('side_plank', 'none', [10, 40], ['shoulder'], { unit: 'sec', oneSided: true }),
  X('pallof_press', 'band', [8, 15], [], { oneSided: true, needs: e => e.band && e.anchor }),
  X('suitcase_carry', 'db', [20, 45], [], { unit: 'sec', oneSided: true, needs: db, start: 10 }),
  X('march', 'none', [60, 120], [], { unit: 'sec' }),
].map(x => [x.id, x]));
// Easy to hard. The coach moves along a ladder one rung at a time.
export const LADDER = {
  squat: ['chair_squat', 'air_squat', 'goblet_squat'],
  lunge: ['split_squat', 'reverse_lunge', 'step_up', 'bulgarian_split_squat'],
  bridge: ['glute_bridge', 'single_leg_glute_bridge'],
  hinge: ['glute_bridge', 'db_romanian_deadlift'],
  push: ['wall_push_up', 'incline_push_up', 'knee_push_up', 'push_up'],
  press: ['wall_push_up', 'knee_push_up', 'db_floor_press', 'db_overhead_press'],
  row: ['prone_y_raise', 'band_row', 'one_arm_db_row', 'db_bent_over_row'],
  pull: ['prone_y_raise', 'band_pull_apart', 'dead_hang', 'pull_up_negative', 'pull_up'],
  core: ['dead_bug', 'plank'],
  side: ['bird_dog', 'side_plank', 'pallof_press'],
  carry: ['march', 'suitcase_carry'],
} as const;
export type Slot = keyof typeof LADDER;
export const DAY: Record<'A' | 'B', Slot[]> = { A: ['squat', 'push', 'bridge', 'row', 'core', 'carry'], B: ['lunge', 'press', 'hinge', 'pull', 'side', 'carry'] };
export const QUICK: Record<'A' | 'B', Slot[]> = { A: ['squat', 'push', 'row'], B: ['lunge', 'press', 'pull'] };
