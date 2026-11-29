import type { Equipment, ExerciseKind, MuscleGroup } from '../db/types';

export const MUSCLES: MuscleGroup[] = [
  'chest',
  'back',
  'lats',
  'shoulders',
  'biceps',
  'triceps',
  'forearms',
  'traps',
  'abs',
  'quads',
  'hamstrings',
  'glutes',
  'calves',
  'lowerBack',
  'fullBody',
  'cardio'
];

export const EQUIPMENT: Equipment[] = ['barbell', 'dumbbell', 'machine', 'cable', 'bodyweight', 'kettlebell', 'band', 'smith', 'other'];

export const KINDS: ExerciseKind[] = ['weight_reps', 'bodyweight_reps', 'duration', 'distance_duration'];

export const REST_OPTIONS = [0, 30, 45, 60, 90, 120, 150, 180, 240, 300];
