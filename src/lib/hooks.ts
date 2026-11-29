import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import type { ActiveWorkout } from '../db/types';

/** Re-renders every `ms` milliseconds while `enabled`. Returns current time. */
export function useNow(ms = 1000, enabled = true): number {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!enabled) return;
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms, enabled]);
  return now;
}

/** undefined = loading, null = no active workout. */
export function useActive(): ActiveWorkout | null | undefined {
  return useLiveQuery(async () => (await db.active.get('active')) ?? null, []);
}
