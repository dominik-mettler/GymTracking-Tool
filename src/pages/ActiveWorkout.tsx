import { useCallback, useRef } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import type { Workout } from '../db/types';
import { useI18n } from '../i18n/I18n';
import { WorkoutEditor } from '../components/WorkoutEditor';
import { useActive, useNow } from '../lib/hooks';
import { discardActive, finishActive, startRest, unlockAudio, updateActive } from '../lib/workout';
import { fmtClock } from '../lib/format';
import { counts, setVolume } from '../lib/stats';

export function ActiveWorkoutPage() {
  const { t, fmtWeight } = useI18n();
  const nav = useNavigate();
  const active = useActive();
  const now = useNow(1000, !!active);
  // While finishing/discarding we navigate ourselves; don't let the "no active workout" redirect win the race.
  const leaving = useRef(false);

  const onChange = useCallback((fn: (w: Workout) => Workout) => void updateActive(fn), []);
  const onSetDone = useCallback((rest: number) => {
    unlockAudio();
    void startRest(rest);
  }, []);

  if (active === undefined) return null;
  if (active === null) return leaving.current ? null : <Navigate to="/" replace />;
  const w = active.workout;

  let doneSets = 0;
  let open = 0;
  let volume = 0;
  for (const e of w.exercises)
    for (const s of e.sets) {
      if (s.done) {
        if (counts(s)) {
          doneSets++;
          volume += setVolume(s);
        }
      } else open++;
    }

  const finish = async () => {
    const anyDone = w.exercises.some((e) => e.sets.some((s) => s.done));
    if (!anyDone) {
      if (!confirm(t('active.finishConfirmEmpty'))) return;
      leaving.current = true;
      await discardActive();
      nav('/');
      return;
    }
    if (open > 0 && !confirm(t('active.finishIncomplete'))) return;
    leaving.current = true;
    const saved = await finishActive();
    if (saved) nav(`/summary/${saved.id}`, { replace: true });
    else leaving.current = false;
  };

  return (
    <div className="page">
      <header className="page-header sticky">
        <input
          className="title-input"
          value={w.name}
          onChange={(e) => onChange((x) => ({ ...x, name: e.target.value }))}
          aria-label={t('name')}
        />
        <button className="btn primary" onClick={finish}>
          {t('active.finish')}
        </button>
      </header>
      <div className="stat-strip">
        <div>
          <span className="muted small">{t('active.elapsed')}</span>
          <strong>{fmtClock((now - w.startedAt) / 1000)}</strong>
        </div>
        <div>
          <span className="muted small">{t('volume')}</span>
          <strong>{fmtWeight(volume)}</strong>
        </div>
        <div>
          <span className="muted small">{t('sets')}</span>
          <strong>{doneSets}</strong>
        </div>
      </div>

      <WorkoutEditor workout={w} onChange={onChange} mode="live" onSetDone={onSetDone} />

      <button
        className="btn danger-ghost block"
        onClick={async () => {
          if (!confirm(t('active.discardConfirm'))) return;
          leaving.current = true;
          await discardActive();
          nav('/');
        }}
      >
        {t('active.discard')}
      </button>
    </div>
  );
}
