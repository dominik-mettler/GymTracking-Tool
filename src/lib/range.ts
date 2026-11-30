import { useState } from 'react';
import { startOfWeek } from './format';

export type Range = '1m' | '3m' | '6m' | '12m' | 'all';
export const RANGES: Range[] = ['1m', '3m', '6m', '12m', 'all'];
const MONTHS: Record<Exclude<Range, 'all'>, number> = { '1m': 1, '3m': 3, '6m': 6, '12m': 12 };

function startOfMonth(ts: number): number {
  const d = new Date(ts);
  return new Date(d.getFullYear(), d.getMonth(), 1).getTime();
}

function addMonths(ts: number, n: number): number {
  const d = new Date(ts);
  return new Date(d.getFullYear(), d.getMonth() + n, d.getDate()).getTime();
}

/** Start timestamp of the range ('all' → earliest data point, or now). */
export function rangeStart(r: Range, earliest?: number, now = Date.now()): number {
  if (r === 'all') return earliest ?? now;
  return addMonths(now, -MONTHS[r]);
}

export interface Bucket {
  start: number;
  end: number;
}

/** Up to 6 months: calendar weeks; 12 months and all time: calendar months. */
export function bucketUnit(r: Range): 'week' | 'month' {
  return r === '12m' || r === 'all' ? 'month' : 'week';
}

export function makeBuckets(r: Range, earliest?: number, now = Date.now()): Bucket[] {
  const from = rangeStart(r, earliest, now);
  const out: Bucket[] = [];
  if (bucketUnit(r) === 'week') {
    let s = startOfWeek(from);
    while (s <= now) {
      const e = startOfWeek(s + 8 * 24 * 3600 * 1000); // next Monday (DST-safe)
      out.push({ start: s, end: e });
      s = e;
    }
  } else {
    let s = startOfMonth(from);
    while (s <= now) {
      const e = addMonths(s, 1);
      out.push({ start: s, end: e });
      s = e;
    }
  }
  return out;
}

/** Range choice remembered per screen (falls back silently if storage is unavailable). */
export function useRange(key: string, fallback: Range = '3m'): [Range, (r: Range) => void] {
  const storageKey = `gym-tracker.range.${key}`;
  const [r, setR] = useState<Range>(() => {
    try {
      const v = localStorage.getItem(storageKey) as Range | null;
      if (v && RANGES.includes(v)) return v;
    } catch {
      /* ignore */
    }
    return fallback;
  });
  const set = (v: Range) => {
    setR(v);
    try {
      localStorage.setItem(storageKey, v);
    } catch {
      /* ignore */
    }
  };
  return [r, set];
}
