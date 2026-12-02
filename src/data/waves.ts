import type { EnemyKind } from './enemies';

export type WavePhase = { at: number; intervalMs: number; mix: Partial<Record<EnemyKind, number>> };
export type WaveEvent = { at: number; kind: 'warden' | 'swarm' | 'voidHeart' };

/** The run's spawn timeline (`at` in seconds). Each phase lasts until the next one starts. */
export const WAVES: readonly WavePhase[] = [
  { at: 0, intervalMs: 900, mix: { drifter: 1 } },
  { at: 45, intervalMs: 650, mix: { drifter: 3, swarmer: 2 } },
  { at: 90, intervalMs: 550, mix: { drifter: 3, swarmer: 2, brute: 1 } },
  { at: 180, intervalMs: 480, mix: { drifter: 2, swarmer: 2, brute: 1, spitter: 1 } },
  { at: 270, intervalMs: 1100, mix: { drifter: 2, swarmer: 1, spitter: 1 } }, // thinned out for the final boss
];

/** One-off moments, each fired once when its time passes. */
export const EVENTS: readonly WaveEvent[] = [
  { at: 150, kind: 'warden' },
  { at: 210, kind: 'swarm' },
  { at: 270, kind: 'voidHeart' },
];

export const SWARM_SIZE = 36;

/** Normal enemies get tougher over the run: +60% HP by 5:00. Bosses aren't scaled. */
export const HP_GROWTH_BY_5_MIN = 0.6;
