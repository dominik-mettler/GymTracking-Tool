import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, DEFAULT_SETTINGS } from '../db/db';
import type { Exercise, ExerciseKind, Settings, WorkoutSet } from '../db/types';
import { STRINGS, type StringKey } from './strings';
import { KG_PER_LB, fmtClock } from '../lib/format';

interface Ctx {
  settings: Settings;
  lang: Settings['lang'];
  t: (key: StringKey, vars?: Record<string, string | number>) => string;
  exName: (ex: Exercise | undefined) => string;
  /** Format a kg value in the user's unit, e.g. "80 kg". */
  fmtWeight: (kg: number | undefined, withUnit?: boolean) => string;
  /** Convert a kg value to the display unit (number). */
  toUnit: (kg: number) => number;
  /** Convert a display-unit value to kg. */
  fromUnit: (v: number) => number;
  fmtDate: (ts: number, opts?: Intl.DateTimeFormatOptions) => string;
  fmtNumber: (n: number, maxFrac?: number) => string;
  /** "80 kg × 8", "12 Wdh.", "1:30", "5 km · 25:00" */
  fmtSet: (s: WorkoutSet, kind: ExerciseKind) => string;
}

const I18nCtx = createContext<Ctx | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const stored = useLiveQuery(() => db.settings.get('settings'), []);
  const settings = stored ?? DEFAULT_SETTINGS;
  const lang = settings.lang;
  const locale = lang === 'de' ? 'de-CH' : 'en-US';

  const t = useCallback(
    (key: StringKey, vars?: Record<string, string | number>) => {
      let s: string = STRINGS[lang][key] ?? STRINGS.en[key] ?? key;
      if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v));
      return s;
    },
    [lang]
  );

  const value = useMemo<Ctx>(() => {
    const nf = (maxFrac = 1) => new Intl.NumberFormat(locale, { maximumFractionDigits: maxFrac });
    const toUnit = (kg: number) => (settings.unit === 'lbs' ? kg / KG_PER_LB : kg);
    const fromUnit = (v: number) => (settings.unit === 'lbs' ? v * KG_PER_LB : v);
    const fmtWeight = (kg: number | undefined, withUnit = true) =>
      kg == null ? '–' : `${nf(Math.abs(toUnit(kg)) >= 1000 ? 0 : 1).format(toUnit(kg))}${withUnit ? ` ${settings.unit}` : ''}`;
    return {
      settings,
      lang,
      t,
      exName: (ex) => (ex ? (ex.names ? ex.names[lang] : ex.name) : '?'),
      toUnit,
      fromUnit,
      fmtWeight,
      fmtDate: (ts, opts) =>
        new Date(ts).toLocaleDateString(locale, opts ?? { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }),
      fmtNumber: (n, maxFrac = 1) => nf(maxFrac).format(n),
      fmtSet: (s, kind) => {
        switch (kind) {
          case 'weight_reps':
            return `${fmtWeight(s.weight)} × ${s.reps ?? 0}`;
          case 'bodyweight_reps':
            return `${s.reps ?? 0} ${t('reps')}`;
          case 'duration':
            return fmtClock(s.durationSec ?? 0);
          case 'distance_duration':
            return `${nf(2).format(s.distanceKm ?? 0)} km · ${fmtClock(s.durationSec ?? 0)}`;
        }
      }
    };
  }, [settings, lang, t, locale]);

  return <I18nCtx.Provider value={value}>{children}</I18nCtx.Provider>;
}

export function useI18n(): Ctx {
  const c = useContext(I18nCtx);
  if (!c) throw new Error('useI18n outside provider');
  return c;
}
