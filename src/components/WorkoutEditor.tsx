import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, uid } from '../db/db';
import type { Exercise, SetType, Workout, WorkoutExercise, WorkoutSet } from '../db/types';
import { useI18n } from '../i18n/I18n';
import { Icon } from './Icon';
import { NumField } from './Inputs';
import { ActionSheet, Sheet } from './Sheet';
import { ExercisePicker, useExerciseMap } from './ExercisePicker';
import { VariantSheet } from './VariantSheet';
import { MOVEMENT_MAP } from '../db/movements';
import { newSet, newWorkoutExercise, normalizeSupersets } from '../lib/workout';
import { findSetRecords, previousSets, workingNumbers } from '../lib/stats';
import { fmtClock, parseClock, parseNum } from '../lib/format';
import { REST_OPTIONS } from '../lib/constants';

export type EditorMode = 'live' | 'edit' | 'routine';

type Update = (fn: (w: Workout) => Workout) => void;

export interface SupersetInfo {
  letter: string;
  color: number;
  first: boolean;
  last: boolean;
}

/** Letter/colour/position of each exercise that is part of a superset, keyed by workout-exercise id. */
export function supersetInfo(exercises: { id: string; supersetId?: string }[]): Map<string, SupersetInfo> {
  const letters = new Map<string, number>();
  const out = new Map<string, SupersetInfo>();
  exercises.forEach((e, i) => {
    if (!e.supersetId) return;
    if (!letters.has(e.supersetId)) letters.set(e.supersetId, letters.size);
    const n = letters.get(e.supersetId)!;
    out.set(e.id, {
      letter: String.fromCharCode(65 + (n % 26)),
      color: n % 4,
      first: exercises[i - 1]?.supersetId !== e.supersetId,
      last: exercises[i + 1]?.supersetId !== e.supersetId
    });
  });
  return out;
}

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
  const { t, settings, exName } = useI18n();
  const exMap = useExerciseMap();
  const history = useLiveQuery(() => db.workouts.toArray(), []) ?? [];
  const [picker, setPicker] = useState<{ replace?: string } | null>(null);
  const [ssFor, setSsFor] = useState<string | null>(null);

  const ss = useMemo(() => supersetInfo(workout.exercises), [workout.exercises]);
  // Set-number records (live + edit): which completed sets beat the same set number in earlier workouts.
  const recordIds = useMemo(() => {
    if (mode === 'routine') return new Set<string>();
    return new Set(findSetRecords(workout, history, (id) => exMap.get(id)?.kind).map((r) => r.setId));
  }, [mode, workout, history, exMap]);

  const setList = (fn: (list: WorkoutExercise[]) => WorkoutExercise[]) =>
    onChange((w) => ({ ...w, exercises: normalizeSupersets(fn(w.exercises)) }));

  /** Merge a's group and b's group into one superset, placed where the first member was (a's group first). */
  const linkSuperset = (aId: string, bId: string) =>
    setList((list) => {
      const groupOf = (id: string) => {
        const e = list.find((x) => x.id === id);
        if (!e) return [];
        return e.supersetId ? list.filter((x) => x.supersetId === e.supersetId) : [e];
      };
      const group = `ss-${uid()}`;
      const members = [...groupOf(aId), ...groupOf(bId)].map((e) => ({ ...e, supersetId: group }));
      const ids = new Set(members.map((m) => m.id));
      const firstIdx = list.findIndex((e) => ids.has(e.id));
      const rest = list.filter((e) => !ids.has(e.id));
      rest.splice(firstIdx, 0, ...members);
      return rest;
    });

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
    setList((exs) => {
      const i = exs.findIndex((e) => e.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= exs.length) return exs;
      const list = [...exs];
      [list[i], list[j]] = [list[j], list[i]];
      return list;
    });

  const ssSource = workout.exercises.find((e) => e.id === ssFor);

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
          superset={ss.get(we.id)}
          recordIds={recordIds}
          canSuperset={workout.exercises.length > 1}
          onSuperset={() => setSsFor(we.id)}
          onUnlinkSuperset={() => setList((list) => list.map((e) => (e.id === we.id ? { ...e, supersetId: undefined } : e)))}
          isFirst={idx === 0}
          isLast={idx === workout.exercises.length - 1}
          onUpdate={(fn) => updateExercise(we.id, fn)}
          onRemove={() => setList((list) => list.filter((e) => e.id !== we.id))}
          onMove={(d) => move(we.id, d)}
          onReplace={() => setPicker({ replace: we.id })}
          onSetDone={onSetDone}
        />
      ))}
      {workout.exercises.length > 0 && <p className="muted small hint">{t('set.hint')}</p>}
      <button className="btn secondary block" onClick={() => setPicker({})}>
        <Icon name="plus" size={20} /> {t('active.addExercise')}
      </button>
      <ExercisePicker open={!!picker} single={!!picker?.replace} onClose={() => setPicker(null)} onPick={addExercises} />
      <Sheet open={!!ssSource} onClose={() => setSsFor(null)} title={`${t('superset.pick')}: ${exName(exMap.get(ssSource?.exerciseId ?? ''))}`}>
        <div className="action-list">
          {workout.exercises
            .filter((e) => e.id !== ssFor && (!ssSource?.supersetId || e.supersetId !== ssSource.supersetId))
            .map((e) => {
              const info = ss.get(e.id);
              return (
                <button
                  key={e.id}
                  className="action-item"
                  onClick={() => {
                    if (ssFor) linkSuperset(ssFor, e.id);
                    setSsFor(null);
                  }}
                >
                  {info && <span className={`ss-tag ss-${info.color}`}>{info.letter}</span>}
                  <span>{exName(exMap.get(e.exerciseId))}</span>
                </button>
              );
            })}
        </div>
      </Sheet>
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
  onSetDone,
  superset,
  recordIds,
  canSuperset,
  onSuperset,
  onUnlinkSuperset
}: {
  we: WorkoutExercise;
  ex: Exercise | undefined;
  mode: EditorMode;
  prev: WorkoutSet[];
  superset?: SupersetInfo;
  recordIds: Set<string>;
  canSuperset: boolean;
  onSuperset: () => void;
  onUnlinkSuperset: () => void;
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
  const [variantOpen, setVariantOpen] = useState(false);
  const movement = ex?.movementId ? (MOVEMENT_MAP.get(ex.movementId) ?? null) : null;
  const kind = ex?.kind ?? 'weight_reps';
  const showCheck = mode !== 'routine';

  const fmtW = useCallback((v: number) => String(Math.round(v * 100) / 100), []);
  const fmtInt = useCallback((v: number) => String(v), []);
  const fmtT = useCallback((v: number) => fmtClock(v), []);

  const updateSet = (id: string, patch: Partial<WorkoutSet>) =>
    onUpdate((e) => ({ ...e, sets: e.sets.map((s) => (s.id === id ? { ...s, ...patch } : s)) }));

  const nums = useMemo(() => workingNumbers(we.sets), [we.sets]);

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
    // In a superset the rest timer only starts after the last exercise of the round.
    if (!s.done && (!superset || superset.last)) onSetDone?.(we.restSec);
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
    <section
      className={`card ex-block ${superset ? `in-ss ss-${superset.color} ${superset.first ? 'ss-first' : ''} ${superset.last ? 'ss-last' : ''}` : ''}`}
    >
      {superset && (
        <span className={`ss-label ss-${superset.color}`}>
          {t('superset')} {superset.letter}
        </span>
      )}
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
      {(mode !== 'edit' || we.target) && (
        <div className="chip-row">
          {mode !== 'edit' && (
            <button className="rest-chip" onClick={() => setRestSheet(true)}>
              <Icon name="timer" size={16} /> {we.restSec ? fmtClock(we.restSec) : t('active.off')}
            </button>
          )}
          {we.target && (
            <span className="target-chip">
              <Icon name="trophy" size={14} /> {we.target}
            </span>
          )}
        </div>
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
            <button className={`set-label type-${s.type}`} onClick={() => setSetMenuFor(s.id)} aria-label={t('set.typeTitle')}>
              {s.type === 'warmup' ? t('set.typeShort.warmup') : nums[i]}
              {(s.type === 'drop' || s.type === 'failure') && <sup>{t(`set.typeShort.${s.type}`)}</sup>}
              {s.done && recordIds.has(s.id) && (
                <span className="set-pr" title={t('set.recordTip')}>
                  <Icon name="trophy" size={12} />
                </span>
              )}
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
          ...(movement ? [{ label: t('variant.change'), icon: 'edit' as const, onClick: () => setVariantOpen(true) }] : []),
          { label: t('active.replaceExercise'), icon: 'swap', onClick: onReplace },
          ...(canSuperset ? [{ label: t('superset.with'), icon: 'link' as const, onClick: onSuperset }] : []),
          ...(superset ? [{ label: t('superset.remove'), icon: 'unlink' as const, onClick: onUnlinkSuperset }] : []),
          ...(!isFirst ? [{ label: t('active.moveUp'), icon: 'up' as const, onClick: () => onMove(-1) }] : []),
          ...(!isLast ? [{ label: t('active.moveDown'), icon: 'down' as const, onClick: () => onMove(1) }] : []),
          { label: t('active.removeExercise'), icon: 'trash', danger: true, onClick: onRemove }
        ]}
      />
      <ActionSheet
        open={!!setMenuFor}
        onClose={() => setSetMenuFor(null)}
        title={t('set.typeTitle')}
        items={[
          ...(['normal', 'warmup', 'drop', 'failure'] as SetType[]).map((ty) => ({
            label: ty === 'warmup' ? `${t('set.warmup')} – ${t('set.warmupDesc')}` : t(`set.${ty}`),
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
      <VariantSheet
        movement={movement}
        initial={ex?.variant}
        open={variantOpen}
        onClose={() => setVariantOpen(false)}
        onConfirm={(id) => onUpdate((e) => ({ ...e, exerciseId: id }))}
        confirmLabel={t('variant.apply')}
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
