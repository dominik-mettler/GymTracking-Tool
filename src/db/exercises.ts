import type { Equipment, Exercise, ExerciseKind, MuscleGroup } from './types';

type Row = [id: string, de: string, en: string, muscle: MuscleGroup, equipment: Equipment, kind?: ExerciseKind, secondary?: MuscleGroup[]];

const W: ExerciseKind = 'weight_reps';
const BW: ExerciseKind = 'bodyweight_reps';
const DUR: ExerciseKind = 'duration';
const DIST: ExerciseKind = 'distance_duration';

const ROWS: Row[] = [
  // Chest
  ['bench-press-bb', 'Bankdrücken (Langhantel)', 'Bench Press (Barbell)', 'chest', 'barbell', W, ['triceps', 'shoulders']],
  ['bench-press-db', 'Bankdrücken (Kurzhantel)', 'Bench Press (Dumbbell)', 'chest', 'dumbbell', W, ['triceps', 'shoulders']],
  ['incline-bench-bb', 'Schrägbankdrücken (Langhantel)', 'Incline Bench Press (Barbell)', 'chest', 'barbell', W, ['shoulders', 'triceps']],
  ['incline-bench-db', 'Schrägbankdrücken (Kurzhantel)', 'Incline Bench Press (Dumbbell)', 'chest', 'dumbbell', W, ['shoulders', 'triceps']],
  ['decline-bench-bb', 'Negativbankdrücken (Langhantel)', 'Decline Bench Press (Barbell)', 'chest', 'barbell', W, ['triceps']],
  ['chest-press-machine', 'Brustpresse (Maschine)', 'Chest Press (Machine)', 'chest', 'machine', W, ['triceps']],
  ['chest-fly-db', 'Fliegende (Kurzhantel)', 'Chest Fly (Dumbbell)', 'chest', 'dumbbell'],
  ['pec-deck', 'Butterfly (Maschine)', 'Pec Deck (Machine)', 'chest', 'machine'],
  ['cable-crossover', 'Kabelzug-Crossover', 'Cable Crossover', 'chest', 'cable'],
  ['push-up', 'Liegestütz', 'Push Up', 'chest', 'bodyweight', BW, ['triceps', 'shoulders']],
  ['dips-chest', 'Dips (Brust)', 'Chest Dip', 'chest', 'bodyweight', BW, ['triceps']],
  // Back
  ['deadlift-bb', 'Kreuzheben (Langhantel)', 'Deadlift (Barbell)', 'back', 'barbell', W, ['hamstrings', 'glutes', 'lowerBack']],
  ['pull-up', 'Klimmzug', 'Pull Up', 'lats', 'bodyweight', BW, ['biceps']],
  ['chin-up', 'Klimmzug (Untergriff)', 'Chin Up', 'lats', 'bodyweight', BW, ['biceps']],
  ['lat-pulldown', 'Latzug', 'Lat Pulldown (Cable)', 'lats', 'cable', W, ['biceps']],
  ['bent-over-row-bb', 'Vorgebeugtes Rudern (Langhantel)', 'Bent Over Row (Barbell)', 'back', 'barbell', W, ['biceps', 'lats']],
  ['row-db', 'Einarmiges Rudern (Kurzhantel)', 'Dumbbell Row', 'back', 'dumbbell', W, ['biceps', 'lats']],
  ['seated-cable-row', 'Rudern sitzend (Kabel)', 'Seated Cable Row', 'back', 'cable', W, ['biceps', 'lats']],
  ['t-bar-row', 'T-Bar Rudern', 'T-Bar Row', 'back', 'barbell', W, ['biceps']],
  ['row-machine', 'Rudern (Maschine)', 'Row (Machine)', 'back', 'machine', W, ['biceps']],
  ['face-pull', 'Face Pull', 'Face Pull', 'shoulders', 'cable', W, ['traps']],
  ['straight-arm-pulldown', 'Überzüge am Kabel', 'Straight Arm Pulldown', 'lats', 'cable'],
  ['back-extension', 'Rückenstrecker', 'Back Extension', 'lowerBack', 'bodyweight', BW, ['glutes', 'hamstrings']],
  ['shrug-db', 'Shrugs (Kurzhantel)', 'Shrug (Dumbbell)', 'traps', 'dumbbell'],
  ['shrug-bb', 'Shrugs (Langhantel)', 'Shrug (Barbell)', 'traps', 'barbell'],
  // Shoulders
  ['ohp-bb', 'Schulterdrücken stehend (Langhantel)', 'Overhead Press (Barbell)', 'shoulders', 'barbell', W, ['triceps']],
  ['shoulder-press-db', 'Schulterdrücken (Kurzhantel)', 'Shoulder Press (Dumbbell)', 'shoulders', 'dumbbell', W, ['triceps']],
  ['shoulder-press-machine', 'Schulterpresse (Maschine)', 'Shoulder Press (Machine)', 'shoulders', 'machine', W, ['triceps']],
  ['arnold-press', 'Arnold Press', 'Arnold Press (Dumbbell)', 'shoulders', 'dumbbell', W, ['triceps']],
  ['lateral-raise-db', 'Seitheben (Kurzhantel)', 'Lateral Raise (Dumbbell)', 'shoulders', 'dumbbell'],
  ['lateral-raise-cable', 'Seitheben (Kabel)', 'Lateral Raise (Cable)', 'shoulders', 'cable'],
  ['front-raise-db', 'Frontheben (Kurzhantel)', 'Front Raise (Dumbbell)', 'shoulders', 'dumbbell'],
  ['reverse-fly-db', 'Reverse Flys (Kurzhantel)', 'Reverse Fly (Dumbbell)', 'shoulders', 'dumbbell', W, ['traps']],
  ['reverse-pec-deck', 'Reverse Butterfly (Maschine)', 'Reverse Pec Deck (Machine)', 'shoulders', 'machine', W, ['traps']],
  ['upright-row', 'Aufrechtes Rudern', 'Upright Row', 'shoulders', 'barbell', W, ['traps']],
  // Biceps
  ['curl-bb', 'Bizepscurl (Langhantel)', 'Bicep Curl (Barbell)', 'biceps', 'barbell', W, ['forearms']],
  ['curl-db', 'Bizepscurl (Kurzhantel)', 'Bicep Curl (Dumbbell)', 'biceps', 'dumbbell', W, ['forearms']],
  ['hammer-curl', 'Hammercurl', 'Hammer Curl (Dumbbell)', 'biceps', 'dumbbell', W, ['forearms']],
  ['preacher-curl', 'Scottcurl', 'Preacher Curl', 'biceps', 'barbell'],
  ['incline-curl-db', 'Schrägbank-Curl (Kurzhantel)', 'Incline Curl (Dumbbell)', 'biceps', 'dumbbell'],
  ['cable-curl', 'Bizepscurl (Kabel)', 'Bicep Curl (Cable)', 'biceps', 'cable'],
  ['concentration-curl', 'Konzentrationscurl', 'Concentration Curl', 'biceps', 'dumbbell'],
  // Triceps
  ['triceps-pushdown', 'Trizepsdrücken am Kabel', 'Triceps Pushdown', 'triceps', 'cable'],
  ['triceps-rope', 'Trizepsdrücken (Seil)', 'Triceps Rope Pushdown', 'triceps', 'cable'],
  ['skullcrusher', 'French Press (SZ-Stange)', 'Skullcrusher (Barbell)', 'triceps', 'barbell'],
  ['overhead-ext-db', 'Trizeps Überkopfstrecken (Kurzhantel)', 'Overhead Triceps Extension (Dumbbell)', 'triceps', 'dumbbell'],
  ['overhead-ext-cable', 'Trizeps Überkopfstrecken (Kabel)', 'Overhead Triceps Extension (Cable)', 'triceps', 'cable'],
  ['close-grip-bench', 'Enges Bankdrücken', 'Close Grip Bench Press', 'triceps', 'barbell', W, ['chest']],
  ['dips-triceps', 'Dips (Trizeps)', 'Triceps Dip', 'triceps', 'bodyweight', BW, ['chest', 'shoulders']],
  ['kickback-db', 'Trizeps Kickback', 'Triceps Kickback (Dumbbell)', 'triceps', 'dumbbell'],
  // Forearms
  ['wrist-curl', 'Handgelenkcurl', 'Wrist Curl', 'forearms', 'dumbbell'],
  ['farmers-walk', 'Farmer\'s Walk', 'Farmer\'s Walk', 'forearms', 'dumbbell', W, ['traps', 'fullBody']],
  // Legs
  ['squat-bb', 'Kniebeuge (Langhantel)', 'Squat (Barbell)', 'quads', 'barbell', W, ['glutes', 'hamstrings']],
  ['front-squat', 'Frontkniebeuge', 'Front Squat (Barbell)', 'quads', 'barbell', W, ['glutes']],
  ['goblet-squat', 'Goblet Squat', 'Goblet Squat', 'quads', 'kettlebell', W, ['glutes']],
  ['hack-squat', 'Hackenschmidt (Maschine)', 'Hack Squat (Machine)', 'quads', 'machine', W, ['glutes']],
  ['leg-press', 'Beinpresse', 'Leg Press', 'quads', 'machine', W, ['glutes', 'hamstrings']],
  ['leg-extension', 'Beinstrecker', 'Leg Extension (Machine)', 'quads', 'machine'],
  ['lunge-db', 'Ausfallschritte (Kurzhantel)', 'Lunge (Dumbbell)', 'quads', 'dumbbell', W, ['glutes', 'hamstrings']],
  ['bulgarian-split-squat', 'Bulgarische Kniebeuge', 'Bulgarian Split Squat', 'quads', 'dumbbell', W, ['glutes']],
  ['romanian-deadlift', 'Rumänisches Kreuzheben', 'Romanian Deadlift (Barbell)', 'hamstrings', 'barbell', W, ['glutes', 'lowerBack']],
  ['rdl-db', 'Rumänisches Kreuzheben (Kurzhantel)', 'Romanian Deadlift (Dumbbell)', 'hamstrings', 'dumbbell', W, ['glutes']],
  ['leg-curl-lying', 'Beinbeuger liegend', 'Lying Leg Curl (Machine)', 'hamstrings', 'machine'],
  ['leg-curl-seated', 'Beinbeuger sitzend', 'Seated Leg Curl (Machine)', 'hamstrings', 'machine'],
  ['hip-thrust', 'Hip Thrust (Langhantel)', 'Hip Thrust (Barbell)', 'glutes', 'barbell', W, ['hamstrings']],
  ['glute-bridge', 'Glute Bridge', 'Glute Bridge', 'glutes', 'bodyweight', BW, ['hamstrings']],
  ['hip-abduction', 'Abduktoren (Maschine)', 'Hip Abduction (Machine)', 'glutes', 'machine'],
  ['hip-adduction', 'Adduktoren (Maschine)', 'Hip Adduction (Machine)', 'quads', 'machine'],
  ['calf-raise-standing', 'Wadenheben stehend', 'Standing Calf Raise', 'calves', 'machine'],
  ['calf-raise-seated', 'Wadenheben sitzend', 'Seated Calf Raise', 'calves', 'machine'],
  ['calf-raise-db', 'Wadenheben (Kurzhantel)', 'Calf Raise (Dumbbell)', 'calves', 'dumbbell'],
  ['nordic-curl', 'Nordic Hamstring Curl', 'Nordic Hamstring Curl', 'hamstrings', 'bodyweight', BW],
  ['hip-thrust-db', 'Hip Thrust (Kurzhantel)', 'Hip Thrust (Dumbbell)', 'glutes', 'dumbbell', W, ['hamstrings']],
  ['hip-thrust-machine', 'Hip Thrust (Maschine)', 'Hip Thrust (Machine)', 'glutes', 'machine', W, ['hamstrings']],
  ['cable-kickback', 'Glute Kickback (Kabel)', 'Cable Glute Kickback', 'glutes', 'cable'],
  ['pendulum-squat', 'Pendel-Kniebeuge (Maschine)', 'Pendulum Squat (Machine)', 'quads', 'machine', W, ['glutes']],
  ['incline-press-machine', 'Schrägbankdrücken (Maschine)', 'Incline Chest Press (Machine)', 'chest', 'machine', W, ['shoulders', 'triceps']],
  ['pike-push-up', 'Pike Push-up', 'Pike Push Up', 'shoulders', 'bodyweight', BW, ['triceps']],
  ['inverted-row', 'Rudern am Tisch / Australian Pull-up', 'Inverted Row', 'back', 'bodyweight', BW, ['biceps']],
  ['kb-swing', 'Kettlebell Swing', 'Kettlebell Swing', 'glutes', 'kettlebell', W, ['hamstrings', 'fullBody']],
  // Core
  ['plank', 'Unterarmstütz (Plank)', 'Plank', 'abs', 'bodyweight', DUR],
  ['side-plank', 'Seitstütz', 'Side Plank', 'abs', 'bodyweight', DUR],
  ['crunch', 'Crunch', 'Crunch', 'abs', 'bodyweight', BW],
  ['cable-crunch', 'Kabel-Crunch', 'Cable Crunch', 'abs', 'cable'],
  ['hanging-leg-raise', 'Beinheben hängend', 'Hanging Leg Raise', 'abs', 'bodyweight', BW],
  ['russian-twist', 'Russian Twist', 'Russian Twist', 'abs', 'bodyweight', BW],
  ['ab-wheel', 'Bauchroller', 'Ab Wheel Rollout', 'abs', 'other', BW],
  ['sit-up', 'Sit-up', 'Sit Up', 'abs', 'bodyweight', BW],
  // Full body / cardio
  ['burpee', 'Burpee', 'Burpee', 'fullBody', 'bodyweight', BW],
  ['clean-and-press', 'Umsetzen und Drücken', 'Clean and Press', 'fullBody', 'barbell', W, ['shoulders', 'quads']],
  ['running', 'Laufen', 'Running', 'cardio', 'other', DIST],
  ['treadmill', 'Laufband', 'Treadmill', 'cardio', 'machine', DIST],
  ['cycling', 'Velo / Ergometer', 'Cycling', 'cardio', 'machine', DIST],
  ['rowing-machine', 'Rudergerät', 'Rowing Machine', 'cardio', 'machine', DIST, ['back']],
  ['elliptical', 'Crosstrainer', 'Elliptical', 'cardio', 'machine', DIST],
  ['stair-climber', 'Stepper', 'Stair Climber', 'cardio', 'machine', DUR],
  ['jump-rope', 'Seilspringen', 'Jump Rope', 'cardio', 'other', DUR]
];

export const BUILTIN_EXERCISES: Exercise[] = ROWS.map(([id, de, en, muscle, equipment, kind = W, secondary]) => ({
  id: `b:${id}`,
  name: en,
  names: { de, en },
  muscle,
  secondary,
  equipment,
  kind,
  builtin: true,
  createdAt: 0
}));
