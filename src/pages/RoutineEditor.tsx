import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { db, uid } from '../db/db';
import type { Routine, Workout } from '../db/types';
import { useI18n } from '../i18n/I18n';
import { Icon } from '../components/Icon';
import { WorkoutEditor } from '../components/WorkoutEditor';
import { routineExercisesFromWorkout, workoutFromRoutine } from '../lib/workout';

export function RoutineEditorPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const { t } = useI18n();
  const isNew = id === 'new';
  const [existing, setExisting] = useState<Routine | undefined>();
  const [draft, setDraft] = useState<Workout | null>(null);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    (async () => {
      if (isNew) {
        setDraft({ id: uid(), name: '', startedAt: Date.now(), exercises: [] });
        return;
      }
      const r = await db.routines.get(id ?? '');
      if (!r) return nav('/', { replace: true });
      setExisting(r);
      setNotes(r.notes ?? '');
      setDraft(workoutFromRoutine(r));
    })();
  }, [id, isNew, nav]);

  const onChange = useCallback((fn: (w: Workout) => Workout) => setDraft((d) => (d ? fn(d) : d)), []);

  if (!draft) return null;

  const save = async () => {
    if (!draft.name.trim()) return alert(t('routine.nameRequired'));
    const now = Date.now();
    await db.routines.put({
      ...existing,
      id: existing?.id ?? uid(),
      name: draft.name.trim(),
      notes: notes.trim() || undefined,
      exercises: routineExercisesFromWorkout(draft),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now
    });
    nav('/', { replace: true });
  };

  return (
    <div className="page">
      <header className="page-header sticky">
        <button className="icon-btn" onClick={() => nav(-1)} aria-label={t('back')}>
          <Icon name="chevronLeft" />
        </button>
        <h1 className="grow">{isNew ? t('routine.new') : t('routine.edit')}</h1>
        <button className="btn primary" onClick={save}>
          {t('save')}
        </button>
      </header>
      <div className="form">
        <label className="field">
          <span>{t('name')}</span>
          <input value={draft.name} placeholder={t('routine.namePlaceholder')} onChange={(e) => onChange((w) => ({ ...w, name: e.target.value }))} />
        </label>
        <label className="field">
          <span>
            {t('notes')} <span className="muted">({t('optional')})</span>
          </span>
          <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>
      </div>
      <WorkoutEditor workout={draft} onChange={onChange} mode="routine" />
      {existing && (
        <button
          className="btn danger-ghost block"
          onClick={async () => {
            if (!confirm(t('routine.deleteConfirm'))) return;
            await db.routines.delete(existing.id);
            nav('/', { replace: true });
          }}
        >
          {t('delete')}
        </button>
      )}
    </div>
  );
}
