import type { ExerciseKind, Workout, WorkoutSet } from '../db/types';

/** A set counts toward stats once checked off and not a warm-up. */
export function counts(s: WorkoutSet): boolean {
  return s.done && s.type !== 'warmup';
}

/** Epley estimate of one-rep max. */
export function e1rm(weight = 0, reps = 0): number {
  if (!weight || !reps) return 0;
  if (reps === 1) return weight;
  return weight * (1 + reps / 30);
}

export function setVolume(s: WorkoutSet): number {
  return (s.weight ?? 0) * (s.reps ?? 0);
}

export function workoutVolume(w: Workout): number {
  let v = 0;
  for (const ex of w.exercises) for (const s of ex.sets) if (counts(s)) v += setVolume(s);
  return v;
}

export function workoutSetCount(w: Workout): number {
  let n = 0;
  for (const ex of w.exercises) for (const s of ex.sets) if (counts(s)) n++;
  return n;
}

export function workoutDurationSec(w: Workout): number {
  return Math.max(0, ((w.endedAt ?? Date.now()) - w.startedAt) / 1000);
}

export interface SessionStats {
  workoutId: string;
  date: number;
  sets: WorkoutSet[];
  maxWeight: number;
  bestE1rm: number;
  volume: number;
  bestSetVolume: number;
  maxReps: number;
  maxDuration: number;
  maxDistance: number;
}

function sessionStats(workoutId: string, date: number, sets: WorkoutSet[]): SessionStats {
  const st: SessionStats = {
    workoutId,
    date,
    sets,
    maxWeight: 0,
    bestE1rm: 0,
    volume: 0,
    bestSetVolume: 0,
    maxReps: 0,
    maxDuration: 0,
    maxDistance: 0
  };
  for (const s of sets) {
    if (!counts(s)) continue;
    const vol = setVolume(s);
    st.maxWeight = Math.max(st.maxWeight, s.weight ?? 0);
    st.bestE1rm = Math.max(st.bestE1rm, e1rm(s.weight, s.reps));
    st.volume += vol;
    st.bestSetVolume = Math.max(st.bestSetVolume, vol);
    st.maxReps = Math.max(st.maxReps, s.reps ?? 0);
    st.maxDuration = Math.max(st.maxDuration, s.durationSec ?? 0);
    st.maxDistance = Math.max(st.maxDistance, s.distanceKm ?? 0);
  }
  return st;
}

/** Per-session stats for one exercise, oldest first. */
export function exerciseHistory(exerciseId: string, workouts: Workout[]): SessionStats[] {
  const out: SessionStats[] = [];
  for (const w of workouts) {
    const sets = w.exercises.filter((e) => e.exerciseId === exerciseId).flatMap((e) => e.sets);
    if (!sets.some(counts)) continue;
    out.push(sessionStats(w.id, w.startedAt, sets));
  }
  return out.sort((a, b) => a.date - b.date);
}

export type RecordType = 'maxWeight' | 'bestE1rm' | 'bestSetVolume' | 'maxReps' | 'maxDuration' | 'maxDistance';

export function recordTypesFor(kind: ExerciseKind): RecordType[] {
  switch (kind) {
    case 'weight_reps':
      return ['maxWeight', 'bestE1rm', 'bestSetVolume'];
    case 'bodyweight_reps':
      return ['maxReps'];
    case 'duration':
      return ['maxDuration'];
    case 'distance_duration':
      return ['maxDistance', 'maxDuration'];
  }
}

export function bestOf(history: SessionStats[], type: RecordType): { value: number; date?: number } {
  let best = { value: 0, date: undefined as number | undefined };
  for (const h of history) if (h[type] > best.value) best = { value: h[type], date: h.date };
  return best;
}

export interface NewRecord {
  exerciseId: string;
  type: RecordType;
  value: number;
}

/** Records set in `workout` compared to all earlier workouts. First-ever sessions don't count as records. */
export function findNewRecords(
  workout: Workout,
  earlier: Workout[],
  kindOf: (exerciseId: string) => ExerciseKind | undefined
): NewRecord[] {
  const result: NewRecord[] = [];
  const ids = [...new Set(workout.exercises.map((e) => e.exerciseId))];
  for (const id of ids) {
    const kind = kindOf(id);
    if (!kind) continue;
    const prev = exerciseHistory(id, earlier.filter((w) => w.startedAt < workout.startedAt && w.id !== workout.id));
    if (!prev.length) continue;
    const cur = exerciseHistory(id, [workout])[0];
    if (!cur) continue;
    for (const type of recordTypesFor(kind)) {
      const before = bestOf(prev, type).value;
      if (cur[type] > before && cur[type] > 0) result.push({ exerciseId: id, type, value: cur[type] });
    }
  }
  return result;
}

/** Sets of the most recent earlier session of an exercise (to show "previous" values). */
export function previousSets(exerciseId: string, workouts: Workout[], excludeId?: string): WorkoutSet[] {
  let latest: Workout | undefined;
  for (const w of workouts) {
    if (w.id === excludeId) continue;
    if (!w.exercises.some((e) => e.exerciseId === exerciseId && e.sets.some((s) => s.done))) continue;
    if (!latest || w.startedAt > latest.startedAt) latest = w;
  }
  if (!latest) return [];
  return latest.exercises.filter((e) => e.exerciseId === exerciseId).flatMap((e) => e.sets.filter((s) => s.done));
}

/**
 * Single number for "how good is this set". Weighted sets use estimated 1RM, so both
 * +1 rep at the same weight and more weight at the same reps count as better.
 */
export function setScore(s: WorkoutSet, kind: ExerciseKind): number {
  switch (kind) {
    case 'weight_reps':
      return e1rm(s.weight, s.reps) || (s.weight ?? 0) + (s.reps ?? 0) / 1000;
    case 'bodyweight_reps':
      return (s.reps ?? 0) + (s.weight ?? 0) / 1000;
    case 'duration':
      return s.durationSec ?? 0;
    case 'distance_duration':
      return (s.distanceKm ?? 0) + (s.durationSec ?? 0) / 1e7;
  }
}

/** Best set of an exercise within a workout, for history display. */
export function bestSet(sets: WorkoutSet[], kind: ExerciseKind): WorkoutSet | undefined {
  const done = sets.filter(counts);
  if (!done.length) return undefined;
  return done.reduce((a, b) => (setScore(b, kind) > setScore(a, kind) ? b : a));
}

/** Working-set number for each set (1, 2, 3 … with warm-ups skipped); warm-ups get 0. */
export function workingNumbers(sets: WorkoutSet[]): number[] {
  let n = 0;
  return sets.map((s) => (s.type === 'warmup' ? 0 : ++n));
}

export interface BestAtNumber {
  set: WorkoutSet;
  date: number;
  workoutId: string;
}

/** Best completed set per working-set number for an exercise across workouts. */
export function bestByNumber(exerciseId: string, workouts: Workout[], kind: ExerciseKind): Map<number, BestAtNumber> {
  const best = new Map<number, BestAtNumber>();
  for (const w of workouts) {
    const sets = w.exercises.filter((e) => e.exerciseId === exerciseId).flatMap((e) => e.sets);
    const nums = workingNumbers(sets);
    sets.forEach((s, i) => {
      if (!nums[i] || !counts(s)) return;
      const cur = best.get(nums[i]);
      if (!cur || setScore(s, kind) > setScore(cur.set, kind)) best.set(nums[i], { set: s, date: w.startedAt, workoutId: w.id });
    });
  }
  return best;
}

export interface SetRecord {
  exerciseId: string;
  setId: string;
  setNumber: number;
  set: WorkoutSet;
  previous: WorkoutSet;
}

/**
 * Set-number records: a completed working set beats the best set with the same number
 * from earlier workouts of the same exercise. Positions never done before don't count.
 */
export function findSetRecords(
  workout: Workout,
  all: Workout[],
  kindOf: (exerciseId: string) => ExerciseKind | undefined
): SetRecord[] {
  const earlier = all.filter((w) => w.id !== workout.id && w.startedAt < workout.startedAt);
  const out: SetRecord[] = [];
  for (const id of new Set(workout.exercises.map((e) => e.exerciseId))) {
    const kind = kindOf(id);
    if (!kind) continue;
    const best = bestByNumber(id, earlier, kind);
    if (!best.size) continue;
    const sets = workout.exercises.filter((e) => e.exerciseId === id).flatMap((e) => e.sets);
    const nums = workingNumbers(sets);
    sets.forEach((s, i) => {
      const prev = best.get(nums[i]);
      if (!nums[i] || !counts(s) || !prev) return;
      if (setScore(s, kind) > setScore(prev.set, kind) + 1e-9)
        out.push({ exerciseId: id, setId: s.id, setNumber: nums[i], set: s, previous: prev.set });
    });
  }
  return out;
}
