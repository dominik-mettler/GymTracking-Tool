import { useRef, useState } from 'react';
import { db, deleteAllData, exportAll, importAll } from '../db/db';
import type { Settings } from '../db/types';
import { useI18n } from '../i18n/I18n';
import { Segmented } from '../components/Inputs';
import { Icon } from '../components/Icon';
import { downloadFile, fmtClock } from '../lib/format';
import { REST_OPTIONS } from '../lib/constants';

export function ProfilePage() {
  const { t, settings } = useI18n();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');

  const set = (patch: Partial<Settings>) => db.settings.update('settings', patch);
  const appUrl = location.href.split('#')[0];

  const share = async () => {
    const data = { title: t('appName'), text: t('settings.shareText'), url: appUrl };
    try {
      if (navigator.share) return await navigator.share(data);
    } catch {
      return; // user cancelled
    }
    await navigator.clipboard?.writeText(appUrl);
    setMsg(t('settings.linkCopied'));
  };

  return (
    <div className="page">
      <header className="page-header">
        <h1>{t('profile.title')}</h1>
      </header>

      <section className="card pad settings">
        <div className="setting">
          <span>{t('settings.language')}</span>
          <Segmented
            value={settings.lang}
            onChange={(lang) => set({ lang })}
            options={[
              { value: 'de', label: 'Deutsch' },
              { value: 'en', label: 'English' }
            ]}
          />
        </div>
        <div className="setting">
          <span>{t('settings.unit')}</span>
          <Segmented
            value={settings.unit}
            onChange={(unit) => set({ unit })}
            options={[
              { value: 'kg', label: 'kg' },
              { value: 'lbs', label: 'lbs' }
            ]}
          />
        </div>
        <div className="setting">
          <span>{t('settings.theme')}</span>
          <Segmented
            value={settings.theme}
            onChange={(theme) => set({ theme })}
            options={[
              { value: 'dark', label: t('settings.theme.dark') },
              { value: 'light', label: t('settings.theme.light') },
              { value: 'system', label: t('settings.theme.system') }
            ]}
          />
        </div>
        <label className="setting">
          <span>{t('settings.defaultRest')}</span>
          <select value={settings.defaultRestSec} onChange={(e) => set({ defaultRestSec: Number(e.target.value) })}>
            {REST_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s ? fmtClock(s) : t('active.off')}
              </option>
            ))}
          </select>
        </label>
      </section>

      <h2 className="section-title">{t('settings.share')}</h2>
      <section className="card pad stack">
        <button className="btn primary block" onClick={share}>
          <Icon name="share" size={18} /> {t('settings.share')}
        </button>
        <p className="muted small">{t('settings.installHint')}</p>
      </section>

      <h2 className="section-title">{t('settings.data')}</h2>
      <section className="card pad stack">
        <p className="muted small">{t('settings.storageInfo')}</p>
        <button
          className="btn secondary block"
          onClick={async () => {
            const data = await exportAll();
            const date = new Date().toISOString().slice(0, 10);
            downloadFile(`gym-tracker-backup-${date}.json`, JSON.stringify(data, null, 2));
          }}
        >
          <Icon name="download" size={18} /> {t('settings.export')}
        </button>
        <button className="btn secondary block" onClick={() => fileRef.current?.click()}>
          <Icon name="upload" size={18} /> {t('settings.import')}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (!f) return;
            try {
              await importAll(JSON.parse(await f.text()));
              setMsg(t('settings.importDone'));
            } catch {
              setMsg(t('settings.importFailed'));
            }
          }}
        />
        <button
          className="btn danger-ghost block"
          onClick={async () => {
            if (!confirm(t('settings.deleteAllConfirm'))) return;
            await deleteAllData();
          }}
        >
          <Icon name="trash" size={18} /> {t('settings.deleteAll')}
        </button>
      </section>
      {msg && (
        <div className="toast" onClick={() => setMsg('')}>
          {msg}
        </div>
      )}

      <p className="muted small center pad">
        {t('appName')} · {t('settings.version')} {__APP_VERSION__}
      </p>
    </div>
  );
}
