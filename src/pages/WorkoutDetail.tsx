import { useCallback, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, uid } from '../db/db';
import type { Workout } from '../db/types';
import { useI18n } from '../i18n/I18n';
import { Icon } from '../components/Icon';
import { ActionSheet } from '../components/Sheet';
import { WorkoutEditor, supersetInfo } from '../components/WorkoutEditor';
import { useExerciseMap } from '../components/ExercisePicker';
import { findNewRecords, findSetRecords, workingNumbers, workoutDurationSec, workoutSetCount, workoutVolume } from '../lib/stats';
import { fmtDuration } from '../lib/format';
import { routineExercisesFromWorkout, startWorkout } from '../lib/workout';
import { useActive } from '../lib/hooks';

function toLocalInput(ts: number): string {
  const d = new Date(ts);
  const off = d.getTimezoneOffset() * 60000;
  return new Date(ts - off).toISOString().slice(0, 16);
}

export function WorkoutDetailPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const { t, exName, fmtWeight, fmtDate, fmtSet } = useI18n();
  const exMap = useExerciseMap();
  const w = useLiveQuery(() => db.workouts.get(id ?? ''), [id]);
  const all = useLiveQuery(() => db.workouts.toArray(), []);
  const active = useActive();
  const [menu, setMenu] = useState(false);
  const [draft, setDraft] = useState<Workout | null>(null);
  const [msg, setMsg] = useState('');

  const onChange = useCallback((fn: (w: Workout) => Workout) => setDraft((d) => (d ? fn(d) : d)), []);

  const records = useMemo(
    () => (w && all && exMap.size ? findNewRecords(w, all, (eid) => exMap.get(eid)?.kind) : []),
    [w, all, exMap]
  );
  const setRecordIds = useMemo(
    () => new Set(w && all && exMap.size ? findSetRecords(w, all, (eid) => exMap.get(eid)?.kind).map((r) => r.setId) : []),
    [w, all, exMap]
  );
  const ss = useMemo(() => supersetInfo(w?.exercises ?? []), [w]);

  if (!w) return null;

  if (draft) {
    const durMin = Math.round(((draft.endedAt ?? draft.startedAt) - draft.startedAt) / 60000);
    return (
      <div className="page">
        <header className="page-header sticky">
          <button className="icon-btn" onClick={() => setDraft(null)} aria-label={t('cancel')}>
            <Icon name="x" />
          </button>
          <h1 className="grow">{t('history.editTitle')}</h1>
          <button
            className="btn primary"
            onClick={async () => {
              await db.workouts.put({
                ...draft,
                exercises: draft.exercises.map((e) => ({ ...e, sets: e.sets.filter((s) => s.done) })).filter((e) => e.sets.length)
              });
              setDraft(null);
            }}
          >
            {t('save')}
          </button>
        </header>
        <div className="form">
          <label className="field">
            <span>{t('name')}</span>
            <input value={draft.name} onChange={(e) => onChange((x) => ({ ...x, name: e.target.value }))} />
          </label>
          <div className="field-row">
            <label className="field grow">
              <span>{t('history.date')}</span>
              <input
                type="datetime-local"
                value={toLocalInput(draft.startedAt)}
                onChange={(e) => {
                  const ts = new Date(e.target.value).getTime();
                  if (!Number.isNaN(ts)) onChange((x) => ({ ...x, startedAt: ts, endedAt: ts + ((x.endedAt ?? x.startedAt) - x.startedAt) }));
                }}
              />
            </label>
            <label className="field narrow">
              <span>
                {t('active.elapsed')} ({t('min')})
              </span>
              <input
                inputMode="numeric"
                value={durMin}
                onChange={(e) => {
                  const m = Number(e.target.value);
                  if (!Number.isNaN(m)) onChange((x) => ({ ...x, endedAt: x.startedAt + m * 60000 }));
                }}
              />
            </label>
          </div>
          <label className="field">
            <span>{t('notes')}</span>
            <textarea rows={2} value={draft.notes ?? ''} onChange={(e) => onChange((x) => ({ ...x, notes: e.target.value }))} />
          </label>
        </div>
        <WorkoutEditor workout={draft} onChange={onChange} mode="edit" />
      </div>
    );
  }


  const repeat = async () => {
    if (active && !confirm(t('home.activeExists'))) return;
    await startWorkout({
      id: uid(),
      name: w.name,
      routineId: w.routineId,
      startedAt: Date.now(),
      exercises: w.exercises.map((e) => ({
        ...e,
        id: uid(),
        sets: e.sets.map((s) => ({ ...s, id: uid(), done: false }))
      }))
    });
    nav('/workout');
  };

  return (
    <div className="page">
      <header className="page-header sticky">
        <button className="icon-btn" onClick={() => nav(-1)} aria-label={t('back')}>
          <Icon name="chevronLeft" />
        </button>
        <h1 className="grow ellipsis">{w.name}</h1>
        <button className="icon-btn" onClick={() => setMenu(true)} aria-label="menu">
          <Icon name="more" />
        </button>
      </header>
      <p className="muted">{fmtDate(w.startedAt, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
      <div className="stat-strip">
        <div>
          <span className="muted small">{t('active.elapsed')}</span>
          <strong>{fmtDuration(workoutDurationSec(w))}</strong>
        </div>
        <div>
          <span className="muted small">{t('volume')}</span>
          <strong>{fmtWeight(workoutVolume(w))}</strong>
        </div>
        <div>
          <span className="muted small">{t('sets')}</span>
          <strong>{workoutSetCount(w)}</strong>
        </div>
      </div>
      {w.notes && <p className="card pad">{w.notes}</p>}
      {msg && <p className="card pad success">{msg}</p>}

      <div className="stack">
        {w.exercises.map((e) => {
          const ex = exMap.get(e.exerciseId);
          const kind = ex?.kind ?? 'weight_reps';
          const nums = workingNumbers(e.sets);
          const info = ss.get(e.id);
          return (
            <section
              key={e.id}
              className={`card ex-block ${info ? `in-ss ss-${info.color} ${info.first ? 'ss-first' : ''} ${info.last ? 'ss-last' : ''}` : ''}`}
            >
              {info && (
                <span className={`ss-label ss-${info.color}`}>
                  {t('superset')} {info.letter}
                </span>
              )}
              <div className="ex-block-head">
                <button className="ex-block-name link" onClick={() => ex && nav(`/exercises/${encodeURIComponent(ex.id)}`)}>
                  {exName(ex)}
                </button>
                {records.some((r) => r.exerciseId === e.exerciseId) && <Icon name="trophy" size={18} className="gold" />}
              </div>
              {e.notes && <p className="muted small">{e.notes}</p>}
              {e.sets.map((s, i) => (
                <div key={s.id} className="detail-set">
                  <span className={`set-label static type-${s.type}`}>
                    {s.type === 'warmup' ? t('set.typeShort.warmup') : nums[i]}
                    {(s.type === 'drop' || s.type === 'failure') && <sup>{t(`set.typeShort.${s.type}`)}</sup>}
                  </span>
                  <span className="grow">{fmtSet(s, kind)}</span>
                  {setRecordIds.has(s.id) && <Icon name="trophy" size={16} className="gold" />}
                </div>
              ))}
            </section>
          );
        })}
      </div>

      <ActionSheet
        open={menu}
        onClose={() => setMenu(false)}
        items={[
          { label: t('history.repeat'), icon: 'play', onClick: repeat },
          { label: t('edit'), icon: 'edit', onClick: () => setDraft(structuredClone(w)) },
          {
            label: t('summary.saveAsRoutine'),
            icon: 'copy',
            onClick: async () => {
              await db.routines.put({
                id: uid(),
                name: w.name,
                exercises: routineExercisesFromWorkout(w),
                createdAt: Date.now(),
                updatedAt: Date.now()
              });
              setMsg(t('summary.savedRoutine'));
            }
          },
          {
            label: t('delete'),
            icon: 'trash',
            danger: true,
            onClick: async () => {
              if (!confirm(t('history.deleteConfirm'))) return;
              await db.workouts.delete(w.id);
              nav('/history', { replace: true });
            }
          }
        ]}
      />
    </div>
  );
}
