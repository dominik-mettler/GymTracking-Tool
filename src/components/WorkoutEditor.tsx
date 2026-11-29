import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import type { Exercise, SetType, Workout, WorkoutExercise, WorkoutSet } from '../db/types';
import { useI18n } from '../i18n/I18n';
import { Icon } from './Icon';
import { NumField } from './Inputs';
import { ActionSheet, Sheet } from './Sheet';
import { ExercisePicker, useExerciseMap } from './ExercisePicker';
import { newSet, newWorkoutExercise } from '../lib/workout';
import { previousSets } from '../lib/stats';
import { fmtClock, parseClock, parseNum } from '../lib/format';
import { REST_OPTIONS } from '../lib/constants';

export type EditorMode = 'live' | 'edit' | 'routine';

type Update = (fn: (w: Workout) => Workout) => void;

export function WorkoutEditor({
  workout,
  onChange,
  mode,
  onSetDone
}: {
  workout: Workout;
  onChange: Update;
  mode: EditorMode;
  onSetDone?: (restSec: number) => void;
}) {
  const { t, settings } = useI18n();
  const exMap = useExerciseMap();
  const history = useLiveQuery(() => db.workouts.toArray(), []) ?? [];
  const [picker, setPicker] = useState<{ replace?: string } | null>(null);

  const updateExercise = useCallback(
    (id: string, fn: (e: WorkoutExercise) => WorkoutExercise) =>
      onChange((w) => ({ ...w, exercises: w.exercises.map((e) => (e.id === id ? fn(e) : e)) })),
    [onChange]
  );

  const addExercises = (ids: string[]) => {
    if (picker?.replace) {
      const target = picker.replace;
      onChange((w) => ({
        ...w,
        exercises: w.exercises.map((e) => (e.id === target ? { ...e, exerciseId: ids[0], sets: e.sets.map((s) => ({ ...s, done: false })) } : e))
      }));
    } else {
      onChange((w) => ({
        ...w,
        exercises: [...w.exercises, ...ids.map((id) => newWorkoutExercise(id, settings.defaultRestSec))]
      }));
    }
  };

  const move = (id: string, dir: -1 | 1) =>
    onChange((w) => {
      const i = w.exercises.findIndex((e) => e.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= w.exercises.length) return w;
      const list = [...w.exercises];
      [list[i], list[j]] = [list[j], list[i]];
      return { ...w, exercises: list };
    });

  return (
    <div className="editor">
      {workout.exercises.length === 0 && <p className="muted center pad">{mode === 'routine' ? t('routine.noExercises') : t('active.empty')}</p>}
      {workout.exercises.map((we, idx) => (
        <ExerciseBlock
          key={we.id}
          we={we}
          ex={exMap.get(we.exerciseId)}
          mode={mode}
          prev={mode === 'routine' ? [] : previousSets(we.exerciseId, history, workout.id)}
          isFirst={idx === 0}
          isLast={idx === workout.exercises.length - 1}
          onUpdate={(fn) => updateExercise(we.id, fn)}
          onRemove={() => onChange((w) => ({ ...w, exercises: w.exercises.filter((e) => e.id !== we.id) }))}
          onMove={(d) => move(we.id, d)}
          onReplace={() => setPicker({ replace: we.id })}
          onSetDone={onSetDone}
        />
      ))}
      <button className="btn secondary block" onClick={() => setPicker({})}>
        <Icon name="plus" size={20} /> {t('active.addExercise')}
      </button>
      <ExercisePicker open={!!picker} single={!!picker?.replace} onClose={() => setPicker(null)} onPick={addExercises} />
    </div>
  );
}

function ExerciseBlock({
  we,
  ex,
  mode,
  prev,
  isFirst,
  isLast,
  onUpdate,
  onRemove,
  onMove,
  onReplace,
  onSetDone
}: {
  we: WorkoutExercise;
  ex: Exercise | undefined;
  mode: EditorMode;
  prev: WorkoutSet[];
  isFirst: boolean;
  isLast: boolean;
  onUpdate: (fn: (e: WorkoutExercise) => WorkoutExercise) => void;
  onRemove: () => void;
  onMove: (d: -1 | 1) => void;
  onReplace: () => void;
  onSetDone?: (restSec: number) => void;
}) {
  const { t, exName, settings, toUnit, fromUnit, fmtWeight, fmtNumber } = useI18n();
  const [menu, setMenu] = useState(false);
  const [restSheet, setRestSheet] = useState(false);
  const [setMenuFor, setSetMenuFor] = useState<string | null>(null);
  const [showNotes, setShowNotes] = useState(!!we.notes);
  const kind = ex?.kind ?? 'weight_reps';
  const showCheck = mode !== 'routine';

  const fmtW = useCallback((v: number) => String(Math.round(v * 100) / 100), []);
  const fmtInt = useCallback((v: number) => String(v), []);
  const fmtT = useCallback((v: number) => fmtClock(v), []);

  const updateSet = (id: string, patch: Partial<WorkoutSet>) =>
    onUpdate((e) => ({ ...e, sets: e.sets.map((s) => (s.id === id ? { ...s, ...patch } : s)) }));

  const labels = useMemo(() => {
    let n = 0;
    return we.sets.map((s) => {
      if (s.type === 'warmup') return t('set.typeShort.warmup');
      n++;
      if (s.type === 'drop') return t('set.typeShort.drop');
      if (s.type === 'failure') return t('set.typeShort.failure');
      return String(n);
    });
  }, [we.sets, t]);

  const prevText = (p?: WorkoutSet) => {
    if (!p) return '–';
    switch (kind) {
      case 'weight_reps':
        return `${fmtWeight(p.weight, false)} × ${p.reps ?? 0}`;
      case 'bodyweight_reps':
        return `${p.reps ?? 0}`;
      case 'duration':
        return fmtClock(p.durationSec ?? 0);
      case 'distance_duration':
        return `${fmtNumber(p.distanceKm ?? 0, 2)} km`;
    }
  };

  const toggleDone = (s: WorkoutSet, i: number) => {
    const p = prev[i];
    const patch: Partial<WorkoutSet> = { done: !s.done };
    if (!s.done && p) {
      // fill empty fields from the previous session, like a placeholder being accepted
      if (s.weight == null && p.weight != null) patch.weight = p.weight;
      if (s.reps == null && p.reps != null) patch.reps = p.reps;
      if (s.durationSec == null && p.durationSec != null) patch.durationSec = p.durationSec;
      if (s.distanceKm == null && p.distanceKm != null) patch.distanceKm = p.distanceKm;
    }
    updateSet(s.id, patch);
    if (!s.done) onSetDone?.(we.restSec);
  };

  const head =
    kind === 'weight_reps'
      ? [settings.unit, t('reps')]
      : kind === 'bodyweight_reps'
        ? [t('reps')]
        : kind === 'duration'
          ? [t('duration')]
          : ['km', t('duration')];

  return (
    <section className="card ex-block">
      <div className="ex-block-head">
        {ex ? (
          <Link to={`/exercises/${encodeURIComponent(ex.id)}`} className="ex-block-name">
            {exName(ex)}
          </Link>
        ) : (
          <span className="ex-block-name">?</span>
        )}
        <button className="icon-btn" onClick={() => setMenu(true)} aria-label="menu">
          <Icon name="more" />
        </button>
      </div>
      {showNotes && (
        <textarea
          className="notes"
          rows={1}
          placeholder={t('active.notesPlaceholder')}
          value={we.notes ?? ''}
          onChange={(e) => onUpdate((x) => ({ ...x, notes: e.target.value }))}
        />
      )}
      {mode !== 'edit' && (
        <button className="rest-chip" onClick={() => setRestSheet(true)}>
          <Icon name="timer" size={16} /> {t('active.restTimer')}: {we.restSec ? fmtClock(we.restSec) : t('active.off')}
        </button>
      )}
      <div
        className="set-table"
        style={{ ['--cols' as string]: ['2.4rem', mode !== 'routine' ? 'minmax(0,1.3fr)' : '', ...head.map(() => 'minmax(0,1fr)'), '2.6rem'].filter(Boolean).join(' ') }}
      >
        <div className="set-row set-head">
          <span>{t('set')}</span>
          {mode !== 'routine' && <span>{t('previous')}</span>}
          {head.map((h) => (
            <span key={h}>{h}</span>
          ))}
          {showCheck && (
            <span className="center">
              <Icon name="check" size={16} />
            </span>
          )}
          {!showCheck && <span />}
        </div>
        {we.sets.map((s, i) => (
          <div key={s.id} className={`set-row ${s.done ? 'done' : ''}`}>
            <button className={`set-label type-${s.type}`} onClick={() => setSetMenuFor(s.id)}>
              {labels[i]}
            </button>
            {mode !== 'routine' && <span className="prev">{prevText(prev[i])}</span>}
            {kind === 'weight_reps' && (
              <>
                <NumField
                  value={s.weight == null ? undefined : toUnit(s.weight)}
                  onChange={(v) => updateSet(s.id, { weight: v == null ? undefined : fromUnit(v) })}
                  parse={parseNum}
                  format={fmtW}
                  placeholder={prev[i]?.weight != null ? fmtW(toUnit(prev[i].weight!)) : ''}
                  ariaLabel={t('weight')}
                />
                <NumField
                  value={s.reps}
                  onChange={(v) => updateSet(s.id, { reps: v == null ? undefined : Math.round(v) })}
                  parse={parseNum}
                  format={fmtInt}
                  inputMode="numeric"
                  placeholder={prev[i]?.reps != null ? String(prev[i].reps) : ''}
                  ariaLabel={t('reps')}
                />
              </>
            )}
            {kind === 'bodyweight_reps' && (
              <NumField
                value={s.reps}
                onChange={(v) => updateSet(s.id, { reps: v == null ? undefined : Math.round(v) })}
                parse={parseNum}
                format={fmtInt}
                inputMode="numeric"
                placeholder={prev[i]?.reps != null ? String(prev[i].reps) : ''}
                ariaLabel={t('reps')}
              />
            )}
            {kind === 'distance_duration' && (
              <NumField
                value={s.distanceKm}
                onChange={(v) => updateSet(s.id, { distanceKm: v })}
                parse={parseNum}
                format={fmtW}
                placeholder={prev[i]?.distanceKm != null ? fmtW(prev[i].distanceKm!) : ''}
                ariaLabel={t('distance')}
              />
            )}
            {(kind === 'duration' || kind === 'distance_duration') && (
              <NumField
                value={s.durationSec}
                onChange={(v) => updateSet(s.id, { durationSec: v })}
                parse={parseClock}
                format={fmtT}
                inputMode="numeric"
                placeholder={prev[i]?.durationSec != null ? fmtClock(prev[i].durationSec!) : '0:00'}
                ariaLabel={t('duration')}
              />
            )}
            {showCheck ? (
              <button className={`check-btn ${s.done ? 'on' : ''}`} onClick={() => toggleDone(s, i)} aria-label={t('done')}>
                <Icon name="check" size={18} />
              </button>
            ) : (
              <button className="icon-btn small" onClick={() => onUpdate((e) => ({ ...e, sets: e.sets.filter((x) => x.id !== s.id) }))} aria-label={t('set.removeSet')}>
                <Icon name="x" size={16} />
              </button>
            )}
          </div>
        ))}
      </div>
      <button
        className="btn ghost block small"
        onClick={() =>
          onUpdate((e) => {
            const last = e.sets[e.sets.length - 1];
            const s = newSet(last);
            if (mode === 'edit') s.done = true;
            return { ...e, sets: [...e.sets, s] };
          })
        }
      >
        <Icon name="plus" size={18} /> {t('active.addSet')}
      </button>

      <ActionSheet
        open={menu}
        onClose={() => setMenu(false)}
        title={ex ? exName(ex) : undefined}
        items={[
          { label: t('notes'), icon: 'note', onClick: () => setShowNotes(true) },
          { label: t('active.replaceExercise'), icon: 'swap', onClick: onReplace },
          ...(!isFirst ? [{ label: t('active.moveUp'), icon: 'up' as const, onClick: () => onMove(-1) }] : []),
          ...(!isLast ? [{ label: t('active.moveDown'), icon: 'down' as const, onClick: () => onMove(1) }] : []),
          { label: t('active.removeExercise'), icon: 'trash', danger: true, onClick: onRemove }
        ]}
      />
      <ActionSheet
        open={!!setMenuFor}
        onClose={() => setSetMenuFor(null)}
        title={t('set')}
        items={[
          ...(['normal', 'warmup', 'drop', 'failure'] as SetType[]).map((ty) => ({
            label: t(`set.${ty}`),
            onClick: () => setMenuFor && updateSet(setMenuFor, { type: ty })
          })),
          {
            label: t('set.removeSet'),
            icon: 'trash' as const,
            danger: true,
            onClick: () => setMenuFor && onUpdate((e) => ({ ...e, sets: e.sets.filter((x) => x.id !== setMenuFor) }))
          }
        ]}
      />
      <Sheet open={restSheet} onClose={() => setRestSheet(false)} title={t('active.restTimer')}>
        <div className="rest-grid">
          {REST_OPTIONS.map((sec) => (
            <button
              key={sec}
              className={`chip big ${we.restSec === sec ? 'active' : ''}`}
              onClick={() => {
                onUpdate((e) => ({ ...e, restSec: sec }));
                setRestSheet(false);
              }}
            >
              {sec ? fmtClock(sec) : t('active.off')}
            </button>
          ))}
        </div>
      </Sheet>
    </section>
  );
}
