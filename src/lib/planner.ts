/**
 * Training plan generator built on widely used evidence-based hypertrophy/strength principles:
 * - ~10–20 hard sets per muscle per week (scaled by experience and priority)
 * - each muscle trained ~2× per week where the split allows it
 * - compounds first, then isolation; rep ranges + RIR (reps in reserve) by goal
 * - double progression: hit the top of the range in all sets → add weight
 */
import type { Equipment, Exercise } from '../db/types';
import { migrateId } from '../db/movements';

export type Goal = 'hypertrophy' | 'strength' | 'fitness';
export type Experience = 'beginner' | 'intermediate' | 'advanced';
export type EquipPref = 'free' | 'machines' | 'mixed' | 'home';
export type Priority = 'less' | 'normal' | 'more';
export type PGroup = 'chest' | 'back' | 'shoulders' | 'biceps' | 'triceps' | 'quads' | 'hamstrings' | 'glutes' | 'calves' | 'abs';
export type DayType = 'full' | 'upper' | 'lower' | 'push' | 'pull' | 'legs';

export const PGROUPS: PGroup[] = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves', 'abs'];
const UPPER: PGroup[] = ['chest', 'back', 'shoulders', 'biceps', 'triceps'];
const LOWER: PGroup[] = ['quads', 'hamstrings', 'glutes', 'calves'];

export interface PlanInput {
  goal: Goal;
  days: number; // 2–6
  experience: Experience;
  minutes: number; // per session
  equipment: EquipPref;
  priorities: Record<PGroup, Priority>;
  seed: number; // bump to get exercise variations
}

export interface PlanExercise {
  exerciseId: string;
  group: PGroup;
  compound: boolean;
  sets: number;
  warmups: number;
  reps: string;
  rir: string;
  restSec: number;
}

export interface PlanDay {
  type: DayType;
  variant: number; // A=0, B=1, …
  exercises: PlanExercise[];
}

export interface Plan {
  input: PlanInput;
  days: PlanDay[];
  weekly: Record<PGroup, number>;
}

export const PRESETS: Record<string, Partial<Record<PGroup, Priority>>> = {
  balanced: {},
  lowerGlutes: { glutes: 'more', hamstrings: 'more', quads: 'more', chest: 'less', triceps: 'less' },
  upper: { chest: 'more', back: 'more', shoulders: 'more', quads: 'less', hamstrings: 'less', glutes: 'less' },
  arms: { biceps: 'more', triceps: 'more', shoulders: 'more' },
  vTaper: { back: 'more', shoulders: 'more', chest: 'normal', calves: 'less' },
  posture: { back: 'more', shoulders: 'more', glutes: 'more', chest: 'less' }
};

export function presetPriorities(name: keyof typeof PRESETS): Record<PGroup, Priority> {
  const p = Object.fromEntries(PGROUPS.map((g) => [g, 'normal'])) as Record<PGroup, Priority>;
  return { ...p, ...PRESETS[name] };
}

// ---------- exercise slots ----------

interface Slot {
  ids: string[];
  compound: boolean;
}

/** Slot candidates are written with the short v1 names and resolved to catalogue variants. */
const b = (...ids: string[]) => ids.map((i) => migrateId(`b:${i}`));

const SLOTS: Record<PGroup, Record<string, Slot>> = {
  chest: {
    flat: { ids: b('bench-press-bb', 'bench-press-db', 'chest-press-machine', 'push-up'), compound: true },
    incline: { ids: b('incline-bench-db', 'incline-bench-bb', 'incline-press-machine', 'push-up'), compound: true },
    fly: { ids: b('cable-crossover', 'pec-deck', 'chest-fly-db'), compound: false }
  },
  back: {
    vertical: { ids: b('pull-up', 'lat-pulldown', 'chin-up'), compound: true },
    row: { ids: b('seated-cable-row', 'row-db', 'bent-over-row-bb', 'row-machine', 't-bar-row', 'inverted-row'), compound: true },
    iso: { ids: b('straight-arm-pulldown', 'row-db'), compound: false }
  },
  shoulders: {
    lateral: { ids: b('lateral-raise-db', 'lateral-raise-cable'), compound: false },
    press: { ids: b('shoulder-press-db', 'ohp-bb', 'shoulder-press-machine', 'pike-push-up'), compound: true },
    rear: { ids: b('reverse-pec-deck', 'face-pull', 'reverse-fly-db'), compound: false }
  },
  biceps: {
    main: { ids: b('curl-bb', 'curl-db', 'cable-curl', 'preacher-curl'), compound: false },
    alt: { ids: b('incline-curl-db', 'hammer-curl', 'cable-curl'), compound: false }
  },
  triceps: {
    overhead: { ids: b('overhead-ext-cable', 'overhead-ext-db', 'skullcrusher'), compound: false },
    pushdown: { ids: b('triceps-rope', 'triceps-pushdown', 'dips-triceps', 'kickback-db'), compound: false }
  },
  quads: {
    squat: { ids: b('squat-bb', 'hack-squat', 'leg-press', 'pendulum-squat', 'goblet-squat', 'front-squat'), compound: true },
    single: { ids: b('bulgarian-split-squat', 'lunge-db'), compound: true },
    ext: { ids: b('leg-extension'), compound: false }
  },
  hamstrings: {
    hinge: { ids: b('romanian-deadlift', 'rdl-db'), compound: true },
    curl: { ids: b('leg-curl-seated', 'leg-curl-lying', 'nordic-curl'), compound: false }
  },
  glutes: {
    thrust: { ids: b('hip-thrust', 'hip-thrust-machine', 'hip-thrust-db', 'glute-bridge'), compound: true },
    abd: { ids: b('hip-abduction', 'cable-kickback'), compound: false },
    ext: { ids: b('back-extension', 'kb-swing', 'cable-kickback'), compound: false }
  },
  calves: {
    standing: { ids: b('calf-raise-standing', 'calf-raise-db'), compound: false },
    seated: { ids: b('calf-raise-seated', 'calf-raise-db'), compound: false }
  },
  abs: {
    legraise: { ids: b('hanging-leg-raise', 'ab-wheel', 'russian-twist'), compound: false },
    flex: { ids: b('cable-crunch', 'crunch', 'sit-up'), compound: false }
  }
};

/** Slot order per occurrence of the muscle in the week (A days vs B days get different emphasis). */
const ORDERS: Record<PGroup, string[][]> = {
  chest: [['flat', 'fly', 'incline'], ['incline', 'fly', 'flat']],
  back: [['vertical', 'row', 'iso'], ['row', 'vertical', 'iso']],
  shoulders: [['lateral', 'press', 'rear'], ['lateral', 'rear', 'press']],
  biceps: [['main', 'alt'], ['alt', 'main']],
  triceps: [['overhead', 'pushdown'], ['pushdown', 'overhead']],
  quads: [['squat', 'ext', 'single'], ['single', 'ext', 'squat']],
  hamstrings: [['hinge', 'curl'], ['curl', 'hinge']],
  glutes: [['thrust', 'abd', 'ext'], ['thrust', 'ext', 'abd']],
  calves: [['standing', 'seated'], ['seated', 'standing']],
  abs: [['legraise', 'flex'], ['flex', 'legraise']]
};

function equipRank(eq: Equipment, pref: EquipPref, compound: boolean): number {
  switch (pref) {
    case 'free':
      if (compound) return ({ barbell: 0, dumbbell: 0, kettlebell: 1, bodyweight: 1, band: 2, cable: 1, machine: 2, smith: 2, other: 2 } as const)[eq];
      return ({ barbell: 0, dumbbell: 0, kettlebell: 0, bodyweight: 0, band: 1, cable: 1, machine: 2, smith: 2, other: 2 } as const)[eq];
    case 'machines':
      return ({ machine: 0, smith: 0, cable: 0, bodyweight: 1, dumbbell: 2, band: 2, barbell: 3, kettlebell: 3, other: 3 } as const)[eq];
    case 'mixed':
      if (compound) return ({ barbell: 0, dumbbell: 0, machine: 1, smith: 1, cable: 1, bodyweight: 1, kettlebell: 1, band: 2, other: 2 } as const)[eq];
      return ({ cable: 0, machine: 0, dumbbell: 1, bodyweight: 1, band: 2, barbell: 2, kettlebell: 2, smith: 2, other: 2 } as const)[eq];
    case 'home':
      return ({ dumbbell: 0, bodyweight: 0, kettlebell: 0, band: 0 } as Partial<Record<Equipment, number>>)[eq] ?? Infinity;
  }
}

function pickExercise(slot: Slot, pref: EquipPref, variation: number, used: Set<string>, exMap: Map<string, Exercise>): string | undefined {
  const cands = slot.ids
    .map((id, i) => ({ id, i, ex: exMap.get(id) }))
    .filter((c): c is { id: string; i: number; ex: Exercise } => !!c.ex && !used.has(c.id))
    .map((c) => ({ ...c, rank: equipRank(c.ex.equipment, pref, slot.compound) }))
    .filter((c) => c.rank !== Infinity)
    .sort((a, b) => a.rank - b.rank || a.i - b.i);
  if (!cands.length) return undefined;
  const top = cands.filter((c) => c.rank === cands[0].rank);
  return top[variation % top.length].id;
}

// ---------- volume ----------

const BASE_SETS: Record<Experience, number> = { beginner: 9, intermediate: 13, advanced: 17 };
const PRIORITY_FACTOR: Record<Priority, number> = { less: 0.55, normal: 1, more: 1.45 };
/** Small muscles get lots of indirect work from compounds. */
const SIZE_FACTOR: Record<PGroup, number> = {
  chest: 1,
  back: 1.1,
  shoulders: 0.9,
  biceps: 0.65,
  triceps: 0.6,
  quads: 1,
  hamstrings: 0.8,
  glutes: 0.9,
  calves: 0.6,
  abs: 0.5
};
const SETS_PER_SESSION: Record<number, number> = { 45: 14, 60: 18, 75: 22, 90: 26 };

export function weeklyTargets(input: PlanInput): Record<PGroup, number> {
  const out = {} as Record<PGroup, number>;
  for (const g of PGROUPS) out[g] = Math.round(BASE_SETS[input.experience] * SIZE_FACTOR[g] * PRIORITY_FACTOR[input.priorities[g]]);
  return out;
}

// ---------- splits ----------

const DAY_MUSCLES: Record<DayType, PGroup[]> = {
  full: PGROUPS,
  upper: ['chest', 'back', 'shoulders', 'biceps', 'triceps'],
  lower: ['quads', 'hamstrings', 'glutes', 'calves', 'abs'],
  push: ['chest', 'shoulders', 'triceps'],
  pull: ['back', 'biceps', 'abs'],
  legs: ['quads', 'hamstrings', 'glutes', 'calves', 'abs']
};

/** Muscles that may be added to any day when they are a focus. */
const FLEX_GROUPS: PGroup[] = ['glutes', 'calves', 'abs', 'biceps', 'triceps', 'shoulders'];

function focus(input: PlanInput): 'upper' | 'lower' | 'none' {
  const avg = (gs: PGroup[]) => gs.reduce((s, g) => s + PRIORITY_FACTOR[input.priorities[g]], 0) / gs.length;
  const d = avg(LOWER) - avg(UPPER);
  return d > 0.15 ? 'lower' : d < -0.15 ? 'upper' : 'none';
}

export function chooseSplit(input: PlanInput): DayType[] {
  const f = focus(input);
  switch (Math.min(6, Math.max(2, input.days))) {
    case 2:
      return ['full', 'full'];
    case 3:
      if (f === 'lower') return ['lower', 'upper', 'lower'];
      if (f === 'upper') return ['upper', 'lower', 'upper'];
      return ['full', 'full', 'full'];
    case 4:
      return ['upper', 'lower', 'upper', 'lower'];
    case 5:
      if (f === 'lower') return ['lower', 'upper', 'lower', 'upper', 'lower'];
      return ['upper', 'lower', 'push', 'pull', 'legs'];
    default:
      if (f === 'lower') return ['lower', 'upper', 'lower', 'upper', 'lower', 'upper'];
      return ['push', 'pull', 'legs', 'push', 'pull', 'legs'];
  }
}

// ---------- reps / rest by goal ----------

function scheme(goal: Goal, compound: boolean, firstOfDay: boolean): { reps: string; rir: string; restSec: number } {
  switch (goal) {
    case 'strength':
      if (compound && firstOfDay) return { reps: '3–6', rir: '2', restSec: 210 };
      return compound ? { reps: '6–8', rir: '1–2', restSec: 150 } : { reps: '8–12', rir: '1–2', restSec: 90 };
    case 'fitness':
      return compound ? { reps: '8–12', rir: '2–3', restSec: 90 } : { reps: '12–15', rir: '2–3', restSec: 60 };
    default:
      return compound ? { reps: '6–10', rir: '1–2', restSec: 150 } : { reps: '10–15', rir: '0–2', restSec: 90 };
  }
}

const PRIORITY_ORDER: Record<Priority, number> = { more: 0, normal: 1, less: 2 };

export function generatePlan(input: PlanInput, exMap: Map<string, Exercise>): Plan {
  const split = chooseSplit(input);
  const targets = weeklyTargets(input);
  const cap = SETS_PER_SESSION[input.minutes] ?? 18;

  // How many sets of each muscle on each day.
  const perDay: Record<PGroup, number>[] = split.map(() => ({}) as Record<PGroup, number>);
  for (const g of PGROUPS) {
    // focus muscles that recover quickly / don't interfere much get extra exposure on other days too
    const natural = split.filter((d) => DAY_MUSCLES[d].includes(g)).length;
    const flex = input.priorities[g] === 'more' && FLEX_GROUPS.includes(g) && (natural < 2 || targets[g] / natural > 4);
    const dayIdx = split.map((d, i) => (flex || DAY_MUSCLES[d].includes(g) ? i : -1)).filter((i) => i >= 0);
    if (!dayIdx.length || targets[g] <= 0) continue;
    // never fewer than 2 sets in a session for a muscle: drop sessions if volume is low
    const sessions = Math.max(1, Math.min(dayIdx.length, Math.floor(targets[g] / 2)));
    const chosen = dayIdx.filter((_, k) => k % Math.ceil(dayIdx.length / sessions) === 0).slice(0, sessions);
    const base = Math.floor(targets[g] / chosen.length);
    let rem = targets[g] - base * chosen.length;
    for (const i of chosen) perDay[i][g] = base + (rem-- > 0 ? 1 : 0);
  }

  // Respect session length: scale non-focus muscles down proportionally (focus muscles keep their
  // volume as long as possible), every muscle keeps at least 2 sets so nothing is dropped entirely.
  const sum = (d: Record<PGroup, number>) => Object.values(d).reduce((a, n) => a + n, 0);
  const droppedBefore = new Set<PGroup>();
  perDay.forEach((day, di) => {
    const elsewhere = (g: PGroup) => perDay.some((d, i) => i !== di && (d[g] ?? 0) > 0);
    const groups = (Object.keys(day) as PGroup[]).filter((g) => day[g] > 0);
    if (sum(day) <= cap) return;
    const focusSum = groups.filter((g) => input.priorities[g] === 'more').reduce((a, g) => a + day[g], 0);
    const others = groups.filter((g) => input.priorities[g] !== 'more');
    const othersSum = others.reduce((a, g) => a + day[g], 0);
    const scaleOthers = Math.max(0, (cap - focusSum) / (othersSum || 1));
    if (scaleOthers > 0 && cap - focusSum >= others.length * 2) {
      for (const g of others) day[g] = Math.max(2, Math.round(day[g] * scaleOthers));
    } else {
      const f = cap / sum(day);
      for (const g of groups) day[g] = Math.max(2, Math.round(day[g] * f));
    }
    // fix rounding: take from the smallest-size, lowest-priority muscles first (never below 2)
    while (sum(day) > cap) {
      const g = groups
        .filter((x) => day[x] > 2)
        .sort(
          (a, b) =>
            PRIORITY_ORDER[input.priorities[b]] - PRIORITY_ORDER[input.priorities[a]] ||
            SIZE_FACTOR[a] - SIZE_FACTOR[b] ||
            day[b] - day[a]
        )[0];
      if (g) {
        day[g]--;
        continue;
      }
      // short full-body sessions: leave out a small, low-priority muscle on this day
      const drop = groups
        .filter((x) => day[x] > 0 && input.priorities[x] !== 'more')
        .sort(
          (a, b) =>
            // prefer muscles that are still trained on another day, and rotate between days
            Number(!elsewhere(a)) - Number(!elsewhere(b)) ||
            Number(droppedBefore.has(a)) - Number(droppedBefore.has(b)) ||
            PRIORITY_ORDER[input.priorities[b]] - PRIORITY_ORDER[input.priorities[a]] ||
            SIZE_FACTOR[a] - SIZE_FACTOR[b]
        )[0];
      if (!drop) break;
      day[drop] = 0;
      droppedBefore.add(drop);
    }
  });

  const occurrence: Partial<Record<PGroup, number>> = {};
  const variantCount: Partial<Record<DayType, number>> = {};
  const days: PlanDay[] = split.map((type, di) => {
    const variant = variantCount[type] ?? 0;
    variantCount[type] = variant + 1;
    const used = new Set<string>();
    const items: PlanExercise[] = [];
    const groups = (Object.keys(perDay[di]) as PGroup[]).filter((g) => perDay[di][g] > 0);
    for (const g of groups) {
      const occ = occurrence[g] ?? 0;
      occurrence[g] = occ + 1;
      const n = perDay[di][g];
      // strength: keep the main lift pattern first every time; otherwise alternate emphasis between days
      const orderIdx = input.goal === 'strength' ? input.seed : occ + input.seed;
      const order = ORDERS[g][orderIdx % ORDERS[g].length];
      const wanted = n <= 4 ? 1 : n <= 8 ? 2 : 3;
      const picked: { id: string; compound: boolean }[] = [];
      for (const slotName of order) {
        if (picked.length >= wanted) break;
        const slot = SLOTS[g][slotName];
        const id = pickExercise(slot, input.equipment, occ + input.seed, used, exMap);
        if (id) {
          used.add(id);
          picked.push({ id, compound: slot.compound });
        }
      }
      if (!picked.length) continue;
      const per = Math.floor(n / picked.length);
      let rem = n - per * picked.length;
      for (const p of picked) {
        const sets = Math.max(1, per + (rem-- > 0 ? 1 : 0));
        items.push({ exerciseId: p.id, group: g, compound: p.compound, sets, warmups: 0, reps: '', rir: '', restSec: 0 });
      }
    }
    // order: compounds before isolation; prioritised muscles first; bigger muscles first; abs/calves last
    const groupIdx = (g: PGroup) => PGROUPS.indexOf(g);
    items.sort(
      (a, b) =>
        Number(b.compound) - Number(a.compound) ||
        PRIORITY_ORDER[input.priorities[a.group]] - PRIORITY_ORDER[input.priorities[b.group]] ||
        groupIdx(a.group) - groupIdx(b.group)
    );
    items.forEach((it, i) => {
      Object.assign(it, scheme(input.goal, it.compound, i === 0));
      it.warmups = i === 0 && it.compound ? 2 : it.compound && i === 1 ? 1 : 0;
    });
    return { type, variant, exercises: items };
  });

  const weekly = Object.fromEntries(PGROUPS.map((g) => [g, 0])) as Record<PGroup, number>;
  for (const d of days) for (const e of d.exercises) weekly[e.group] += e.sets;
  return { input, days, weekly };
}
