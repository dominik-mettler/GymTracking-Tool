import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, uid } from '../db/db';
import type { Routine } from '../db/types';
import { useI18n } from '../i18n/I18n';
import { Icon } from '../components/Icon';
import { ActionSheet } from '../components/Sheet';
import { useExerciseMap } from '../components/ExercisePicker';
import { useActive, useNow } from '../lib/hooks';
import { startWorkout, workoutFromRoutine, unlockAudio } from '../lib/workout';
import { fmtClock, startOfWeek } from '../lib/format';

interface Folder {
  name: string;
  routines: Routine[];
  nextId?: string;
}

export function WorkoutHome() {
  const { t, exName } = useI18n();
  const nav = useNavigate();
  const active = useActive();
  const now = useNow(1000, !!active);
  const routines = useLiveQuery(() => db.routines.orderBy('updatedAt').reverse().toArray(), []) ?? [];
  // only the routineId/startedAt of recent workouts are needed to find the next plan day
  const recent = useLiveQuery(() => db.workouts.orderBy('startedAt').reverse().limit(60).toArray(), []) ?? [];
  const weekCount = useLiveQuery(() => db.workouts.where('startedAt').aboveOrEqual(startOfWeek(Date.now())).count(), []) ?? 0;
  const exMap = useExerciseMap();
  const [menuFor, setMenuFor] = useState<Routine | null>(null);
  const [folderMenu, setFolderMenu] = useState<Folder | null>(null);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const { folders, loose } = useMemo(() => {
    const map = new Map<string, Routine[]>();
    const loose: Routine[] = [];
    for (const r of routines) {
      if (!r.folder) loose.push(r);
      else map.set(r.folder, [...(map.get(r.folder) ?? []), r]);
    }
    const folders: Folder[] = [...map.entries()].map(([name, list]) => {
      const sorted = [...list].sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.createdAt - b.createdAt);
      const ids = new Set(sorted.map((r) => r.id));
      const last = recent.find((w) => w.routineId && ids.has(w.routineId));
      const idx = last ? sorted.findIndex((r) => r.id === last.routineId) : -1;
      return { name, routines: sorted, nextId: sorted[(idx + 1) % sorted.length]?.id };
    });
    return { folders, loose };
  }, [routines, recent]);

  const begin = async (routine?: Routine) => {
    unlockAudio();
    if (active && !confirm(t('home.activeExists'))) return;
    await startWorkout(
      routine ? workoutFromRoutine(routine) : { id: uid(), name: t('active.defaultName'), startedAt: Date.now(), exercises: [] }
    );
    nav('/workout');
  };

  const routineCard = (r: Routine, next = false) => (
    <div key={r.id} className={`card routine-card ${next ? 'next' : ''}`}>
      <div className="routine-head">
        <button className="routine-title" onClick={() => nav(`/routine/${r.id}`)}>
          {r.name}
        </button>
        {next && <span className="pill accent small">{t('home.next')}</span>}
        <button className="icon-btn" onClick={() => setMenuFor(r)} aria-label="menu">
          <Icon name="more" />
        </button>
      </div>
      <p className="muted small routine-preview">{r.exercises.map((e) => exName(exMap.get(e.exerciseId))).join(', ') || '–'}</p>
      <button className={`btn block ${next || !r.folder ? 'primary' : 'secondary'}`} onClick={() => begin(r)}>
        <Icon name="play" size={18} /> {t('home.start')}
      </button>
    </div>
  );

  return (
    <div className="page">
      <header className="page-header">
        <h1>{t('nav.workout')}</h1>
        <span className="pill">
          {t('home.thisWeek')}: {t('home.workoutsThisWeek', { n: weekCount })}
        </span>
      </header>

      {active && (
        <button className="card resume-card" onClick={() => nav('/workout')}>
          <div>
            <div className="muted small">{t('home.resume')}</div>
            <div className="resume-name">{active.workout.name}</div>
          </div>
          <div className="resume-time">{fmtClock((now - active.workout.startedAt) / 1000)}</div>
        </button>
      )}

      <h2 className="section-title">{t('home.quickStart')}</h2>
      <button className="btn primary block big" onClick={() => begin()}>
        <Icon name="plus" /> {t('home.startEmpty')}
      </button>
      <button className="card plan-cta" onClick={() => nav('/plan')}>
        <span className="plan-cta-icon">
          <Icon name="chart" />
        </span>
        <span className="grow">
          <strong>{t('home.createPlan')}</strong>
          <span className="muted small">{t('home.createPlanSub')}</span>
        </span>
        <Icon name="chevronRight" size={18} className="muted" />
      </button>

      {folders.map((f) => (
        <section key={f.name} className="stack">
          <div className="section-row">
            <button className="section-title folder-title" onClick={() => setCollapsed((c) => ({ ...c, [f.name]: !c[f.name] }))}>
              <Icon name={collapsed[f.name] ? 'chevronRight' : 'down'} size={18} /> {f.name}
              <span className="muted"> · {f.routines.length}</span>
            </button>
            <button className="icon-btn" onClick={() => setFolderMenu(f)} aria-label="menu">
              <Icon name="more" />
            </button>
          </div>
          {!collapsed[f.name] && f.routines.map((r) => routineCard(r, r.id === f.nextId))}
        </section>
      ))}

      <div className="section-row">
        <h2 className="section-title">{t('home.routines')}</h2>
        <button className="btn ghost small" onClick={() => nav('/routine/new')}>
          <Icon name="plus" size={18} /> {t('home.newRoutine')}
        </button>
      </div>
      {!loose.length && !folders.length && <p className="muted card pad">{t('home.noRoutines')}</p>}
      <div className="stack">{loose.map((r) => routineCard(r))}</div>

      <ActionSheet
        open={!!menuFor}
        onClose={() => setMenuFor(null)}
        title={menuFor?.name}
        items={
          menuFor
            ? [
                { label: t('edit'), icon: 'edit', onClick: () => nav(`/routine/${menuFor.id}`) },
                {
                  label: t('duplicate'),
                  icon: 'copy',
                  onClick: () =>
                    db.routines.put({ ...menuFor, id: uid(), name: `${menuFor.name} (2)`, createdAt: Date.now(), updatedAt: Date.now() })
                },
                {
                  label: t('delete'),
                  icon: 'trash',
                  danger: true,
                  onClick: () => confirm(t('routine.deleteConfirm')) && db.routines.delete(menuFor.id)
                }
              ]
            : []
        }
      />
      <ActionSheet
        open={!!folderMenu}
        onClose={() => setFolderMenu(null)}
        title={folderMenu?.name}
        items={
          folderMenu
            ? [
                {
                  label: t('home.deletePlan'),
                  icon: 'trash',
                  danger: true,
                  onClick: () => confirm(t('home.deletePlanConfirm')) && db.routines.bulkDelete(folderMenu.routines.map((r) => r.id))
                }
              ]
            : []
        }
      />
    </div>
  );
}
