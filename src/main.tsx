import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { initDB } from './db/db';
import { I18nProvider, useI18n } from './i18n/I18n';
import './styles.css';

/** Applies theme + lang to <html> based on settings. */
function ThemeSync() {
  const { settings, lang } = useI18n();
  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    const apply = () => {
      const dark = settings.theme === 'dark' || (settings.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
      root.dataset.theme = dark ? 'dark' : 'light';
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0f1115' : '#f5f6f8');
    };
    apply();
    const mq = matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [settings.theme, lang]);
  return null;
}

function Root() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    initDB()
      .then(() => {
        // ask the browser not to evict our data under storage pressure
        void navigator.storage?.persist?.();
        setReady(true);
      })
      .catch((e) => setError(String(e)));
  }, []);
  if (error) return <div className="boot-error">Database error: {error}</div>;
  if (!ready) return null;
  return (
    <I18nProvider>
      <ThemeSync />
      <App />
    </I18nProvider>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>
);
