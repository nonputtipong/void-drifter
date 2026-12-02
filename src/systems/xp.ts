/** XP needed to go from `level` to `level + 1`. Tuned for 15–20 levels in a 5-minute run (retune with M4 waves). */
export const xpToNext = (level: number) => 4 + 2 * (level - 1);
