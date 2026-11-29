import { useEffect, useRef } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useI18n } from '../i18n/I18n';
import { Icon, type IconName } from './Icon';
import { useActive, useNow } from '../lib/hooks';
import { fmtClock } from '../lib/format';
import { adjustRest, restDoneSignal, startRest } from '../lib/workout';
import { UpdatePrompt } from './UpdatePrompt';

const TABS: { to: string; icon: IconName; key: 'nav.workout' | 'nav.history' | 'nav.exercises' | 'nav.progress' | 'nav.profile' }[] = [
  { to: '/', icon: 'dumbbell', key: 'nav.workout' },
  { to: '/history', icon: 'history', key: 'nav.history' },
  { to: '/exercises', icon: 'list', key: 'nav.exercises' },
  { to: '/progress', icon: 'chart', key: 'nav.progress' },
  { to: '/profile', icon: 'user', key: 'nav.profile' }
];

export function Layout() {
  const { t } = useI18n();
  const active = useActive();
  const loc = useLocation();
  const nav = useNavigate();
  const now = useNow(500, !!active);
  const onActivePage = loc.pathname === '/workout';

  return (
    <div className="app">
      <main className="main">
        <Outlet />
      </main>
      <div className="bottom-stack">
        {active && <RestBar endsAt={active.restEndsAt} total={active.restTotalSec} now={now} />}
        {active && !onActivePage && (
          <button className="active-bar" onClick={() => nav('/workout')}>
            <span className="pulse" />
            <span className="active-bar-name">{active.workout.name || t('active.defaultName')}</span>
            <span className="active-bar-time">{fmtClock((now - active.workout.startedAt) / 1000)}</span>
            <Icon name="chevronRight" size={18} />
          </button>
        )}
        <nav className="tabbar">
          {TABS.map((tab) => (
            <NavLink key={tab.to} to={tab.to} end={tab.to === '/'} className={({ isActive }) => `tab ${isActive ? 'active' : ''}`}>
              <Icon name={tab.icon} />
              <span>{t(tab.key)}</span>
            </NavLink>
          ))}
        </nav>
      </div>
      <UpdatePrompt />
    </div>
  );
}

function RestBar({ endsAt, total, now }: { endsAt?: number; total?: number; now: number }) {
  const { t } = useI18n();
  const signalled = useRef<number | undefined>(undefined);
  const remaining = endsAt ? Math.ceil((endsAt - now) / 1000) : 0;

  useEffect(() => {
    if (endsAt && remaining <= 0 && signalled.current !== endsAt) {
      signalled.current = endsAt;
      // Only beep if the timer ended recently (not when reopening the app hours later).
      if (now - endsAt < 5000) restDoneSignal();
      void startRest(0);
    }
  }, [endsAt, remaining, now]);

  if (!endsAt || remaining <= 0) return null;
  const pct = total ? Math.min(100, (remaining / total) * 100) : 0;
  return (
    <div className="rest-bar">
      <div className="rest-progress" style={{ width: `${pct}%` }} />
      <button className="btn small ghost" onClick={() => adjustRest(-15)}>
        −15
      </button>
      <div className="rest-time">
        <span className="muted small">{t('active.rest')}</span>
        <strong>{fmtClock(remaining)}</strong>
      </div>
      <button className="btn small ghost" onClick={() => adjustRest(15)}>
        +15
      </button>
      <button className="btn small primary" onClick={() => startRest(0)}>
        {t('active.skip')}
      </button>
    </div>
  );
}
