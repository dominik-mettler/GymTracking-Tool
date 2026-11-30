import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { MOVEMENT_MAP, parseVariantId, variantExercise, variantLabel } from '../db/movements';
import { useI18n } from '../i18n/I18n';
import { Icon } from '../components/Icon';
import { VariantSheet } from '../components/VariantSheet';
import { bestSet, exerciseHistory } from '../lib/stats';
import { useUsage } from '../lib/usage';

/** All variants of a movement in one place (the "overview" across separately tracked variants). */
export function MovementPage() {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const { t, lang, fmtDate, fmtSet } = useI18n();
  const mv = MOVEMENT_MAP.get(id);
  const workouts = useLiveQuery(() => db.workouts.toArray(), []);
  const usage = useUsage();
  const [explore, setExplore] = useState(false);

  const rows = useMemo(() => {
    if (!mv || !workouts) return [];
    return (usage.byMovement.get(mv.id) ?? [])
      .map((vid) => {
        const ex = variantExercise(vid)!;
        const hist = exerciseHistory(vid, workouts);
        const best = bestSet(
          hist.flatMap((h) => h.sets),
          ex.kind
        );
        return { vid, ex, sessions: hist.length, last: hist[hist.length - 1]?.date, best };
      })
      .sort((a, b) => (b.last ?? 0) - (a.last ?? 0) || b.sessions - a.sessions);
  }, [mv, workouts, usage]);

  if (!mv) return <p className="page muted">{t('exercises.none')}</p>;
  const total = rows.reduce((a, r) => a + r.sessions, 0);

  return (
    <div className="page">
      <header className="page-header sticky">
        <button className="icon-btn" onClick={() => nav(-1)} aria-label={t('back')}>
          <Icon name="chevronLeft" />
        </button>
        <h1 className="grow ellipsis">{mv.name[lang]}</h1>
      </header>
      <p className="muted">
        {t(`muscle.${mv.muscle}`)}
        {mv.secondary?.length ? ` (+ ${mv.secondary.map((s) => t(`muscle.${s}`)).join(', ')})` : ''}
      </p>

      <div className="stat-strip two">
        <div>
          <span className="muted small">{t('movement.variantsUsed')}</span>
          <strong>{rows.length}</strong>
        </div>
        <div>
          <span className="muted small">{t('exercises.timesDone')}</span>
          <strong>{total}</strong>
        </div>
      </div>

      <h2 className="section-title">{t('variant.yours')}</h2>
      {!rows.length && <p className="muted card pad">{t('movement.noneUsed')}</p>}
      {rows.length > 0 && (
        <div className="card list">
          {rows.map((r) => (
            <Link key={r.vid} to={`/exercises/${encodeURIComponent(r.vid)}`} className="list-row">
              <div className="grow">
                <div>{variantLabel(parseVariantId(r.vid)?.variant ?? {}, lang) || t('variant.standard')}</div>
                <div className="muted small">
                  {r.sessions}× {r.last ? `· ${fmtDate(r.last, { day: 'numeric', month: 'short', year: '2-digit' })}` : `· ${t('movement.onlyRoutine')}`}
                </div>
              </div>
              {r.best && <strong className="small">{fmtSet(r.best, r.ex.kind)}</strong>}
              <Icon name="chevronRight" size={18} className="muted" />
            </Link>
          ))}
        </div>
      )}
      <button className="btn secondary block" onClick={() => setExplore(true)}>
        <Icon name="search" size={18} /> {t('movement.explore')}
      </button>
      <p className="muted small">{t('movement.separateInfo')}</p>

      <VariantSheet
        movement={mv}
        open={explore}
        onClose={() => setExplore(false)}
        onConfirm={(vid) => nav(`/exercises/${encodeURIComponent(vid)}`)}
        confirmLabel={t('movement.open')}
      />
    </div>
  );
}
