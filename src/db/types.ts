export type MuscleGroup =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'abs'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves'
  | 'traps'
  | 'lats'
  | 'lowerBack'
  | 'fullBody'
  | 'cardio';

export type Equipment =
  | 'barbell'
  | 'dumbbell'
  | 'machine'
  | 'cable'
  | 'bodyweight'
  | 'kettlebell'
  | 'band'
  | 'smith'
  | 'other';

/** How a set of this exercise is measured. */
export type ExerciseKind = 'weight_reps' | 'bodyweight_reps' | 'duration' | 'distance_duration';

export interface Exercise {
  id: string;
  /** For built-in exercises the name is localized: { de, en }. Custom ones only use `name`. */
  name: string;
  names?: { de: string; en: string };
  muscle: MuscleGroup;
  secondary?: MuscleGroup[];
  equipment: Equipment;
  kind: ExerciseKind;
  builtin: boolean;
  /** Soft-deleted custom exercise: kept for history, hidden from lists. */
  hidden?: boolean;
  createdAt: number;
  /** Catalogue exercises: the movement and the chosen options (see db/movements.ts). */
  movementId?: string;
  variant?: Partial<Record<'eq' | 'dev' | 'grip' | 'width' | 'pos' | 'side', string>>;
}

export type SetType = 'normal' | 'warmup' | 'drop' | 'failure';

export interface WorkoutSet {
  id: string;
  type: SetType;
  weight?: number; // always stored in kg
  reps?: number;
  durationSec?: number;
  distanceKm?: number;
  done: boolean;
}

export interface WorkoutExercise {
  id: string;
  exerciseId: string;
  notes?: string;
  restSec: number;
  /** Exercises sharing the same supersetId are performed back to back. */
  supersetId?: string;
  /** Target from a plan, e.g. "6–10 reps · RIR 1–2". */
  target?: string;
  sets: WorkoutSet[];
}

export interface Workout {
  id: string;
  name: string;
  routineId?: string;
  startedAt: number;
  endedAt?: number;
  notes?: string;
  exercises: WorkoutExercise[];
}

export interface RoutineSet {
  type: SetType;
  weight?: number;
  reps?: number;
  durationSec?: number;
  distanceKm?: number;
}

export interface RoutineExercise {
  exerciseId: string;
  restSec: number;
  supersetId?: string;
  target?: string;
  notes?: string;
  sets: RoutineSet[];
}

export interface Routine {
  id: string;
  name: string;
  notes?: string;
  /** Routines created together by the plan builder share a folder (the plan name). */
  folder?: string;
  /** Position inside the folder (day 1, 2, …). */
  order?: number;
  exercises: RoutineExercise[];
  createdAt: number;
  updatedAt: number;
}

export interface BodyEntry {
  id: string;
  date: number;
  weight?: number; // kg
  bodyFat?: number; // %
  waist?: number; // cm
  chest?: number;
  arms?: number;
  thighs?: number;
  notes?: string;
}

export type Lang = 'de' | 'en';
export type Unit = 'kg' | 'lbs';
export type Theme = 'dark' | 'light' | 'system';

export interface Settings {
  id: 'settings';
  lang: Lang;
  unit: Unit;
  defaultRestSec: number;
  theme: Theme;
  seeded: boolean;
}

/** Singleton row holding the in-progress workout so it survives reloads. */
export interface ActiveWorkout {
  id: 'active';
  workout: Workout;
  restEndsAt?: number;
  restTotalSec?: number;
}
