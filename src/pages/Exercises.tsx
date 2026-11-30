import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { MuscleGroup } from '../db/types';
import { useI18n } from '../i18n/I18n';
import { Icon } from '../components/Icon';
import { ExerciseForm } from '../components/ExerciseForm';
import { filterCustom, filterMovements, useExercises } from '../components/ExercisePicker';
import { MUSCLES } from '../lib/constants';
import { useUsage } from '../lib/usage';

export function ExercisesPage() {
  const { t, lang } = useI18n();
  const custom = useExercises() ?? [];
  const usage = useUsage();
  const [q, setQ] = useState('');
  const [muscle, setMuscle] = useState<MuscleGroup | 'all'>('all');
  const [onlyMine, setOnlyMine] = useState(false);
  const [creating, setCreating] = useState(false);

  const hits = useMemo(
    () => filterMovements(q, muscle, lang).filter((h) => !onlyMine || usage.byMovement.has(h.movement.id)),
    [q, muscle, lang, onlyMine, usage]
  );
  const customHits = useMemo(() => filterCustom(custom, q, muscle), [custom, q, muscle]);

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
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('picker.searchHint')} />
      </div>
      <div className="chips">
        <button className={`chip ${onlyMine ? 'active' : ''}`} onClick={() => setOnlyMine((v) => !v)}>
          {t('exercises.mine')}
        </button>
        {(['all', ...MUSCLES] as const).map((m) => (
          <button key={m} className={`chip ${muscle === m ? 'active' : ''}`} onClick={() => setMuscle(m)}>
            {m === 'all' ? t('all') : t(`muscle.${m}`)}
          </button>
        ))}
      </div>
      {customHits.length > 0 && (
        <>
          <h2 className="section-title">{t('picker.custom')}</h2>
          <div className="card ex-list">
            {customHits.map((e) => (
              <Link key={e.id} to={`/exercises/${encodeURIComponent(e.id)}`} className="ex-row">
                <div className="ex-avatar">{e.name.slice(0, 1)}</div>
                <div className="ex-row-text">
                  <div className="ex-row-name">{e.name}</div>
                  <div className="ex-row-sub">
                    {t(`muscle.${e.muscle}`)} · {t(`equipment.${e.equipment}`)}
                  </div>
                </div>
                {usage.count.get(e.id) ? <span className="pill small">{usage.count.get(e.id)}×</span> : null}
              </Link>
            ))}
          </div>
        </>
      )}
      <div className="card ex-list">
        {hits.map(({ movement: mv }) => {
          const used = usage.byMovement.get(mv.id)?.length ?? 0;
          return (
            <Link key={mv.id} to={`/movement/${mv.id}`} className="ex-row">
              <div className="ex-avatar">{mv.name[lang].slice(0, 1)}</div>
              <div className="ex-row-text">
                <div className="ex-row-name">{mv.name[lang]}</div>
                <div className="ex-row-sub">
                  {t(`muscle.${mv.muscle}`)}
                  {mv.secondary?.length ? ` + ${mv.secondary.map((s) => t(`muscle.${s}`)).join(', ')}` : ''}
                </div>
              </div>
              {used > 0 && <span className="pill small">{t('exercises.countVariants', { n: used })}</span>}
            </Link>
          );
        })}
        {!hits.length && !customHits.length && <p className="muted center pad">{t('exercises.none')}</p>}
      </div>
      <ExerciseForm open={creating} onClose={() => setCreating(false)} initialName={q} />
    </div>
  );
}
