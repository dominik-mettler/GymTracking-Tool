import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import type { Exercise, MuscleGroup } from '../db/types';
import { useI18n } from '../i18n/I18n';
import { Sheet } from './Sheet';
import { Icon } from './Icon';
import { ExerciseForm } from './ExerciseForm';
import { MUSCLES } from '../lib/constants';

export function useExercises(): Exercise[] | undefined {
  return useLiveQuery(() => db.exercises.toArray(), []);
}

export function useExerciseMap(): Map<string, Exercise> {
  const list = useExercises();
  return useMemo(() => new Map((list ?? []).map((e) => [e.id, e])), [list]);
}

export function filterExercises(
  list: Exercise[],
  q: string,
  muscle: MuscleGroup | 'all',
  exName: (e: Exercise) => string
): Exercise[] {
  const needle = q.trim().toLowerCase();
  return list
    .filter((e) => !e.hidden)
    .filter((e) => muscle === 'all' || e.muscle === muscle || e.secondary?.includes(muscle))
    .filter((e) => {
      if (!needle) return true;
      return exName(e).toLowerCase().includes(needle) || e.name.toLowerCase().includes(needle);
    })
    .sort((a, b) => {
      // primary muscle matches first, then alphabetical
      if (muscle !== 'all' && (a.muscle === muscle) !== (b.muscle === muscle)) return a.muscle === muscle ? -1 : 1;
      return exName(a).localeCompare(exName(b));
    });
}

/** Multi-select picker for adding exercises to a workout/routine. With `single`, picks one and closes. */
export function ExercisePicker({
  open,
  onClose,
  onPick,
  single
}: {
  open: boolean;
  onClose: () => void;
  onPick: (ids: string[]) => void;
  single?: boolean;
}) {
  const { t, exName } = useI18n();
  const all = useExercises() ?? [];
  const [q, setQ] = useState('');
  const [muscle, setMuscle] = useState<MuscleGroup | 'all'>('all');
  const [selected, setSelected] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);

  const list = useMemo(() => filterExercises(all, q, muscle, exName), [all, q, muscle, exName]);

  const close = () => {
    setSelected([]);
    setQ('');
    onClose();
  };

  const toggle = (id: string) => {
    if (single) {
      onPick([id]);
      close();
      return;
    }
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  };

  return (
    <>
      <Sheet
        open={open && !creating}
        onClose={close}
        tall
        title={t('exercises.select')}
        footer={
          !single && (
            <button
              className="btn primary block"
              disabled={!selected.length}
              onClick={() => {
                onPick(selected);
                close();
              }}
            >
              {t('exercises.addN', { n: selected.length || '' }).trim()}
            </button>
          )
        }
      >
        <div className="picker-controls">
          <div className="search">
            <Icon name="search" size={18} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search')} />
          </div>
          <div className="chips">
            {(['all', ...MUSCLES] as const).map((m) => (
              <button key={m} className={`chip ${muscle === m ? 'active' : ''}`} onClick={() => setMuscle(m)}>
                {m === 'all' ? t('all') : t(`muscle.${m}`)}
              </button>
            ))}
          </div>
          <button className="btn ghost small" onClick={() => setCreating(true)}>
            <Icon name="plus" size={18} /> {t('exercises.new')}
          </button>
        </div>
        <div className="ex-list">
          {list.map((e) => {
            const idx = selected.indexOf(e.id);
            return (
              <button key={e.id} className={`ex-row ${idx >= 0 ? 'selected' : ''}`} onClick={() => toggle(e.id)}>
                <div className="ex-avatar">{exName(e).slice(0, 1)}</div>
                <div className="ex-row-text">
                  <div className="ex-row-name">{exName(e)}</div>
                  <div className="ex-row-sub">
                    {t(`muscle.${e.muscle}`)} · {t(`equipment.${e.equipment}`)}
                  </div>
                </div>
                {idx >= 0 && <span className="badge">{idx + 1}</span>}
              </button>
            );
          })}
          {!list.length && <p className="muted center pad">{t('exercises.none')}</p>}
        </div>
      </Sheet>
      <ExerciseForm
        open={open && creating}
        initialName={q}
        onClose={() => setCreating(false)}
        onSaved={(id) => {
          setCreating(false);
          toggle(id);
        }}
      />
    </>
  );
}
