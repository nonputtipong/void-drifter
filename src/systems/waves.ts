import type { EnemyKind } from '../data/enemies';
import { EVENTS, HP_GROWTH_BY_5_MIN, WAVES, type WaveEvent, type WavePhase } from '../data/waves';

/** The spawn phase in effect at `tSec` seconds into the run. */
export function phaseAt(tSec: number, waves: readonly WavePhase[] = WAVES): WavePhase {
  let current = waves[0];
  for (const w of waves) if (w.at <= tSec) current = w;
  return current;
}

/** Events whose time falls in (fromSec, toSec]: each fires exactly once as the clock passes it. */
export function eventsBetween(fromSec: number, toSec: number, events: readonly WaveEvent[] = EVENTS) {
  return events.filter((e) => e.at > fromSec && e.at <= toSec);
}

/** HP multiplier for normal enemies spawned at `tSec`. */
export const hpScaleAt = (tSec: number) => 1 + HP_GROWTH_BY_5_MIN * Math.min(1, tSec / 300);

/** Picks a kind from a weighted mix, e.g. { drifter: 3, swarmer: 1 }. */
export function pickKind(mix: Partial<Record<EnemyKind, number>>, rand: () => number): EnemyKind {
  const entries = Object.entries(mix) as [EnemyKind, number][];
  let roll = rand() * entries.reduce((sum, [, w]) => sum + w, 0);
  for (const [kind, w] of entries) if ((roll -= w) < 0) return kind;
  return entries[entries.length - 1][0];
}
