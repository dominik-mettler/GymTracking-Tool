import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, getExercise } from '../db/db';
import { MOVEMENT_MAP } from '../db/movements';
import { useI18n } from '../i18n/I18n';
import { Icon } from '../components/Icon';
import { Segmented } from '../components/Inputs';
import { LineChart } from '../components/Charts';
import { ExerciseForm } from '../components/ExerciseForm';
import { bestByNumber, bestOf, exerciseHistory, recordTypesFor, workingNumbers, type SessionStats } from '../lib/stats';
import { fmtClock } from '../lib/format';
import { RANGES, rangeStart, useRange } from '../lib/range';
import { RECORD_LABEL, useFmtRecord } from './Summary';
import type { StringKey } from '../i18n/strings';

type Metric = 'bestE1rm' | 'maxWeight' | 'volume' | 'maxReps' | 'maxDuration' | 'maxDistance';

const METRIC_LABEL: Record<Metric, StringKey> = {
  bestE1rm: 'exercises.chart.e1rm',
  maxWeight: 'exercises.chart.maxWeight',
  volume: 'exercises.chart.volume',
  maxReps: 'exercises.chart.reps',
  maxDuration: 'exercises.chart.duration',
  maxDistance: 'exercises.chart.distance'
};

export function ExerciseDetailPage() {
  const { id: rawId } = useParams();
  const id = decodeURIComponent(rawId ?? '');
  const nav = useNavigate();
  const { t, exName, fmtDate, toUnit, fmtNumber, settings, fmtSet, lang } = useI18n();
  const ex = useLiveQuery(async () => (await getExercise(id)) ?? null, [id]);
  const workouts = useLiveQuery(() => db.workouts.toArray(), []);
  const fmtRecord = useFmtRecord();
  const [tab, setTab] = useState<'charts' | 'records' | 'history'>('charts');
  const [editing, setEditing] = useState(false);
  const [range, setRange] = useRange('exercise', 'all');

  const kind = ex?.kind ?? 'weight_reps';
  const metrics: Metric[] =
    kind === 'weight_reps'
      ? ['bestE1rm', 'maxWeight', 'volume']
      : kind === 'bodyweight_reps'
        ? ['maxReps']
        : kind === 'duration'
          ? ['maxDuration']
          : ['maxDistance', 'maxDuration'];
  const [metric, setMetric] = useState<Metric | null>(null);
  const m = metric && metrics.includes(metric) ? metric : metrics[0];

  const history = useMemo<SessionStats[]>(() => (workouts ? exerciseHistory(id, workouts) : []), [id, workouts]);
  const bySet = useMemo(() => (workouts ? [...bestByNumber(id, workouts, kind).entries()].sort((a, b) => a[0] - b[0]) : []), [id, workouts, kind]);

  if (ex === undefined || !workouts) return null;
  if (!ex) return <p className="page muted">{t('exercises.none')}</p>;

  const isWeight = m === 'bestE1rm' || m === 'maxWeight' || m === 'volume';
  const from = rangeStart(range, history[0]?.date);
  const points = history
    .filter((h) => h.date >= from)
    .map((h) => ({ x: h.date, y: isWeight ? toUnit(h[m]) : h[m] }))
    .filter((p) => p.y > 0);
  const fmtY = (y: number) => {
    if (isWeight) return `${fmtNumber(y)} ${settings.unit}`;
    if (m === 'maxDuration') return fmtClock(y);
    if (m === 'maxDistance') return `${fmtNumber(y, 2)} km`;
    return String(Math.round(y));
  };

  return (
    <div className="page">
      <header className="page-header sticky">
        <button className="icon-btn" onClick={() => nav(-1)} aria-label={t('back')}>
          <Icon name="chevronLeft" />
        </button>
        <h1 className="grow ellipsis">{exName(ex)}</h1>
        {!ex.builtin && (
          <button className="icon-btn" onClick={() => setEditing(true)} aria-label={t('edit')}>
            <Icon name="edit" />
          </button>
        )}
      </header>
      <p className="muted">
        {t(`muscle.${ex.muscle}`)}
        {ex.secondary?.length ? ` (+ ${ex.secondary.map((s) => t(`muscle.${s}`)).join(', ')})` : ''} · {t(`equipment.${ex.equipment}`)} ·{' '}
        {t(`kind.${ex.kind}`)}
      </p>

      {ex.movementId && MOVEMENT_MAP.has(ex.movementId) && (
        <Link to={`/movement/${ex.movementId}`} className="card list-row">
          <Icon name="list" size={18} />
          <span className="grow">{t('movement.allVariantsOf', { name: MOVEMENT_MAP.get(ex.movementId)!.name[lang] })}</span>
          <Icon name="chevronRight" size={18} className="muted" />
        </Link>
      )}

      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { value: 'charts', label: t('exercises.charts') },
          { value: 'records', label: t('exercises.records') },
          { value: 'history', label: t('exercises.history') }
        ]}
      />

      {!history.length && <p className="muted card pad">{t('exercises.noHistory')}</p>}

      {!!history.length && tab === 'charts' && (
        <div className="card pad">
          {metrics.length > 1 && (
            <div className="chips">
              {metrics.map((mm) => (
                <button key={mm} className={`chip ${m === mm ? 'active' : ''}`} onClick={() => setMetric(mm)}>
                  {t(METRIC_LABEL[mm])}
                </button>
              ))}
            </div>
          )}
          <div className="chips range-chips">
            {RANGES.map((r) => (
              <button key={r} className={`chip small ${range === r ? 'active' : ''}`} onClick={() => setRange(r)}>
                {t(`range.${r}`)}
              </button>
            ))}
          </div>
          <LineChart points={points} fmtX={(x) => fmtDate(x, { day: 'numeric', month: 'short', year: '2-digit' })} fmtY={fmtY} emptyText={t('noData')} />
        </div>
      )}

      {!!history.length && tab === 'records' && (
        <div className="card list">
          {recordTypesFor(kind).map((rt) => {
            const b = bestOf(history, rt);
            return (
              <div className="list-row" key={rt}>
                <Icon name="trophy" size={18} className="gold" />
                <div className="grow">
                  <div>{t(RECORD_LABEL[rt])}</div>
                  {b.date && <div className="muted small">{fmtDate(b.date)}</div>}
                </div>
                <strong>{fmtRecord(rt, b.value)}</strong>
              </div>
            );
          })}
          <div className="list-row">
            <Icon name="history" size={18} />
            <div className="grow">{t('exercises.timesDone')}</div>
            <strong>{history.length}</strong>
          </div>
        </div>
      )}

      {!!history.length && tab === 'records' && bySet.length > 0 && (
        <>
          <h2 className="section-title">{t('exercises.bestBySet')}</h2>
          <div className="card list">
            {bySet.map(([n, b]) => (
              <Link to={`/history/${b.workoutId}`} className="list-row" key={n}>
                <span className="set-label static">{n}</span>
                <div className="grow">
                  <div>{fmtSet(b.set, kind)}</div>
                  <div className="muted small">{fmtDate(b.date)}</div>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}

      {!!history.length && tab === 'history' && (
        <div className="stack">
          {[...history].reverse().map((h) => (
            <Link to={`/history/${h.workoutId}`} key={h.workoutId} className="card pad history-item">
              <div className="muted small">{fmtDate(h.date)}</div>
              {(() => {
                const sets = h.sets.filter((s) => s.done);
                const nums = workingNumbers(sets);
                return sets.map((s, i) => (
                  <div key={s.id} className="detail-set">
                    <span className={`set-label static type-${s.type}`}>
                      {s.type === 'warmup' ? t('set.typeShort.warmup') : nums[i]}
                      {(s.type === 'drop' || s.type === 'failure') && <sup>{t(`set.typeShort.${s.type}`)}</sup>}
                    </span>
                    <span>{fmtSet(s, kind)}</span>
                  </div>
                ));
              })()}
            </Link>
          ))}
        </div>
      )}

      {!ex.builtin && (
        <button
          className="btn danger-ghost block"
          onClick={async () => {
            if (!confirm(t('exercises.deleteConfirm'))) return;
            await db.transaction('rw', db.exercises, db.routines, async () => {
              // soft-delete so past workouts can still show the name
              await db.exercises.update(ex.id, { hidden: true });
              const rs = await db.routines.toArray();
              for (const r of rs)
                if (r.exercises.some((e) => e.exerciseId === ex.id))
                  await db.routines.put({ ...r, exercises: r.exercises.filter((e) => e.exerciseId !== ex.id) });
            });
            nav('/exercises', { replace: true });
          }}
        >
          {t('delete')}
        </button>
      )}
      <ExerciseForm open={editing} onClose={() => setEditing(false)} existing={ex} />
    </div>
  );
}
