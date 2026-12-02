import type { EnemyKind } from './enemies';

/** Permanent Shop upgrades. `perRank` is the bonus each rank adds (0.1 = +10%). */
export const META_STATS = {
  maxHp: { name: 'Hull Plating', perRank: 0.1, text: 'max HP' },
  damage: { name: 'Weapon Tuning', perRank: 0.05, text: 'damage' },
  moveSpeed: { name: 'Ion Engines', perRank: 0.04, text: 'move speed' },
  pickupRadius: { name: 'Magnet Coils', perRank: 0.1, text: 'pickup radius' },
  xpGain: { name: 'Data Uplink', perRank: 0.06, text: 'XP gain' },
} as const;

export type MetaId = keyof typeof META_STATS;
export const META_IDS = Object.keys(META_STATS) as MetaId[];

/** Price of each rank, in order: buying rank 1 costs PRICES[0], and so on. */
export const RANK_PRICES = [60, 120, 200, 300, 450] as const;
export const MAX_RANK = RANK_PRICES.length;

/** Coins counted per kill. Bosses pay a lump; winning adds WIN_BONUS. */
export const COIN_VALUE: Record<EnemyKind, number> = {
  drifter: 1,
  swarmer: 1,
  brute: 3,
  spitter: 2,
  warden: 60,
  voidHeart: 150,
};
export const WIN_BONUS = 100;
