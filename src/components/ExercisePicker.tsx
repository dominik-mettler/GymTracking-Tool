import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import type { Exercise, MuscleGroup } from '../db/types';
import { norm, parseVariantId, searchMovements, variantExercise, variantId, type Movement, type Variant } from '../db/movements';
import { useI18n } from '../i18n/I18n';
import { Sheet } from './Sheet';
import { Icon } from './Icon';
import { ExerciseForm } from './ExerciseForm';
import { VariantSheet } from './VariantSheet';
import { MUSCLES } from '../lib/constants';
import { useUsage } from '../lib/usage';

/** Custom exercises stored in the database. */
export function useExercises(): Exercise[] | undefined {
  return useLiveQuery(() => db.exercises.toArray(), []);
}

/** Map that also resolves catalogue variant ids (which are not stored). */
class ExerciseMap extends Map<string, Exercise> {
  get(id: string): Exercise | undefined {
    return super.get(id) ?? variantExercise(id);
  }
}

export function useExerciseMap(): Map<string, Exercise> {
  const list = useExercises();
  return useMemo(() => new ExerciseMap((list ?? []).map((e) => [e.id, e])), [list]);
}

export function filterCustom(list: Exercise[], q: string, muscle: MuscleGroup | 'all'): Exercise[] {
  const needle = norm(q.trim());
  return list
    .filter((e) => !e.hidden && !e.builtin)
    .filter((e) => muscle === 'all' || e.muscle === muscle || e.secondary?.includes(muscle))
    .filter((e) => !needle || norm(e.name).includes(needle))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function filterMovements(q: string, muscle: MuscleGroup | 'all', lang: 'de' | 'en') {
  const hits = searchMovements(q).filter((h) => muscle === 'all' || h.movement.muscle === muscle || h.movement.secondary?.includes(muscle));
  if (!q.trim()) hits.sort((a, b) => a.movement.name[lang].localeCompare(b.movement.name[lang]));
  else if (muscle !== 'all') hits.sort((a, b) => b.score - a.score || Number(b.movement.muscle === muscle) - Number(a.movement.muscle === muscle));
  return hits;
}

/**
 * Exercise picker: movements (→ variant sheet), custom exercises and recently used variants.
 * With `single`, picking one exercise closes the picker.
 */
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
  const { t, exName, lang } = useI18n();
  const custom = useExercises() ?? [];
  const exMap = useExerciseMap();
  const usage = useUsage();
  const [q, setQ] = useState('');
  const [muscle, setMuscle] = useState<MuscleGroup | 'all'>('all');
  const [selected, setSelected] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const [variantFor, setVariantFor] = useState<{ mv: Movement; preset: Variant } | null>(null);

  const hits = useMemo(() => filterMovements(q, muscle, lang), [q, muscle, lang]);
  const customHits = useMemo(() => filterCustom(custom, q, muscle), [custom, q, muscle]);
  const recent = useMemo(() => {
    if (q.trim()) return [];
    return usage.recent
      .map((id) => exMap.get(id))
      .filter((e): e is Exercise => !!e && !e.hidden && (muscle === 'all' || e.muscle === muscle))
      .slice(0, 8);
  }, [usage.recent, exMap, q, muscle]);

  const close = () => {
    setSelected([]);
    setQ('');
    onClose();
  };

  const pick = (id: string) => {
    if (single) {
      onPick([id]);
      close();
      return;
    }
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  };
  const add = (id: string) => (single ? pick(id) : setSelected((s) => (s.includes(id) ? s : [...s, id])));

  const selectedCount = (mv: Movement) => selected.filter((id) => parseVariantId(id)?.movementId === mv.id).length;

  const row = (e: Exercise) => {
    const idx = selected.indexOf(e.id);
    return (
      <button key={e.id} className={`ex-row ${idx >= 0 ? 'selected' : ''}`} onClick={() => pick(e.id)}>
        <div className="ex-avatar">{exName(e).slice(0, 1)}</div>
        <div className="ex-row-text">
          <div className="ex-row-name">{exName(e)}</div>
          <div className="ex-row-sub">{t(`muscle.${e.muscle}`)}</div>
        </div>
        {idx >= 0 && <span className="badge">{idx + 1}</span>}
      </button>
    );
  };

  return (
    <>
      <Sheet
        open={open && !creating && !variantFor}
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
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('picker.searchHint')} />
            {q && (
              <button className="icon-btn small" onClick={() => setQ('')} aria-label="clear">
                <Icon name="x" size={16} />
              </button>
            )}
          </div>
          <div className="chips">
            {(['all', ...MUSCLES] as const).map((m) => (
              <button key={m} className={`chip ${muscle === m ? 'active' : ''}`} onClick={() => setMuscle(m)}>
                {m === 'all' ? t('all') : t(`muscle.${m}`)}
              </button>
            ))}
          </div>
        </div>

        {recent.length > 0 && (
          <>
            <h3 className="picker-section">{t('picker.recent')}</h3>
            <div className="ex-list">{recent.map(row)}</div>
          </>
        )}

        {customHits.length > 0 && (
          <>
            <h3 className="picker-section">{t('picker.custom')}</h3>
            <div className="ex-list">{customHits.map(row)}</div>
          </>
        )}

        <h3 className="picker-section">{t('exercises.title')}</h3>
        <div className="ex-list">
          {hits.map(({ movement: mv, preset }) => {
            const n = selectedCount(mv);
            const presetLabel = Object.keys(preset).length ? variantExercise(variantId(mv.id, preset)) : undefined;
            const used = usage.byMovement.get(mv.id)?.length ?? 0;
            return (
              <div key={mv.id} className={`ex-row ${n ? 'selected' : ''}`}>
                <button className="ex-row-main" onClick={() => setVariantFor({ mv, preset })}>
                  <div className="ex-avatar">{mv.name[lang].slice(0, 1)}</div>
                  <div className="ex-row-text">
                    <div className="ex-row-name">{presetLabel ? exName(presetLabel) : mv.name[lang]}</div>
                    <div className="ex-row-sub">
                      {t(`muscle.${mv.muscle}`)}
                      {used > 0 && ` · ${t('exercises.countVariants', { n: used })}`}
                    </div>
                  </div>
                </button>
                {n > 0 && <span className="badge">{n}</span>}
                <button
                  className="icon-btn"
                  aria-label={t('add')}
                  onClick={() => add(variantId(mv.id, preset))}
                  title={t('picker.quickAdd')}
                >
                  <Icon name="plus" size={20} />
                </button>
              </div>
            );
          })}
          {!hits.length && !customHits.length && <p className="muted center pad">{t('exercises.none')}</p>}
        </div>
        <button className="btn ghost small" onClick={() => setCreating(true)}>
          <Icon name="plus" size={18} /> {t('exercises.new')}
        </button>
      </Sheet>

      <VariantSheet
        movement={variantFor?.mv ?? null}
        initial={variantFor?.preset}
        open={open && !!variantFor}
        onClose={() => setVariantFor(null)}
        onConfirm={add}
        confirmLabel={single ? t('variant.select') : t('add')}
      />
      <ExerciseForm
        open={open && creating}
        initialName={q}
        onClose={() => setCreating(false)}
        onSaved={(id) => {
          setCreating(false);
          pick(id);
        }}
      />
    </>
  );
}

