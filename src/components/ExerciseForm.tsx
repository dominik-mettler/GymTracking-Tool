import { useEffect, useState } from 'react';
import { db, uid } from '../db/db';
import type { Equipment, Exercise, ExerciseKind, MuscleGroup } from '../db/types';
import { useI18n } from '../i18n/I18n';
import { Sheet } from './Sheet';
import { EQUIPMENT, KINDS, MUSCLES } from '../lib/constants';

/** Create or edit a custom exercise. */
export function ExerciseForm({
  open,
  onClose,
  onSaved,
  existing,
  initialName
}: {
  open: boolean;
  onClose: () => void;
  onSaved?: (id: string) => void;
  existing?: Exercise;
  initialName?: string;
}) {
  const { t } = useI18n();
  const [name, setName] = useState('');
  const [muscle, setMuscle] = useState<MuscleGroup>('chest');
  const [equipment, setEquipment] = useState<Equipment>('barbell');
  const [kind, setKind] = useState<ExerciseKind>('weight_reps');

  useEffect(() => {
    if (!open) return;
    setName(existing?.name ?? initialName ?? '');
    setMuscle(existing?.muscle ?? 'chest');
    setEquipment(existing?.equipment ?? 'barbell');
    setKind(existing?.kind ?? 'weight_reps');
  }, [open, existing, initialName]);

  const save = async () => {
    if (!name.trim()) return;
    const ex: Exercise = {
      id: existing?.id ?? `c:${uid()}`,
      name: name.trim(),
      muscle,
      equipment,
      kind,
      builtin: false,
      createdAt: existing?.createdAt ?? Date.now()
    };
    await db.exercises.put(ex);
    onSaved?.(ex.id);
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={existing ? t('edit') : t('exercises.new')}
      footer={
        <button className="btn primary block" disabled={!name.trim()} onClick={save}>
          {t('save')}
        </button>
      }
    >
      <div className="form">
        <label className="field">
          <span>{t('name')}</span>
          <input value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </label>
        <label className="field">
          <span>{t('exercises.muscle')}</span>
          <select value={muscle} onChange={(e) => setMuscle(e.target.value as MuscleGroup)}>
            {MUSCLES.map((m) => (
              <option key={m} value={m}>
                {t(`muscle.${m}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>{t('exercises.equipment')}</span>
          <select value={equipment} onChange={(e) => setEquipment(e.target.value as Equipment)}>
            {EQUIPMENT.map((m) => (
              <option key={m} value={m}>
                {t(`equipment.${m}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>{t('exercises.kind')}</span>
          <select value={kind} onChange={(e) => setKind(e.target.value as ExerciseKind)}>
            {KINDS.map((k) => (
              <option key={k} value={k}>
                {t(`kind.${k}`)}
              </option>
            ))}
          </select>
        </label>
      </div>
    </Sheet>
  );
}
