import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import type { MuscleGroup } from '../db/types';
import { useI18n } from '../i18n/I18n';
import { Icon } from '../components/Icon';
import { ExerciseForm } from '../components/ExerciseForm';
import { filterExercises, useExercises } from '../components/ExercisePicker';
import { MUSCLES } from '../lib/constants';

export function ExercisesPage() {
  const { t, exName } = useI18n();
  const all = useExercises() ?? [];
  const workouts = useLiveQuery(() => db.workouts.toArray(), []) ?? [];
  const [q, setQ] = useState('');
  const [muscle, setMuscle] = useState<MuscleGroup | 'all'>('all');
  const [onlyCustom, setOnlyCustom] = useState(false);
  const [creating, setCreating] = useState(false);

  const usage = useMemo(() => {
    const m = new Map<string, number>();
    for (const w of workouts) for (const id of new Set(w.exercises.map((e) => e.exerciseId))) m.set(id, (m.get(id) ?? 0) + 1);
    return m;
  }, [workouts]);

  const list = useMemo(
    () => filterExercises(onlyCustom ? all.filter((e) => !e.builtin) : all, q, muscle, exName),
    [all, q, muscle, exName, onlyCustom]
  );

  return (
    <div className="page">
      <header className="page-header">
        <h1>{t('exercises.title')}</h1>
        <button className="btn ghost small" onClick={() => setCreating(true)}>
          <Icon name="plus" size={18} /> {t('exercises.new')}
        </button>
      </header>
      <div className="search">
        <Icon name="search" size={18} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search')} />
      </div>
      <div className="chips">
        <button className={`chip ${onlyCustom ? 'active' : ''}`} onClick={() => setOnlyCustom((v) => !v)}>
          {t('exercises.custom')}
        </button>
        {(['all', ...MUSCLES] as const).map((m) => (
          <button key={m} className={`chip ${muscle === m ? 'active' : ''}`} onClick={() => setMuscle(m)}>
            {m === 'all' ? t('all') : t(`muscle.${m}`)}
          </button>
        ))}
      </div>
      <div className="card ex-list">
        {list.map((e) => (
          <Link key={e.id} to={`/exercises/${encodeURIComponent(e.id)}`} className="ex-row">
            <div className="ex-avatar">{exName(e).slice(0, 1)}</div>
            <div className="ex-row-text">
              <div className="ex-row-name">{exName(e)}</div>
              <div className="ex-row-sub">
                {t(`muscle.${e.muscle}`)} · {t(`equipment.${e.equipment}`)}
                {!e.builtin && ` · ${t('exercises.custom')}`}
              </div>
            </div>
            {usage.get(e.id) ? <span className="pill small">{usage.get(e.id)}×</span> : null}
          </Link>
        ))}
        {!list.length && <p className="muted center pad">{t('exercises.none')}</p>}
      </div>
      <ExerciseForm open={creating} onClose={() => setCreating(false)} initialName={q} />
    </div>
  );
}
