import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { db, uid } from '../db/db';
import type { Routine, RoutineSet } from '../db/types';
import { useI18n } from '../i18n/I18n';
import { Icon } from '../components/Icon';
import { Segmented } from '../components/Inputs';
import { HBars } from '../components/Charts';
import { ExercisePicker, useExerciseMap } from '../components/ExercisePicker';
import {
  PGROUPS,
  PRESETS,
  generatePlan,
  presetPriorities,
  type EquipPref,
  type Experience,
  type Goal,
  type PGroup,
  type Plan,
  type PlanDay,
  type PlanInput,
  type Priority
} from '../lib/planner';

const STORE_KEY = 'gym-tracker.plan-input';

function loadInput(): PlanInput {
  const fallback: PlanInput = {
    goal: 'hypertrophy',
    days: 4,
    experience: 'intermediate',
    minutes: 60,
    equipment: 'mixed',
    priorities: presetPriorities('balanced'),
    seed: 0
  };
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return { ...fallback, ...JSON.parse(raw), seed: 0 };
  } catch {
    /* storage unavailable */
  }
  return fallback;
}

/** Rough session length: work + rest per set, shorter warm-ups. */
function estimateMinutes(day: PlanDay): number {
  let sec = 0;
  for (const e of day.exercises) sec += e.sets * (e.restSec + 45) + e.warmups * 90;
  return Math.round(sec / 60 / 5) * 5;
}

export function PlanBuilderPage() {
  const nav = useNavigate();
  const { t } = useI18n();
  const exMap = useExerciseMap();
  const [input, setInput] = useState<PlanInput>(loadInput);
  const [preset, setPreset] = useState<string | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);

  const update = (patch: Partial<PlanInput>) => setInput((i) => ({ ...i, ...patch }));
  const setPrio = (g: PGroup, p: Priority) => {
    setPreset(null);
    update({ priorities: { ...input.priorities, [g]: p } });
  };

  const create = (seed = input.seed) => {
    const next = { ...input, seed };
    setInput(next);
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
    setPlan(generatePlan(next, exMap));
    window.scrollTo(0, 0);
  };

  if (plan) return <PlanPreview plan={plan} setPlan={setPlan} onBack={() => setPlan(null)} onRegenerate={() => create(input.seed + 1)} onSaved={() => nav('/')} />;

  return (
    <div className="page">
      <header className="page-header sticky">
        <button className="icon-btn" onClick={() => nav(-1)} aria-label={t('back')}>
          <Icon name="chevronLeft" />
        </button>
        <h1 className="grow">{t('plan.title')}</h1>
      </header>
      <p className="muted small">{t('plan.intro')}</p>

      <section className="card pad settings">
        <div className="setting">
          <span>{t('plan.goal')}</span>
          <Segmented<Goal>
            value={input.goal}
            onChange={(goal) => update({ goal })}
            options={(['hypertrophy', 'strength', 'fitness'] as Goal[]).map((g) => ({ value: g, label: t(`plan.goal.${g}`) }))}
          />
        </div>
        <div className="setting">
          <span>{t('plan.days')}</span>
          <Segmented<number> value={input.days} onChange={(days) => update({ days })} options={[2, 3, 4, 5, 6].map((d) => ({ value: d, label: String(d) }))} />
        </div>
        <div className="setting">
          <span>{t('plan.minutes')}</span>
          <Segmented<number>
            value={input.minutes}
            onChange={(minutes) => update({ minutes })}
            options={[45, 60, 75, 90].map((m) => ({ value: m, label: `${m}′` }))}
          />
        </div>
        <div className="setting">
          <span>{t('plan.experience')}</span>
          <Segmented<Experience>
            value={input.experience}
            onChange={(experience) => update({ experience })}
            options={(['beginner', 'intermediate', 'advanced'] as Experience[]).map((e) => ({ value: e, label: t(`plan.exp.${e}`) }))}
          />
          <span className="muted small">{t(`plan.expHint.${input.experience}`)}</span>
        </div>
      </section>

      <h2 className="section-title">{t('plan.equipment')}</h2>
      <div className="choice-grid">
        {(['free', 'machines', 'mixed', 'home'] as EquipPref[]).map((e) => (
          <button key={e} className={`card choice ${input.equipment === e ? 'active' : ''}`} onClick={() => update({ equipment: e })}>
            <strong>{t(`plan.eq.${e}`)}</strong>
            <span className="muted small">{t(`plan.eqHint.${e}`)}</span>
          </button>
        ))}
      </div>

      <h2 className="section-title">{t('plan.focus')}</h2>
      <p className="muted small" style={{ margin: 0 }}>
        {t('plan.focusHint')}
      </p>
      <div className="chips">
        {Object.keys(PRESETS).map((p) => (
          <button
            key={p}
            className={`chip ${preset === p ? 'active' : ''}`}
            onClick={() => {
              setPreset(p);
              update({ priorities: presetPriorities(p) });
            }}
          >
            {t(`preset.${p}` as 'preset.balanced')}
          </button>
        ))}
      </div>
      <section className="card list">
        {PGROUPS.map((g) => (
          <div key={g} className="list-row prio-row">
            <span className="grow">{t(`muscle.${g}`)}</span>
            <Segmented<Priority>
              value={input.priorities[g]}
              onChange={(p) => setPrio(g, p)}
              options={(['less', 'normal', 'more'] as Priority[]).map((p) => ({ value: p, label: t(`prio.${p}`) }))}
            />
          </div>
        ))}
      </section>

      <button className="btn primary block big" disabled={!exMap.size} onClick={() => create()}>
        <Icon name="chart" size={20} /> {t('plan.generate')}
      </button>
      <p className="muted small">{t('plan.disclaimer')}</p>
    </div>
  );
}

function PlanPreview({
  plan,
  setPlan,
  onBack,
  onRegenerate,
  onSaved
}: {
  plan: Plan;
  setPlan: (p: Plan) => void;
  onBack: () => void;
  onRegenerate: () => void;
  onSaved: () => void;
}) {
  const { t, exName } = useI18n();
  const exMap = useExerciseMap();
  const { input } = plan;
  const [name, setName] = useState(`${t(`plan.goal.${input.goal}`)} · ${input.days}×`);
  const [swap, setSwap] = useState<{ day: number; idx: number } | null>(null);

  const dayName = (d: PlanDay, i: number) => {
    const sameType = plan.days.filter((x) => x.type === d.type).length > 1;
    return `${t('plan.day', { n: i + 1 })} · ${t(`plan.split.${d.type}`)}${sameType ? ` ${String.fromCharCode(65 + d.variant)}` : ''}`;
  };

  const weeklyRows = useMemo(
    () =>
      PGROUPS.filter((g) => plan.weekly[g] > 0)
        .sort((a, b) => plan.weekly[b] - plan.weekly[a])
        .map((g) => ({ label: t(`muscle.${g}`), value: plan.weekly[g] })),
    [plan, t]
  );

  const save = async () => {
    const existing = await db.routines.toArray();
    const folders = new Set(existing.map((r) => r.folder).filter(Boolean));
    let folder = name.trim() || t('plan.title');
    for (let n = 2; folders.has(folder); n++) folder = `${name.trim()} (${n})`;
    const now = Date.now();
    const routines: Routine[] = plan.days.map((d, i) => ({
      id: uid(),
      name: dayName(d, i),
      folder,
      order: i,
      createdAt: now,
      updatedAt: now + i,
      exercises: d.exercises.map((e) => ({
        exerciseId: e.exerciseId,
        restSec: e.restSec,
        target: t('plan.target', { reps: e.reps, rir: e.rir }),
        sets: [
          ...Array.from({ length: e.warmups }, (): RoutineSet => ({ type: 'warmup' })),
          ...Array.from({ length: e.sets }, (): RoutineSet => ({ type: 'normal' }))
        ]
      }))
    }));
    await db.routines.bulkPut(routines);
    onSaved();
  };

  return (
    <div className="page">
      <header className="page-header sticky">
        <button className="icon-btn" onClick={onBack} aria-label={t('plan.edit')}>
          <Icon name="chevronLeft" />
        </button>
        <h1 className="grow">{t('plan.preview')}</h1>
        <button className="btn primary" onClick={save}>
          {t('save')}
        </button>
      </header>

      <label className="field">
        <span>{t('plan.name')}</span>
        <input value={name} onChange={(e) => setName(e.target.value)} />
      </label>

      <section className="card pad">
        <h3 className="chart-title" style={{ marginTop: 0 }}>
          {t('plan.weekly')}
        </h3>
        <HBars rows={weeklyRows} fmt={(v) => String(v)} />
      </section>

      {plan.days.map((d, di) => {
        const sets = d.exercises.reduce((a, e) => a + e.sets, 0);
        return (
          <section key={di} className="card ex-block">
            <div className="ex-block-head">
              <strong>{dayName(d, di)}</strong>
              <span className="muted small">{t('plan.sessionInfo', { sets, min: estimateMinutes(d) })}</span>
            </div>
            {d.exercises.map((e, ei) => (
              <div key={ei} className="plan-ex">
                <div className="grow">
                  <div className="plan-ex-name">{exName(exMap.get(e.exerciseId))}</div>
                  <div className="muted small">
                    {e.sets} × {t('plan.target', { reps: e.reps, rir: e.rir })}
                    {e.warmups > 0 && ` · ${t('plan.warmups', { n: e.warmups })}`}
                  </div>
                </div>
                <button className="icon-btn small" onClick={() => setSwap({ day: di, idx: ei })} aria-label={t('plan.swap')}>
                  <Icon name="swap" size={18} />
                </button>
              </div>
            ))}
          </section>
        );
      })}

      <section className="card pad">
        <h3 className="chart-title" style={{ marginTop: 0 }}>
          {t('plan.howTo')}
        </h3>
        <p className="muted small" style={{ margin: 0 }}>
          {t('plan.howToText')}
        </p>
      </section>

      <div className="row-gap">
        <button className="btn secondary grow" onClick={onRegenerate}>
          <Icon name="swap" size={18} /> {t('plan.regenerate')}
        </button>
        <button className="btn secondary grow" onClick={onBack}>
          {t('plan.edit')}
        </button>
      </div>
      <button className="btn primary block big" onClick={save}>
        {t('plan.save')}
      </button>
      <p className="muted small">{t('plan.disclaimer')}</p>

      <ExercisePicker
        open={!!swap}
        single
        onClose={() => setSwap(null)}
        onPick={([id]) => {
          if (!swap) return;
          const days = plan.days.map((d, di) =>
            di !== swap.day ? d : { ...d, exercises: d.exercises.map((e, ei) => (ei === swap.idx ? { ...e, exerciseId: id } : e)) }
          );
          setPlan({ ...plan, days });
        }}
      />
    </div>
  );
}
