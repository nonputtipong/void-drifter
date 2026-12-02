/**
 * Cheaper first levels, so the opening minute (one Plasma Bolt, ~0.6 kills/s at best) still gives
 * several picks. Steps grow 2, 3, 4, 5, 6 and meet the main curve at level 7.
 */
export const EARLY_XP_TO_NEXT: readonly number[] = [2, 4, 7, 11, 16, 22];

/** XP needed to go from `level` to `level + 1`. From level 7 on it is the M4 curve, 4 per level. */
export const xpToNext = (level: number) => EARLY_XP_TO_NEXT[level - 1] ?? 4 * level;
