import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, uid } from '../db/db';
import type { BodyEntry, MuscleGroup } from '../db/types';
import { useI18n } from '../i18n/I18n';
import { BarChart, HBars, LineChart } from '../components/Charts';
import { Segmented, NumField } from '../components/Inputs';
import { Sheet } from '../components/Sheet';
import { Icon } from '../components/Icon';
import { useExerciseMap } from '../components/ExercisePicker';
import { counts, workoutDurationSec, workoutVolume } from '../lib/stats';
import { fmtDuration, parseNum, startOfWeek } from '../lib/format';
import { RANGES, bucketUnit, makeBuckets, rangeStart, useRange } from '../lib/range';
import type { StringKey } from '../i18n/strings';

type WeekMetric = 'count' | 'volume' | 'duration';
type BodyField = 'weight' | 'bodyFat' | 'waist' | 'chest' | 'arms' | 'thighs';
const BODY_FIELDS: { key: BodyField; label: StringKey; unit: string }[] = [
  { key: 'weight', label: 'progress.bodyWeight', unit: 'weight' },
  { key: 'bodyFat', label: 'progress.bodyFat', unit: '%' },
  { key: 'waist', label: 'progress.waist', unit: 'cm' },
  { key: 'chest', label: 'progress.chest', unit: 'cm' },
  { key: 'arms', label: 'progress.arms', unit: 'cm' },
  { key: 'thighs', label: 'progress.thighs', unit: 'cm' }
];

export function ProgressPage() {
  const { t, fmtWeight, fmtDate, fmtNumber, toUnit, settings } = useI18n();
  const workouts = useLiveQuery(() => db.workouts.toArray(), []) ?? [];
  const body = useLiveQuery(() => db.body.orderBy('date').toArray(), []) ?? [];
  const exMap = useExerciseMap();
  const [weekMetric, setWeekMetric] = useState<WeekMetric>('count');
  const [bodyField, setBodyField] = useState<BodyField>('weight');
  const [entry, setEntry] = useState<BodyEntry | null>(null);
  const [range, setRange] = useRange('progress');

  const earliest = useMemo(() => {
    const ts = [...workouts.map((w) => w.startedAt), ...body.map((b) => b.date)];
    return ts.length ? Math.min(...ts) : undefined;
  }, [workouts, body]);
  const from = rangeStart(range, earliest);
  const inRange = useMemo(() => workouts.filter((w) => w.startedAt >= from), [workouts, from]);
  const unit = bucketUnit(range);

  const buckets = useMemo(() => {
    const arr = makeBuckets(range, earliest).map((b) => ({ ...b, count: 0, volume: 0, duration: 0 }));
    for (const w of inRange) {
      const b = arr.find((x) => w.startedAt >= x.start && w.startedAt < x.end);
      if (!b) continue;
      b.count++;
      b.volume += workoutVolume(w);
      b.duration += workoutDurationSec(w);
    }
    return arr;
  }, [inRange, range, earliest]);

  const totals = useMemo(() => {
    let volume = 0;
    let time = 0;
    let sets = 0;
    for (const w of inRange) {
      volume += workoutVolume(w);
      time += workoutDurationSec(w);
      for (const e of w.exercises) sets += e.sets.filter(counts).length;
    }
    const weeksInRange = Math.max(1, (Date.now() - from) / (7 * 24 * 3600 * 1000));
    // consecutive weeks (ending this or last week) with at least one workout
    const weekSet = new Set(workouts.map((w) => startOfWeek(w.startedAt)));
    let streak = 0;
    let cursor = startOfWeek(Date.now());
    if (!weekSet.has(cursor)) cursor = startOfWeek(cursor - 3 * 24 * 3600 * 1000);
    while (weekSet.has(cursor)) {
      streak++;
      cursor = startOfWeek(cursor - 3 * 24 * 3600 * 1000);
    }
    return { volume, time, sets, streak, perWeek: inRange.length / weeksInRange };
  }, [workouts, inRange, from]);

  const muscleSplit = useMemo(() => {
    const m = new Map<MuscleGroup, number>();
    for (const w of inRange) {
      for (const e of w.exercises) {
        const ex = exMap.get(e.exerciseId);
        if (!ex) continue;
        const n = e.sets.filter(counts).length;
        if (n) m.set(ex.muscle, (m.get(ex.muscle) ?? 0) + n);
      }
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ label: t(`muscle.${k}`), value: v }));
  }, [inRange, exMap, t]);

  const bucketLabel = (ts: number) =>
    unit === 'week' ? fmtDate(ts, { day: 'numeric', month: 'numeric' }) : fmtDate(ts, { month: 'short', year: '2-digit' });
  const bars = buckets.map((w) => ({
    label: bucketLabel(w.start),
    value: weekMetric === 'count' ? w.count : weekMetric === 'volume' ? toUnit(w.volume) : w.duration / 60
  }));
  const fmtBar = (v: number) =>
    weekMetric === 'count' ? t('home.workoutsThisWeek', { n: v }) : weekMetric === 'volume' ? `${fmtNumber(v, 0)} ${settings.unit}` : fmtDuration(v * 60);

  const field = BODY_FIELDS.find((f) => f.key === bodyField)!;
  const bodyPoints = body
    .filter((b) => b[bodyField] != null && b.date >= from)
    .map((b) => ({ x: b.date, y: bodyField === 'weight' ? toUnit(b[bodyField]!) : b[bodyField]! }));
  const unitLabel = (u: string) => (u === 'weight' ? settings.unit : u);

  return (
    <div className="page">
      <header className="page-header">
        <h1>{t('progress.title')}</h1>
      </header>

      <Segmented value={range} onChange={setRange} options={RANGES.map((r) => ({ value: r, label: t(`range.${r}`) }))} />

      <div className="stat-grid">
        <div className="card stat">
          <span className="muted small">{t('progress.totalWorkouts')}</span>
          <strong>{inRange.length}</strong>
        </div>
        <div className="card stat">
          <span className="muted small">{t('progress.perWeek')}</span>
          <strong>{fmtNumber(totals.perWeek, 1)}</strong>
        </div>
        <div className="card stat">
          <span className="muted small">{t('sets')}</span>
          <strong>{totals.sets}</strong>
        </div>
        <div className="card stat">
          <span className="muted small">{t('progress.streak')}</span>
          <strong>{totals.streak}</strong>
        </div>
        <div className="card stat">
          <span className="muted small">{t('progress.totalVolume')}</span>
          <strong>{fmtWeight(totals.volume)}</strong>
        </div>
        <div className="card stat">
          <span className="muted small">{t('progress.totalTime')}</span>
          <strong>{fmtDuration(totals.time)}</strong>
        </div>
      </div>

      <section className="card pad">
        <Segmented
          value={weekMetric}
          onChange={setWeekMetric}
          options={[
            { value: 'count', label: t('progress.totalWorkouts') },
            { value: 'volume', label: t('volume') },
            { value: 'duration', label: t('duration') }
          ]}
        />
        <h3 className="chart-title">
          {unit === 'week'
            ? t(weekMetric === 'count' ? 'progress.workoutsPerWeek' : weekMetric === 'volume' ? 'progress.volumePerWeek' : 'progress.durationPerWeek')
            : t(weekMetric === 'count' ? 'progress.workoutsPerMonth' : weekMetric === 'volume' ? 'progress.volumePerMonth' : 'progress.durationPerMonth')}
        </h3>
        <BarChart bars={bars} fmtY={fmtBar} emptyText={t('noData')} />
      </section>

      <section className="card pad">
        <h3 className="chart-title">{t('progress.muscleSplit')}</h3>
        {muscleSplit.length ? <HBars rows={muscleSplit} fmt={(v) => String(v)} /> : <p className="muted">{t('noData')}</p>}
      </section>

      <div className="section-row">
        <h2 className="section-title">{t('progress.body')}</h2>
        <button className="btn ghost small" onClick={() => setEntry({ id: uid(), date: Date.now() })}>
          <Icon name="plus" size={18} /> {t('progress.addEntry')}
        </button>
      </div>
      <section className="card pad">
        <div className="chips">
          {BODY_FIELDS.map((f) => (
            <button key={f.key} className={`chip ${bodyField === f.key ? 'active' : ''}`} onClick={() => setBodyField(f.key)}>
              {t(f.label)}
            </button>
          ))}
        </div>
        <LineChart
          points={bodyPoints}
          fmtX={(x) => fmtDate(x, { day: 'numeric', month: 'short', year: '2-digit' })}
          fmtY={(y) => `${fmtNumber(y)} ${unitLabel(field.unit)}`}
          emptyText={t('progress.noBody')}
        />
      </section>
      {!!body.length && (
        <>
          <h2 className="section-title">{t('progress.entries')}</h2>
          <div className="card list">
            {[...body].reverse().map((b) => (
              <button className="list-row" key={b.id} onClick={() => setEntry(b)}>
                <div className="grow">
                  <div>{fmtDate(b.date)}</div>
                  <div className="muted small">
                    {BODY_FIELDS.filter((f) => b[f.key] != null)
                      .map((f) => `${t(f.label)}: ${f.key === 'weight' ? fmtWeight(b.weight) : `${fmtNumber(b[f.key]!)} ${f.unit}`}`)
                      .join(' · ')}
                  </div>
                </div>
                <Icon name="chevronRight" size={18} className="muted" />
              </button>
            ))}
          </div>
        </>
      )}
      <BodyEntrySheet entry={entry} onClose={() => setEntry(null)} />
    </div>
  );
}

function toDateInput(ts: number) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function BodyEntrySheet({ entry, onClose }: { entry: BodyEntry | null; onClose: () => void }) {
  const { t, toUnit, fromUnit, settings } = useI18n();
  const [draft, setDraft] = useState<BodyEntry | null>(null);
  const [lastId, setLastId] = useState<string | null>(null);
  if (entry && entry.id !== lastId) {
    setLastId(entry.id);
    setDraft(entry);
  }
  if (!entry && lastId) {
    setLastId(null);
    setDraft(null);
  }
  const fmt = (v: number) => String(Math.round(v * 10) / 10);

  return (
    <Sheet
      open={!!entry && !!draft}
      onClose={onClose}
      title={t('progress.addEntry')}
      footer={
        <div className="row-gap">
          {entry && (
            <button
              className="btn danger-ghost"
              onClick={async () => {
                await db.body.delete(entry.id);
                onClose();
              }}
            >
              {t('delete')}
            </button>
          )}
          <button
            className="btn primary grow"
            onClick={async () => {
              if (draft) await db.body.put(draft);
              onClose();
            }}
          >
            {t('save')}
          </button>
        </div>
      }
    >
      {draft && (
        <div className="form">
          <label className="field">
            <span>{t('history.date')}</span>
            <input
              type="date"
              value={toDateInput(draft.date)}
              onChange={(e) => {
                const [y, m, d] = e.target.value.split('-').map(Number);
                if (y) setDraft({ ...draft, date: new Date(y, m - 1, d, 12).getTime() });
              }}
            />
          </label>
          {BODY_FIELDS.map((f) => (
            <label className="field" key={f.key}>
              <span>
                {t(f.label)} ({f.unit === 'weight' ? settings.unit : f.unit})
              </span>
              <NumField
                value={draft[f.key] == null ? undefined : f.key === 'weight' ? toUnit(draft[f.key]!) : draft[f.key]}
                onChange={(v) => setDraft((d) => (d ? { ...d, [f.key]: v == null ? undefined : f.key === 'weight' ? fromUnit(v) : v } : d))}
                parse={parseNum}
                format={fmt}
              />
            </label>
          ))}
        </div>
      )}
    </Sheet>
  );
}
