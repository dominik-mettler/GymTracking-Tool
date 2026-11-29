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

/** Best set of an exercise within a workout, for history display. */
export function bestSet(sets: WorkoutSet[], kind: ExerciseKind): WorkoutSet | undefined {
  const done = sets.filter(counts);
  if (!done.length) return undefined;
  const score = (s: WorkoutSet) => {
    switch (kind) {
      case 'weight_reps':
        return e1rm(s.weight, s.reps) || (s.weight ?? 0);
      case 'bodyweight_reps':
        return (s.reps ?? 0) + (s.weight ?? 0) / 1000;
      case 'duration':
        return s.durationSec ?? 0;
      case 'distance_duration':
        return s.distanceKm ?? 0;
    }
  };
  return done.reduce((a, b) => (score(b) > score(a) ? b : a));
}
