import { db, uid } from '../db/db';
import type { Routine, RoutineExercise, Workout, WorkoutExercise, WorkoutSet } from '../db/types';

export function newSet(prev?: Partial<WorkoutSet>): WorkoutSet {
  return {
    id: uid(),
    type: 'normal',
    weight: prev?.weight,
    reps: prev?.reps,
    durationSec: prev?.durationSec,
    distanceKm: prev?.distanceKm,
    done: false
  };
}

export function newWorkoutExercise(exerciseId: string, restSec: number): WorkoutExercise {
  return { id: uid(), exerciseId, restSec, sets: [newSet()] };
}

export function workoutFromRoutine(r: Routine): Workout {
  return {
    id: uid(),
    name: r.name,
    routineId: r.id,
    startedAt: Date.now(),
    exercises: r.exercises.map((re) => ({
      id: uid(),
      exerciseId: re.exerciseId,
      restSec: re.restSec,
      notes: re.notes,
      supersetId: re.supersetId,
      target: re.target,
      sets: (re.sets.length ? re.sets : [{ type: 'normal' as const }]).map((s) => ({ id: uid(), ...s, done: false }))
    }))
  };
}

export function routineExercisesFromWorkout(w: Workout, onlyDone = false): RoutineExercise[] {
  return w.exercises
    .map((e) => ({
      exerciseId: e.exerciseId,
      restSec: e.restSec,
      notes: e.notes,
      supersetId: e.supersetId,
      target: e.target,
      sets: e.sets
        .filter((s) => !onlyDone || s.done)
        .map(({ type, weight, reps, durationSec, distanceKm }) => ({ type, weight, reps, durationSec, distanceKm }))
    }))
    .filter((e) => e.sets.length > 0);
}

/**
 * Keeps superset members next to each other (group placed where its first member is)
 * and dissolves "supersets" that have only one exercise left.
 */
export function normalizeSupersets<T extends { supersetId?: string }>(list: T[]): T[] {
  const sizes = new Map<string, number>();
  for (const e of list) if (e.supersetId) sizes.set(e.supersetId, (sizes.get(e.supersetId) ?? 0) + 1);
  const cleaned = list.map((e) => (e.supersetId && (sizes.get(e.supersetId) ?? 0) < 2 ? { ...e, supersetId: undefined } : e));
  const out: T[] = [];
  const placed = new Set<string>();
  for (const e of cleaned) {
    if (!e.supersetId) out.push(e);
    else if (!placed.has(e.supersetId)) {
      placed.add(e.supersetId);
      out.push(...cleaned.filter((x) => x.supersetId === e.supersetId));
    }
  }
  return out;
}

export async function startWorkout(w: Workout): Promise<void> {
  await db.active.put({ id: 'active', workout: w });
}

export async function updateActive(fn: (w: Workout) => Workout): Promise<void> {
  await db.transaction('rw', db.active, async () => {
    const a = await db.active.get('active');
    if (!a) return;
    await db.active.put({ ...a, workout: fn(a.workout) });
  });
}

// Rest updates only touch the rest fields (never write back a stale copy of the workout).
export async function startRest(sec: number): Promise<void> {
  if (sec <= 0) {
    await db.active.update('active', { restEndsAt: undefined, restTotalSec: undefined });
    return;
  }
  await db.active.update('active', { restEndsAt: Date.now() + sec * 1000, restTotalSec: sec });
}

export async function adjustRest(deltaSec: number): Promise<void> {
  await db.transaction('rw', db.active, async () => {
    const a = await db.active.get('active');
    if (!a?.restEndsAt) return;
    const ends = a.restEndsAt + deltaSec * 1000;
    if (ends <= Date.now()) await db.active.update('active', { restEndsAt: undefined, restTotalSec: undefined });
    else await db.active.update('active', { restEndsAt: ends, restTotalSec: Math.max(1, (a.restTotalSec ?? 0) + deltaSec) });
  });
}

export async function discardActive(): Promise<void> {
  await db.active.delete('active');
}

/** Cleans up the workout (drops unchecked sets and empty exercises), saves it and clears the active slot. */
export async function finishActive(): Promise<Workout | undefined> {
  return db.transaction('rw', db.active, db.workouts, async () => {
    const a = await db.active.get('active');
    if (!a) return undefined;
    const w: Workout = {
      ...a.workout,
      endedAt: Date.now(),
      exercises: a.workout.exercises
        .map((e) => ({ ...e, sets: e.sets.filter((s) => s.done) }))
        .filter((e) => e.sets.length > 0)
    };
    await db.workouts.put(w);
    await db.active.delete('active');
    return w;
  });
}

let audioCtx: AudioContext | undefined;
/** Short beep + vibration when the rest timer ends. */
export function restDoneSignal(): void {
  try {
    navigator.vibrate?.([200, 100, 200]);
  } catch {
    /* ignore */
  }
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audioCtx ??= new Ctx();
    const ctx = audioCtx;
    [0, 0.25].forEach((offset) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + offset);
      g.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + offset + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + offset + 0.2);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + offset);
      o.stop(ctx.currentTime + offset + 0.22);
    });
  } catch {
    /* ignore */
  }
}

/** Must be called from a user gesture on iOS so later beeps can play. */
export function unlockAudio(): void {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audioCtx ??= new Ctx();
    if (audioCtx.state === 'suspended') void audioCtx.resume();
  } catch {
    /* ignore */
  }
}
