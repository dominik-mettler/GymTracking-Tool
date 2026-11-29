import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import type { Workout } from '../db/types';
import { useI18n } from '../i18n/I18n';
import { useExerciseMap } from '../components/ExercisePicker';
import { bestSet, workoutDurationSec, workoutVolume } from '../lib/stats';
import { fmtClock, fmtDuration } from '../lib/format';
import { Icon } from '../components/Icon';

export function HistoryPage() {
  const { t, lang } = useI18n();
  const workouts = useLiveQuery(() => db.workouts.orderBy('startedAt').reverse().toArray(), []);
  if (!workouts) return null;

  const groups: { label: string; items: Workout[] }[] = [];
  const locale = lang === 'de' ? 'de-CH' : 'en-US';
  for (const w of workouts) {
    const label = new Date(w.startedAt).toLocaleDateString(locale, { month: 'long', year: 'numeric' });
    const g = groups[groups.length - 1];
    if (g?.label === label) g.items.push(w);
    else groups.push({ label, items: [w] });
  }

  return (
    <div className="page">
      <header className="page-header">
        <h1>{t('history.title')}</h1>
      </header>
      {!workouts.length && <p className="muted card pad">{t('history.empty')}</p>}
      {groups.map((g) => (
        <section key={g.label}>
          <h2 className="section-title">
            {g.label} <span className="muted">· {g.items.length}</span>
          </h2>
          <div className="stack">
            {g.items.map((w) => (
              <WorkoutCard key={w.id} w={w} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export function WorkoutCard({ w }: { w: Workout }) {
  const { t, exName, fmtWeight, fmtDate, fmtNumber } = useI18n();
  const exMap = useExerciseMap();
  return (
    <Link to={`/history/${w.id}`} className="card workout-card">
      <div className="workout-card-head">
        <div>
          <div className="workout-card-name">{w.name}</div>
          <div className="muted small">{fmtDate(w.startedAt)}</div>
        </div>
        <Icon name="chevronRight" size={18} className="muted" />
      </div>
      <div className="workout-card-stats">
        <span>
          <Icon name="timer" size={15} /> {fmtDuration(workoutDurationSec(w))}
        </span>
        <span>
          <Icon name="dumbbell" size={15} /> {fmtWeight(workoutVolume(w))}
        </span>
      </div>
      <div className="workout-card-ex">
        <div className="muted small row-head">
          <span>{t('nav.exercises')}</span>
          <span>{t('history.best')}</span>
        </div>
        {w.exercises.slice(0, 5).map((e) => {
          const ex = exMap.get(e.exerciseId);
          const kind = ex?.kind ?? 'weight_reps';
          const b = bestSet(e.sets, kind);
          let best = '–';
          if (b) {
            if (kind === 'weight_reps') best = `${fmtWeight(b.weight)} × ${b.reps ?? 0}`;
            else if (kind === 'bodyweight_reps') best = `${b.reps ?? 0} ${t('reps')}`;
            else if (kind === 'duration') best = fmtClock(b.durationSec ?? 0);
            else best = `${fmtNumber(b.distanceKm ?? 0, 2)} km`;
          }
          return (
            <div key={e.id} className="row-line">
              <span className="ellipsis">
                {e.sets.length} × {exName(ex)}
              </span>
              <span className="muted">{best}</span>
            </div>
          );
        })}
        {w.exercises.length > 5 && <div className="muted small">+{w.exercises.length - 5}</div>}
      </div>
    </Link>
  );
}
