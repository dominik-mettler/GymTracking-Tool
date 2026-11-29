import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, uid } from '../db/db';
import type { Routine } from '../db/types';
import { useI18n } from '../i18n/I18n';
import { Icon } from '../components/Icon';
import { ActionSheet } from '../components/Sheet';
import { useExerciseMap } from '../components/ExercisePicker';
import { useActive, useNow } from '../lib/hooks';
import { startWorkout, workoutFromRoutine, unlockAudio } from '../lib/workout';
import { fmtClock, startOfWeek } from '../lib/format';

export function WorkoutHome() {
  const { t, exName } = useI18n();
  const nav = useNavigate();
  const active = useActive();
  const now = useNow(1000, !!active);
  const routines = useLiveQuery(() => db.routines.orderBy('updatedAt').reverse().toArray(), []) ?? [];
  const weekCount = useLiveQuery(() => db.workouts.where('startedAt').aboveOrEqual(startOfWeek(Date.now())).count(), []) ?? 0;
  const exMap = useExerciseMap();
  const [menuFor, setMenuFor] = useState<Routine | null>(null);

  const begin = async (routine?: Routine) => {
    unlockAudio();
    if (active && !confirm(t('home.activeExists'))) return;
    await startWorkout(
      routine ? workoutFromRoutine(routine) : { id: uid(), name: t('active.defaultName'), startedAt: Date.now(), exercises: [] }
    );
    nav('/workout');
  };

  return (
    <div className="page">
      <header className="page-header">
        <h1>{t('nav.workout')}</h1>
        <span className="pill">
          {t('home.thisWeek')}: {t('home.workoutsThisWeek', { n: weekCount })}
        </span>
      </header>

      {active && (
        <button className="card resume-card" onClick={() => nav('/workout')}>
          <div>
            <div className="muted small">{t('home.resume')}</div>
            <div className="resume-name">{active.workout.name}</div>
          </div>
          <div className="resume-time">{fmtClock((now - active.workout.startedAt) / 1000)}</div>
        </button>
      )}

      <h2 className="section-title">{t('home.quickStart')}</h2>
      <button className="btn primary block big" onClick={() => begin()}>
        <Icon name="plus" /> {t('home.startEmpty')}
      </button>

      <div className="section-row">
        <h2 className="section-title">{t('home.routines')}</h2>
        <button className="btn ghost small" onClick={() => nav('/routine/new')}>
          <Icon name="plus" size={18} /> {t('home.newRoutine')}
        </button>
      </div>

      {!routines.length && <p className="muted card pad">{t('home.noRoutines')}</p>}
      <div className="stack">
        {routines.map((r) => (
          <div key={r.id} className="card routine-card">
            <div className="routine-head">
              <button className="routine-title" onClick={() => nav(`/routine/${r.id}`)}>
                {r.name}
              </button>
              <button className="icon-btn" onClick={() => setMenuFor(r)} aria-label="menu">
                <Icon name="more" />
              </button>
            </div>
            <p className="muted small routine-preview">
              {r.exercises.map((e) => exName(exMap.get(e.exerciseId))).join(', ') || '–'}
            </p>
            <button className="btn primary block" onClick={() => begin(r)}>
              <Icon name="play" size={18} /> {t('home.start')}
            </button>
          </div>
        ))}
      </div>

      <ActionSheet
        open={!!menuFor}
        onClose={() => setMenuFor(null)}
        title={menuFor?.name}
        items={
          menuFor
            ? [
                { label: t('edit'), icon: 'edit', onClick: () => nav(`/routine/${menuFor.id}`) },
                {
                  label: t('duplicate'),
                  icon: 'copy',
                  onClick: () =>
                    db.routines.put({ ...menuFor, id: uid(), name: `${menuFor.name} (2)`, createdAt: Date.now(), updatedAt: Date.now() })
                },
                {
                  label: t('delete'),
                  icon: 'trash',
                  danger: true,
                  onClick: () => confirm(t('routine.deleteConfirm')) && db.routines.delete(menuFor.id)
                }
              ]
            : []
        }
      />
    </div>
  );
}
