/** XP needed to go from `level` to `level + 1`. Tuned for 15–20 levels in a 5-minute run with the M4 wave timeline. */
export const xpToNext = (level: number) => 4 + 4 * (level - 1);
