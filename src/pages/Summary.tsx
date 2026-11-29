import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, uid } from '../db/db';
import { useI18n } from '../i18n/I18n';
import { Icon } from '../components/Icon';
import { useExerciseMap } from '../components/ExercisePicker';
import { findNewRecords, findSetRecords, workoutDurationSec, workoutSetCount, workoutVolume, type RecordType } from '../lib/stats';
import { fmtClock, fmtDuration } from '../lib/format';
import { routineExercisesFromWorkout } from '../lib/workout';
import type { StringKey } from '../i18n/strings';

export const RECORD_LABEL: Record<RecordType, StringKey> = {
  maxWeight: 'exercises.heaviest',
  bestE1rm: 'exercises.best1rm',
  bestSetVolume: 'exercises.bestVolume',
  maxReps: 'exercises.mostReps',
  maxDuration: 'exercises.longest',
  maxDistance: 'exercises.farthest'
};

export function useFmtRecord() {
  const { fmtWeight, fmtNumber } = useI18n();
  return (type: RecordType, v: number) => {
    switch (type) {
      case 'maxWeight':
      case 'bestE1rm':
      case 'bestSetVolume':
        return fmtWeight(v);
      case 'maxReps':
        return String(v);
      case 'maxDuration':
        return fmtClock(v);
      case 'maxDistance':
        return `${fmtNumber(v, 2)} km`;
    }
  };
}

export function SummaryPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const { t, exName, fmtWeight, fmtDate, fmtSet } = useI18n();
  const exMap = useExerciseMap();
  const workout = useLiveQuery(() => db.workouts.get(id ?? ''), [id]);
  const all = useLiveQuery(() => db.workouts.toArray(), []);
  const fmtRecord = useFmtRecord();
  const [saved, setSaved] = useState(false);

  const records = useMemo(
    () => (workout && all && exMap.size ? findNewRecords(workout, all, (eid) => exMap.get(eid)?.kind) : []),
    [workout, all, exMap]
  );
  const setRecords = useMemo(
    () => (workout && all && exMap.size ? findSetRecords(workout, all, (eid) => exMap.get(eid)?.kind) : []),
    [workout, all, exMap]
  );

  if (!workout) return null;

  const saveRoutine = async () => {
    await db.routines.put({
      id: uid(),
      name: workout.name,
      exercises: routineExercisesFromWorkout(workout),
      createdAt: Date.now(),
      updatedAt: Date.now()
    });
    setSaved(true);
  };

  return (
    <div className="page">
      <div className="summary-hero">
        <Icon name="trophy" size={44} />
        <h1>{t('summary.title')}</h1>
        <p className="muted">
          {workout.name} · {fmtDate(workout.startedAt)}
        </p>
      </div>
      <div className="stat-strip">
        <div>
          <span className="muted small">{t('active.elapsed')}</span>
          <strong>{fmtDuration(workoutDurationSec(workout))}</strong>
        </div>
        <div>
          <span className="muted small">{t('volume')}</span>
          <strong>{fmtWeight(workoutVolume(workout))}</strong>
        </div>
        <div>
          <span className="muted small">{t('sets')}</span>
          <strong>{workoutSetCount(workout)}</strong>
        </div>
      </div>

      {(records.length > 0 || setRecords.length === 0) && <h2 className="section-title">{t('summary.records')}</h2>}
      {records.length ? (
        <div className="card list">
          {records.map((r) => (
            <div className="list-row" key={r.exerciseId + r.type}>
              <Icon name="trophy" size={18} className="gold" />
              <div className="grow">
                <div>{exName(exMap.get(r.exerciseId))}</div>
                <div className="muted small">{t(RECORD_LABEL[r.type])}</div>
              </div>
              <strong>{fmtRecord(r.type, r.value)}</strong>
            </div>
          ))}
        </div>
      ) : (
        setRecords.length === 0 && <p className="muted card pad">{t('summary.noRecords')}</p>
      )}

      {setRecords.length > 0 && (
        <>
          <h2 className="section-title">{t('summary.setRecords')}</h2>
          <div className="card list">
            {setRecords.map((r) => {
              const kind = exMap.get(r.exerciseId)?.kind ?? 'weight_reps';
              return (
                <div className="list-row" key={r.setId}>
                  <Icon name="trophy" size={18} className="gold" />
                  <div className="grow">
                    <div>{exName(exMap.get(r.exerciseId))}</div>
                    <div className="muted small">
                      {t('records.setN', { n: r.setNumber })} · {t('records.before', { v: fmtSet(r.previous, kind) })}
                    </div>
                  </div>
                  <strong>{fmtSet(r.set, kind)}</strong>
                </div>
              );
            })}
          </div>
          <p className="muted small">{t('summary.setRecordsInfo')}</p>
        </>
      )}

      <div className="stack">
        {!workout.routineId && (
          <button className="btn secondary block" disabled={saved} onClick={saveRoutine}>
            {saved ? t('summary.savedRoutine') : t('summary.saveAsRoutine')}
          </button>
        )}
        <button className="btn primary block" onClick={() => nav('/', { replace: true })}>
          {t('summary.close')}
        </button>
      </div>
    </div>
  );
}
