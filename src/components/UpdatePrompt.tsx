import { useRegisterSW } from 'virtual:pwa-register/react';
import { useI18n } from '../i18n/I18n';

export function UpdatePrompt() {
  const { t } = useI18n();
  const {
    needRefresh: [needRefresh],
    updateServiceWorker
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      // check for a new version every hour while the app is open
      if (reg) setInterval(() => void reg.update(), 60 * 60 * 1000);
    }
  });

  if (!needRefresh) return null;
  return (
    <div className="toast">
      <span>{t('update.available')}</span>
      <button className="btn small primary" onClick={() => updateServiceWorker(true)}>
        {t('update.reload')}
      </button>
    </div>
  );
}
