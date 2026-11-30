import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { parseVariantId } from '../db/movements';

export interface Usage {
  /** workouts in which each exercise id was done */
  count: Map<string, number>;
  /** last time each exercise id was done */
  last: Map<string, number>;
  /** exercise ids, most recently used first */
  recent: string[];
  /** every exercise id used in workouts or routines, grouped by movement */
  byMovement: Map<string, string[]>;
  /** device names used per movement (and overall) */
  devices: Map<string, string[]>;
  allDevices: string[];
}

export function useUsage(): Usage {
  const workouts = useLiveQuery(() => db.workouts.toArray(), []);
  const routines = useLiveQuery(() => db.routines.toArray(), []);
  return useMemo(() => {
    const count = new Map<string, number>();
    const last = new Map<string, number>();
    for (const w of workouts ?? [])
      for (const id of new Set(w.exercises.map((e) => e.exerciseId))) {
        count.set(id, (count.get(id) ?? 0) + 1);
        last.set(id, Math.max(last.get(id) ?? 0, w.startedAt));
      }
    const all = new Set<string>(count.keys());
    for (const r of routines ?? []) for (const e of r.exercises) all.add(e.exerciseId);
    const byMovement = new Map<string, string[]>();
    const devices = new Map<string, string[]>();
    const allDevices = new Set<string>();
    for (const id of all) {
      const p = parseVariantId(id);
      if (!p) continue;
      byMovement.set(p.movementId, [...(byMovement.get(p.movementId) ?? []), id]);
      const dev = p.variant.dev;
      if (dev) {
        allDevices.add(dev);
        const list = devices.get(p.movementId) ?? [];
        if (!list.includes(dev)) devices.set(p.movementId, [...list, dev]);
      }
    }
    const recent = [...last.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
    return { count, last, recent, byMovement, devices, allDevices: [...allDevices] };
  }, [workouts, routines]);
}
