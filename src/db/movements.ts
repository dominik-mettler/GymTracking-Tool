/**
 * Exercise catalogue: movements (e.g. "Hammer curl") with optional variant dimensions
 * (equipment, device name, grip/attachment, width, position/angle, side).
 *
 * A concrete exercise is a movement plus any subset of chosen options, encoded in its id:
 *   v:<movement>~eq=cable~grip=rope~side=uni
 * Leaving every option out gives the plain movement (v:<movement>). Each variant is tracked
 * separately (own history/PRs); the movement page shows all of them together.
 */
import type { Equipment, Exercise, ExerciseKind, MuscleGroup } from './types';

type L = { de: string; en: string };
const l = (de: string, en: string = de): L => ({ de, en });

export type Dim = 'eq' | 'dev' | 'grip' | 'width' | 'pos' | 'side';
export const DIM_ORDER: Dim[] = ['eq', 'dev', 'grip', 'width', 'pos', 'side'];
export type Variant = Partial<Record<Dim, string>>;

export const EQUIP_LABELS: Record<string, L> = {
  barbell: l('Langhantel', 'Barbell'),
  ez: l('SZ-Stange', 'EZ bar'),
  dumbbell: l('Kurzhantel', 'Dumbbell'),
  cable: l('Kabelzug', 'Cable'),
  machine: l('Maschine', 'Machine'),
  plate: l('Hebelmaschine', 'Plate-loaded'),
  smith: l('Multipresse', 'Smith machine'),
  kettlebell: l('Kettlebell'),
  band: l('Widerstandsband', 'Band'),
  bodyweight: l('Körpergewicht', 'Bodyweight'),
  weighted: l('Mit Zusatzgewicht', 'Weighted'),
  assisted: l('Assistiert', 'Assisted'),
  trapbar: l('Trap-Bar', 'Trap bar'),
  landmine: l('Landmine'),
  rings: l('Ringe / TRX', 'Rings / TRX'),
  disc: l('Hantelscheibe', 'Weight plate'),
  ssb: l('Safety Squat Bar'),
  medball: l('Medizinball', 'Medicine ball')
};

/** Equipment for which a device/brand name can be recorded. */
export const DEVICE_EQUIP = new Set(['machine', 'plate', 'smith', 'assisted']);

/** Base equipment category (used for filters and the plan builder). */
const EQUIP_BASE: Record<string, Equipment> = {
  barbell: 'barbell',
  ez: 'barbell',
  trapbar: 'barbell',
  landmine: 'barbell',
  ssb: 'barbell',
  dumbbell: 'dumbbell',
  cable: 'cable',
  machine: 'machine',
  plate: 'machine',
  assisted: 'machine',
  smith: 'smith',
  kettlebell: 'kettlebell',
  band: 'band',
  bodyweight: 'bodyweight',
  rings: 'bodyweight',
  weighted: 'other',
  disc: 'other',
  medball: 'other'
};

export const GRIP_LABELS: Record<string, L> = {
  overhand: l('Obergriff', 'Overhand'),
  underhand: l('Untergriff', 'Underhand'),
  neutral: l('Neutralgriff', 'Neutral grip'),
  mixed: l('Kreuzgriff', 'Mixed grip'),
  rope: l('Seil', 'Rope'),
  straight: l('Gerade Stange', 'Straight bar'),
  ezattach: l('SZ-Aufsatz', 'EZ attachment'),
  vbar: l('V-Griff', 'V-handle'),
  handle: l('Einzelgriff', 'D-handle'),
  parallel: l('Parallelgriff-Stange', 'Parallel-grip bar'),
  ankle: l('Fussmanschette', 'Ankle strap')
};
/** Grips that are cable attachments – only offered when the cable is chosen. */
const ATTACHMENTS = new Set(['rope', 'straight', 'ezattach', 'vbar', 'handle', 'parallel', 'ankle']);

export const WIDTH_LABELS: Record<string, L> = {
  wide: l('breit', 'wide'),
  medium: l('mittel', 'medium'),
  close: l('eng', 'close')
};

export const SIDE_LABELS: Record<string, L> = {
  bi: l('beidseitig', 'both sides'),
  uni: l('einseitig', 'single-arm/leg'),
  alt: l('abwechselnd', 'alternating')
};

export const POS_LABELS: Record<string, L> = {
  standing: l('stehend', 'standing'),
  seated: l('sitzend', 'seated'),
  lying: l('liegend', 'lying'),
  kneeling: l('kniend', 'kneeling'),
  flat: l('flach', 'flat'),
  incline: l('schräg', 'incline'),
  decline: l('negativ', 'decline'),
  bentover: l('vorgebeugt', 'bent-over'),
  benchSupported: l('auf Bank gestützt', 'bench-supported'),
  chestSupported: l('brustgestützt', 'chest-supported'),
  preacher: l('am Pult (Scott)', 'preacher'),
  spider: l('Spider (bäuchlings schräg)', 'spider'),
  concentration: l('Konzentration', 'concentration'),
  behind: l('hinter dem Körper (Bayesian)', 'behind the body (Bayesian)'),
  overhead: l('über Kopf', 'overhead'),
  crossbody: l('über den Körper', 'cross-body'),
  highToLow: l('von oben nach unten', 'high to low'),
  lowToHigh: l('von unten nach oben', 'low to high'),
  midHeight: l('mittlere Höhe', 'mid height'),
  leaning: l('seitlich gelehnt', 'leaning away'),
  highBar: l('High-Bar'),
  lowBar: l('Low-Bar'),
  front: l('Front'),
  goblet: l('Goblet'),
  box: l('auf Box', 'box'),
  pause: l('mit Pause', 'paused'),
  deg45: l('45°'),
  horizontal: l('horizontal'),
  vertical: l('vertikal', 'vertical'),
  reverse: l('umgekehrt', 'reverse'),
  forward: l('vorwärts', 'forward'),
  backward: l('rückwärts', 'reverse / backward'),
  walking: l('gehend', 'walking'),
  lateral: l('seitlich', 'lateral'),
  bulgarian: l('Bulgarisch (hinterer Fuss erhöht)', 'Bulgarian (rear foot elevated)'),
  regular: l('normal', 'regular'),
  ffe: l('vorderer Fuss erhöht', 'front foot elevated'),
  floor: l('am Boden', 'on the floor'),
  bench: l('an der Bank', 'on a bench'),
  quadruped: l('Vierfüssler', 'quadruped'),
  legpress: l('an der Beinpresse', 'on the leg press'),
  donkey: l('Donkey'),
  hanging: l('hängend', 'hanging'),
  captain: l('an der Dip-Station', "captain's chair"),
  conventional: l('konventionell', 'conventional'),
  sumo: l('Sumo'),
  deficit: l('Defizit', 'deficit'),
  stiffLeg: l('gestreckte Beine', 'stiff-leg'),
  bars: l('am Barren', 'parallel bars'),
  forearm: l('Unterarmstütz', 'forearm'),
  sidePlank: l('Seitstütz', 'side'),
  outdoor: l('draussen', 'outdoor'),
  treadmill: l('Laufband', 'treadmill'),
  hip: l('auf Hüfthöhe', 'hip height'),
  high: l('von oben', 'high'),
  low: l('von unten', 'low')
};

export const OPTION_LABELS: Record<Exclude<Dim, 'dev'>, Record<string, L>> = {
  eq: EQUIP_LABELS,
  grip: GRIP_LABELS,
  width: WIDTH_LABELS,
  pos: POS_LABELS,
  side: SIDE_LABELS
};

export interface Movement {
  id: string;
  name: L;
  aliases?: string[];
  muscle: MuscleGroup;
  secondary?: MuscleGroup[];
  kind: ExerciseKind;
  kindByEq?: Record<string, ExerciseKind>;
  eq?: string[];
  grip?: string[];
  width?: string[];
  pos?: string[];
  side?: string[];
}

const W: ExerciseKind = 'weight_reps';
const BW: ExerciseKind = 'bodyweight_reps';
const DUR: ExerciseKind = 'duration';
const DIST: ExerciseKind = 'distance_duration';
const S2 = ['bi', 'uni'];
const S3 = ['bi', 'uni', 'alt'];
/** Bodyweight movements become weight-tracked when loaded / on a machine. */
const LOADABLE = { weighted: W, machine: W, assisted: W, cable: W, plate: W, smith: W, dumbbell: W, band: BW } as Record<string, ExerciseKind>;

type Opts = Omit<Movement, 'id' | 'name' | 'muscle' | 'kind'> & { kind?: ExerciseKind };
const m = (id: string, de: string, en: string, muscle: MuscleGroup, o: Opts = {}): Movement => ({
  id,
  name: l(de, en),
  muscle,
  kind: o.kind ?? W,
  ...o
});

export const MOVEMENTS: Movement[] = [
  // ---------------- chest ----------------
  m('bench-press', 'Bankdrücken', 'Bench Press', 'chest', {
    secondary: ['triceps', 'shoulders'],
    aliases: ['schrägbank', 'incline', 'flachbank', 'brustdrücken', 'negativbank'],
    eq: ['barbell', 'dumbbell', 'smith', 'machine', 'plate'],
    grip: ['overhand', 'neutral'],
    width: ['wide', 'medium'],
    pos: ['flat', 'incline', 'decline', 'pause'],
    side: S3
  }),
  m('chest-press', 'Brustpresse', 'Chest Press', 'chest', {
    secondary: ['triceps', 'shoulders'],
    aliases: ['chest press'],
    eq: ['machine', 'plate', 'cable', 'band'],
    grip: ['overhand', 'neutral'],
    width: ['wide', 'medium', 'close'],
    pos: ['seated', 'incline', 'decline', 'standing', 'lying'],
    side: S3
  }),
  m('chest-fly', 'Fliegende / Butterfly', 'Chest Fly', 'chest', {
    aliases: ['butterfly', 'pec deck', 'crossover', 'kabelzug crossover', 'flys'],
    eq: ['dumbbell', 'cable', 'machine', 'band'],
    pos: ['flat', 'incline', 'decline', 'seated', 'standing', 'highToLow', 'midHeight', 'lowToHigh'],
    side: S2
  }),
  m('push-up', 'Liegestütz', 'Push-up', 'chest', {
    secondary: ['triceps', 'shoulders'],
    aliases: ['pushup', 'liegestütze'],
    kind: BW,
    kindByEq: LOADABLE,
    eq: ['bodyweight', 'weighted', 'band', 'rings'],
    width: ['wide', 'medium', 'close'],
    pos: ['flat', 'incline', 'decline', 'kneeling'],
    side: ['bi', 'uni']
  }),
  m('dips-chest', 'Dips – Brust', 'Chest Dip', 'chest', {
    secondary: ['triceps', 'shoulders'],
    kind: BW,
    kindByEq: LOADABLE,
    eq: ['bodyweight', 'weighted', 'assisted', 'machine', 'rings']
  }),
  m('pullover', 'Pullover', 'Pullover', 'chest', {
    secondary: ['lats'],
    eq: ['dumbbell', 'cable', 'machine', 'barbell', 'ez'],
    pos: ['lying', 'standing', 'kneeling'],
    grip: ['rope', 'straight']
  }),
  m('floor-press', 'Floor Press', 'Floor Press', 'chest', {
    secondary: ['triceps'],
    eq: ['barbell', 'dumbbell', 'kettlebell'],
    grip: ['overhand', 'neutral'],
    side: S3
  }),
  m('svend-press', 'Svend Press', 'Svend Press', 'chest', { eq: ['disc', 'dumbbell'], pos: ['standing', 'flat'] }),

  // ---------------- back / lats ----------------
  m('lat-pulldown', 'Latzug', 'Lat Pulldown', 'lats', {
    secondary: ['biceps', 'back'],
    aliases: ['lat pulldown', 'latziehen', 'pulldown'],
    eq: ['cable', 'machine', 'plate', 'band'],
    grip: ['overhand', 'underhand', 'neutral', 'straight', 'vbar', 'parallel', 'handle', 'rope'],
    width: ['wide', 'medium', 'close'],
    pos: ['seated', 'kneeling'],
    side: S3
  }),
  m('pull-up', 'Klimmzug', 'Pull-up', 'lats', {
    secondary: ['biceps', 'back'],
    aliases: ['chin-up', 'chinup', 'pullup', 'klimmzüge'],
    kind: BW,
    kindByEq: LOADABLE,
    eq: ['bodyweight', 'weighted', 'assisted', 'band', 'rings'],
    grip: ['overhand', 'underhand', 'neutral', 'mixed'],
    width: ['wide', 'medium', 'close']
  }),
  m('seated-row', 'Rudern sitzend', 'Seated Row', 'back', {
    secondary: ['lats', 'biceps'],
    aliases: ['cable row', 'kabelrudern', 'rudermaschine'],
    eq: ['cable', 'machine', 'plate', 'band'],
    grip: ['neutral', 'overhand', 'underhand', 'vbar', 'straight', 'rope', 'handle', 'parallel'],
    width: ['wide', 'medium', 'close'],
    pos: ['seated', 'chestSupported'],
    side: S3
  }),
  m('bent-row', 'Rudern vorgebeugt', 'Bent-Over Row', 'back', {
    secondary: ['lats', 'biceps'],
    aliases: ['langhantelrudern', 'kurzhantelrudern', 'einarmiges rudern', 'barbell row', 'dumbbell row', 'pendlay'],
    eq: ['barbell', 'dumbbell', 'smith', 'cable', 'kettlebell', 'landmine'],
    grip: ['overhand', 'underhand', 'neutral'],
    width: ['wide', 'medium', 'close'],
    pos: ['bentover', 'benchSupported', 'chestSupported'],
    side: S3
  }),
  m('t-bar-row', 'T-Bar Rudern', 'T-Bar Row', 'back', {
    secondary: ['lats', 'biceps'],
    eq: ['plate', 'machine', 'landmine'],
    grip: ['neutral', 'overhand', 'underhand'],
    width: ['wide', 'medium', 'close'],
    pos: ['standing', 'chestSupported']
  }),
  m('high-row', 'High Row', 'High Row', 'back', {
    secondary: ['lats', 'shoulders'],
    eq: ['machine', 'plate', 'cable'],
    grip: ['neutral', 'overhand', 'handle', 'rope'],
    pos: ['seated', 'kneeling', 'standing'],
    side: S3
  }),
  m('inverted-row', 'Rudern am Körpergewicht – Australian Pull-up', 'Inverted Row', 'back', {
    secondary: ['biceps'],
    kind: BW,
    kindByEq: LOADABLE,
    eq: ['bodyweight', 'rings', 'smith', 'weighted'],
    grip: ['overhand', 'underhand', 'neutral'],
    width: ['wide', 'medium', 'close']
  }),
  m('straight-arm-pulldown', 'Überzüge am Kabel – Straight-Arm Pulldown', 'Straight-Arm Pulldown', 'lats', {
    aliases: ['lat pushdown', 'überzug'],
    eq: ['cable', 'machine', 'band'],
    grip: ['straight', 'rope', 'vbar', 'handle'],
    pos: ['standing', 'kneeling'],
    side: S2
  }),
  m('deadlift', 'Kreuzheben', 'Deadlift', 'back', {
    secondary: ['hamstrings', 'glutes', 'lowerBack', 'traps'],
    aliases: ['deadlift', 'sumo'],
    eq: ['barbell', 'trapbar', 'dumbbell', 'kettlebell', 'smith'],
    grip: ['overhand', 'mixed'],
    pos: ['conventional', 'sumo', 'deficit', 'pause']
  }),
  m('rack-pull', 'Rack Pull', 'Rack Pull', 'back', { secondary: ['traps', 'glutes'], eq: ['barbell', 'trapbar'], grip: ['overhand', 'mixed'] }),
  m('shrug', 'Shrugs', 'Shrug', 'traps', {
    aliases: ['schulterheben', 'nacken'],
    eq: ['barbell', 'dumbbell', 'trapbar', 'smith', 'machine', 'cable', 'kettlebell'],
    pos: ['standing', 'seated', 'chestSupported'],
    side: S2
  }),
  m('back-extension', 'Rückenstrecker – Hyperextension', 'Back Extension', 'lowerBack', {
    secondary: ['glutes', 'hamstrings'],
    aliases: ['hyperextension'],
    kind: BW,
    kindByEq: LOADABLE,
    eq: ['bodyweight', 'weighted', 'machine'],
    pos: ['deg45', 'horizontal'],
    side: S2
  }),
  m('good-morning', 'Good Morning', 'Good Morning', 'hamstrings', {
    secondary: ['lowerBack', 'glutes'],
    eq: ['barbell', 'smith', 'band', 'ssb'],
    pos: ['standing', 'seated']
  }),

  // ---------------- shoulders ----------------
  m('shoulder-press', 'Schulterdrücken', 'Shoulder Press', 'shoulders', {
    secondary: ['triceps'],
    aliases: ['overhead press', 'ohp', 'military press', 'nackendrücken', 'schulterpresse'],
    eq: ['barbell', 'dumbbell', 'machine', 'plate', 'smith', 'cable', 'kettlebell', 'band'],
    grip: ['overhand', 'neutral'],
    width: ['wide', 'medium', 'close'],
    pos: ['standing', 'seated', 'kneeling'],
    side: S3
  }),
  m('arnold-press', 'Arnold Press', 'Arnold Press', 'shoulders', {
    secondary: ['triceps'],
    eq: ['dumbbell', 'kettlebell', 'cable'],
    pos: ['seated', 'standing'],
    side: S3
  }),
  m('landmine-press', 'Landmine Press', 'Landmine Press', 'shoulders', {
    secondary: ['chest', 'triceps'],
    eq: ['landmine'],
    pos: ['standing', 'kneeling'],
    side: S2
  }),
  m('lateral-raise', 'Seitheben', 'Lateral Raise', 'shoulders', {
    aliases: ['seitheben', 'side raise', 'lateral'],
    eq: ['dumbbell', 'cable', 'machine', 'band', 'kettlebell'],
    grip: ['handle', 'ankle'],
    pos: ['standing', 'seated', 'leaning', 'chestSupported', 'lying', 'behind'],
    side: S3
  }),
  m('front-raise', 'Frontheben', 'Front Raise', 'shoulders', {
    eq: ['dumbbell', 'cable', 'barbell', 'disc', 'band'],
    grip: ['overhand', 'neutral', 'rope', 'straight', 'handle'],
    pos: ['standing', 'seated', 'incline'],
    side: S3
  }),
  m('rear-delt-fly', 'Reverse Flys – hintere Schulter', 'Rear Delt Fly', 'shoulders', {
    secondary: ['traps', 'back'],
    aliases: ['reverse butterfly', 'reverse pec deck', 'hintere schulter', 'rear delt'],
    eq: ['dumbbell', 'cable', 'machine', 'band'],
    grip: ['handle', 'neutral', 'overhand'],
    pos: ['bentover', 'seated', 'chestSupported', 'standing', 'lying'],
    side: S2
  }),
  m('rear-delt-row', 'Rudern für hintere Schulter', 'Rear Delt Row', 'shoulders', {
    secondary: ['back', 'traps'],
    eq: ['dumbbell', 'cable', 'machine', 'barbell'],
    grip: ['overhand', 'rope', 'handle'],
    pos: ['bentover', 'chestSupported', 'seated'],
    side: S2
  }),
  m('face-pull', 'Face Pull', 'Face Pull', 'shoulders', {
    secondary: ['traps', 'back'],
    eq: ['cable', 'band', 'machine'],
    grip: ['rope', 'handle', 'straight'],
    pos: ['standing', 'seated', 'kneeling', 'lying'],
    side: S2
  }),
  m('upright-row', 'Aufrechtes Rudern', 'Upright Row', 'shoulders', {
    secondary: ['traps'],
    eq: ['barbell', 'ez', 'dumbbell', 'cable', 'smith', 'kettlebell'],
    grip: ['straight', 'rope', 'ezattach'],
    width: ['wide', 'medium', 'close'],
    side: S2
  }),
  m('y-raise', 'Y-Raise', 'Y-Raise', 'shoulders', { secondary: ['traps'], eq: ['dumbbell', 'cable', 'band', 'disc'], pos: ['chestSupported', 'standing'], side: S2 }),
  m('pike-push-up', 'Pike Push-up / Handstand Push-up', 'Pike / Handstand Push-up', 'shoulders', {
    secondary: ['triceps'],
    kind: BW,
    kindByEq: LOADABLE,
    eq: ['bodyweight', 'weighted'],
    pos: ['regular', 'box', 'vertical']
  }),

  // ---------------- biceps ----------------
  m('biceps-curl', 'Bizepscurl', 'Biceps Curl', 'biceps', {
    secondary: ['forearms'],
    aliases: ['curls', 'scottcurl', 'preacher curl', 'konzentrationscurl', 'spider curl', 'bayesian', 'schrägbankcurl'],
    eq: ['dumbbell', 'barbell', 'ez', 'cable', 'machine', 'band', 'kettlebell'],
    grip: ['underhand', 'straight', 'ezattach', 'rope', 'handle'],
    width: ['wide', 'medium', 'close'],
    pos: ['standing', 'seated', 'incline', 'preacher', 'spider', 'concentration', 'behind', 'overhead', 'lying'],
    side: S3
  }),
  m('hammer-curl', 'Hammercurl', 'Hammer Curl', 'biceps', {
    secondary: ['forearms'],
    aliases: ['hammer'],
    eq: ['dumbbell', 'cable', 'machine', 'band', 'kettlebell'],
    grip: ['rope', 'handle', 'parallel'],
    pos: ['standing', 'seated', 'incline', 'preacher', 'crossbody', 'spider'],
    side: S3
  }),
  m('reverse-curl', 'Reverse Curl – Obergriff', 'Reverse Curl', 'biceps', {
    secondary: ['forearms'],
    eq: ['barbell', 'ez', 'dumbbell', 'cable'],
    grip: ['straight', 'ezattach'],
    pos: ['standing', 'preacher'],
    side: S2
  }),
  m('drag-curl', 'Drag Curl', 'Drag Curl', 'biceps', { eq: ['barbell', 'ez', 'dumbbell', 'cable'], grip: ['straight', 'ezattach'] }),

  // ---------------- triceps ----------------
  m('pushdown', 'Trizepsdrücken – Pushdown', 'Triceps Pushdown', 'triceps', {
    aliases: ['trizepsdrücken', 'pushdown', 'kabeldrücken'],
    eq: ['cable', 'machine', 'band'],
    grip: ['rope', 'straight', 'vbar', 'ezattach', 'handle', 'overhand', 'underhand'],
    side: S2
  }),
  m('overhead-extension', 'Trizeps Überkopfstrecken', 'Overhead Triceps Extension', 'triceps', {
    aliases: ['überkopf', 'french press stehend', 'overhead extension'],
    eq: ['cable', 'dumbbell', 'ez', 'machine', 'band', 'kettlebell'],
    grip: ['rope', 'straight', 'ezattach', 'handle'],
    pos: ['standing', 'seated', 'kneeling', 'incline'],
    side: S2
  }),
  m('skullcrusher', 'French Press / Skullcrusher', 'Skullcrusher', 'triceps', {
    aliases: ['french press', 'stirndrücken'],
    eq: ['ez', 'barbell', 'dumbbell', 'cable'],
    grip: ['straight', 'ezattach', 'rope'],
    pos: ['flat', 'incline', 'decline'],
    side: S2
  }),
  m('close-grip-bench', 'Enges Bankdrücken', 'Close-Grip Bench Press', 'triceps', {
    secondary: ['chest'],
    eq: ['barbell', 'smith', 'dumbbell', 'machine'],
    pos: ['flat', 'incline']
  }),
  m('dips-triceps', 'Dips – Trizeps', 'Triceps Dip', 'triceps', {
    secondary: ['chest', 'shoulders'],
    kind: BW,
    kindByEq: LOADABLE,
    eq: ['bodyweight', 'weighted', 'assisted', 'machine', 'plate'],
    pos: ['bars', 'bench']
  }),
  m('kickback', 'Trizeps Kickback', 'Triceps Kickback', 'triceps', {
    eq: ['dumbbell', 'cable', 'band'],
    grip: ['handle', 'rope'],
    pos: ['bentover', 'benchSupported', 'standing'],
    side: S2
  }),
  m('jm-press', 'JM Press', 'JM Press', 'triceps', { eq: ['barbell', 'smith', 'ez'] }),
  m('triceps-machine', 'Trizepsmaschine – Dip-/Extension-Maschine', 'Triceps Machine', 'triceps', {
    eq: ['machine', 'plate'],
    pos: ['seated', 'overhead'],
    side: S2
  }),

  // ---------------- forearms ----------------
  m('wrist-curl', 'Handgelenkcurl', 'Wrist Curl', 'forearms', {
    eq: ['dumbbell', 'barbell', 'cable', 'ez'],
    grip: ['underhand', 'overhand'],
    pos: ['seated', 'standing', 'behind'],
    side: S2
  }),
  m('farmers-walk', "Farmer's Walk", "Farmer's Walk", 'forearms', {
    secondary: ['traps', 'fullBody'],
    eq: ['dumbbell', 'trapbar', 'kettlebell'],
    side: S2
  }),
  m('dead-hang', 'Dead Hang', 'Dead Hang', 'forearms', { kind: DUR, secondary: ['lats'], grip: ['overhand', 'underhand', 'neutral'], side: S2 }),

  // ---------------- legs ----------------
  m('squat', 'Kniebeuge', 'Squat', 'quads', {
    secondary: ['glutes', 'hamstrings'],
    aliases: ['squat', 'frontkniebeuge', 'goblet squat', 'box squat'],
    eq: ['barbell', 'smith', 'dumbbell', 'kettlebell', 'ssb', 'bodyweight', 'landmine'],
    width: ['wide', 'medium', 'close'],
    pos: ['highBar', 'lowBar', 'front', 'goblet', 'box', 'pause']
  }),
  m('hack-squat', 'Hackenschmidt', 'Hack Squat', 'quads', {
    secondary: ['glutes'],
    aliases: ['hack squat'],
    eq: ['machine', 'plate', 'barbell'],
    width: ['wide', 'medium', 'close'],
    pos: ['regular', 'reverse']
  }),
  m('leg-press', 'Beinpresse', 'Leg Press', 'quads', {
    secondary: ['glutes', 'hamstrings'],
    eq: ['machine', 'plate'],
    width: ['wide', 'medium', 'close'],
    pos: ['deg45', 'horizontal', 'vertical'],
    side: S2
  }),
  m('pendulum-squat', 'Pendel-Kniebeuge', 'Pendulum Squat', 'quads', { secondary: ['glutes'], eq: ['machine', 'plate'] }),
  m('belt-squat', 'Belt Squat', 'Belt Squat', 'quads', { secondary: ['glutes'], eq: ['machine', 'plate', 'cable'] }),
  m('leg-extension', 'Beinstrecker', 'Leg Extension', 'quads', {
    aliases: ['leg extension'],
    eq: ['machine', 'plate', 'cable', 'band'],
    grip: ['ankle'],
    side: S2
  }),
  m('sissy-squat', 'Sissy Squat', 'Sissy Squat', 'quads', { kind: BW, kindByEq: LOADABLE, eq: ['bodyweight', 'machine', 'weighted'] }),
  m('lunge', 'Ausfallschritte', 'Lunge', 'quads', {
    secondary: ['glutes', 'hamstrings'],
    aliases: ['lunges', 'walking lunges'],
    eq: ['dumbbell', 'barbell', 'smith', 'kettlebell', 'bodyweight', 'cable', 'landmine'],
    pos: ['forward', 'backward', 'walking', 'lateral'],
    side: ['alt', 'uni']
  }),
  m('split-squat', 'Split Squat / Bulgarian Split Squat', 'Split Squat', 'quads', {
    secondary: ['glutes'],
    aliases: ['bulgarian', 'bulgarische kniebeuge'],
    eq: ['dumbbell', 'barbell', 'smith', 'bodyweight', 'kettlebell', 'cable', 'landmine'],
    pos: ['bulgarian', 'regular', 'ffe']
  }),
  m('step-up', 'Step-up', 'Step-up', 'quads', {
    secondary: ['glutes'],
    eq: ['dumbbell', 'barbell', 'bodyweight', 'smith', 'kettlebell'],
    pos: ['forward', 'lateral']
  }),
  m('leg-curl', 'Beinbeuger', 'Leg Curl', 'hamstrings', {
    aliases: ['leg curl', 'hamstring curl'],
    eq: ['machine', 'plate', 'cable', 'band', 'dumbbell'],
    grip: ['ankle'],
    pos: ['seated', 'lying', 'standing'],
    side: S2
  }),
  m('nordic-curl', 'Nordic Hamstring Curl', 'Nordic Hamstring Curl', 'hamstrings', {
    kind: BW,
    kindByEq: LOADABLE,
    eq: ['bodyweight', 'band', 'machine']
  }),
  m('rdl', 'Rumänisches Kreuzheben', 'Romanian Deadlift', 'hamstrings', {
    secondary: ['glutes', 'lowerBack'],
    aliases: ['rdl', 'romanian', 'gestrecktes kreuzheben', 'stiff leg'],
    eq: ['barbell', 'dumbbell', 'smith', 'cable', 'kettlebell', 'trapbar', 'landmine'],
    grip: ['overhand', 'mixed', 'neutral'],
    pos: ['regular', 'stiffLeg', 'deficit'],
    side: S2
  }),
  m('hip-thrust', 'Hip Thrust / Glute Bridge', 'Hip Thrust / Glute Bridge', 'glutes', {
    secondary: ['hamstrings'],
    aliases: ['glute bridge', 'hüftheben', 'beckenheben'],
    kind: W,
    kindByEq: { bodyweight: BW, band: BW },
    eq: ['barbell', 'machine', 'plate', 'smith', 'dumbbell', 'band', 'bodyweight', 'kettlebell'],
    pos: ['bench', 'floor', 'pause'],
    side: S2
  }),
  m('glute-kickback', 'Glute Kickback', 'Glute Kickback', 'glutes', {
    aliases: ['kickback po', 'donkey kick'],
    eq: ['cable', 'machine', 'band', 'bodyweight', 'plate'],
    grip: ['ankle'],
    pos: ['standing', 'quadruped', 'benchSupported']
  }),
  m('hip-abduction', 'Abduktoren', 'Hip Abduction', 'glutes', {
    aliases: ['abduktion', 'abductor'],
    eq: ['machine', 'cable', 'band', 'bodyweight'],
    grip: ['ankle'],
    pos: ['seated', 'bentover', 'standing', 'lying'],
    side: S2
  }),
  m('hip-adduction', 'Adduktoren', 'Hip Adduction', 'quads', {
    aliases: ['adduktion', 'adductor'],
    eq: ['machine', 'cable', 'band'],
    grip: ['ankle'],
    pos: ['seated', 'standing', 'lying'],
    side: S2
  }),
  m('pull-through', 'Cable Pull-Through', 'Cable Pull-Through', 'glutes', { secondary: ['hamstrings'], eq: ['cable', 'band'], grip: ['rope'] }),
  m('kb-swing', 'Kettlebell Swing', 'Kettlebell Swing', 'glutes', { secondary: ['hamstrings', 'fullBody'], eq: ['kettlebell', 'dumbbell'], side: S2 }),
  m('calf-raise', 'Wadenheben', 'Calf Raise', 'calves', {
    aliases: ['waden', 'calves'],
    eq: ['machine', 'plate', 'smith', 'dumbbell', 'bodyweight', 'barbell'],
    pos: ['standing', 'seated', 'legpress', 'donkey'],
    side: S2
  }),
  m('tibialis-raise', 'Tibialis Raise', 'Tibialis Raise', 'calves', { kind: BW, kindByEq: LOADABLE, eq: ['bodyweight', 'machine', 'dumbbell', 'band'] }),

  // ---------------- core ----------------
  m('plank', 'Plank', 'Plank', 'abs', { kind: DUR, aliases: ['unterarmstütz', 'seitstütz'], pos: ['forearm', 'sidePlank'], eq: ['bodyweight', 'weighted'] }),
  m('crunch', 'Crunch', 'Crunch', 'abs', {
    aliases: ['bauch'],
    kind: BW,
    kindByEq: LOADABLE,
    eq: ['bodyweight', 'cable', 'machine', 'weighted', 'band'],
    grip: ['rope'],
    pos: ['floor', 'decline', 'kneeling', 'seated', 'standing']
  }),
  m('leg-raise', 'Beinheben', 'Leg Raise', 'abs', {
    aliases: ['hanging leg raise', 'knee raise', 'knieheben'],
    kind: BW,
    kindByEq: LOADABLE,
    eq: ['bodyweight', 'weighted'],
    pos: ['hanging', 'captain', 'lying', 'decline']
  }),
  m('ab-wheel', 'Bauchroller – Ab Wheel', 'Ab Wheel Rollout', 'abs', { kind: BW, kindByEq: LOADABLE, eq: ['bodyweight', 'weighted'], pos: ['kneeling', 'standing'] }),
  m('russian-twist', 'Russian Twist', 'Russian Twist', 'abs', { kind: BW, kindByEq: LOADABLE, eq: ['bodyweight', 'disc', 'dumbbell', 'medball', 'kettlebell'] }),
  m('sit-up', 'Sit-up', 'Sit-up', 'abs', { kind: BW, kindByEq: LOADABLE, eq: ['bodyweight', 'weighted'], pos: ['floor', 'decline'] }),
  m('woodchop', 'Holzhacker – Woodchop', 'Woodchop', 'abs', {
    eq: ['cable', 'band', 'dumbbell', 'medball'],
    grip: ['handle', 'rope'],
    pos: ['highToLow', 'lowToHigh', 'horizontal']
  }),
  m('pallof-press', 'Pallof Press', 'Pallof Press', 'abs', { eq: ['cable', 'band'], grip: ['handle'], pos: ['standing', 'kneeling'] }),
  m('side-bend', 'Seitbeugen', 'Side Bend', 'abs', { eq: ['dumbbell', 'cable', 'kettlebell'], side: S2 }),
  m('dead-bug', 'Dead Bug', 'Dead Bug', 'abs', { kind: BW, kindByEq: LOADABLE, eq: ['bodyweight', 'band', 'dumbbell'] }),
  m('hollow-hold', 'Hollow Hold', 'Hollow Hold', 'abs', { kind: DUR }),

  // ---------------- full body ----------------
  m('burpee', 'Burpee', 'Burpee', 'fullBody', { kind: BW }),
  m('clean-and-press', 'Umsetzen und Drücken', 'Clean and Press', 'fullBody', {
    secondary: ['shoulders', 'quads'],
    eq: ['barbell', 'dumbbell', 'kettlebell'],
    side: S2
  }),
  m('power-clean', 'Umsetzen – Power Clean', 'Power Clean', 'fullBody', { secondary: ['traps', 'glutes'], eq: ['barbell', 'dumbbell', 'kettlebell'] }),
  m('thruster', 'Thruster', 'Thruster', 'fullBody', { secondary: ['quads', 'shoulders'], eq: ['barbell', 'dumbbell', 'kettlebell'] }),
  m('turkish-get-up', 'Turkish Get-up', 'Turkish Get-up', 'fullBody', { eq: ['kettlebell', 'dumbbell'] }),
  m('sled-push', 'Schlitten schieben', 'Sled Push', 'fullBody', { kind: DIST, secondary: ['quads', 'glutes'] }),

  // ---------------- cardio ----------------
  m('running', 'Laufen', 'Running', 'cardio', { kind: DIST, pos: ['outdoor', 'treadmill'] }),
  m('walking', 'Gehen / Incline Walk', 'Walking / Incline Walk', 'cardio', { kind: DIST, pos: ['outdoor', 'treadmill'] }),
  m('cycling', 'Velo / Ergometer', 'Cycling', 'cardio', { kind: DIST, pos: ['outdoor', 'seated'] }),
  m('rowing-machine', 'Rudergerät', 'Rowing Machine', 'cardio', { kind: DIST, secondary: ['back'] }),
  m('elliptical', 'Crosstrainer', 'Elliptical', 'cardio', { kind: DIST }),
  m('stair-climber', 'Stepper / Treppen', 'Stair Climber', 'cardio', { kind: DUR }),
  m('jump-rope', 'Seilspringen', 'Jump Rope', 'cardio', { kind: DUR }),
  m('swimming', 'Schwimmen', 'Swimming', 'cardio', { kind: DIST }),
  m('ski-erg', 'SkiErg', 'SkiErg', 'cardio', { kind: DIST }),
  m('assault-bike', 'Air Bike', 'Air Bike', 'cardio', { kind: DIST })
];

export const MOVEMENT_MAP = new Map(MOVEMENTS.map((mv) => [mv.id, mv]));

// ---------------- variant ids ----------------

export function variantId(movementId: string, v: Variant = {}): string {
  let id = `v:${movementId}`;
  for (const d of DIM_ORDER) {
    const val = v[d]?.trim();
    if (val) id += `~${d}=${encodeURIComponent(val)}`;
  }
  return id;
}

export function parseVariantId(id: string): { movementId: string; variant: Variant } | null {
  if (!id.startsWith('v:')) return null;
  const [mid, ...parts] = id.slice(2).split('~');
  const variant: Variant = {};
  for (const p of parts) {
    const i = p.indexOf('=');
    if (i > 0) variant[p.slice(0, i) as Dim] = decodeURIComponent(p.slice(i + 1));
  }
  return { movementId: mid, variant };
}

/** Options for a dimension, given what is already chosen (attachments only with cable). */
export function optionsFor(mv: Movement, dim: Exclude<Dim, 'dev'>, v: Variant): string[] {
  const list = mv[dim] ?? [];
  if (dim === 'grip') return list.filter((g) => !ATTACHMENTS.has(g) || v.eq === 'cable');
  return list;
}

/** Remove options that are no longer valid (e.g. rope after switching away from cable). */
export function cleanVariant(mv: Movement, v: Variant): Variant {
  const out: Variant = {};
  for (const d of DIM_ORDER) {
    const val = v[d];
    if (!val) continue;
    if (d === 'dev') {
      if (v.eq && DEVICE_EQUIP.has(v.eq)) out.dev = val;
    } else if (optionsFor(mv, d, v).includes(val)) out[d] = val;
  }
  return out;
}

export function variantLabel(v: Variant, lang: 'de' | 'en'): string {
  const parts: string[] = [];
  if (v.eq) parts.push((EQUIP_LABELS[v.eq]?.[lang] ?? v.eq) + (v.dev ? ` – ${v.dev}` : ''));
  if (v.grip) parts.push(GRIP_LABELS[v.grip]?.[lang] ?? v.grip);
  if (v.width) parts.push(WIDTH_LABELS[v.width]?.[lang] ?? v.width);
  if (v.pos) parts.push(POS_LABELS[v.pos]?.[lang] ?? v.pos);
  if (v.side) parts.push(SIDE_LABELS[v.side]?.[lang] ?? v.side);
  return parts.join(', ');
}

const cache = new Map<string, Exercise>();

/** Builds the Exercise for a variant id (no database needed). */
export function variantExercise(id: string): Exercise | undefined {
  const hit = cache.get(id);
  if (hit) return hit;
  const parsed = parseVariantId(id);
  if (!parsed) return undefined;
  const mv = MOVEMENT_MAP.get(parsed.movementId);
  if (!mv) return undefined;
  const v = parsed.variant;
  const name = (lang: 'de' | 'en') => {
    const label = variantLabel(v, lang);
    return label ? `${mv.name[lang]} (${label})` : mv.name[lang];
  };
  const eq = v.eq ?? mv.eq?.[0];
  const ex: Exercise = {
    id,
    name: name('en'),
    names: { de: name('de'), en: name('en') },
    muscle: mv.muscle,
    secondary: mv.secondary,
    equipment: eq ? (EQUIP_BASE[eq] ?? 'other') : 'other',
    kind: (v.eq && mv.kindByEq?.[v.eq]) || mv.kind,
    builtin: true,
    createdAt: 0,
    movementId: mv.id,
    variant: v
  };
  cache.set(id, ex);
  return ex;
}

// ---------------- search ----------------

export function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ß/g, 'ss');
}

export interface MovementHit {
  movement: Movement;
  score: number;
  /** Options recognised in the query, e.g. "hammer kabel" → { eq: 'cable' }. */
  preset: Variant;
}

/** Every query word must match the movement name/aliases or one of its option labels. */
export function searchMovements(query: string, list: Movement[] = MOVEMENTS): MovementHit[] {
  const tokens = norm(query).split(/\s+/).filter(Boolean);
  if (!tokens.length) return list.map((mv) => ({ movement: mv, score: 0, preset: {} }));
  const hits: MovementHit[] = [];
  for (const mv of list) {
    const nameText = norm(`${mv.name.de} ${mv.name.en}`);
    const aliasText = norm((mv.aliases ?? []).join(' '));
    let score = 0;
    const preset: Variant = {};
    let ok = true;
    for (const tok of tokens) {
      // option words: "kabel" → cable, also inside compound words ("schrägbank" → incline)
      let optMatch = false;
      for (const d of ['eq', 'grip', 'width', 'pos', 'side'] as const) {
        for (const opt of mv[d] ?? []) {
          const lab = OPTION_LABELS[d][opt];
          const words = norm(`${lab.de} ${lab.en}`).split(/[\s/()–,-]+/).filter(Boolean);
          if (words.some((w) => w.startsWith(tok) || (w.length >= 5 && tok.startsWith(w)))) {
            if (!preset[d]) preset[d] = opt;
            optMatch = true;
            break;
          }
        }
        if (optMatch) break;
      }
      // words that are also options ("kabel") shouldn't make a movement win just because it's in its name
      if (nameText.includes(tok)) score += optMatch ? 1.5 : nameText.startsWith(tok) ? 4 : 3;
      else if (aliasText.includes(tok)) score += 2;
      else if (optMatch) score += 1;
      else {
        ok = false;
        break;
      }
    }
    // a cable attachment implies the cable
    if (preset.grip && ATTACHMENTS.has(preset.grip) && !preset.eq && mv.eq?.includes('cable')) preset.eq = 'cable';
    if (ok) hits.push({ movement: mv, score, preset });
  }
  return hits.sort((a, b) => b.score - a.score);
}

// ---------------- legacy ids (v1 built-in exercises) ----------------

const LEGACY_RAW: Record<string, [string, Variant?]> = {
  'bench-press-bb': ['bench-press', { eq: 'barbell', pos: 'flat' }],
  'bench-press-db': ['bench-press', { eq: 'dumbbell', pos: 'flat' }],
  'incline-bench-bb': ['bench-press', { eq: 'barbell', pos: 'incline' }],
  'incline-bench-db': ['bench-press', { eq: 'dumbbell', pos: 'incline' }],
  'decline-bench-bb': ['bench-press', { eq: 'barbell', pos: 'decline' }],
  'chest-press-machine': ['chest-press', { eq: 'machine' }],
  'incline-press-machine': ['chest-press', { eq: 'machine', pos: 'incline' }],
  'chest-fly-db': ['chest-fly', { eq: 'dumbbell', pos: 'flat' }],
  'pec-deck': ['chest-fly', { eq: 'machine', pos: 'seated' }],
  'cable-crossover': ['chest-fly', { eq: 'cable', pos: 'standing' }],
  'push-up': ['push-up', { eq: 'bodyweight' }],
  'dips-chest': ['dips-chest', { eq: 'bodyweight' }],
  'deadlift-bb': ['deadlift', { eq: 'barbell' }],
  'pull-up': ['pull-up', { eq: 'bodyweight', grip: 'overhand' }],
  'chin-up': ['pull-up', { eq: 'bodyweight', grip: 'underhand' }],
  'lat-pulldown': ['lat-pulldown', { eq: 'cable' }],
  'bent-over-row-bb': ['bent-row', { eq: 'barbell' }],
  'row-db': ['bent-row', { eq: 'dumbbell', pos: 'benchSupported', side: 'uni' }],
  'seated-cable-row': ['seated-row', { eq: 'cable' }],
  'row-machine': ['seated-row', { eq: 'machine' }],
  't-bar-row': ['t-bar-row'],
  'face-pull': ['face-pull', { eq: 'cable', grip: 'rope' }],
  'straight-arm-pulldown': ['straight-arm-pulldown', { eq: 'cable' }],
  'back-extension': ['back-extension', { eq: 'bodyweight' }],
  'shrug-db': ['shrug', { eq: 'dumbbell' }],
  'shrug-bb': ['shrug', { eq: 'barbell' }],
  'ohp-bb': ['shoulder-press', { eq: 'barbell', pos: 'standing' }],
  'shoulder-press-db': ['shoulder-press', { eq: 'dumbbell' }],
  'shoulder-press-machine': ['shoulder-press', { eq: 'machine' }],
  'arnold-press': ['arnold-press', { eq: 'dumbbell' }],
  'lateral-raise-db': ['lateral-raise', { eq: 'dumbbell' }],
  'lateral-raise-cable': ['lateral-raise', { eq: 'cable' }],
  'front-raise-db': ['front-raise', { eq: 'dumbbell' }],
  'reverse-fly-db': ['rear-delt-fly', { eq: 'dumbbell' }],
  'reverse-pec-deck': ['rear-delt-fly', { eq: 'machine' }],
  'upright-row': ['upright-row', { eq: 'barbell' }],
  'curl-bb': ['biceps-curl', { eq: 'barbell' }],
  'curl-db': ['biceps-curl', { eq: 'dumbbell' }],
  'hammer-curl': ['hammer-curl', { eq: 'dumbbell' }],
  'preacher-curl': ['biceps-curl', { eq: 'ez', pos: 'preacher' }],
  'incline-curl-db': ['biceps-curl', { eq: 'dumbbell', pos: 'incline' }],
  'cable-curl': ['biceps-curl', { eq: 'cable' }],
  'concentration-curl': ['biceps-curl', { eq: 'dumbbell', pos: 'concentration' }],
  'triceps-pushdown': ['pushdown', { eq: 'cable', grip: 'straight' }],
  'triceps-rope': ['pushdown', { eq: 'cable', grip: 'rope' }],
  skullcrusher: ['skullcrusher', { eq: 'ez' }],
  'overhead-ext-db': ['overhead-extension', { eq: 'dumbbell' }],
  'overhead-ext-cable': ['overhead-extension', { eq: 'cable' }],
  'close-grip-bench': ['close-grip-bench', { eq: 'barbell' }],
  'dips-triceps': ['dips-triceps', { eq: 'bodyweight' }],
  'kickback-db': ['kickback', { eq: 'dumbbell' }],
  'wrist-curl': ['wrist-curl', { eq: 'dumbbell' }],
  'farmers-walk': ['farmers-walk', { eq: 'dumbbell' }],
  'squat-bb': ['squat', { eq: 'barbell' }],
  'front-squat': ['squat', { eq: 'barbell', pos: 'front' }],
  'goblet-squat': ['squat', { eq: 'kettlebell', pos: 'goblet' }],
  'hack-squat': ['hack-squat', { eq: 'machine' }],
  'pendulum-squat': ['pendulum-squat', { eq: 'machine' }],
  'leg-press': ['leg-press', { eq: 'machine' }],
  'leg-extension': ['leg-extension', { eq: 'machine' }],
  'lunge-db': ['lunge', { eq: 'dumbbell' }],
  'bulgarian-split-squat': ['split-squat', { eq: 'dumbbell', pos: 'bulgarian' }],
  'romanian-deadlift': ['rdl', { eq: 'barbell' }],
  'rdl-db': ['rdl', { eq: 'dumbbell' }],
  'leg-curl-lying': ['leg-curl', { eq: 'machine', pos: 'lying' }],
  'leg-curl-seated': ['leg-curl', { eq: 'machine', pos: 'seated' }],
  'nordic-curl': ['nordic-curl', { eq: 'bodyweight' }],
  'hip-thrust': ['hip-thrust', { eq: 'barbell' }],
  'hip-thrust-db': ['hip-thrust', { eq: 'dumbbell' }],
  'hip-thrust-machine': ['hip-thrust', { eq: 'machine' }],
  'glute-bridge': ['hip-thrust', { eq: 'bodyweight', pos: 'floor' }],
  'cable-kickback': ['glute-kickback', { eq: 'cable' }],
  'hip-abduction': ['hip-abduction', { eq: 'machine', pos: 'seated' }],
  'hip-adduction': ['hip-adduction', { eq: 'machine' }],
  'calf-raise-standing': ['calf-raise', { eq: 'machine', pos: 'standing' }],
  'calf-raise-seated': ['calf-raise', { eq: 'machine', pos: 'seated' }],
  'calf-raise-db': ['calf-raise', { eq: 'dumbbell', pos: 'standing' }],
  'kb-swing': ['kb-swing', { eq: 'kettlebell' }],
  'pike-push-up': ['pike-push-up', { eq: 'bodyweight' }],
  'inverted-row': ['inverted-row', { eq: 'bodyweight' }],
  plank: ['plank', { pos: 'forearm' }],
  'side-plank': ['plank', { pos: 'sidePlank' }],
  crunch: ['crunch', { eq: 'bodyweight' }],
  'cable-crunch': ['crunch', { eq: 'cable', pos: 'kneeling' }],
  'hanging-leg-raise': ['leg-raise', { eq: 'bodyweight', pos: 'hanging' }],
  'russian-twist': ['russian-twist', { eq: 'bodyweight' }],
  'ab-wheel': ['ab-wheel', { eq: 'bodyweight' }],
  'sit-up': ['sit-up', { eq: 'bodyweight' }],
  burpee: ['burpee'],
  'clean-and-press': ['clean-and-press', { eq: 'barbell' }],
  running: ['running', { pos: 'outdoor' }],
  treadmill: ['running', { pos: 'treadmill' }],
  cycling: ['cycling'],
  'rowing-machine': ['rowing-machine'],
  elliptical: ['elliptical'],
  'stair-climber': ['stair-climber'],
  'jump-rope': ['jump-rope']
};

/** Maps a v1 built-in id ("b:bench-press-bb") to its variant id; other ids are returned unchanged. */
export function migrateId(id: string): string {
  if (!id.startsWith('b:')) return id;
  const raw = LEGACY_RAW[id.slice(2)];
  return raw ? variantId(raw[0], raw[1]) : id;
}

/** Shorthand used by the plan builder. */
export const v = variantId;
