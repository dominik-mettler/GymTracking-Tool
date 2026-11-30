import Dexie, { type Table } from 'dexie';
import type { ActiveWorkout, BodyEntry, Exercise, Routine, Settings, Workout } from './types';
import { migrateId, variantExercise } from './movements';

class GymDB extends Dexie {
  exercises!: Table<Exercise, string>;
  workouts!: Table<Workout, string>;
  routines!: Table<Routine, string>;
  body!: Table<BodyEntry, string>;
  settings!: Table<Settings, string>;
  active!: Table<ActiveWorkout, string>;

  constructor() {
    super('gym-tracker');
    this.version(1).stores({
      exercises: 'id, muscle, equipment',
      workouts: 'id, startedAt, routineId',
      routines: 'id, updatedAt',
      body: 'id, date',
      settings: 'id',
      active: 'id'
    });
    // v2: built-in exercises became movements + variants; rewrite old ids in all data.
    this.version(2)
      .stores({})
      .upgrade(async (tx) => {
        await tx.table('workouts').toCollection().modify((w: Workout) => migrateWorkout(w));
        await tx.table('routines').toCollection().modify((r: Routine) => {
          r.exercises.forEach((e) => (e.exerciseId = migrateId(e.exerciseId)));
        });
        await tx.table('active').toCollection().modify((a: ActiveWorkout) => migrateWorkout(a.workout));
        await tx.table('exercises').filter((e: Exercise) => e.builtin).delete();
      });
  }
}

function migrateWorkout(w: Workout): void {
  w.exercises.forEach((e) => (e.exerciseId = migrateId(e.exerciseId)));
}

export const db = new GymDB();

/** Catalogue variants are computed from their id; custom exercises live in the database. */
export async function getExercise(id: string): Promise<Exercise | undefined> {
  return variantExercise(id) ?? (await db.exercises.get(id));
}

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function detectLang(): 'de' | 'en' {
  const l = (navigator.language || 'en').toLowerCase();
  return l.startsWith('de') ? 'de' : 'en';
}

export const DEFAULT_SETTINGS: Settings = {
  id: 'settings',
  lang: 'en',
  unit: 'kg',
  defaultRestSec: 90,
  theme: 'dark',
  seeded: false
};

/** Creates default settings on first launch. */
export async function initDB(): Promise<void> {
  await db.transaction('rw', db.settings, async () => {
    const s = await db.settings.get('settings');
    if (!s) await db.settings.put({ ...DEFAULT_SETTINGS, lang: detectLang(), seeded: true });
  });
}

export interface ExportData {
  app: 'gym-tracker';
  version: 1;
  exportedAt: number;
  exercises: Exercise[];
  workouts: Workout[];
  routines: Routine[];
  body: BodyEntry[];
  settings?: Settings;
}

export async function exportAll(): Promise<ExportData> {
  const [exercises, workouts, routines, body, settings] = await Promise.all([
    db.exercises.filter((e) => !e.builtin).toArray(),
    db.workouts.toArray(),
    db.routines.toArray(),
    db.body.toArray(),
    db.settings.get('settings')
  ]);
  return { app: 'gym-tracker', version: 1, exportedAt: Date.now(), exercises, workouts, routines, body, settings };
}

export async function importAll(data: ExportData): Promise<void> {
  if (data?.app !== 'gym-tracker') throw new Error('invalid file');
  // backups from before the exercise catalogue use the old built-in ids
  data.workouts?.forEach(migrateWorkout);
  data.routines?.forEach((r) => r.exercises.forEach((e) => (e.exerciseId = migrateId(e.exerciseId))));
  data.exercises = data.exercises?.filter((e) => !e.builtin);
  await db.transaction('rw', [db.exercises, db.workouts, db.routines, db.body, db.settings], async () => {
    if (data.exercises?.length) await db.exercises.bulkPut(data.exercises);
    if (data.workouts?.length) await db.workouts.bulkPut(data.workouts);
    if (data.routines?.length) await db.routines.bulkPut(data.routines);
    if (data.body?.length) await db.body.bulkPut(data.body);
    if (data.settings) await db.settings.put({ ...data.settings, id: 'settings', seeded: true });
  });
}

export async function deleteAllData(): Promise<void> {
  await db.transaction('rw', [db.exercises, db.workouts, db.routines, db.body, db.active], async () => {
    await db.workouts.clear();
    await db.routines.clear();
    await db.body.clear();
    await db.active.clear();
    await db.exercises.filter((e) => !e.builtin).delete();
  });
}
