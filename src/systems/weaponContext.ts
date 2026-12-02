import type { SfxKey } from '../audio/synth';
import type { Enemy, EnemyPool } from './enemies';

/** Damages an enemy through the Game scene (kills, gems, sparks, sounds). Returns true if it died. */
export type HitFn = (e: Enemy, damage: number, fromX: number, fromY: number, sfx: SfxKey) => boolean;

/** What every weapon gets each frame. One object, reused, so weapons don't allocate per frame. */
export interface WeaponContext {
  x: number;
  y: number;
  /** Last move direction in radians (Arc Slash aims along it). */
  facing: number;
  enemies: EnemyPool;
  hit: HitFn;
}
